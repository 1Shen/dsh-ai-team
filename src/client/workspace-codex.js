import React from 'react'
import { SessionChip, WorkspaceShell, WorkspaceTopBar } from './navigation.js'
import { Avatar, EC_SEND_SVG, EC_STOP_SVG, MemberStatsDock, PanelStatusDot, Spinner, ToolGroup, formatCompactTokens, resizeNativeTextarea } from './primitives.js'
import { MarkdownContent } from './markdown.js'
import { codexDefaultEffort, codexEffortChoices, codexIsRunningSnapshot, codexModelDisplay, codexTurnMetrics, formatCodexPct, normalizeCodexModels, normalizeCodexQuota, sanitizeCodexErrorText } from './codex-model.js'
import { asDate, dayKeyOf, dayLabelOf, fmtClock, fmtNumber, fmtSecs, fmtTime, totalTokensOf } from './format.js'
import { SharedTurnBubble, SharedTurnStream, cleanGroupTurnPrompt, isGroupTurn, mergeStreamTurns } from './turn-stream.js'
import { CODEX_DEFAULT_MODEL, CODEX_DEFAULT_MODEL_LABEL, CODEX_DEFAULT_SANDBOX, CODEX_EFFORT_FALLBACK, CODEX_EFFORT_LABEL_KEYS, CODEX_MODELS_URL, CODEX_SANDBOX_LABEL_KEYS, CODEX_SANDBOX_MODES, MAX_MESSAGE_CHARS, STARTERS } from './i18n.js'
import { SharedComposerShell, buildCodegraphCommand, insertAtSelection, useAttachmentDraft } from './composer-shell.js'
import { EcVoiceButton } from './voice.js'
import { getJsonSameOrigin } from './api.js'
const h = React.createElement
const useRef = React.useRef
const useState = React.useState
const useEffect = React.useEffect
export function CodexHeader(props) {
  const t = props.t
  const running = props.runningHere === true
  return h(WorkspaceTopBar, {
    t: t, employee: 'codex', title: props.title || '', cwd: props.cwd || '',
    nameExtra: [], subExtra: h(SessionChip, { key: props.codexSessionId, t, id: props.codexSessionId }),
    statusPill: h(PanelStatusDot, { t: t, level: running ? 'busy' : props.status?.level || 'idle', labelKey: running ? 'codexRunning' : props.status?.key || 'codexIdle' }),
    actions: [],
  })
}

export function CodexTurnBlock(props) {
  const t = props.t
  const turn = props.turn || {}
  const status = typeof turn.status === 'string' ? turn.status : ''
  const running = status === 'running'
  const failed = status === 'failed'
  const cancelled = status === 'cancelled'
  const isGroup = isGroupTurn(turn)
  const userText = isGroup
    ? cleanGroupTurnPrompt(turn.user_text)
    : String(turn.user_text === null || turn.user_text === undefined ? '' : turn.user_text)
  const rawReply = turn.reply_text !== null && turn.reply_text !== undefined ? turn.reply_text : turn.response
  const replyText = String(rawReply === null || rawReply === undefined ? '' : rawReply)
  const startedAt = turn.created_at || turn.started_at
  const body = []
  const tools = Array.isArray(turn.timeline) ? turn.timeline.filter(function (x) { return x && x.kind === 'tool' }) : []
  if (tools.length) body.push(h(ToolGroup, { key: 'tools', tools: tools, turn: { status: status, started_at: startedAt, finished_at: turn.finished_at }, now: props.now, t: t }))
  if (typeof turn.thinkingText === 'string' && turn.thinkingText.trim()) {
    body.push(h('details', { key: 'thinking-text', className: 'ec-thinking-fold' },
      h('summary', { className: 'ec-sync-fold-btn' }, t('groupProcessThinking')),
      h('pre', { className: 'ec-sync-fold-body' }, turn.thinkingText.trim())))
  }
  if (replyText) body.push(h(MarkdownContent, {
    key: 'text', t, text: replyText, className: 'ec-reply-text',
    revealContext: props.sessionId ? { anchorId: props.sessionId } : null,
  }))
  if (running && !replyText && !tools.length) body.push(h('div', { key: 'thinking', className: 'ec-thinking' }, h(Spinner), h('span', null, t('codexThinking'))))
  if (failed || cancelled) {
    const msg = sanitizeCodexErrorText(turn.error) || (failed ? t('codexTurnErrorFallback') : t('cancelledNote'))
    body.push(h('div', { key: 'turnerr', className: 'ec-error-item', role: 'alert' },
      h('div', null, msg),
      !isGroup && userText && typeof props.onRetry === 'function'
        ? h('button', { type: 'button', className: 'ec-link', onClick: function () { props.onRetry(userText) } }, t('retrySend'))
        : null))
  }
  if (!running && !failed && !cancelled && !replyText) body.push(h('div', { key: 'empty', className: 'ec-note' }, t('codexEmptyReply')))
  const foot = []
  const stamp = turn.finished_at || startedAt
  if (stamp) { const clock = fmtClock(stamp); if (clock) foot.push(clock) }
  let durSec = null
  if ((!running || !asDate(startedAt)) && Number.isFinite(turn.duration_seconds) && turn.duration_seconds >= 0) durSec = turn.duration_seconds
  else {
    const a = asDate(startedAt)
    const b = turn.finished_at ? asDate(turn.finished_at) : (running ? new Date(typeof props.now === 'number' ? props.now : Date.now()) : null)
    if (a && b) durSec = Math.max(0, (b.getTime() - a.getTime()) / 1000)
  }
  if (durSec !== null) foot.push(t('duration') + ' ' + fmtSecs(durSec))
  const toks = totalTokensOf(turn.usage)
  if (toks !== null) foot.push(t('tokens', { n: fmtNumber(toks) }))
  if (turn.model) foot.push(String(turn.model))
  if (turn.effort) foot.push(t('codexEffortTag', { level: String(turn.effort) }))
  if (turn.sandbox) foot.push(String(turn.sandbox))
  if (foot.length) body.push(h('div', { key: 'foot', className: 'ec-foot' }, foot.join(' · ')))
  return SharedTurnBubble({
    attachments: turn.attachments,
    userContent: isGroup ? [h('span', { key: 'tag', className: 'ec-source-tag' }, '群聊'), userText] : userText,
    assistantClassName: 'ec-assistant ec-codex-assistant',
    turnStatus: status || undefined,
    avatarKind: 'codex',
    avatarAlt: 'ChatGPT',
    assistantBodyClassName: 'ec-assistant-body ec-codex-turn-body',
    children: body,
  })
}

export function CodexEmpty(props) {
  const t = props.t
  return h('div', { className: 'ec-empty' },
    h(Avatar, { kind: 'codex', size: 64, alt: 'ChatGPT' }),
    h('div', { className: 'ec-empty-title' }, t('codexEmptyTitle')),
    h('div', { className: 'ec-empty-hint' }, t('codexEmptyHint')),
    h('div', { className: 'ec-starters' }, STARTERS.map(function (key) {
      return h('button', {
        key: key, type: 'button', className: 'ec-starter',
        onClick: function () { if (typeof props.onPickStarter === 'function') props.onPickStarter(t(key)) },
      }, t(key))
    })))
}

export function CodexStatsDock(props) {
  const t = props.t
  const m = props.metrics || { hasAny: false, input: null, cached: null, cacheWrite: null, output: null, reasoning: null }
  const quota = props.quota || null
  const pills = []
  if (m.hasAny) {
    const addStat = function (key, labelKey, value) {
      if (value === null || value === undefined) return
      pills.push(h('span', {
        key: 'stat-' + key, className: 'ec-stat-pill ec-codex-stat',
        title: t(labelKey) + ' · ' + fmtNumber(value), 'data-codex-stat': key,
      },
        h('span', { className: 'ec-codex-stat-label' }, t(labelKey)),
        h('span', { className: 'ec-codex-stat-val' }, formatCompactTokens(value))))
    }
    addStat('input', 'codexUsageInput', m.input)
    addStat('cached', 'codexUsageCached', m.cached)
    addStat('cacheWrite', 'codexUsageCacheWrite', m.cacheWrite)
    addStat('output', 'codexUsageOutput', m.output)
    addStat('reasoning', 'codexUsageReasoning', m.reasoning)
  } else {
    pills.push(h('span', { key: 'stat-none', className: 'ec-stat-pill ec-codex-stat ec-codex-stat--empty' }, t('codexUsageNone')))
  }
  let quotaText = t('codexQuotaUnknown')
  let quotaTitle = t('codexQuotaUnknown')
  let quotaEmpty = false
  if (quota && quota.ok) {
    const bits = []
    if (quota.fiveH && quota.fiveH.remainingPct !== null) bits.push(t('codexQuotaFiveShort', { pct: formatCodexPct(quota.fiveH.remainingPct) }))
    if (quota.weekly && quota.weekly.remainingPct !== null) bits.push(t('codexQuotaWeeklyShort', { pct: formatCodexPct(quota.weekly.remainingPct) }))
    if (bits.length) {
      quotaText = bits.join(' · ')
      quotaTitle = quotaText
      const fiveReset = quota.fiveH && quota.fiveH.resetsAt ? fmtTime(quota.fiveH.resetsAt) : ''
      const weekReset = quota.weekly && quota.weekly.resetsAt ? fmtTime(quota.weekly.resetsAt) : ''
      if (fiveReset || weekReset) quotaTitle += ' · ' + t('codexQuotaResetsShort', { five: fiveReset || '—', weekly: weekReset || '—' })
      if (quota.stale) quotaTitle += ' · ' + t('codexQuotaStale')
      quotaEmpty = quota.available === false
    } else {
      quotaText = t('codexQuotaEmpty')
      quotaTitle = t('codexQuotaEmpty')
      quotaEmpty = true
    }
  }
  pills.push(h('span', {
    key: 'stat-quota', className: 'ec-stat-pill ec-codex-quota-pill' + (quotaEmpty ? ' ec-codex-quota-pill--empty' : ''),
    title: quotaTitle, 'data-codex-stat': 'quota',
  },
    h('span', { className: 'ec-codex-quota-label' }, t('codexQuotaLabel')),
    h('span', { className: 'ec-codex-quota-val' }, quotaText)))
  return MemberStatsDock({ className: 'ec-codex-dock', pills: pills })
}

export function CodexComposer(props) {
  const t = props.t
  const draft = typeof props.draft === 'string' ? props.draft : ''
  const taRef = useRef(null)
  const composingRef = useRef(false)
  const voicePair = useState(false)
  const voiceActive = voicePair[0]
  const setVoiceActive = voicePair[1]
  const overLimit = draft.length > MAX_MESSAGE_CHARS
  const hasSession = !!props.sessionId
  const runningHere = !!props.runningHere
  const sending = !!props.sending
  const awaitingHere = !!props.awaitingHere
  const stopping = !!props.stopping
  const media = useAttachmentDraft('codex-' + props.sessionId)
  const canSend = hasSession && !runningHere && !sending && !awaitingHere && !stopping && !overLimit && !media.pending && (draft.trim().length > 0 || media.list.length > 0)
  useEffect(function () {
    resizeNativeTextarea(taRef.current, draft)
  }, [draft])
  const submit = function () {
    if (!canSend) return
    if (typeof props.onSend !== 'function') return
    if (media.list.length) {
      const payload = { text: draft, model: props.model || '', effort: props.effort || '', sandbox: props.sandbox || CODEX_DEFAULT_SANDBOX, attachments: media.list }
      Promise.resolve(props.onSend(payload)).then(ok => { if (ok) media.clear() })
      return
    }
    props.onSend({ text: draft, model: props.model || '', effort: props.effort || '', sandbox: props.sandbox || CODEX_DEFAULT_SANDBOX })
  }
  const onKeyDown = function (e) {
    if (!e || e.key !== 'Enter') return
    if (e.shiftKey) return
    const native = e.nativeEvent || {}
    if (native.isComposing || e.keyCode === 229 || composingRef.current) return
    if (typeof e.preventDefault === 'function') e.preventDefault()
    submit()
  }
  const insertVoiceText = text => insertAtSelection(taRef.current, draft, text, props.setDraft)
  const models = Array.isArray(props.models) ? props.models : []
  const effortOptions = Array.isArray(props.effortOptions) && props.effortOptions.length ? props.effortOptions : CODEX_EFFORT_FALLBACK
  const errorText = props.error || props.modelsError || ''
  const showDismiss = !!(props.error && typeof props.onDismissError === 'function')
  let hint = null
  if (overLimit) hint = h('span', { className: 'ec-over-limit', role: 'alert' }, t('tooLong'))
  else if (draft.length > 27000) hint = h('span', null, t('charCount', { n: draft.length }))
  else if (props.sandboxHint === true) hint = h('span', { className: 'ec-codex-sandbox-hint', role: 'status' }, t('codexSandboxHint'))
  const modelOptions = []
  const modelOptionSeen = {}
  const pushModelOption = function (slug, label) {
    if (!slug || modelOptionSeen[slug]) return
    modelOptionSeen[slug] = true
    modelOptions.push(h('option', { key: 'm-' + slug, value: slug }, label || codexModelDisplay(models, slug)))
  }
  // v22 polish: always offer the built-in default model by slug with a
  // friendly label, even when /api/codex/models does not list that slug.
  // The empty-value "默认模型" option below stays available for "let the
  // backend pick its fallback".
  if (!models.some(function (m) { return m && m.slug === CODEX_DEFAULT_MODEL })) {
    pushModelOption(CODEX_DEFAULT_MODEL, CODEX_DEFAULT_MODEL_LABEL)
  }
  models.forEach(function (m) {
    if (m && m.slug) pushModelOption(m.slug, codexModelDisplay(models, m.slug))
  })
  if (props.model) pushModelOption(props.model)
  const effortSelectOptions = effortOptions.map(function (lv) {
    return h('option', { key: 'e-' + lv, value: lv }, t(CODEX_EFFORT_LABEL_KEYS[lv] || 'codexEffortMedium'))
  })
  const sandboxSelectOptions = CODEX_SANDBOX_MODES.map(function (sb) {
    return h('option', { key: 's-' + sb, value: sb }, t(CODEX_SANDBOX_LABEL_KEYS[sb] || 'codexSandboxWorkspaceWrite'))
  })
  const voiceDisabled = !hasSession || sending || awaitingHere || stopping
  return SharedComposerShell({
    t: t,
    wrapClassName: 'ec-composer-wrap ec-native-composer ec-codex-composer',
    dataNative: 'codex', media,
    commandItems: hasSession ? [buildCodegraphCommand({ t, available: props.codegraphAvailable, busy: props.codegraphBusy, disabled: !hasSession, onRun: props.onCodegraphSync })] : [],
    error: errorText,
    showDismiss: showDismiss,
    onDismissError: props.onDismissError,
    draft: draft,
    textareaProps: {
      ref: taRef,
      value: draft,
      placeholder: runningHere ? t('codexPlaceholderBusy') : t('codexComposerPlaceholder'),
      disabled: !hasSession,
      'aria-label': t('codexComposerPlaceholder'),
      onChange: function (e) { if (typeof props.setDraft === 'function') props.setDraft(e && e.target ? e.target.value : '') },
      onKeyDown: onKeyDown,
      onCompositionStart: function () { composingRef.current = true },
      onCompositionEnd: function () { composingRef.current = false },
    },
    hint: hint,
    voiceActive: voiceActive,
    trailing: [
      h('span', { className: 'ec-native-model ec-codex-seat' },
        h('select', {
          className: 'ec-model-select ec-native-model-select ec-codex-model-select',
          value: props.model || '',
          'aria-label': t('modelLabel'),
          title: t('modelLabel'),
          disabled: !hasSession || sending,
          onChange: function (e) { if (typeof props.onModelChange === 'function') props.onModelChange(e && e.target ? e.target.value : '') },
        },
          h('option', { key: '__default', value: '' }, t('codexModelDefault')),
          modelOptions),
        h('select', {
          className: 'ec-model-select ec-codex-effort-select',
          value: props.effort || codexDefaultEffort(models, props.model || '', ''),
          'aria-label': t('codexEffortLabel'),
          title: t('codexEffortLabel'),
          disabled: !hasSession || sending,
          onChange: function (e) { if (typeof props.onEffortChange === 'function') props.onEffortChange(e && e.target ? e.target.value : '') },
        }, effortSelectOptions),
        h('select', {
          className: 'ec-model-select ec-codex-sandbox-select',
          value: props.sandbox || CODEX_DEFAULT_SANDBOX,
          'aria-label': t('codexSandboxLabel'),
          title: t('codexSandboxLabel'),
          disabled: !hasSession || sending,
          onChange: function (e) { if (typeof props.onSandboxChange === 'function') props.onSandboxChange(e && e.target ? e.target.value : '') },
        }, sandboxSelectOptions)),
      h(EcVoiceButton, { t: t, sessionId: props.sessionId, disabled: voiceDisabled, available: props.voiceAvailable, transcribe: props.voiceTranscribe, onText: insertVoiceText, onActiveChange: setVoiceActive }),
      runningHere
        ? h('button', {
          type: 'button', className: 'ec-stop-btn ec-native-primary',
          title: stopping ? t('stopping') : t('stop'), 'aria-label': stopping ? t('stopping') : t('stop'),
          disabled: stopping, onClick: function () { if (typeof props.onStop === 'function') props.onStop() },
        }, EC_STOP_SVG)
        : h('button', {
          type: 'button', className: 'ec-send-btn ec-native-primary',
          title: sending ? t('sending') : t('send'), 'aria-label': sending ? t('sending') : t('send'),
          'aria-busy': (sending || awaitingHere) ? 'true' : undefined,
          disabled: !canSend, onClick: submit,
        }, EC_SEND_SVG),
    ],
    dock: h(CodexStatsDock, { t: t, metrics: props.metrics, quota: props.quota }),
  })
}

export function CodexStream(props) {
  const t = props.t
  const data = props.data
  const turns = mergeStreamTurns(props.turns, data && data.group_turns)
  const awaiting = props.awaiting || null
  const inner = []
  if (data && props.error) {
    inner.push(h('div', { key: 'refresh-err', className: 'ec-errorbar', role: 'alert' },
      h('span', null, t('codexRefreshFailed')),
      h('button', { type: 'button', className: 'ec-link', onClick: props.onReload }, t('retry'))))
  }
  if (!data && props.loading) {
    inner.push(h('div', { key: 'sk', className: 'ec-skeleton', role: 'status' },
      h('div', { className: 'ec-skel ec-skel--title' }),
      h('div', { className: 'ec-skel ec-skel--bubble' }),
      h('div', { className: 'ec-note' }, t('codexLoadingThread'))))
  }
  if (!data && !props.loading && props.error) {
    inner.push(h('div', { key: 'load-err', className: 'ec-empty', role: 'alert' },
      h('div', { className: 'ec-empty-title' }, t('codexLoadFailed', { msg: props.error })),
      h('button', { type: 'button', className: 'ec-btn', onClick: props.onReload }, t('retry'))))
  }
  if (data) {
    if (turns.length) {
      let prevDay = null
      turns.forEach(function (turn, idx) {
        const stamp = turn && (turn.created_at || turn.started_at)
        const dk = dayKeyOf(stamp)
        const label = dayLabelOf(stamp, t)
        if (label && dk !== prevDay) {
          inner.push(h('div', { key: 'day-' + idx, className: 'ec-day' }, label))
          prevDay = dk
        }
        inner.push(h(CodexTurnBlock, {
          key: (turn && (turn.id || turn.turn_id)) || ('cturn-' + idx), t: t, turn: turn, sessionId: props.sessionId, now: props.now, onRetry: props.onRetry,
        }))
      })
    } else if (!awaiting) {
      inner.push(h(CodexEmpty, { key: 'empty', t: t, onPickStarter: props.onPickStarter }))
    }
    if (awaiting) {
      inner.push(h(React.Fragment, { key: 'awaiting' },
        h('div', { className: 'ec-user-row' }, h('div', { className: 'ec-user-bubble' }, String(awaiting.text || ''))),
        h('div', { className: 'ec-awaiting' }, h(Spinner), h('span', null, t('codexAwaiting')))))
    }
  }
  return SharedTurnStream({
    t: t,
    mode: 'always',
    wrapClassName: 'ec-stream-wrap',
    streamClassName: 'ec-stream ec-codex-stream',
    innerClassName: 'ec-stream-inner',
    streamRole: 'log',
    streamAriaLabel: t('codexStreamLabel'),
    followDeps: [props.sessionId, turns.length, awaiting && awaiting.text, props.loading, props.scrollReset],
    children: inner,
  })
}

export function CodexWorkspace(props) {
  const t = props.t
  const data = props.data || null
  const turns = data && Array.isArray(data.turns) ? data.turns : []
  const runningHere = !!(props.runningHere || codexIsRunningSnapshot(data))
  const modelsPair = useState({ data: [], error: '', loading: true })
  const modelsState = modelsPair[0]
  const setModelsState = modelsPair[1]
  useEffect(function () {
    let alive = true
    setModelsState(function (prev) { return { data: prev.data, error: '', loading: true } })
    Promise.resolve().then(function () { return getJsonSameOrigin(CODEX_MODELS_URL) }).then(function (json) {
      if (alive) setModelsState({ data: normalizeCodexModels(json), error: '', loading: false })
    }, function (err) {
      if (!alive) return
      const msg = sanitizeCodexErrorText(err && (err.serverMessage || err.message))
      setModelsState(function (prev) { return { data: prev.data, error: msg || t('codexModelsFailed'), loading: false } })
    })
    return function () { alive = false }
  }, [props.sessionId])
  const models = Array.isArray(props.models) ? props.models : modelsState.data
  const modelsError = props.modelsError !== undefined ? props.modelsError : (modelsState.error || '')
  const modelPair = useState('')
  const modelChoice = modelPair[0]
  const setModelChoice = modelPair[1]
  const modelTouchedPair = useState(false)
  const modelTouched = modelTouchedPair[0]
  const setModelTouched = modelTouchedPair[1]
  const effortPair = useState('')
  const effortChoice = effortPair[0]
  const setEffortChoice = effortPair[1]
  const effortTouchedPair = useState(false)
  const effortTouched = effortTouchedPair[0]
  const setEffortTouched = effortTouchedPair[1]
  const sandboxPair = useState('')
  const sandboxChoice = sandboxPair[0]
  const setSandboxChoice = sandboxPair[1]
  useEffect(function () {
    setModelChoice(''); setModelTouched(false); setEffortChoice(''); setEffortTouched(false); setSandboxChoice('')
  }, [props.sessionId])
  const snapshotModel = data && typeof data.model === 'string' ? data.model : ''
  useEffect(function () {
    if (modelTouched) return
    setModelChoice(function (prev) { return prev === snapshotModel ? prev : snapshotModel })
  }, [snapshotModel, modelTouched])
  // v22 polish: when the snapshot has no model yet (fresh ChatGPT thread)
  // default to gpt-6.3-astra; an explicit empty "默认模型" choice still
  // lets the backend pick its own fallback.
  const selectedModel = modelTouched ? modelChoice : (modelChoice || snapshotModel || CODEX_DEFAULT_MODEL)
  const effortOptions = codexEffortChoices(models, selectedModel)
  const snapshotEffort = data && typeof data.effort === 'string' ? data.effort : ''
  const selectedEffort = effortTouched && effortChoice && effortOptions.indexOf(effortChoice) !== -1
    ? effortChoice
    : codexDefaultEffort(models, selectedModel, snapshotEffort)
  const snapshotSandbox = data && typeof data.sandbox === 'string' && CODEX_SANDBOX_MODES.indexOf(data.sandbox) !== -1 ? data.sandbox : ''
  const selectedSandbox = sandboxChoice || snapshotSandbox || CODEX_DEFAULT_SANDBOX
  const sandboxHint = selectedSandbox !== (snapshotSandbox || CODEX_DEFAULT_SANDBOX)
  const onModelChange = function (v) {
    setModelTouched(true); setModelChoice(String(v || ''))
    setEffortTouched(false); setEffortChoice('')
  }
  const onEffortChange = function (v) { setEffortTouched(true); setEffortChoice(String(v || '')) }
  const onSandboxChange = function (v) {
    const next = String(v || '')
    setSandboxChoice(next)
    if (next && typeof props.onSaveSandbox === 'function') props.onSaveSandbox(next)
  }
  const metrics = codexTurnMetrics(turns)
  const quota = normalizeCodexQuota(props.quota)
  const session = props.session || null
  const title = session ? (session.displayTitle || session.title || '') : ''
  const cwd = (session && session.cwd) || ''
  return h(WorkspaceShell, {
    t: t,
    className: 'ec-codex',
    notice: props.notice,
    topbar: props.hideTopbar ? null : h(CodexHeader, {
      status: props.status,
      t, title, cwd, runningHere, codexSessionId: data && data.session_id,
    }),
  },
    props.actionError
      ? h('div', { key: 'action-err', className: 'ec-errorbar', role: 'alert', style: { margin: '8px 16px 0' } }, h('span', null, props.actionError))
      : null,
    h(CodexStream, {
      key: 'stream', t: t, data: data, turns: turns, sessionId: props.sessionId,
      loading: props.snapLoading, error: props.snapError, onReload: props.onReload,
      awaiting: props.awaitingHere ? { text: props.awaitingText || '' } : null,
      now: props.now, onRetry: props.onRetryTurn, onPickStarter: props.onPickStarter,
      scrollReset: props.scrollReset,
    }),
    h(CodexComposer, {
      codegraphAvailable: props.codegraphAvailable, codegraphBusy: props.codegraphBusy, onCodegraphSync: props.onCodegraphSync,
      key: 'composer', t: t, sessionId: props.sessionId, draft: props.draft, setDraft: props.setDraft,
      models: models, modelsError: modelsError,
      model: selectedModel, effort: selectedEffort, effortOptions: effortOptions, sandbox: selectedSandbox,
      sandboxHint: sandboxHint, onModelChange: onModelChange, onEffortChange: onEffortChange, onSandboxChange: onSandboxChange,
      runningHere: runningHere, sending: props.sendingHere === true, awaitingHere: props.awaitingHere === true,
      stopping: props.stoppingHere === true, error: props.composerError || '',
      onDismissError: props.onDismissError, onSend: props.onSend, onStop: props.onStop,
      metrics: metrics, quota: quota, voiceTranscribe: props.voiceTranscribe, voiceAvailable: props.voiceAvailable,
    }))
}
