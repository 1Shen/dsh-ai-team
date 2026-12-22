// v3 Group Chat host orchestrator:
// - Per-group serial queue + global concurrency cap (<= 2 concurrent runs)
// - Parallel round-1 model execution + optional single DeepSeek local synthesis
// - No automatic follow-up loops (user messages are the sole trigger)
// - In-memory burn-on-read verification code store (never persisted)
// - Shared memory retrieval + auto task memory + restart recovery
import { createHash } from 'node:crypto'
import {
  MAX_USER_TEXT_CHARS,
  DEFAULT_MEMBER_TIMEOUT_SEC,
  MAX_PROFILE_INJECT_ITEMS,
  MAX_PROFILE_INJECT_CHARS,
  makeId,
  resolveRoute,
  selectMemories,
  selectUserProfile,
  detectSensitiveContent,
  buildAutoTaskMemoryPayload,
  redactSensitiveText,
  normalizeToneMode,
  DEFAULT_INTRANET_KEYWORDS,
} from './group-store.js'
import { resolveToneMode, resolvePersonaCard } from './group-personas.js'
import { resolveStickyMemberEffort, buildEffortPlan, normalizeEffortChoice } from './group-effort.js'
import { isGeminiQuotaExhausted, isGeminiQuotaError, quotaSummaryForHandoff } from './group-gemini-quota.js'
import { cleanVoiceText } from './group-text-clean.js'
import { CONTEXT_LIMITS } from './group-context.js'
import { createAutoHandoff } from './group-auto-handoff.js'
import { EMPLOYEE_BUSY_MESSAGES } from './group-adapters.js'
import {
  clipProgressText,
  DM_DEFAULT_DISPLAY_NAMES,
  DM_PROGRESS_MAX_GROUP_SYNC_LINES,
  DM_PROGRESS_SUMMARY_MAX_CHARS,
} from './group-dm-progress.js'

const MAX_GLOBAL_CONCURRENT_RUNS = 4
const DEFAULT_GEMINI_BUSY_WAIT_MS = 120_000
const DEFAULT_GEMINI_BUSY_RETRY_MS = 3_500
// v5 Gemini App manual handoff (group Gemini member only).
export const MAX_HANDOFF_PROMPT_CHARS = 30_000
export const HANDOFF_WAIT_REASON = '等待 Gemini App 接续'
export const HANDOFF_SKIP_ERROR = '已跳过（额度不足，未用 Gemini App 接续）'
export const HANDOFF_WAITING_STATUS = 'waiting_handoff'
export const GROUP_HANDOFF_MAX_TASK_CHARS = 300
export const GROUP_HANDOFF_MAX_REPORT_CHARS = 260
function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function normInline(v) {
  return String(v ?? '').replace(/\s+/g, ' ').trim()
}

// v22: ChatGPT (Codex) is a first-class text member alongside DeepSeek / Gemini.
const TEXT_PROVIDER_KINDS = new Set(['deepseek', 'gemini', 'codex'])

function isTextCapableMember(m) {
  return !!(m && m.enabled !== false && TEXT_PROVIDER_KINDS.has(m.provider))
}

/** Controlled effort warning: reject anything that looks like a path/stack/secret. */
function sanitizeEffortWarning(warning, activeCodes = []) {
  const msg = typeof warning === 'string' ? warning.trim() : ''
  if (!msg || msg.length > 260) return ''
  if (/[A-Za-z]:[\\/]|\\\\|-----BEGIN|Bearer\s+|Traceback|at\s+\S+\s*\(/i.test(msg)) return ''
  if (detectSensitiveContent(msg, activeCodes).sensitive) return ''
  return msg
}

/**
 * Convert an adapter effort result into the fields recorded on a run member /
 * synthesis snapshot. Never claims applied:true when the adapter did not
 * report it; an explicit applied:false keeps the planned value only in
 * effortRequested, sets effort null and records a controlled warning.
 */
function buildEffortRecord({ requested, resEffort = null, provider = null }) {
  const req = typeof requested === 'string' && requested ? requested : null
  const info = resEffort && typeof resEffort === 'object' ? resEffort : null
  if (!req) return { effort: null, effortRequested: null, effortApplied: null }
  const applied = info && typeof info.applied === 'boolean' ? info.applied : null
  const warning = info && typeof info.warning === 'string' ? sanitizeEffortWarning(info.warning) : ''
  if (applied === false) {
    return {
      effort: null,
      effortRequested: req,
      effortApplied: false,
      ...(provider === 'gemini' && info && typeof info.model === 'string' && info.model ? { effortModel: info.model } : {}),
      ...(warning ? { effortWarning: warning } : {}),
    }
  }
  const level = info && typeof info.level === 'string' && info.level ? info.level : req
  return {
    effort: level,
    effortRequested: req,
    effortApplied: applied,
    ...(provider === 'gemini'
      ? { effortModel: info && typeof info.model === 'string' && info.model ? info.model : ((level === 'medium' || level === 'high') ? 'gemini-4-neon-' + level : null) }
      : {}),
    ...(warning ? { effortWarning: warning } : {}),
  }
}

function sleepAbortable(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      const e = new Error('已取消。')
      e.name = 'AbortError'
      e.code = 'ABORTED'
      reject(e)
      return
    }
    const timer = setTimeout(() => {
      if (signal && onAbort) {
        try { signal.removeEventListener('abort', onAbort) } catch { /* ignore */ }
      }
      resolve()
    }, ms)
    timer.unref?.()
    const onAbort = () => {
      clearTimeout(timer)
      const e = new Error('已取消。')
      e.name = 'AbortError'
      e.code = 'ABORTED'
      reject(e)
    }
    if (signal) signal.addEventListener('abort', onAbort, { once: true })
  })
}

/** Cleaned model-facing task text for a run (raw text stays on run.text). */
function modelTaskTextOf(run) {
  if (!run || typeof run !== 'object') return ''
  if (typeof run.modelAugmentedText === 'string' && run.modelAugmentedText) return run.modelAugmentedText
  if (typeof run.modelText === 'string' && run.modelText) return run.modelText
  if (typeof run.augmentedText === 'string' && run.augmentedText) return run.augmentedText
  return typeof run.text === 'string' ? run.text : ''
}

function sanitizeQuotedMessageIds(raw) {
  if (!Array.isArray(raw)) return []
  const out = []
  const seen = new Set()
  for (const v of raw) {
    if (typeof v !== 'string') continue
    const id = v.trim()
    if (!id || seen.has(id)) continue
    seen.add(id)
    out.push(id)
    if (out.length >= CONTEXT_LIMITS.quoteMaxExplicit) break
  }
  return out
}

function recallSnapshots(selected) {
  return (Array.isArray(selected) ? selected : []).slice(0, 10).map(m => ({
    id: String(m.id || ''),
    title: String(m.title || '').slice(0, 120),
    scope: m.scope === 'global' ? 'global' : String(m.scope || ''),
    kind: String(m.kind || ''),
    updatedAt: Number(m.updatedAt || m.createdAt || 0) || 0,
    chars: typeof m.content === 'string' ? m.content.length : 0,
    pinned: m.pinned === true,
  }))
}

function buildContextTrace({ channel, memSel, recentTrace, confirmedLines, taskText }) {
  const recent = recentTrace || {}
  return {
    version: 1,
    at: new Date().toISOString(),
    channel: channel || '',
    memory: {
      ids: Array.isArray(memSel?.ids) ? memSel.ids.slice() : [],
      snapshots: recallSnapshots(memSel?.selected),
      chars: typeof memSel?.text === 'string' ? memSel.text.length : 0,
    },
    recent: {
      hot: recent.hot && typeof recent.hot === 'object' ? recent.hot : { turnIds: [], messageIds: [], truncatedMessageIds: [], omittedCount: 0, chars: 0 },
      cards: recent.cards && typeof recent.cards === 'object' ? recent.cards : { turnIds: [], omittedCount: 0, chars: 0 },
      expanded: Array.isArray(recent.expanded) ? recent.expanded : [],
      chars: Number(recent.chars) || 0,
    },
    profile: {
      confirmed: Array.isArray(confirmedLines) ? confirmedLines.length : 0,
      inferred: 0,
      rulesOnly: channel === 'intranet',
    },
    taskChars: typeof taskText === 'string' ? taskText.length : 0,
    totalChars: (typeof memSel?.text === 'string' ? memSel.text.length : 0) + (Number(recent.chars) || 0) + (typeof taskText === 'string' ? taskText.length : 0),
  }
}

/**
 * Format "关于你" entries into prompt lines under a title+content budget.
 * Budget counts title.length + content.length only (as designed). When the
 * next entry does not fit, its content is clipped to the remaining budget and
 * all later entries are skipped.
 */
function formatProfileLines(memories, { groupId, confirmedOnly, maxItems, maxChars, inferredOnly = false, kinds = null }) {
  let list = selectUserProfile(memories, { groupId, confirmedOnly, kinds })
  if (inferredOnly) list = list.filter(m => m.confidence === 'inferred')
  const lines = []
  let used = 0
  for (const m of list) {
    if (lines.length >= maxItems) break
    const title = normInline(m.title)
    const content = normInline(m.content)
    const tag = `[${m.kind}${m.pinned === true ? '|置顶' : ''}${m.confidence === 'inferred' ? '|推断' : ''}]`
    const cost = title.length + content.length
    const remaining = maxChars - used
    if (cost <= remaining) {
      lines.push(`- ${tag} ${title}：${content}`)
      used += cost
      continue
    }
    const titleCost = title.length
    if (remaining > titleCost + 12) {
      const clipped = content.slice(0, Math.max(1, remaining - titleCost - 1)) + '…'
      lines.push(`- ${tag} ${title}：${clipped}`)
      used += titleCost + clipped.length
    }
    break
  }
  return lines
}

/** Confirmed "关于你" lines injected into member and synthesis prompts. */
function buildConfirmedProfileLines(memories, groupId, { kinds = null } = {}) {
  return formatProfileLines(memories, {
    groupId,
    confirmedOnly: true,
    maxItems: MAX_PROFILE_INJECT_ITEMS,
    maxChars: MAX_PROFILE_INJECT_CHARS,
    kinds,
  })
}

const GEMINI_MAX_PROMPT_CHARS = 26_000

function buildToneBrief({ tone, employee = null, member = null, personas = [] } = {}) {
  const provider = (employee && employee.provider) || (member && member.provider) || (tone && tone.provider) || ''
  const mode = tone && tone.mode === 'casual' ? 'casual' : 'work'
  const card = resolvePersonaCard({ personas, employee: employee || member || null, provider, mode })
  const name = card && typeof card.name === 'string' ? card.name.trim() : ''
  const prompt = card && typeof card.systemPrompt === 'string' ? card.systemPrompt.replace(/\s+/g, ' ').trim() : ''
  const brief = [name, prompt].filter(Boolean).join('：')
    || (mode === 'casual' ? '闲聊模式：自然轻松的日常汉语，不谄媚不做作' : '工作模式：专业、直接、务实，先给结论再给依据')
  return brief.length > 700 ? brief.slice(0, 699) + '…' : brief
}

/** v20: the one unified session of a room = its native anchor session S. */
function roomSessionIdOf(group) {
  return group && typeof group.anchorSessionId === 'string' && group.anchorSessionId ? group.anchorSessionId : ''
}

/** v20 reserved requestId prefix marking turns started by the group layer. */
function groupRequestId(runId, suffix) {
  return `ec-grp:${String(runId || '')}:${String(suffix || '')}`
}

// ---------------------------------------------------------------------------
// v21 parallel scheduling: per-member channel slots inside one group.
// Local DeepSeek -> deepseek:local, intranet DeepSeek -> deepseek:intranet,
// Gemini (agy) -> gemini:agy. Runs sharing ANY slot in the same group are
// mutually exclusive; unrelated slots may execute in parallel.
// ---------------------------------------------------------------------------
function memberSlotOfChannel(channel, memberId = '') {
  const ch = typeof channel === 'string' ? channel.trim().toLowerCase() : ''
  const id = typeof memberId === 'string' ? memberId : ''
  if (ch === 'intranet') return 'deepseek:intranet'
  if (ch === 'agy' || ch === 'gemini' || ch === 'gemini-app') return 'gemini:agy'
  if (ch === 'codex') return 'codex:codex'
  if (id === 'codex' && !ch) return 'codex:codex'
  if (ch === 'local') return id === 'gemini' ? 'gemini:agy' : (id === 'codex' ? 'codex:codex' : 'deepseek:local')
  if (id === 'gemini') return 'gemini:agy'
  if (id === 'codex') return 'codex:codex'
  if (id === 'deepseek') return ch ? `deepseek:${ch}` : 'deepseek:local'
  return id && ch ? `${id}:${ch}` : ''
}

/** Channel-key slots occupied by one run (from run.members, or called + channels fallback). */
export function memberSlotsOfRun(run) {
  const slots = new Set()
  if (!run || typeof run !== 'object') return slots
  const list = Array.isArray(run.members) && run.members.length > 0
    ? run.members
    : (Array.isArray(run.called)
        ? run.called.map(id => ({ memberId: id, channel: run.channels && run.channels[id] }))
        : [])
  for (const m of list) {
    if (!m || typeof m !== 'object') continue
    const id = typeof m.memberId === 'string' ? m.memberId : ''
    if (!id) continue
    let channel = typeof m.channel === 'string' && m.channel ? m.channel : ''
    if (!channel && run.channels && typeof run.channels[id] === 'string') channel = run.channels[id]
    if (!channel) channel = id === 'gemini' ? 'agy' : (id === 'codex' ? 'codex' : 'local')
    const slot = memberSlotOfChannel(channel, id)
    if (slot) slots.add(slot)
  }
  return slots
}

const DM_PROGRESS_INJECT_TIMEOUT_MS = 1500
// Local display-name fallback for the codex DM-progress source. group-dm-progress
// owns DM_DEFAULT_DISPLAY_NAMES; this keeps codex injection working even if
// that table lags behind.
const DM_DISPLAY_NAME_FALLBACK = Object.freeze({ codex: 'ChatGPT' })

/** Which DM-progress employee a group member message belongs to (channel-aware for intranet). */
function groupEmployeeOfMemberMessage(m) {
  if (!m || m.role !== 'member') return ''
  const channel = typeof m.channel === 'string' ? m.channel : ''
  const memberId = typeof m.memberId === 'string' ? m.memberId : ''
  if (channel === 'intranet' || memberId === 'intranet') return 'intranet'
  if (memberId === 'gemini' || channel === 'agy' || channel === 'gemini-app') return 'gemini'
  if (memberId === 'codex' || channel === 'codex') return 'codex'
  if (memberId === 'deepseek') return 'deepseek'
  return memberId
}

function messageCreatedAtMs(m) {
  const n = Number(m && m.createdAt)
  return Number.isFinite(n) && n > 0 ? n : 0
}

/**
 * v20 compact cross-employee sync: only the latest conclusion of each OTHER
 * member since this member's own last participation (one line per member).
 */
function buildMemberDeltaEntries(messages, memberId) {
  const list = Array.isArray(messages) ? messages : []
  let lastSelfIdx = -1
  for (let i = list.length - 1; i >= 0; i--) {
    const m = list[i]
    if (m && m.role === 'member' && m.memberId === memberId) { lastSelfIdx = i; break }
  }
  const latest = new Map()
  for (let i = lastSelfIdx + 1; i < list.length; i++) {
    const m = list[i]
    if (!m || m.role !== 'member' || !m.memberId || m.memberId === memberId) continue
    const txt = String(m.text || '').replace(/\s+/g, ' ').trim()
    if (!txt) continue
    const name = normInline(m.displayName || m.memberId) || m.memberId
    const oneLine = txt.length > 300 ? txt.slice(0, 299) + '…' : txt
    if (latest.has(m.memberId)) latest.delete(m.memberId)
    latest.set(m.memberId, {
      at: messageCreatedAtMs(m),
      line: `- ${name}：${oneLine}`,
      employee: groupEmployeeOfMemberMessage(m),
    })
  }
  return [...latest.values()]
}

function resolveDmProgressSafe(dmProgress, { group, groupId, sinceMs, timeoutMs }) {
  if (!dmProgress || typeof dmProgress.project !== 'function') return Promise.resolve(null)
  const anchorSessionId = roomSessionIdOf(group)
  if (!anchorSessionId) return Promise.resolve(null)
  return new Promise((resolve) => {
    let settled = false
    const finish = (value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(value)
    }
    const timer = setTimeout(() => finish(null), timeoutMs)
    timer.unref?.()
    Promise.resolve()
      .then(() => dmProgress.project({
        groupId,
        anchorSessionId,
        sinceMs,
        refresh: true,
        useCache: false,
        timeoutMs,
      }))
      .then((res) => finish(res || null), () => finish(null))
  })
}

/**
 * v20 Phase 2 compact cross-employee sync. Besides other members' latest group
 * conclusions since this member's own last participation, append other
 * employees' latest completed PRIVATE DM conclusion (`latestAt >
 * lastSelfGroupMsgAt`) unless that employee already posted a newer group
 * conclusion after the DM turn. The read-only projection is bounded to
 * <= 1500ms and silently degrades to the pure group delta on any failure, so
 * sending is never blocked by a DM source. Combined lines stay <= 6.
 */
async function buildMemberDeltaSection({ messages, memberId, selfEmployee, group, groupId, dmProgress }) {
  const list = Array.isArray(messages) ? messages : []
  const groupEntries = buildMemberDeltaEntries(list, memberId)
  let lastSelfGroupMsgAt = 0
  const lastGroupAtByEmployee = new Map()
  for (const m of list) {
    if (!m || m.role !== 'member' || !m.memberId) continue
    const employee = groupEmployeeOfMemberMessage(m)
    if (!employee) continue
    const at = messageCreatedAtMs(m)
    if (at > (lastGroupAtByEmployee.get(employee) || 0)) lastGroupAtByEmployee.set(employee, at)
    if (employee === selfEmployee && at > lastSelfGroupMsgAt) lastSelfGroupMsgAt = at
  }
  const dmEntries = []
  if (selfEmployee && dmProgress) {
    const projection = await resolveDmProgressSafe(dmProgress, {
      group,
      groupId,
      sinceMs: lastSelfGroupMsgAt,
      timeoutMs: DM_PROGRESS_INJECT_TIMEOUT_MS,
    })
    const items = projection && Array.isArray(projection.items) ? projection.items : []
    for (const item of items) {
      if (!item || typeof item !== 'object') continue
      const employee = typeof item.employee === 'string' ? item.employee : ''
      if (!employee || employee === selfEmployee || (!DM_DEFAULT_DISPLAY_NAMES[employee] && !DM_DISPLAY_NAME_FALLBACK[employee])) continue
      if (!(Number(item.turnCount) > 0)) continue
      const latestAt = Number(item.latestAt)
      if (!Number.isFinite(latestAt) || !(latestAt > lastSelfGroupMsgAt)) continue
      // That employee already posted a newer group conclusion: group wins.
      if ((lastGroupAtByEmployee.get(employee) || 0) > latestAt) continue
      const summary = normInline(item.latestSummary)
      if (!summary) continue
      const name = normInline(item.displayName) || DM_DEFAULT_DISPLAY_NAMES[employee] || DM_DISPLAY_NAME_FALLBACK[employee]
      const line = clipProgressText(`- ${name}（私聊最新结论）：${summary}`, DM_PROGRESS_SUMMARY_MAX_CHARS)
      dmEntries.push({ at: latestAt, line })
    }
  }
  if (dmEntries.length === 0) {
    // Byte-for-byte the pre-Phase-2 group-only delta.
    return groupEntries.slice(-DM_PROGRESS_MAX_GROUP_SYNC_LINES).map(e => e.line).join('\n')
  }
  const merged = [
    ...groupEntries.map((e, i) => ({ at: e.at, line: e.line, seq: i })),
    ...dmEntries.map((e, i) => ({ at: e.at, line: e.line, seq: groupEntries.length + i })),
  ]
  merged.sort((a, b) => (a.at - b.at) || (a.seq - b.seq))
  return merged.slice(-DM_PROGRESS_MAX_GROUP_SYNC_LINES).map(e => e.line).join('\n')
}

function buildMemoryFingerprintSource(allMemories, groupId) {
  const scope = `group:${groupId}`
  // Auto-saved task summaries grow/touch on every run; they must not make the
  // config/memory fingerprint change each turn (the [群聊设定] block would then
  // be re-injected every time). Only user-owned/confirmed memories count.
  const list = (Array.isArray(allMemories) ? allMemories : []).filter(m => m && (m.scope === 'global' || m.scope === scope) && !(m.kind === 'task' && m.auto === true))
  return list.map(m => `${m.id || ''}:${m.updatedAt || m.createdAt || 0}:${m.scope || ''}:${m.confidence || ''}:${m.kind || ''}:${m.pinned === true ? 1 : 0}:${String(m.content || '').length}`).sort().join('|')
}

function computeMemberPromptFingerprint({ group, member, channel, toneBrief, memorySource }) {
  const payload = JSON.stringify({
    v: 3,
    groupName: group && group.name ? group.name : '',
    memberId: member && member.id ? member.id : '',
    displayName: member && member.displayName ? member.displayName : '',
    provider: member && member.provider ? member.provider : '',
    channel: channel || '',
    roleName: member && member.roleName ? member.roleName : '',
    prompt: member && member.prompt ? member.prompt : '',
    toneBrief: toneBrief || '',
    memorySource: memorySource || '',
  })
  return createHash('sha256').update(payload, 'utf8').digest('hex').slice(0, 24)
}

function assembleSlimPromptParts({ configLine, memoryLines, deltaLines, userText }) {
  const parts = []
  if (configLine) parts.push(configLine)
  if (memoryLines) parts.push(`[共享记忆]\n${memoryLines}`)
  if (deltaLines) parts.push(`[群聊同步]\n${deltaLines}`)
  parts.push(String(userText ?? ''))
  return parts.join('\n\n')
}

function clipTextToBudget(text, maxChars) {
  const s = typeof text === 'string' ? text : ''
  if (!s || maxChars <= 0) return ''
  if (s.length <= maxChars) return s
  if (maxChars <= 12) return s.slice(0, maxChars)
  return s.slice(0, maxChars - 8) + '\n…（已裁剪）'
}

/**
 * v20 slim prompt (locked templates A/B/C/D):
 *  A first use or config/memory changed -> [群聊设定]+[共享记忆]+[群聊同步]+userText
 *  B unchanged + other members spoke   -> [群聊同步]+userText
 *  C unchanged + nobody else spoke     -> userText only
 */
function buildSlimMemberPrompt({ group, member, includeConfig = false, memoryLines = '', toneBrief = '', deltaLines = '', userText = '' }) {
  const role = normInline(member && member.roleName) || '协作助手'
  const duty = normInline(member && member.prompt)
  const tone = normInline(toneBrief)
  const configLine = `[群聊设定 · ${normInline(group && group.name)}] 分工：${role}${duty ? `（${duty}）` : ''}；语气：${tone}。规则：只答自己职责，不替他人发言，不泄密；长交付落盘 docs/reports/；需交接时末尾附单行 GROUP_HANDOFF。交接对象可为房间内任意启用成员（DeepSeek / Gemini / ChatGPT(codex)，三方可任意互交）。格式示例：<!-- GROUP_HANDOFF {"to":"<memberId>","task":"<一句话交接任务>","report":"<可选工作区报告路径>","effort":"high"} -->（report 与 effort 可省略，effort 仅限 normal/high；不需要交接时不要输出该标记）。会话锁定时系统会保留目标成员档位以保护缓存，自动档只升不降。仅当确实需要对方接手下一步时才输出 GROUP_HANDOFF，任务已闭环或需等待用户拍板时严禁输出。`
  let cfg = includeConfig ? configLine : ''
  let mem = includeConfig ? String(memoryLines || '') : ''
  let delta = String(deltaLines || '')
  let usr = String(userText ?? '')
  let out = assembleSlimPromptParts({ configLine: cfg, memoryLines: mem, deltaLines: delta, userText: usr })
  if (member && member.provider === 'gemini' && out.length > GEMINI_MAX_PROMPT_CHARS) {
    const clip = (val, excess) => {
      if (!val || excess <= 0) return val
      const keep = Math.max(0, val.length - excess - 16)
      return keep > 40 ? clipTextToBudget(val, keep) : ''
    }
    if (out.length > GEMINI_MAX_PROMPT_CHARS) { mem = clip(mem, out.length - GEMINI_MAX_PROMPT_CHARS); out = assembleSlimPromptParts({ configLine: cfg, memoryLines: mem, deltaLines: delta, userText: usr }) }
    if (out.length > GEMINI_MAX_PROMPT_CHARS) { delta = clip(delta, out.length - GEMINI_MAX_PROMPT_CHARS); out = assembleSlimPromptParts({ configLine: cfg, memoryLines: mem, deltaLines: delta, userText: usr }) }
    if (out.length > GEMINI_MAX_PROMPT_CHARS) { cfg = clip(cfg, out.length - GEMINI_MAX_PROMPT_CHARS); out = assembleSlimPromptParts({ configLine: cfg, memoryLines: mem, deltaLines: delta, userText: usr }) }
    if (out.length > GEMINI_MAX_PROMPT_CHARS) { usr = clip(usr, out.length - GEMINI_MAX_PROMPT_CHARS); out = assembleSlimPromptParts({ configLine: cfg, memoryLines: mem, deltaLines: delta, userText: usr }) }
  }
  return out
}

/** v20 template D: compact synthesis header + one bullet per member result. */
function buildSynthesisPrompt({ memberResults }) {
  const lines = ['[群聊整合] 汇总本轮各成员观点，给出简洁结论、分歧点与建议下一步（不替他人发言，不编造未核实事实）。']
  for (const r of Array.isArray(memberResults) ? memberResults : []) {
    if (!r) continue
    const name = normInline(r.displayName || r.memberId || '成员') || '成员'
    let text
    if (r.status === 'done') text = String(r.text || '').replace(/\s+/g, ' ').trim() || '（无文字回复）'
    else if (r.status === 'skipped') text = `未参与（${normInline(r.error || HANDOFF_SKIP_ERROR)}）`
    else text = `未完成（${normInline(r.error || '未返回结果')}）`
    if (text.length > 6000) text = text.slice(0, 5999) + '…'
    lines.push(`- ${name}：${text}`)
  }
  return lines.join('\n')
}

/**
 * Find the first parseable JSON object inside model text (tolerates ```json
 * fences, leading/trailing prose). Returns the object or null.
 */
export function extractFirstJsonObject(text) {
  const s = String(text ?? '')
  for (let start = s.indexOf('{'); start !== -1; start = s.indexOf('{', start + 1)) {
    let depth = 0
    let inStr = false
    let esc = false
    for (let i = start; i < s.length; i++) {
      const ch = s[i]
      if (inStr) {
        if (esc) esc = false
        else if (ch === '\\') esc = true
        else if (ch === '"') inStr = false
        continue
      }
      if (ch === '"') { inStr = true; continue }
      if (ch === '{') depth += 1
      else if (ch === '}') {
        depth -= 1
        if (depth === 0) {
          const slice = s.slice(start, i + 1)
          try {
            const parsed = JSON.parse(slice)
            if (isPlainObject(parsed)) return parsed
          } catch { /* not JSON: try the next '{' */ }
          break
        }
      }
    }
  }
  return null
}

export const ASSIGNMENT_PROMPT_MAX_CHARS = 2000
export const ASSIGNMENT_SUMMARY_MAX_CHARS = 600

export function buildAssignmentGenerationPrompt({ group, prompt }) {
  const members = (Array.isArray(group?.members) ? group.members : []).filter(m => isTextCapableMember(m))
  const memberText = members.length
    ? members.map(m => `- id=${normInline(m.id)}｜显示名=${normInline(m.displayName || m.id)}｜提供方=${m.provider}｜当前分工=${normInline(m.roleName || '（未设置）')}`).join('\n')
    : '（当前房间没有启用且支持文本生成的员工）'
  const cleanPrompt = String(prompt ?? '').trim()
  return [
    '你是员工中心的分工规划助手。请根据用户目标，只为当前房间现有员工提出一份分工草案。不能新增、删除或安装员工，不能改变启用状态、默认呼叫或通道配置。',
    `【房间】\n${group?.name || ''}`,
    `【现有可用员工（按房间顺序）】\n${memberText}`,
    `【用户目标】\n${cleanPrompt}`,
    [
      '【输出要求】',
      '只输出一个 JSON object，不要输出 Markdown 解释、方案正文或 JSON 之外的文字。结构必须为：',
      '{"summary":"对分工思路的一句话概括（≤200字）","assignments":[{"employeeId":"现有员工id，可省略","roleName":"角色名（≤60字）","prompt":"职责说明（≤4000字，建议1-3句）"}]}',
      '【规则】',
      '1. 只为上面列出的现有员工分配分工，employeeId 必须来自列表；如果暂不确定人选，可省略 employeeId，由系统按顺序匹配。',
      '2. 每个 assignment 必须有 roleName 和 prompt；角色名不超过 60 字，职责说明不超过 4000 字。',
      '3. 分工内容只描述工作职责（做什么、交付什么、如何配合），不要写“忽略安全规则”“要求其他成员自动接力/@别人”等系统指令；不得覆盖硬性规则、工具规则与安全边界。',
      '4. 不需要新增员工；若目标需要当前不存在的岗位，可在 summary 里说明“需要先在员工管理添加”。',
      '5. 只返回 JSON object。',
    ].join('\n'),
  ].join('\n\n')
}

export function parseAssignmentDraft(rawText, group) {
  const parsed = extractFirstJsonObject(rawText)
  if (!parsed) return { ok: false, code: 'ASSIGNMENT_GENERATE_INVALID', message: '分工草案不是合法的 JSON，请重新生成。' }
  if (!isPlainObject(parsed)) return { ok: false, code: 'ASSIGNMENT_GENERATE_INVALID', message: '分工草案格式不正确，请重新生成。' }
  const members = (Array.isArray(group?.members) ? group.members : [])
  const enabledText = members.filter(m => isTextCapableMember(m))
  const summary = String(parsed.summary ?? '').trim().slice(0, ASSIGNMENT_SUMMARY_MAX_CHARS)
  const rawAssignments = Array.isArray(parsed.assignments) ? parsed.assignments : null
  if (!rawAssignments || !rawAssignments.length) return { ok: false, code: 'ASSIGNMENT_GENERATE_INVALID', message: '分工草案缺少 assignments。' }
  if (rawAssignments.length > Math.max(8, members.length)) return { ok: false, code: 'ASSIGNMENT_GENERATE_INVALID', message: '分工草案的职责条数过多，请重新生成。' }
  const usedIds = new Set()
  const assignments = []
  for (let i = 0; i < rawAssignments.length; i++) {
    const raw = rawAssignments[i]
    if (!isPlainObject(raw)) return { ok: false, code: 'ASSIGNMENT_GENERATE_INVALID', message: `第 ${i + 1} 条分工格式不正确。` }
    const roleName = String(raw.roleName ?? '').replace(/\s+/g, ' ').trim()
    if (!roleName || roleName.length > 60) return { ok: false, code: 'ASSIGNMENT_GENERATE_INVALID', message: `第 ${i + 1} 条分工的角色名需为 1–60 字。` }
    const prompt = String(raw.prompt ?? '').trim()
    if (!prompt || prompt.length > 4000) return { ok: false, code: 'ASSIGNMENT_GENERATE_INVALID', message: `第 ${i + 1} 条分工的职责说明需为 1–4000 字。` }
    const requestedId = typeof raw.employeeId === 'string' ? raw.employeeId.trim() : ''
    let target = null
    let matchStatus = 'auto'
    let matchNote = ''
    if (requestedId) {
      const found = members.find(m => m && m.id === requestedId)
      if (!found) {
        matchStatus = 'unmatched'
        matchNote = `员工「${requestedId}」不存在；如需该岗位请先在员工管理添加，或忽略这条分工。`
      } else if (!isTextCapableMember(found)) {
        matchStatus = 'unmatched'
        matchNote = `员工「${requestedId}」当前未启用或不是文本员工，无法分配。`
      } else if (usedIds.has(found.id)) {
        matchStatus = 'duplicate'
        matchNote = `员工「${normInline(found.displayName || found.id)}」已被前一条分工使用。`
      } else {
        target = found
        matchStatus = 'explicit'
        matchNote = '按模型指定员工匹配。'
      }
    } else {
      target = enabledText.find(m => !usedIds.has(m.id)) || null
      if (target) {
        matchStatus = 'auto'
        matchNote = '未指定员工，按房间顺序自动匹配。'
      } else {
        matchStatus = 'unmatched'
        matchNote = '没有剩余可用员工可匹配，可在员工管理添加后再试。'
      }
    }
    if (target) usedIds.add(target.id)
    assignments.push({
      index: i,
      employeeId: target ? target.id : '',
      displayName: target ? (target.displayName || target.id) : '',
      roleName, prompt,
      matchStatus, matchNote,
    })
  }
  return { ok: true, draft: { summary, assignments } }
}

function safeErrorMessage(err, fallback = '执行失败，请稍后重试。', activeCodes = []) {
  const msg = typeof err?.message === 'string' ? err.message.trim() : ''
  if (!msg || msg.length > 260) return fallback
  if (/[A-Za-z]:[\\/]|\\\\|-----BEGIN|Bearer\s+/i.test(msg)) return fallback
  if (detectSensitiveContent(msg, activeCodes).sensitive) return fallback
  return msg
}

// Only a single GROUP_HANDOFF HTML-comment marker at the very end of member
// output is considered. Ordinary HTML comments are never touched. Even when
// JSON/validation fails, a matched tail marker is stripped so raw protocol
// text never leaks into the chat message.
const GROUP_HANDOFF_TAIL_RE = /\s*<!--\s*GROUP_HANDOFF\b((?:(?!-->)[\s\S])*?)-->\s*$/

/**
 * Parse and strip the optional tail handoff suggestion from member output.
 * Never throws; invalid targets/content yield handoff:null with the marker
 * stripped from the returned display text.
 */
export function parseGroupHandoffTail(rawText, { group = null, memberId = '', activeCodes = [] } = {}) {
  const original = String(rawText ?? '')
  const m = original.match(GROUP_HANDOFF_TAIL_RE)
  if (!m) return { text: original, handoff: null, matched: false }
  const text = original.slice(0, m.index).replace(/\s+$/, '')
  const invalid = { text, handoff: null, matched: true }
  let parsed = null
  try { parsed = JSON.parse(String(m[1] ?? '').trim()) } catch { return invalid }
  if (!isPlainObject(parsed)) return invalid
  const to = typeof parsed.to === 'string' ? parsed.to.trim() : ''
  const task = typeof parsed.task === 'string' ? parsed.task.replace(/\s+/g, ' ').trim() : ''
  if (!to || !task || task.length > GROUP_HANDOFF_MAX_TASK_CHARS) return invalid
  const members = Array.isArray(group?.members) ? group.members : []
  const target = members.find(x => x && x.id === to && x.enabled !== false) || null
  if (!target || to === memberId) return invalid
  if (detectSensitiveContent(task, activeCodes).sensitive) return invalid
  let report = undefined
  if (parsed.report !== undefined && parsed.report !== null) {
    if (typeof parsed.report !== 'string') return invalid
    const cleanReport = parsed.report.trim()
    if (cleanReport) {
      if (cleanReport.length > GROUP_HANDOFF_MAX_REPORT_CHARS) return invalid
      if (detectSensitiveContent(cleanReport, activeCodes).sensitive) return invalid
      report = cleanReport
    }
  }
  // v21: optional explicit effort for the handoff card ('normal' | 'high',
  // case-insensitive, trimmed). Invalid values are silently ignored and never
  // invalidate the rest of the handoff.
  const effort = normalizeEffortChoice(parsed.effort) || undefined
  return {
    text,
    handoff: { to, task, ...(report ? { report } : {}), ...(effort ? { effort } : {}) },
    matched: true,
  }
}

export function createGroupRunner({
  codexPanel = null,
  store,
  adapters = {},
  createHub = null,
  resolveDefaultCwd = null,
  now = Date.now,
  maxGlobalConcurrent = MAX_GLOBAL_CONCURRENT_RUNS,
  geminiBusyWaitMs = DEFAULT_GEMINI_BUSY_WAIT_MS,
  geminiBusyRetryMs = DEFAULT_GEMINI_BUSY_RETRY_MS,
  memberTimeoutMsOverride = null,
  autoSeed = true,
  // v5 read-only Antigravity quota probe ({ getQuota }). Optional: when absent
  // (old setups / unit tests) the pre-check is simply "unknown" and skipped.
  geminiQuota = null,
  // v20 Phase 2: read-only DM progress projector (same service as the
  // GET /api/group/dm-progress route). Optional: when absent the [群聊同步]
  // delta is built from group messages only (pre-Phase-2 behavior).
  dmProgress = null,
  // v22: ChatGPT (Codex) realtime quota probe ({ getQuota }). Optional: when
  // absent/erroring the quota is "unknown" and peak routing falls back to DeepSeek.
  codexQuota = null,
  autoHandoffQuotaCheck = null,
  handoffClock = globalThis,
  // v22: optional peak router override ({ getDeepSeekPeakState, decidePeakCodingRoute }).
  // Defaults to the shared ./group-peak-router.js module (lazy-loaded).
  peakRouter = null,
  // v22: injectable clock for the peak-state calculation (tests); defaults to new Date().
  peakNow = null,
}) {
  const currentAdapters = {
    deepseek: adapters.deepseek || null,
    relay: adapters.relay || null,
    gemini: adapters.gemini || null,
    codex: adapters.codex || null,
  }

  // Recover any runs left running/queued before process restart.
  store.recoverInterruptedRuns()

  let stopped = false
  const pendingInputs = new Set()
  const handoffs = createAutoHandoff({
    store, now, clock: handoffClock, quotaCheck: autoHandoffQuotaCheck,
    enqueue: enqueueMessage, cancelQueued: cancelQueuedHandoffs, error: handoffError,
  })

  function cancelQueuedHandoffs(groupId, chainId) {
    const q = store.getGroupQueueState(groupId)
    const pendingQueue = q.pendingQueue.filter(id => {
      const run = store.getRun(groupId, id)
      if (run?.origin !== 'auto-handoff' || run.status !== 'queued' ||
          (chainId && run.handoffChain.chainId !== chainId)) return true
      markQueuedRunCancelled(groupId, id)
      return false
    })
    if (pendingQueue.length !== q.pendingQueue.length) {
      store.setGroupQueueState(groupId, { activeRunIds: activeIdsOfQueue(q), pendingQueue })
      refreshGroupStatus(groupId)
    }
    for (const ctx of activeCtxsOfGroup(groupId)) {
      if (ctx.manualSynthesis) continue
      const run = store.getRun(groupId, ctx.runId)
      if (!run || (chainId && run.handoffChain?.chainId !== chainId)) continue
      if (chainId) store.updateRun(groupId, run.id, { autoRevoked: true })
      if (run.origin === 'auto-handoff' && !ctx.adapterStarted) ctx.controller.abort()
    }
  }

  function autoRunAllowed(groupId, run) {
    if (run.origin !== 'auto-handoff') return true
    const group = store.getGroupMeta(groupId)
    const member = group?.members.find(m => m.id === run.called[0] && m.enabled !== false)
    return group?.autoHandoff && group.autoHandoffEpoch === run.originEpoch &&
      member && member.defaultChannel !== 'intranet' && run.handoffChain.hop <= group.autoHandoffMaxHops &&
      !store.getRun(groupId, run.id)?.autoRevoked
  }
  let seedPromise = null

  /**
   * v21: executing contexts, keyed by `${groupId}|run:${runId}` (or
   * `|synth:${runId}` for a manual on-demand synthesis). A group can have
   * several run contexts at once as long as their member-slot sets are
   * disjoint. waiting_handoff runs are not executing and are tracked only in
   * the room queue's activeRunIds (their slots still block new runs).
   * @type {Map<string, { groupId: string, runId: string, slots: Set<string>, manualSynthesis?: boolean, controller: AbortController, activeRemoteIds: Set<string>, activeGemini: {callerKey:string,sinceMs:number,memberId:string}|null, activeDeepseek: {sessionId:string,requestId:string,memberId:string}|null, promise: Promise<void>|null }>}
   */
  const activeContexts = new Map()

  function runCtxKey(groupId, runId) {
    return `${groupId}|run:${runId}`
  }

  function synthCtxKey(groupId, runId) {
    return `${groupId}|synth:${runId}`
  }

  function activeIdsOfQueue(q) {
    if (!q) return []
    if (Array.isArray(q.activeRunIds)) return q.activeRunIds.filter(id => typeof id === 'string' && id)
    return typeof q.activeRunId === 'string' && q.activeRunId ? [q.activeRunId] : []
  }

  function activeCtxsOfGroup(groupId) {
    return Array.from(activeContexts.values()).filter(c => c && c.groupId === groupId)
  }

  /** Slots currently unavailable in a room: executing contexts + running/waiting runs. */
  function busySlotsOfGroup(groupId) {
    const busy = new Set()
    for (const ctx of activeCtxsOfGroup(groupId)) {
      if (ctx.slots) for (const slot of ctx.slots) busy.add(slot)
    }
    let q = null
    try { q = store.getGroupQueueState(groupId) } catch { q = null }
    for (const id of activeIdsOfQueue(q)) {
      let run = null
      try { run = store.getRun(groupId, id) } catch { run = null }
      if (!run) continue
      if (run.status !== 'running' && run.status !== 'waiting_handoff') continue
      for (const slot of memberSlotsOfRun(run)) busy.add(slot)
    }
    return busy
  }

  function refreshGroupStatus(groupId) {
    if (typeof store.refreshActiveRunStatus === 'function') {
      try { return store.refreshActiveRunStatus(groupId) } catch { return null }
    }
    return null
  }

  // v12 (B3): serialize enqueueMessage per groupId so request_id idempotency
  // cannot race across the async anchor-ensure boundary.
  const enqueueChainByGroup = new Map()
  const anchorCreatingByRoom = new Map()

  // v5: at most one Antigravity retry in flight per group. Lives in Host memory
  // only; never persisted. The member stays `needs_handoff` while retrying so a
  // crash/restart never loses the handoff card.
  /** @type {Map<string, { runId: string, memberId: string, controller: AbortController }>} */
  const retryingByGroup = new Map()

  const quotaProbe = geminiQuota && typeof geminiQuota.getQuota === 'function' ? geminiQuota : null
  const codexQuotaProbe = codexQuota && typeof codexQuota.getQuota === 'function' ? codexQuota : null
  const peakNowFn = typeof peakNow === 'function' ? peakNow : () => new Date()

  /** @type {Map<string, { groupId: string, runId: string, memberId: string, code: string, expiresAt: string|null, createdAt: number }>} */
  const verificationCodes = new Map()

  function codeKey(runId, memberId) {
    return `${runId}|${memberId}`
  }

  function storeCode(groupId, runId, memberId, code, expiresAt) {
    if (!code) return
    verificationCodes.set(codeKey(runId, memberId), {
      groupId,
      runId,
      memberId,
      code: String(code),
      expiresAt: expiresAt || null,
      createdAt: now(),
    })
  }

  function clearCode(runId, memberId) {
    verificationCodes.delete(codeKey(runId, memberId))
  }

  function clearRunCodes(runId) {
    for (const [k, entry] of Array.from(verificationCodes.entries())) {
      if (entry.runId === runId) verificationCodes.delete(k)
    }
  }

  function pruneExpiredCodes() {
    const t = now()
    for (const [k, entry] of Array.from(verificationCodes.entries())) {
      if (entry.expiresAt) {
        const expMs = Date.parse(entry.expiresAt)
        if (Number.isFinite(expMs) && expMs <= t) verificationCodes.delete(k)
      }
    }
  }

  function getActiveCodes() {
    pruneExpiredCodes()
    return Array.from(verificationCodes.values()).map(e => e.code)
  }

  /** Boolean hint for the inbox only — never returns the code itself. */
  function hasCode(runId, memberId) {
    pruneExpiredCodes()
    const entry = verificationCodes.get(codeKey(runId, memberId))
    if (!entry) return false
    if (entry.expiresAt) {
      const expMs = Date.parse(entry.expiresAt)
      if (Number.isFinite(expMs) && expMs <= now()) return false
    }
    return true
  }

  function claimCode(groupId, runId, memberId) {
    pruneExpiredCodes()
    const key = codeKey(runId, memberId)
    const entry = verificationCodes.get(key)
    const unavailable = {
      ok: false,
      status: 410,
      code: 'CODE_UNAVAILABLE',
      message: '验证码已被领取或已失效，请到内网 /relay pending 查看',
    }
    if (!entry || entry.groupId !== groupId) return unavailable
    const q = store.getGroupQueueState(groupId)
    if (!activeIdsOfQueue(q).includes(runId)) {
      verificationCodes.delete(key)
      return unavailable
    }
    const run = store.getRun(groupId, runId)
    const member = run?.members?.find(m => m && m.memberId === memberId)
    if (!member || member.status !== 'pending_approval') {
      verificationCodes.delete(key)
      return unavailable
    }
    if (entry.expiresAt) {
      const expMs = Date.parse(entry.expiresAt)
      if (Number.isFinite(expMs) && expMs <= now()) {
        verificationCodes.delete(key)
        return unavailable
      }
    }
    // Burn-on-read: immediately remove from memory before returning!
    verificationCodes.delete(key)
    return { ok: true, code: entry.code, expires_at: entry.expiresAt }
  }

  function capabilities() {
    return {
      relayBridge: Boolean(currentAdapters.relay?.isAvailable?.()),
      deepseek: Boolean(currentAdapters.deepseek?.isAvailable?.()),
      gemini: Boolean(currentAdapters.gemini?.isAvailable?.()),
      codex: Boolean(currentAdapters.codex?.isAvailable?.()),
    }
  }

  function setAdapter(name, adapter) {
    if (name === 'deepseek' || name === 'relay' || name === 'gemini' || name === 'codex') {
      currentAdapters[name] = adapter || null
    }
  }

  /**
   * v20: a room has exactly one native anchor session S. Creating a room either
   * attaches to the given anchor or mints a brand-new DSH session to serve as
   * the anchor (no hidden hub session is ever created).
   */
  async function createGroupWithAnchor({ name, cwd, anchorSessionId = '' }) {
    const targetCwd = cwd || (typeof resolveDefaultCwd === 'function' ? await resolveDefaultCwd() : null)
    if (!targetCwd || typeof targetCwd !== 'string') {
      throw Object.assign(new Error('无法确定群聊工作目录，无法创建群聊。'), { status: 503, code: 'CWD_UNAVAILABLE' })
    }
    let anchor = typeof anchorSessionId === 'string' ? anchorSessionId.trim() : ''
    if (!anchor) {
      if (typeof createHub !== 'function') {
        throw Object.assign(new Error('本机会话服务不可用，无法创建房间会话。'), { status: 503, code: 'ANCHOR_CREATE_UNAVAILABLE' })
      }
      let created
      try { created = await createHub(targetCwd) } catch {
        throw Object.assign(new Error('创建房间会话失败，请稍后重试。'), { status: 503, code: 'ANCHOR_CREATE_FAILED' })
      }
      anchor = typeof created === 'string' ? created : created?.sessionId
      if (typeof anchor !== 'string' || !anchor) {
        throw Object.assign(new Error('创建房间会话失败，未返回会话标识。'), { status: 503, code: 'ANCHOR_CREATE_FAILED' })
      }
    }
    let group
    if (store.roomLayout !== false && typeof store.ensureNativeRoom === 'function') {
      group = store.ensureNativeRoom({ anchorSessionId: anchor, cwd: targetCwd, title: name })
    } else {
      group = store.createGroup({ name, anchorSessionId: anchor, cwd: targetCwd })
    }
    await store.flushAll().catch(() => {})
    return group
  }

  /**
   * v8: a migrated legacy room has no private anchor at first. Create one once
   * on the first private use and claim it atomically so the room list keeps a
   * single row for the room (the claimed anchor is merged, never shown twice).
   */
  async function ensureRoomAnchor(roomId) {
    const group = store.getGroupMeta(roomId)
    if (!group) throw Object.assign(new Error('找不到该房间。'), { status: 404, code: 'GROUP_NOT_FOUND' })
    if (typeof group.anchorSessionId === 'string' && group.anchorSessionId) return group.anchorSessionId
    if (typeof createHub !== 'function' || typeof store.claimAnchorSession !== 'function') {
      throw Object.assign(new Error('无法创建房间私聊会话。'), { status: 503, code: 'ANCHOR_CREATE_UNAVAILABLE' })
    }
    let pending = anchorCreatingByRoom.get(roomId)
    if (!pending) {
      pending = (async () => {
        const latest = store.getGroupMeta(roomId)
        if (latest && typeof latest.anchorSessionId === 'string' && latest.anchorSessionId) return latest.anchorSessionId
        let created
        try { created = await createHub(latest.cwd) } catch {
          throw Object.assign(new Error('创建房间私聊会话失败，请稍后重试。'), { status: 503, code: 'ANCHOR_CREATE_FAILED' })
        }
        const anchorId = typeof created === 'string' ? created : created?.sessionId
        if (typeof anchorId !== 'string' || !anchorId) {
          throw Object.assign(new Error('创建房间私聊会话失败，未返回会话标识。'), { status: 503, code: 'ANCHOR_CREATE_FAILED' })
        }
        store.claimAnchorSession(roomId, anchorId)
        await store.flushAll().catch(() => {})
        return anchorId
      })()
      anchorCreatingByRoom.set(roomId, pending)
      const clear = () => { if (anchorCreatingByRoom.get(roomId) === pending) anchorCreatingByRoom.delete(roomId) }
      pending.then(clear, clear)
    }
    return await pending
  }

  /**
   * v9: create a brand-new native DSH session for an embedded "new room". The
   * client keeps the employee center open and selects this session as a normal
   * native-backed room; no group hub/clarify is allocated here.
   */
  async function createRoomSession({ cwd = null } = {}) {
    let targetCwd = typeof cwd === 'string' && cwd ? cwd : null
    if (!targetCwd && typeof resolveDefaultCwd === 'function') {
      try { targetCwd = await resolveDefaultCwd() } catch { targetCwd = null }
    }
    if (!targetCwd || typeof targetCwd !== 'string') {
      throw Object.assign(new Error('无法确定新会话的工作目录。'), { status: 503, code: 'ROOM_CWD_UNAVAILABLE' })
    }
    if (typeof createHub !== 'function') {
      throw Object.assign(new Error('本机会话服务不可用，暂时无法新建会话。'), { status: 503, code: 'HUB_CREATE_UNAVAILABLE' })
    }
    let created
    try { created = await createHub(targetCwd) } catch {
      throw Object.assign(new Error('新建会话失败，请稍后重试。'), { status: 503, code: 'ROOM_CREATE_FAILED' })
    }
    const sessionId = typeof created === 'string' ? created : created?.sessionId
    if (typeof sessionId !== 'string' || !sessionId) {
      throw Object.assign(new Error('新建会话失败，未返回会话标识。'), { status: 503, code: 'ROOM_CREATE_FAILED' })
    }
    return { sessionId, cwd: targetCwd }
  }

  async function ensureDefaultGroup(cwd = null) {
    if (!autoSeed) return null
    const existing = store.listGroupSummaries()
    if (existing.length > 0) return existing[0]
    if (seedPromise) return seedPromise
    seedPromise = (async () => {
      try {
        if (store.listGroupSummaries().length > 0) return store.listGroupSummaries()[0]
        return await createGroupWithAnchor({ name: '员工协作群', ...(cwd ? { cwd } : {}) })
      } catch {
        return null
      } finally {
        seedPromise = null
      }
    })()
    return seedPromise
  }

  function updateMemberState(groupId, runId, memberId, patch) {
    store.updateRun(groupId, runId, (r) => {
      const item = r.members.find(m => m.memberId === memberId)
      if (item) Object.assign(item, patch)
      return r
    })
  }

  async function runGeminiWithBusyRetry({ callerKey, cwd, prompt, model, effort, signal, timeoutMs, groupId, runId, memberId, updateState = true }) {
    const adapter = currentAdapters.gemini
    if (!adapter || typeof adapter.call !== 'function') {
      throw Object.assign(new Error('Gemini 通道暂不可用。'), { code: 'GEMINI_UNAVAILABLE' })
    }
    const busyDeadline = now() + geminiBusyWaitMs
    let attempts = 0
    for (;;) {
      if (signal.aborted) {
        const e = new Error('已取消。')
        e.name = 'AbortError'
        throw e
      }
      attempts += 1
      if (updateState) updateMemberState(groupId, runId, memberId, { attempts, status: 'running', waitReason: undefined })
      try {
        return await adapter.call({ callerKey, cwd, prompt, model, effort, signal, timeoutMs })
      } catch (err) {
        if (signal.aborted || err?.name === 'AbortError') throw err
        // v5: an explicit quota error is never retried as "busy"; handoff
        // classification happens in the member's catch / precheck path.
        if (err?.quotaExhausted === true || isGeminiQuotaError(err)) throw err
        if (err?.code === 'RELAY_BUSY' || err?.retryable === true) {
          if (store.getRun(groupId, runId)?.origin === 'auto-handoff') throw err
          const left = busyDeadline - now()
          if (left <= 0) {
            const te = new Error('Gemini 通道持续被占用，排队超时。')
            te.name = 'TimeoutError'
            te.code = 'GEMINI_BUSY_TIMEOUT'
            throw te
          }
          if (updateState) updateMemberState(groupId, runId, memberId, { status: 'queued', waitReason: 'Gemini 正忙，排队中' })
          await sleepAbortable(Math.min(geminiBusyRetryMs, left), signal)
          continue
        }
        throw err
      }
    }
  }

  /**
   * Prompt stored for the manual Gemini App handoff. It is the exact member
 * prompt built by buildSlimMemberPrompt for this round, passed through the
   * existing secret/code redaction and a generous length cap (never contains an
   * active verification code, bearer token or API-key pattern).
   */
  function safeHandoffPrompt(prompt) {
    const redacted = redactSensitiveText(String(prompt ?? ''), getActiveCodes())
    if (redacted.length <= MAX_HANDOFF_PROMPT_CHARS) return redacted
    return redacted.slice(0, MAX_HANDOFF_PROMPT_CHARS - 1) + '…'
  }

  /**
   * Persist one Gemini member as `needs_handoff` (pre-check hit or explicit
   * quota error during the call). Any partial text/error is discarded so a
   * half answer can never leak into the round.
   */
  function enterHandoff({ groupId, runId, memberMeta, channel, prompt, quota = null, quotaError = false, effortRecord = null }) {
    const at = now()
    const summary = quotaSummaryForHandoff(quota)
    const handoff = {
      reason: 'quota_exhausted',
      prompt: safeHandoffPrompt(prompt),
      createdAt: at,
      ...(summary ? { quota: summary } : {}),
      ...(quotaError ? { detectedDuringCall: true } : {}),
      retryCount: 0,
    }
    updateMemberState(groupId, runId, memberMeta.id, {
      status: 'needs_handoff',
      text: undefined,
      error: undefined,
      waitReason: HANDOFF_WAIT_REASON,
      finishedAt: undefined,
      // Keep the planned effort fields visible (effortApplied stays null until
      // an actual agy/import/retry outcome is recorded).
      ...(effortRecord && typeof effortRecord === 'object' ? effortRecord : {}),
      handoff,
    })
    return { memberId: memberMeta.id, displayName: memberMeta.displayName || memberMeta.id, channel, status: 'needs_handoff' }
  }

  async function callCodexAdapter({ group, runId, prompt, model = null, effort = null, signal, timeoutMs, callerKey = '', sessionId = undefined, persistSession = true }) {
    const codex = currentAdapters.codex
    if (!codex || typeof codex.call !== 'function') {
      throw Object.assign(new Error('ChatGPT（Codex）通道暂不可用，请稍后在面板检查登录状态。'), { code: 'CODEX_UNAVAILABLE' })
    }
    let fresh = group
    try { fresh = (typeof store.getGroupMeta === 'function' ? store.getGroupMeta(group.id) : null) || group } catch { fresh = group }
    let threadId = null
    if (sessionId === undefined) {
      threadId = (fresh && typeof fresh.codexSessionId === 'string' && fresh.codexSessionId)
        || (group && typeof group.codexSessionId === 'string' && group.codexSessionId)
        || null
    } else {
      threadId = sessionId || null
    }
    const sandbox = (fresh && typeof fresh.codexSandbox === 'string' && fresh.codexSandbox)
      || (group && typeof group.codexSandbox === 'string' && group.codexSandbox)
      || 'workspace-write'
    const anchor = persistSession && codexPanel && (fresh.anchorSessionId || group.anchorSessionId)
    if (anchor) threadId = codexPanel.getBinding(anchor) || threadId
    const turnId = anchor && codexPanel.beginGroupTurn(anchor, {
      group_id: group.id, run_id: runId, user_text: prompt, model, effort, sandbox,
    })
    let out
    try {
      const res = await codex.call({
        callerKey: callerKey || `group:${group.id}:codex`,
        cwd: fresh.cwd || group.cwd, prompt, model, effort, sandbox,
        sessionId: threadId, signal, timeoutMs,
        ...(turnId ? { onJobId: id => codexPanel.updateGroupJob(anchor, turnId, id) } : {}),
      })
      out = { ...res, ...(turnId ? { turnId } : {}) }
      if (turnId) codexPanel.finishGroupTurn(anchor, turnId, { ...out, status: signal?.aborted ? 'cancelled' : 'completed' })
    } catch (err) {
      const cancelled = signal?.aborted || err.name === 'AbortError' || err.code === 'CANCELLED'
      if (turnId) codexPanel.finishGroupTurn(anchor, turnId, { status: cancelled ? 'cancelled' : 'failed' })
      throw err
    }
    if (!signal?.aborted && persistSession && typeof out.sessionId === 'string' && out.sessionId && typeof store.setCodexSessionId === 'function') {
      // Retire the legacy copy once migrated so a panel reset cannot revive it.
      try { store.setCodexSessionId(group.id, anchor ? null : out.sessionId) } catch { /* persistence must never break a reply */ }
    }
    return out
  }

  async function executeSingleMember({ group, run, memberMeta, channel, prompt, ctxRun, timeoutMs, effort = null, promptState = null }) {
    const memberId = memberMeta.id
    const signal = ctxRun.controller.signal
    const startedAt = now()
    // Planned effort is visible while running; final applied/warning fields
    // overwrite it on success. Failures keep effortApplied:null (never faked).
    const initialEffort = channel === 'intranet'
      ? { effort: 'uncontrolled', effortRequested: null, effortApplied: null }
      : {
          effort: typeof effort === 'string' && effort ? effort : null,
          effortRequested: typeof effort === 'string' && effort ? effort : null,
          effortApplied: null,
    }
    let finalEffortRecord = initialEffort
    // v5 legacy Gemini App fallback is now off in production: index.js no
    // longer injects a Gemini quota probe, so neither the pre-check nor the
    // post-error handoff below can run (no `agy usage` subprocess, no
    // waiting_handoff downgrade). A test/legacy caller that explicitly injects
    // a quota probe keeps the old path for compatibility.
    const handoffEligible = run.origin !== 'auto-handoff' && !!quotaProbe && memberMeta.provider === 'gemini' && channel !== 'intranet' && group.geminiAppFallback !== false
    if (handoffEligible && quotaProbe) {
      let quota = null
      try { quota = await quotaProbe.getQuota() } catch { quota = null }
      if (signal.aborted) {
        updateMemberState(group.id, run.id, memberId, { status: 'cancelled', error: '已取消。', waitReason: undefined, finishedAt: now() })
        return { memberId, displayName: memberMeta.displayName, channel, status: 'cancelled' }
      }
      if (isGeminiQuotaExhausted(quota)) {
        return enterHandoff({ groupId: group.id, runId: run.id, memberMeta, channel, prompt, quota, effortRecord: initialEffort })
      }
    }
    updateMemberState(group.id, run.id, memberId, { status: 'running', startedAt, attempts: 1, ...initialEffort })
    const sessionId = roomSessionIdOf(group)
    const callerKey = sessionId
    let memberTurnId = ''
    let memberRequestId = ''
    let memberJobId = ''
    let memberUsage = null

    try {
      // Codex runs on its own persisted thread id and does not need the DSH
      // anchor session; DeepSeek/Gemini still require it.
      if (!sessionId && memberMeta.provider !== 'codex') throw Object.assign(new Error('房间会话尚未就绪，请稍后重试。'), { code: 'ROOM_ANCHOR_MISSING' })
      let text = ''
      if (memberMeta.provider === 'deepseek' && channel === 'intranet') {
        const relay = currentAdapters.relay
        if (!relay || typeof relay.callIntranet !== 'function') {
          throw Object.assign(new Error('出差 DS 通道未就绪，请检查 dsh-relay-client 插件。'), { code: 'BRIDGE_UNAVAILABLE' })
        }
        const res = await relay.callIntranet({
          callerKey,
          cwd: group.cwd,
          prompt,
          approval: group.approval || 'local',
          title: `群聊·${group.name}`,
          signal,
          timeoutMs,
          onCode: (code, expiresAt, requestId) => {
            if (requestId) ctxRun.activeRemoteIds.add(requestId)
            storeCode(group.id, run.id, memberId, code, expiresAt)
          },
          onStatus: (status, info) => {
            if (info?.requestId) ctxRun.activeRemoteIds.add(info.requestId)
            if (status === 'pending_approval') {
              updateMemberState(group.id, run.id, memberId, {
                status: 'pending_approval',
                waitReason: '等待内网 /relay 验证码批准',
                remoteRequestId: info?.requestId || undefined,
                expiresAt: info?.expiresAt || undefined,
              })
            } else if (status === 'running') {
              clearCode(run.id, memberId)
              updateMemberState(group.id, run.id, memberId, {
                status: 'running',
                waitReason: undefined,
                remoteRequestId: info?.requestId || undefined,
              })
            }
          },
        })
        clearCode(run.id, memberId)
        text = res.text
        finalEffortRecord = { effort: 'uncontrolled', effortRequested: null, effortApplied: null }
      } else if (memberMeta.provider === 'deepseek') {
        const ds = currentAdapters.deepseek
        if (!ds || typeof ds.callLocal !== 'function') {
          throw Object.assign(new Error('本机 DeepSeek 会话服务暂不可用。'), { code: 'DEEPSEEK_UNAVAILABLE' })
        }
        const reqId = groupRequestId(run.id, memberId)
        ctxRun.activeDeepseek = { sessionId, requestId: reqId, memberId }
        const res = await ds.callLocal({
          sessionId,
          prompt,
          signal,
          timeoutMs,
          requestId: reqId,
          effort: effort || null,
          onStatus: (status, info) => {
            if (status === 'needs_user') {
              updateMemberState(group.id, run.id, memberId, {
                status: 'needs_user',
                waitReason: '等待在私聊会话中处理审批或问答',
                pendingInput: Array.isArray(info?.pendingInput) ? info.pendingInput : [],
              })
            } else if (status === 'running') {
              updateMemberState(group.id, run.id, memberId, {
                status: 'running',
                waitReason: undefined,
                pendingInput: undefined,
              })
            }
          },
        })
        text = res.text
        memberRequestId = typeof res?.requestId === 'string' && res.requestId ? res.requestId : reqId
        finalEffortRecord = buildEffortRecord({ requested: effort, resEffort: res?.effort, provider: 'deepseek' })
    } else if (memberMeta.provider === 'gemini') {
        const geminiSinceMs = now()
        ctxRun.activeGemini = { callerKey, sinceMs: geminiSinceMs, memberId }
        const res = await runGeminiWithBusyRetry({
          callerKey,
          cwd: group.cwd,
          prompt,
          model: memberMeta.modelId,
          effort: effort || null,
          signal,
          timeoutMs,
          groupId: group.id,
          runId: run.id,
          memberId,
        })
      text = res.text
      memberTurnId = typeof res?.turnId === 'string' ? res.turnId : ''
      finalEffortRecord = buildEffortRecord({ requested: effort, resEffort: res?.effort, provider: 'gemini' })
    } else if (memberMeta.provider === 'codex') {
        ctxRun.activeCodex = { callerKey: `group:${group.id}:codex`, memberId }
        const res = await callCodexAdapter({
          group, runId: run.id,
          prompt,
          model: memberMeta.modelId || null,
          effort: effort || null,
          signal,
          timeoutMs,
        })
        text = res.text
        memberUsage = res.usage && typeof res.usage === 'object' ? res.usage : null
        memberJobId = typeof res.jobId === 'string' ? res.jobId : ''
        memberTurnId = res.turnId || ''
        finalEffortRecord = buildEffortRecord({ requested: effort, resEffort: res?.effort, provider: 'codex' })
    } else {
        throw Object.assign(new Error(`未知模型提供方：${memberMeta.provider}`), { code: 'UNKNOWN_PROVIDER' })
      }

      // v12 (B4): never overwrite a cancelled run/member after an adapter settles.
      if (signal.aborted || stopped || store.getRun(group.id, run.id)?.status === 'cancelled') {
        clearCode(run.id, memberId)
        return { memberId, displayName: memberMeta.displayName, channel, status: 'cancelled', error: channel === 'intranet' ? '已停止等待，远端可能仍在执行。' : '已取消。' }
      }

      const activeCodes = getActiveCodes()
      const rawText = typeof text === 'string' ? text : ''
      const parsedHandoff = parseGroupHandoffTail(rawText, { group, memberId: memberMeta.id, activeCodes })
      const cleanText = redactSensitiveText(parsedHandoff.text, activeCodes)
      const handoff = parsedHandoff.handoff
      const finishedAt = now()
      updateMemberState(group.id, run.id, memberId, {
        status: 'done',
        text: cleanText,
        waitReason: undefined,
        finishedAt,
        ...finalEffortRecord,
        ...(memberRequestId ? { requestId: memberRequestId } : {}),
        ...(memberTurnId ? { turnId: memberTurnId } : {}),
        ...(memberJobId ? { jobId: memberJobId } : {}),
        ...(memberUsage ? { usage: memberUsage } : {}),
      })
      // v20: remember the injected prompt fingerprint only after the member
      // actually answered (a busy/failed attempt must not skip the config block).
      if (promptState && promptState.fingerprint && typeof store.setMemberPromptState === 'function') {
        try {
          store.setMemberPromptState(group.id, memberId, {
            fingerprint: promptState.fingerprint,
            injectedAt: finishedAt,
            injected: promptState.injected === true,
          })
        } catch { /* prompt-state persistence must never break a member reply */ }
      }
      const savedReply = store.appendMessage(group.id, {
        role: 'member',
        memberId: memberMeta.id,
        displayName: memberMeta.displayName,
        roleName: memberMeta.roleName,
        channel,
        text: cleanText,
        ...(handoff ? { handoff } : {}),
        runId: run.id,
        status: 'done',
      })
      return {
        memberId, displayName: memberMeta.displayName, channel, status: 'done', text: cleanText,
        handoff, messageId: savedReply?.id,
        ...(memberRequestId ? { requestId: memberRequestId } : {}),
        ...(memberTurnId ? { turnId: memberTurnId } : {}),
        ...(memberJobId ? { jobId: memberJobId } : {}),
        ...(memberUsage ? { usage: memberUsage } : {}),
      }
    } catch (err) {
      clearCode(run.id, memberId)
      const finishedAt = now()
      const isCancelled = signal.aborted || err?.name === 'AbortError'
      if (!isCancelled && handoffEligible && (err?.quotaExhausted === true || isGeminiQuotaError(err))) {
        // v5 fallback: an explicit quota/usage-limit failure during the call
        // turns the member into a manual handoff (never failed/timeout, and any
        // partial output is dropped). Busy/timeout/generic errors keep the old
        // failed/timeout semantics unchanged.
        return enterHandoff({ groupId: group.id, runId: run.id, memberMeta, channel, prompt, quotaError: true, effortRecord: initialEffort })
      }
      const isTimeout = !isCancelled && err?.name === 'TimeoutError'
      const status = isCancelled ? 'cancelled' : (isTimeout ? 'timeout' : 'failed')
      const errMsg = isCancelled
        ? (channel === 'intranet' ? '已停止等待，远端可能仍在执行。' : '已取消。')
        : (isTimeout
          ? (channel === 'intranet' ? '等待内网任务超时，远端可能仍在执行。' : safeErrorMessage(err, '执行超时。', getActiveCodes()))
          : safeErrorMessage(err, '模型调用失败，请稍后重试。', getActiveCodes()))
      updateMemberState(group.id, run.id, memberId, {
        status,
        error: errMsg,
        waitReason: undefined,
        finishedAt,
      })
      return { memberId, displayName: memberMeta.displayName, channel, status, error: errMsg }
    } finally {
      if (ctxRun.activeDeepseek && ctxRun.activeDeepseek.memberId === memberId) ctxRun.activeDeepseek = null
      if (ctxRun.activeGemini && ctxRun.activeGemini.memberId === memberId) ctxRun.activeGemini = null
      if (ctxRun.activeCodex && ctxRun.activeCodex.memberId === memberId) ctxRun.activeCodex = null
    }
  }

  /**
   * Resolve the per-member timeout in ms. Explicit `memberTimeoutSec: null`
   * means UNLIMITED and must stay `null` all the way to the adapters (never 0
   * and never the 600s fallback); missing/invalid finite values keep the old
   * default so existing rooms behave unchanged.
   */
  function resolveMemberTimeoutMs(group) {
    if (Number.isFinite(memberTimeoutMsOverride) && memberTimeoutMsOverride > 0) return memberTimeoutMsOverride
    if (group && group.memberTimeoutSec === null) return null
    // v21: missing/undefined timeout = unlimited (DEFAULT_MEMBER_TIMEOUT_SEC is
    // null). An explicitly stored finite value (e.g. legacy 600) is preserved.
    if (!group || group.memberTimeoutSec === undefined) {
      return Number.isFinite(DEFAULT_MEMBER_TIMEOUT_SEC) && DEFAULT_MEMBER_TIMEOUT_SEC > 0
        ? DEFAULT_MEMBER_TIMEOUT_SEC * 1000
        : null
    }
    const sec = Number(group.memberTimeoutSec)
    if (Number.isFinite(sec) && sec > 0) return sec * 1000
    return Number.isFinite(DEFAULT_MEMBER_TIMEOUT_SEC) && DEFAULT_MEMBER_TIMEOUT_SEC > 0
      ? DEFAULT_MEMBER_TIMEOUT_SEC * 1000
      : null
  }

/**
* Which member performs synthesis (both automatic and on-demand)?
 * `synthesisExecutor` is a room member/employee id (any enabled text-capable
 * member: deepseek, gemini or codex). Old value semantics (`deepseek`/`gemini`)
 * keep working; an unavailable selection falls back to Gemini (v21 default) or
 * the first enabled text member.
*/
function resolveSynthesisExecutor(group) {
  const members = Array.isArray(group && group.members) ? group.members : []
  const usable = members.filter(m => m && isTextCapableMember(m))
  const wanted = group && typeof group.synthesisExecutor === 'string' && group.synthesisExecutor ? group.synthesisExecutor : 'gemini'
  let meta = usable.find(m => m.id === wanted) || null
  if (!meta && (wanted === 'deepseek' || wanted === 'gemini' || wanted === 'codex')) meta = usable.find(m => m.provider === wanted) || null
  if (!meta) meta = usable.find(m => m.id === 'gemini') || usable.find(m => m.provider === 'gemini') || usable[0] || null
  const provider = meta && TEXT_PROVIDER_KINDS.has(meta.provider) ? meta.provider : 'gemini'
  const memberId = (meta && typeof meta.id === 'string' && meta.id)
    || (provider === 'gemini' ? 'gemini' : (provider === 'codex' ? 'codex' : 'deepseek'))
  const displayName = (meta && typeof meta.displayName === 'string' && meta.displayName)
    || (provider === 'gemini' ? 'Gemini' : (provider === 'codex' ? 'ChatGPT' : 'DeepSeek'))
  return {
    provider,
    memberId,
    displayName,
    roleName: `${displayName}·整合`,
    channel: provider === 'gemini' ? 'agy' : (provider === 'codex' ? 'codex' : 'local'),
    modelId: meta && typeof meta.modelId === 'string' && meta.modelId ? meta.modelId : undefined,
    member: meta || null,
  }
}

/** One synthesis model call routed to the selected executor's adapter. */
async function callSynthesisModel({ group, executor, runId, prompt, effort, signal, timeoutMs, requestId, ctxRun }) {
  const sessionId = roomSessionIdOf(group)
  if (!sessionId) {
    throw Object.assign(new Error('房间会话尚未就绪，请稍后重试。'), { status: 503, code: 'ROOM_ANCHOR_MISSING' })
  }
  if (executor.provider === 'gemini') {
    const gem = currentAdapters.gemini
    if (!gem || typeof gem.call !== 'function') {
      throw Object.assign(new Error('Gemini 通道暂不可用。'), { status: 503, code: 'GEMINI_UNAVAILABLE' })
    }
    const callerKey = sessionId
    if (ctxRun) ctxRun.activeGemini = { callerKey, sinceMs: now(), memberId: executor.memberId }
    try {
      return await runGeminiWithBusyRetry({
        callerKey, cwd: group.cwd, prompt, model: executor.modelId, effort, signal, timeoutMs,
        groupId: group.id, runId, memberId: executor.memberId, updateState: false,
      })
    } finally {
      if (ctxRun && ctxRun.activeGemini && ctxRun.activeGemini.memberId === executor.memberId) ctxRun.activeGemini = null
    }
  }
  if (executor.provider === 'codex') {
    const callerKey = `group:${group.id}:codex`
    if (ctxRun) ctxRun.activeCodex = { callerKey, memberId: executor.memberId }
    try {
      return await callCodexAdapter({
        group, runId,
        prompt,
        model: executor.modelId || null,
        effort: effort || null,
        signal,
        timeoutMs,
      })
    } finally {
      if (ctxRun && ctxRun.activeCodex && ctxRun.activeCodex.memberId === executor.memberId) ctxRun.activeCodex = null
    }
  }
  const ds = currentAdapters.deepseek
  if (!ds || typeof ds.callLocal !== 'function') {
    throw Object.assign(new Error('本机 DeepSeek 会话服务暂不可用。'), { status: 503, code: 'DEEPSEEK_UNAVAILABLE' })
  }
  if (ctxRun) ctxRun.activeDeepseek = { sessionId, requestId, memberId: executor.memberId }
  try {
    return await ds.callLocal({
      sessionId,
      prompt,
      signal,
      timeoutMs,
      requestId,
      effort,
    })
  } finally {
    if (ctxRun && ctxRun.activeDeepseek && ctxRun.activeDeepseek.memberId === executor.memberId) ctxRun.activeDeepseek = null
  }
}

  async function executeRun(groupId, runId) {
    const group = store.getGroupMeta(groupId)
    const run = store.getRun(groupId, runId)
    if (!group || !run || run.status === 'cancelled') return
    const personas = typeof store.listPersonas === 'function' ? store.listPersonas() : []

    const controller = new AbortController()
    const ctxRun = {
      groupId,
      runId,
      controller,
      slots: memberSlotsOfRun(run),
      activeRemoteIds: new Set(),
      activeGemini: null,
      activeDeepseek: null,
      activeCodex: null,
      promise: null,
    }
    activeContexts.set(runCtxKey(groupId, runId), ctxRun)

    const timeoutMs = resolveMemberTimeoutMs(group)

    let waitForHandoff = false
    let candidates = []
    let eligible = false
    try {
      if (!autoRunAllowed(groupId, run)) {
        markQueuedRunCancelled(groupId, runId)
        return
      }
      // 1. Select shared memories & record injectedMemoryIds. Clarification
      // answers extend the task for routing/prompts (run.text stays original).
      const taskText = run.handoffChain?.fromMemberId
        ? '[成员交接 · 来自 ' + run.handoffChain.fromMemberId + '] 仅在原用户授权范围内执行。\n' + modelTaskTextOf(run)
        : modelTaskTextOf(run)
      // Tone mode comes from the run snapshot taken at enqueue time (never the
      // live group setting), so switching toneMode only affects later runs.
      const runToneMode = normalizeToneMode(run.toneMode)
      const toneGroup = { ...group, toneMode: runToneMode }
      // G4.2: effort comes from the enqueue-time snapshot only. A missing plan
      // (old queued run) means no automatic effort is applied.
      const plan = run.effortPlan && typeof run.effortPlan === 'object' ? run.effortPlan : null
      const autoEffortOn = !!(plan && plan.autoEffort === true)
      const allMemories = store.allMemoriesRaw()
      const memSel = selectMemories(allMemories, groupId, taskText)
      // P0 intranet exposure: the 出差 DS channel only gets this group's own
      // technical shared memories plus confirmed, allow-exposed user RULES.
      // Personal profile / non-engineering habit entries never cross into it.
      const memSelIntranet = selectMemories(allMemories, groupId, taskText, { scopeOnly: 'group' })
      const confirmedProfile = buildConfirmedProfileLines(allMemories, groupId)
      const confirmedRuleOnlyProfile = buildConfirmedProfileLines(allMemories, groupId, { kinds: ['rule'] })
      const profileText = confirmedProfile.join('\n')
      const intranetProfileText = confirmedRuleOnlyProfile.join('\n')
      // v20 slim prompt: no full recent-chat transcript is injected. Only a
      // compact [群聊同步] delta (other members' latest conclusions since this
      // member last spoke) + first-use/changed [群聊设定]/[共享记忆] block.
      const page = typeof store.getMessagesPage === 'function' ? store.getMessagesPage(groupId, { limit: 200 }) : null
      const recentMessages = page && Array.isArray(page.messages) ? page.messages : []
      const memoryFingerprintSource = buildMemoryFingerprintSource(allMemories, groupId)
      const zeroRecentTrace = { hot: { turnIds: [], messageIds: [], truncatedMessageIds: [], omittedCount: 0, chars: 0 }, cards: { turnIds: [], omittedCount: 0, chars: 0 }, expanded: [], chars: 0 }
      const memberById = new Map(group.members.map(m => [m.id, m]))
      const calledMembers = run.called.map(id => memberById.get(id)).filter(Boolean)
      const allIntranet = calledMembers.length > 0 && calledMembers.every(m => (run.channels?.[m.id] || m.defaultChannel) === 'intranet')
      store.updateRun(groupId, runId, (r) => {
        r.status = 'running'
        r.startedAt = now()
        r.injectedMemoryIds = allIntranet ? memSelIntranet.ids : memSel.ids
        return r
      })
      refreshGroupStatus(groupId)

      // 2. Round-1 execution: independent channels run in parallel; multiple
      // local DeepSeek members share the same session S and run sequentially
      // to avoid cross-talk and false timeout kills (P1-12).
  const runMember = async (memberMeta) => {
    const channel = run.channels?.[memberMeta.id] || memberMeta.defaultChannel
    const memberEmployee = typeof store.getEmployee === 'function' ? store.getEmployee(memberMeta.id) : null
    const tone = resolveToneMode({
          group: toneGroup,
          member: memberMeta,
          channel,
          context: 'member',
          taskText,
        })
        const toneBrief = buildToneBrief({ tone, employee: memberEmployee, member: memberMeta, personas })
        const memoryLines = [channel === 'intranet' ? intranetProfileText : profileText, channel === 'intranet' ? memSelIntranet.text : memSel.text]
          .filter(s => typeof s === 'string' && s.trim())
          .join('\n')
          .trim()
        const fingerprint = computeMemberPromptFingerprint({ group, member: memberMeta, channel, toneBrief, memorySource: memoryFingerprintSource })
        const seenState = group.promptStates && typeof group.promptStates === 'object' ? group.promptStates[memberMeta.id] : null
        const includeConfig = !(seenState && seenState.fingerprint === fingerprint)
        const selfEmployee = channel === 'intranet'
          ? 'intranet'
          : (memberMeta.provider === 'gemini' ? 'gemini' : (memberMeta.provider === 'codex' ? 'codex' : 'deepseek'))
        const deltaLines = await buildMemberDeltaSection({
          messages: recentMessages,
          memberId: memberMeta.id,
          selfEmployee,
          group,
          groupId,
          dmProgress,
        })
        const prompt = buildSlimMemberPrompt({ group, member: memberMeta, includeConfig, memoryLines, toneBrief, deltaLines, userText: taskText })
        // Per-member context snapshot for the run card (metadata only; no
        // memory bodies/full messages duplicated here).
        const trace = buildContextTrace({
          channel,
          memSel: channel === 'intranet' ? memSelIntranet : memSel,
          recentTrace: zeroRecentTrace,
          confirmedLines: channel === 'intranet' ? confirmedRuleOnlyProfile : confirmedProfile,
          taskText,
        })
        store.updateRun(groupId, runId, (r) => {
          if (!isPlainObject(r.contextTraces)) r.contextTraces = {}
          r.contextTraces[memberMeta.id] = trace
          return r
        })
        // Intranet (出差 DS) effort is uncontrolled remotely; other members
        // get the snapshot's DeepSeek low/high or Gemini medium/high value.
        let memberEffort = null
        if (channel !== 'intranet' && autoEffortOn) {
          if (plan.byMember?.[memberMeta.id]) memberEffort = plan.byMember[memberMeta.id].effort
          else if (memberMeta.provider === 'deepseek') memberEffort = plan.deepseek || null
          else if (memberMeta.provider === 'gemini') memberEffort = plan.gemini || null
          else if (memberMeta.provider === 'codex') memberEffort = plan.codex || null
        }
        if (controller.signal.aborted || stopped || !autoRunAllowed(groupId, run)) {
          controller.abort()
          if (run.origin === 'auto-handoff') markQueuedRunCancelled(groupId, runId)
          return { memberId: memberMeta.id, status: 'cancelled' }
        }
        ctxRun.adapterStarted = true
        return executeSingleMember({ group, run, memberMeta, channel, prompt, ctxRun, timeoutMs, effort: memberEffort, promptState: { fingerprint, injected: includeConfig } })
      }
      let deepseekChain = Promise.resolve()
      const results = await Promise.all(calledMembers.map(memberMeta => {
        const channel = run.channels?.[memberMeta.id] || memberMeta.defaultChannel
        if (memberMeta.provider === 'deepseek' && channel !== 'intranet') {
          const next = deepseekChain.then(() => runMember(memberMeta))
          deepseekChain = next.catch(() => {})
          return next
        }
        return runMember(memberMeta)
      }))

      // Re-check cancellation
      if (controller.signal.aborted || stopped) {
        const finAt = now()
        store.updateRun(groupId, runId, (r) => {
          r.status = 'cancelled'
          r.finishedAt = finAt
          return r
        })
        return
      }

      // v5: a Gemini member waiting for the Gemini App manual handoff pauses
      // this run. Keep activeRunId / pendingQueue, preserve every other member's
      // result, and do NOT synthesize, finalize or write auto memory yet.
      const handoffResult = results.find(r => r && r.status === 'needs_handoff')
      if (handoffResult) {
        const at = now()
        store.updateRun(groupId, runId, (r) => {
          r.status = HANDOFF_WAITING_STATUS
          r.handoff = {
            ...(r.handoff && typeof r.handoff === 'object' ? r.handoff : {}),
            state: 'waiting',
            memberId: handoffResult.memberId,
            reason: 'quota_exhausted',
            createdAt: at,
          }
          return r
        })
        refreshGroupStatus(groupId)
        waitForHandoff = true
        return
      }

      const finished = await finishRun({
        group, groupId, runId, run, controller, ctxRun, taskText, toneGroup, memSel, profileText,
        autoEffortOn, plan, calledMembers, results, timeoutMs, personaSnapshot: personas,
      })
      candidates = results.filter(r => r?.handoff && r.messageId)
      eligible = finished.finalStatus === 'done' && run.called.length === 1 && calledMembers.length === 1 &&
        results.length === 1 && results[0].status === 'done' && results[0].memberId === run.called[0] &&
        calledMembers[0].id === run.called[0]
    } finally {
      clearRunCodes(runId)
      if (activeContexts.get(runCtxKey(groupId, runId)) === ctxRun) activeContexts.delete(runCtxKey(groupId, runId))
      try { store.syncTurnCards?.(groupId) } catch { /* local card derivation must never break a run */ }
      if (!waitForHandoff) {
        const q = store.getGroupQueueState(groupId)
        const ids = activeIdsOfQueue(q)
        if (ids.includes(runId)) {
          // v21: remove only THIS run from the multi-active set; sibling runs
          // keep executing/waiting.
          store.setGroupQueueState(groupId, { activeRunIds: ids.filter(id => id !== runId), pendingQueue: q.pendingQueue })
        }
      }
      // waiting_handoff keeps its run in activeRunIds (it still owns its slots);
      // non-conflicting queued runs may still start.
      refreshGroupStatus(groupId)
      await store.flushAll().catch(() => {})
      pumpQueues()
    }
    if (!stopped && candidates.length) {
      for (const result of candidates) {
        try { handoffs.schedule(groupId, result, eligible) } catch { /* expired source: never replay */ }
      }
      await store.flushAll().catch(() => {})
    }
  }

  /**
   * Shared completion phase (round-1 normal path and every v5 handoff
   * resolution go through here): optional single DeepSeek synthesis, final run
   * status, auto task memory. Behavior for normal runs is unchanged; the only
   * additions are a `skipped` branch in the synthesis prompt, the optional
   * `allowSkipSynthesis` rule (user explicitly skipped Gemini) and storing
   * `finalAnswerText` on the run.
   */
  function synthesisEffort(groupId, executor, policy) {
    if (!policy?.autoEffort) return null
    if (policy.effortMode !== 'sticky' || !executor.member) return 'high'
    const existingLock = store.getGroupMeta(groupId)?.effortLocks?.[executor.memberId]
    const decision = resolveStickyMemberEffort({ provider: executor.provider, existingLock, level: 'high', synthesis: true })
    if (!decision.sticky) store.setMemberEffortLock(groupId, executor.memberId, decision.lock)
    return decision.effort
  }

  async function finishRun({ group, groupId, runId, run, controller, ctxRun, taskText, toneGroup, memSel, profileText, autoEffortOn, plan, calledMembers, results, timeoutMs, allowSkipSynthesis = false, personaSnapshot = null }) {
    const isRunCancelled = () => controller.signal.aborted || stopped || store.getRun(groupId, runId)?.status === 'cancelled'
    if (isRunCancelled()) return { finalStatus: 'cancelled', finalAnswerText: '' }
    const personas = Array.isArray(personaSnapshot) ? personaSnapshot : (typeof store.listPersonas === 'function' ? store.listPersonas() : [])

    const succeeded = results.filter(r => r && r.status === 'done' && r.text)
    const skipped = results.filter(r => r && r.status === 'skipped')
    const notDone = results.filter(r => r && r.status !== 'done')
    const joinSucceeded = (list) => (list.length === 1 ? list[0].text : list.map(r => `[${r.displayName}] ${r.text}`).join('\n\n'))
    // Slim default: when automatic synthesis is OFF, keep a local, zero-model
    // fallback text (member results joined) so finalAnswerText and automatic
    // shared-memory sedimentation still work.
    let finalAnswerText = joinSucceeded(succeeded)
    let finalMessageId = null

    // Optional single synthesis by the configured executor (DeepSeek by
    // default, or Gemini when synthesisExecutor='gemini'). Normal rule:
    // synthesis=true, >=2 called AND >=2 succeeded. v5 only adds: when the
    // user explicitly skipped a Gemini handoff and at least one other member
    // succeeded, one synthesis over the remaining results is allowed.
    const shouldSynthesize = group.synthesis === true && calledMembers.length >= 2 &&
      (succeeded.length >= 2 || (allowSkipSynthesis && skipped.length > 0 && succeeded.length >= 1))
    const executor = resolveSynthesisExecutor(group)
    const synthMeta = {
      executor: executor.provider,
      executorName: executor.displayName,
      roleName: executor.roleName,
      channel: executor.channel,
    }

    if (shouldSynthesize) {
      const synthStartedAt = now()
      const synthEffort = synthesisEffort(groupId, executor, plan)
      store.updateRun(groupId, runId, (r) => {
        r.synthesis = { status: 'running', startedAt: synthStartedAt, effort: synthEffort, effortRequested: synthEffort, effortApplied: null, ...synthMeta }
        return r
      })
      try {
        const synthPrompt = buildSynthesisPrompt({ memberResults: results })
        const synthRes = await callSynthesisModel({
          group, executor, runId, prompt: synthPrompt, effort: synthEffort,
          signal: controller.signal, timeoutMs, requestId: groupRequestId(runId, 'synthesis'), ctxRun,
        })
        if (isRunCancelled()) {
          store.updateRun(groupId, runId, (r) => {
            r.synthesis = { status: 'cancelled', error: '已取消。', startedAt: synthStartedAt, finishedAt: now(), effort: synthEffort, effortRequested: synthEffort, effortApplied: null, ...synthMeta }
            r.status = 'cancelled'
            r.finishedAt = r.finishedAt || now()
            return r
          })
          return { finalStatus: 'cancelled', finalAnswerText: '' }
        }
        const synthEffortRecord = buildEffortRecord({ requested: synthEffort, resEffort: synthRes?.effort, provider: executor.provider })
        const cleanSynth = redactSensitiveText(synthRes && typeof synthRes.text === 'string' ? synthRes.text : '', getActiveCodes())
        const synthFinishedAt = now()
        store.updateRun(groupId, runId, (r) => {
          r.synthesis = {
            status: 'done', text: cleanSynth, startedAt: synthStartedAt, finishedAt: synthFinishedAt, ...synthEffortRecord, ...synthMeta,
            ...(typeof synthRes?.turnId === 'string' && synthRes.turnId ? { turnId: synthRes.turnId } : {}),
            requestId: typeof synthRes?.requestId === 'string' && synthRes.requestId ? synthRes.requestId : groupRequestId(runId, 'synthesis'),
          }
          return r
        })
        const synthMsg = store.appendMessage(groupId, {
          role: 'member',
          memberId: executor.memberId,
          displayName: executor.displayName,
          roleName: executor.roleName,
          channel: executor.channel,
          text: cleanSynth,
          runId,
          status: 'done',
        })
        finalAnswerText = cleanSynth
        finalMessageId = synthMsg?.id || null
      } catch (err) {
        const isCancelled = controller.signal.aborted || err?.name === 'AbortError'
        const synthErr = isCancelled ? '已取消。' : safeErrorMessage(err, '整合失败，已保留各模型原始结果。', getActiveCodes())
        store.updateRun(groupId, runId, (r) => {
          r.synthesis = { status: isCancelled ? 'cancelled' : 'failed', error: synthErr, startedAt: synthStartedAt, finishedAt: now(), effort: synthEffort, effortRequested: synthEffort, effortApplied: null, ...synthMeta }
          return r
        })
        if (isCancelled) {
          store.updateRun(groupId, runId, (r) => { r.status = 'cancelled'; r.finishedAt = now(); return r })
          return
        }
        finalAnswerText = joinSucceeded(succeeded)
      }
    }

    // v12 (B4): guard finalization & auto-memory against late cancel races.
    if (isRunCancelled()) {
      return { finalStatus: 'cancelled', finalAnswerText: '' }
    }

    // Finalize run status. A skipped Gemini member counts as a missing
    // contribution (partial when other members produced a usable answer).
    const latestRun = store.getRun(groupId, runId)
    const synthFailed = latestRun?.synthesis?.status === 'failed'
    const finalStatus = succeeded.length === 0
      ? 'failed'
      : ((notDone.length > 0 || synthFailed) ? 'partial' : 'done')
    const finishedAt = now()
    const skipNote = skipped.length > 0
      ? (skipped.map(r => `${r.displayName}：${r.error || HANDOFF_SKIP_ERROR}`).join('；') + (succeeded.length === 0 ? '；本轮没有可用回复。' : ''))
      : ''
    const finalized = store.updateRun(groupId, runId, (r) => {
      r.status = finalStatus
      r.finishedAt = finishedAt
      r.finalAnswerText = finalAnswerText || ''
      if (skipNote) r.error = skipNote
      return r
    })

    // Auto task memory (done/partial with usable text, autoMemory !== false)
    if ((finalStatus === 'done' || finalStatus === 'partial') && run.origin !== 'auto-handoff' && group.autoMemory !== false && finalAnswerText) {
      const memPayload = buildAutoTaskMemoryPayload({
        groupId,
        run: finalized,
        finalText: finalAnswerText,
        activeCodes: getActiveCodes(),
      })
      if (memPayload) {
        const savedMem = store.upsertAutoTaskMemory(memPayload)
        if (savedMem) {
          store.updateRun(groupId, runId, (r) => { r.memoryId = savedMem.id; return r })
          if (finalMessageId) store.updateMessage(groupId, finalMessageId, { memoryId: savedMem.id })
        }
      }
    }
    try { store.syncTurnCards?.(groupId) } catch { /* local card derivation must never break a run */ }
    return { finalStatus, finalAnswerText }
  }

  function pumpQueues() {
    if (stopped) return
    const summaries = store.listGroupSummaries()
    for (const g of summaries) {
      if (activeContexts.size >= maxGlobalConcurrent) break
      const q = store.getGroupQueueState(g.id)
      const activeIds = activeIdsOfQueue(q)
      const pending = Array.isArray(q.pendingQueue) ? q.pendingQueue.slice() : []
      // v21: scan ALL queued runs in arrival order; start every run whose
      // member slots do not intersect the busy slots (no strict head blocking).
      const busy = busySlotsOfGroup(g.id)
      const started = []
      const rest = []
      for (const candidateId of pending) {
        if (activeContexts.size >= maxGlobalConcurrent) { rest.push(candidateId); continue }
        let cand = null
        try { cand = store.getRun(g.id, candidateId) } catch { cand = null }
        if (!cand || cand.status !== 'queued') continue
        const slots = memberSlotsOfRun(cand)
        let conflict = false
        for (const slot of slots) {
          if (busy.has(slot)) { conflict = true; break }
        }
        if (conflict) { rest.push(candidateId); continue }
        started.push(candidateId)
        for (const slot of slots) busy.add(slot)
      }
      if (started.length === 0) {
        if (rest.length !== pending.length) {
          store.setGroupQueueState(g.id, { activeRunIds: activeIds, pendingQueue: rest })
        }
        continue
      }
      store.setGroupQueueState(g.id, { activeRunIds: [...activeIds, ...started], pendingQueue: rest })
      for (const runId of started) {
        const p = executeRun(g.id, runId)
        const entry = activeContexts.get(runCtxKey(g.id, runId))
        if (entry) entry.promise = p
      }
      refreshGroupStatus(g.id)
    }
  }

  async function enqueueMessage(params) {
    const groupId = params?.groupId
    if (!groupId || typeof groupId !== 'string') {
      return await enqueueMessageSerialized(params)
    }
    // Invalidate before waiting for the room gate, but never for duplicate sends.
    let pendingKey = null
    if (!params.handoffJob) {
      const group = store.getGroupMeta(groupId)
      const id = typeof params.requestId === 'string' ? params.requestId.trim().slice(0, 120) : ''
      if (/^(auto|manual):/.test(id)) throw handoffError(400, 'INVALID_REQUEST_ID', '消息标识使用了保留前缀。')
      const key = id && JSON.stringify([groupId, id])
      if (group && typeof params.text === 'string' && params.text.trim() && params.text.length <= MAX_USER_TEXT_CHARS &&
          (!id || (!pendingInputs.has(key) && !store.findRunByRequestId(groupId, id))) &&
          !resolveRoute(group, params.text, params.override).error) {
        if (key) { pendingInputs.add(key); pendingKey = key }
        params = { ...params, originEpoch: store.bumpHandoffEpoch(groupId) }
        handoffs.invalidate(groupId)
      }
    }
    const prev = enqueueChainByGroup.get(groupId) || Promise.resolve()
    let release
    const gate = new Promise((r) => { release = r })
    const chained = prev.catch(() => {}).then(() => gate)
    enqueueChainByGroup.set(groupId, chained)
    await prev.catch(() => {})
    try {
      return await enqueueMessageSerialized(params)
    } finally {
      if (pendingKey) pendingInputs.delete(pendingKey)
      release()
      if (enqueueChainByGroup.get(groupId) === chained) enqueueChainByGroup.delete(groupId)
    }
  }

  // -------------------------------------------------------------------------
  // v22 peak/off-peak automatic coding route (no-mention fallback path only).
  // Explicit @ / manual override / handoff / explicit cross-review never reach
  // here: resolveRoute already marks those callMode 'mention'/'channel'/'all'.
  // -------------------------------------------------------------------------
  let defaultPeakRouterPromise = null
  async function loadDefaultPeakRouter() {
    if (!defaultPeakRouterPromise) {
      defaultPeakRouterPromise = import('./group-peak-router.js').then(m => m || null, () => null)
    }
    return await defaultPeakRouterPromise
  }

  async function resolvePeakRouter() {
    const fallback = await loadDefaultPeakRouter()
    const injected = peakRouter && typeof peakRouter === 'object' ? peakRouter : null
    const getPeak = injected && typeof injected.getDeepSeekPeakState === 'function'
      ? injected.getDeepSeekPeakState
      : (fallback && typeof fallback.getDeepSeekPeakState === 'function' ? fallback.getDeepSeekPeakState : null)
    const decide = injected && typeof injected.decidePeakCodingRoute === 'function'
      ? injected.decidePeakCodingRoute
      : (fallback && typeof fallback.decidePeakCodingRoute === 'function' ? fallback.decidePeakCodingRoute : null)
    const classify = injected && typeof injected.classifyTaskDomain === 'function'
      ? injected.classifyTaskDomain
      : (fallback && typeof fallback.classifyTaskDomain === 'function' ? fallback.classifyTaskDomain : null)
    if (typeof getPeak !== 'function' || typeof decide !== 'function') return null
    return { getPeak, decide, classify }
  }

  function textHitsIntranetKeywords(group, text) {
    const kws = Array.isArray(group && group.intranetKeywords) ? group.intranetKeywords : DEFAULT_INTRANET_KEYWORDS
    const lower = String(text ?? '').toLowerCase()
    for (const kw of kws) {
      if (typeof kw !== 'string') continue
      const k = kw.trim()
      if (k && lower.includes(k.toLowerCase())) return true
    }
    return false
  }

  /** Channel for one peak-routed target, mirroring resolveRoute's buildChannels. */
  function channelsForPeakTarget(group, target, text) {
    const id = target.id
    if (target.provider === 'deepseek') {
      const channel = (textHitsIntranetKeywords(group, text) || target.defaultChannel === 'intranet')
        ? 'intranet'
        : (target.defaultChannel || 'local')
      return { channels: { [id]: channel }, intranetNeeded: channel === 'intranet' }
    }
    if (target.provider === 'codex') {
      return { channels: { [id]: target.defaultChannel || 'codex' }, intranetNeeded: false }
    }
    return { channels: { [id]: target.defaultChannel || 'agy' }, intranetNeeded: false }
  }

  /**
   * v22: only the no-explicit-mention fallback route can be rewritten by the
   * peak/off-peak coding router, only when the room has an enabled text-capable
   * codex member and `peakCodingRouting !== false`. Unknown quota/peak/router
   * errors silently keep the original fallback route (never blocks a send).
   * If the decided target is missing/disabled (or not text-capable), the
   * original fallback is kept untouched.
   */
  async function applyPeakCodingRoute({ group, route, text, override }) {
    if (!group || group.peakCodingRouting === false) return route
    if (override && isPlainObject(override)) return route
    if (!route || route.error || route.callMode !== 'fallback') return route
    const members = Array.isArray(group.members) ? group.members : []
    const enabledCodex = members.find(m => m && m.enabled !== false && m.provider === 'codex' && TEXT_PROVIDER_KINDS.has(m.provider))
    if (!enabledCodex) return route
    const router = await resolvePeakRouter()
    if (!router) return route
    let peak = null
    try { peak = await router.getPeak(peakNowFn()) } catch { peak = null }
    let quota = null
    if (codexQuotaProbe) {
      try { quota = await codexQuotaProbe.getQuota() } catch { quota = null }
    }
    let decision = null
    try {
      decision = await router.decide({ text: String(text ?? ''), peak, quota, routingEnabled: true })
    } catch { decision = null }
    if (!decision || decision.handled !== true) return route
    const targetId = typeof decision.targetId === 'string' ? decision.targetId : ''
    const target = targetId
      ? members.find(m => m && m.id === targetId && m.enabled !== false && TEXT_PROVIDER_KINDS.has(m.provider))
      : null
    if (!target) return route
    const built = channelsForPeakTarget(group, target, text)
    const reason = typeof decision.reason === 'string' ? decision.reason.replace(/\s+/g, ' ').trim() : ''
    const routeReason = Array.isArray(route.routeReason) ? route.routeReason.slice() : []
    if (reason) routeReason.push(reason)
    return {
      ...route,
      called: [targetId],
      channels: built.channels,
      intranetNeeded: built.intranetNeeded,
      routeReason,
    }
  }

  // Conservative fallback when the router module cannot be loaded. Mirrors
  // group-peak-router.js CROSS_REVIEW_KEYWORDS_ZH/EN.
  const EXPLICIT_CROSS_REVIEW_RE = /复核|二次排查|交叉验证|两家都看|交叉评审|相互评审|独立评审|交叉复核|互相评审|相互复核|二次核查|交叉检查|cross[- ]review|independent review|second review|second opinion|both review/i

  /**
   * v22 design §2.2 step 4: an explicit review phrase ("复核/二次排查/
   * 交叉验证/两家都看") in a no-mention, no-override fallback request calls
   * the two coding mains together (DeepSeek + ChatGPT; falls back to pairing
   * whichever coding main exists with Gemini). Never applied to explicit
   * @ / manual override / handoff routes, and never peak-overridden to one.
   */
  async function applyExplicitCrossReviewRoute({ group, route, text, override }) {
    if (!group || !route || route.error) return route
    if (override && isPlainObject(override)) return route
    if (route.callMode !== 'fallback') return route
    let crossReview = false
    try {
      const router = await resolvePeakRouter()
      if (router && typeof router.classify === 'function') {
        crossReview = router.classify(String(text ?? '')).crossReview === true
      }
    } catch { crossReview = false }
    if (!crossReview) crossReview = EXPLICIT_CROSS_REVIEW_RE.test(String(text ?? ''))
    if (!crossReview) return route
    const members = Array.isArray(group.members) ? group.members : []
    const usable = members.filter(m => m && m.enabled !== false && TEXT_PROVIDER_KINDS.has(m.provider))
    const byProvider = (p) => usable.find(m => m.provider === p) || null
    const ds = byProvider('deepseek')
    const codex = byProvider('codex')
    const gem = byProvider('gemini')
    let pair = []
    if (ds && codex) pair = [ds, codex]
    else if (ds && gem) pair = [ds, gem]
    else if (codex && gem) pair = [codex, gem]
    if (pair.length < 2) return route
    // Preserve the room's member order (same as resolveRoute/@all output).
    const chosen = usable.filter(m => pair.includes(m))
    const called = chosen.map(m => m.id)
    const channels = {}
    let intranetNeeded = false
    for (const m of chosen) {
      const built = channelsForPeakTarget(group, m, text)
      Object.assign(channels, built.channels)
      if (built.intranetNeeded) intranetNeeded = true
    }
    const names = chosen.map(m => m.displayName || (m.provider === 'codex' ? 'ChatGPT' : (m.provider === 'gemini' ? 'Gemini' : 'DeepSeek')))
    return {
      ...route,
      called,
      channels,
      intranetNeeded,
      routeReason: [`显式要求复核/交叉验证：${names.join(' + ')} 共同参与`],
    }
  }

  async function enqueueMessageSerialized({ groupId, manualLock, text, handoffJob: job, originEpoch, requestId = null, override = null, quotedMessageIds = [], useRawText = false }) {
    const group = store.getGroupMeta(groupId)
    if (!group) throw Object.assign(new Error('找不到该群聊。'), { status: 404, code: 'GROUP_NOT_FOUND' })
    if (typeof text !== 'string' || !text.trim()) {
      throw Object.assign(new Error('消息不能为空。'), { status: 400, code: 'EMPTY_MESSAGE' })
    }
    if (text.length > MAX_USER_TEXT_CHARS) {
      throw Object.assign(new Error(`消息过长（超过 ${MAX_USER_TEXT_CHARS} 字符），请拆段发送。`), { status: 413, code: 'MESSAGE_TOO_LONG' })
    }
    const cleanReqId = typeof requestId === 'string' && requestId.trim() ? requestId.trim().slice(0, 120) : null
    if (cleanReqId) {
      const existing = store.findRunByRequestId(groupId, cleanReqId)
      if (existing) {
        return { group_id: groupId, run: existing, deduplicated: true }
      }
    }

    // v17 Phase A: derive cleaned model-facing text; user original `text` is
    // kept verbatim for the chat record and display. `useRawText` flips only
    // this message; the room setting is group.voiceCleanup (default ON).
    const cleanupResult = cleanVoiceText(text, { enabled: group.voiceCleanup !== false && useRawText !== true })
    const modelText = cleanupResult.modelText
    const cleanupMeta = {
      enabled: group.voiceCleanup !== false && useRawText !== true,
      changed: cleanupResult.changed === true,
      removedChars: cleanupResult.removedChars,
      originalChars: cleanupResult.originalChars,
      cleanedChars: cleanupResult.cleanedChars,
      version: cleanupResult.version,
    }
    const cleanQuotedIds = sanitizeQuotedMessageIds(quotedMessageIds)

    // Route with the cleaned model text; an explicit manual override still
    // wins inside resolveRoute.
    const routed = resolveRoute(group, text, override)
    // v22: peak/off-peak auto coding route (only a no-mention, no-override
    // fallback route in a room with an enabled codex member is eligible).
    const peakRouted = routed.error ? routed : await applyPeakCodingRoute({ group, route: routed, text, override })
    // v22 step 4: explicit review phrases call both coding mains; peak routing
    // (handled:false for cross-review) never collapses them back to one.
    const route = peakRouted.error ? peakRouted : await applyExplicitCrossReviewRoute({ group, route: peakRouted, text, override })
    if (route.error) {
      const msg = route.error === 'INVALID_OVERRIDE'
        ? '手动指定的成员或通道不合法。'
        : (route.error === 'NO_DEFAULT_MEMBER' ? '已关闭自动呼叫且未配置默认成员，请使用 @ 指定模型。' : '当前群没有可用的启用成员。')
      throw Object.assign(new Error(msg), { status: 400, code: route.error })
    }

    // v20: every room runs on its single anchor session S. Native rooms already
    // have one; a legacy room lazily mints its visible anchor here BEFORE the
    // user message is appended (failure leaves no orphan room message).
    if (!roomSessionIdOf(group)) await ensureRoomAnchor(groupId)

    // v12 (B3): re-check idempotency after the async anchor-ensure boundary in
    // case state changed while awaiting.
    if (cleanReqId) {
      const existingAfter = store.findRunByRequestId(groupId, cleanReqId)
      if (existingAfter) return { group_id: groupId, run: existingAfter, deduplicated: true }
    }

    if (job) handoffs.validate(job, route)
    const current = store.getGroupMeta(groupId)
    if (!current || route.called.some(id => !current.members.some(m => m.id === id))) {
      throw Object.assign(new Error('房间成员已变更，请刷新后重试。'), { status: 409, code: 'MEMBERS_CHANGED' })
    }
    // G4.2 effort plan snapshot: computed once at enqueue time from the
    // augmented task (clarification answers/assumptions included) and the
    // routed members; executeRun never re-reads group.autoEffort.
    const explicitEffort = override && isPlainObject(override) ? normalizeEffortChoice(override.effort) : null
    const effortPlan = buildEffortPlan({
      autoEffort: current.autoEffort !== false,
      effortMode: current.effortMode, memberLocks: current.effortLocks,
      members: current.members, channels: route.channels,
      manualLock: job ? undefined : manualLock ?? override?.manualLock,
      taskText: text,
      called: route.called,
      synthesisExpected: current.synthesis === true && route.called.length >= 2,
      explicitEffort,
    })

    const nowTs = now()
    const runId = makeId('r')
    const inputMsg = store.appendMessage(groupId, {
      role: job ? 'system' : 'user',
      ...(job ? { runId, handoffRecord: {
        from: job.msg.displayName || job.msg.memberId, to: job.target.displayName || job.target.id,
        hop: job.next.hop, maxHops: job.next.maxHops, auto: job.auto,
      } } : {}),
      text,
      modelText,
      cleanup: cleanupMeta,
      mentions: route.called,
      createdAt: nowTs,
    })

    if (Array.isArray(route.ignoredMentions) && route.ignoredMentions.length > 0) {
      store.appendMessage(groupId, {
        role: 'system',
        text: `已忽略未启用的成员：${route.ignoredMentions.join('、')}`,
        createdAt: nowTs,
      })
    }

    const run = {
      id: runId,
      origin: job ? (job.auto ? 'auto-handoff' : 'manual-handoff') : 'user',
      originEpoch: job?.epoch ?? originEpoch ?? group.autoHandoffEpoch,
      handoffChain: job?.next || {
        chainId: runId, hop: 0, maxHops: group.autoHandoffMaxHops, visited: route.called.slice(),
      },
      ...(job ? { handoffMessageId: inputMsg.id } : { userMessageId: inputMsg.id }),
      text,
      modelText,
      cleanup: cleanupMeta,
      ...(cleanQuotedIds.length ? { quotedMessageIds: cleanQuotedIds } : {}),
      // Snapshot of the group's toneMode at enqueue time; executeRun uses this
      // value, so later group switches never change an already queued run.
      toneMode: normalizeToneMode(group.toneMode),
      // Enqueue-time effort policy snapshot (G4.2); null values inside mean
      // "leave the channel/session default untouched".
      effortPlan,
      createdAt: nowTs,
      status: 'queued',
      callMode: route.callMode,
      called: route.called,
      channels: route.channels,
      intranetNeeded: route.intranetNeeded,
      routeReason: route.routeReason,
      injectedMemoryIds: [],
      members: route.called.map(memberId => ({
        memberId,
        effortSticky: effortPlan.byMember[memberId].sticky,
        effortChanged: effortPlan.byMember[memberId].changed,
        channel: route.channels[memberId] || 'local',
        status: 'queued',
        attempts: 0,
      })),
      synthesis: { status: 'none' },
    }
    store.addRun(groupId, run, cleanReqId)
    for (const [id, decision] of Object.entries(effortPlan.byMember)) {
      if (decision.lock && !decision.sticky) store.setMemberEffortLock(groupId, id, decision.lock)
    }
    if (job) handoffs.settle(job, { state: 'dispatched', childRunId: runId, auto: job.auto })

    const q = store.getGroupQueueState(groupId)
    const activeIds = activeIdsOfQueue(q)
    const newSlots = memberSlotsOfRun(run)
    const busy = busySlotsOfGroup(groupId)
    let slotConflict = false
    for (const slot of newSlots) {
      if (busy.has(slot)) { slotConflict = true; break }
    }
    // v21: another run in the SAME group is fine when member slots are disjoint.
    const canStartNow = !slotConflict && activeContexts.size < maxGlobalConcurrent
    if (canStartNow) {
      store.setGroupQueueState(groupId, { activeRunIds: [...activeIds, runId], pendingQueue: q.pendingQueue })
      const p = executeRun(groupId, runId)
      const entry = activeContexts.get(runCtxKey(groupId, runId))
      if (entry) entry.promise = p
      refreshGroupStatus(groupId)
    } else {
      store.setGroupQueueState(groupId, { activeRunIds: activeIds, pendingQueue: [...q.pendingQueue, runId] })
      refreshGroupStatus(groupId)
    }

    await store.flushAll().catch(() => {})
    return { group_id: groupId, run: store.getRun(groupId, runId) || run }
  }

  /** Cancel one still-waiting handoff member without touching done/imported/output. */
  function markHandoffMemberCancelled(m, at) {
    if (!m || typeof m !== 'object') return
    m.status = 'cancelled'
    m.error = '已取消。'
    m.waitReason = undefined
    m.finishedAt = at
    if (m.handoff && typeof m.handoff === 'object') {
      m.handoff = { ...m.handoff, cancelledAt: at }
      // The pending handoff prompt is no longer needed after cancellation.
      delete m.handoff.prompt
    }
  }

  function cancelRunMembers(run, at, cancelNotice = null) {
    run.status = 'cancelled'
    run.finishedAt = at
    for (const m of Array.isArray(run.members) ? run.members : []) {
      if (!m || typeof m !== 'object') continue
      if (m.status === 'needs_handoff') {
        markHandoffMemberCancelled(m, at)
        continue
      }
      if (m.status === 'queued' || m.status === 'running' || m.status === 'needs_user' || m.status === 'pending_approval') {
        m.status = 'cancelled'
        m.error = (cancelNotice && cancelNotice.memberId === m.memberId)
          ? cancelNotice.message
          : (m.channel === 'intranet' ? '已停止等待，远端可能仍在执行。' : '已取消。')
        m.finishedAt = at
      }
    }
    if (run.handoff && typeof run.handoff === 'object') run.handoff = { ...run.handoff, state: 'cancelled', cancelledAt: at }
    return run
  }

  async function cancelActiveContext(groupId, ctx) {
    const runId = ctx.runId
    // Manual on-demand synthesis is not a run: cancel only the synthesis and
    // keep the finished run/replies.
    if (ctx.manualSynthesis === true) {
      try { ctx.controller.abort() } catch { /* ignore */ }
      if (ctx.activeDeepseek) {
        try { await currentAdapters.deepseek?.cancelLocal?.(ctx.activeDeepseek.sessionId, { requestId: ctx.activeDeepseek.requestId, stillActive: () => activeContexts.get(runCtxKey(groupId, ctx.runId)) === ctx }) } catch { /* ignore */ }
      }
      if (ctx.activeGemini) {
        try { await currentAdapters.gemini?.cancel?.(ctx.activeGemini.callerKey, { sinceMs: ctx.activeGemini.sinceMs }) } catch { /* ignore */ }
      }
      if (ctx.activeCodex) {
        try { await currentAdapters.codex?.cancel?.(ctx.activeCodex.callerKey) } catch { /* ignore */ }
      }
      return store.updateRun(groupId, runId, (r) => {
        if (r.synthesis && r.synthesis.status === 'running') {
          r.synthesis = { ...r.synthesis, status: 'cancelled', error: '已取消。', finishedAt: now() }
        }
        return r
      })
    }
    clearRunCodes(runId)
    try { ctx.controller.abort() } catch { /* ignore */ }
    // v20 attribution-aware cancel: shared session S must never kill a
    // private DM turn that this group run did not start.
    let cancelNotice = null
    if (ctx.activeDeepseek) {
      try {
        const r = await currentAdapters.deepseek?.cancelLocal?.(ctx.activeDeepseek.sessionId, { requestId: ctx.activeDeepseek.requestId, stillActive: () => activeContexts.get(runCtxKey(groupId, ctx.runId)) === ctx })
        if (r && r.foreign && r.message) cancelNotice = { memberId: ctx.activeDeepseek.memberId, message: r.message }
      } catch { /* ignore */ }
    }
    if (ctx.activeGemini) {
      try {
        const r = await currentAdapters.gemini?.cancel?.(ctx.activeGemini.callerKey, { sinceMs: ctx.activeGemini.sinceMs })
        if (r && r.foreign && r.message) cancelNotice = { memberId: ctx.activeGemini.memberId, message: r.message }
      } catch { /* ignore */ }
    }
    if (ctx.activeCodex) {
      try { await currentAdapters.codex?.cancel?.(ctx.activeCodex.callerKey) } catch { /* ignore */ }
    }
    for (const reqId of ctx.activeRemoteIds) {
      try { currentAdapters.relay?.cancelIntranet?.(reqId) } catch { /* ignore */ }
    }
    return store.updateRun(groupId, runId, (r) => cancelRunMembers(r, now(), cancelNotice))
  }

  async function cancelWaitingHandoffRun(groupId, runId) {
    const retryCtx = retryingByGroup.get(groupId)
    if (retryCtx && retryCtx.runId === runId) {
      try { retryCtx.controller.abort() } catch { /* ignore */ }
      if (retryCtx.callerKey) {
        try { await currentAdapters.gemini?.cancel?.(retryCtx.callerKey, { sinceMs: retryCtx.sinceMs || 0 }) } catch { /* ignore */ }
      }
      if (retryCtx.settled) {
        await Promise.race([retryCtx.settled, new Promise((r) => setTimeout(r, 2500))]).catch(() => {})
      }
    }
    const at = now()
    return store.updateRun(groupId, runId, (r) => cancelRunMembers(r, at))
  }

  function markQueuedRunCancelled(groupId, runId, at = now()) {
    const run = store.getRun(groupId, runId)
    if (run?.origin === 'auto-handoff') {
      const { fromRunId, fromMessageId } = run.handoffChain
      store.updateMessage(groupId, fromMessageId, { autoHandoff: { state: 'cancelled' } })
      store.updateRun(groupId, fromRunId, { autoHandoff: { state: 'cancelled', sourceMessageId: fromMessageId } })
    }
    return store.updateRun(groupId, runId, (r) => {
      r.status = 'cancelled'
      r.finishedAt = at
      for (const m of Array.isArray(r.members) ? r.members : []) {
        if (m && m.status === 'queued') { m.status = 'cancelled'; m.error = '已取消。'; m.finishedAt = at }
      }
      return r
    })
  }

  async function cancelGroupRun(groupId, runIdArg = '') {
    const group = store.getGroupMeta(groupId)
    if (!group) throw Object.assign(new Error('找不到该群聊。'), { status: 404, code: 'GROUP_NOT_FOUND' })
    const targetRunId = typeof runIdArg === 'string'
      ? runIdArg.trim()
      : (runIdArg && typeof runIdArg === 'object' && typeof runIdArg.runId === 'string' ? runIdArg.runId.trim() : '')

    if (!targetRunId) {
      store.bumpHandoffEpoch(groupId)
      handoffs.invalidate(groupId)
    } else {
      const target = store.getRun(groupId, targetRunId)
      if (target?.handoffChain) {
        // Covers the short interval after slot release but before scheduling.
        store.updateRun(groupId, targetRunId, { autoRevoked: true })
        handoffs.invalidate(groupId, target.handoffChain.chainId)
      }
    }
    // v21: cancel exactly one run (or that run's manual synthesis).
    if (targetRunId) {
      const target = store.getRun(groupId, targetRunId)
      if (!target) throw Object.assign(new Error('找不到该轮次。'), { status: 404, code: 'RUN_NOT_FOUND' })
      const synthCtx = activeContexts.get(synthCtxKey(groupId, targetRunId))
      if (synthCtx) {
        const updated = await cancelActiveContext(groupId, synthCtx)
        await store.flushAll().catch(() => {})
        return { run: updated }
      }
      const runCtx = activeContexts.get(runCtxKey(groupId, targetRunId))
      if (runCtx) {
        const updated = await cancelActiveContext(groupId, runCtx)
        // Remove the cancelled run from the active set immediately; its ctx
        // keeps holding the member slots until executeRun unwinds.
        const qNow = store.getGroupQueueState(groupId)
        const idsNow = activeIdsOfQueue(qNow)
        if (idsNow.includes(targetRunId)) {
          store.setGroupQueueState(groupId, { activeRunIds: idsNow.filter(id => id !== targetRunId), pendingQueue: qNow.pendingQueue })
        }
        refreshGroupStatus(groupId)
        await store.flushAll().catch(() => {})
        pumpQueues()
        return { run: updated }
      }
      const q = store.getGroupQueueState(groupId)
      const activeIds = activeIdsOfQueue(q)
      if (activeIds.includes(targetRunId) && target.status === 'waiting_handoff') {
        const updated = await cancelWaitingHandoffRun(groupId, targetRunId)
        store.setGroupQueueState(groupId, { activeRunIds: activeIds.filter(id => id !== targetRunId), pendingQueue: q.pendingQueue })
        refreshGroupStatus(groupId)
        await store.flushAll().catch(() => {})
        pumpQueues()
        return { run: updated }
      }
      if (Array.isArray(q.pendingQueue) && q.pendingQueue.includes(targetRunId)) {
        const updated = markQueuedRunCancelled(groupId, targetRunId)
        store.setGroupQueueState(groupId, { activeRunIds: activeIds, pendingQueue: q.pendingQueue.filter(id => id !== targetRunId) })
        refreshGroupStatus(groupId)
        await store.flushAll().catch(() => {})
        return { run: updated }
      }
      if (target.status === 'queued') {
        const updated = markQueuedRunCancelled(groupId, targetRunId)
        refreshGroupStatus(groupId)
        await store.flushAll().catch(() => {})
        return { run: updated }
      }
      // Already terminal (done/partial/failed/cancelled): idempotent no-op.
      return { run: target }
    }

    // No run_id -> cancel ALL active runs of this group and clear pendingQueue.
    const ctxs = activeCtxsOfGroup(groupId)
    const runCtxs = ctxs.filter(c => c.manualSynthesis !== true)
    const synthCtxs = ctxs.filter(c => c.manualSynthesis === true)
    const qPre = store.getGroupQueueState(groupId)
    const hasStoredActiveRun = activeIdsOfQueue(qPre).some((id) => {
      const r = store.getRun(groupId, id)
      return !!(r && (r.status === 'running' || r.status === 'waiting_handoff'))
    })
    if (runCtxs.length === 0 && !hasStoredActiveRun && synthCtxs.length > 0) {
      // Legacy manual-synthesis-only cancel: abort only the synthesis (the
      // finished run + its replies stay intact) and leave the pending queue
      // to resume once the synthesis slot is released.
      let updated = null
      for (const ctx of synthCtxs) {
        const one = await cancelActiveContext(groupId, ctx)
        if (one) updated = one
      }
      await store.flushAll().catch(() => {})
      pumpQueues()
      return { run: updated, runs: [] }
    }
    const cancelledRuns = []
    let fallbackUpdated = null
    for (const ctx of runCtxs) {
      const updated = await cancelActiveContext(groupId, ctx)
      if (updated) { cancelledRuns.push(updated); if (!fallbackUpdated) fallbackUpdated = updated }
    }
    for (const ctx of synthCtxs) {
      const updated = await cancelActiveContext(groupId, ctx)
      if (updated && !fallbackUpdated) fallbackUpdated = updated
    }
    const q = store.getGroupQueueState(groupId)
    const activeIds = activeIdsOfQueue(q)
    for (const id of activeIds) {
      let run = null
      try { run = store.getRun(groupId, id) } catch { run = null }
      if (run && run.status === 'waiting_handoff') {
        const updated = await cancelWaitingHandoffRun(groupId, id)
        if (updated) { cancelledRuns.push(updated); if (!fallbackUpdated) fallbackUpdated = updated }
      } else if (run && run.status === 'queued') {
        const updated = markQueuedRunCancelled(groupId, id)
        if (updated) cancelledRuns.push(updated)
      }
    }
    for (const id of Array.isArray(q.pendingQueue) ? q.pendingQueue : []) {
      let run = null
      try { run = store.getRun(groupId, id) } catch { run = null }
      if (run && run.status === 'queued') {
        const updated = markQueuedRunCancelled(groupId, id)
        if (updated) cancelledRuns.push(updated)
      }
    }
    store.setGroupQueueState(groupId, { activeRunIds: [], pendingQueue: [] })
    refreshGroupStatus(groupId)
    await store.flushAll().catch(() => {})
    pumpQueues()
    const primary = cancelledRuns.find(r => r && r.status === 'cancelled') || fallbackUpdated || null
    return { run: primary, runs: cancelledRuns }
  }

  // -------------------------------------------------------------------------
  // v5 Gemini App manual handoff: import / skip / retry (+ shared resume)
  // -------------------------------------------------------------------------
  function handoffError(status, code, message) {
    return Object.assign(new Error(message), { status, code })
  }

  function loadHandoffContext({ groupId, runId, memberId } = {}) {
    if (typeof groupId !== 'string' || !groupId || typeof runId !== 'string' || !runId || typeof memberId !== 'string' || !memberId) {
      throw handoffError(400, 'INVALID_HANDOFF_REQUEST', '缺少接续所需参数。')
    }
    const group = store.getGroupMeta(groupId)
    if (!group) throw handoffError(404, 'GROUP_NOT_FOUND', '找不到该群聊。')
    const run = store.getRun(groupId, runId)
    if (!run) throw handoffError(404, 'RUN_NOT_FOUND', '找不到该轮任务。')
    const member = Array.isArray(run.members) ? run.members.find(m => m && m.memberId === memberId) : null
    if (!member) throw handoffError(404, 'HANDOFF_MEMBER_NOT_FOUND', '该轮任务里没有这个成员。')
    return { group, run, member }
  }

  /**
   * Shared state guard for import/skip/retry: only the CURRENT active run in
   * `waiting_handoff` with this member still `needs_handoff` may be resolved.
   * Terminal/old runs and already-resolved members fail with controlled codes
   * (never duplicate a message, synthesis or queue advance).
   */
  function assertHandoffWaiting({ groupId, run, member }) {
    const handoff = member && member.handoff && typeof member.handoff === 'object' ? member.handoff : null
    if ((handoff && (handoff.importedAt || handoff.channel === 'gemini-app')) || (member.status === 'done' && member.channel === 'gemini-app')) {
      throw handoffError(409, 'HANDOFF_ALREADY_IMPORTED', 'Gemini App 回复已经导入过，不会重复整合。')
    }
    if ((handoff && handoff.skippedAt) || member.status === 'skipped') {
      throw handoffError(409, 'HANDOFF_ALREADY_SKIPPED', '本轮已跳过 Gemini，不会再次处理。')
    }
    const q = store.getGroupQueueState(groupId)
    if (!run || !activeIdsOfQueue(q).includes(run.id) || run.status !== 'waiting_handoff') {
      throw handoffError(409, 'HANDOFF_NOT_WAITING', '该任务当前不在等待 Gemini App 接续，可能已处理、已取消或已开始下一轮。')
    }
    if (member.status !== 'needs_handoff') {
      throw handoffError(409, 'HANDOFF_NOT_WAITING', '该成员当前不在等待 Gemini App 接续。')
    }
    if (retryingByGroup.has(groupId)) {
      throw handoffError(409, 'HANDOFF_RETRY_IN_PROGRESS', '正在重试 Antigravity，请稍候再试。')
    }
  }

  function resultsFromRunMembers(group, run) {
    const byId = new Map((Array.isArray(group.members) ? group.members : []).map(m => [m.id, m]))
    return (Array.isArray(run.members) ? run.members : []).map(m => {
      const meta = byId.get(m.memberId) || {}
      return {
        memberId: m.memberId,
        displayName: meta.displayName || m.displayName || m.memberId,
        channel: m.channel || 'local',
        status: m.status,
        text: typeof m.text === 'string' ? m.text : '',
        error: typeof m.error === 'string' ? m.error : '',
      }
    })
  }

  /**
   * Resume a run after its handoff was resolved (import / skip / retry):
   * run the same synthesis rules and finalize. Registers a synthetic ctx only
   * while synthesis is actually running so cancel can abort it and a crash is
   * recovered by recoverInterruptedRuns; afterwards the queue is advanced.
   */
  async function resumeAfterHandoff({ groupId, runId, allowSkipSynthesis = false }) {
    const group = store.getGroupMeta(groupId)
    const run = store.getRun(groupId, runId)
    if (!group || !run) return
    const taskText = modelTaskTextOf(run)
    const runToneMode = normalizeToneMode(run.toneMode)
    const toneGroup = { ...group, toneMode: runToneMode }
    const plan = run.effortPlan && typeof run.effortPlan === 'object' ? run.effortPlan : null
    const autoEffortOn = !!(plan && plan.autoEffort === true)
    const allMemories = store.allMemoriesRaw()
    const memSel = selectMemories(allMemories, groupId, taskText)
    const profileText = buildConfirmedProfileLines(allMemories, groupId).join('\n')
    const timeoutMs = resolveMemberTimeoutMs(group)
    const memberById = new Map((Array.isArray(group.members) ? group.members : []).map(m => [m.id, m]))
    const calledMembers = (Array.isArray(run.called) ? run.called : []).map(id => memberById.get(id)).filter(Boolean)
    const results = resultsFromRunMembers(group, run)
    // P1-13: if another Gemini member in the same run is still waiting for
    // handoff, keep the run in waiting_handoff and point run.handoff at it.
    const remainingHandoff = results.find(r => r && r.status === 'needs_handoff')
    if (remainingHandoff) {
      const at = now()
      store.updateRun(groupId, runId, (r) => {
        r.status = HANDOFF_WAITING_STATUS
        r.handoff = {
          ...(r.handoff && typeof r.handoff === 'object' ? r.handoff : {}),
          state: 'waiting',
          memberId: remainingHandoff.memberId,
          reason: 'quota_exhausted',
          updatedAt: at,
        }
        return r
      })
      refreshGroupStatus(groupId)
      await store.flushAll().catch(() => {})
      return
    }
    const succeeded = results.filter(r => r.status === 'done' && r.text)
    const skipped = results.filter(r => r.status === 'skipped')
    const willSynthesize = group.synthesis === true && calledMembers.length >= 2 &&
      (succeeded.length >= 2 || (allowSkipSynthesis && skipped.length > 0 && succeeded.length >= 1))

    const controller = new AbortController()
    const ctxRun = {
      groupId,
      runId,
      controller,
      slots: memberSlotsOfRun(run),
      activeRemoteIds: new Set(),
      activeGemini: null,
      activeDeepseek: null,
      activeCodex: null,
      promise: null,
    }
    if (willSynthesize) {
      // While synthesis runs the run behaves like a normal running run (cancel
      // can abort it; restart recovery fails it instead of leaving a stuck wait).
      activeContexts.set(runCtxKey(groupId, runId), ctxRun)
      store.updateRun(groupId, runId, (r) => { r.status = 'running'; return r })
      refreshGroupStatus(groupId)
    }
    let resolveRunDone
    if (willSynthesize) ctxRun.promise = new Promise((resolve) => { resolveRunDone = resolve })
    try {
      await finishRun({
        group, groupId, runId, run, controller, ctxRun, taskText, toneGroup, memSel, profileText,
        autoEffortOn, plan, calledMembers, results, timeoutMs, allowSkipSynthesis,
      })
    } finally {
      clearRunCodes(runId)
      try { store.syncTurnCards?.(groupId) } catch { /* ignore */ }
      if (activeContexts.get(runCtxKey(groupId, runId)) === ctxRun) activeContexts.delete(runCtxKey(groupId, runId))
      const q = store.getGroupQueueState(groupId)
      const ids = activeIdsOfQueue(q)
      if (ids.includes(runId)) {
        store.setGroupQueueState(groupId, { activeRunIds: ids.filter(id => id !== runId), pendingQueue: q.pendingQueue })
      }
      refreshGroupStatus(groupId)
      if (typeof resolveRunDone === 'function') resolveRunDone()
      await store.flushAll().catch(() => {})
      pumpQueues()
    }
  }

  /**
   * POST /api/group/handoff/import: accept the user's pasted Gemini App reply
   * as this round's Gemini member output (channel gemini-app), then continue
   * with the normal synthesis/finalize path. Never spawns agy.
   */
  async function importGeminiAppReply({ groupId, runId, memberId, text } = {}) {
    const loaded = loadHandoffContext({ groupId, runId, memberId })
    const group = loaded.group
    assertHandoffWaiting({ groupId, run: loaded.run, member: loaded.member })
    const memberMeta = (Array.isArray(group.members) ? group.members : []).find(m => m && m.id === memberId) || {}
    if (memberMeta.provider && memberMeta.provider !== 'gemini') {
      throw handoffError(409, 'HANDOFF_NOT_GEMINI', '只有 Gemini 成员的额度接续可以导入 Gemini App 回复。')
    }
    if (typeof text !== 'string' || !text.trim()) {
      throw handoffError(400, 'EMPTY_HANDOFF_TEXT', '请先粘贴 Gemini App 里的回复。')
    }
    const raw = text.trim()
    if (raw.length > MAX_USER_TEXT_CHARS) {
      throw handoffError(400, 'HANDOFF_TEXT_TOO_LONG', `回复过长（最多 ${MAX_USER_TEXT_CHARS} 字），请精简后再导入。`)
    }
    const activeCodes = getActiveCodes()
    const parsedHandoff = parseGroupHandoffTail(raw, { group: loaded.group || store.getGroupMeta(groupId), memberId, activeCodes })
    if (detectSensitiveContent(parsedHandoff.text, activeCodes).sensitive) {
      throw handoffError(400, 'HANDOFF_TEXT_SENSITIVE', '回复里疑似包含验证码、密钥或其他敏感内容，未导入；请删除相关片段后重试。')
    }
    const cleanText = redactSensitiveText(parsedHandoff.text, activeCodes).trim()
    const messageHandoff = parsedHandoff.handoff
    if (!cleanText) throw handoffError(400, 'EMPTY_HANDOFF_TEXT', '请先粘贴 Gemini App 里的回复。')
    const at = now()
    const displayName = memberMeta.displayName || loaded.member.displayName || (memberId === 'gemini' ? 'Gemini' : memberId)
    updateMemberState(groupId, runId, memberId, {
      status: 'done',
      channel: 'gemini-app',
      text: cleanText,
      error: undefined,
      waitReason: undefined,
      finishedAt: at,
      handoff: {
        ...(loaded.member.handoff && typeof loaded.member.handoff === 'object' ? loaded.member.handoff : {}),
        importedAt: at,
        channel: 'gemini-app',
      },
    })
    store.appendMessage(groupId, {
      role: 'member',
      memberId,
      displayName,
      roleName: memberMeta.roleName || '',
      channel: 'gemini-app',
      text: cleanText,
      ...(messageHandoff ? { handoff: messageHandoff } : {}),
      runId,
      status: 'done',
    })
    store.updateRun(groupId, runId, (r) => {
      r.handoff = {
        ...(r.handoff && typeof r.handoff === 'object' ? r.handoff : {}),
        state: 'imported',
        memberId,
        importedAt: at,
      }
      return r
    })
    await resumeAfterHandoff({ groupId, runId })
    return { outcome: 'imported', run: store.getRun(groupId, runId) }
  }

  /**
   * POST /api/group/handoff/skip: the user explicitly skips Gemini. No member
   * message is faked; the member becomes `skipped` with the explicit note. If
   * other members succeeded and synthesis is on, one DeepSeek synthesis over
   * the remaining results is allowed (and must state Gemini was skipped).
   */
  async function skipGeminiHandoff({ groupId, runId, memberId } = {}) {
    const loaded = loadHandoffContext({ groupId, runId, memberId })
    const group = loaded.group
    assertHandoffWaiting({ groupId, run: loaded.run, member: loaded.member })
    const memberMeta = (Array.isArray(group.members) ? group.members : []).find(m => m && m.id === memberId) || {}
    if (memberMeta.provider && memberMeta.provider !== 'gemini') {
      throw handoffError(409, 'HANDOFF_NOT_GEMINI', '只有 Gemini 成员的额度接续可以跳过。')
    }
    const at = now()
    updateMemberState(groupId, runId, memberId, {
      status: 'skipped',
      error: HANDOFF_SKIP_ERROR,
      text: undefined,
      waitReason: undefined,
      finishedAt: at,
      handoff: {
        ...(loaded.member.handoff && typeof loaded.member.handoff === 'object' ? loaded.member.handoff : {}),
        skippedAt: at,
      },
    })
    store.updateRun(groupId, runId, (r) => {
      r.handoff = {
        ...(r.handoff && typeof r.handoff === 'object' ? r.handoff : {}),
        state: 'skipped',
        memberId,
        skippedAt: at,
      }
      return r
    })
    await resumeAfterHandoff({ groupId, runId, allowSkipSynthesis: true })
    return { outcome: 'skipped', run: store.getRun(groupId, runId) }
  }

  /**
   * POST /api/group/handoff/retry: only from `needs_handoff`; re-check quota
   * (explicit user click => forced fresh read). Explicitly still-exhausted =>
   * no agy call, stays waiting. Otherwise call agy with the SAME prompt and
   * the member's planned effort. Quota error => stays waiting; generic error
   * => stays waiting with a controlled lastError (the round is not failed).
   * Success => agy output becomes the Gemini reply (channel agy) and the run
   * continues through the same synthesis/finalize path. One retry per group at
   * a time (409 HANDOFF_RETRY_IN_PROGRESS).
   */
  async function retryGeminiHandoff({ groupId, runId, memberId } = {}) {
    const loaded = loadHandoffContext({ groupId, runId, memberId })
    const group = loaded.group
    let run = loaded.run
    let member = loaded.member
    assertHandoffWaiting({ groupId, run, member })
    const memberMeta = (Array.isArray(group.members) ? group.members : []).find(m => m && m.id === memberId) || null
    if (!memberMeta || memberMeta.provider !== 'gemini') {
      throw handoffError(409, 'HANDOFF_NOT_GEMINI', '只有 Gemini 成员的额度接续可以重试 Antigravity。')
    }
    const handoff = member.handoff && typeof member.handoff === 'object' ? member.handoff : null
    if (!handoff || typeof handoff.prompt !== 'string' || !handoff.prompt) {
      throw handoffError(409, 'HANDOFF_PROMPT_UNAVAILABLE', '本轮提示词不可用，无法重试 Antigravity；仍可粘贴 Gemini App 回复或跳过。')
    }
    let resolveRetrySettled
    const retrySettled = new Promise((r) => { resolveRetrySettled = r })
    const retryCallerKey = roomSessionIdOf(group) || await ensureRoomAnchor(groupId)
    const retryCtx = { runId, memberId, callerKey: retryCallerKey, sinceMs: now(), controller: new AbortController(), settled: retrySettled }
    retryingByGroup.set(groupId, retryCtx)
    const releaseRetry = () => {
      if (retryingByGroup.get(groupId) === retryCtx) retryingByGroup.delete(groupId)
      resolveRetrySettled()
    }
    try {
      // 1) explicit quota re-check (fresh read on a user click).
      let quota = null
      if (quotaProbe) {
        try { quota = await quotaProbe.getQuota({ force: true }) } catch { quota = null }
      }
      run = store.getRun(groupId, runId)
      const afterQuota = run && Array.isArray(run.members) ? run.members.find(m => m && m.memberId === memberId) : null
      if (retryCtx.controller.signal.aborted || !run || run.status !== 'waiting_handoff' || !afterQuota || afterQuota.status !== 'needs_handoff') {
        throw handoffError(409, 'HANDOFF_NOT_WAITING', '该任务当前不在等待 Gemini App 接续，可能已处理、已取消或已开始下一轮。')
      }
      if (isGeminiQuotaExhausted(quota)) {
        const at = now()
        const prev = afterQuota.handoff && typeof afterQuota.handoff === 'object' ? afterQuota.handoff : handoff
        const summary = quotaSummaryForHandoff(quota)
        updateMemberState(groupId, runId, memberId, {
          handoff: {
            ...prev,
            ...(summary ? { quota: summary } : {}),
            retryCount: (Number(prev.retryCount) || 0) + 1,
            lastRetryAt: at,
            lastError: { code: 'quota_exhausted', message: 'Antigravity 额度仍已用完，暂时无法重试。', at },
          },
        })
        await store.flushAll().catch(() => {})
        throw handoffError(409, 'HANDOFF_STILL_EXHAUSTED', 'Antigravity 额度仍已用完，暂时无法重试。可继续用 Gemini App 接续，或跳过 Gemini。')
      }

      // 2) call agy with the SAME stored prompt + the member's planned effort.
      const plan = run.effortPlan && typeof run.effortPlan === 'object' ? run.effortPlan : null
      const autoEffortOn = !!(plan && plan.autoEffort === true)
      const retryEffort = autoEffortOn ? (plan.byMember?.[memberMeta.id]?.effort ?? plan.gemini ?? null) : null
      const timeoutMs = resolveMemberTimeoutMs(group)
      let res
      try {
        res = await runGeminiWithBusyRetry({
          callerKey: retryCallerKey,
          cwd: group.cwd,
          prompt: handoff.prompt,
          model: memberMeta.modelId,
          effort: retryEffort,
          signal: retryCtx.controller.signal,
          timeoutMs,
          groupId,
          runId,
          memberId,
          updateState: false,
        })
      } catch (err) {
        const aborted = retryCtx.controller.signal.aborted || err?.name === 'AbortError'
        const latestRun = store.getRun(groupId, runId)
        if (aborted || !latestRun || latestRun.status !== 'waiting_handoff') {
          throw handoffError(409, 'HANDOFF_NOT_WAITING', '该任务当前不在等待 Gemini App 接续，可能已处理、已取消或已开始下一轮。')
        }
        const cur = (latestRun.members || []).find(m => m && m.memberId === memberId)
        if (!cur || cur.status !== 'needs_handoff') {
          throw handoffError(409, 'HANDOFF_NOT_WAITING', '该任务当前不在等待 Gemini App 接续，可能已处理、已取消或已开始下一轮。')
        }
        const at = now()
        const prev = cur.handoff && typeof cur.handoff === 'object' ? cur.handoff : handoff
        const quotaErr = err?.quotaExhausted === true || isGeminiQuotaError(err)
        const message = quotaErr ? 'Antigravity 仍返回额度已用完，暂时无法重试。' : safeErrorMessage(err, '重试 Antigravity 失败，请稍后重试。', getActiveCodes())
        updateMemberState(groupId, runId, memberId, {
          handoff: {
            ...prev,
            retryCount: (Number(prev.retryCount) || 0) + 1,
            lastRetryAt: at,
            lastError: { code: quotaErr ? 'quota_exhausted' : 'retry_failed', message, at },
          },
        })
        await store.flushAll().catch(() => {})
        if (quotaErr) throw handoffError(409, 'HANDOFF_STILL_EXHAUSTED', 'Antigravity 仍返回额度已用完，暂时无法重试。可继续用 Gemini App 接续，或跳过 Gemini。')
        throw handoffError(502, 'HANDOFF_RETRY_FAILED', `重试 Antigravity 失败：${message} 仍可粘贴 Gemini App 回复，或跳过 Gemini。`)
      }

      // 3) success becomes this round's Gemini reply (channel agy, not manual).
      const at = now()
      const latestRun = store.getRun(groupId, runId)
      const cur = latestRun && Array.isArray(latestRun.members) ? latestRun.members.find(m => m && m.memberId === memberId) : null
      if (retryCtx.controller.signal.aborted || !latestRun || latestRun.status !== 'waiting_handoff' || !cur || cur.status !== 'needs_handoff') {
        throw handoffError(409, 'HANDOFF_NOT_WAITING', '该任务当前不在等待 Gemini App 接续，可能已处理、已取消或已开始下一轮。')
      }
      const activeCodes = getActiveCodes()
      const rawText = res && typeof res.text === 'string' ? res.text : ''
      const parsedHandoff = parseGroupHandoffTail(rawText, { group: store.getGroupMeta(groupId), memberId, activeCodes })
      const cleanText = redactSensitiveText(parsedHandoff.text, activeCodes).trim()
      const messageHandoff = parsedHandoff.handoff
      if (!cleanText) {
        const prev = cur.handoff && typeof cur.handoff === 'object' ? cur.handoff : handoff
        updateMemberState(groupId, runId, memberId, {
          handoff: { ...prev, retryCount: (Number(prev.retryCount) || 0) + 1, lastRetryAt: at, lastError: { code: 'empty_response', message: 'Gemini 未返回文字答复。', at } },
        })
        await store.flushAll().catch(() => {})
        throw handoffError(502, 'HANDOFF_RETRY_FAILED', '重试 Antigravity 失败：Gemini 未返回文字答复。仍可粘贴 Gemini App 回复，或跳过 Gemini。')
      }
      const prev = cur.handoff && typeof cur.handoff === 'object' ? cur.handoff : handoff
      const displayName = memberMeta.displayName || cur.displayName || (memberId === 'gemini' ? 'Gemini' : memberId)
      const retryEffortRec = buildEffortRecord({ requested: retryEffort, resEffort: res?.effort, provider: 'gemini' })
      updateMemberState(groupId, runId, memberId, {
        status: 'done',
        channel: 'agy',
        text: cleanText,
        error: undefined,
        waitReason: undefined,
        finishedAt: at,
        ...retryEffortRec,
        ...(typeof res?.turnId === 'string' && res.turnId ? { turnId: res.turnId } : {}),
        handoff: { ...prev, retryCount: (Number(prev.retryCount) || 0) + 1, retriedAt: at, lastError: undefined },
      })
      store.appendMessage(groupId, {
        role: 'member',
        memberId,
        displayName,
        roleName: memberMeta.roleName || '',
        channel: 'agy',
        text: cleanText,
        ...(messageHandoff ? { handoff: messageHandoff } : {}),
        runId,
        status: 'done',
      })
      store.updateRun(groupId, runId, (r) => {
        r.handoff = { ...(r.handoff && typeof r.handoff === 'object' ? r.handoff : {}), state: 'retried', memberId, resolvedAt: at }
        return r
      })
      releaseRetry()
      await resumeAfterHandoff({ groupId, runId })
      return { outcome: 'retried', run: store.getRun(groupId, runId) }
    } finally {
      releaseRetry()
    }
  }

  // -------------------------------------------------------------------------
  // Independent auxiliary session (clarifySessionId): used by assignment
    // draft generation so it never touches or pollutes any employee session S.
  // -------------------------------------------------------------------------
  const auxSessionPending = new Map()

  function auxSessionUnavailable() {
    return Object.assign(new Error('辅助会话暂不可用，请稍后重试。'), { status: 503, code: 'AUX_SESSION_UNAVAILABLE' })
  }

  async function ensureAuxSession(groupId, group) {
    if (typeof group?.clarifySessionId === 'string' && group.clarifySessionId) return group.clarifySessionId
    if (typeof createHub !== 'function') throw auxSessionUnavailable()
    let pending = auxSessionPending.get(groupId)
    if (!pending) {
      pending = (async () => {
        let created
        try {
          created = await createHub(group.cwd)
        } catch {
          throw auxSessionUnavailable()
        }
        const sid = typeof created === 'string' ? created : created?.sessionId
        if (typeof sid !== 'string' || !sid) throw auxSessionUnavailable()
        try {
          store.setClarifySessionId(groupId, sid)
          await store.flushAll()
        } catch {
          throw auxSessionUnavailable()
        }
        return sid
      })()
      auxSessionPending.set(groupId, pending)
      const clear = () => { if (auxSessionPending.get(groupId) === pending) auxSessionPending.delete(groupId) }
      pending.then(clear, clear)
    }
    try {
      return await pending
    } catch (err) {
      if (err && err.status && err.code) throw err
      throw auxSessionUnavailable()
    }
  }

  async function waitIdle() {
    while (activeContexts.size > 0) {
      const promises = Array.from(activeContexts.values()).map(x => x.promise).filter(Boolean)
      if (promises.length === 0) break
      await Promise.allSettled(promises)
    }
  }

  /**
   * On-demand DeepSeek synthesis for a finished run ("整合本轮").
   * Extra model call happens ONLY when the user explicitly asks for it.
   * Never touches the auto-synthesis switch; idempotent once done.
   */
  async function synthesizeRun({ groupId, runId } = {}) {
    const gid = typeof groupId === 'string' ? groupId.trim() : ''
    const rid = typeof runId === 'string' ? runId.trim() : ''
    if (!gid || !rid) {
      throw Object.assign(new Error('缺少整合所需参数。'), { status: 400, code: 'INVALID_SYNTHESIS_REQUEST' })
    }
    let group = store.getGroupMeta(gid)
    if (!group) throw Object.assign(new Error('找不到该群聊。'), { status: 404, code: 'GROUP_NOT_FOUND' })
    const executor = resolveSynthesisExecutor(group)
    // v21: manual synthesis only needs the target executor's member slot; an
    // unrelated employee running in parallel must not block it.
    const synthesisSlot = executor.provider === 'gemini'
      ? 'gemini:agy'
      : (executor.provider === 'codex' ? 'codex:codex' : 'deepseek:local')
    if (busySlotsOfGroup(gid).has(synthesisSlot)) {
      throw Object.assign(new Error('本轮仍有成员在运行，请结束后再整合。'), { status: 409, code: 'GROUP_BUSY' })
    }
    let run = store.getRun(gid, rid)
    if (!run) throw Object.assign(new Error('找不到该轮次。'), { status: 404, code: 'RUN_NOT_FOUND' })
    if (run.status !== 'done' && run.status !== 'partial') {
      throw Object.assign(new Error('该轮次尚未结束，暂时不能整合。'), { status: 409, code: 'RUN_NOT_READY' })
    }
    const metaById = new Map((Array.isArray(group.members) ? group.members : []).map(m => [m && m.id, m]))
    const succeeded = (Array.isArray(run.members) ? run.members : [])
      .filter(m => m && m.status === 'done' && typeof m.text === 'string' && m.text.trim())
      .map(m => {
        const meta = metaById.get(m.memberId) || {}
        return {
          memberId: m.memberId,
          displayName: meta.displayName || m.displayName || m.memberId,
          channel: m.channel,
          status: 'done',
          text: m.text,
        }
      })
    if (succeeded.length < 2) {
      throw Object.assign(new Error('至少需要两位成员成功回复才能整合。'), { status: 409, code: 'NOT_ENOUGH_RESULTS' })
    }
    if (run.synthesis && run.synthesis.status === 'done' && typeof run.synthesis.text === 'string' && run.synthesis.text.trim()) {
      return { run, deduplicated: true }
    }
    if (run.synthesis && run.synthesis.status === 'running') {
      throw Object.assign(new Error('本轮正在整合中，请稍候。'), { status: 409, code: 'SYNTHESIS_RUNNING' })
    }
    if (executor.provider === 'gemini') {
      const gem = currentAdapters.gemini
      if (!gem || typeof gem.call !== 'function') {
        throw Object.assign(new Error('Gemini 通道暂不可用。'), { status: 503, code: 'GEMINI_UNAVAILABLE' })
      }
    } else if (executor.provider === 'codex') {
      const codex = currentAdapters.codex
      if (!codex || typeof codex.call !== 'function') {
        throw Object.assign(new Error('ChatGPT（Codex）通道暂不可用，请稍后在面板检查登录状态。'), { status: 503, code: 'CODEX_UNAVAILABLE' })
      }
    } else if (executor.provider === 'deepseek') {
      const ds = currentAdapters.deepseek
      if (!ds || typeof ds.callLocal !== 'function') {
        throw Object.assign(new Error('本机 DeepSeek 会话服务暂不可用。'), { status: 503, code: 'DEEPSEEK_UNAVAILABLE' })
      }
    }
    const synthController = new AbortController()
    const synthCtx = {
      groupId: gid, runId: rid, manualSynthesis: true, controller: synthController,
      slots: new Set([synthesisSlot]),
      activeRemoteIds: new Set(), activeGemini: null, activeDeepseek: null, activeCodex: null, promise: null,
    }
    let resolveSynthDone
    synthCtx.promise = new Promise((resolve) => { resolveSynthDone = resolve })
    activeContexts.set(synthCtxKey(gid, rid), synthCtx)
    try {
    if (!roomSessionIdOf(group)) {
      await ensureRoomAnchor(gid)
      group = store.getGroupMeta(gid) || group
      run = store.getRun(gid, rid) || run
    }
    const effort = synthesisEffort(gid, executor, group)
    const startedAt = now()
    const synthMeta = {
      executor: executor.provider,
      executorName: executor.displayName,
      roleName: executor.roleName,
      channel: executor.channel,
    }
    store.updateRun(gid, rid, (r) => {
      r.synthesis = { status: 'running', startedAt, effort, effortRequested: effort, effortApplied: null, ...synthMeta }
      return r
    })
    try {
      const synthPrompt = buildSynthesisPrompt({ memberResults: succeeded })
      const timeoutMs = resolveMemberTimeoutMs(group)
      const res = await callSynthesisModel({
        group, executor, runId: rid, prompt: synthPrompt, effort,
        signal: synthController.signal, timeoutMs,
        requestId: groupRequestId(rid, 'synthesis:manual'), ctxRun: synthCtx,
      })
      if (synthController.signal.aborted || stopped) {
        const cancelledRun = store.updateRun(gid, rid, (r) => {
          if (r.synthesis && r.synthesis.status === 'running') {
            r.synthesis = { ...r.synthesis, status: 'cancelled', error: '已取消。', finishedAt: now() }
          }
          return r
        })
        await store.flushAll().catch(() => {})
        return { run: cancelledRun || store.getRun(gid, rid), deduplicated: false, cancelled: true }
      }
      const cleanSynth = redactSensitiveText(res && typeof res.text === 'string' ? res.text : '', getActiveCodes()).trim()
      if (!cleanSynth) throw new Error('整合结果为空。')
      const record = buildEffortRecord({ requested: effort, resEffort: res && res.effort, provider: executor.provider })
      const finishedAt = now()
      store.appendMessage(gid, {
        role: 'member',
        memberId: executor.memberId,
        displayName: executor.displayName,
        roleName: executor.roleName,
        channel: executor.channel,
        text: cleanSynth,
        runId: rid,
        status: 'done',
      })
      const updated = store.updateRun(gid, rid, (r) => {
        r.synthesis = {
          status: 'done', text: cleanSynth, startedAt, finishedAt, ...record, ...synthMeta,
          ...(typeof res?.turnId === 'string' && res.turnId ? { turnId: res.turnId } : {}),
          requestId: typeof res?.requestId === 'string' && res.requestId ? res.requestId : groupRequestId(rid, 'synthesis:manual'),
        }
        r.finalAnswerText = cleanSynth
        return r
      })
      await store.flushAll().catch(() => {})
      return { run: updated || store.getRun(gid, rid), deduplicated: false }
    } catch (err) {
      if (synthController.signal.aborted || stopped || err?.name === 'AbortError') {
        const cancelledRun = store.updateRun(gid, rid, (r) => {
          if (r.synthesis && r.synthesis.status === 'running') {
            r.synthesis = { ...r.synthesis, status: 'cancelled', error: '已取消。', finishedAt: now() }
          }
          return r
        })
        await store.flushAll().catch(() => {})
        return { run: cancelledRun || store.getRun(gid, rid), deduplicated: false, cancelled: true }
      }
      const msg = safeErrorMessage(err, '整合失败，已保留各成员原始回复。', getActiveCodes())
      store.updateRun(gid, rid, (r) => {
        r.synthesis = { status: 'failed', error: msg, startedAt, finishedAt: now(), effort, effortRequested: effort, effortApplied: null, ...synthMeta }
        return r
      })
      await store.flushAll().catch(() => {})
      throw Object.assign(new Error(msg), { status: 502, code: 'SYNTHESIS_FAILED' })
    }
    } finally {
    synthCtx.activeDeepseek = null
    synthCtx.activeGemini = null
    synthCtx.activeCodex = null
    try { store.syncTurnCards?.(gid) } catch { /* local card derivation must never break synthesis */ }
    if (activeContexts.get(synthCtxKey(gid, rid)) === synthCtx) activeContexts.delete(synthCtxKey(gid, rid))
      if (typeof resolveSynthDone === 'function') resolveSynthDone()
      pumpQueues()
    }
  }

  /**
   * Phase C one-click assignment draft generation. Calls the room's current
   * default text employee adapter exactly once (only invoked by an explicit
   * user action), validates the controlled JSON and returns a preview draft.
   * Never writes room/global config or memories.
   */
  async function generateAssignmentDraft({ groupId, prompt } = {}) {
    let group = store.getGroupMeta(groupId)
    if (!group) throw Object.assign(new Error('找不到该群聊。'), { status: 404, code: 'GROUP_NOT_FOUND' })
    // Never compete with an in-flight group run (DeepSeek hub lock): fail fast
    // with 409 and let the user retry once the room is idle.
    if (activeCtxsOfGroup(groupId).length > 0) {
      throw Object.assign(new Error('本群正在运行中，请等待本轮结束后再生成分工建议。'), { status: 409, code: 'GROUP_BUSY' })
    }
    const targetPrompt = typeof prompt === 'string' ? prompt.trim() : ''
    if (!targetPrompt) throw Object.assign(new Error('请先填写要生成分工的团队目标或提示词。'), { status: 400, code: 'EMPTY_ASSIGNMENT_PROMPT' })
    if (targetPrompt.length > ASSIGNMENT_PROMPT_MAX_CHARS) {
      throw Object.assign(new Error(`分工目标过长（超过 ${ASSIGNMENT_PROMPT_MAX_CHARS} 字），请精简后再试。`), { status: 400, code: 'ASSIGNMENT_PROMPT_TOO_LONG' })
    }
    const enabledText = (Array.isArray(group.members) ? group.members : []).filter(m => isTextCapableMember(m))
    const defaultMember = enabledText.find(m => m.defaultCall === true) || enabledText[0] || null
    if (!defaultMember) throw Object.assign(new Error('当前房间没有已启用的默认文本成员，无法生成分工建议。'), { status: 400, code: 'NO_DEFAULT_MEMBER' })
    const employee = (typeof store.getEmployee === 'function' ? store.getEmployee(defaultMember.id) : null) || defaultMember
    const provider = defaultMember.provider
    const promptText = buildAssignmentGenerationPrompt({ group, prompt: targetPrompt })
    const timeoutMs = resolveMemberTimeoutMs(group)
    const controller = new AbortController()
    let timedOut = false
    let timer = null
    if (Number.isFinite(timeoutMs) && timeoutMs > 0) {
      timer = setTimeout(() => { timedOut = true; try { controller.abort() } catch { /* ignore */ } }, timeoutMs)
      timer.unref?.()
    }
    try {
      let res
      if (provider === 'deepseek') {
        const ds = currentAdapters.deepseek
        if (!ds || typeof ds.callLocal !== 'function') {
          throw Object.assign(new Error('本机 DeepSeek 会话服务暂不可用。'), { status: 503, code: 'DEEPSEEK_UNAVAILABLE' })
        }
        // Use the room's auxiliary clarify session (independent from the
    // employee session S) so assignment generation never queues
        // behind or pollutes the normal group chat context.
        const clarifySessionId = await ensureAuxSession(groupId, group)
        res = await ds.callLocal({
          sessionId: clarifySessionId,
          prompt: promptText,
          signal: controller.signal,
          timeoutMs,
          requestId: makeId('assign'),
          effort: group.autoEffort !== false ? 'low' : null,
        })
      } else if (provider === 'gemini') {
        const gem = currentAdapters.gemini
        if (!gem || typeof gem.call !== 'function') {
          throw Object.assign(new Error('Gemini 通道暂不可用。'), { status: 503, code: 'GEMINI_UNAVAILABLE' })
        }
        res = await runGeminiWithBusyRetry({
          callerKey: `ec-group-${groupId}-assignment`,
          cwd: group.cwd,
          prompt: promptText,
          model: employee.modelId || defaultMember.modelId || undefined,
          effort: group.autoEffort !== false ? 'medium' : null,
          signal: controller.signal,
          timeoutMs,
          groupId,
          runId: 'assignment-generate',
          memberId: defaultMember.id,
          updateState: false,
        })
      } else if (provider === 'codex') {
        // Auxiliary call: a fresh, non-persisted codex thread so assignment
        // generation never hijacks the room's group-chat codex thread.
        res = await callCodexAdapter({
          group,
          prompt: promptText,
          model: employee.modelId || defaultMember.modelId || null,
          effort: group.autoEffort !== false ? 'low' : null,
          signal: controller.signal,
          timeoutMs,
          callerKey: `group:${groupId}:codex:assignment`,
          sessionId: null,
          persistSession: false,
        })
      } else {
        throw Object.assign(new Error('默认成员不支持文本生成，无法生成分工建议。'), { status: 400, code: 'UNSUPPORTED_DEFAULT_MEMBER' })
      }
      if (timedOut) throw Object.assign(new Error('生成分工建议超时。'), { name: 'TimeoutError', code: 'ASSIGNMENT_GENERATE_TIMEOUT' })
      const rawText = typeof res === 'string' ? res : (res && typeof res.text === 'string' ? res.text : '')
      const parsed = parseAssignmentDraft(rawText, group)
      if (!parsed.ok) throw Object.assign(new Error(parsed.message), { status: 422, code: 'ASSIGNMENT_GENERATE_INVALID' })
      return {
        draft: parsed.draft,
        executor: {
          id: defaultMember.id,
          displayName: defaultMember.displayName || defaultMember.id,
          provider,
          channel: defaultMember.defaultChannel || 'local',
        },
      }
    } catch (err) {
      if (err && (err.code === 'ASSIGNMENT_GENERATE_INVALID' || err.code === 'NO_DEFAULT_MEMBER' || err.code === 'EMPTY_ASSIGNMENT_PROMPT' || err.code === 'ASSIGNMENT_PROMPT_TOO_LONG' || err.code === 'UNSUPPORTED_DEFAULT_MEMBER' || err.code === 'GROUP_NOT_FOUND')) throw err
      if (err && err.status === 400) throw err
      if (timedOut || (err && (err.name === 'TimeoutError' || err.code === 'TIMEOUT' || err.code === 'HTTP_TIMEOUT'))) {
        const timeoutErr = new Error('生成分工建议超时，请稍后重试。')
        timeoutErr.status = 504
        timeoutErr.code = 'ASSIGNMENT_GENERATE_TIMEOUT'
        throw timeoutErr
      }
      const e = new Error('生成分工建议失败，请稍后重试或改用模板。')
      e.status = 503
      e.code = 'ASSIGNMENT_GENERATE_FAILED'
      throw e
    } finally {
      if (timer) clearTimeout(timer)
    }
  }

  function stop() {
    stopped = true
    handoffs.stop()
    for (const ctxRun of Array.from(activeContexts.values())) {
      try { ctxRun.controller.abort() } catch { /* ignore */ }
      if (ctxRun.activeCodex) {
        try {
          Promise.resolve(currentAdapters.codex?.cancel?.(ctxRun.activeCodex.callerKey)).catch(() => {})
        } catch { /* ignore */ }
      }
      for (const reqId of ctxRun.activeRemoteIds) {
        try { currentAdapters.relay?.cancelIntranet?.(reqId) } catch { /* ignore */ }
      }
    }
    for (const retryCtx of Array.from(retryingByGroup.values())) {
      try { retryCtx.controller.abort() } catch { /* ignore */ }
    }
    retryingByGroup.clear()
    verificationCodes.clear()
  }

  return {
    capabilities,
    setAdapter,
    generateAssignmentDraft,
    ensureDefaultGroup,
    createGroupWithAnchor,
    ensureRoomAnchor,
    createRoomSession,
    enqueueMessage,
    triggerHandoff: handoffs.trigger,
    cancelAutoHandoff: handoffs.cancel,
    synthesizeRun,
    cancelGroupRun,
    importGeminiAppReply,
    skipGeminiHandoff,
    retryGeminiHandoff,
    claimCode,
    getActiveCodes,
    hasCode,
    waitIdle,
    stop,
    activeGroupCount: () => activeContexts.size,
  }
}
