
export const DEFAULT_TIMEZONE = 'Asia/Hong_Kong'
export const WAIT_SLICE_MS = 60_000

export function makeError(code, message, name = 'AdapterError') {
  const err = new Error(message)
  err.name = name
  err.code = code
  return err
}

export function sleepAbortable(ms, signal) {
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

export function extractTextFromAssistantEvent(ev) {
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
      bestSeq = seq
      bestText = txt
      if (Number.isFinite(ev.seq)) break
    } else if (seq >= bestSeq) {
      bestSeq = seq
      bestText = txt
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

export const EMPLOYEE_BUSY_MESSAGES = Object.freeze({
  deepseek: 'DeepSeek 正在私聊中处理任务（或等待审批），请稍后再 @ 或切到 DeepSeek 私聊继续。',
  gemini: 'Gemini 正在私聊中处理任务，请稍后再 @ 或切到 Gemini 私聊继续。',
  intranet: '出差 DS 正在私聊中处理任务，请稍后再 @ 或切到出差 DS 私聊继续。',
  cancelForeign: '当前运行的是私聊手动任务，群聊未取消它；如需停止请切到对应私聊页。',
  turnStoppedInDm: '该轮已在私聊中手动停止。',
})

export function eventOfRecord(rec) {
  return rec && typeof rec === 'object' && rec.event && typeof rec.event === 'object' ? rec.event : rec
}

export function turnEndKindOfEvent(ev) {
  const reason = ev && ev.data ? ev.data.reason : ''
  if (typeof reason === 'string') return reason
  if (reason && typeof reason === 'object') {
    if (typeof reason.kind === 'string') return reason.kind
    if (typeof reason.type === 'string') return reason.type
  }
  const alt = ev && ev.data ? (ev.data.reasonKind || ev.data.blockedReason) : ''
  return typeof alt === 'string' ? alt : ''
}

// Both reply selection and progress must stop at the same boundary. Host
// context injections are user/message records too, but are not user turns.
function turnWindow(events, anchor, userIdx) {
  let turnNumber = anchor.turnNumber ?? null
  const start = userIdx + 1
  const sliding = userIdx < 0
  if (sliding && !(anchor.userSeq >= 0 && events[0]?.seq > anchor.userSeq)) return null
  let end = start
  let terminal = null
  let boundary = false
  let matchedNumber = false
  for (; end < events.length; end++) {
    const ev = events[end]
    if (ev.type === 'turn/start' || (ev.type === 'user/message' && ev.data?.source?.kind === 'user')) {
      boundary = true
      break
    }
    if (ev.type === 'user/message') continue
    const number = ev.data?.turn
    if (Number.isFinite(number)) {
      if (turnNumber !== null && turnNumber !== number) {
        // A window may start halfway through a later turn. Do not adopt
        // unnumbered text preceding the first conflicting turn number.
        if (sliding && !matchedNumber) return null
        boundary = true
        break
      }
      matchedNumber = true
      turnNumber = number
    }
    if (ev.type === 'turn/end') {
      terminal = ev
      break
    }
  }
  if (sliding && end === start && !terminal) return null
  return { start, end, turnNumber, terminal, boundary }
}

// A queued request is not attributable until its own rpcId has been observed.
// Only that confirmed anchor can be reused when the history window advances.
export function extractTurnInfo(records, { afterSeq = -1, requestId = '', knownTurn = null } = {}) {
  const out = {
    started: false, ended: false, active: false, text: '', turnNumber: null,
    endReason: '', userSeq: -1, turnStartSeq: -1, turnEndSeq: -1,
  }
  if (!Array.isArray(records) || !records.length || !requestId) return out
  const events = records.map(eventOfRecord).filter(Boolean)
  const userIdx = events.findLastIndex(ev => ev.type === 'user/message' &&
    ev.data?.source?.kind === 'user' && ev.data.source.rpcId === requestId &&
    (!Number.isFinite(ev.seq) || ev.seq > afterSeq))
  if (userIdx < 0 && !(knownTurn?.userSeq > afterSeq)) return out
  const anchor = {
    userSeq: events[userIdx]?.seq ?? knownTurn?.userSeq ?? -1,
    turnStartSeq: knownTurn?.turnStartSeq ?? -1,
    turnNumber: knownTurn?.turnNumber ?? null,
  }
  for (let i = userIdx - 1; i >= 0; i--) {
    const ev = events[i]
    if (ev.type === 'turn/end') break
    if (ev.type !== 'turn/start') continue
    anchor.turnStartSeq = ev.seq ?? -1
    if (Number.isFinite(ev.data?.turn)) anchor.turnNumber = ev.data.turn
    break
  }
  const window = turnWindow(events, anchor, userIdx)
  if (!window) return out
  const { start, end, terminal, boundary, turnNumber } = window
  Object.assign(out, anchor, { started: true, turnNumber, active: !terminal && !boundary })
  for (let i = end - 1; i >= start; i--) {
    const ev = events[i]
    if (ev.type !== 'assistant/message' || ev.seq <= afterSeq) continue
    out.text = extractTextFromAssistantEvent(ev)
    if (out.text) break
  }
  if (terminal) {
    out.ended = true
    out.turnEndSeq = terminal.seq ?? -1
    out.endReason = turnEndKindOfEvent(terminal)
  }
  return out
}

// Only consume sequenced records inside the group request's own turn.
// Never project assistant text, tool arguments or raw tool output.
export function createTurnProgressReader(onEvent) {
  let cursor = -1
  let closed = false
  function project(type, data) {
    if (!data || typeof data !== 'object') return
    if (/^(?:assistant\/)?(?:thought|thinking|reasoning)(?:_delta|\/delta)?$/.test(type)) {
      const text = data.text ?? data.delta ?? data.thinking ?? data.reasoning ?? data.thought
      if (typeof text === 'string' && text) onEvent({ type: 'thought_delta', text })
      return
    }
    const msg = data.message
    const callId = data.toolCallId ?? data.callId ?? data.tool_use_id ?? data.id ?? msg?.toolCallId ?? msg?.source?.callId
    const name = data.name || data.toolName || data.tool_name || msg?.name || msg?.toolName
    if (!callId) return
    if (['tool/start', 'tool/call', 'tool_call', 'tool_use', 'tool-call'].includes(type)) {
      onEvent({ type: 'tool_call', callId, name })
    } else if (['tool/end', 'tool/result', 'tool_result', 'tool-result'].includes(type)) {
      const ok = data.ok !== false && !data.isError && !data.error && data.status !== 'failed' && !msg?.isError
      onEvent({ type: 'tool_result', callId, name, ok, summary: typeof data.summary === 'string' ? data.summary.slice(0, 240) : undefined })
    }
  }
  return function report(records, anchor) {
    if (typeof anchor === 'number') anchor = { userSeq: anchor }
    if (closed || !onEvent || !Number.isFinite(anchor?.userSeq) || anchor.userSeq < 0) return
    const events = records.map(eventOfRecord).filter(Boolean)
    const userIdx = events.findIndex(ev => ev.seq === anchor.userSeq && ev.type === 'user/message')
    const window = turnWindow(events, anchor, userIdx)
    if (!window) return
    closed = !!window.terminal || window.boundary
    for (let i = window.start; i < window.end; i++) {
      const ev = events[i]
      if (ev.type === 'user/message' || !Number.isFinite(ev.seq) || ev.seq <= cursor || ev.seq <= anchor.userSeq) continue
      cursor = ev.seq
      try {
        project(ev.type, ev.data ?? ev)
        const blocks = ev.data?.message?.content
        if (ev.type === 'assistant/message' && Array.isArray(blocks)) {
          for (const block of blocks) project(block?.type, block)
        }
      } catch { /* Unsupported host events are optional. */ }
    }
  }
}
