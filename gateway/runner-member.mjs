import { resolveHandoffReportFile, formatIntranetReportNotice } from './intranet-report.mjs'
import { normalize } from './normalize.mjs'
import { withFiles } from './attachments.mjs'
import { buildEffortRecord, sleepAbortable, roomSessionIdOf, groupRequestId, safeErrorMessage, parseGroupHandoffTail } from './runner-prompt.mjs'
import { DEFAULT_MEMBER_TIMEOUT_SEC, redactSensitiveText } from './repo-rooms.mjs'
import { isQuotaExhaustedError } from './cooldown.mjs'
export function createRunnerMember({ progress, activeMemberTurns, attachments, lifecycle, store, adapters, currentAdapters, now, geminiBusyWaitMs, geminiBusyRetryMs, memberTimeoutMsOverride, cooldown, distiller, codexPanel, storeCode, clearCode, getActiveCodes }) {
  function updateMemberState(groupId, runId, memberId, patch) {
    store.updateRun(groupId, runId, (r) => {
      const item = r.members.find(m => m.memberId === memberId)
      if (item) Object.assign(item, patch)
      return r
    })
  }

  async function runGeminiWithBusyRetry({ onEvent, images, media, displayPrompt, callerKey, cwd, prompt, model, effort, signal, timeoutMs, groupId, runId, memberId, updateState = true }) {
    const adapter = currentAdapters.gemini
    if (!adapter || typeof adapter.call !== 'function') {
      throw Object.assign(new Error('Antigravity 渠道暂不可用。'), { code: 'GEMINI_UNAVAILABLE' })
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
        return await adapter.call({ onEvent, images, attachments: media, displayPrompt, callerKey, cwd, prompt, model, effort, signal, timeoutMs, roomId:groupId, runId })
      } catch (err) {
        if (signal.aborted || err?.name === 'AbortError') throw err
        if (isQuotaExhaustedError(err)) throw err
        if (err?.code === 'RELAY_BUSY' || err?.retryable === true) {
          if (store.getRun(groupId, runId)?.origin === 'auto-handoff') throw err
          const left = busyDeadline - now()
          if (left <= 0) {
            const te = new Error('Antigravity 渠道持续被占用，排队超时。')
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

  async function callCodexAdapter({ onEvent, images, media, displayPrompt, group, runId, prompt, model = null, effort = null, signal, timeoutMs, callerKey = '', sessionId = undefined, persistSession = true }) {
    const codex = currentAdapters.codex
    if (!codex || typeof codex.call !== 'function') {
      throw Object.assign(new Error('Codex 渠道暂不可用，请稍后在面板检查登录状态。'), { code: 'CODEX_UNAVAILABLE' })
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
    const anchor = persistSession && codexPanel && (fresh.anchorSessionId || group.anchorSessionId)
    const panelPrefs = anchor && typeof codexPanel.getPrefs === 'function' ? codexPanel.getPrefs(anchor) : null
    const panelSandbox = panelPrefs && typeof panelPrefs.sandbox === 'string' && panelPrefs.sandbox ? panelPrefs.sandbox : null
    const groupSandbox = (fresh && typeof fresh.codexSandbox === 'string' && fresh.codexSandbox)
      || (group && typeof group.codexSandbox === 'string' && group.codexSandbox)
      || null
    const sandbox = (groupSandbox && groupSandbox !== 'danger-full-access' ? groupSandbox : null)
      || (panelSandbox && panelSandbox !== 'danger-full-access' && !groupSandbox ? panelSandbox : null)
      || groupSandbox
      || panelSandbox
      || 'danger-full-access'
    if (anchor) {
      const bindingInfo = typeof codexPanel.getBindingInfo === 'function' ? codexPanel.getBindingInfo(anchor) : null
      const boundId = bindingInfo ? bindingInfo.codex_session_id : codexPanel.getBinding(anchor)
      const boundSandbox = bindingInfo?.sandbox || null
      threadId = (!boundSandbox || boundSandbox === sandbox) ? (boundId || threadId) : null
    }
    const turnId = anchor && codexPanel.beginGroupTurn(anchor, {
      attachments: media, group_id: group.id, run_id: runId, user_text: displayPrompt ?? prompt, model, effort, sandbox,
    })
    let out
    try {
      const res = await codex.call({
        callerKey: callerKey || `group:${group.id}:codex`,
        cwd: fresh.cwd || group.cwd, images, prompt, model, effort, sandbox,
        sessionId: threadId, signal, timeoutMs,
        ...(turnId ? {
          onJobId: id => codexPanel.updateGroupJob(anchor, turnId, id),
        } : {}),
        onEvent(evt) {
          if (turnId) codexPanel.pushGroupEvent?.(anchor, turnId, evt)
          try {
            for (const event of normalize(evt, 'codex')) onEvent?.(event)
          } catch { /* Unsupported progress must not interrupt a reply. */ }
        },
      })
      out = { ...res, ...(turnId ? { turnId } : {}) }
      if (turnId) codexPanel.finishGroupTurn(anchor, turnId, { ...out, sandbox, status: signal?.aborted ? 'cancelled' : 'completed' })
    } catch (err) {
      const cancelled = signal?.aborted || err.name === 'AbortError' || err.code === 'CANCELLED'
      if (turnId) codexPanel.finishGroupTurn(anchor, turnId, { status: cancelled ? 'cancelled' : 'failed' })
      throw err
    }
    if (!signal?.aborted && persistSession && typeof out.sessionId === 'string' && out.sessionId && typeof store.setCodexSessionId === 'function') {
      try { store.setCodexSessionId(group.id, anchor ? null : out.sessionId) } catch { /* persistence must never break a reply */ }
    }
    return out
  }

  async function executeSingleMember({ group, run, memberMeta, channel, taskText, prompt, ctxRun, timeoutMs, effort = null, promptState = null }) {
    const memberId = memberMeta.id
    const signal = ctxRun.controller.signal
    const startedAt = now()
    const unavailable = state => {
      const error = '休假中，预计 ' + new Date(state.resetAt).toLocaleString('zh-CN') + ' 恢复。'
      updateMemberState(group.id, run.id, memberId, { status:'failed', error, finishedAt:now() })
      return { memberId, displayName:memberMeta.displayName, channel, status:'failed', error, quota:true }
    }
    if (cooldown?.isResting(memberId)) return unavailable(cooldown.getState(memberId))
    const initialEffort = channel === 'intranet'
      ? { effort: 'uncontrolled', effortRequested: null, effortApplied: null }
      : {
          effort: typeof effort === 'string' && effort ? effort : null,
          effortRequested: typeof effort === 'string' && effort ? effort : null,
          effortApplied: null,
    }
    let finalEffortRecord = initialEffort
    updateMemberState(group.id, run.id, memberId, { status: 'running', startedAt, attempts: 1, ...initialEffort })
    const sessionId = roomSessionIdOf(group)
    const callerKey = sessionId
    let memberTurnId = ''
    let memberRequestId = ''
    let memberJobId = ''
    let memberUsage = null, thinkingText='', toolEvents=[]
    const turnKey = run.id + ':' + memberId
    const slot = { groupId: group.id, runId: run.id, memberId, startedAt, signal, stagedHandoff: null }
    activeMemberTurns.set(turnKey, slot)
    const live = progress.begin(run.id, memberId, signal)

    try {
      if (!sessionId && memberMeta.provider !== 'codex') throw Object.assign(new Error('房间会话尚未就绪，请稍后重试。'), { code: 'ROOM_ANCHOR_MISSING' })
      const media = run.attachments
      const resolved = media?.length && memberMeta.id !== 'ds_intranet' && channel !== 'intranet'
        ? attachments.resolveAttachments(media) : undefined
      const images = resolved?.imagePaths
      const displayPrompt = prompt
      prompt = withFiles(prompt, resolved?.filePaths)
      let text = ''
      if (memberMeta.id === 'ds_intranet' || channel === 'intranet') {
        const relay = currentAdapters.relay
        if (!relay || typeof relay.callIntranet !== 'function') {
          throw Object.assign(new Error('出差 DS 通道未就绪，请检查 dsh-relay-client 插件。'), { code: 'BRIDGE_UNAVAILABLE' })
        }
        const remoteOptions = {
          roomId: group.id, cwd: group.cwd, approval: group.approval || 'local', signal, timeoutMs,
          onCode: (code, expiresAt, requestId) => {
            if (requestId) ctxRun.activeRemoteIds.add(requestId)
            storeCode(group.id, run.id, memberId, code, expiresAt)
          },
          onStatus: (status, info) => {
            if (info?.requestId) ctxRun.activeRemoteIds.add(info.requestId)
            if (status === 'pending_approval') {
              updateMemberState(group.id, run.id, memberId, {
                status: 'pending_approval',
                waitReason: info?.phase === 'report_push' ? '等待内网 /relay 验证码批准同步交接报告' : '等待内网 /relay 验证码批准',
                remoteRequestId: info?.requestId || undefined,
                expiresAt: info?.expiresAt || undefined,
              })
            } else if (status === 'running') {
              clearCode(run.id, memberId)
              updateMemberState(group.id, run.id, memberId, {
                status: 'running',
                waitReason: undefined, expiresAt: undefined,
                remoteRequestId: info?.requestId || undefined,
              })
            }
          },
        }
        const report = typeof run.handoffChain?.report === 'string' ? run.handoffChain.report.trim() : ''
        if (memberId === 'ds_intranet' && report) {
          const file = resolveHandoffReportFile({ cwd: group.cwd, report, activeCodes: getActiveCodes() })
          if (!file.ok) throw Object.assign(Error('交接报告无法推送到内网：' + file.message), { code: file.code })
          const { localPath, remotePath, size, sha256 } = file
          let pushed = false
          if (typeof relay.pushIntranet === 'function') {
            live.onEvent({ type: 'progress', text: '正在同步交接报告到内网：' + remotePath })
            try {
              const result = await relay.pushIntranet({ ...remoteOptions, localPath, remotePath, sha256 })
              if (result?.state !== 'completed' || result.remotePath !== remotePath || result.size !== size ||
                  (result.sha256 && result.sha256 !== sha256)) throw Error('交接报告推送结果校验失败。')
              pushed = true
              live.onEvent({ type: 'progress', text: '交接报告已同步到内网：' + remotePath })
            } catch (err) {
              if (err?.code !== 'PUSH_UNSUPPORTED') throw err
            } finally {
              clearCode(run.id, memberId)
            }
            signal.throwIfAborted()
            remoteOptions.onStatus('running')
          }
          prompt += '\n' + formatIntranetReportNotice({ status: pushed ? 'pushed' : 'unsupported', remotePath, size, report: remotePath })
        }
        const res = await relay.callIntranet({
          ...remoteOptions, onEvent: live.onEvent, callerKey, prompt, title: '群聊·' + group.name,
        })
        clearCode(run.id, memberId)
        text = res.text
        thinkingText=res.thinkingText || ''
        toolEvents=res.toolEvents || []
        memberUsage=res.usage || null
        finalEffortRecord = { effort: 'uncontrolled', effortRequested: null, effortApplied: null }
      } else if (memberMeta.provider === 'deepseek') {
        const ds = currentAdapters.deepseek
        if (!ds || typeof ds.callLocal !== 'function') {
          throw Object.assign(new Error('本机 DeepSeek 会话服务暂不可用。'), { code: 'DEEPSEEK_UNAVAILABLE' })
        }
        const reqId = groupRequestId(run.id, memberId)
        ctxRun.activeDeepseek = { sessionId, requestId: reqId, memberId }
        const res = await ds.callLocal({ onEvent: live.onEvent, images,
          sessionId, roomId:group.id, cwd:group.cwd,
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
        thinkingText=res.thinkingText || ''
        toolEvents=res.toolEvents || []
        memberUsage=res.usage || null
        memberRequestId = typeof res?.requestId === 'string' && res.requestId ? res.requestId : reqId
        finalEffortRecord = buildEffortRecord({ requested: effort, resEffort: res?.effort, provider: 'deepseek' })
    } else if (memberMeta.provider === 'gemini') {
        const geminiSinceMs = now()
        ctxRun.activeGemini = { callerKey, sinceMs: geminiSinceMs, memberId }
        const res = await runGeminiWithBusyRetry({ onEvent: live.onEvent, images, media, displayPrompt,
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
        thinkingText=res.thinkingText || ''
        toolEvents=res.toolEvents || []
        memberUsage=res.usage || null
      memberTurnId = typeof res?.turnId === 'string' ? res.turnId : ''
      finalEffortRecord = buildEffortRecord({ requested: effort, resEffort: res?.effort, provider: 'gemini' })
    } else if (memberMeta.provider === 'codex') {
        ctxRun.activeCodex = { callerKey: `group:${group.id}:codex`, memberId }
        const res = await callCodexAdapter({ onEvent: live.onEvent, images, media, displayPrompt,
          group, runId: run.id,
          prompt,
          model: memberMeta.modelId || null,
          effort: effort || null,
          signal,
          timeoutMs,
        })
        text = res.text
        thinkingText=res.thinkingText || ''
        toolEvents=res.toolEvents || []
        memberUsage=res.usage || null
        memberUsage = res.usage && typeof res.usage === 'object' ? res.usage : null
        memberJobId = typeof res.jobId === 'string' ? res.jobId : ''
        memberTurnId = res.turnId || ''
        finalEffortRecord = buildEffortRecord({ requested: effort, resEffort: res?.effort, provider: 'codex' })
    } else {
        throw Object.assign(new Error(`未知模型提供方：${memberMeta.provider}`), { code: 'UNKNOWN_PROVIDER' })
      }

      if (signal.aborted || lifecycle.stopped || store.getRun(group.id, run.id)?.status === 'cancelled') {
        clearCode(run.id, memberId)
        return { memberId, displayName: memberMeta.displayName, channel, status: 'cancelled', error: channel === 'intranet' ? '已停止等待，远端可能仍在执行。' : '已取消。' }
      }

      const activeCodes = getActiveCodes()
      const rawText = typeof text === 'string' ? text : ''
      const parsedHandoff = parseGroupHandoffTail(rawText, { group, memberId: memberMeta.id, activeCodes })
      const cleanText = redactSensitiveText(parsedHandoff.text, activeCodes)
      const handoff = slot.stagedHandoff || parsedHandoff.handoff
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
      if (promptState && promptState.fingerprint && typeof store.setMemberPromptState === 'function') {
        try {
          store.setMemberPromptState(group.id, memberId, {
            fingerprint: promptState.fingerprint,
            injected: true, injectedAt: finishedAt,
          })
        } catch { /* prompt-state persistence must never break a member reply */ }
      }
      const savedReply = store.appendMessage(group.id, { channelId: 'group', thinkingText, toolEvents,
        role: 'member',
        memberId: memberMeta.id,
        displayName: memberMeta.displayName,
        roleName: memberMeta.roleName,
        channel,
        text: cleanText,
        ...(handoff ? { handoff } : {}),
        ...(slot.stagedHandoff?.report ? { handoffSource: 'mcp' } : {}),
        runId: run.id,
        status: 'done',
      })
      if (distiller && memberId !== 'ds_intranet' && channel !== 'intranet' && savedReply?.id &&
          savedReply.meta?.kind !== 'quota_notice' && cleanText.trim()) {
        void Promise.resolve().then(() => distiller.recordTurn({ memberId, channel,
          sourceKey: 'group:' + group.id + ':' + memberId, turnId: savedReply.id,
          userText: taskText, assistantText: cleanText, timestampMs: now() })).catch(() => {})
      }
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
      if (!isCancelled && cooldown && isQuotaExhaustedError(err)) {
        return unavailable(await cooldown.reportQuotaError({memberId, provider:memberMeta.provider, err, groupId:group.id}))
      }
      const isTimeout = !isCancelled && err?.name === 'TimeoutError'
      const status = isCancelled ? 'cancelled' : (isTimeout ? 'timeout' : 'failed')
      const preferred = typeof err?.userMessage === 'string' && err.userMessage.trim() ? err.userMessage.trim() : ''
      const errMsg = isCancelled
        ? (channel === 'intranet' ? '已停止等待，远端可能仍在执行。' : '已取消。')
        : (isTimeout
          ? (channel === 'intranet' ? '等待内网任务超时，远端可能仍在执行。' : safeErrorMessage(err, '执行超时。', getActiveCodes()))
          : safeErrorMessage(preferred ? { message: preferred } : err, '模型调用失败，请稍后重试。', getActiveCodes()))
      updateMemberState(group.id, run.id, memberId, {
        status,
        error: errMsg,
        waitReason: undefined,
        finishedAt,
      })
      return { memberId, displayName: memberMeta.displayName, channel, status, error: errMsg }
    } finally {
      live.close()
      activeMemberTurns.delete(turnKey)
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

  return { updateMemberState, runGeminiWithBusyRetry, callCodexAdapter, executeSingleMember, resolveMemberTimeoutMs }
}
