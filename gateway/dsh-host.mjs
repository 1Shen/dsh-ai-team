import { createTurnProgressReader, DEFAULT_TIMEZONE, WAIT_SLICE_MS, makeError, sleepAbortable, extractTextFromAssistantEvent, extractAssistantText, applySessionEffort, EMPLOYEE_BUSY_MESSAGES, eventOfRecord, turnEndKindOfEvent, extractTurnInfo } from './dsh-events.mjs'
export function createDeepSeekAdapter(sessionControllerOrGetter, options = {}) {
  const getSc = typeof sessionControllerOrGetter === 'function'
    ? sessionControllerOrGetter
    : () => sessionControllerOrGetter
  const nowFn = typeof options.now === 'function' ? options.now : Date.now
  const waitSliceMs = Number.isFinite(options.waitSliceMs) && options.waitSliceMs > 0 ? options.waitSliceMs : WAIT_SLICE_MS
  const needsUserPollMs = Number.isFinite(options.needsUserPollMs) && options.needsUserPollMs > 0 ? options.needsUserPollMs : 1500
  const maxMessages = Number.isInteger(options.maxMessages) && options.maxMessages > 0 ? options.maxMessages : 200
  const getLlm = typeof options.getLlm === 'function' ? options.getLlm : null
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
        maxMessages: Math.max(maxMessages, 1000),
      }, signal)
      return Array.isArray(evResp?.records) ? evResp.records : []
    } catch {
      return []
    }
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

  // A child wake-up can start another turn without a user prompt. Never
  // follow it across a real user message or a missing end-of-turn marker.
  function childReply(records, endSeq) {
    if (!(endSeq >= 0)) return ''
    let inside = false, text = ''
    for (const record of records) {
      const ev = eventOfRecord(record)
      if (ev?.type === 'turn/end' && ev.seq === endSeq) inside = true
      if (!inside || !ev || ev.seq <= endSeq) continue
      if (ev.type === 'user/message' && ev.data?.source?.kind === 'user') break
      if (ev.type === 'assistant/message') text = extractTextFromAssistantEvent(ev) || text
    }
    return text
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
        const last = records.map(eventOfRecord).filter(e => e?.type === 'user/message' && e.data?.source?.kind === 'user').at(-1)
        if (info.ended) return { ...result, target: 'ended' }
        if (signal.aborted || (attempt && (!stillActive?.() || !st.running))) return result
        if (info.active && last?.data?.source?.rpcId === requestId) {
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
    prompt, images,
    signal,
    timeoutMs = 600_000,
    onStatus, onEvent,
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

    const unlimited = timeoutMs === null
    const deadline = unlimited ? null : nowFn() + Math.max(1000, Number(timeoutMs) || 600_000)
    const reqId = requestId || `ec-grp-${nowFn().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    const report = createTurnProgressReader(onEvent)
    let promptAccepted = false
    let afterSeq = -1

    const st0 = await sc.state({ sessionId: targetId }, signal)
    if (isBusyState(st0)) throw makeError('EMPLOYEE_BUSY_IN_DM', EMPLOYEE_BUSY_MESSAGES.deepseek)
    afterSeq = Number.isFinite(st0?.cursor) ? st0.cursor : -1

    // Keep only the confirmed request anchor and latest nonempty answer.
    // A subsequent window may contain just the terminal event.
    let knownTurn = null
    let lastBestText = ''
    async function readTurnInfo() {
      if (knownTurn && !knownTurn.active) return knownTurn
      const records = await readEventRecords(sc, targetId, signal)
      const info = extractTurnInfo(records, { afterSeq, requestId: reqId, knownTurn })
      if (info.started) {
        knownTurn = info
        if (info.text) lastBestText = info.text
        report(records, info)
      }
      return info
    }

    let effortInfo = null
    if (effort !== undefined && effort !== null && effort !== '') {
      try {
        effortInfo = await applySessionEffort(sc, targetId, effort, { getLlm })
      } catch {
        effortInfo = { requested: effort, applied: false, level: null, warning: '设置会话档位失败，已按当前档位继续。' }
      }
    }

    try {
      if (images?.length) prompt += images.map(file => '\n[附带本地图片，请直接读取查看：' + file + ']').join('')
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
        let slice = onEvent ? Math.min(waitSliceMs, 1500) : waitSliceMs
        if (deadline !== null) {
          const remaining = deadline - nowFn()
          if (remaining <= 0) throw makeError('TIMEOUT', 'DeepSeek 响应超时。', 'TimeoutError')
          slice = Math.min(slice, remaining)
        }
        if (childPhase !== 'none') slice = Math.min(slice, Math.max(50, childPollMs))
        const waitRes = await sc.wait({
          sessionId: targetId,
          afterSeq,
          timeoutMs: slice,
          maxMessages,
        }, signal)
        lastWait = waitRes

        if (waitRes?.reason === 'input-required') {
          if (!notifiedNeedsUser) {
            lastInfo = await readTurnInfo()
            if (lastInfo.active) {
              notifiedNeedsUser = true
              try { onStatus?.('needs_user', { pendingInput: waitRes.state?.pendingInput || [] }) } catch { /* ignore */ }
            } else if (lastInfo.started) {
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

        lastInfo = await readTurnInfo()
        const ourTurnEnded = lastInfo.started && !lastInfo.active
        const rawState = waitRes?.state && typeof waitRes.state === 'object' ? waitRes.state : {}
        let mainBusy = isBusyState(rawState)

        if (reason === 'timeout' && !ourTurnEnded) {
          if (childPhase === 'settling') childPhase = 'none'
          continue
        }
        if (reason === 'timeout' && ourTurnEnded && mainBusy && childPhase === 'none') {
          break
        }
        if (reason === 'timeout' && ourTurnEnded && mainBusy) {
          if (childPhase === 'settling') childPhase = 'none'
          continue
        }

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
          childPhase = 'settling'
          childGraceDeadline = nowFn() + childSettleGraceMs
        }
        if (!mainBusy) {
          try { mainBusy = isBusyState(await sc.state({ sessionId: targetId }, signal)) } catch { mainBusy = false }
        }
        if (mainBusy) {
          childPhase = 'none'
          continue
        }
        if (ourTurnEnded && Number.isFinite(lastInfo.turnEndSeq) && lastInfo.turnEndSeq >= 0) {
          const recordsNow = await readEventRecords(sc, targetId, signal)
          if (childReply(recordsNow, lastInfo.turnEndSeq)) break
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
      const info = lastInfo?.started ? lastInfo : await readTurnInfo()
      if (info.started) {
        const reason = String(info.endReason || '')
        if (reason === 'aborted') throw makeError('TURN_ABORTED_IN_DM', EMPLOYEE_BUSY_MESSAGES.turnStoppedInDm)
        if (reason === 'blocked') {
          throw makeError('DEEPSEEK_TURN_BLOCKED', 'DeepSeek 会话本轮被阻断（blocked），请确认底层会话未被归档或锁定。')
        }
        const wakeText = sawChildren && info.ended
          ? childReply(await readEventRecords(sc, targetId, signal), info.turnEndSeq) : ''
        const answer = wakeText || info.text || lastBestText
        if (!answer) {
          if (reason === 'error') throw makeError('DEEPSEEK_TURN_FAILED', 'DeepSeek 本轮执行失败，请稍后重试。')
          throw makeError('EMPTY_RESPONSE', 'DeepSeek 未返回文字答复。')
        }
        return { text: answer, effort: effortInfo, requestId: reqId, afterSeq }
      }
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

  async function waitForRemote(bridge, requestId, signal, timeoutMs) {
    try {
      for (;;) {
        if (signal?.aborted) throw makeError('ABORTED', '已取消。', 'AbortError')
        try {
          return await bridge.waitTerminal(requestId, { timeoutMs: timeoutMs ?? 600_000, signal })
        } catch (err) {
          if (timeoutMs === null && err?.name === 'TimeoutError' && !signal?.aborted) continue
          throw err
        }
      }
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

  async function pushIntranet({ cwd, localPath, remotePath, sha256, approval = 'local', signal,
    timeoutMs = 600_000, onStatus, onCode }) {
    const bridge = getBridge()
    if (!bridge) throw makeError('BRIDGE_UNAVAILABLE', '出差 DS 通道未就绪。')
    if (typeof bridge.pushHostFile !== 'function') throw makeError('PUSH_UNSUPPORTED', '当前 dsh-relay-client 版本不支持自动推送交接报告。')
    signal?.throwIfAborted()
    const sent = await bridge.pushHostFile({ cwd, localPath, remotePath, sha256, approval, signal, timeoutMs: timeoutMs ?? 600_000 })
    const requestId = sent?.request_id
    if (!requestId) throw makeError('REMOTE_INVALID_RESPONSE', '内网中继返回缺少请求标识。')
    let state = sent.state
    if (state === 'pending') {
      const expiresAt = sent.expires_at || null
      if (sent.verification_code) onCode?.(sent.verification_code, expiresAt, requestId)
      onStatus?.('pending_approval', { requestId, expiresAt, phase: 'report_push' })
      const outcome = await waitForRemote(bridge, requestId, signal, timeoutMs)
      state = outcome?.state || outcome?.request?.state
    }
    if (state !== 'completed') {
      const code = state === 'denied' ? 'REMOTE_DENIED' : state === 'expired' ? 'REMOTE_EXPIRED' : 'REMOTE_FAILED'
      throw makeError(code, hostErrorEvent({ code }).error)
    }
    return { requestId, state, workspace: sent.workspace, remotePath: sent.remote_path, size: sent.size, sha256: sent.sha256 }
  }

  async function callIntranet({
    callerKey,
    cwd,
    prompt,
    approval = 'local',
    title,
    signal,
    timeoutMs = 600_000,
    onStatus, onEvent,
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

    // getRequest reads the local bridge cache. waitTerminal remains the only waiter.
    let pending = req.state === 'pending'
    let previous = ''
    const readProgress = () => {
      try {
        const current = bridge.getRequest(requestId)
        if (!current || signal?.aborted) return
        if (pending && ['approved', 'queued', 'running', 'uploading', 'downloading'].includes(current.state)) {
          pending = false
          onStatus?.('running', { requestId })
        }
        if (typeof current.progress === 'string' && current.progress !== previous) {
          previous = current.progress
          onEvent?.({ type: 'progress', text: previous })
        }
      } catch { /* Optional progress must not affect terminal delivery. */ }
    }
    let timer
    try {
      if (onEvent && typeof bridge.getRequest === 'function') {
        readProgress()
        timer = setInterval(readProgress, 1000)
        timer.unref?.()
      }
      const outcome = await waitForRemote(bridge, requestId, signal, timeoutMs)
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
    } finally {
      clearInterval(timer)
    }
  }

  return {
    isAvailable,
    callIntranet,
    pushIntranet,
    cancelIntranet,
  }
}

// Never forward raw exceptions from a relay or filesystem over the callback.
export function hostErrorEvent(err) {
  const code = typeof err?.code === 'string' && /^[A-Z0-9_]{2,48}$/.test(err.code) && !/\d{8}/.test(err.code) ? err.code : undefined
  const error = ({
    PUSH_UNSUPPORTED: '当前 dsh-relay-client 版本不支持自动推送交接报告。',
    REMOTE_DENIED: '内网已拒绝该请求。', REMOTE_EXPIRED: '内网请求已过期。',
    REMOTE_FAILED: '内网请求执行失败。', REMOTE_UNAVAILABLE: '内网中继不可用。',
    REMOTE_AUTH_FAILED: '内网中继认证失败。', REMOTE_UNCONFIGURED: '请先配置出差 DS 通道。',
    ABORTED: '已取消。', TIMEOUT: '等待内网请求超时。', PUSH_FAILED: '交接报告上传失败。',
    FILE_CHANGED: '交接报告发生变化，请重新发起交接。',
  })[code] || 'Host turn failed'
  return { type: 'done', error, code }
}
