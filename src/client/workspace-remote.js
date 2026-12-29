import React from 'react'
import { formatRemoteCountdown, remoteCodeRemainingMs, remoteLastTask, remoteRemainingMinutes, remoteSnippet, remoteStateKey, remoteTypeKey } from './remote-status.js'
import { copyText } from './api.js'
import { MAX_MESSAGE_CHARS, REMOTE_ACTIVE_STATES } from './i18n.js'
import { Avatar, CollapsibleText, EC_SEND_SVG, EcErrorBoundary, Spinner, resizeNativeTextarea } from './primitives.js'
import { MarkdownContent } from './markdown.js'
import { baseName, fmtTime, shortId } from './format.js'
import { SharedTurnBubble, SharedTurnStream } from './turn-stream.js'
import { SharedComposerShell, insertAtSelection, useAttachmentDraft } from './composer-shell.js'
import { EcVoiceButton } from './voice.js'
import { useNow } from './session-hooks.js'
import { WorkspaceShell, WorkspaceTopBar, useSessionCopy } from './navigation.js'
const h = React.createElement
const useState = React.useState
const useRef = React.useRef
const useEffect = React.useEffect
export function remoteConnectivityPill(health, connectivity) {
  if (health && health.configured === false) return { level: 'offline', key: 'remotePillUnconfigured' }
  const state = connectivity && typeof connectivity.state === 'string' ? connectivity.state : ''
  if (state === 'online') return { level: 'ok', key: 'remotePillOnline' }
  if (state === 'offline') return { level: 'offline', key: 'remotePillOffline' }
  return { level: 'offline', key: 'remotePillUnknown' }
}

export function RemoteStatePill(props) {
  const t = props.t
  const info = remoteConnectivityPill(props.health, props.connectivity)
  const ok = info.level === 'ok'
  return h('span', { className: 'ec-pill ec-pill--' + (ok ? 'ok' : 'offline') },
    h('span', { className: 'ec-pill-dot', style: ok ? undefined : { background: 'var(--dsw-alias-state-idle-primary)' } }),
    h('span', null, t(info.key)))
}

export function RemotePendingItem(props) {
  const t = props.t
  const item = props.item || {}
  const typeKey = remoteTypeKey(item.type)
  const title = item.title || item.user_text || item.workspace || item.id || ''
  const mins = remoteRemainingMinutes(item, props.now)
  const expired = mins !== null && mins <= 0
  return h('div', { className: 'ec-remote-pending-item' },
    h('span', { className: 'ec-remote-chip' }, t(typeKey)),
    h('span', { className: 'ec-remote-pending-line' }, remoteSnippet(title, 80) || t(typeKey)),
    item.workspace ? h('span', { className: 'ec-remote-meta' }, t('remoteWorkspaceTag', { name: String(item.workspace) })) : null,
    mins !== null
      ? h('span', { className: 'ec-remote-remaining' + (expired ? ' ec-remote-remaining--expired' : '') }, expired ? t('remoteExpired') : t('remoteRemainingMinutes', { n: mins }))
      : null)
}

export function RemotePendingBar(props) {
  const t = props.t
  const data = props.data || null
  const pair = useState(true)
  const open = pair[0]
  const setOpen = pair[1]
  if (!data) {
    if (props.error) {
      return h('div', { className: 'ec-remote-pending ec-remote-pending--error' },
        h('div', { className: 'ec-errorbar', role: 'alert' },
          h('span', null, t('remotePendingError', { msg: String(props.error) })),
          typeof props.onReload === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: props.onReload }, t('retry')) : null))
    }
    if (props.loading) return h('div', { className: 'ec-remote-pending ec-remote-pending--empty' }, h('span', { className: 'ec-remote-pending-emptytext' }, t('remotePendingLoading')))
    return null
  }
  const pending = Array.isArray(data.pending) ? data.pending : []
  if (!pending.length) return null
  const codes = props.codes
  const hasTaskCode = pending.some(function (p) {
    return p && p.type === 'task' && p.caller_session_id === props.sessionId && codes && typeof codes.has === 'function' && codes.has(p.id)
  })
  return h('section', { className: 'ec-remote-pending', 'aria-label': t('remotePendingTitle', { n: pending.length }) },
    h('button', {
      type: 'button', className: 'ec-remote-pending-head', 'aria-expanded': open,
      onClick: function () { setOpen(function (v) { return !v }) },
    }, h('span', null, t('remotePendingTitle', { n: pending.length })), h('span', { className: 'ec-remote-pending-caret', 'aria-hidden': true }, open ? '▾' : '▸')),
    open
      ? h('div', { className: 'ec-remote-pending-list' }, pending.map(function (item, i) {
        const key = item && item.id ? String(item.id) : ('pending-' + i)
        return h(RemotePendingItem, { key: key, t: t, item: item, now: props.now })
      }))
      : null,
    h('div', { className: 'ec-remote-pending-hint' },
      h('span', null, t('remotePendingHint')),
      hasTaskCode ? h('span', { className: 'ec-remote-pending-extra' }, t('remotePendingTaskCodeHint')) : null))
}

export function RemoteApprovalCard(props) {
  const t = props.t
  const entry = props.codeEntry
  const pair = useState('')
  const copyState = pair[0]
  const setCopyState = pair[1]
  if (!entry || typeof entry.code !== 'string' || !entry.code) {
    return h('div', { className: 'ec-remote-wait' }, t('remotePendingNoCode'))
  }
  const remaining = remoteCodeRemainingMs(entry, props.now)
  const expired = remaining !== null && remaining <= 0
  const copy = function () {
    if (expired) return
    setCopyState('')
    Promise.resolve(copyText('/relay ' + entry.code)).then(function () { setCopyState('copied') }, function () { setCopyState('failed') })
  }
  return h('div', { className: 'ec-remote-code-card' + (expired ? ' ec-remote-code-card--expired' : '') },
    h('div', { className: 'ec-remote-code-label' }, t('remoteCodeLabel')),
    h('div', { className: 'ec-remote-code' }, entry.code),
    h('div', { className: 'ec-remote-code-row' },
      h('button', {
        type: 'button', className: 'ec-btn ec-remote-copy-relay', disabled: expired, onClick: copy,
      }, copyState === 'copied' ? t('copied') : t('remoteCopyRelay')),
      remaining !== null
        ? h('span', { className: 'ec-remote-code-countdown' + (expired ? ' ec-remote-code-expired' : '') },
          expired ? t('remoteCodeExpired') : t('remoteCodeExpiresIn', { time: formatRemoteCountdown(remaining) }))
        : null),
    copyState === 'failed' ? h('div', { className: 'ec-note', role: 'alert' }, t('remoteCopyFailed')) : null)
}

export function RemoteTask(props) {
  const t = props.t
  const task = props.task || {}
  const state = typeof task.state === 'string' ? task.state : ''
  const userText = (typeof task.user_text === 'string' && task.user_text) ? task.user_text : (typeof task.title === 'string' ? task.title : '')
  const cardKids = []
  if (state === 'pending') {
    cardKids.push(h('div', { key: 'pending', className: 'ec-remote-pending-card' },
      h(RemoteApprovalCard, { t: t, codeEntry: props.codeEntry, now: props.now })))
  } else if (REMOTE_ACTIVE_STATES.indexOf(state) !== -1) {
    cardKids.push(h(Spinner, { key: 'active', small: true }))
    if (typeof task.progress === 'string' && task.progress) {
      cardKids.push(h(CollapsibleText, { key: 'progress', t: t, text: task.progress, className: 'ec-remote-progress' }))
    }
    cardKids.push(h('button', {
      key: 'stop', type: 'button', className: 'ec-btn ec-remote-stop', disabled: true, title: t('remoteStopUnsupported'),
    }, t('remoteStopUnsupported')))
  } else if (state === 'completed') {
    const result = typeof task.result === 'string' ? task.result : ''
    cardKids.push(result
      ? h(MarkdownContent, { key: 'result', collapsible: true, t: t, text: result, className: 'ec-remote-result' })
      : h('div', { key: 'noresult', className: 'ec-note' }, t('remoteNoResult')))
  } else if (state === 'failed' || state === 'denied' || state === 'expired') {
    const fallbackKey = state === 'denied' ? 'remoteTaskDeniedFallback' : state === 'expired' ? 'remoteTaskExpiredFallback' : 'remoteTaskFailedFallback'
    const errText = (typeof task.error === 'string' && task.error) ? task.error
      : ((typeof task.progress === 'string' && task.progress) ? task.progress : t(fallbackKey))
    cardKids.push(h('div', { key: 'err', className: 'ec-error-item ec-remote-error', role: 'alert' },
      h('div', { className: 'ec-remote-error-state' }, t(remoteStateKey(state))),
      h('div', { className: 'ec-remote-error-text' }, String(errText))))
  } else if (state === 'cancelled') {
    cardKids.push(h('div', { key: 'cancel', className: 'ec-note' }, t('remoteStateCancelled') + (task.error ? ' · ' + String(task.error) : '')))
  } else {
    cardKids.push(h('div', { key: 'unknown', className: 'ec-note' }, t('remoteUnknownStateNote', { state: String(state || '?').slice(0, 40) })))
  }
  const metaParts = []
  if (task.workspace) metaParts.push(t('remoteWorkspaceTag', { name: String(task.workspace) }))
  if (task.approval === 'intranet') metaParts.push(t('remoteApprovalIntranetTag'))
  else if (task.approval === 'local') metaParts.push(t('remoteApprovalLocalTag'))
  const created = task.created_at ? fmtTime(task.created_at) : ''
  const finished = task.finished_at ? fmtTime(task.finished_at) : ''
  if (created) metaParts.push(created)
  if (finished && finished !== created) metaParts.push('→ ' + finished)
  if (REMOTE_ACTIVE_STATES.includes(state)) metaParts.unshift(t(remoteStateKey(state)))
  const card = h('div', { className: 'ec-group-msg-card' },
    cardKids.length ? cardKids : null,
    metaParts.length ? h('div', { className: 'ec-remote-meta-row' }, metaParts.join(' · ')) : null)
  return SharedTurnBubble({
    userRowClassName: 'ec-user-row ec-remote-user-row',
    userBubbleClassName: 'ec-user-bubble ec-remote-user-bubble',
    userContent: [
      task.source === 'tool' ? h('div', { className: 'ec-remote-via-row' }, h('span', { className: 'ec-source-tag' }, t('remoteViaDeepSeek'))) : null,
      h(CollapsibleText, { t: t, text: userText, className: 'ec-remote-user-text' }),
    ],
    assistantClassName: 'ec-assistant ec-remote-assistant',
    avatarTag: 'span',
    avatarKind: 'intranet',
    avatarAlt: t('remoteEmployeeName'),
    assistantBodyClassName: 'ec-assistant-body ec-remote-assistant-body',
    children: card,
  })
}

export function RemoteComposer(props) {
  const t = props.t
  const draft = typeof props.draft === 'string' ? props.draft : ''
  const hasSession = !!props.sessionId
  const overLimit = draft.length > MAX_MESSAGE_CHARS
  const sending = !!props.sending
  const disabledReason = props.disabledReason || ''
  const canSend = hasSession && !sending && !disabledReason && !overLimit && draft.trim().length > 0
  const taRef = useRef(null)
  const composingRef = useRef(false)
  const voiceActivePair = useState(false)
  const voiceActive = voiceActivePair[0]
  const setVoiceActive = voiceActivePair[1]
  useEffect(function () {
    resizeNativeTextarea(taRef.current, draft)
  }, [draft])
  const submit = function () {
    if (!canSend) return
    if (typeof props.onSend === 'function') props.onSend()
  }
  const onKeyDown = function (e) {
    if (e.key !== 'Enter') return
    if (e.shiftKey) return
    const native = e.nativeEvent || {}
    if (native.isComposing || e.keyCode === 229 || composingRef.current) return
    e.preventDefault()
    submit()
  }
  const insertRemoteVoiceText = text => insertAtSelection(taRef.current, draft, text, props.onChange)
  const voiceDisabled = !hasSession || sending || !!disabledReason
  let hint
  if (overLimit) hint = h('span', { className: 'ec-over-limit', role: 'alert' }, t('tooLong'))
  else if (disabledReason) hint = h('span', { className: 'ec-remote-hint-warn' }, disabledReason)
  else if (draft.length > 27000) hint = h('span', null, t('charCount', { n: draft.length }))
  else hint = null
  return SharedComposerShell({
    t: t,
    wrapClassName: 'ec-composer-wrap ec-native-composer ec-remote-composer',
    dataNative: 'intranet', attachmentsDisabled: true, media: useAttachmentDraft(props.sessionId),
    top: h('div', { className: 'ec-remote-composer-top' },
      h('span', { className: 'ec-remote-workspace-label', title: props.workspaceTitle || '' },
        t('remoteComposerWorkspace', { name: props.workspaceName || t('remoteComposerNoWorkspace') })),
      h('label', { className: 'ec-remote-approval' },
        h('input', {
          type: 'checkbox',
          checked: !!props.approvalIntranet,
          disabled: sending,
          onChange: function (e) {
            if (typeof props.onApprovalChange === 'function') props.onApprovalChange(!!(e && e.target && e.target.checked))
          },
        }),
        h('span', null, t('remoteApprovalToggle')))),
    error: props.error,
    showDismiss: true,
    onDismissError: function () { if (typeof props.onDismissError === 'function') props.onDismissError() },
    draft: draft,
    textareaProps: {
      ref: taRef,
      value: draft,
      placeholder: props.placeholder || t('remotePlaceholder'),
      disabled: !hasSession,
      'aria-label': props.placeholder || t('remotePlaceholder'),
      onChange: function (e) { if (typeof props.onChange === 'function') props.onChange(e && e.target ? e.target.value : '') },
      onKeyDown: onKeyDown,
      onCompositionStart: function () { composingRef.current = true },
      onCompositionEnd: function () { composingRef.current = false },
    },
    hint: hint,
    voiceActive: voiceActive,
    trailing: [
      h(EcVoiceButton, { t: t, sessionId: props.sessionId, disabled: voiceDisabled, available: props.voiceAvailable, transcribe: props.voiceTranscribe, onText: insertRemoteVoiceText, onActiveChange: setVoiceActive }),
      h('button', { type: 'button', className: 'ec-send-btn ec-native-primary', title: sending ? t('sending') : t('send'), 'aria-label': sending ? t('sending') : t('send'), 'aria-busy': sending ? 'true' : undefined, disabled: !canSend, onClick: submit }, EC_SEND_SVG),
    ],
  })
}

export function RemoteWorkspace(props) {
  const t = props.t
  const data = props.data || null
  const sessionId = props.sessionId || ''
  const selected = props.session || null
  const health = props.health || { available: true, configured: true }
  const session = data && data.session ? data.session : null
  const connectivity = data && data.connectivity ? data.connectivity : null
  const tasks = data && Array.isArray(data.tasks) ? data.tasks : []
  const pending = data && Array.isArray(data.pending) ? data.pending : []
  const codes = props.codes && typeof props.codes.get === 'function' && typeof props.codes.has === 'function' ? props.codes : new Map()
  const pendingNew = !!(session && session.pending_new_session === true) || !!(props.pendingNew && props.pendingNew.sessionId === sessionId && sessionId)
  // Content signature for auto-follow: tasks (id/state/progress/result/
  // error/finished_at), verification-code entries, pending-new marker and
  // the sending flag (send success) all change this string.
  const contentSig = tasks.map(function (t) {
    if (!t) return ''
    return [t.id || '', t.state || '', t.progress || '', t.result || '', t.error || '', t.finished_at || ''].join('\u0001')
  }).join('\u0002') + '\u0003' + codes.size + '\u0003' + Array.from(codes.keys()).join(',') + '\u0003' + (pendingNew ? '1' : '0') + '\u0003' + (props.sending ? '1' : '0') + '\u0003' + (props.loading ? '1' : '0') + '\u0003' + (props.error || '')
  const needsTick = pending.length > 0 || !!(data && Number(data.active_count) > 0) || codes.size > 0
  const tickNow = useNow(!!needsTick)
  const now = needsTick ? tickNow : Date.now()
  const latestTask = remoteLastTask(data)
  const remoteSessionId = session && typeof session.remote_session_id === 'string' && session.remote_session_id ? session.remote_session_id : ''
  const workspaceName = (selected && selected.cwd ? baseName(selected.cwd) : '') || (latestTask && latestTask.workspace) || ''
  const title = workspaceName || (selected && selected.displayTitle) || t('remoteWorkspaceFallbackTitle')
  const remoteCopy = useSessionCopy(sessionId, remoteSessionId)
  const subKids = []
  if (remoteSessionId) {
    subKids.push(h('button', {
      key: 'rid', type: 'button', className: 'ec-conv-chip', title: remoteSessionId + ' · ' + t('remoteCopyRemoteSession'),
      onClick: props.unavailable ? undefined : remoteCopy.copy,
    }, h('span', null, shortId(remoteSessionId, 8)), remoteCopy.feedback))
  } else {
    subKids.push(h('span', { key: 'rid', className: 'ec-conv-none' }, t('remoteNoRemoteSession')))
  }
  if (remoteCopy.failed) subKids.push(h('span', { key: 'copyfail', className: 'ec-note', role: 'alert' }, t('remoteCopyFailed')))
  if (sessionId) subKids.push(h('span', { key: 'lsid', className: 'ec-note' }, t('remoteLocalSessionShort', { id: shortId(sessionId, 8) })))
  const topbar = h(WorkspaceTopBar, {
    t: t, employee: 'ds_intranet', title: title, cwd: (selected && selected.cwd) || '',
    statusPill: h(RemoteStatePill, { t: t, health: health, connectivity: connectivity }),
    subExtra: subKids,
    actions: [],
  })
  const body = []
  if (props.actionError) {
    body.push(h('div', { key: 'actionerr', className: 'ec-errorbar', style: { margin: '8px 16px 0' }, role: 'alert' }, h('span', null, props.actionError)))
  }
  if (props.error) {
    body.push(h('div', { key: 'snaperr', className: 'ec-errorbar', style: { margin: '8px 16px 0' }, role: 'alert' },
      h('span', null, t('remoteSnapshotFailed', { msg: String(props.error) })),
      typeof props.onReload === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: props.onReload }, t('retry')) : null))
  }
  body.push(h(EcErrorBoundary, {
    key: 'remote-pending-boundary',
    renderFallback: function (err, retry) {
      const msg = String((err && err.message) || err || '').slice(0, 200)
      return h('div', { className: 'ec-remote-pending ec-remote-pending--empty' },
        h('div', { className: 'ec-errorbar', role: 'alert' },
          h('span', null, t('remotePendingBarError', { msg: msg })),
          typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))
    },
  }, h(RemotePendingBar, { t: t, sessionId: sessionId, data: data, error: props.error, loading: props.loading, now: now, codes: codes, onReload: props.onReload })))
  const streamKids = []
  if (!data) {
    if (props.loading) streamKids.push(h('div', { key: 'loading', className: 'ec-remote-loading' }, h(Spinner), h('span', null, t('remoteLoading'))))
    else if (!props.error) streamKids.push(h('div', { key: 'loading', className: 'ec-remote-loading' }, h(Spinner), h('span', null, t('remoteLoading'))))
  } else if (!tasks.length) {
    streamKids.push(h('div', { key: 'empty', className: 'ec-empty' },
      h(Avatar, { kind: 'intranet', size: 64, alt: t('remoteEmployeeName') }),
      h('div', { className: 'ec-empty-title' }, t('remoteEmptyTitle')),
      h('div', { className: 'ec-empty-hint' }, t('remoteEmptyHint'))))
  } else {
    tasks.forEach(function (task, i) {
      const taskId = task && task.id ? String(task.id) : ('task-' + i)
      streamKids.push(h(EcErrorBoundary, {
        key: 'task-' + taskId,
        renderFallback: function (err, retry) {
          const msg = String((err && err.message) || err || '').slice(0, 200)
          return h('div', { className: 'ec-remote-card' },
            h('div', { className: 'ec-error-item', role: 'alert' }, t('remoteTaskCardError', { msg: msg })),
            typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null)
        },
      }, h(RemoteTask, { t: t, task: task, codeEntry: taskId ? codes.get(taskId) : null, now: now })))
    })
  }
  if (pendingNew) {
    const resetAt = props.pendingNew && props.pendingNew.sessionId === sessionId && props.pendingNew.reset_at
      ? props.pendingNew.reset_at
      : (session && session.reset_at ? session.reset_at : '')
    streamKids.push(h('div', { key: 'new-marker', className: 'ec-remote-marker', role: 'status' },
      h('span', null, t('remoteNewMarker')),
      resetAt ? h('span', { className: 'ec-remote-meta' }, t('remoteNewResetAt', { time: fmtTime(resetAt) })) : null))
  }
  body.push(SharedTurnStream({
    t: t,
    mode: 'near',
    elementKey: 'stream-wrap',
    wrapClassName: 'ec-remote-stream-wrap',
    streamClassName: 'ec-remote-stream',
    innerClassName: 'ec-remote-stream-inner',
    resetDeps: [sessionId],
    followDeps: [contentSig],
    jumpBehavior: 'auto',
    children: streamKids,
  }))
  body.push(h(EcErrorBoundary, {
    key: 'remote-composer-boundary',
    renderFallback: function (err, retry) {
      const msg = String((err && err.message) || err || '').slice(0, 200)
      return h('div', { className: 'ec-composer-wrap ec-remote-composer' },
        h('div', { className: 'ec-remote-loading' }, t('remoteComposerError', { msg: msg })),
        typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null)
    },
  }, h(RemoteComposer, {
    t: t,
    sessionId: sessionId,
    draft: props.draft,
    onChange: props.onDraftChange,
    onSend: props.onSend,
    workspaceName: workspaceName,
    workspaceTitle: (selected && selected.cwd) || '',
    approvalIntranet: props.approvalIntranet,
    onApprovalChange: props.onApprovalChange,
    sending: !!props.sending,
    disabledReason: props.disabledReason,
    placeholder: props.placeholder,
    error: props.composerError,
    onDismissError: props.onDismissComposerError,
    voiceTranscribe: props.voiceTranscribe,
    voiceAvailable: props.voiceAvailable,
  })))
  return h(WorkspaceShell, {
    t: t,
    className: 'ec-remote',
    topbar: props.hideTopbar ? null : topbar,
    notice: props.notice,
  }, body)
}

// =====================================================================
// v3 G2 群聊 UI components (DeepSeek + Gemini only; no intranet member)
// =====================================================================
