import React from 'react'
import { MAX_MESSAGE_CHARS, MODEL_OPTIONS } from './i18n.js'
import { SharedComposerShell, buildCodegraphCommand, buildGeminiCompactCommand, insertAtSelection, useAttachmentDraft } from './composer-shell.js'
import { EC_SEND_SVG, EC_STOP_SVG, GeminiStatsDock, geminiComposerMetrics, resizeNativeTextarea } from './primitives.js'
import { EcVoiceButton } from './voice.js'
import { BusyBanner, ChatHeader, WorkspaceShell } from './navigation.js'
import { MessageStream } from './turn-stream.js'
const useRef = React.useRef
const useState = React.useState
const useEffect = React.useEffect
const h = React.createElement
export const DEEPSEEK_MODEL_SEP = '\u0001'

export function ComposerBox(props) {
  const t = props.t
  const draft = typeof props.draft === 'string' ? props.draft : ''
  const taRef = useRef(null)
  const composingRef = useRef(false)
  const voiceActivePair = useState(false)
  const voiceActive = voiceActivePair[0]
  const setVoiceActive = voiceActivePair[1]
  const overLimit = draft.length > MAX_MESSAGE_CHARS
  const hasSession = !!props.sessionId
  const runningHere = !!props.runningHere
  const busyOther = !!props.busyOther
  const sending = !!props.sending
  const awaitingHere = !!props.awaitingHere
  const stopping = !!props.stopping
  const media = useAttachmentDraft('gemini-' + props.sessionId)
  const canSend = hasSession && !runningHere && !busyOther && !sending && !awaitingHere && !overLimit && !media.pending && (draft.trim().length > 0 || media.list.length > 0)
  useEffect(function () {
    resizeNativeTextarea(taRef.current, draft)
  }, [draft])
  const focusTick = props.focusTick || 0
  useEffect(function () {
    if (!focusTick) return
    if (taRef.current) { try { taRef.current.focus() } catch (e) { /* ignore */ } }
  }, [focusTick])
  const submit = function () {
    if (!canSend) return
    if (!media.list.length) return props.onSend()
    Promise.resolve(props.onSend(media.list)).then(ok => { if (ok) media.clear() })
  }
  const onKeyDown = function (e) {
    if (e.key !== 'Enter') return
    if (e.shiftKey) return
    const native = e.nativeEvent || {}
    if (native.isComposing || e.keyCode === 229 || composingRef.current) return
    e.preventDefault()
    submit()
  }
  const placeholder = !hasSession ? t('placeholderNoSession') : (busyOther ? t('placeholderBusy') : t('geminiComposerPlaceholder'))
  let hint
  if (overLimit) hint = h('span', { className: 'ec-over-limit', role: 'alert' }, t('tooLong'))
  else if (draft.length > 27000) hint = h('span', null, t('charCount', { n: draft.length }))
  else hint = busyOther ? h('span', null, t('busySendDisabled')) : null
  const metrics = geminiComposerMetrics(props.data)
  const commandItems = hasSession ? [buildGeminiCompactCommand({
    t: t,
    binding: props.geminiBinding || (props.data && props.data.binding ? {
      bound: !!props.data.binding.conversation_id,
      contextTokens: props.data.binding.context_tokens,
      compacting: props.data.compacting === true,
    } : null),
    compacting: props.geminiCompacting,
    disabled: runningHere || busyOther || sending || awaitingHere || stopping,
    onCompact: props.onCompactGemini,
  }), buildCodegraphCommand({ t, available: props.codegraphAvailable, busy: props.codegraphBusy, disabled: !hasSession, onRun: props.onCodegraphSync })] : []
  const insertVoiceText = text => insertAtSelection(taRef.current, draft, text, props.setDraft)
  const voiceDisabled = !hasSession || sending || busyOther || awaitingHere || stopping
  const modelSeat = h('span', { className: 'ec-native-model' },
    h('select', {
      id: 'ec-model-select', className: 'ec-model-select ec-native-model-select', value: props.model,
      'aria-label': t('modelLabel'), disabled: !hasSession,
      onChange: function (e) { props.setModel(e.target.value) },
    }, MODEL_OPTIONS.map(function (m) { return h('option', { key: m.id, value: m.id }, m.label) })),
    h('span', { className: 'ec-native-model-chevron', 'aria-hidden': true }, h('svg', { viewBox: '0 0 12 12', width: 12, height: 12, fill: 'none' }, h('path', { d: 'M3 4.5L6 7.5L9 4.5', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }))))
  return SharedComposerShell({
    t: t,
    wrapClassName: 'ec-composer-wrap ec-native-composer',
    dataNative: 'gemini', media,
    error: props.error,
    showDismiss: true,
    onDismissError: props.onDismissError,
    draft: draft,
    textareaProps: {
      ref: taRef,
      value: draft,
      placeholder: placeholder,
      disabled: !hasSession,
      'aria-label': t('geminiComposerPlaceholder'),
      onChange: function (e) { props.setDraft(e.target.value) },
      onKeyDown: onKeyDown,
      onCompositionStart: function () { composingRef.current = true },
      onCompositionEnd: function () { composingRef.current = false },
    },
    hint: hint,
    commandItems: commandItems,
    voiceActive: voiceActive,
    trailing: [
      modelSeat,
      h(EcVoiceButton, { t: t, sessionId: props.sessionId, disabled: voiceDisabled, available: props.voiceAvailable, transcribe: props.voiceTranscribe, onText: insertVoiceText, onActiveChange: setVoiceActive }),
      runningHere
        ? h('button', { type: 'button', className: 'ec-stop-btn ec-native-primary', title: stopping ? t('stopping') : t('stop'), 'aria-label': stopping ? t('stopping') : t('stop'), disabled: stopping, onClick: props.onStop }, EC_STOP_SVG)
        : h('button', { type: 'button', className: 'ec-send-btn ec-native-primary', title: t('send'), 'aria-label': t('send'), 'aria-busy': (sending || awaitingHere) ? 'true' : undefined, disabled: !canSend, onClick: submit }, EC_SEND_SVG),
    ],
    dock: h(GeminiStatsDock, { t: t, metrics: metrics, data: props.data }),
  })
}
export function GeminiWorkspace(props) {
  const t = props.t
  const data = props.data
  const turns = data && Array.isArray(data.turns) ? data.turns : []
  const cwd = (data && data.session && data.session.cwd) || (props.session && props.session.cwd) || ''
  return h(WorkspaceShell, {
    t: t,
    className: 'ec-gem',
    notice: props.notice,
    topbar: props.hideTopbar ? null : h(ChatHeader, {
      t: t, data: data, status: data && data.status, binding: data && data.binding, session: props.session,
      cwd,
    }),
  },
    props.busyOther
      ? h(BusyBanner, { t: t, title: props.busyTitle, canGo: props.occupiedVisible, onGo: props.onGoOccupied })
      : null,
    props.actionError
      ? h('div', { className: 'ec-errorbar', style: { margin: '8px 16px 0' }, role: 'alert' }, h('span', null, props.actionError))
      : null,
    h(MessageStream, {
      t: t, data: data, turns: turns, sessionId: props.sessionId,
      loading: props.snapLoading, error: props.snapError, onReload: props.onReload,
      awaitingHere: props.awaitingHere, now: props.now, onRetryTurn: props.onRetryTurn,
      onPickStarter: props.onPickStarter, scrollReset: props.scrollReset,
      onHandoffToDeepSeek: props.onHandoffToDeepSeek,
    }),
    h(ComposerBox, {
      codegraphAvailable: props.codegraphAvailable, codegraphBusy: props.codegraphBusy, onCodegraphSync: props.onCodegraphSync,
      t: t, sessionId: props.sessionId, draft: props.draft, setDraft: props.setDraft,
      model: props.model, setModel: props.setModel, runningHere: props.runningHere,
      busyOther: props.busyOther, sending: props.sendingHere, awaitingHere: props.awaitingHere,
      stopping: props.stoppingHere, error: props.composerError, onDismissError: props.onDismissError,
      onSend: props.onSend, onStop: props.onStop, focusTick: props.focusTick,
      geminiBinding: props.geminiBinding, geminiCompacting: props.geminiCompacting, onCompactGemini: props.onCompactGemini,
      data: props.data, voiceTranscribe: props.voiceTranscribe, voiceAvailable: props.voiceAvailable,
    }))
}
