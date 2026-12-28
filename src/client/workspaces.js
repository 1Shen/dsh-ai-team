import React from 'react'
const h = React.createElement
const useState = React.useState
const useEffect = React.useEffect
const useRef = React.useRef
import { CODEX_DEFAULT_MODEL, CODEX_DEFAULT_MODEL_LABEL, CODEX_DEFAULT_SANDBOX, CODEX_EFFORT_FALLBACK, CODEX_EFFORT_LABEL_KEYS, CODEX_EFFORT_VALUES, CODEX_MODELS_URL, CODEX_POLL_RUNNING_MS, CODEX_QUOTA_POLL_MS, CODEX_QUOTA_URL, CODEX_SANDBOX_LABEL_KEYS, CODEX_SANDBOX_MODES, CODEX_SNAPSHOT_URL, MAX_MESSAGE_CHARS, MODEL_OPTIONS, REMOTE_ACTIVE_STATES, STARTERS } from './i18n.js'
import { asDate, baseName, copyText, dayKeyOf, dayLabelOf, fmtClock, fmtNumber, fmtSecs, fmtTime, formatRemoteCountdown, getJsonSameOrigin, modelLabel, remoteCodeRemainingMs, remoteLastTask, remoteRemainingMinutes, remoteSnippet, remoteStateKey, remoteTypeKey, shortId, totalTokensOf, useNow } from './api.js'
import { Avatar, CollapsibleText, EC_SEND_SVG, EC_STOP_SVG, EcErrorBoundary, GeminiStatsDock, MemberStatsDock, PanelStatusDot, Spinner, ToolGroup, formatCompactTokens, geminiComposerMetrics, resizeNativeTextarea } from './primitives.js'
import { BusyBanner, ChatHeader, WorkspaceShell, WorkspaceTopBar } from './navigation.js'
import { GroupProcessPanel, MessageStream, SharedTurnBubble, SharedTurnStream, privateTurns } from './turn-stream.js'
import { SharedComposerShell, useAttachmentDraft } from './composer-shell.js'
import { EcVoiceButton } from './voice.js'
import { RemoteRecordsDrawer } from './drawers.js'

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
  const insertVoiceText = function (text) {
    if (typeof text !== 'string' || !text) return
    const el = taRef.current
    let start = draft.length
    let end = draft.length
    try { if (el && Number.isFinite(el.selectionStart) && Number.isFinite(el.selectionEnd)) { start = el.selectionStart; end = el.selectionEnd } } catch (e) { /* use end */ }
    if (start < 0 || start > draft.length) start = draft.length
    if (end < start || end > draft.length) end = start
    const next = draft.slice(0, start) + text + draft.slice(end)
    props.setDraft(next)
    try { if (el) { el.focus(); const pos = start + text.length; setTimeout(function () { try { if (el && el.isConnected) el.setSelectionRange(pos, pos) } catch (e) { /* ignore */ } }, 0) } } catch (e) { /* ignore */ }
  }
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
    dataNative: 'gemini', media, insertText: insertVoiceText,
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
    voiceActive: voiceActive,
    trailing: [
      modelSeat,
      h(EcVoiceButton, { t: t, sessionId: props.sessionId, disabled: voiceDisabled, available: props.voiceAvailable, transcribe: props.voiceTranscribe, onText: insertVoiceText, onActiveChange: setVoiceActive }),
      runningHere
        ? h('button', { type: 'button', className: 'ec-stop-btn ec-native-primary', title: stopping ? t('stopping') : t('stop'), 'aria-label': stopping ? t('stopping') : t('stop'), disabled: stopping, onClick: props.onStop }, EC_STOP_SVG)
        : h('button', { type: 'button', className: 'ec-send-btn ec-native-primary', title: t('send'), 'aria-label': t('send'), 'aria-busy': (sending || awaitingHere) ? 'true' : undefined, disabled: !canSend, onClick: submit }, EC_SEND_SVG),
    ],
    dock: h(GeminiStatsDock, { t: t, metrics: metrics }),
  })
}

export function normalizeCodexModels(json) {
  const list = json && Array.isArray(json.models) ? json.models : []
  const out = []
  const seen = {}
  for (let i = 0; i < list.length; i++) {
    const m = list[i]
    if (!m || typeof m.slug !== 'string' || !m.slug.trim()) continue
    const slug = m.slug.trim()
    if (seen[slug]) continue
    seen[slug] = true
    const levels = []
    const rawLevels = Array.isArray(m.supported_reasoning_levels) ? m.supported_reasoning_levels : []
    for (let j = 0; j < rawLevels.length; j++) {
      const lv = typeof rawLevels[j] === 'string' ? rawLevels[j].trim() : ''
      if (lv && levels.indexOf(lv) === -1) levels.push(lv)
    }
    out.push({
      slug: slug,
      display_name: typeof m.display_name === 'string' && m.display_name.trim() ? m.display_name.trim() : slug,
      default_reasoning_level: typeof m.default_reasoning_level === 'string' ? m.default_reasoning_level : '',
      supported_reasoning_levels: levels,
    })
  }
  return out
}

export function codexEffortChoices(models, modelSlug) {
  const list = Array.isArray(models) ? models : []
  let supported = []
  for (let i = 0; i < list.length; i++) {
    const m = list[i]
    if (!m || m.slug !== modelSlug) continue
    supported = Array.isArray(m.supported_reasoning_levels) ? m.supported_reasoning_levels : []
    break
  }
  const out = []
  for (let i = 0; i < supported.length; i++) {
    const lv = typeof supported[i] === 'string' ? supported[i].trim() : ''
    if (CODEX_EFFORT_VALUES.indexOf(lv) !== -1 && out.indexOf(lv) === -1) out.push(lv)
  }
  return out.length ? out : CODEX_EFFORT_FALLBACK.slice()
}

export function codexDefaultEffort(models, modelSlug, snapshotEffort) {
  const levels = codexEffortChoices(models, modelSlug)
  if (snapshotEffort && levels.indexOf(snapshotEffort) !== -1) return snapshotEffort
  const list = Array.isArray(models) ? models : []
  for (let i = 0; i < list.length; i++) {
    const m = list[i]
    if (m && m.slug === modelSlug && m.default_reasoning_level && levels.indexOf(m.default_reasoning_level) !== -1) return m.default_reasoning_level
  }
  return levels.indexOf('medium') !== -1 ? 'medium' : (levels[0] || 'medium')
}

export function codexModelDisplay(models, slug) {
  // v22 polish: the built-in default model always shows its friendly name
  // (even if the API omits the slug or returns it without a display name).
  if (slug === CODEX_DEFAULT_MODEL) return CODEX_DEFAULT_MODEL_LABEL
  const list = Array.isArray(models) ? models : []
  for (let i = 0; i < list.length; i++) {
    const m = list[i]
    if (m && m.slug === slug) return m.display_name || m.slug
  }
  return String(slug || '')
}

// Strict display-only normalisation of GET /api/codex/quota. Anything
// unexpected becomes null and the UI stays neutral (never fake 0% or NaN).
export function normalizeCodexQuota(json) {
  if (!json || typeof json !== 'object' || json.ok !== true) return null
  const src = json.quota && typeof json.quota === 'object' ? json.quota : {}
  const normWindow = function (w) {
    if (!w || typeof w !== 'object') return null
    const rem = typeof w.remainingPct === 'number' && Number.isFinite(w.remainingPct) ? Math.max(0, Math.min(100, w.remainingPct)) : null
    const used = typeof w.usedPct === 'number' && Number.isFinite(w.usedPct) ? Math.max(0, Math.min(100, w.usedPct)) : null
    const mins = typeof w.windowMinutes === 'number' && Number.isFinite(w.windowMinutes) ? w.windowMinutes : null
    return { remainingPct: rem, usedPct: used, windowMinutes: mins, resetsAt: typeof w.resetsAt === 'string' ? w.resetsAt : '' }
  }
  const peak = json.peak && typeof json.peak === 'object' ? json.peak : null
  const sug = json.suggestion && typeof json.suggestion === 'object' ? json.suggestion : null
  return {
    ok: src.ok === true,
    fiveH: normWindow(src.fiveH),
    weekly: normWindow(src.weekly),
    planType: typeof src.planType === 'string' ? src.planType : '',
    stale: src.stale === true,
    code: typeof src.code === 'string' ? src.code : '',
    error: typeof src.error === 'string' ? sanitizeCodexErrorText(src.error) : '',
    available: json.available === true,
    availableReason: typeof json.availableReason === 'string' ? sanitizeCodexErrorText(json.availableReason) : '',
    peak: peak ? {
      isPeak: peak.isPeak === true,
      period: peak.period === 'valley' ? 'valley' : 'peak',
      label: typeof peak.label === 'string' ? peak.label : '',
      reason: typeof peak.reason === 'string' ? sanitizeCodexErrorText(peak.reason) : '',
    } : null,
    suggestion: sug ? {
      memberId: sug.memberId === 'codex' ? 'codex' : (sug.memberId === 'deepseek' ? 'deepseek' : ''),
      reason: typeof sug.reason === 'string' ? sanitizeCodexErrorText(sug.reason) : '',
    } : null,
  }
}

export function formatCodexPct(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
  return (Math.round(value * 10) / 10) + '%'
}

// ChatGPT tab status dot: ok = quota usable, warn = logged in but out of
// quota / logged out, idle = unknown or probe failed (neutral, never red).

// Only booleans leave the page for diagnostics; never credentials or account identifiers.
export function codexDiagFlags(quotaJson, snapshot) {
  const j = quotaJson && typeof quotaJson === 'object' ? quotaJson : null
  const quota = j && j.quota && typeof j.quota === 'object' ? j.quota : null
  const s = snapshot && typeof snapshot === 'object' ? snapshot : null
  const quotaOk = !!(quota && quota.ok === true)
  const loggedIn = !!(s && s.codex_logged_in === true) || (quotaOk && !(quota && quota.code === 'cli-not-logged-in'))
  const available = !!(j && j.available === true) || !!(s && s.codex_available === true)
  return { available: available, loggedIn: loggedIn, quotaOk: quotaOk }
}

// Bottom stats come ONLY from the latest completed turn that carries usage.
export function codexTurnMetrics(turns) {
  const list = Array.isArray(turns) ? turns : []
  const num = function (v) { return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null }
  for (let i = list.length - 1; i >= 0; i--) {
    const turn = list[i]
    if (!turn || turn.status !== 'completed') continue
    const usage = turn.usage && typeof turn.usage === 'object' ? turn.usage : null
    if (!usage) continue
    const out = {
      hasAny: false,
      input: num(usage.input_tokens),
      cached: num(usage.cached_input_tokens),
      cacheWrite: num(usage.cache_write_input_tokens),
      output: num(usage.output_tokens),
      reasoning: num(usage.reasoning_output_tokens),
    }
    out.hasAny = out.input !== null || out.cached !== null || out.cacheWrite !== null || out.output !== null || out.reasoning !== null
    if (out.hasAny) return out
  }
  return { hasAny: false, input: null, cached: null, cacheWrite: null, output: null, reasoning: null }
}

// Strip internal paths / token-shaped literals before any error text reaches
// the DOM (the UI only ever renders strings, never HTML).
export function sanitizeCodexErrorText(value) {
  let s = String(value === null || value === undefined ? '' : value).replace(/\s+/g, ' ').trim()
  if (!s) return ''
  s = s.replace(/(?:[A-Za-z]:[\\/]|\\\\)[^\s"'`<>]*/g, '[path]')
  s = s.replace(/(^|[\s(])\/(?:[^\s"'`<>]+\/)+[^\s"'`<>]*/g, '$1[path]')
  s = s.replace(/\b(?:Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi, '[redacted]')
  s = s.replace(/\b(?:sk|sess|tok|pat|ghp|github_pat)[-_][A-Za-z0-9_-]{6,}\b/gi, '[redacted]')
  s = s.replace(/\b[a-zA-Z0-9_-]{32,}\b/g, '[redacted]')
  s = s.replace(/((?:token|api[_ -]?key|secret|password|authorization)\s*[=:]\s*)\S+/gi, '$1[redacted]')
  return s.slice(0, 240)
}

export const CODEX_ERROR_KEYS = {
  EMPTY_MESSAGE: 'errEmpty',
  INVALID_MODEL: 'codexErrInvalidModel',
  INVALID_EFFORT: 'codexErrInvalidEffort',
  INVALID_SANDBOX: 'codexErrInvalidSandbox',
  INVALID_SESSION: 'codexErrSessionUnavailable',
  CODEX_BUSY: 'codexErrBusy',
  MESSAGE_TOO_LONG: 'errTooLong',
  SESSION_UNAVAILABLE: 'codexErrSessionUnavailable',
  CODEX_UNAVAILABLE: 'codexErrUnavailable',
  CODEX_FAILED: 'codexErrFailed',
  CODEX_START_FAILED: 'codexErrFailed',
  STATE_WRITE_FAILED: 'codexErrFailed',
  INTERNAL_ERROR: 'codexErrFailed',
  SERVICE_UNAVAILABLE: 'codexErrUnavailable',
  CANCEL_FAILED: 'stopFailed',
  NO_ACTIVE_TURN: 'errNoActive',
}

export function codexErrorText(t, err, fallbackKey) {
  const code = err && typeof err.code === 'string' ? err.code : ''
  if (code && CODEX_ERROR_KEYS[code]) return t(CODEX_ERROR_KEYS[code])
  const msg = sanitizeCodexErrorText(err && (err.serverMessage || err.message))
  if (msg) return msg
  return t(fallbackKey || 'sendFailed')
}

export function codexIsRunningSnapshot(data) {
  if (!data || typeof data !== 'object') return false
  if (data.running === true) return true
  if (data.active_group_turn && data.active_group_turn.status === 'running') return true
  const turns = Array.isArray(data.turns) ? data.turns : []
  for (let i = 0; i < turns.length; i++) if (turns[i] && turns[i].status === 'running') return true
  const gturns = Array.isArray(data.group_turns) ? data.group_turns : []
  for (let i = 0; i < gturns.length; i++) if (gturns[i] && gturns[i].status === 'running') return true
  return false
}

export function codexSnapshotUrl(sessionId) {
  return CODEX_SNAPSHOT_URL + '?dsh_session_id=' + encodeURIComponent(String(sessionId || ''))
}

// Blank native anchors that own a ChatGPT private binding must stay in the
// unified room list (the DeepSeek transcript never receives a message).
export const knownCodexBindings = new Map()
export function rememberCodexBinding(sessionId, bound) {
  const id = String(sessionId || '')
  if (!id) return false
  const had = knownCodexBindings.get(id) === true
  if (bound === true && !had) { knownCodexBindings.set(id, true); return true }
  if (bound !== true && had) { knownCodexBindings.delete(id); return true }
  return false
}

// Codex snapshot: fetch once on entry; while `running` is true poll every
// 2s (visible page only, one request in flight, AbortController on cleanup)
// and STOP as soon as a snapshot reports completion/failure. Failures keep
// the previous data and expose an error bar with a manual retry.
export function useCodexSnapshot(dshSessionId, active) {
  const sessionKey = String(dshSessionId || '')
  const key = sessionKey
  const stPair = useState(function () { return { id: key, data: null, error: null, loading: true } })
  const st = stPair[0]
  const setSt = stPair[1]
  const noncePair = useState(0)
  const nonce = noncePair[0]
  const setNonce = noncePair[1]
  useEffect(function () {
    setSt(function (prev) {
      if (prev.id === key) return prev
      return { id: key, data: null, error: null, loading: true }
    })
  }, [key])
  useEffect(function () {
    if (!active || !key) return undefined
    let disposed = false
    let timer = null
    let controller = null
    let inFlight = false
    const isHidden = function () { return typeof document !== 'undefined' && document.visibilityState === 'hidden' }
    const clearTimer = function () { if (timer) { clearTimeout(timer); timer = null } }
    const schedule = function (ms) { if (disposed) return; clearTimer(); timer = setTimeout(tick, ms) }
    const tick = function () {
      if (disposed || inFlight || isHidden()) return
      clearTimer()
      inFlight = true
      controller = typeof AbortController !== 'undefined' ? new AbortController() : null
      const init = { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } }
      if (controller) init.signal = controller.signal
      fetch(codexSnapshotUrl(key), init).then(function (res) {
        return res.json().catch(function () { return null }).then(function (json) {
          if (!res.ok || !json || json.ok === false) {
            const msg = json && (json.message || json.error)
            throw new Error(msg ? String(msg) : ('HTTP ' + res.status))
          }
          return json
        })
      }).then(function (json) {
        if (disposed) return
        inFlight = false
        setSt({ id: key, data: json, error: null, loading: false })
        if (codexIsRunningSnapshot(json)) schedule(CODEX_POLL_RUNNING_MS)
      }).catch(function (e) {
        if (disposed) return
        inFlight = false
        if (e && e.name === 'AbortError') return
        const msg = String((e && e.message) || e || '读取失败').slice(0, 240)
        setSt(function (prev) { return { id: key, data: prev.id === key ? prev.data : null, error: msg || '读取失败', loading: false } })
      })
    }
    const onVisibility = function () {
      if (disposed) return
      if (isHidden()) { clearTimer(); return }
      tick()
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    tick()
    return function () {
      disposed = true
      clearTimer()
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
    }
  }, [key, nonce, active])
  const current = st.id === key ? st : { id: key, data: null, error: null, loading: true }
  return {
    data: current.data,
    error: current.error,
    loading: !!current.loading && !current.data,
    reload: function () { setNonce(function (n) { return n + 1 }) },
  }
}

// Codex quota / DeepSeek peak status: one fetch on mount, then a low-frequency
// visible-only poll (30s; server caches ~60s). Errors keep old data and leave
// the status unknown/neutral. `refresh(true)` sends ?refresh=1.
export function useCodexQuota(active) {
  const stPair = useState({ data: null, error: '', loading: false })
  const st = stPair[0]
  const setSt = stPair[1]
  const noncePair = useState(0)
  const nonce = noncePair[0]
  const setNonce = noncePair[1]
  const forceRef = useRef(false)
  useEffect(function () {
    if (!active) return undefined
    let disposed = false
    let timer = null
    let controller = null
    let inFlight = false
    const isHidden = function () { return typeof document !== 'undefined' && document.visibilityState === 'hidden' }
    const clearTimer = function () { if (timer) { clearTimeout(timer); timer = null } }
    const schedule = function () { if (disposed) return; clearTimer(); timer = setTimeout(tick, CODEX_QUOTA_POLL_MS) }
    const tick = function () {
      if (disposed || inFlight || isHidden()) return
      clearTimer()
      inFlight = true
      controller = typeof AbortController !== 'undefined' ? new AbortController() : null
      const url = CODEX_QUOTA_URL + (forceRef.current ? '?refresh=1' : '')
      forceRef.current = false
      const init = { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } }
      if (controller) init.signal = controller.signal
      setSt(function (prev) { return { data: prev.data, error: '', loading: true } })
      fetch(url, init).then(function (res) {
        return res.json().catch(function () { return null }).then(function (json) {
          if (!res.ok || !json || json.ok === false) {
            const msg = json && (json.message || json.error)
            throw new Error(msg ? String(msg) : ('HTTP ' + res.status))
          }
          return json
        })
      }).then(function (json) {
        if (disposed) return
        inFlight = false
        setSt({ data: json, error: '', loading: false })
        schedule()
      }).catch(function (e) {
        if (disposed) return
        inFlight = false
        if (e && e.name === 'AbortError') return
        const msg = String((e && e.message) || e || '').slice(0, 160)
        setSt(function (prev) { return { data: prev.data, error: msg || 'unavailable', loading: false } })
        schedule()
      })
    }
    const onVisibility = function () {
      if (disposed) return
      if (isHidden()) { clearTimer(); return }
      tick()
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    tick()
    return function () {
      disposed = true
      clearTimer()
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
    }
  }, [active, nonce])
  return {
    data: st.data,
    error: st.error,
    loading: st.loading,
    refresh: function (force) { forceRef.current = force === true; setNonce(function (n) { return n + 1 }) },
  }
}

// Reuses the ChatGPT dot visual system; label is exposed via title/aria only.
export function useRoomStatusSummary(room, anchor, refresh) {
  const [result, set] = useState(null)
  const url = '/agy-panel/api/rooms/status-summary?anchor=' + encodeURIComponent(anchor || '') + '&room_id=' + encodeURIComponent(room || '')
  useEffect(function () {
    if (!room && !anchor) return
    let timer, stopped = false, request
    function poll() {
      clearTimeout(timer)
      if (request) request.abort()
      if (stopped || document.hidden || document.visibilityState === 'hidden') return
      const current = new AbortController()
      request = current
      getJsonSameOrigin(url, current.signal).then(data => {
        if (!current.signal.aborted) set({ url, data })
      }).catch(() => { if (!current.signal.aborted) set(null) }).finally(() => {
        if (!stopped && !current.signal.aborted) timer = setTimeout(poll, 2000)
      })
    }
    document.addEventListener('visibilitychange', poll)
    poll()
    return () => { stopped = true; clearTimeout(timer); request?.abort(); document.removeEventListener('visibilitychange', poll) }
  }, [url, refresh])
  return result?.url === url ? result.data : null
}

export function CodexHeader(props) {
  const t = props.t
  const running = props.runningHere === true
  const resetting = props.resetting === true
  const resetDisabled = running || resetting || !props.sessionId
  const modelText = props.modelLabel || t('codexModelDefault')
  const sandboxKey = props.sandbox && CODEX_SANDBOX_LABEL_KEYS[props.sandbox] ? CODEX_SANDBOX_LABEL_KEYS[props.sandbox] : ''
  const nameExtra = [h('span', { key: 'codex-model', className: 'ec-model-chip', title: modelText }, modelText)]
  if (sandboxKey) {
    nameExtra.push(h('span', { key: 'codex-sandbox', className: 'ec-model-chip ec-codex-sandbox-badge', title: t('codexSandboxLabel') + '：' + t(sandboxKey) }, t(sandboxKey)))
  }
  return h(WorkspaceTopBar, {
    t: t, employee: 'codex', title: props.title || '', cwd: props.cwd || '',
    nameExtra: nameExtra,
    statusPill: h(PanelStatusDot, { t: t, level: running ? 'busy' : props.status?.level || 'idle', labelKey: running ? 'codexRunning' : props.status?.key || 'codexIdle' }),
    actions: [
      h('button', {
        key: 'reset', type: 'button', className: 'ec-btn ec-codex-reset-btn',
        disabled: resetDisabled,
        title: running ? t('codexResetRunningHint') : t('codexReset'),
        onClick: function () { if (!resetDisabled && typeof props.onReset === 'function') props.onReset() },
      }, resetting ? t('codexResetting') : t('codexReset')),
    ],
  })
}

export function CodexTurnBlock(props) {
  const t = props.t
  const turn = props.turn || {}
  const status = typeof turn.status === 'string' ? turn.status : ''
  const running = status === 'running'
  const failed = status === 'failed'
  const cancelled = status === 'cancelled'
  const userText = String(turn.user_text === null || turn.user_text === undefined ? '' : turn.user_text)
  const replyText = String(turn.reply_text === null || turn.reply_text === undefined ? '' : turn.reply_text)
  const body = []
  const tools = Array.isArray(turn.timeline) ? turn.timeline.filter(function (x) { return x && x.kind === 'tool' }) : []
  if (tools.length) body.push(h(ToolGroup, { key: 'tools', tools: tools, turn: { status: status, started_at: turn.created_at, finished_at: turn.finished_at }, now: props.now, t: t }))
  if (typeof turn.thinkingText === 'string' && turn.thinkingText.trim()) {
    body.push(h('details', { key: 'thinking-text', className: 'ec-thinking-fold' },
      h('summary', { className: 'ec-sync-fold-btn' }, t('groupProcessThinking')),
      h('pre', { className: 'ec-sync-fold-body' }, turn.thinkingText.trim())))
  }
  if (replyText) body.push(h('div', { key: 'text', className: 'ec-reply-text' }, replyText))
  if (running && !replyText && !tools.length) body.push(h('div', { key: 'thinking', className: 'ec-thinking' }, h(Spinner), h('span', null, t('codexThinking'))))
  if (failed || cancelled) {
    const msg = sanitizeCodexErrorText(turn.error) || (failed ? t('codexTurnErrorFallback') : t('cancelledNote'))
    body.push(h('div', { key: 'turnerr', className: 'ec-error-item', role: 'alert' },
      h('div', null, msg),
      turn.source !== 'group' && userText && typeof props.onRetry === 'function'
        ? h('button', { type: 'button', className: 'ec-link', onClick: function () { props.onRetry(userText) } }, t('retrySend'))
        : null))
  }
  if (!running && !failed && !cancelled && !replyText) body.push(h('div', { key: 'empty', className: 'ec-note' }, t('codexEmptyReply')))
  const foot = []
  const stamp = turn.finished_at || turn.created_at
  if (stamp) { const clock = fmtClock(stamp); if (clock) foot.push(clock) }
  let durSec = null
  if ((!running || !asDate(turn.created_at)) && Number.isFinite(turn.duration_seconds) && turn.duration_seconds >= 0) durSec = turn.duration_seconds
  else {
    const a = asDate(turn.created_at)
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
    userContent: userText,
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
  const insertVoiceText = function (text) {
    if (typeof text !== 'string' || !text) return
    const el = taRef.current
    let start = draft.length
    let end = draft.length
    try { if (el && Number.isFinite(el.selectionStart) && Number.isFinite(el.selectionEnd)) { start = el.selectionStart; end = el.selectionEnd } } catch (e) { /* use end */ }
    if (start < 0 || start > draft.length) start = draft.length
    if (end < start || end > draft.length) end = start
    const next = draft.slice(0, start) + text + draft.slice(end)
    if (typeof props.setDraft === 'function') props.setDraft(next)
    try { if (el) { el.focus(); const pos = start + text.length; setTimeout(function () { try { if (el && el.isConnected) el.setSelectionRange(pos, pos) } catch (e) { /* ignore */ } }, 0) } } catch (e) { /* ignore */ }
  }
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
    dataNative: 'codex', media, insertText: insertVoiceText,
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
  const turns = privateTurns(props.turns)
  const groupTurns = data && Array.isArray(data.group_turns)
    ? data.group_turns
    : (Array.isArray(props.turns) ? props.turns.filter(function (x) { return x && x.source === 'group' }) : [])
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
        const dk = dayKeyOf(turn && turn.created_at)
        const label = dayLabelOf(turn && turn.created_at, t)
        if (label && dk !== prevDay) {
          inner.push(h('div', { key: 'day-' + idx, className: 'ec-day' }, label))
          prevDay = dk
        }
        inner.push(h(CodexTurnBlock, {
          key: (turn && turn.id) || ('cturn-' + idx), t: t, turn: turn, now: props.now, onRetry: props.onRetry,
        }))
      })
    } else if (!awaiting && !groupTurns.length) {
      inner.push(h(CodexEmpty, { key: 'empty', t: t, onPickStarter: props.onPickStarter }))
    }
    if (groupTurns.length) {
      inner.push(h(GroupProcessPanel, { key: 'group-process', kind: 'codex', t: t, turns: groupTurns, now: props.now, sessionId: props.sessionId, defaultOpen: turns.length === 0 }))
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
    followDeps: [props.sessionId, turns.length, groupTurns.length, awaiting && awaiting.text, props.loading, props.scrollReset],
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
  const modelLabel = selectedModel ? (codexModelDisplay(models, selectedModel) || selectedModel) : t('codexModelDefault')
  return h(WorkspaceShell, {
    t: t,
    className: 'ec-codex',
    notice: props.notice,
    topbar: h(CodexHeader, {
      status: props.status,
      t: t, sessionId: props.sessionId, title: title, cwd: cwd, modelLabel: modelLabel, sandbox: selectedSandbox,
      runningHere: runningHere, resetting: props.resettingHere === true, onReset: props.onReset,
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

export function GeminiWorkspace(props) {
  const t = props.t
  const data = props.data
  const turns = data && Array.isArray(data.turns) ? data.turns : []
  const cwd = (data && data.session && data.session.cwd) || (props.session && props.session.cwd) || ''
  return h(WorkspaceShell, {
    t: t,
    className: 'ec-gem',
    notice: props.notice,
    topbar: h(ChatHeader, {
      t: t, data: data, status: data && data.status, binding: data && data.binding, session: props.session,
      cwd: cwd, fallbackModel: props.model, runningHere: props.runningHere, busyOther: props.busyOther,
      onNew: props.onNew, newDisabled: props.newDisabled, newing: props.newing,
      onOpenProcess: props.onOpenProcess, onEnterNative: props.onEnterNative,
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
      onOpenJob: props.onOpenJob, onPickStarter: props.onPickStarter, scrollReset: props.scrollReset,
      onHandoffToDeepSeek: props.onHandoffToDeepSeek,
    }),
    h(ComposerBox, {
      t: t, sessionId: props.sessionId, draft: props.draft, setDraft: props.setDraft,
      model: props.model, setModel: props.setModel, runningHere: props.runningHere,
      busyOther: props.busyOther, sending: props.sendingHere, awaitingHere: props.awaitingHere,
      stopping: props.stoppingHere, error: props.composerError, onDismissError: props.onDismissError,
      onSend: props.onSend, onStop: props.onStop, focusTick: props.focusTick,
      data: props.data, voiceTranscribe: props.voiceTranscribe, voiceAvailable: props.voiceAvailable,
    }))
}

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
  const conn = data.connectivity && typeof data.connectivity === 'object' ? data.connectivity : {}
  const offline = conn.state === 'offline'
  if (!pending.length) {
    return h('div', { className: 'ec-remote-pending ec-remote-pending--empty' },
      h('span', { className: 'ec-remote-pending-emptytext' }, t(offline ? 'remotePendingNoneOffline' : 'remotePendingNone')))
  }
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
    if (typeof task.progress === 'string' && task.progress) {
      cardKids.push(h(CollapsibleText, { key: 'progress', t: t, text: task.progress, className: 'ec-remote-progress' }))
    }
    cardKids.push(h('button', {
      key: 'stop', type: 'button', className: 'ec-btn ec-remote-stop', disabled: true, title: t('remoteStopUnsupported'),
    }, t('remoteStopUnsupported')))
  } else if (state === 'completed') {
    const result = typeof task.result === 'string' ? task.result : ''
    cardKids.push(result
      ? h(CollapsibleText, { key: 'result', t: t, text: result, className: 'ec-remote-result' })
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
  const insertRemoteVoiceText = function (text) {
    if (typeof text !== 'string' || !text || typeof props.onChange !== 'function') return
    const el = taRef.current
    let start = draft.length
    let end = draft.length
    try { if (el && Number.isFinite(el.selectionStart) && Number.isFinite(el.selectionEnd)) { start = el.selectionStart; end = el.selectionEnd } } catch (e) { /* use end */ }
    if (start < 0 || start > draft.length) start = draft.length
    if (end < start || end > draft.length) end = start
    const next = draft.slice(0, start) + text + draft.slice(end)
    props.onChange(next)
    try { if (el) { el.focus(); const pos = start + text.length; setTimeout(function () { try { if (el && el.isConnected) el.setSelectionRange(pos, pos) } catch (e) { /* ignore */ } }, 0) } } catch (e) { /* ignore */ }
  }
  const voiceDisabled = !hasSession || sending || !!disabledReason
  let hint
  if (overLimit) hint = h('span', { className: 'ec-over-limit', role: 'alert' }, t('tooLong'))
  else if (disabledReason) hint = h('span', { className: 'ec-remote-hint-warn' }, disabledReason)
  else if (draft.length > 27000) hint = h('span', null, t('charCount', { n: draft.length }))
  else hint = null
  return SharedComposerShell({
    t: t,
    wrapClassName: 'ec-composer-wrap ec-native-composer ec-remote-composer',
    dataNative: 'intranet', attachmentsDisabled: true, media: useAttachmentDraft(props.sessionId), insertText: insertRemoteVoiceText,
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
  const recordsPair = useState(false)
  const recordsOpen = recordsPair[0]
  const setRecordsOpen = recordsPair[1]
  // Content signature for auto-follow: tasks (id/state/progress/result/
  // error/finished_at), verification-code entries, pending-new marker and
  // the sending flag (send success) all change this string.
  const contentSig = tasks.map(function (t) {
    if (!t) return ''
    return [t.id || '', t.state || '', t.progress || '', t.result || '', t.error || '', t.finished_at || ''].join('\u0001')
  }).join('\u0002') + '\u0003' + codes.size + '\u0003' + Array.from(codes.keys()).join(',') + '\u0003' + (pendingNew ? '1' : '0') + '\u0003' + (props.sending ? '1' : '0') + '\u0003' + (props.loading ? '1' : '0') + '\u0003' + (props.error || '')
  useEffect(function () { setRecordsOpen(false) }, [sessionId])
  const needsTick = pending.length > 0 || !!(data && Number(data.active_count) > 0) || codes.size > 0
  const tickNow = useNow(!!needsTick)
  const now = needsTick ? tickNow : Date.now()
  const latestTask = remoteLastTask(data)
  const remoteSessionId = session && typeof session.remote_session_id === 'string' && session.remote_session_id ? session.remote_session_id : ''
  const workspaceName = (selected && selected.cwd ? baseName(selected.cwd) : '') || (latestTask && latestTask.workspace) || ''
  const title = workspaceName || (selected && selected.displayTitle) || t('remoteWorkspaceFallbackTitle')
  const copyPair = useState('')
  const remoteCopy = copyPair[0]
  const setRemoteCopy = copyPair[1]
  // The copied/failed ✓ state belongs to one session's remote short id;
  // never carry it into the next local session (or a new remote id).
  useEffect(function () { setRemoteCopy('') }, [sessionId, remoteSessionId])
  const copyScopeRef = useRef({ sessionId: sessionId, remoteSessionId: remoteSessionId })
  copyScopeRef.current = { sessionId: sessionId, remoteSessionId: remoteSessionId }
  const copyRemoteId = function () {
    if (!remoteSessionId || props.unavailable) return
    const atSession = sessionId
    const atRemote = remoteSessionId
    setRemoteCopy('')
    Promise.resolve(copyText(remoteSessionId)).then(function () {
      if (copyScopeRef.current.sessionId === atSession && copyScopeRef.current.remoteSessionId === atRemote) setRemoteCopy('copied')
    }, function () {
      if (copyScopeRef.current.sessionId === atSession && copyScopeRef.current.remoteSessionId === atRemote) setRemoteCopy('failed')
    })
  }
  const subKids = []
  if (remoteSessionId) {
    subKids.push(h('button', {
      key: 'rid', type: 'button', className: 'ec-conv-chip', title: remoteSessionId + ' · ' + t('remoteCopyRemoteSession'),
      onClick: copyRemoteId,
    }, h('span', null, shortId(remoteSessionId, 8)), remoteCopy === 'copied' ? ' ✓' : (remoteCopy === 'failed' ? ' ×' : '')))
  } else {
    subKids.push(h('span', { key: 'rid', className: 'ec-conv-none' }, t('remoteNoRemoteSession')))
  }
  if (remoteCopy === 'failed') subKids.push(h('span', { key: 'copyfail', className: 'ec-note', role: 'alert' }, t('remoteCopyFailed')))
  if (sessionId) subKids.push(h('span', { key: 'lsid', className: 'ec-note' }, t('remoteLocalSessionShort', { id: shortId(sessionId, 8) })))
  const actions = [
    h('button', {
      key: 'records', type: 'button', className: 'ec-btn', 'aria-haspopup': 'dialog',
      onClick: function () { setRecordsOpen(true) },
    }, t('remoteRecords')),
    h('button', {
      key: 'refresh', type: 'button', className: 'ec-btn', disabled: !!props.refreshing, title: props.refreshing ? t('remoteRefreshing') : t('refresh'),
      onClick: function () { if (typeof props.onRefresh === 'function') props.onRefresh() },
    }, props.refreshing ? t('remoteRefreshing') : t('refresh')),
  ]
  if (sessionId) {
    actions.push(h('button', {
      key: 'native', type: 'button', className: 'ec-btn', title: t('openOriginalTitle'),
      onClick: function () { if (typeof props.onEnterNative === 'function') props.onEnterNative() },
    }, t('openOriginal')))
  }
  const topbar = h(WorkspaceTopBar, {
    t: t, employee: 'ds_intranet', title: title, cwd: (selected && selected.cwd) || '',
    statusPill: h(RemoteStatePill, { t: t, health: health, connectivity: connectivity }),
    subExtra: subKids,
    actions: actions,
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
  if (recordsOpen) {
    body.push(h(RemoteRecordsDrawer, {
      key: 'remote-records', t: t, data: data, error: props.error, loading: props.loading, now: now, onReload: props.onReload,
      onClose: function () { setRecordsOpen(false) },
    }))
  }
  return h(WorkspaceShell, {
    t: t,
    className: 'ec-remote',
    topbar: topbar,
    notice: props.notice,
  }, body)
}

// =====================================================================
// v3 G2 群聊 UI components (DeepSeek + Gemini only; no intranet member)
// =====================================================================
