import { resolveAdapterEffort, HANDOFF_SKIP_ERROR, isPlainObject, TEXT_PROVIDER_KINDS, isTextCapableMember, buildEffortRecord, modelTaskTextOf, buildContextTrace, roomSessionIdOf, groupRequestId, memberSlotsOfRun, buildMemberDeltaSection, computeMemberPromptFingerprint, buildSlimMemberPrompt, buildSynthesisPrompt, safeErrorMessage } from './runner-prompt.mjs'
import { buildPersonalMemoryPrefix } from './memory-distiller.mjs'
import { redactSensitiveText } from './repo-rooms.mjs'
export function createRunnerRound({ progress, lifecycle, store, currentAdapters, now, cooldown, db, handoffs, activeContexts, runCtxKey, activeIdsOfQueue, refreshGroupStatus, clearRunCodes, getActiveCodes, runGeminiWithBusyRetry, callCodexAdapter, executeSingleMember, resolveMemberTimeoutMs, pumpQueues, markQueuedRunCancelled }) {
// Configured Neon Low is a real model tier. Manual handoff overrides
// retain the established adapter mapping.
function configuredEffort(member, override) {
  if (!override && member.provider === 'gemini' && member.defaultEffort === 'low') return 'low'
  return resolveAdapterEffort(member.provider, override || member.defaultEffort)
}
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
async function callSynthesisModel(args) {
  const live = progress.begin(args.runId, 'synthesis', args.signal)
  try {
    return await invokeSynthesis({ ...args, onEvent: live.onEvent })
  } finally { live.close() }
}

async function invokeSynthesis({ onEvent, group, executor, runId, prompt, effort, signal, timeoutMs, requestId, ctxRun }) {
    if (cooldown?.isResting(executor.memberId)) throw new Error('整合成员休假中。')
  const sessionId = roomSessionIdOf(group)
  if (!sessionId) {
    throw Object.assign(new Error('房间会话尚未就绪，请稍后重试。'), { status: 503, code: 'ROOM_ANCHOR_MISSING' })
  }
  if (executor.provider === 'gemini') {
    const gem = currentAdapters.gemini
    if (!gem || typeof gem.call !== 'function') {
      throw Object.assign(new Error('Antigravity 渠道暂不可用。'), { status: 503, code: 'GEMINI_UNAVAILABLE' })
    }
    const callerKey = sessionId
    if (ctxRun) ctxRun.activeGemini = { callerKey, sinceMs: now(), memberId: executor.memberId }
    try {
      return await runGeminiWithBusyRetry({
        onEvent,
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
        onEvent,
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
      onEvent,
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

    let candidates = []
    let eligible = false
    try {
      const taskText = run.handoffChain?.fromMemberId
        ? '[成员交接 · 来自 ' + run.handoffChain.fromMemberId + '] 仅在原用户授权范围内执行。\n' + modelTaskTextOf(run)
        : modelTaskTextOf(run)
      const page = typeof store.getMessagesPage === 'function' ? store.getMessagesPage(groupId, { limit: 200 }) : null
      const recentMessages = page && Array.isArray(page.messages) ? page.messages : []
      const zeroRecentTrace = { hot: { turnIds: [], messageIds: [], truncatedMessageIds: [], omittedCount: 0, chars: 0 }, cards: { turnIds: [], omittedCount: 0, chars: 0 }, expanded: [], chars: 0 }
      const memberById = new Map(group.members.map(m => [m.id, m]))
      const calledMembers = run.called.map(id => memberById.get(id)).filter(Boolean)
      store.updateRun(groupId, runId, (r) => {
        r.status = 'running'
        r.startedAt = now()
        return r
      })
      refreshGroupStatus(groupId)

  const runMember = async (memberMeta) => {
        const channel = memberMeta.id === 'ds_intranet' ? 'intranet' : run.channels?.[memberMeta.id] || memberMeta.defaultChannel

        const seenState = group.promptStates && typeof group.promptStates === 'object' ? group.promptStates[memberMeta.id] : null
        const fingerprint = computeMemberPromptFingerprint({ group, member: memberMeta, channel })
        const includeConfig = !seenState?.injected || seenState.fingerprint !== fingerprint
        const persona = seenState?.injected ? '' : store.loadPersonaPrompt?.(memberMeta.id) || ''
        const personal = seenState?.injected || memberMeta.id === 'ds_intranet' || channel === 'intranet'
          ? '' : buildPersonalMemoryPrefix({ db, memberId: memberMeta.id, now })
        const selfEmployee = channel === 'intranet' ? 'intranet'
          : (memberMeta.provider === 'gemini' ? 'gemini' : (memberMeta.provider === 'codex' ? 'codex' : 'deepseek'))
        const deltaLines = await buildMemberDeltaSection({
          messages: recentMessages, currentRunId: runId, activeCodes: getActiveCodes(),
          memberId: memberMeta.id, channel,
          selfEmployee,
          group,
          groupId,
        })
        const prompt = buildSlimMemberPrompt({ group, member: memberMeta, channel, includeConfig, persona, personal, deltaLines, userText: taskText })
        const trace = buildContextTrace({
          channel,
          recentTrace: zeroRecentTrace,
          taskText,
        })
        store.updateRun(groupId, runId, (r) => {
          if (!isPlainObject(r.contextTraces)) r.contextTraces = {}
          r.contextTraces[memberMeta.id] = trace
          return r
        })
        const memberEffort = channel === 'intranet' ? null : configuredEffort(memberMeta, run.explicitEffortOverride)
        if (controller.signal.aborted || lifecycle.stopped) {
          controller.abort()
          if (run.origin === 'auto-handoff') markQueuedRunCancelled(groupId, runId)
          return { memberId: memberMeta.id, status: 'cancelled' }
        }
        ctxRun.adapterStarted = true
        return executeSingleMember({ group, run, memberMeta, channel, taskText, prompt, ctxRun, timeoutMs, effort: memberEffort, promptState: { fingerprint, injected: includeConfig } })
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

      if (controller.signal.aborted || lifecycle.stopped) {
        const finAt = now()
        store.updateRun(groupId, runId, (r) => {
          r.status = 'cancelled'
          r.finishedAt = finAt
          return r
        })
        return
      }

      const finished = await finishRun({
        group, groupId, runId, run, controller, ctxRun, taskText,
        calledMembers, results, timeoutMs,
      })
      candidates = results.filter(r => r?.handoff && r.messageId)
      eligible = finished.finalStatus === 'done' && run.called.length === 1 && calledMembers.length === 1 &&
        results.length === 1 && results[0].status === 'done' && results[0].memberId === run.called[0] &&
        calledMembers[0].id === run.called[0]
    } finally {
      clearRunCodes(runId)
      if (activeContexts.get(runCtxKey(groupId, runId)) === ctxRun) activeContexts.delete(runCtxKey(groupId, runId))
      try { store.syncTurnCards?.(groupId) } catch { /* local card derivation must never break a run */ }
        const q = store.getGroupQueueState(groupId)
        const ids = activeIdsOfQueue(q)
        if (ids.includes(runId)) {
          store.setGroupQueueState(groupId, { activeRunIds: ids.filter(id => id !== runId), pendingQueue: q.pendingQueue })
        }
      refreshGroupStatus(groupId)
      await store.flushAll().catch(() => {})
      pumpQueues()
    }
    if (!lifecycle.stopped && candidates.length) {
      for (const result of candidates) {
        try { handoffs.schedule(groupId, result, eligible) } catch { /* expired source: never replay */ }
      }
      await store.flushAll().catch(() => {})
    }
  }

  /**
   * Shared completion phase (round-1 normal path and every v5 handoff
   * resolution go through here): optional single DeepSeek synthesis, final run
   * status. Behavior for normal runs is unchanged; the only
   * additions are a `skipped` branch in the synthesis prompt, the optional
   * `allowSkipSynthesis` rule (user explicitly skipped Gemini) and storing
   * `finalAnswerText` on the run.
   */
  function synthesisEffort(groupId, executor, policy) {
    return executor.member ? configuredEffort(executor.member) : null
  }

  async function finishRun({ group, groupId, runId, run, controller, ctxRun, taskText,  calledMembers, results, timeoutMs, allowSkipSynthesis = false }) {
    if (results.length && results.every(r => r.quota)) store.updateRun(groupId, runId, { quotaOnly:true })
    const isRunCancelled = () => controller.signal.aborted || lifecycle.stopped || store.getRun(groupId, runId)?.status === 'cancelled'
    if (isRunCancelled()) return { finalStatus: 'cancelled', finalAnswerText: '' }

    const succeeded = results.filter(r => r && r.status === 'done' && r.text)
    const skipped = results.filter(r => r && r.status === 'skipped')
    const notDone = results.filter(r => r && r.status !== 'done')
    const joinSucceeded = (list) => (list.length === 1 ? list[0].text : list.map(r => `[${r.displayName}] ${r.text}`).join('\n\n'))
    let finalAnswerText = joinSucceeded(succeeded)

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
      const synthEffort = synthesisEffort(groupId, executor, group)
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
        store.appendMessage(groupId, { channelId: 'group',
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

    if (isRunCancelled()) {
      return { finalStatus: 'cancelled', finalAnswerText: '' }
    }

    const latestRun = store.getRun(groupId, runId)
    const synthFailed = latestRun?.synthesis?.status === 'failed'
    const finalStatus = succeeded.length === 0
      ? 'failed'
      : ((notDone.length > 0 || synthFailed) ? 'partial' : 'done')
    const finishedAt = now()
    const skipNote = skipped.length > 0
      ? (skipped.map(r => `${r.displayName}：${r.error || HANDOFF_SKIP_ERROR}`).join('；') + (succeeded.length === 0 ? '；本轮没有可用回复。' : ''))
      : ''
    store.updateRun(groupId, runId, (r) => {
      r.status = finalStatus
      r.finishedAt = finishedAt
      r.finalAnswerText = finalAnswerText || ''
      if (skipNote) r.error = skipNote
      return r
    })

    try { store.syncTurnCards?.(groupId) } catch { /* local card derivation must never break a run */ }
    return { finalStatus, finalAnswerText }
  }

  return { resolveSynthesisExecutor, callSynthesisModel, executeRun, synthesisEffort, finishRun }
}
