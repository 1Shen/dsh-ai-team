// v20 Phase 2: read-only DM progress projection + cross-member DM reflow.
// Four on-demand read-only sources (DeepSeek native events, Gemini bridge
// snapshot, intranet relay loopback snapshot, anchor-scoped ChatGPT turns).
// No subscriptions, no disk writes, no new watermarks; one failing source only
// marks `partial: true` and never fails the whole projection.

export const DM_PROGRESS_TTL_MS = 3000
export const DM_PROGRESS_SUMMARY_MAX_CHARS = 300
export const DM_PROGRESS_USER_MAX_CHARS = 120
export const DM_PROGRESS_REPLY_MAX_CHARS = 600
export const DM_PROGRESS_MAX_TURNS = 5
export const DM_PROGRESS_MAX_GROUP_SYNC_LINES = 6
export const DM_PROGRESS_EMPLOYEES = Object.freeze(['deepseek', 'gemini', 'intranet', 'codex'])
export const DM_DEFAULT_DISPLAY_NAMES = Object.freeze({
  deepseek: 'DeepSeek',
  gemini: 'Gemini',
  intranet: '出差 DS',
  codex: 'ChatGPT',
})
// Public DM-progress status vocabulary: completed -> done, failed -> failed,
// running -> running; a cancelled run is a terminal non-success (failed).
export const CODEX_PROGRESS_STATUS_MAP = Object.freeze({
  completed: 'done',
  failed: 'failed',
  running: 'running',
  cancelled: 'failed',
})

const GROUP_RPC_PREFIX = 'ec-grp:'
const GROUP_PROMPT_PREFIXES = ['[群聊设定 · ', '[群聊同步]\n', '[群聊整合]']
const INTRANET_ACTIVE_STATES = new Set(['pending', 'queued', 'approved', 'running', 'uploading', 'downloading'])

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function normPlainText(v) {
  return String(v ?? '').replace(/\s+/g, ' ').trim()
}

/** Single-line plain text, clipped to at most `maxChars` code units (ellipsis included). */
export function clipProgressText(value, maxChars) {
  const s = normPlainText(value)
  const max = Math.max(1, Number(maxChars) || 1)
  if (s.length <= max) return s
  if (max === 1) return '…'
  return s.slice(0, max - 1) + '…'
}

function eventOfRecord(rec) {
  return rec && typeof rec === 'object' && rec.event && typeof rec.event === 'object' ? rec.event : rec
}

function eventTimeMs(ev) {
  if (!ev || typeof ev !== 'object') return NaN
  if (typeof ev.time === 'number' && Number.isFinite(ev.time)) return ev.time
  if (ev.data && typeof ev.data.time === 'number' && Number.isFinite(ev.data.time)) return ev.data.time
  return NaN
}

function parseTimeMs(value) {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value
  if (typeof value === 'string' && value.trim()) {
    const t = Date.parse(value)
    if (Number.isFinite(t)) return t
  }
  return NaN
}

function toPositiveMs(value) {
  const t = parseTimeMs(value)
  return Number.isFinite(t) ? t : 0
}

function reasonKindOfTurnEnd(ev) {
  const data = ev && ev.data && typeof ev.data === 'object' ? ev.data : {}
  const reason = data.reason
  if (typeof reason === 'string') return reason
  if (reason && typeof reason === 'object') {
    if (typeof reason.kind === 'string') return reason.kind
    if (typeof reason.type === 'string') return reason.type
  }
  const alt = data.reasonKind || data.blockedReason
  return typeof alt === 'string' ? alt : ''
}

function extractTextBlocks(content) {
  if (!Array.isArray(content)) return ''
  const parts = []
  for (const block of content) {
    if (block && block.type === 'text' && typeof block.text === 'string' && block.text.length > 0) parts.push(block.text)
  }
  return parts.join('\n').trim()
}

function extractUserEventText(ev) {
  const d = ev && ev.data && typeof ev.data === 'object' ? ev.data : {}
  const direct = extractTextBlocks(d.content)
  if (direct) return direct
  const nested = d.message && typeof d.message === 'object' ? extractTextBlocks(d.message.content) : ''
  if (nested) return nested
  return typeof d.text === 'string' ? d.text.trim() : ''
}

function extractAssistantEventText(ev) {
  const d = ev && ev.data && typeof ev.data === 'object' ? ev.data : {}
  const message = d.message && typeof d.message === 'object' ? d.message : null
  const fromMessage = message ? extractTextBlocks(message.content) : ''
  if (fromMessage) return fromMessage
  return extractTextBlocks(d.content)
}

function isHumanUserEvent(ev) {
  const d = ev && ev.data && typeof ev.data === 'object' ? ev.data : {}
  const source = d.source
  if (!source || typeof source !== 'object') return true
  return source.kind === 'user'
}

function isGroupUserEvent(ev) {
  const d = ev && ev.data && typeof ev.data === 'object' ? ev.data : {}
  const source = d.source
  return !!(source && typeof source === 'object' && typeof source.rpcId === 'string' && source.rpcId.startsWith(GROUP_RPC_PREFIX))
}

function lastNonEmptyText(events, extractFn) {
  let best = ''
  for (const ev of Array.isArray(events) ? events : []) {
    const txt = extractFn(ev)
    if (txt) best = txt
  }
  return best
}

function firstNonEmptyText(events, extractFn) {
  for (const ev of Array.isArray(events) ? events : []) {
    const txt = extractFn(ev)
    if (txt) return txt
  }
  return ''
}

function lastEventTimeMs(events) {
  let best = NaN
  for (const ev of Array.isArray(events) ? events : []) {
    const t = eventTimeMs(ev)
    if (Number.isFinite(t) && !(t <= best)) best = t
  }
  return best
}

/**
 * DeepSeek DM turns from `sc.events(S)` records (chronological, oldest first).
 * Excludes any turn whose `user/message.source.rpcId` starts with `ec-grp:`
 * (group layer turns). Only `turn/end` with reason.kind === 'completed',
 * non-empty assistant text blocks (reasoning/tool blocks ignored) and
 * `finishedAt > sinceMs` are included.
 */
export function extractDeepSeekDmTurns(records, { sinceMs = 0 } = {}) {
  const floor = Number.isFinite(sinceMs) && sinceMs > 0 ? sinceMs : 0
  const list = Array.isArray(records) ? records : []
  const blocks = []
  let cur = null
  const flush = () => {
    if (cur) { blocks.push(cur); cur = null }
  }
  const newBlock = (turn, startedAt) => ({ turn, startedAt, hasEnd: false, endTime: NaN, endReason: '', userEvents: [], assistantEvents: [] })
  for (const rec of list) {
    const ev = eventOfRecord(rec)
    if (!ev || typeof ev !== 'object') continue
    const type = ev.type
    if (type === 'turn/start') {
      flush()
      cur = newBlock(ev.data && Number.isFinite(ev.data.turn) ? ev.data.turn : undefined, eventTimeMs(ev))
      continue
    }
    if (type === 'turn/end') {
      if (!cur) cur = newBlock(ev.data && Number.isFinite(ev.data.turn) ? ev.data.turn : undefined, NaN)
      cur.hasEnd = true
      cur.endTime = eventTimeMs(ev)
      cur.endReason = reasonKindOfTurnEnd(ev)
      flush()
      continue
    }
    if (type === 'user/message' || type === 'assistant/message') {
      if (!cur) cur = newBlock(undefined, NaN)
      if (type === 'user/message') cur.userEvents.push(ev)
      else cur.assistantEvents.push(ev)
    }
  }
  flush()

  const turns = []
  let running = false
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]
    if (b.userEvents.some(isGroupUserEvent)) continue
    const humanEvents = b.userEvents.filter(isHumanUserEvent)
    if (humanEvents.length === 0) continue
    const userText = firstNonEmptyText(humanEvents, extractUserEventText)
    const replyText = lastNonEmptyText(b.assistantEvents, extractAssistantEventText)
    if (!b.hasEnd) {
      // Only the newest turn can still be open; earlier open blocks are just a
      // pagination boundary and must not masquerade as a running DM turn.
      if (i === blocks.length - 1) running = true
      continue
    }
    if (b.endReason !== 'completed') continue
    if (!replyText) continue
    let finishedAt = b.endTime
    if (!Number.isFinite(finishedAt)) finishedAt = lastEventTimeMs(b.assistantEvents)
    if (!Number.isFinite(finishedAt)) finishedAt = lastEventTimeMs(humanEvents)
    if (!(finishedAt > floor)) continue
    const firstSeq = humanEvents[0] && Number.isFinite(humanEvents[0].seq) ? humanEvents[0].seq : NaN
    const id = Number.isFinite(b.turn) ? `deepseek-${b.turn}` : `deepseek-${Number.isFinite(firstSeq) ? firstSeq : i + 1}`
    turns.push({ id, userText, replyText, finishedAt })
  }
  return { turns, running }
}

/** Group prompts that Gemini may have stored without a recoverable turnId. */
export function isGroupTextPrompt(text) {
  const s = typeof text === 'string' ? text.replace(/\r\n/g, '\n') : ''
  if (!s) return false
  return GROUP_PROMPT_PREFIXES.some(prefix => s.startsWith(prefix))
}

/**
 * Gemini DM turns from `bridgeStore.snapshotSession(S).turns`.
 * Excludes turnIds recorded by group runs (members[].turnId / synthesis.turnId)
 * and falls back to excluding prompts that start with the group prompt headers.
 */
export function extractGeminiDmTurns(turns, { sinceMs = 0, excludedTurnIds = new Set() } = {}) {
  const floor = Number.isFinite(sinceMs) && sinceMs > 0 ? sinceMs : 0
  const excluded = excludedTurnIds instanceof Set ? excludedTurnIds : new Set(Array.isArray(excludedTurnIds) ? excludedTurnIds : [])
  const out = []
  let running = false
  for (const t of Array.isArray(turns) ? turns : []) {
    if (!isPlainObject(t)) continue
    const id = typeof t.turn_id === 'string' ? t.turn_id : ''
    if (id && excluded.has(id)) continue
    const userText = typeof t.user_text === 'string' ? t.user_text : ''
    if (isGroupTextPrompt(userText)) continue
    if (t.status === 'running') { running = true; continue }
    if (t.status !== 'completed') continue
    const reply = typeof t.response === 'string' ? t.response.trim() : ''
    if (!reply) continue
    const finishedAt = parseTimeMs(t.finished_at)
    if (!Number.isFinite(finishedAt) || !(finishedAt > floor)) continue
    out.push({ id: id || `gemini-${out.length + 1}`, userText, replyText: reply, finishedAt })
  }
  return { turns: out, running }
}

/**
 * Intranet (出差 DS) DM turns from the loopback relay snapshot `tasks`.
 * Excludes task ids recorded by group runs (members[].remoteRequestId).
 */
export function extractIntranetDmTurns(tasks, { sinceMs = 0, excludedRequestIds = new Set() } = {}) {
  const floor = Number.isFinite(sinceMs) && sinceMs > 0 ? sinceMs : 0
  const excluded = excludedRequestIds instanceof Set ? excludedRequestIds : new Set(Array.isArray(excludedRequestIds) ? excludedRequestIds : [])
  const out = []
  let running = false
  for (const task of Array.isArray(tasks) ? tasks : []) {
    if (!isPlainObject(task)) continue
    const id = typeof task.id === 'string' ? task.id.trim() : ''
    if (!id || excluded.has(id)) continue
    if (task.type !== 'task') continue
    if (INTRANET_ACTIVE_STATES.has(task.state)) running = true
    if (task.state !== 'completed') continue
    const reply = typeof task.result === 'string' ? task.result.trim() : ''
    if (!reply) continue
    const finishedAt = parseTimeMs(task.finished_at)
    if (!Number.isFinite(finishedAt) || !(finishedAt > floor)) continue
    const userText = typeof task.user_text === 'string' && task.user_text.trim()
      ? task.user_text
      : (typeof task.title === 'string' ? task.title : '')
    out.push({ id, userText, replyText: reply, finishedAt })
  }
  return { turns: out, running }
}

function pickCodexUsage(raw) {
  if (!isPlainObject(raw)) return null
  const pick = (...keys) => {
    for (const key of keys) {
      const v = raw[key]
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) return Math.floor(v)
    }
    return null
  }
  const input = pick('input_tokens', 'inputTokens')
  const cached = pick('cached_input_tokens', 'cachedInputTokens')
  const output = pick('output_tokens', 'outputTokens')
  const reasoning = pick('reasoning_output_tokens', 'reasoningOutputTokens')
  if (input === null && cached === null && output === null && reasoning === null) return null
  return {
    input_tokens: input || 0,
    cached_input_tokens: cached || 0,
    output_tokens: output || 0,
    reasoning_output_tokens: reasoning || 0,
  }
}
export function extractCodexDmTurns(input, { sinceMs = 0, excluded = {} } = {}) {
  const floor = Number.isFinite(sinceMs) && sinceMs > 0 ? sinceMs : 0
  const list = Array.isArray(input) ? input : input?.turns || []
  const out = []
  let running = false
  for (const meta of list) {
    if (!isPlainObject(meta) || meta.source === 'group' ||
        excluded.codexTurnIds?.has(meta.id) || excluded.codexJobIds?.has(meta.job_id)) continue
    const rawStatus = typeof meta.status === 'string' ? meta.status : ''
    const status = CODEX_PROGRESS_STATUS_MAP[rawStatus]
    if (!status) continue
    const id = typeof meta.job_id === 'string' && meta.job_id.trim()
      ? meta.job_id.trim()
      : meta.id
    if (!id) continue
    let finishedAt = parseTimeMs(meta.finished_at)
    if (!Number.isFinite(finishedAt)) finishedAt = parseTimeMs(meta.updated_at)
    if (!Number.isFinite(finishedAt)) finishedAt = parseTimeMs(meta.created_at)
    if (!Number.isFinite(finishedAt)) continue
    if (status === 'running') running = true
    if (!(finishedAt > floor)) continue
    const reply = typeof meta.reply_text === 'string' ? meta.reply_text.trim() : ''
    const usage = pickCodexUsage(meta.usage)
    out.push({
      id,
      userText: typeof meta.user_text === 'string' ? meta.user_text : '',
      replyText: reply,
      finishedAt,
      status,
      ...(usage ? { usage } : {}),
    })
  }
  out.sort((a, b) => a.finishedAt - b.finishedAt)
  return { turns: out.slice(-DM_PROGRESS_MAX_TURNS), running }
}

/**
 * Window boundary: max(latest group message createdAt, latest finished run
 * finishedAt). Active runs (running/queued/waiting_handoff) do not count.
 */
export function computeDmProgressSinceMs(room) {
  let since = 0
  for (const m of Array.isArray(room && room.messages) ? room.messages : []) {
    const t = toPositiveMs(m && m.createdAt)
    if (t > since) since = t
  }
  for (const r of Array.isArray(room && room.runs) ? room.runs : []) {
    if (!isPlainObject(r)) continue
    if (r.status === 'running' || r.status === 'queued' || r.status === 'waiting_handoff') continue
    const t = parseTimeMs(r.finishedAt)
    if (Number.isFinite(t) && t > since) since = t
  }
  return since
}

/** Collect group-originated Gemini turnIds and intranet requestIds from room runs. */
export function collectGroupTurnExclusions(runs) {
  const geminiTurnIds = new Set()
  const codexJobIds = new Set()
  const codexTurnIds = new Set()
  function excludeCodex(member) {
    if (member.jobId) codexJobIds.add(member.jobId)
    if (member.turnId) codexTurnIds.add(member.turnId)
  }
  const intranetRequestIds = new Set()
  for (const run of Array.isArray(runs) ? runs : []) {
    if (!isPlainObject(run)) continue
    for (const m of Array.isArray(run.members) ? run.members : []) {
      if (!isPlainObject(m)) continue
      excludeCodex(m)
      if (typeof m.turnId === 'string' && m.turnId) geminiTurnIds.add(m.turnId)
      if (typeof m.remoteRequestId === 'string' && m.remoteRequestId) intranetRequestIds.add(m.remoteRequestId)
    }
    const s = run.synthesis
    if (isPlainObject(s)) {
      excludeCodex(s)
      if (typeof s.turnId === 'string' && s.turnId) geminiTurnIds.add(s.turnId)
      if (typeof s.remoteRequestId === 'string' && s.remoteRequestId) intranetRequestIds.add(s.remoteRequestId)
    }
  }
  return { geminiTurnIds, intranetRequestIds, codexJobIds, codexTurnIds }
}

/** Match the room member backing one DM progress employee, with default fallbacks. */
export function resolveDmEmployeeIdentity(group, employee) {
  const members = Array.isArray(group && group.members) ? group.members.filter(isPlainObject) : []
  let member = null
  if (employee === 'gemini') {
    member = members.find(m => m.id === 'gemini') || members.find(m => m.provider === 'gemini') || null
  } else if (employee === 'intranet') {
    member = members.find(m => m.id === 'intranet') || members.find(m => m.defaultChannel === 'intranet') || null
  } else if (employee === 'codex') {
    member = members.find(m => m.id === 'codex') || members.find(m => m.provider === 'codex') || null
  } else if (employee === 'deepseek') {
    member = members.find(m => m.id === 'deepseek')
      || members.find(m => m.provider === 'deepseek' && m.defaultChannel !== 'intranet')
      || members.find(m => m.provider === 'deepseek')
      || null
  }
  const fallback = DM_DEFAULT_DISPLAY_NAMES[employee] || employee
  const memberId = member && typeof member.id === 'string' && member.id ? member.id : employee
  const displayName = member && typeof member.displayName === 'string' && member.displayName.trim()
    ? member.displayName.trim()
    : fallback
  return { employee, memberId, displayName }
}

/** Assemble the public response body from per-employee extracted turns. */
export function buildDmProgressResponse({
  group = null,
  groupId = '',
  anchorSessionId = '',
  sinceMs = 0,
  partial = false,
  generatedAt = new Date().toISOString(),
  sources = {},
} = {}) {
  const items = []
  for (const employee of DM_PROGRESS_EMPLOYEES) {
    const src = sources[employee] && typeof sources[employee] === 'object' ? sources[employee] : {}
    const rawTurns = Array.isArray(src.turns)
      ? src.turns.filter(t => isPlainObject(t) && Number.isFinite(t.finishedAt))
      : []
    if (rawTurns.length === 0) continue
    const sorted = rawTurns.slice().sort((a, b) => (a.finishedAt - b.finishedAt) || String(a.id || '').localeCompare(String(b.id || '')))
    const latest = sorted[sorted.length - 1]
    const statusOf = (t) => (t && (t.status === 'done' || t.status === 'failed' || t.status === 'running') ? t.status : null)
    let latestSummary = clipProgressText(latest.replyText, DM_PROGRESS_SUMMARY_MAX_CHARS)
    if (!latestSummary) {
      // Only sources that explicitly carry a status (Codex) project turns with
      // no reply text (running/failed). Label them honestly, never fake a reply.
      const latestStatus = statusOf(latest)
      if (latestStatus === 'running') latestSummary = '正在处理…'
      else if (latestStatus === 'failed') latestSummary = '本轮未返回内容。'
    }
    if (!latestSummary) continue
    const ident = resolveDmEmployeeIdentity(group, employee)
    const turns = sorted.slice(-DM_PROGRESS_MAX_TURNS).map((t, i) => {
      const out = {
        id: typeof t.id === 'string' && t.id ? t.id : `${employee}-turn-${i + 1}`,
        userText: clipProgressText(t.userText, DM_PROGRESS_USER_MAX_CHARS),
        replyText: clipProgressText(t.replyText, DM_PROGRESS_REPLY_MAX_CHARS),
        finishedAt: t.finishedAt,
      }
      const status = statusOf(t)
      if (status) out.status = status
      if (isPlainObject(t.usage)) out.usage = t.usage
      return out
    })
    items.push({
      employee: ident.employee,
      memberId: ident.memberId,
      displayName: ident.displayName,
      turnCount: sorted.length,
      latestAt: latest.finishedAt,
      latestSummary,
      running: src.running === true,
      turns,
    })
  }
  items.sort((a, b) => a.latestAt - b.latestAt)
  return {
    ok: true,
    groupId,
    anchorSessionId,
    sinceMs: Number.isFinite(sinceMs) && sinceMs > 0 ? sinceMs : 0,
    partial: partial === true,
    generated_at: generatedAt,
    items,
  }
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      reject(Object.assign(new Error('dm-progress source timeout'), { code: 'DM_PROGRESS_TIMEOUT' }))
    }, Math.max(1, ms))
    timer.unref?.()
    Promise.resolve(promise).then(
      (v) => { if (!settled) { settled = true; clearTimeout(timer); resolve(v) } },
      (e) => { if (!settled) { settled = true; clearTimeout(timer); reject(e) } },
    )
  })
}

async function fetchIntranetTasks({ origin, anchorSessionId, fetchImpl, timeoutMs }) {
  const base = typeof origin === 'string' ? origin.replace(/\/+$/, '') : ''
  if (!base) throw new Error('loopback origin unavailable')
  if (typeof fetchImpl !== 'function') throw new Error('fetch unavailable')
  const url = `${base}/dsh-relay/api/snapshot?dsh_session_id=${encodeURIComponent(anchorSessionId)}`
  const controller = typeof AbortController === 'function' ? new AbortController() : null
  const timer = controller ? setTimeout(() => { try { controller.abort() } catch { /* ignore */ } }, Math.max(1, timeoutMs)) : null
  timer?.unref?.()
  try {
    const res = await fetchImpl(url, {
      method: 'GET',
      headers: { accept: 'application/json' },
      cache: 'no-store',
      ...(controller ? { signal: controller.signal } : {}),
    })
    if (!res || res.ok === false || (typeof res.status === 'number' && res.status !== 200)) throw new Error('relay snapshot failed')
    const json = typeof res.json === 'function' ? await res.json() : res
    if (!json || !Array.isArray(json.tasks)) throw new Error('relay snapshot malformed')
    return json.tasks
  } finally {
    if (timer) clearTimeout(timer)
  }
}

/**
 * On-demand read-only projector with a small in-memory TTL cache for the API
 * (`groupId + anchorSessionId`, default 3000ms). `refresh: true` recomputes;
 * `useCache: false` (runner injection) neither reads nor writes the cache.
 * Every source is isolated: failure/timeout sets `partial: true` only.
 */
export function createDmProgressService({
  store = null,
  now = Date.now,
  getDeepSeekEvents = null,
  getGeminiSnapshot = null,
  getLoopbackOrigin = null,
  getCodexSnapshot = null,
  fetchImpl = typeof fetch === 'function' ? fetch.bind(globalThis) : null,
  cacheTtlMs = DM_PROGRESS_TTL_MS,
  sourceTimeoutMs = 1500,
  intranetTimeoutMs = 2000,
  injectTimeoutMs = 1500,
} = {}) {
  const cache = new Map()
  const keyOf = (groupId, anchorSessionId) => `${groupId}\u0000${anchorSessionId}`
  const degraded = { partial: true, turns: [], running: false }

  async function readDeepSeek(anchorSessionId, timeoutMs, sinceMs) {
    if (typeof getDeepSeekEvents !== 'function') return degraded
    try {
      const records = await withTimeout(Promise.resolve().then(() => getDeepSeekEvents(anchorSessionId)), timeoutMs)
      return { partial: false, ...extractDeepSeekDmTurns(records, { sinceMs }) }
    } catch { return degraded }
  }

  async function readGemini(anchorSessionId, timeoutMs, sinceMs, excludedTurnIds) {
    if (typeof getGeminiSnapshot !== 'function') return degraded
    try {
      const snap = await withTimeout(Promise.resolve().then(() => getGeminiSnapshot(anchorSessionId)), timeoutMs)
      if (!snap || typeof snap !== 'object') return degraded
      const turns = Array.isArray(snap.turns) ? snap.turns : []
      return { partial: false, ...extractGeminiDmTurns(turns, { sinceMs, excludedTurnIds }) }
    } catch { return degraded }
  }

  async function readIntranet(anchorSessionId, timeoutMs, sinceMs, excludedRequestIds) {
    try {
      const origin = typeof getLoopbackOrigin === 'function'
        ? getLoopbackOrigin()
        : (typeof getLoopbackOrigin === 'string' ? getLoopbackOrigin : '')
      if (!origin || typeof fetchImpl !== 'function') return degraded
      const cap = Math.min(intranetTimeoutMs, timeoutMs)
      const tasks = await withTimeout(fetchIntranetTasks({ origin, anchorSessionId, fetchImpl, timeoutMs: cap }), cap)
      return { partial: false, ...extractIntranetDmTurns(tasks, { sinceMs, excludedRequestIds }) }
    } catch { return degraded }
  }

  async function readCodex(anchor, timeoutMs, sinceMs, excluded) {
    if (!anchor || !getCodexSnapshot) return { partial: false, turns: [], running: false }
    try {
      const snapshot = await withTimeout(Promise.resolve().then(() => getCodexSnapshot(anchor)), timeoutMs)
      return { partial: snapshot?.partial === true, ...extractCodexDmTurns(snapshot, { sinceMs, excluded }) }
    } catch {
      return degraded
    }
  }

  async function compute({ groupId, anchorSessionId, sinceMsOverride, timeoutMs }) {
    let detail = null
    if (store && typeof store.getGroupDetail === 'function') {
      try { detail = store.getGroupDetail(groupId, { limit: 200 }) } catch { detail = null }
    }
    const room = detail && typeof detail === 'object'
      ? detail
      : { id: groupId, members: [], messages: [], runs: [] }
    const sinceMs = Number.isFinite(sinceMsOverride) && sinceMsOverride >= 0
      ? sinceMsOverride
      : computeDmProgressSinceMs(room)
    const excluded = collectGroupTurnExclusions(room.runs)
    const sourceTimeout = Math.max(20, Number.isFinite(timeoutMs) ? timeoutMs : sourceTimeoutMs)
    const [deepseek, gemini, intranet, codex] = await Promise.all([
      readDeepSeek(anchorSessionId, sourceTimeout, sinceMs),
      readGemini(anchorSessionId, sourceTimeout, sinceMs, excluded.geminiTurnIds),
      readIntranet(anchorSessionId, Math.min(Number.isFinite(timeoutMs) ? timeoutMs : intranetTimeoutMs, intranetTimeoutMs), sinceMs, excluded.intranetRequestIds),
      readCodex(anchorSessionId, sourceTimeout, sinceMs, excluded),
    ])
    return buildDmProgressResponse({
      group: room,
      groupId,
      anchorSessionId,
      sinceMs,
      partial: deepseek.partial || gemini.partial || intranet.partial || codex.partial,
      generatedAt: new Date(now()).toISOString(),
      sources: { deepseek, gemini, intranet, codex },
    })
  }

  async function project(options = {}) {
    const groupId = typeof options.groupId === 'string' ? options.groupId : ''
    const anchorSessionId = typeof options.anchorSessionId === 'string' ? options.anchorSessionId : ''
    const refresh = options.refresh === true
    const useCache = options.useCache !== false
    const timeoutMs = Number.isFinite(options.timeoutMs)
      ? options.timeoutMs
      : (useCache ? sourceTimeoutMs : injectTimeoutMs)
    const key = keyOf(groupId, anchorSessionId)
    if (useCache && !refresh) {
      const hit = cache.get(key)
      if (hit && now() - hit.at < cacheTtlMs) return hit.value
    }
    const value = await compute({
      groupId,
      anchorSessionId,
      sinceMsOverride: Number.isFinite(options.sinceMs) ? options.sinceMs : null,
      timeoutMs,
    })
    if (useCache) {
      cache.set(key, { at: now(), value })
      if (cache.size > 64) {
        const cutoff = now() - cacheTtlMs
        for (const [k, entry] of cache) {
          if (entry.at <= cutoff) cache.delete(k)
        }
        while (cache.size > 64) cache.delete(cache.keys().next().value)
      }
    }
    return value
  }

  return {
    project,
    getDmProgress: (opts = {}) => project({ ...opts, useCache: true }),
    getInjectProgress: (opts = {}) => project({
      ...opts,
      refresh: true,
      useCache: false,
      timeoutMs: Math.min(Number.isFinite(opts.timeoutMs) ? opts.timeoutMs : injectTimeoutMs, injectTimeoutMs),
    }),
    invalidate(groupId) {
      if (typeof groupId !== 'string' || !groupId) { cache.clear(); return }
      for (const k of Array.from(cache.keys())) {
        if (k.startsWith(groupId + '\u0000')) cache.delete(k)
      }
    },
    clearCache() { cache.clear() },
    cacheSize: () => cache.size,
    options: { cacheTtlMs, sourceTimeoutMs, intranetTimeoutMs, injectTimeoutMs },
  }
}
