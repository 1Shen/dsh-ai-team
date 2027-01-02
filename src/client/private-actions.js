import { writeLocal } from './session-store.js'
import { CODEX_CANCEL_URL, CODEX_DEFAULT_SANDBOX, CODEX_PREFS_URL, CODEX_SANDBOX_LABEL_KEYS, CODEX_SEND_URL, LS_LAST_EMPLOYEE, LS_MODEL, MAX_MESSAGE_CHARS, REMOTE_SEND_URL } from './i18n.js'
import { friendlyError, postJson, postJsonRemote, remoteErrorNeedsRefresh, remoteErrorText } from './api.js'
import { codexErrorText } from './codex-model.js'
import { handoffTextFromGemini } from './draft-handoff.js'
export function createPrivateActions(state) {
  const {
    selectedId, draftsRef, setDraftTick, setFocusTick, setComposerError,
    setModel, codexDraftsRef, setCodexComposerError, codexSendingFor, codexStoppingFor,
    t, codexRunningHere, codexSnap, setCodexSendingFor, setCodexActionError,
    setCodexAwaiting, setScrollReset, setCodexStoppingFor, setHandoffNotice, reloadGroups,
    setSummaryNonce, abortHandoff, handoffAbortRef, setEmployee, setActionError,
    setDrawerOpen, employeeRef, selectedIdRef, fillDeepSeekDraft, sendingFor,
    awaiting, stoppingFor, busyOther, runningHere, turns,
    setSendingFor, model, setAwaiting, snap, setStoppingFor,
    remoteDraftsRef, setRemoteDraftTick, setRemoteComposerError, remoteSendingFor, remoteConfigured,
    remoteHook, remoteConn, remoteApprovalIntranet, setRemoteSendingFor, remoteCodesRef,
    setRemoteCodesTick, setRemoteNotice,
    directDm, setDirectDmEmployee, setSelectedId, setSelectedGroupId, setGroupMode,
    handoffTargetRef,
  } = state

  const changeDraft = function (text) {
    const sid = selectedId
    if (!sid) return
    if (text) draftsRef.current.set(sid, text)
    else draftsRef.current.delete(sid)
    setDraftTick(function (v) { return v + 1 })
  }
  const fillDraft = function (text) {
    const sid = selectedId
    if (!sid) return
    const next = String(text || '')
    if (next) draftsRef.current.set(sid, next)
    else draftsRef.current.delete(sid)
    setDraftTick(function (v) { return v + 1 })
    setFocusTick(function (v) { return v + 1 })
    setComposerError(null)
  }
  const pickStarter = function (text) {
    const sid = selectedId
    if (!sid) return
    const cur = draftsRef.current.get(sid) || ''
    const next = cur.trim() ? cur.replace(/\s+$/, '') + '\n' + text : text
    draftsRef.current.set(sid, next)
    setDraftTick(function (v) { return v + 1 })
    setFocusTick(function (v) { return v + 1 })
  }
  const changeModel = function (v) {
    setModel(v)
    writeLocal(LS_MODEL, v)
  }
  // ---- v22 ChatGPT via Codex private handlers ----
  const changeCodexDraft = function (text) {
    const sid = selectedId
    if (!sid) return
    if (text) codexDraftsRef.current.set(sid, text)
    else codexDraftsRef.current.delete(sid)
    setDraftTick(function (v) { return v + 1 })
  }
  const pickCodexStarter = function (text) {
    const sid = selectedId
    if (!sid) return
    const cur = codexDraftsRef.current.get(sid) || ''
    const next = cur.trim() ? cur.replace(/\s+$/, '') + '\n' + text : text
    codexDraftsRef.current.set(sid, next)
    setDraftTick(function (v) { return v + 1 })
    setFocusTick(function (v) { return v + 1 })
  }
  const fillCodexDraft = function (text) {
    const sid = selectedId
    if (!sid) return
    const next = String(text || '')
    if (next) codexDraftsRef.current.set(sid, next)
    else codexDraftsRef.current.delete(sid)
    setDraftTick(function (v) { return v + 1 })
    setFocusTick(function (v) { return v + 1 })
    setCodexComposerError(null)
  }
  const sendCodex = function (payload) {
    const sid = selectedId
    if (!sid) return Promise.resolve(null)
    if (codexSendingFor === sid || codexStoppingFor === sid) return Promise.resolve(null)
    const opts = payload && typeof payload === 'object' ? payload : {}
    const text = typeof opts.text === 'string' ? opts.text : (codexDraftsRef.current.get(sid) || '')
    if (!text.trim() && !opts.attachments?.length) return Promise.resolve(null)
    if (text.length > MAX_MESSAGE_CHARS) {
      setCodexComposerError({ sessionId: sid, text: t('tooLong') })
      return Promise.resolve(null)
    }
    if (codexRunningHere) return Promise.resolve(null)
    const body = { dsh_session_id: sid, text: text, sandbox: typeof opts.sandbox === 'string' && opts.sandbox ? opts.sandbox : CODEX_DEFAULT_SANDBOX }
    if (opts.attachments?.length) body.attachments = opts.attachments
    if (typeof opts.model === 'string' && opts.model) body.model = opts.model
    if (typeof opts.effort === 'string' && opts.effort) body.effort = opts.effort
    const beforeCount = codexSnap.data && Array.isArray(codexSnap.data.turns) ? codexSnap.data.turns.length : 0
    const sentAt = Date.now()
    setCodexSendingFor(sid)
    setCodexComposerError(null)
    setCodexActionError(null)
    return postJson(CODEX_SEND_URL, body).then(function (json) {
      // Clear the draft only when it is still exactly the text that was sent.
      if ((codexDraftsRef.current.get(sid) || '') === text) {
        codexDraftsRef.current.delete(sid)
        setDraftTick(function (v) { return v + 1 })
      }
      setCodexAwaiting({ sessionId: sid, text: text, beforeCount: beforeCount, sentAt: sentAt })
      setCodexSendingFor(function (cur) { return cur === sid ? '' : cur })
      setCodexComposerError(null)
      setScrollReset(function (v) { return v + 1 })
      codexSnap.reload()
      return json
    }, function (err) {
      setCodexSendingFor(function (cur) { return cur === sid ? '' : cur })
      setCodexComposerError({ sessionId: sid, text: codexErrorText(t, err, 'sendFailed') })
      return null
    })
  }
  const stopCodex = function () {
    const sid = selectedId
    if (!sid || codexStoppingFor === sid) return Promise.resolve(null)
    setCodexStoppingFor(sid)
    setCodexComposerError(null)
    return postJson(CODEX_CANCEL_URL, { dsh_session_id: sid }).then(function (json) {
      setCodexStoppingFor(function (cur) { return cur === sid ? '' : cur })
      codexSnap.reload()
      return json
    }, function (err) {
      setCodexStoppingFor(function (cur) { return cur === sid ? '' : cur })
      setCodexComposerError({ sessionId: sid, text: codexErrorText(t, err, 'stopFailed') })
      return null
    })
  }
  const saveCodexSandbox = function (nextSandbox) {
    const sid = selectedId
    if (!sid || !nextSandbox) return Promise.resolve(null)
    setCodexActionError(null)
    return postJson(CODEX_PREFS_URL, { dsh_session_id: sid, sandbox: nextSandbox }).then(function (json) {
      const labelKey = CODEX_SANDBOX_LABEL_KEYS[nextSandbox] || 'codexSandboxWorkspaceWrite'
      setHandoffNotice({
        text: t(json && json.reset_session ? 'codexSandboxSavedReset' : 'codexSandboxSaved', { mode: t(labelKey) }),
        at: Date.now(),
      })
      codexSnap.reload()
      reloadGroups()
      return json
    }, function (err) {
      setCodexActionError({ sessionId: sid, text: codexErrorText(t, err, 'codexSandboxSaveFailed') })
      return null
    })
  }
  const refreshSummary = function () { setSummaryNonce(function (v) { return v + 1 }) }
  // Handoff Gemini reply -> DeepSeek native draft. Never sends anything: the
  // injected fillDeepSeekDraft only fills/appends the draft and focuses.
  // Each click gets an AbortController; leaving DeepSeek, changing session,
  // unmounting or starting a newer handoff aborts the pending one.
  const transferToDeepSeek = function (replyText) {
    const sid = selectedId
    const payload = handoffTextFromGemini(replyText)
    if (!sid || !payload) return
    abortHandoff()
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
    const token = { controller: controller, aborted: false }
    handoffAbortRef.current = token
    const signal = controller ? controller.signal : undefined
    setActionError(null)
    setDrawerOpen(false)
    const isCurrent = function () {
      return handoffAbortRef.current === token && !token.aborted && !(signal && signal.aborted)
    }
    const release = function () {
      if (handoffAbortRef.current === token) handoffAbortRef.current = null
    }
    const run = async function () {
      let info = null
      try {
        info = (directDm && typeof directDm.ensure === 'function') ? await directDm.ensure('deepseek') : null
      } catch (e) { info = null }
      if (!isCurrent()) return
      const anchor = info && typeof info.anchor_session_id === 'string' ? info.anchor_session_id : ''
      if (!anchor) {
        setHandoffNotice({ text: t('handoffFailedBoth'), at: Date.now() })
        release()
        return
      }
      // The handoff target is the employee's dedicated direct-DM workspace.
      if (handoffTargetRef && anchor !== selectedIdRef.current) {
        handoffTargetRef.current = anchor
        setSelectedId(anchor)
      }
      setDirectDmEmployee('deepseek')
      setGroupMode(false)
      setSelectedGroupId('')
      setEmployee('deepseek')
      writeLocal(LS_LAST_EMPLOYEE, 'deepseek')
      const stillSameTarget = function () {
        return employeeRef.current === 'deepseek' && selectedIdRef.current === anchor
      }
      let fillPromise
      try {
        fillPromise = typeof fillDeepSeekDraft === 'function'
          ? fillDeepSeekDraft(anchor, payload, signal)
          : { status: 'timeout', reason: 'unavailable' }
      } catch (e) {
        fillPromise = { status: 'timeout', reason: 'threw' }
      }
      const result = await Promise.resolve(fillPromise).catch(function () {
        return { status: 'timeout', reason: 'rejected' }
      })
      if (!isCurrent()) return
      if (result && (result.status === 'filled' || result.status === 'merged')) {
        if (!stillSameTarget()) { release(); return }
        const key = result.status === 'filled' ? 'handoffFilled' : (result.unchanged ? 'handoffAlready' : 'handoffMerged')
        setHandoffNotice({ text: t(key), at: Date.now() })
        release()
        return
      }
      // Clipboard fallback only on a timeout/failure to fill, and only if
      // the handoff was not aborted and we are still on the same target.
      if (!result || result.status !== 'timeout') { release(); return }
      if (!stillSameTarget()) { release(); return }
      const fallbackNotice = function (text) {
        if (!isCurrent() || !stillSameTarget()) { release(); return }
        setHandoffNotice({ text: text, at: Date.now() })
        release()
      }
      let canCopy = false
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          canCopy = true
          Promise.resolve(navigator.clipboard.writeText(payload)).then(function () {
            fallbackNotice(t('handoffCopied'))
          }, function () {
            fallbackNotice(t('handoffFailedBoth'))
          })
        }
      } catch (e) { canCopy = false }
      if (!canCopy) fallbackNotice(t('handoffFailedBoth'))
    }
    void run()
  }
  const sendMessage = function (attachments) {
    const sid = selectedId
    if (!sid) return
    if (sendingFor === sid || (awaiting && awaiting.sessionId === sid) || stoppingFor === sid) return
    if (busyOther || runningHere) return
    const text = draftsRef.current.get(sid) || ''
    if (!text.trim() && !attachments?.length) return
    if (text.length > MAX_MESSAGE_CHARS) {
      setComposerError({ sessionId: sid, text: t('tooLong') })
      return
    }
    const beforeCount = turns.length
    const beforeLastTurnId = turns.length ? String(turns[turns.length - 1].turn_id || '') : ''
    const sentAt = Date.now()
    setSendingFor(sid)
    setComposerError(null)
    const body = { dsh_session_id: sid, text: text, model: model }
    if (attachments?.length) body.attachments = attachments
    return postJson('/agy-panel/api/gemini/send', body).then(function () {
      if ((draftsRef.current.get(sid) || '') === text) draftsRef.current.delete(sid)
      setDraftTick(function (v) { return v + 1 })
      setAwaiting({ sessionId: sid, beforeCount: beforeCount, beforeLastTurnId: beforeLastTurnId, sentAt: sentAt })
      setSendingFor(function (cur) { return cur === sid ? '' : cur })
      refreshSummary()
      snap.reload()
      return true
    }).catch(function (e) {
      setSendingFor(function (cur) { return cur === sid ? '' : cur })
      setComposerError({ sessionId: sid, text: friendlyError(t, e, 'sendFailed') })
    })
  }
  const stopTurn = function () {
    const sid = selectedId
    if (!sid || stoppingFor === sid) return
    setStoppingFor(sid)
    setComposerError(null)
    postJson('/agy-panel/api/gemini/cancel', { dsh_session_id: sid }).then(function () {
      setStoppingFor(function (cur) { return cur === sid ? '' : cur })
      refreshSummary()
      snap.reload()
    }).catch(function (e) {
      setStoppingFor(function (cur) { return cur === sid ? '' : cur })
      setComposerError({ sessionId: sid, text: friendlyError(t, e, 'stopFailed') })
    })
  }
  // ---- v2.1 出差 DS handlers ----
  const setRemoteDraftFor = function (sid, text) {
    if (!sid) return
    if (typeof text === 'string' && text) remoteDraftsRef.current.set(sid, text)
    else remoteDraftsRef.current.delete(sid)
    setRemoteDraftTick(function (v) { return v + 1 })
  }
  const setRemoteDraft = function (text) { if (selectedId) setRemoteDraftFor(selectedId, text) }
  const dismissRemoteComposerError = function () { setRemoteComposerError(null) }
  const remoteErrorFor = function (err, fallbackKey) { return remoteErrorText(t, err, fallbackKey) }
  const sendRemote = function () {
    const sid = selectedId
    if (!sid || remoteSendingFor === sid) return
    if (!remoteConfigured) {
      setRemoteComposerError({ sessionId: sid, text: t('remoteUnconfiguredHint') })
      remoteHook.reload()
      return
    }
    if (remoteConn && remoteConn.state === 'offline') {
      setRemoteComposerError({
        sessionId: sid,
        text: (typeof remoteConn.error === 'string' && remoteConn.error) ? remoteConn.error.slice(0, 300) : t('remoteOfflineGeneric'),
      })
      // Refresh the local snapshot so the topbar offline pill/status catches
      // up with the connection state that blocked this send.
      remoteHook.reload()
      return
    }
    const text = remoteDraftsRef.current.get(sid) || ''
    if (!text.trim()) return
    if (text.length > MAX_MESSAGE_CHARS) {
      setRemoteComposerError({ sessionId: sid, text: t('tooLong') })
      return
    }
    const approval = remoteApprovalIntranet ? 'intranet' : 'local'
    setRemoteSendingFor(sid)
    setRemoteComposerError(null)
    postJsonRemote(REMOTE_SEND_URL, { dsh_session_id: sid, text: text, approval: approval }).then(function (json) {
      // Clear the draft only when it is still exactly the text that was sent.
      if ((remoteDraftsRef.current.get(sid) || '') === text) {
        remoteDraftsRef.current.delete(sid)
        setRemoteDraftTick(function (v) { return v + 1 })
      }
      setRemoteSendingFor(function (cur) { return cur === sid ? '' : cur })
      const request = json && json.request && typeof json.request === 'object' ? json.request : null
      const requestId = request && typeof request.id === 'string' ? request.id : ''
      // One-time verification code: kept ONLY in this in-memory ref Map,
      // keyed by request id. Never localStorage/sessionStorage/draft/log.
      if (requestId && typeof json.verification_code === 'string' && json.verification_code) {
        const expiresAt = typeof json.expires_at === 'string' && json.expires_at
          ? json.expires_at
          : (request && typeof request.expires_at === 'string' ? request.expires_at : '')
        remoteCodesRef.current.set(requestId, { code: json.verification_code, expires_at: expiresAt, createdAt: Date.now() })
        setRemoteCodesTick(function (v) { return v + 1 })
      }
      if (typeof json.warning === 'string' && json.warning) {
        setRemoteNotice({ text: json.warning.slice(0, 300), sessionId: sid, at: Date.now() })
      }
      remoteHook.reload()
    }).catch(function (err) {
      setRemoteSendingFor(function (cur) { return cur === sid ? '' : cur })
      // Failure keeps the draft, the pending-new marker and writes no code.
      setRemoteComposerError({ sessionId: sid, text: remoteErrorFor(err, 'remoteSendFailed') })
      // 502/503/504, REMOTE_UNAVAILABLE, NOT_CONFIGURED, offline codes and
      // network failures: pull the local snapshot immediately so the
      // topbar offline state is not stale. Draft/error are left untouched.
      if (remoteErrorNeedsRefresh(err)) remoteHook.reload()
    })
  }

  return {
    setRemoteDraft, dismissRemoteComposerError, sendRemote, fillCodexDraft, changeCodexDraft,
    sendCodex, stopCodex, saveCodexSandbox, pickCodexStarter, fillDraft,
    changeDraft, changeModel, sendMessage, stopTurn, pickStarter,
    transferToDeepSeek,
  }
}
