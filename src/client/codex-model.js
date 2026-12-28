import React from 'react'
import { CODEX_DEFAULT_MODEL, CODEX_DEFAULT_MODEL_LABEL, CODEX_EFFORT_FALLBACK, CODEX_EFFORT_VALUES, CODEX_POLL_RUNNING_MS, CODEX_QUOTA_POLL_MS, CODEX_QUOTA_URL, CODEX_SNAPSHOT_URL } from './i18n.js'
import { getJsonSameOrigin } from './api.js'
const useState = React.useState
const useEffect = React.useEffect
const useRef = React.useRef
import { codexUsageFields } from '../../gateway/usage.mjs'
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
    const out = codexUsageFields(usage, num)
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
