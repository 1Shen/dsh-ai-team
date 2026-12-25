// v3 Group Chat model/channel adapters:
// - DeepSeek local (via Host ctx.get('sessionController'))
// - DeepSeek intranet (via Host Cordis service 'dshRelayGroupBridge')
// - Gemini (via existing relay.py --caller-session <callerKey> --source employee-center)
// All factories support dependency injection for zero-network unit tests.
import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { StringDecoder } from 'node:string_decoder'
import { pythonCandidates, resolveRelayPath, sanitizeTurnError } from './host.js'
import { isQuotaExhaustedError } from './member-cooldown.js'
import {
  startCodexJob as realStartCodexJob,
  waitCodexJob as realWaitCodexJob,
  cancelCodexJob as realCancelCodexJob,
  getCodexStatus as realGetCodexStatus,
} from './bridge/codex-runner.mjs'

const DEFAULT_TIMEZONE = 'Asia/Hong_Kong'
const WAIT_SLICE_MS = 60_000

function makeError(code, message, name = 'AdapterError') {
  const err = new Error(message)
  err.name = name
  err.code = code
  return err
}

function sleepAbortable(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal && signal.aborted) {
      reject(makeError('ABORTED', '操作已取消。', 'AbortError'))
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
      reject(makeError('ABORTED', '操作已取消。', 'AbortError'))
    }
    if (signal) signal.addEventListener('abort', onAbort, { once: true })
  })
}

function extractTextFromAssistantEvent(ev) {
  const content = ev?.data?.message?.content
  if (!Array.isArray(content)) return ''
  const parts = []
  for (const block of content) {
    if (block && block.type === 'text' && typeof block.text === 'string' && block.text.length > 0) {
      parts.push(block.text)
    }
  }
  return parts.join('\n').trim()
}

/** v19: classify the latest turn/end reason (e.g. 'blocked') for this turn. */
export function extractTurnEndReason(records, { afterSeq = -1, requestId = '' } = {}) {
  if (!Array.isArray(records) || records.length === 0) return ''
  let floorSeq = Number.isFinite(afterSeq) ? afterSeq : -1
  if (requestId) {
    for (const rec of records) {
      const ev = rec?.event || rec
      if (!ev || ev.type !== 'user/message') continue
      const src = ev.data?.source
      if (src && src.kind === 'user' && src.rpcId === requestId && Number.isFinite(ev.seq) && ev.seq > floorSeq) floorSeq = ev.seq
    }
  }
  let best = null
  for (const rec of records) {
    const ev = rec?.event || rec
    if (!ev || ev.type !== 'turn/end') continue
    const seq = Number.isFinite(ev.seq) ? ev.seq : -1
    if (seq >= 0 && seq <= floorSeq) continue
    if (!best || seq >= best.seq) best = { seq, ev }
  }
  if (!best) return ''
  const reason = best.ev.data?.reason
  if (typeof reason === 'string') return reason
  if (reason && typeof reason === 'object') {
    if (typeof reason.kind === 'string') return reason.kind
    if (typeof reason.type === 'string') return reason.type
  }
  const alt = best.ev.data?.reasonKind || best.ev.data?.blockedReason
  return typeof alt === 'string' ? alt : ''
}

/**
 * Extract the final non-empty assistant/message text belonging to this turn.
 * - `wait.output.records` is newest-first (`{ type: 'event', event }`).
 * - `events().records` is chronological oldest-first (`{ type: 'event', event }`)
 *   and may contain a `user/message` echoing `source.rpcId === requestId`.
 */
export function extractAssistantText(records, { afterSeq = -1, requestId = '', chronological = false } = {}) {
  if (!Array.isArray(records) || records.length === 0) return ''
  let floorSeq = Number.isFinite(afterSeq) ? afterSeq : -1
  if (chronological && requestId) {
    for (const rec of records) {
      const ev = rec?.event || rec
      if (!ev || ev.type !== 'user/message') continue
      const src = ev.data?.source
      if (src && src.kind === 'user' && src.rpcId === requestId && Number.isFinite(ev.seq)) {
        if (ev.seq > floorSeq) floorSeq = ev.seq
      }
    }
  }
  const ordered = chronological ? records.slice().reverse() : records
  let bestSeq = -Infinity
  let bestText = ''
  for (const rec of ordered) {
    const ev = rec?.event || rec
    if (!ev || ev.type !== 'assistant/message') continue
    const seq = Number.isFinite(ev.seq) ? ev.seq : 0
    if (Number.isFinite(ev.seq) && seq <= floorSeq) continue
    const txt = extractTextFromAssistantEvent(ev)
    if (!txt) continue
    if (!chronological && bestText === '') {
      // newest-first: first matching non-empty text wins, unless a strictly higher seq appears
      bestSeq = seq
      bestText = txt
      if (Number.isFinite(ev.seq)) break
    } else if (seq >= bestSeq) {
      bestSeq = seq
      bestText = txt
      // Chronological records must be scanned to the end: a turn can contain
      // several assistant/message events (tool preamble + final answer), and
      // the last non-empty one is the answer.
    }
  }
  return bestText
}

/**
 * DeepSeek local adapter backed by DSH Host `sessionController`.
 * @param {object | (() => object | null | undefined)} sessionControllerOrGetter
 */
/**
 * G4.2: apply reasoningEffort to ONE session without touching the global
 * default model selection.
 *
 * IMPORTANT API FACT (DSH 0.3.0-rc.4): `sessionController.selectModel(request)`
 * internally calls `agent.model.select(selected)` AND then
 * `void ctx.agentDefaultModel.saveSelection(selected)`, which edits
 * `cordis.patch.yml` (`agent-default-model`) and persists the choice as the
 * user's GLOBAL default. Group auto-effort must never change global defaults,
 * so this helper NEVER calls `sc.selectModel` or `agentDefaultModel`.
 *
 * Safe session-local path (same underlying AgentModel API, no global write):
 *   sc.resolveAgent(sessionId)            -> {agent} or Agent directly
 *   agent.model.current()                 -> {provider, model, reasoningEffort?}
 *   llm.resolveCallConfig(selected)       -> validate effort support (optional)
 *   agent.model.select(selected)          -> appends only a session-local
 *                                            'model/selection' event
 *   agent.model.current()                 -> verify provider/model unchanged
 *                                            and reasoningEffort === effort
 *
 * provider/model are kept EXACTLY as the session's current selection; only
 * `reasoningEffort` is changed. Only 'low' and 'high' are accepted in auto
 * mode (never max/xhigh). Any failure returns a controlled warning with
 * `applied:false` and never throws, so the task continues on the current effort.
 *
 * @param {object} sc sessionController-like service
 * @param {string} sessionId
 * @param {string|null|undefined} effort
 * @param {{getLlm?: () => object|null|undefined}} [options]
 * @returns {Promise<object|null>} null when no effort was requested
 */
export async function applySessionEffort(sc, sessionId, effort, options = {}) {
  const getLlm = typeof options.getLlm === 'function' ? options.getLlm : null
  const requested = effort
  if (requested === undefined || requested === null || requested === '') return null
  const degraded = (warning) => ({ requested, applied: false, level: null, warning })
  if (requested !== 'low' && requested !== 'high') {
    return degraded('自动档位仅支持 low/high，已按当前档位继续。')
  }
  if (!sc || typeof sc.resolveAgent !== 'function' || !sessionId) {
    return degraded('无法读取当前会话模型，已按当前档位继续。')
  }
  let resolved
  try {
    resolved = await sc.resolveAgent(sessionId)
  } catch {
    return degraded('无法读取当前会话模型，已按当前档位继续。')
  }
  if (!resolved || resolved.error) return degraded('无法读取当前会话模型，已按当前档位继续。')
  // resolveAgent may return {agent} (public API) or the Agent itself (some wrappers).
  const agent = resolved && resolved.agent && typeof resolved.agent === 'object' ? resolved.agent : resolved
  const model = agent && agent.model
  if (!model || typeof model.current !== 'function' || typeof model.select !== 'function') {
    return degraded('无法读取当前会话模型，已按当前档位继续。')
  }
  let current
  try {
    current = await model.current()
  } catch {
    return degraded('无法读取当前会话模型，已按原档位继续。')
  }
  if (!current || typeof current.provider !== 'string' || !current.provider
    || typeof current.model !== 'string' || !current.model) {
    return degraded('无法读取当前会话模型，已按原档位继续。')
  }
  const previousEffort = current.reasoningEffort ?? null
  if (current.reasoningEffort === effort) {
    return {
      requested: effort, applied: true, level: effort,
      provider: current.provider, model: current.model, previousEffort,
      method: 'session-local-agent-model-select',
    }
  }
  // Keep the session's current provider/model; only reasoningEffort changes.
  const selected = { provider: current.provider, model: current.model, reasoningEffort: effort }
  let llm = null
  try { llm = getLlm ? getLlm() : null } catch { llm = null }
  if (llm && typeof llm.resolveCallConfig === 'function') {
    try {
      await llm.resolveCallConfig(selected)
    } catch {
      return degraded('当前通道不支持该推理档位，已按当前档位继续。')
    }
  }
  try {
    await model.select(selected)
  } catch {
    return degraded('设置会话档位失败，已按当前档位继续。')
  }
  let after
  try { after = await model.current() } catch { after = undefined }
  if (after && (after.provider !== current.provider || after.model !== current.model || after.reasoningEffort !== effort)) {
    return degraded('档位未生效，已按当前档位继续。')
  }
  return {
    requested: effort, applied: true, level: effort,
    provider: current.provider, model: current.model, previousEffort,
    method: 'session-local-agent-model-select',
  }
}

// v20 shared-session guardrails (single session per room per employee).
export const EMPLOYEE_BUSY_MESSAGES = Object.freeze({
  deepseek: 'DeepSeek 正在私聊中处理任务（或等待审批），请稍后再 @ 或切到 DeepSeek 私聊继续。',
  gemini: 'Gemini 正在私聊中处理任务，请稍后再 @ 或切到 Gemini 私聊继续。',
  intranet: '出差 DS 正在私聊中处理任务，请稍后再 @ 或切到出差 DS 私聊继续。',
  cancelForeign: '当前运行的是私聊手动任务，群聊未取消它；如需停止请切到对应私聊页。',
  turnStoppedInDm: '该轮已在私聊中手动停止。',
})

function eventOfRecord(rec) {
  return rec && typeof rec === 'object' && rec.event && typeof rec.event === 'object' ? rec.event : rec
}

function turnEndKindOfEvent(ev) {
  const reason = ev && ev.data ? ev.data.reason : ''
  if (typeof reason === 'string') return reason
  if (reason && typeof reason === 'object') {
    if (typeof reason.kind === 'string') return reason.kind
    if (typeof reason.type === 'string') return reason.type
  }
  const alt = ev && ev.data ? (ev.data.reasonKind || ev.data.blockedReason) : ''
  return typeof alt === 'string' ? alt : ''
}

/**
 * v20: attribute one group request to its own turn window.
 * Finds the `user/message` echoing `source.rpcId === requestId` (appended when
 * the turn actually starts), then reads only that turn's `assistant/message`
 * text and `turn/end` reason. Records must be chronological (sc.events order).
 * A request still queued behind a private turn simply has `started: false`.
 */
export function extractTurnInfo(records, { afterSeq = -1, requestId = '' } = {}) {
  const out = {
    started: false, ended: false, active: false, text: '',
    endReason: '', userSeq: -1, turnStartSeq: -1, turnEndSeq: -1,
  }
  if (!Array.isArray(records) || records.length === 0 || !requestId) return out
  const events = records.map(eventOfRecord).filter(e => e && typeof e === 'object')
  let userIdx = -1
  for (let i = 0; i < events.length; i++) {
    const ev = events[i]
    if (ev.type !== 'user/message') continue
    const src = ev.data && ev.data.source
    if (src && src.kind === 'user' && src.rpcId === requestId && (!Number.isFinite(ev.seq) || ev.seq > afterSeq)) userIdx = i
  }
  if (userIdx < 0) return out
  const userEv = events[userIdx]
  out.started = true
  out.userSeq = Number.isFinite(userEv.seq) ? userEv.seq : -1
  let turnStartIdx = -1
  for (let i = userIdx; i >= 0; i--) {
    if (events[i].type === 'turn/start') { turnStartIdx = i; break }
  }
  let turnEndIdx = -1
  for (let i = userIdx; i < events.length; i++) {
    if (events[i].type === 'turn/end') { turnEndIdx = i; break }
  }
  if (turnStartIdx >= 0) out.turnStartSeq = Number.isFinite(events[turnStartIdx].seq) ? events[turnStartIdx].seq : -1
  const windowStart = turnStartIdx >= 0 ? turnStartIdx : 0
  const windowEnd = turnEndIdx >= 0 ? turnEndIdx : events.length
  let bestSeq = -Infinity
  let bestText = ''
  for (let i = windowStart; i < windowEnd; i++) {
    const ev = events[i]
    if (ev.type !== 'assistant/message') continue
    const seq = Number.isFinite(ev.seq) ? ev.seq : 0
    if (Number.isFinite(ev.seq) && ev.seq <= afterSeq) continue
    const txt = extractTextFromAssistantEvent(ev)
    if (txt && seq >= bestSeq) { bestSeq = seq; bestText = txt }
  }
  out.text = bestText
  if (turnEndIdx >= 0) {
    out.ended = true
    out.turnEndSeq = Number.isFinite(events[turnEndIdx].seq) ? events[turnEndIdx].seq : -1
    out.endReason = turnEndKindOfEvent(events[turnEndIdx])
  } else {
    out.active = true
  }
  return out
}

export function createDeepSeekAdapter(sessionControllerOrGetter, options = {}) {
  const getSc = typeof sessionControllerOrGetter === 'function'
    ? sessionControllerOrGetter
    : () => sessionControllerOrGetter
  const nowFn = typeof options.now === 'function' ? options.now : Date.now
  const waitSliceMs = Number.isFinite(options.waitSliceMs) && options.waitSliceMs > 0 ? options.waitSliceMs : WAIT_SLICE_MS
  const needsUserPollMs = Number.isFinite(options.needsUserPollMs) && options.needsUserPollMs > 0 ? options.needsUserPollMs : 1500
  const maxMessages = Number.isInteger(options.maxMessages) && options.maxMessages > 0 ? options.maxMessages : 200
  const getLlm = typeof options.getLlm === 'function' ? options.getLlm : null
  // v22 polish: optional session-list query used to detect background child
  // sessions spawned by the main DeepSeek agent (parentSessionId === targetId
  // && running === true). Absent/unusable -> legacy behavior (break on idle).
  const listSessionsOption = typeof options.listSessions === 'function' ? options.listSessions : null
  const childPollMs = Number.isFinite(options.childPollMs) && options.childPollMs > 0 ? options.childPollMs : 500
  const childSettleGraceMs = Number.isFinite(options.childSettleGraceMs) && options.childSettleGraceMs >= 0 ? options.childSettleGraceMs : 2500

  function isAvailable() {
    const sc = getSc()
    return Boolean(sc && typeof sc.prompt === 'function' && typeof sc.wait === 'function' && typeof sc.state === 'function')
  }

  function isBusyState(st) {
    return !!(st && (st.running
      || (Array.isArray(st.queue) && st.queue.length > 0)
      || (Array.isArray(st.pendingInput) && st.pendingInput.length > 0)))
  }

  async function readEventRecords(sc, sessionId, signal) {
    if (typeof sc.events !== 'function') return []
    try {
      const evResp = await sc.events({
        address: { kind: 'session', sessionId },
        maxMessages: Math.max(maxMessages, 500),
      }, signal)
      return Array.isArray(evResp?.records) ? evResp.records : []
    } catch {
      return []
    }
  }

  async function readTurnInfo(sc, sessionId, reqId, afterSeq, signal) {
    const records = await readEventRecords(sc, sessionId, signal)
    return extractTurnInfo(records, { afterSeq, requestId: reqId })
  }

  async function listSessionSummaries(sc) {
    const sources = []
    if (listSessionsOption) sources.push(() => listSessionsOption())
    if (sc && typeof sc.list === 'function') sources.push(() => sc.list())
    for (const fn of sources) {
      try {
        const res = await fn()
        const arr = Array.isArray(res) ? res
          : (res && Array.isArray(res.sessions) ? res.sessions : (res && Array.isArray(res.items) ? res.items : null))
        if (Array.isArray(arr)) return arr
      } catch { /* try next source / degrade to legacy */ }
    }
    return null
  }

  async function activeChildCount(sc, targetId) {
    const sessions = await listSessionSummaries(sc)
    if (!Array.isArray(sessions)) return 0
    let count = 0
    for (const s of sessions) {
      if (!s || typeof s !== 'object') continue
      const parent = s.parentSessionId !== undefined ? s.parentSessionId : s.parent_session_id
      if (parent !== targetId) continue
      if (s.running === true) count += 1
    }
    return count
  }

  function hasAssistantAfterSeq(records, seqFloor) {
    if (!Array.isArray(records) || !Number.isFinite(seqFloor) || seqFloor < 0) return false
    for (const rec of records) {
      const ev = eventOfRecord(rec)
      if (!ev || ev.type !== 'assistant/message') continue
      if (Number.isFinite(ev.seq) && ev.seq > seqFloor && extractTextFromAssistantEvent(ev)) return true
    }
    return false
  }

  /**
   * v20 attribution-aware cancel on a shared session:
   *  - our prompt still queued -> remove only that inbox item;
   *  - our turn currently running -> sc.cancel(session);
   *  - foreign (private DM) turn or already finished -> never call sc.cancel.
   */
  const cancelling = new Map()
  function cancelLocal(sessionId, opts = {}) {
    const key = JSON.stringify([sessionId, opts.requestId])
    if (cancelling.has(key)) return cancelling.get(key)
    const task = cancelOwned(sessionId, opts).finally(() => cancelling.delete(key))
    cancelling.set(key, task)
    return task
  }

  async function cancelOwned(sessionId, { requestId = '', afterSeq = -1, stillActive } = {}) {
    const sc = getSc()
    const result = { accepted: false, target: 'none', foreign: false, message: '' }
    if (!sc || !sessionId) return result
    if (!requestId) return { ...result, target: 'unknown' }
    const reader = new AbortController()
    const signal = reader.signal
    const timer = setTimeout(() => reader.abort(), 3000)
    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        const st = await sc.state({ sessionId }, signal)
        const queued = st.queue?.find(it => it.rpcId === requestId)
        if (queued && sc.updateQueue) {
          await sc.updateQueue({ sessionId, itemId: queued.id, action: { kind: 'remove' } }, signal)
          return { ...result, accepted: true, target: 'queued' }
        }
        const records = await readEventRecords(sc, sessionId, signal)
        const info = extractTurnInfo(records, { afterSeq, requestId })
        const last = records.map(eventOfRecord).filter(e => e?.type === 'user/message').at(-1)
        if (info.ended) return { ...result, target: 'ended' }
        if (signal.aborted || (attempt && (!stillActive?.() || !st.running))) return result
        if (info.started && last?.data?.source?.rpcId === requestId) {
          const res = await sc.cancel({ sessionId })
          const out = { ...result, accepted: res?.accepted !== false, target: 'turn', interrupted: 0, childErrors: 0 }
          if (!out.accepted) return out
          try {
            const api = options.getSubagents?.()
            if (!api) return { ...out, childrenUnavailable: true }
            const list = await api.listDescendants(sessionId, signal)
            for (const child of list) {
              const id = child.sessionId || child.id
              if (!id || id === sessionId || !(child.activity === 'running' || child.running || child.interruptible || child.status === 'running')) continue
              try { await api.interrupt(id, { kind: 'user' }); out.interrupted++ } catch { out.childErrors++ }
            }
          } catch { out.childErrors++ }
          return out
        }
        if (!attempt && st.running && !last && stillActive?.()) {
          await new Promise(resolve => setTimeout(resolve, 150))
          continue
        }
        if (isBusyState(st)) return { ...result, foreign: true, target: 'foreign', message: EMPLOYEE_BUSY_MESSAGES.cancelForeign }
        return result
      }
    } catch { return result } finally { clearTimeout(timer) }
  }

  async function callLocal({
    sessionId,
    prompt,
    signal,
    timeoutMs = 600_000,
    onStatus,
    requestId,
    effort,
  }) {
    const sc = getSc()
    if (!sc || typeof sc.prompt !== 'function' || typeof sc.wait !== 'function' || typeof sc.state !== 'function') {
      throw makeError('DEEPSEEK_UNAVAILABLE', '本机 DeepSeek 会话服务暂不可用。')
    }
    const targetId = sessionId
    if (!targetId) throw makeError('SESSION_MISSING', '群聊会话未就绪。')
    if (signal?.aborted) throw makeError('ABORTED', '已取消。', 'AbortError')

    // `timeoutMs === null` means UNLIMITED: no deadline timer; the slice loop
    // below keeps polling until completion or the caller's abort signal.
    // (0/undefined keep the legacy 600s fallback so old callers are unchanged.)
    const unlimited = timeoutMs === null
    const deadline = unlimited ? null : nowFn() + Math.max(1000, Number(timeoutMs) || 600_000)
    const reqId = requestId || `ec-grp-${nowFn().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    let promptAccepted = false
    let afterSeq = -1

    // v20 busy gate: BEFORE touching effort or prompting. A private DM turn (or
    // pending approval / queued work) means the employee is busy -> tell the
    // group user to retry later instead of silently queueing or changing effort.
    const st0 = await sc.state({ sessionId: targetId }, signal)
    if (isBusyState(st0)) throw makeError('EMPLOYEE_BUSY_IN_DM', EMPLOYEE_BUSY_MESSAGES.deepseek)
    afterSeq = Number.isFinite(st0?.cursor) ? st0.cursor : -1

    // G4.2: set the session-local effort before prompting. Failures only add a
    // warning (effortInfo); the model call itself continues unchanged.
    let effortInfo = null
    if (effort !== undefined && effort !== null && effort !== '') {
      try {
        effortInfo = await applySessionEffort(sc, targetId, effort, { getLlm })
      } catch {
        effortInfo = { requested: effort, applied: false, level: null, warning: '设置会话档位失败，已按当前档位继续。' }
      }
    }

    try {
      const promptRes = await sc.prompt({
        requestId: reqId,
        sessionId: targetId,
        mode: 'queue',
        content: [{ type: 'text', text: String(prompt ?? '') }],
        clientTimeZone: DEFAULT_TIMEZONE,
      }, signal)
      if (promptRes && promptRes.accepted === false) {
        throw makeError('PROMPT_REJECTED', 'DeepSeek 会话未接受该请求。')
      }
      promptAccepted = true

      let lastWait = null
      let notifiedNeedsUser = false
      let lastInfo = null
      let childPhase = 'none' // 'none' | 'waiting' | 'settling'
      let childGraceDeadline = 0
      let sawChildren = false

      for (;;) {
        if (signal?.aborted) throw makeError('ABORTED', '已取消。', 'AbortError')
        let slice = waitSliceMs
        if (deadline !== null) {
          const remaining = deadline - nowFn()
          if (remaining <= 0) throw makeError('TIMEOUT', 'DeepSeek 响应超时。', 'TimeoutError')
          slice = Math.min(slice, remaining)
        }
        // While waiting for background child sessions (or their wake-up
        // grace), poll in short slices instead of blocking on the main session.
        if (childPhase !== 'none') slice = Math.min(slice, Math.max(50, childPollMs))
        const waitRes = await sc.wait({
          sessionId: targetId,
          afterSeq,
          timeoutMs: slice,
          maxMessages,
        }, signal)
        lastWait = waitRes

        if (waitRes?.reason === 'input-required') {
          // Only report needs_user when OUR turn is the one waiting; a pending
          // approval from a private turn must never be attributed to the group.
          if (!notifiedNeedsUser) {
            lastInfo = await readTurnInfo(sc, targetId, reqId, afterSeq, signal)
            if (lastInfo.started && !lastInfo.ended) {
              notifiedNeedsUser = true
              try { onStatus?.('needs_user', { pendingInput: waitRes.state?.pendingInput || [] }) } catch { /* ignore */ }
            } else if (lastInfo.ended) {
              break
            }
          }
          if (deadline !== null) {
            const left = deadline - nowFn()
            if (left <= 0) throw makeError('TIMEOUT', '等待用户处理审批/问答超时。', 'TimeoutError')
            await sleepAbortable(Math.min(needsUserPollMs, left), signal)
          } else {
            await sleepAbortable(needsUserPollMs, signal)
          }
          continue
        }

        if (notifiedNeedsUser && waitRes?.reason !== 'input-required') {
          notifiedNeedsUser = false
          try { onStatus?.('running', {}) } catch { /* ignore */ }
        }

        const reason = waitRes?.reason
        if (reason !== 'idle' && reason !== 'timeout') break

        // Attribute the wait outcome to OUR request before deciding it ended.
        lastInfo = await readTurnInfo(sc, targetId, reqId, afterSeq, signal)
        const ourTurnEnded = !!(lastInfo && lastInfo.started && lastInfo.ended)
        const rawState = waitRes?.state && typeof waitRes.state === 'object' ? waitRes.state : {}
        let mainBusy = isBusyState(rawState)

        if (reason === 'timeout' && !ourTurnEnded) {
          // Main session is still working (or our turn has not ended yet).
          if (childPhase === 'settling') childPhase = 'none'
          continue
        }
        if (reason === 'timeout' && ourTurnEnded && mainBusy && childPhase === 'none') {
          // Legacy: our turn ended while a foreign DM turn keeps the session
          // busy -> stop waiting for the group turn.
          break
        }
        if (reason === 'timeout' && ourTurnEnded && mainBusy) {
          // A background child woke the main session (or it is still active).
          if (childPhase === 'settling') childPhase = 'none'
          continue
        }

        // Main session is quiet (idle, or timeout with our turn ended and the
        // session not busy): check for running background child sessions.
        const activeChildren = await activeChildCount(sc, targetId)
        if (activeChildren > 0) {
          sawChildren = true
          childPhase = 'waiting'
          childGraceDeadline = 0
          try { onStatus?.('running', {}) } catch { /* ignore */ }
          let sleepMs = childPollMs
          if (deadline !== null) {
            const left = deadline - nowFn()
            if (left <= 0) throw makeError('TIMEOUT', 'DeepSeek 响应超时。', 'TimeoutError')
            sleepMs = Math.min(sleepMs, left)
          }
          await sleepAbortable(Math.max(1, sleepMs), signal)
          continue
        }
        if (!sawChildren && childPhase === 'none') break

        if (childPhase === 'waiting') {
          // Children just finished: wait a short grace window for the main
          // session to be woken for its final wrap-up turn.
          childPhase = 'settling'
          childGraceDeadline = nowFn() + childSettleGraceMs
        }
        if (!mainBusy) {
          try { mainBusy = isBusyState(await sc.state({ sessionId: targetId }, signal)) } catch { mainBusy = false }
        }
        if (mainBusy) {
          // Main session woke up; go back to normal waiting until it is idle.
          childPhase = 'none'
          continue
        }
        // Fast path: the wake-up turn already appended its final assistant
        // message after our first turn ended.
        if (ourTurnEnded && Number.isFinite(lastInfo.turnEndSeq) && lastInfo.turnEndSeq >= 0) {
          const recordsNow = await readEventRecords(sc, targetId, signal)
          if (hasAssistantAfterSeq(recordsNow, lastInfo.turnEndSeq)) break
        }
        if (nowFn() >= childGraceDeadline) break
        let settleSleep = Math.min(childPollMs, Math.max(1, childGraceDeadline - nowFn()))
        if (deadline !== null) {
          const left = deadline - nowFn()
          if (left <= 0) throw makeError('TIMEOUT', 'DeepSeek 响应超时。', 'TimeoutError')
          settleSleep = Math.min(settleSleep, left)
        }
        await sleepAbortable(Math.max(1, settleSleep), signal)
      }

      const eventsAvailable = typeof sc.events === 'function'
      let info = (lastInfo && lastInfo.started) ? lastInfo : null
      if (!info || (!info.started && eventsAvailable)) {
        info = await readTurnInfo(sc, targetId, reqId, afterSeq, signal)
      }
      // When the main agent dispatched background children, its first turn may
      // only be a short preamble. After the children finish and the main
      // session wakes up, the real answer is the LAST completed assistant
      // message after our user message.
      let finalText = null
      if (sawChildren) {
        if (eventsAvailable) {
          const records = await readEventRecords(sc, targetId, signal)
          finalText = extractAssistantText(records, { afterSeq, requestId: reqId, chronological: true })
        } else if (lastWait && Array.isArray(lastWait.output?.records)) {
          finalText = extractAssistantText(lastWait.output.records, { afterSeq, requestId: reqId, chronological: false })
        }
      }
      if (info.started) {
        const reason = String(info.endReason || '')
        if (reason === 'aborted') throw makeError('TURN_ABORTED_IN_DM', EMPLOYEE_BUSY_MESSAGES.turnStoppedInDm)
        if (reason === 'blocked') {
          throw makeError('DEEPSEEK_TURN_BLOCKED', 'DeepSeek 会话本轮被阻断（blocked），请确认底层会话未被归档或锁定。')
        }
        const answer = sawChildren && finalText !== null ? finalText : info.text
        if (!answer) {
          if (reason === 'error') throw makeError('DEEPSEEK_TURN_FAILED', 'DeepSeek 本轮执行失败，请稍后重试。')
          throw makeError('EMPTY_RESPONSE', 'DeepSeek 未返回文字答复。')
        }
        return { text: answer, effort: effortInfo, requestId: reqId, afterSeq }
      }
      // No attributed user/message: if the service exposes no events API (old
      // mocks), fall back to the bounded wait output; otherwise report failure.
      if (!eventsAvailable) {
        const records = Array.isArray(lastWait?.output?.records) ? lastWait.output.records : []
        const text = extractAssistantText(records, { afterSeq, requestId: reqId, chronological: false })
        if (text) return { text, effort: effortInfo, requestId: reqId, afterSeq }
      }
      const records = await readEventRecords(sc, targetId, signal)
      const blocked = records.some((rec) => {
        const ev = eventOfRecord(rec)
        return ev && ev.type === 'turn/end' && (!Number.isFinite(ev.seq) || ev.seq > afterSeq) && turnEndKindOfEvent(ev) === 'blocked'
      })
      if (blocked) {
        throw makeError('DEEPSEEK_TURN_BLOCKED', 'DeepSeek 会话本轮被阻断（blocked），请确认底层会话未被归档或锁定。')
      }
      throw makeError('EMPTY_RESPONSE', 'DeepSeek 未返回文字答复。')
    } catch (err) {
      if (promptAccepted && (signal?.aborted || err?.name === 'AbortError' || err?.name === 'TimeoutError')) {
        try { await cancelLocal(targetId, { requestId: reqId, afterSeq }) } catch { /* ignore */ }
      }
      if (signal?.aborted && err?.name !== 'AbortError') {
        throw makeError('ABORTED', '已取消。', 'AbortError')
      }
      throw err
    }
  }

  return {
    isAvailable,
    callLocal,
    cancelLocal,
  }
}

/**
 * DeepSeek intranet adapter backed by Cordis service `dshRelayGroupBridge`.
 * @param {object | (() => object | null | undefined)} bridgeOrGetter
 */
export function createRelayAdapter(bridgeOrGetter) {
  const getBridge = typeof bridgeOrGetter === 'function'
    ? bridgeOrGetter
    : () => bridgeOrGetter

  function isAvailable() {
    const b = getBridge()
    return Boolean(b && typeof b.sendHostTask === 'function' && typeof b.waitTerminal === 'function')
  }

  function cancelIntranet(requestId) {
    const b = getBridge()
    if (!b || typeof b.cancelLocalWaiting !== 'function' || !requestId) {
      return { localCancelled: true, remoteMayContinue: true }
    }
    try {
      return b.cancelLocalWaiting(requestId)
    } catch {
      return { localCancelled: true, remoteMayContinue: true }
    }
  }

  async function callIntranet({
    callerKey,
    cwd,
    prompt,
    approval = 'local',
    title,
    signal,
    timeoutMs = 600_000,
    onStatus,
    onCode,
  }) {
    const bridge = getBridge()
    if (!bridge || typeof bridge.sendHostTask !== 'function' || typeof bridge.waitTerminal !== 'function') {
      throw makeError('BRIDGE_UNAVAILABLE', '出差 DS 通道未就绪，请检查 dsh-relay-client 插件。')
    }
    if (signal?.aborted) throw makeError('ABORTED', '已取消。', 'AbortError')

    let sent
    try {
      sent = await bridge.sendHostTask({
        callerKey,
        cwd,
        text: String(prompt ?? ''),
        approval,
        title,
      })
    } catch (err) {
      const code = typeof err?.code === 'string' && err.code ? err.code : 'REMOTE_UNAVAILABLE'
      const msg = typeof err?.message === 'string' && err.message ? err.message : '无法提交任务到内网中继。'
      throw makeError(code, msg)
    }

    const req = sent?.request || null
    const requestId = typeof req?.id === 'string' ? req.id : ''
    if (!requestId) {
      throw makeError('REMOTE_INVALID_RESPONSE', '内网中继返回缺少请求标识。')
    }

    if (req.state === 'pending') {
      const expiresAt = sent.expires_at || req.expires_at || null
      if (typeof sent.verification_code === 'string' && sent.verification_code) {
        try { onCode?.(sent.verification_code, expiresAt, requestId) } catch { /* ignore */ }
      }
      try { onStatus?.('pending_approval', { requestId, expiresAt }) } catch { /* ignore */ }
    } else {
      try { onStatus?.('running', { requestId }) } catch { /* ignore */ }
    }

    try {
      let outcome
      if (timeoutMs === null) {
        // UNLIMITED: the shared relay bridge caps a single waitTerminal call, so
        // re-attach in bounded chunks. A chunk timeout only expires this waiter,
        // not the remote request; manual cancel still aborts via `signal`.
        // The intranet server may still enforce its own expiry (reported as REMOTE_EXPIRED).
        for (;;) {
          if (signal?.aborted) throw makeError('ABORTED', '已取消。', 'AbortError')
          try {
            outcome = await bridge.waitTerminal(requestId, { timeoutMs: 10 * 60 * 1000, signal })
            break
          } catch (chunkErr) {
            if (chunkErr?.name === 'TimeoutError' && !(signal?.aborted)) continue
            throw chunkErr
          }
        }
      } else {
        outcome = await bridge.waitTerminal(requestId, { timeoutMs, signal })
      }
      const finalReq = outcome?.request || outcome || {}
      const state = outcome?.state || finalReq.state || 'failed'
      if (state === 'completed') {
        const text = typeof finalReq.result === 'string' && finalReq.result.trim()
          ? finalReq.result
          : '（内网任务已完成，未返回文字内容）'
        return { text, channel: 'intranet', requestId, warning: sent.warning || null }
      }
      const errMsg = typeof finalReq.error === 'string' && finalReq.error
        ? finalReq.error
        : (state === 'denied' ? '内网已拒绝该请求。' : (state === 'expired' ? '内网请求已过期。' : '内网任务执行失败。'))
      throw makeError(`REMOTE_${String(state).toUpperCase()}`, errMsg)
    } catch (err) {
      if (signal?.aborted || err?.name === 'AbortError') {
        cancelIntranet(requestId)
        throw makeError('ABORTED', '已停止等待，远端可能仍在执行。', 'AbortError')
      }
      if (err?.name === 'TimeoutError') {
        cancelIntranet(requestId)
        throw makeError('TIMEOUT', '等待内网任务超时，远端可能仍在执行。', 'TimeoutError')
      }
      throw err
    }
  }

  return {
    isAvailable,
    callIntranet,
    cancelIntranet,
  }
}

// ---------------------------------------------------------------------------
// Gemini adapter (delegates to existing relay.py without modifying relay.py)
// ---------------------------------------------------------------------------

function parseRelayJson(stdout) {
  const lines = String(stdout || '').trim().split(/\r?\n/)
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i].trim()
    if (!line) continue
    try {
      const parsed = JSON.parse(line)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
    } catch { /* scan earlier lines */ }
  }
  return null
}

function killTree(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return
  if (process.platform !== 'win32') {
    try { process.kill(pid, 'SIGTERM') } catch { /* ignore */ }
    return
  }
  try {
    const killer = spawn('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
    killer.unref?.()
  } catch { /* ignore */ }
}

export function createGeminiAdapter(options = {}) {
  const relayPath = options.relayPath || resolveRelayPath(null)
  const bridgeStore = options.bridgeStore || null
  const getPythonCandidates = typeof options.pythonCandidates === 'function' ? options.pythonCandidates : pythonCandidates
  const spawnFn = typeof options.spawn === 'function' ? options.spawn : spawn

  function activeTurnFor(callerKey) {
    try {
      if (!bridgeStore || typeof bridgeStore.activeTurnInfo !== 'function') return null
      const active = bridgeStore.activeTurnInfo()
      return active && active.dsh_session_id === callerKey ? active : null
    } catch { return null }
  }

  function isActiveTurnOurs(active, { sinceMs = 0, expectedTurnId = '' } = {}) {
    if (!active || !active.turn_id) return false
    if (expectedTurnId) return String(active.turn_id) === String(expectedTurnId)
    const started = Date.parse(active.started_at || '')
    return Number.isFinite(sinceMs) && sinceMs > 0 && Number.isFinite(started) && started >= sinceMs - 500
  }

  function writeCooperativeCancelFlag(callerKey, { sinceMs = 0, expectedTurnId = '' } = {}) {
    if (!bridgeStore || typeof bridgeStore.activeTurnInfo !== 'function') return null
    try {
      const active = bridgeStore.activeTurnInfo()
      if (!active || active.dsh_session_id !== callerKey || !active.turn_id) return null
      // v20: never flag a turn that was not started by this group call.
      if (!isActiveTurnOurs(active, { sinceMs, expectedTurnId })) return null
      const turnId = String(active.turn_id)
      if (!/^[A-Za-z0-9._-]{1,100}$/.test(turnId) || turnId.includes('..')) return null
      const turnDir = path.join(bridgeStore.root, 'turns', turnId)
      if (!fs.statSync(turnDir).isDirectory()) return null
      const tmp = path.join(turnDir, `cancel.flag.tmp-${process.pid}`)
      fs.writeFileSync(tmp, JSON.stringify({ requested_at: new Date().toISOString(), by: 'employee-center-group' }), 'utf8')
      fs.renameSync(tmp, path.join(turnDir, 'cancel.flag'))
      return turnId
    } catch {
      return null
    }
  }

  function finalizeCancelTurn(python, cwd, turnId) {
    if (!python || !relayPath || !turnId || !/^[A-Za-z0-9._-]{1,100}$/.test(turnId)) return Promise.resolve()
    return new Promise((resolve) => {
      let child
      try {
        child = spawnFn(python, [relayPath, '--finalize-cancel', turnId], {
          cwd,
          env: process.env,
          windowsHide: true,
          stdio: 'ignore',
        })
      } catch {
        resolve()
        return
      }
      const timer = setTimeout(() => {
        try { if (child.pid) killTree(child.pid) } catch { /* ignore */ }
        resolve()
      }, 5000)
      timer.unref?.()
      child.on('error', () => { clearTimeout(timer); resolve() })
      child.on('close', () => { clearTimeout(timer); resolve() })
    })
  }

  function cancel(callerKey, { sinceMs = 0, expectedTurnId = '' } = {}) {
    const active = activeTurnFor(callerKey)
    const flaggedTurnId = writeCooperativeCancelFlag(callerKey, { sinceMs, expectedTurnId })
    const foreign = !flaggedTurnId && !!active && !isActiveTurnOurs(active, { sinceMs, expectedTurnId })
    return {
      flagged: Boolean(flaggedTurnId),
      turnId: flaggedTurnId,
      foreign,
      ...(foreign ? { message: EMPLOYEE_BUSY_MESSAGES.cancelForeign } : {}),
    }
  }

  async function runRelayOnce(python, args, text, cwd, signal, timeoutMs, callerKey, callSinceMs = Date.now()) {
    const attemptStartedMs = Date.now()
    return await new Promise((resolve) => {
      let child
      try {
        child = spawnFn(python, args, {
          cwd,
          env: process.env,
          windowsHide: true,
          stdio: ['pipe', 'pipe', 'pipe'],
        })
      } catch (err) {
        resolve({ spawnError: err })
        return
      }
      let settled = false
      let stdout = ''
      let stderr = ''
      let stdoutBytes = 0
      const MAX_BYTES = 8 * 1024 * 1024
      const outDecoder = new StringDecoder('utf8')
      const errDecoder = new StringDecoder('utf8')
      let timedOut = false
      let aborted = false
      let forcedKill = false
      let flaggedTurnId = null
      let killTimer = null

      const stopChild = () => {
        const tid = writeCooperativeCancelFlag(callerKey, { sinceMs: attemptStartedMs })
        if (tid) flaggedTurnId = tid
        if (!killTimer) {
          killTimer = setTimeout(() => {
            forcedKill = true
            if (!flaggedTurnId) flaggedTurnId = writeCooperativeCancelFlag(callerKey, { sinceMs: attemptStartedMs })
            killTree(child.pid)
          }, 3000)
          killTimer.unref?.()
        }
      }

      const onAbort = () => {
        aborted = true
        stopChild()
      }

      let timer = null
      if (timeoutMs !== null) {
        timer = setTimeout(() => {
          timedOut = true
          stopChild()
        }, Math.max(1000, Number(timeoutMs) || 600_000))
        timer.unref?.()
      }

      if (signal) {
        if (signal.aborted) onAbort()
        else signal.addEventListener('abort', onAbort, { once: true })
      }

      const finish = (val) => {
        if (settled) return
        settled = true
        if (timer) clearTimeout(timer)
        if (killTimer) clearTimeout(killTimer)
        if (signal) {
          try { signal.removeEventListener('abort', onAbort) } catch { /* ignore */ }
        }
        resolve(val)
      }

      child.stdin?.on('error', () => { /* child may exit early */ })
      child.on('error', (err) => {
        if (!child.pid && stdoutBytes === 0 && stderr.length === 0) {
          finish({ spawnError: err })
        }
      })
      child.stdout?.on('data', (chunk) => {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8')
        stdoutBytes += buf.length
        if (stdoutBytes <= MAX_BYTES) stdout += outDecoder.write(buf)
      })
      child.stderr?.on('data', (chunk) => {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8')
        if (stderr.length < 32 * 1024) stderr += errDecoder.write(buf)
      })
      child.on('close', (code, sig) => {
        if (stdoutBytes <= MAX_BYTES) stdout += outDecoder.end()
        if (stderr.length < 32 * 1024) stderr += errDecoder.end()
        finish({ code, sig, stdout, stderr, timedOut, aborted, forcedKill, flaggedTurnId })
      })
      try { child.stdin?.end(String(text ?? ''), 'utf8') } catch (err) { finish({ spawnError: err }) }
    })
  }

  function findCallTurnId(callerKey, sinceMs) {
    try {
      if (bridgeStore && typeof bridgeStore.snapshotSession === 'function') {
        const snap = bridgeStore.snapshotSession(callerKey)
        const turns = Array.isArray(snap && snap.turns) ? snap.turns : []
        let best = null
        let bestMs = -Infinity
        for (const t of turns) {
          const ms = Date.parse((t && (t.started_at || t.finished_at)) || '')
          if (!Number.isFinite(ms) || ms < sinceMs - 500) continue
          if (ms >= bestMs) { bestMs = ms; best = t }
        }
        if (best && typeof best.turn_id === 'string' && best.turn_id) return best.turn_id
      }
    } catch { /* fall through */ }
    const active = activeTurnFor(callerKey)
    return isActiveTurnOurs(active, { sinceMs }) ? String(active.turn_id) : ''
  }

  async function call({ callerKey, cwd, prompt, model, effort, signal, timeoutMs = 600_000 }) {
    if (signal?.aborted) throw makeError('ABORTED', '已取消。', 'AbortError')
    if (typeof cwd !== 'string' || !cwd || !path.isAbsolute(cwd)) {
      throw makeError('INVALID_CWD', '群聊工作目录不可用。')
    }
    try {
      if (!fs.statSync(cwd).isDirectory()) throw new Error('not dir')
    } catch {
      throw makeError('INVALID_CWD', '群聊工作目录不可用。')
    }
    // v20 busy gate: a turn already running for this caller session belongs to
    // the private DM (the group has not spawned its relay child yet) -> ask the
    // group user to retry later instead of queueing behind the private turn.
    if (activeTurnFor(callerKey)) throw makeError('EMPLOYEE_BUSY_IN_DM', EMPLOYEE_BUSY_MESSAGES.gemini)
    const callStartedMs = Date.now()

    // G4.2 automatic effort → explicit Gemini relay model. Auto mode only ever
    // maps medium/high to gemini-4-neon-medium / gemini-4-neon-high; it never
    // selects xhigh/max/Helium. An explicit member modelId always wins.
    const customModel = typeof model === 'string' && model.trim() ? model.trim() : ''
    let autoModel = ''
    let effortOutcome = null
    if (effort !== undefined && effort !== null && effort !== '') {
      if (customModel) {
        effortOutcome = {
          requested: effort, applied: false, level: null, model: customModel,
          warning: '成员已自定义 Gemini 模型，自动档位未覆盖。',
        }
      } else if (effort === 'medium' || effort === 'high') {
        autoModel = 'gemini-4-neon-' + effort
        effortOutcome = { requested: effort, applied: true, level: effort, model: autoModel }
      } else {
        effortOutcome = {
          requested: effort, applied: false, level: null, model: null,
          warning: 'Gemini 自动档位仅支持 medium/high，已按原模型继续。',
        }
      }
    }
    const effectiveModel = customModel || autoModel || null
    // null = UNLIMITED → relay.py receives `--timeout 0` (no deadline there
    // either); finite values keep the old minimum of 10 seconds.
    const timeoutSeconds = timeoutMs === null ? 0 : Math.max(10, Math.ceil((Number(timeoutMs) || 600_000) / 1000))
    const args = [relayPath, '-', '--caller-session', callerKey, '--source', 'employee-center']
    if (effectiveModel) args.push('--model', effectiveModel)
    args.push('--timeout', String(timeoutSeconds))

    let lastSpawnError = null
    for (const py of getPythonCandidates()) {
        if (signal?.aborted) throw makeError('ABORTED', '已取消。', 'AbortError')
        const res = await runRelayOnce(py, args, prompt, cwd, signal, timeoutMs, callerKey, callStartedMs)
        if (res.spawnError) {
          lastSpawnError = res.spawnError
          continue
        }
        if (res.forcedKill) {
          const turnId = res.flaggedTurnId || writeCooperativeCancelFlag(callerKey, { sinceMs: callStartedMs })
          if (turnId) await finalizeCancelTurn(py, cwd, turnId)
        }
        if (res.aborted || signal?.aborted) throw makeError('ABORTED', '已取消。', 'AbortError')
        if (res.timedOut) throw makeError('TIMEOUT', 'Gemini 响应超时。', 'TimeoutError')
        if (res.code === 0) {
          const answer = String(res.stdout || '').replace(/\r?\n$/, '')
          if (!answer.trim()) throw makeError('EMPTY_RESPONSE', 'Gemini 未返回文字答复。')
          const turnId = findCallTurnId(callerKey, callStartedMs)
          return { text: answer, effort: effortOutcome, ...(turnId ? { turnId } : {}) }
        }
        const payload = parseRelayJson(res.stdout)
        const pCode = typeof payload?.code === 'string' ? payload.code : ''
        const pErr = typeof payload?.error === 'string' ? payload.error : ''
        if (pCode === 'busy' || /another agy turn is running/i.test(pErr)) {
          // If the busy turn belongs to our own caller session S, it is the
          // private DM turn -> report busy (no retry/queueing). Otherwise it is
          // another session occupying agy -> keep the existing retry behavior.
          if (activeTurnFor(callerKey)) throw makeError('EMPLOYEE_BUSY_IN_DM', EMPLOYEE_BUSY_MESSAGES.gemini)
          const busyErr = makeError('RELAY_BUSY', 'Gemini 正忙，排队中。')
          busyErr.retryable = true
          throw busyErr
        }
        if (pCode === 'cancelled' || payload?.status === 'CANCELLED') {
          throw makeError('ABORTED', '已取消。', 'AbortError')
        }
        // v5: explicit quota/usage-limit failures are surfaced as a controlled,
        // classified error so the runner can hand off to the Gemini App manual
        // flow. stderr/stdout text is used ONLY for this local classification —
        // it is never included in the thrown message. Busy/timeouts/cancel and
        // every other failure keep the exact old GEMINI_FAILED semantics.
        const quotaClassifyInput = {
          code: pCode,
          message: [pErr, payload?.message, payload?.detail, res.stderr].filter(x => typeof x === 'string' && x).join('\n'),
          quotaExhausted: payload?.quota_exhausted === true || payload?.quotaExhausted === true,
        }
        if (pCode !== 'busy' && pCode !== 'timeout' && pCode !== 'cancelled' && isQuotaExhaustedError(quotaClassifyInput)) {
          const quotaErr = makeError('GEMINI_QUOTA_EXHAUSTED', 'Antigravity 额度已用完。')
          quotaErr.quotaExhausted = true
          throw quotaErr
        }
        throw makeError('GEMINI_FAILED', sanitizeTurnError(pErr, 'failed'))
    }
    throw makeError('RELAY_UNAVAILABLE', lastSpawnError ? '找不到 Python，无法启动 Gemini 通道。' : '无法启动 Gemini 通道。')
  }

  return {
    isAvailable: () => Boolean(relayPath),
    call,
    cancel,
  }
}

// ---------------------------------------------------------------------------
// ChatGPT (Codex) adapter — wraps bridge/codex-runner.mjs
// (`codex exec --json` / `codex exec resume`) with:
//   - per-callerKey busy gate (different callers run in parallel, no global lock)
//   - AbortSignal support (cancels the remote job and throws ABORTED)
//   - deadline handling including timeoutMs === null (unlimited wait)
//   - strictly sanitized errors: raw stderr / paths / account / tokens never leak
//   - session resume via session_id + effort / usage passthrough
// All heavy lifting is injected for zero-network unit tests.
// ---------------------------------------------------------------------------

const CODEX_TERMINAL_STATUSES = new Set(['completed', 'failed', 'cancelled'])
const CODEX_NOT_LOGGED_IN_RE = /not logged in|login|unauthor/i
const CODEX_UNLIMITED_JOB_SECONDS = 86_400 // job-side ceiling; adapter waits without deadline when timeoutMs===null
const CODEX_BUSY_MESSAGE = 'ChatGPT 上一轮还没结束，请稍后再试。'
const CODEX_NOT_LOGGED_IN_MESSAGE = 'ChatGPT（Codex）尚未登录，请用户在本机终端运行 codex login 完成授权。'
const CODEX_EMPTY_MESSAGE = 'ChatGPT 未返回文字答复。'
const CODEX_FAILED_MESSAGE = 'ChatGPT（Codex）执行失败，请稍后重试。'
const CODEX_TIMEOUT_MESSAGE = 'ChatGPT 响应超时。'
const CODEX_ABORT_MESSAGE = '已取消。'

function normalizeCodexCallerKey(callerKey) {
  return typeof callerKey === 'string' && callerKey.trim() ? callerKey.trim() : '__codex_default__'
}

function codexAbortError() {
  return makeError('ABORTED', CODEX_ABORT_MESSAGE, 'AbortError')
}

function codexTimeoutError() {
  return makeError('TIMEOUT', CODEX_TIMEOUT_MESSAGE, 'TimeoutError')
}

/**
 * @param {object} [options]
 * @param {typeof realStartCodexJob} [options.startCodexJob]
 * @param {typeof realWaitCodexJob} [options.waitCodexJob]
 * @param {typeof realCancelCodexJob} [options.cancelCodexJob]
 * @param {() => Promise<{logged_in?: boolean}>} [options.getStatus] optional status hint for isAvailable()
 * @param {() => boolean} [options.isAvailable] optional synchronous availability override
 * @returns {{ isAvailable: () => boolean, call: (args: object) => Promise<object>, cancel: (callerKey: string) => Promise<{cancelled: boolean, jobId: string|null}> }}
 */
export function createCodexAdapter(options = {}) {
  const startJob = typeof options.startCodexJob === 'function' ? options.startCodexJob : realStartCodexJob
  const waitJob = typeof options.waitCodexJob === 'function' ? options.waitCodexJob : realWaitCodexJob
  const cancelJob = typeof options.cancelCodexJob === 'function' ? options.cancelCodexJob : realCancelCodexJob
  const injectedStatus = typeof options.getStatus === 'function' ? options.getStatus : null
  const nowFn = typeof options.now === 'function' ? options.now : Date.now

  /** callerKey -> { jobId: string|null, cancelRequested: boolean } */
  const active = new Map()

  // Optional non-blocking status hint, only when getStatus was explicitly
  // injected (tests). isAvailable() itself never does slow IO.
  let loggedInHint = null
  let statusProbeStarted = false
  function maybeProbeStatus() {
    if (!injectedStatus || statusProbeStarted) return
    statusProbeStarted = true
    try {
      Promise.resolve(injectedStatus()).then((st) => {
        if (st && typeof st.logged_in === 'boolean') loggedInHint = st.logged_in
      }, () => { /* unknown: keep treating the adapter as available */ })
    } catch { /* unknown */ }
  }

  function isAvailable() {
    if (typeof options.isAvailable === 'function') {
      try { return Boolean(options.isAvailable()) } catch { return false }
    }
    maybeProbeStatus()
    return loggedInHint !== false
  }

  async function waitWithSignal(jobId, sliceSeconds, signal) {
    if (!signal) return await waitJob(jobId, sliceSeconds)
    if (signal.aborted) throw codexAbortError()
    let onAbort = null
    const abortPromise = new Promise((_, reject) => {
      onAbort = () => reject(codexAbortError())
      signal.addEventListener('abort', onAbort, { once: true })
    })
    let waitPromise
    try {
      waitPromise = Promise.resolve(waitJob(jobId, sliceSeconds))
    } catch (err) {
      try { signal.removeEventListener('abort', onAbort) } catch { /* ignore */ }
      throw err
    }
    // The job may still settle after we stop waiting on abort; never let that
    // become an unhandled rejection.
    waitPromise.catch(() => {})
    try {
      return await Promise.race([waitPromise, abortPromise])
    } finally {
      try { signal.removeEventListener('abort', onAbort) } catch { /* ignore */ }
    }
  }

  async function call({
    callerKey,
    onJobId,
    cwd,
    prompt,
    model = null,
    effort = null,
    sandbox = 'workspace-write',
    sessionId = null,
    signal,
    timeoutMs = 600_000,
  } = {}) {
    // 1) cwd must be a non-empty absolute path to an existing directory.
    if (typeof cwd !== 'string' || !cwd || !path.isAbsolute(cwd)) {
      throw makeError('INVALID_CWD', '群聊工作目录不可用。')
    }
    try {
      if (!fs.statSync(cwd).isDirectory()) throw new Error('not a directory')
    } catch {
      throw makeError('INVALID_CWD', '群聊工作目录不可用。')
    }
    if (signal?.aborted) throw codexAbortError()

    // 2) Per-caller busy gate: one live ChatGPT turn per callerKey; unrelated
    // callers (rooms / DM channels) run in parallel with no global lock.
    const key = normalizeCodexCallerKey(callerKey)
    if (active.has(key)) throw makeError('CODEX_BUSY', CODEX_BUSY_MESSAGE)
    const entry = { jobId: null, cancelRequested: false }
    active.set(key, entry)

    try {
      const unlimited = timeoutMs === null
      const effectiveTimeoutMs = unlimited ? CODEX_UNLIMITED_JOB_SECONDS * 1000 : (Number(timeoutMs) || 600_000)
      const timeoutSeconds = Math.max(1, Math.ceil((timeoutMs === null ? CODEX_UNLIMITED_JOB_SECONDS * 1000 : Number(timeoutMs) || 600_000) / 1000))
      const started = await startJob({
        prompt: String(prompt ?? ''),
        cwd,
        session_id: sessionId || null,
        model: model || null,
        effort: effort || null,
        sandbox,
        timeout_seconds: timeoutSeconds,
        wait_seconds: 0,
      })
      let res = started && typeof started === 'object' ? started : null
      const jobId = res && typeof res.job_id === 'string' && res.job_id ? res.job_id : ''
      entry.jobId = jobId || null
      if (jobId && onJobId) onJobId(jobId)

      if (jobId && entry.cancelRequested) {
        // cancel(callerKey) was called while startCodexJob was still allocating.
        try { await cancelJob(jobId) } catch { /* ignore */ }
        throw codexAbortError()
      }

      if (!(res && CODEX_TERMINAL_STATUSES.has(res.status))) {
        if (!jobId) throw makeError('CODEX_FAILED', CODEX_FAILED_MESSAGE)
        const deadline = unlimited ? null : nowFn() + effectiveTimeoutMs
        for (;;) {
          if (signal?.aborted) throw codexAbortError()
          let slice = 600
          if (deadline !== null) {
            const remainMs = deadline - nowFn()
            if (remainMs <= 0) throw codexTimeoutError()
            slice = Math.min(600, remainMs / 1000)
          }
          const waitStartedAt = nowFn()
          res = await waitWithSignal(jobId, slice, signal)
          if (signal?.aborted) throw codexAbortError()
          if (res && CODEX_TERMINAL_STATUSES.has(res.status)) break
          // A fake/instant wait must not busy-spin until the deadline.
          const waited = nowFn() - waitStartedAt
          if (waited < 5) {
            let sleepMs = 10
            if (deadline !== null) sleepMs = Math.max(1, Math.min(10, deadline - nowFn()))
            await sleepAbortable(sleepMs, signal)
          }
        }
      }

      if (signal?.aborted) throw codexAbortError()
      const rawError = res && typeof res.error === 'string' ? res.error : ''
      const finalText = res && typeof res.final_text === 'string' ? res.final_text : ''
      if (res?.status !== 'completed' && res?.status !== 'cancelled' && isQuotaExhaustedError(rawError)) throw Object.assign(makeError('CODEX_QUOTA', 'ChatGPT 额度耗尽'), { quotaExhausted: true })
      if (CODEX_NOT_LOGGED_IN_RE.test(rawError)) {
        throw makeError('CODEX_NOT_LOGGED_IN', CODEX_NOT_LOGGED_IN_MESSAGE)
      }
      if (res && res.status === 'cancelled') throw codexAbortError()
      if (res && res.status === 'completed') {
        if (!finalText.trim()) throw makeError('EMPTY_RESPONSE', CODEX_EMPTY_MESSAGE)
        return {
          text: finalText,
          sessionId: res.session_id || sessionId || null,
          jobId: res.job_id || jobId || null,
          usage: res.usage || null,
          effort: { requested: effort || null, applied: Boolean(effort), level: effort || null },
        }
      }
      throw makeError('CODEX_FAILED', CODEX_FAILED_MESSAGE)
    } catch (err) {
      const isAbort = signal?.aborted === true || err?.name === 'AbortError'
      const isTimeout = err?.name === 'TimeoutError'
      // cancel(callerKey) already cancelled the job; don't call cancelCodexJob twice.
      if (entry.jobId && (isAbort || isTimeout) && !(isAbort && entry.cancelRequested)) {
        try { await cancelJob(entry.jobId) } catch { /* ignore */ }
      }
      if (isAbort) throw codexAbortError()
      if (isTimeout) throw codexTimeoutError()
      if (isQuotaExhaustedError(err)) throw Object.assign(makeError('CODEX_QUOTA', 'ChatGPT 额度耗尽'), { quotaExhausted: true })
      if (err && err.name === 'AdapterError' && typeof err.code === 'string') throw err
      // Map unexpected runner errors safely: classify login failures by text,
      // but NEVER surface the raw error text in message/code.
      if (CODEX_NOT_LOGGED_IN_RE.test(String(err?.message || ''))) {
        throw makeError('CODEX_NOT_LOGGED_IN', CODEX_NOT_LOGGED_IN_MESSAGE)
      }
      throw makeError('CODEX_FAILED', CODEX_FAILED_MESSAGE)
    } finally {
      if (active.get(key) === entry) active.delete(key)
    }
  }

  async function cancel(callerKey) {
    const key = normalizeCodexCallerKey(callerKey)
    const entry = active.get(key)
    if (!entry) return { cancelled: false, jobId: null }
    entry.cancelRequested = true
    const jobId = entry.jobId || null
    if (!jobId) return { cancelled: false, jobId: null }
    try {
      await cancelJob(jobId)
      return { cancelled: true, jobId }
    } catch {
      return { cancelled: false, jobId }
    }
  }

  return { isAvailable, call, cancel }
}
