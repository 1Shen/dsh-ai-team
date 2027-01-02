import { memberCanonicalName } from './route-policy.mjs'
import { attachmentPrompt } from './attachments.mjs'
import { normalizeEffortOverride, sanitizeQuotedMessageIds, roomSessionIdOf, memberSlotsOfRun } from './runner-prompt.mjs'
import { MAX_USER_TEXT_CHARS, makeId, resolveRoute } from './repo-rooms.mjs'
import { cleanVoiceText } from './text-clean.mjs'
export function createRunnerQueue({ attachments, lifecycle, store, currentAdapters, now, maxGlobalConcurrent, pendingInputs, handoffs, activeContexts, enqueueChainByGroup, runCtxKey, synthCtxKey, activeIdsOfQueue, activeCtxsOfGroup, busySlotsOfGroup, refreshGroupStatus, clearRunCodes, ensureRoomAnchor, executeRun, handoffError }) {
  function pumpQueues() {
    if (lifecycle.stopped) return
    const summaries = store.listGroupSummaries()
    for (const g of summaries) {
      if (activeContexts.size >= maxGlobalConcurrent) break
      const q = store.getGroupQueueState(g.id)
      const activeIds = activeIdsOfQueue(q)
      const pending = Array.isArray(q.pendingQueue) ? q.pendingQueue.slice() : []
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
    let pendingKey = null
    if (!params.handoffJob) {
      const group = store.getGroupMeta(groupId)
      const id = typeof params.requestId === 'string' ? params.requestId.trim().slice(0, 120) : ''
      if (/^(auto|manual):/.test(id)) throw handoffError(400, 'INVALID_REQUEST_ID', '消息标识使用了保留前缀。')
      const key = id && JSON.stringify([groupId, id])
      if (group && typeof params.text === 'string' && (params.text.trim() || params.attachments?.length) && params.text.length <= MAX_USER_TEXT_CHARS &&
          (!id || (!pendingInputs.has(key) && !store.findRunByRequestId(groupId, id))) &&
          !resolveRoute(group, params.text, params.override).error) {
        if (key) { pendingInputs.add(key); pendingKey = key }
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

  async function enqueueMessageSerialized({ groupId, text = '', attachments: rawList, handoffJob: job, originEpoch, requestId = null, override = null, quotedMessageIds = [], useRawText = false }) {
    const group = store.getGroupMeta(groupId)
    if (!group) throw Object.assign(new Error('找不到该群聊。'), { status: 404, code: 'GROUP_NOT_FOUND' })
    const publicList = rawList === undefined ? [] : attachments.resolveAttachments(rawList).publicList
    const media = publicList.length ? { attachments: publicList } : {}
    if (typeof text !== 'string' || (!text.trim() && !publicList.length)) {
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

    const cleanQuotedIds = sanitizeQuotedMessageIds(quotedMessageIds)
    // v17 Phase A：只在发给模型前保守清理；聊天记录 `text` 始终保留原文。
    const cleanupEnabled = group.voiceCleanup !== false && useRawText !== true
    const cleanupResult = cleanVoiceText(text, { enabled: cleanupEnabled })
    const modelText = text.trim() ? cleanupResult.modelText : attachmentPrompt(publicList)
    const cleanupMeta = {
      enabled: cleanupEnabled,
      changed: cleanupResult.changed === true,
      removedChars: cleanupResult.removedChars,
      originalChars: cleanupResult.originalChars,
      cleanedChars: cleanupResult.cleanedChars,
      version: cleanupResult.version,
    }

    const route = resolveRoute(group, text, override)
    if (route.error) {
      const msg = route.error === 'INVALID_OVERRIDE'
        ? '手动指定的成员或通道不合法。'
        : (route.error === 'NO_DEFAULT_MEMBER' ? '已关闭自动呼叫且未配置默认成员，请使用 @ 指定模型。' : '当前群没有可用的启用成员。')
      throw Object.assign(new Error(msg), { status: 400, code: route.error })
    }

    if (publicList.length && !text.trim()) {
      route.called = route.called.filter(id => id !== 'ds_intranet' && route.channels[id] !== 'intranet')
      if (!route.called.length) throw handoffError(400, 'TEXT_ONLY', '出差 DS 仅支持文字，暂不支持附件。')
    }
    if (!roomSessionIdOf(group)) await ensureRoomAnchor(groupId)

    if (cleanReqId) {
      const existingAfter = store.findRunByRequestId(groupId, cleanReqId)
      if (existingAfter) return { group_id: groupId, run: existingAfter, deduplicated: true }
    }

    if (job) handoffs.validate(job, route)
    const current = store.getGroupMeta(groupId)
    if (!current || route.called.some(id => !current.members.some(m => m.id === id))) {
      throw Object.assign(new Error('房间成员已变更，请刷新后重试。'), { status: 409, code: 'MEMBERS_CHANGED' })
    }
    const explicitEffortOverride = normalizeEffortOverride(override?.effort ?? override?.effortOverride)
    const nowTs = now()
    const runId = makeId('r')
    const inputMsg = store.appendMessage(groupId, { channelId: 'group',
      ...media,
      runId,
      role: job ? 'system' : 'user',
      ...(job ? { handoffRecord: {
        from: memberCanonicalName(job.msg), to: memberCanonicalName(job.target),
        hop: job.next.hop, maxHops: job.next.maxHops, auto: job.auto,
      } } : {}),
      text,
      modelText,
      cleanup: cleanupMeta,
      mentions: route.called,
      createdAt: nowTs,
    })

    if (Array.isArray(route.ignoredMentions) && route.ignoredMentions.length > 0) {
      store.appendMessage(groupId, { channelId: 'group',
        role: 'system',
        text: `已忽略未启用的成员：${route.ignoredMentions.join('、')}`,
        createdAt: nowTs,
      })
    }

    const run = {
      ...media,
      id: runId,
      origin: job ? (job.auto ? 'auto-handoff' : 'manual-handoff') : 'user',
      handoffChain: job?.next || {
        chainId: runId, hop: 0, maxHops: group.autoHandoffMaxHops, visited: route.called.slice(),
      },
      ...(job ? { handoffMessageId: inputMsg.id } : { userMessageId: inputMsg.id }),
      text,
      modelText,
      cleanup: cleanupMeta,
      ...(cleanQuotedIds.length ? { quotedMessageIds: cleanQuotedIds } : {}),
      explicitEffortOverride,
      createdAt: nowTs,
      status: 'queued',
      callMode: route.callMode,
      called: route.called,
      channels: route.channels,
      intranetNeeded: route.intranetNeeded,
      routeReason: route.routeReason,
      members: route.called.map(memberId => ({
        memberId,
        channel: route.channels[memberId] || 'local',
        status: 'queued',
        attempts: 0,
      })),
      synthesis: { status: 'none' },
    }
    store.addRun(groupId, run, cleanReqId)
    if (job) handoffs.settle(job, { state: 'dispatched', childRunId: runId, auto: job.auto })

    const q = store.getGroupQueueState(groupId)
    const activeIds = activeIdsOfQueue(q)
    const newSlots = memberSlotsOfRun(run)
    const busy = busySlotsOfGroup(groupId)
    let slotConflict = false
    for (const slot of newSlots) {
      if (busy.has(slot)) { slotConflict = true; break }
    }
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

  function cancelRunMembers(run, at, cancelNotice = null) {
    run.status = 'cancelled'
    run.finishedAt = at
    for (const m of Array.isArray(run.members) ? run.members : []) {
      if (!m || typeof m !== 'object') continue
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
    if (ctx.manualSynthesis === true) {
      try { ctx.controller.abort() } catch { /* ignore */ }
      if (ctx.activeDeepseek) {
        try { await currentAdapters.deepseek?.cancelLocal?.(ctx.activeDeepseek.sessionId, { requestId: ctx.activeDeepseek.requestId, stillActive: () => activeContexts.get(runCtxKey(groupId, ctx.runId)) === ctx }) } catch { /* ignore */ }
      }
      if (ctx.activeGemini) {
        try { await currentAdapters.gemini?.cancel?.(ctx.activeGemini.callerKey, { groupId, sinceMs: ctx.activeGemini.sinceMs }) } catch { /* ignore */ }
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
    let cancelNotice = null
    if (ctx.activeDeepseek) {
      try {
        const r = await currentAdapters.deepseek?.cancelLocal?.(ctx.activeDeepseek.sessionId, { requestId: ctx.activeDeepseek.requestId, stillActive: () => activeContexts.get(runCtxKey(groupId, ctx.runId)) === ctx })
        if (r && r.foreign && r.message) cancelNotice = { memberId: ctx.activeDeepseek.memberId, message: r.message }
      } catch { /* ignore */ }
    }
    if (ctx.activeGemini) {
      try {
        const r = await currentAdapters.gemini?.cancel?.(ctx.activeGemini.callerKey, { groupId, sinceMs: ctx.activeGemini.sinceMs })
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
      handoffs.invalidate(groupId)
    } else {
      const target = store.getRun(groupId, targetRunId)
      if (target?.handoffChain) {
        store.updateRun(groupId, targetRunId, { autoRevoked: true })
        handoffs.invalidate(groupId, target.handoffChain.chainId)
      }
    }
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
      return { run: target }
    }

    const ctxs = activeCtxsOfGroup(groupId)
    const runCtxs = ctxs.filter(c => c.manualSynthesis !== true)
    const synthCtxs = ctxs.filter(c => c.manualSynthesis === true)
    const qPre = store.getGroupQueueState(groupId)
    const hasStoredActiveRun = activeIdsOfQueue(qPre).some((id) => {
      const r = store.getRun(groupId, id)
      return !!(r && (r.status === 'running'))
    })
    if (runCtxs.length === 0 && !hasStoredActiveRun && synthCtxs.length > 0) {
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
      if (run && run.status === 'queued') {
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

  return { pumpQueues, enqueueMessage, enqueueMessageSerialized, cancelRunMembers, cancelActiveContext, markQueuedRunCancelled, cancelGroupRun }
}
