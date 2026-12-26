import { resolveAdapterEffort, isTextCapableMember, buildEffortRecord, roomSessionIdOf, groupRequestId, buildSynthesisPrompt, ASSIGNMENT_PROMPT_MAX_CHARS, buildAssignmentGenerationPrompt, parseAssignmentDraft, safeErrorMessage } from './runner-prompt.mjs'
import {
  MAX_USER_TEXT_CHARS,
  DEFAULT_MEMBER_TIMEOUT_SEC,
  makeId,
  resolveRoute,
  detectSensitiveContent,
  redactSensitiveText,
  DEFAULT_INTRANET_KEYWORDS,
} from './repo-rooms.mjs'
export function createRunnerSynthesis({ lifecycle, store, currentAdapters, now, cooldown, activeContexts, synthCtxKey, activeCtxsOfGroup, busySlotsOfGroup, getActiveCodes, ensureRoomAnchor, runGeminiWithBusyRetry, callCodexAdapter, resolveMemberTimeoutMs, resolveSynthesisExecutor, callSynthesisModel, synthesisEffort, pumpQueues }) {
  async function synthesizeRun({ groupId, runId } = {}) {
    const gid = typeof groupId === 'string' ? groupId.trim() : ''
    const rid = typeof runId === 'string' ? runId.trim() : ''
    if (!gid || !rid) {
      throw Object.assign(new Error('缺少整合所需参数。'), { status: 400, code: 'INVALID_SYNTHESIS_REQUEST' })
    }
    let group = store.getGroupMeta(gid)
    if (!group) throw Object.assign(new Error('找不到该群聊。'), { status: 404, code: 'GROUP_NOT_FOUND' })
    const executor = resolveSynthesisExecutor(group)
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
      if (synthController.signal.aborted || lifecycle.stopped) {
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
      store.appendMessage(gid, { channelId: 'group',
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
      if (synthController.signal.aborted || lifecycle.stopped || err?.name === 'AbortError') {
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
    if (cooldown?.isResting(defaultMember.id)) throw Object.assign(new Error('成员休假中。'), {status:503})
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
        const anchor = roomSessionIdOf(group) || await ensureRoomAnchor(groupId)
        res = await ds.callLocal({
          sessionId: anchor,
          prompt: promptText,
          signal: controller.signal,
          timeoutMs,
          requestId: makeId('assign'),
          effort: resolveAdapterEffort(provider, employee.defaultEffort),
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
          effort: resolveAdapterEffort(provider, employee.defaultEffort),
          signal: controller.signal,
          timeoutMs,
          groupId,
          runId: 'assignment-generate',
          memberId: defaultMember.id,
          updateState: false,
        })
      } else if (provider === 'codex') {
        res = await callCodexAdapter({
          group,
          prompt: promptText,
          model: employee.modelId || defaultMember.modelId || null,
          effort: resolveAdapterEffort(provider, employee.defaultEffort),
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

  return { synthesizeRun, generateAssignmentDraft }
}
