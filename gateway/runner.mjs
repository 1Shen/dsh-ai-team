import { createLiveProgress } from './live-progress.mjs'
export * from './runner-prompt.mjs'
import { normalizeGroupHandoffInput, resolveHandoffMemberId, MAX_GLOBAL_CONCURRENT_RUNS, DEFAULT_GEMINI_BUSY_WAIT_MS, DEFAULT_GEMINI_BUSY_RETRY_MS, memberSlotsOfRun } from './runner-prompt.mjs'
import { createAutoHandoff } from './handoff.mjs'
import { createRunnerSynthesis } from './runner-synthesis.mjs'
import { createRunnerQueue } from './runner-queue.mjs'
import { createRunnerRound } from './runner-round.mjs'
import { createRunnerMember } from './runner-member.mjs'
export function createGroupRunner({ attachments,
  distiller = null, db = null,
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
  cooldown = null,
  handoffClock = globalThis,
  autoHandoffQuotaCheck = null,
  autoHandoffDelayMs = undefined,
}) {
  const currentAdapters = {
    deepseek: adapters.deepseek || null,
    relay: adapters.relay || null,
    gemini: adapters.gemini || null,
    codex: adapters.codex || null,
  }

  store.recoverInterruptedRuns()

  const lifecycle = { stopped: false }
  const pendingInputs = new Set()
  const activeMemberTurns = new Map()

  function stageHandoff(args = {}) {
    const selector = (key, alias) => {
      const values = [args?.[key], args?.[alias]].filter(v => v !== undefined)
      if (values.some(v => typeof v !== 'string' || !v.trim()) ||
          (values.length === 2 && values[0].trim() !== values[1].trim())) {
        throw handoffError(400, 'INVALID_HANDOFF_SELECTOR', '房间或发起成员标识为空、格式错误或互相冲突。')
      }
      return values[0]?.trim()
    }
    const roomId = selector('room_id', 'roomId')
    const from = selector('from', 'from_member_id')
    const matches = [...activeMemberTurns.values()].filter(slot => {
      if (slot.signal.aborted || (roomId && roomId !== slot.groupId)) return false
      return !from || resolveHandoffMemberId(from, store.getGroupMeta(slot.groupId)) === slot.memberId
    })
    if (!matches.length) throw handoffError(400, 'NO_ACTIVE_TURN', '当前没有进行中的群聊成员轮次，无法创建交接卡。')
    if (matches.length > 1) throw handoffError(400, 'AMBIGUOUS_TURN', '当前有多个成员并行执行，请传入 from 和 room_id。')
    const [slot] = matches
    const group = store.getGroupMeta(slot.groupId)
    const result = normalizeGroupHandoffInput(args, { group, memberId: slot.memberId, activeCodes: getActiveCodes(), strictReport: true })
    if (!result.ok) throw handoffError(400, result.code, result.message)
    const replaced = !!slot.stagedHandoff
    slot.stagedHandoff = result.handoff
    return { ok: true, room_id: slot.groupId, run_id: slot.runId, from: slot.memberId, handoff: { ...result.handoff }, replaced }
  }

  let cancelQueuedForHandoff = () => {}
  const handoffs = createAutoHandoff({
    store,
    enqueue: (...args) => enqueueMessage(...args), error: handoffError,
    now, clock: handoffClock, cooldown, quotaCheck: autoHandoffQuotaCheck,
    cancelQueued: (...args) => cancelQueuedForHandoff(...args),
    ...(autoHandoffDelayMs ? { delayMs: autoHandoffDelayMs } : {}),
  })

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
      if (run.status !== 'running') continue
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

  const enqueueChainByGroup = new Map()
  const anchorCreatingByRoom = new Map()

  /** @type {Map<string, { runId: string, memberId: string, controller: AbortController }>} */
  const retryingByGroup = new Map()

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

  const progress = createLiveProgress(now, getActiveCodes)
  const { runGeminiWithBusyRetry, callCodexAdapter, executeSingleMember, resolveMemberTimeoutMs } = createRunnerMember({ progress, activeMemberTurns, attachments, lifecycle,
    store, adapters, currentAdapters, now, geminiBusyWaitMs, geminiBusyRetryMs, memberTimeoutMsOverride, cooldown, distiller, codexPanel, storeCode: (...args) => storeCode(...args), clearCode: (...args) => clearCode(...args), getActiveCodes: (...args) => getActiveCodes(...args)
  })

/**
* Which member performs synthesis (both automatic and on-demand)?
 * `synthesisExecutor` is a room member/employee id (any enabled text-capable
 * member: deepseek, gemini or codex). Old value semantics (`deepseek`/`gemini`)
 * keep working; an unavailable selection falls back to Gemini (v21 default) or
 * the first enabled text member.
*/
  const { resolveSynthesisExecutor, callSynthesisModel, executeRun, synthesisEffort } = createRunnerRound({ progress, lifecycle,
    store, currentAdapters, now, cooldown, db, handoffs, activeContexts, runCtxKey: (...args) => runCtxKey(...args), activeIdsOfQueue: (...args) => activeIdsOfQueue(...args), refreshGroupStatus: (...args) => refreshGroupStatus(...args), clearRunCodes: (...args) => clearRunCodes(...args), getActiveCodes: (...args) => getActiveCodes(...args), runGeminiWithBusyRetry: (...args) => runGeminiWithBusyRetry(...args), callCodexAdapter: (...args) => callCodexAdapter(...args), executeSingleMember: (...args) => executeSingleMember(...args), resolveMemberTimeoutMs: (...args) => resolveMemberTimeoutMs(...args), pumpQueues: (...args) => pumpQueues(...args), markQueuedRunCancelled: (...args) => markQueuedRunCancelled(...args)
  })
  const { pumpQueues, enqueueMessage, markQueuedRunCancelled, cancelGroupRun } = createRunnerQueue({ attachments, lifecycle,
    store, currentAdapters, now, maxGlobalConcurrent, pendingInputs, handoffs, activeContexts, enqueueChainByGroup, runCtxKey: (...args) => runCtxKey(...args), synthCtxKey: (...args) => synthCtxKey(...args), activeIdsOfQueue: (...args) => activeIdsOfQueue(...args), activeCtxsOfGroup: (...args) => activeCtxsOfGroup(...args), busySlotsOfGroup: (...args) => busySlotsOfGroup(...args), refreshGroupStatus: (...args) => refreshGroupStatus(...args), clearRunCodes: (...args) => clearRunCodes(...args), ensureRoomAnchor: (...args) => ensureRoomAnchor(...args), executeRun: (...args) => executeRun(...args), handoffError: (...args) => handoffError(...args)
  })
  function handoffError(status, code, message) {
    return Object.assign(new Error(message), { status, code })
  }
  cancelQueuedForHandoff = (groupId, chainId) => {
    try {
      const q = store.getGroupQueueState(groupId)
      for (const id of [...(q.pendingQueue || []), ...activeIdsOfQueue(q)]) {
        const run = store.getRun(groupId, id)
        if (run && run.origin === 'auto-handoff' && run.status === 'queued' &&
          run.handoffChain?.chainId === chainId) {
          void cancelGroupRun(groupId, id).catch(() => {})
        }
      }
    } catch { /* cancellation is best-effort */ }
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
  const { synthesizeRun } = createRunnerSynthesis({ lifecycle,
    store, currentAdapters, now, cooldown, activeContexts, synthCtxKey: (...args) => synthCtxKey(...args), activeCtxsOfGroup: (...args) => activeCtxsOfGroup(...args), busySlotsOfGroup: (...args) => busySlotsOfGroup(...args), getActiveCodes: (...args) => getActiveCodes(...args), ensureRoomAnchor: (...args) => ensureRoomAnchor(...args), runGeminiWithBusyRetry: (...args) => runGeminiWithBusyRetry(...args), callCodexAdapter: (...args) => callCodexAdapter(...args), resolveMemberTimeoutMs: (...args) => resolveMemberTimeoutMs(...args), resolveSynthesisExecutor: (...args) => resolveSynthesisExecutor(...args), callSynthesisModel: (...args) => callSynthesisModel(...args), synthesisEffort: (...args) => synthesisEffort(...args), pumpQueues: (...args) => pumpQueues(...args)
  })

  function stop() {
    lifecycle.stopped = true
    progress.clear()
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
    attachLiveProgress: progress.attachLiveProgress,
    capabilities,
    setAdapter,
    ensureDefaultGroup,
    createGroupWithAnchor,
    ensureRoomAnchor,
    createRoomSession,
    enqueueMessage,
    stageHandoff,
    triggerHandoff: handoffs.trigger,
    cancelAutoHandoff: handoffs.cancel,
    synthesizeRun,
    cancelGroupRun,
    claimCode,
    getActiveCodes,
    hasCode,
    waitIdle,
    stop,
    activeGroupCount: () => activeContexts.size,
  }
}
