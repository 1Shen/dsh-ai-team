import React from 'react'
import { groupMakeRequestId, groupMemberMentionAliases, groupModelMembers, groupPreviewRoute, groupRouteErrorKey } from './group-helpers.js'
import { groupDrafts } from './session-store.js'
import { EC_SEND_SVG, EC_STOP_SVG, resizeNativeTextarea, formatCompactTokens } from './primitives.js'
import { SharedComposerShell, insertAtSelection, useAttachmentDraft } from './composer-shell.js'
import { GROUP_MAX_TEXT_CHARS } from './i18n.js'
import { remoteErrorText } from './api.js'
import { EcVoiceButton } from './voice.js'
const useState = React.useState
const useRef = React.useRef
const useEffect = React.useEffect
const h = React.createElement
// ---- @ mention autocomplete helpers (GroupComposer) ----
// Returns { start, end, query } for an "@query" fragment ending at the caret,
// or null when the caret is not in a mention fragment. Only line start or a
// separator before "@" counts, so e-mail addresses never trigger.
export function groupMentionAt(text, caret) {
  const s = typeof text === 'string' ? text : ''
  const raw = Number.isFinite(caret) ? caret : s.length
  const pos = Math.max(0, Math.min(raw, s.length))
  const before = s.slice(0, pos)
  const m = /(^|[\s,，。；;、])@([^\s@]{0,20})$/.exec(before)
  if (!m) return null
  const query = m[2]
  return { start: pos - query.length - 1, end: pos, query: query }
}

// Candidates for the current mention query: enabled model members first,
// then everyone, then the DeepSeek intranet channel shortcut.
export function groupMentionCandidates(enabledMembers, query, t) {
  const list = []
  const members = Array.isArray(enabledMembers) ? enabledMembers : []
  let hasDeepSeek = false
  for (let i = 0; i < members.length; i++) {
    const m = members[i]
    if (!m || m.enabled === false) continue
    if (m.provider === 'deepseek') hasDeepSeek = true
    const insert = String(m.displayName || m.id || '')
    if (!insert) continue
    list.push({
      member: m,
      key: 'member-' + String(m.id || insert),
      insert: insert,
      label: insert,
      // v22: `@gpt` / `@codex` / `@ChatGPT` all match the codex member
      // (mirrors group-store.js memberMentionAliases).
      search: (insert + ' ' + groupMemberMentionAliases(m).join(' ')).toLowerCase(),
    })
  }
  list.push({
    key: 'all',
    insert: 'all',
    label: t ? t('groupMentionAll') : '全员',
    search: 'all 全员 everyone @all',
  })
  if (hasDeepSeek) {
    list.push({
      key: 'intranet',
      insert: '出差DS',
      label: t ? t('groupMentionIntranet') : '出差 DS（内网）',
      search: '出差ds 出差 ds 内网ds 内网 ds intranet 出差ds',
    })
  }
  const q = String(query || '').trim().toLowerCase()
  if (!q) return list
  return list.filter(function (item) { return item.search.indexOf(q) !== -1 })
}

export function GroupComposer(props) {
  const t = props.t
  const group = props.group || null
  const groupId = group && typeof group.id === 'string' ? group.id : ''
  const draftPair = useState('')
  const draft = draftPair[0]
  const setDraftState = value => { groupDrafts.set(groupId, value); draftPair[1](value) }
  const draftRef = useRef('')
  draftRef.current = draft
  const groupRef = useRef(groupId)
  groupRef.current = groupId
  const confirmPair = useState(null)
  const pendingConfirm = confirmPair[0]
  const setPendingConfirm = confirmPair[1]
  const sendPair = useState(false)
  const sending = sendPair[0]
  const setSending = sendPair[1]
  const errPair = useState('')
  const error = errPair[0]
  const setError = errPair[1]
  // sendingRef guards the single /send request; opLockRef covers the submit flow.

  const voiceActivePair = useState(false)
  const voiceActive = voiceActivePair[0]
  const setVoiceActive = voiceActivePair[1]
  const taRef = useRef(null)
  const composingRef = useRef(false)
  const sendingRef = useRef(false)
  const opLockRef = useRef(false)
  const seqRef = useRef(0)
  const mentionPair = useState(null)
  const mention = mentionPair[0]
  const setMention = mentionPair[1]
  const updateMentionFrom = function (text, caret) {
    const seg = groupMentionAt(text, caret)
    if (!seg) { setMention(null); return }
    setMention({ start: seg.start, end: seg.end, query: seg.query, index: 0 })
  }
  useEffect(function () {
    seqRef.current += 1
    opLockRef.current = false
    sendingRef.current = false
    draftRef.current = groupDrafts.get(groupId)
    draftPair[1](draftRef.current)
    setMention(null)
    setPendingConfirm(null)
    setSending(false)
    setError('')
  }, [groupId])
  useEffect(function () {
    return function () {
      seqRef.current += 1
      opLockRef.current = false
      sendingRef.current = false
    }
  }, [])
  useEffect(function () {
    resizeNativeTextarea(taRef.current, draft)
  }, [draft])
  const fillSeqRef = useRef(0)
  useEffect(function () {
    const fill = props.fillDraft
    if (!fill || typeof fill !== 'object') return
    const seq = typeof fill.seq === 'number' ? fill.seq : 0
    if (!seq || seq === fillSeqRef.current) return
    fillSeqRef.current = seq
    const prev = fill.mode === 'append' ? draftRef.current : ''
    const text = prev + (prev && !/\s$/.test(prev) ? ' ' : '') + (typeof fill.text === 'string' ? fill.text : '')
    draftRef.current = text
    setDraftState(text)
    setMention(null)
    setPendingConfirm(null)
    setError('')
    try {
      taRef.current?.focus()
      requestAnimationFrame(() => taRef.current?.setSelectionRange?.(text.length, text.length))
    } catch (e) { /* ignore */ }
  }, [props.fillDraft && props.fillDraft.seq])

  const allModelMembers = groupModelMembers(group)
  const enabledMembers = allModelMembers.filter(function (m) { return m && m.enabled !== false })
  const geminiEnabled = allModelMembers.some(function (m) { return m && m.id === 'gemini' && m.enabled !== false })
  const geminiBinding = props.geminiBinding && typeof props.geminiBinding === 'object' ? props.geminiBinding : null
  const geminiCompacting = props.geminiCompacting === true || !!(geminiBinding && geminiBinding.compacting === true)
  const geminiBound = !!(geminiBinding && geminiBinding.bound === true)
  const geminiCtxRaw = geminiBinding && (geminiBinding.contextTokens !== undefined ? geminiBinding.contextTokens : geminiBinding.context_tokens)
  const geminiCtx = geminiCtxRaw !== undefined && geminiCtxRaw !== null && Number.isFinite(Number(geminiCtxRaw)) ? Number(geminiCtxRaw) : null
  const geminiHint = !geminiBound ? t('geminiCompactNoSession') : (geminiCtx !== null ? formatCompactTokens(geminiCtx) : 'compact')
  const geminiCompactDisabled = props.runningHere === true || props.stopping === true || sending || geminiCompacting || !geminiBound
  const geminiCompactIcon = h('svg', { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
    h('path', { d: 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5M4 9l5-5M20 9l-5-5M4 15l5 5M20 15l-5 5' }))
  const extraMenuItems = geminiEnabled ? [{
    key: 'gemini-compact', label: geminiCompacting ? t('geminiCompacting') : t('geminiCompact'),
    hint: geminiHint, icon: geminiCompactIcon, disabled: geminiCompactDisabled,
    title: !geminiBound ? t('geminiCompactNoSession') : (geminiCompacting ? t('geminiCompacting') : t('geminiCompactTitle')),
    onClick: function () { if (!geminiCompactDisabled && typeof props.onCompactGemini === 'function') Promise.resolve(props.onCompactGemini()).catch(function () {}) },
  }] : []
  const media = useAttachmentDraft(groupId)
  const autoRoute = groupPreviewRoute(group, draft)
  const calledIds = autoRoute.called || []
  const overLimit = draft.length > GROUP_MAX_TEXT_CHARS
  let routeErrorText = ''
  if (autoRoute.error) routeErrorText = t(groupRouteErrorKey(autoRoute.error))
  const runningHere = props.runningHere === true
  const canSend = !!groupId && !runningHere && !props.stopping && !sending && !overLimit && !media.pending
    && (draft.trim().length > 0 || media.list.length > 0) && !routeErrorText && calledIds.length > 0
  useEffect(() => { if (runningHere) setPendingConfirm(null) }, [runningHere])
  const mentionItems = mention ? groupMentionCandidates(enabledMembers, mention.query, t) : []
  const mentionActive = mention && mentionItems.length ? Math.min(Math.max(0, mention.index | 0), mentionItems.length - 1) : -1
  const groupVoiceDisabled = !groupId || sending
  const insertGroupVoiceText = text => insertAtSelection(taRef.current, draftRef.current || '', text, next => {
    draftRef.current = next
    setDraftState(next)
    if (pendingConfirm) setPendingConfirm(null)
    if (error) setError('')
  })
  const buildSendPayload = function (text, gid) {
    const payload = { group_id: gid, text: text, request_id: groupMakeRequestId() }
    if (media.list.length) payload.attachments = media.list
    return payload
  }
  const doSend = function (payload, text, gid, seq) {
    if (sendingRef.current) return
    sendingRef.current = true
    setSending(true)
    setError('')
    Promise.resolve().then(function () { return props.onSend(payload) }).then(function () {
      media.clear()
      if (groupDrafts.get(gid) === text) groupDrafts.delete(gid)
      if (seqRef.current !== seq || groupRef.current !== gid) return
      sendingRef.current = false
      setSending(false)
      opLockRef.current = false
      if (groupRef.current === gid && draftRef.current === text) { draftRef.current = ''; setDraftState('') }
    }, function (err) {
      if (seqRef.current !== seq || groupRef.current !== gid) return
      sendingRef.current = false
      setSending(false)
      opLockRef.current = false
      setError(remoteErrorText(t, err, 'groupSendFailed'))
    })
  }
  const calledNames = calledIds.map(function (id) {
    const m = enabledMembers.find(function (x) { return x && x.id === id })
    return (m && (m.displayName || m.id)) || id
  })
  const doSubmit = function () {
    const text = draft
    const gid = groupId
    const seq = seqRef.current
    opLockRef.current = true
    setError('')
    doSend(buildSendPayload(text, gid), text, gid, seq)
  }
  const submit = function () {
    if (!canSend) return
    if (opLockRef.current || sendingRef.current) return
    // Unmentioned messages call every enabled local member: confirm before sending.
    if (autoRoute.callMode === 'all_unmentioned') {
      setPendingConfirm({ text: draft, calledIds: calledIds.slice(), calledNames: calledNames })
      return
    }
    doSubmit()
  }
  const confirmAllSend = function () {
    if (!canSend) return
    if (!pendingConfirm || opLockRef.current || sendingRef.current) return
    setPendingConfirm(null)
    doSubmit()
  }
  const cancelConfirmAll = function () {
    setPendingConfirm(null)
    try { if (taRef.current) taRef.current.focus() } catch (e) { /* ignore */ }
  }
  const selectMention = function (item) {
    if (!item || !mention) return
    const base = draftRef.current || ''
    const start = Math.max(0, Math.min(mention.start, base.length))
    const end = Math.max(start, Math.min(mention.end, base.length))
    const inserted = '@' + item.insert + ' '
    const next = base.slice(0, start) + inserted + base.slice(end)
    draftRef.current = next
    setDraftState(next)
    setMention(null)
    if (pendingConfirm) setPendingConfirm(null)
    if (error) setError('')
    const el = taRef.current
    try {
      if (el) {
        el.focus()
        const pos = start + inserted.length
        setTimeout(function () { try { if (el && el.isConnected) el.setSelectionRange(pos, pos) } catch (e) { /* ignore */ } }, 0)
      }
    } catch (e) { /* ignore */ }
  }
  const onKeyDown = function (e) {
    if (!e) return
    const native = e.nativeEvent || {}
    const composing = native.isComposing || e.keyCode === 229 || composingRef.current
    if (runningHere && e.key === 'Enter' && !e.shiftKey && !composing) {
      e.preventDefault?.()
      return
    }
    if (e.key === 'Escape' && pendingConfirm) {
      if (typeof e.preventDefault === 'function') e.preventDefault()
      cancelConfirmAll()
      return
    }
    if (!composing && !e.shiftKey && mention && mentionItems.length) {
      if (e.key === 'ArrowDown') {
        if (typeof e.preventDefault === 'function') e.preventDefault()
        setMention(Object.assign({}, mention, { index: (mentionActive + 1) % mentionItems.length }))
        return
      }
      if (e.key === 'ArrowUp') {
        if (typeof e.preventDefault === 'function') e.preventDefault()
        setMention(Object.assign({}, mention, { index: (mentionActive - 1 + mentionItems.length) % mentionItems.length }))
        return
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        if (typeof e.preventDefault === 'function') e.preventDefault()
        selectMention(mentionItems[mentionActive])
        return
      }
      if (e.key === 'Escape') {
        if (typeof e.preventDefault === 'function') e.preventDefault()
        setMention(null)
        return
      }
    }
    if (e.key !== 'Enter') return
    if (e.shiftKey) return
    if (composing) return
    if (typeof e.preventDefault === 'function') e.preventDefault()
    submit()
  }
  let hint
  if (overLimit) hint = h('span', { className: 'ec-over-limit', role: 'alert' }, t('groupTextTooLong', { max: GROUP_MAX_TEXT_CHARS }))
  else if (draft.length > 17000) hint = h('span', null, t('charCount', { n: draft.length }))
  else hint = null
  const sendTitle = sending ? t('sending') : t('send')
  return SharedComposerShell({
    t: t,
    wrapClassName: 'ec-composer-wrap ec-native-composer ec-group-composer',
    dataNative: 'group', media,
    // Sending without an explicit @member calls everyone enabled: confirm first.
    top: [
      pendingConfirm ? h('div', { className: 'ec-group-confirm-all', role: 'alertdialog', 'aria-label': t('groupConfirmAllLabel') },
        h('span', { className: 'ec-group-confirm-all-text' }, t('groupConfirmAllText', { names: pendingConfirm.calledNames.join('、') })),
        h('button', { type: 'button', className: 'ec-btn ec-btn--primary ec-group-confirm-all-send', disabled: !canSend, onClick: confirmAllSend }, t('groupConfirmAllSend')),
        h('button', { type: 'button', className: 'ec-btn ec-group-confirm-all-cancel', disabled: sending, onClick: cancelConfirmAll }, t('groupConfirmAllCancel'))) : null,
      props.compactNotice ? h('div', { className: 'ec-handoff-note ec-compact-notice', role: 'status' }, h('span', null, props.compactNotice)) : null,
      routeErrorText ? h('div', { className: 'ec-group-route-error', role: 'alert' }, routeErrorText) : null,
    ],
    error: error,
    showDismiss: true,
    onDismissError: function () { setError('') },
    draft: draft,
    textareaProps: {
      ref: taRef, value: draft,
      placeholder: runningHere ? t('groupRunningPlaceholder') : t('groupComposerPlaceholder'), 'aria-label': t('groupComposerPlaceholder'),
      'aria-autocomplete': mention && mentionItems.length ? 'list' : 'none',
      'aria-expanded': mention && mentionItems.length ? 'true' : 'false',
      'aria-controls': mention && mentionItems.length ? 'ec-group-mention-menu' : undefined,
      'aria-activedescendant': mention && mentionItems.length ? 'ec-group-mention-opt-' + mentionActive : undefined,
      disabled: !groupId,
      onChange: function (e) {
        const v = e && e.target ? e.target.value : ''
        draftRef.current = v
        setDraftState(v)
        if (pendingConfirm) setPendingConfirm(null)
        const caret = e && e.target && Number.isFinite(e.target.selectionStart) ? e.target.selectionStart : v.length
        const composingNow = composingRef.current || !!(e && e.nativeEvent && e.nativeEvent.isComposing)
        if (composingNow) setMention(null)
        else updateMentionFrom(v, caret)
        if (error) setError('')
      },
      onSelect: function (e) {
        const el = e && e.target
        if (!el || typeof el.value !== 'string') return
        const start = el.selectionStart
        const end = el.selectionEnd
        if (Number.isFinite(start) && Number.isFinite(end) && start !== end) { setMention(null); return }
        updateMentionFrom(el.value, Number.isFinite(end) ? end : el.value.length)
      },
      onBlur: function () { setMention(null) },
      onKeyDown: onKeyDown,
      onCompositionStart: function () { composingRef.current = true; setMention(null) },
      onCompositionEnd: function (e) {
        composingRef.current = false
        const el = (e && e.target) || taRef.current
        if (el && typeof el.value === 'string') {
          const caret = Number.isFinite(el.selectionStart) ? el.selectionStart : el.value.length
          updateMentionFrom(el.value, caret)
        }
      },
    },
    menu: mention && mentionItems.length ? h('div', { id: 'ec-group-mention-menu', className: 'ec-group-mention-menu', role: 'listbox', 'aria-label': t('groupMentionMenuLabel') },
      mentionItems.map(function (item, ii) {
        const active = ii === mentionActive
        return h('button', {
          key: item.key, id: 'ec-group-mention-opt-' + ii, type: 'button', role: 'option',
          'aria-selected': active ? 'true' : 'false',
          className: 'ec-group-mention-item' + (active ? ' ec-group-mention-item--active' : ''),
          onMouseDown: function (e) { if (e && typeof e.preventDefault === 'function') e.preventDefault() },
          onMouseEnter: function () { if (mention) setMention(Object.assign({}, mention, { index: ii })) },
          onClick: function () { selectMention(item) },
        }, h('span', { className: 'ec-group-mention-name' }, '@' + item.insert))
      })) : null,
    hint: hint,
    extraMenuItems: extraMenuItems,
    voiceActive: voiceActive,
    trailing: [
      h(EcVoiceButton, { t: t, sessionId: groupId, disabled: groupVoiceDisabled, available: props.voiceAvailable, transcribe: props.voiceTranscribe, onText: insertGroupVoiceText, onActiveChange: setVoiceActive }),
      runningHere ? h('button', {
        type: 'button', className: 'ec-stop-btn ec-native-primary', disabled: !!props.stopping,
        'aria-label': t('stop'), title: t(props.stopping ? 'stopping' : 'stop'), onClick: () => props.onStop(),
      }, EC_STOP_SVG) : h('button', { type: 'button', className: 'ec-send-btn ec-native-primary', title: sendTitle, 'aria-label': sendTitle, 'aria-busy': sending ? 'true' : undefined, disabled: !canSend, onClick: submit }, EC_SEND_SVG),
    ],
  })
}
