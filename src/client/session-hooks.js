import React from 'react'
import { BINDINGS_SUMMARY_URL, POLL_IDLE_MS, POLL_RUNNING_MS, SUMMARY_FRESH_MS, SUMMARY_POLL_MS } from './i18n.js'
import { excerptOf } from './format.js'
import { isRunningTurn, isSnapshotBusy } from './session-status.js'
const useState = React.useState
const useEffect = React.useEffect
// ---------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------
export function useLocaleRevision(locale) {
  const pair = useState(0)
  const setRev = pair[1]
  useEffect(function () {
    if (!locale || typeof locale.subscribe !== 'function') return undefined
    return locale.subscribe(function () { setRev(function (v) { return v + 1 }) })
  }, [locale])
}

export function selectSelf(snapshot) { return snapshot }

// Standard hooks arrive as props named `use<Source>` (standardHookPropName).
// They are selector hooks; a missing hook yields the defensive fallback.
export function useStd(props, name, selector, fallback) {
  const fn = props ? props[name] : null
  if (typeof fn === 'function') return fn(selector)
  return fallback
}

export function useNow(active) {
  const pair = useState(function () { return Date.now() })
  const now = pair[0]
  const setNow = pair[1]
  useEffect(function () {
    if (!active) return undefined
    setNow(Date.now())
    const timer = setInterval(function () { setNow(Date.now()) }, 1000)
    return function () { clearInterval(timer) }
  }, [active])
  return now
}

// In-memory knowledge of which local sessions have a Gemini binding. Seeded
// by the batch summary (GET /agy-panel/api/bindings_summary, overall refresh)
// and supplemented by the selected session's snapshot while summary is
// missing/failing. Kept in memory only; no native storage is written.
export const knownBindings = new Map()
export const knownBindingListeners = new Set()
export let knownBindingsVersion = 0
// Timestamp of the last successful batch summary. While it is fresh,
// summary owns bound/excerpt/running; snapshot rememberBinding only fills
// in after the summary is missing, failed or older than 15s.
export let summaryActiveAt = 0

export function bindingSummaryIsFresh(now) {
  const at = now === undefined ? Date.now() : now
  return summaryActiveAt > 0 && (at - summaryActiveAt) < SUMMARY_FRESH_MS
}

export function resetBindingSummaryClock() {
  summaryActiveAt = 0
}

export function notifyKnownBindings() {
  knownBindingsVersion += 1
  knownBindingListeners.forEach(function (fn) {
    try { fn() } catch (e) { /* ignore listener errors */ }
  })
}

export function normalizeBindingInfo(info) {
  const src = info || {}
  const rawCtx = src.context_tokens !== undefined ? src.context_tokens : src.contextTokens
  const ctx = rawCtx !== undefined && rawCtx !== null ? Number(rawCtx) : null
  const compactedAt = typeof src.compacted_at === 'string' ? src.compacted_at : (typeof src.compactedAt === 'string' ? src.compactedAt : '')
  return {
    bound: src.bound === true,
    excerpt: excerptOf(src.excerpt),
    running: src.running === true,
    activeTurnId: typeof src.activeTurnId === 'string' && src.activeTurnId ? src.activeTurnId : null,
    updatedAt: typeof src.updatedAt === 'string' ? src.updatedAt : '',
    model: typeof src.model === 'string' ? src.model : '',
    conversationId: typeof src.conversationId === 'string' ? src.conversationId : '',
    contextTokens: ctx !== null && Number.isFinite(ctx) ? ctx : null,
    compactedAt: compactedAt,
    compacting: src.compacting === true,
  }
}

export function sameBindingInfo(a, b) {
  if (!a || !b) return false
  return a.bound === b.bound
    && a.excerpt === b.excerpt
    && a.running === b.running
    && a.activeTurnId === b.activeTurnId
    && a.updatedAt === b.updatedAt
    && a.model === b.model
    && a.conversationId === b.conversationId
    && a.contextTokens === b.contextTokens
    && a.compactedAt === b.compactedAt
    && a.compacting === b.compacting
}

export function deriveKnownBinding(data) {
  const b = data && data.binding ? data.binding : null
  const turns = data && Array.isArray(data.turns) ? data.turns : []
  const last = turns.length ? turns[turns.length - 1] : null
  let excerpt = ''
  if (last) {
    const src = (typeof last.response === 'string' && last.response.trim()) ? last.response : (typeof last.user_text === 'string' ? last.user_text : '')
    excerpt = excerptOf(src)
  }
  const bound = turns.length > 0 || !!(b && (b.conversation_id || (Array.isArray(b.turn_ids) && b.turn_ids.length > 0)))
  const sessionId = data && data.session && typeof data.session.id === 'string' ? data.session.id : ''
  const at = data && data.active_turn && data.active_turn.status === 'running' ? data.active_turn : null
  const atMatch = !!(at && sessionId && at.dsh_session_id === sessionId)
  let runningTurn = null
  for (let i = 0; i < turns.length; i++) if (isRunningTurn(turns[i])) { runningTurn = turns[i]; break }
  const running = atMatch || !!runningTurn
  const activeTurnId = atMatch && at.turn_id ? String(at.turn_id) : (runningTurn && runningTurn.turn_id ? String(runningTurn.turn_id) : null)
  return {
    bound: bound,
    excerpt: excerpt,
    running: running,
    activeTurnId: activeTurnId,
    updatedAt: b && typeof b.updated_at === 'string' ? b.updated_at : '',
    model: (b && typeof b.model === 'string' && b.model) || (last && typeof last.model === 'string' ? last.model : ''),
    conversationId: b && typeof b.conversation_id === 'string' ? b.conversation_id : '',
    contextTokens: b && b.context_tokens !== undefined && b.context_tokens !== null && Number.isFinite(Number(b.context_tokens)) ? Number(b.context_tokens) : null,
    compactedAt: b && typeof b.compacted_at === 'string' ? b.compacted_at : '',
    compacting: data && data.compacting === true,
  }
}

export function rememberBinding(sessionId, info) {
  if (!sessionId) return
  // A fresh batch summary is authoritative: do not let the 2.5s snapshot
  // overwrite its bound/excerpt/running (avoids two-source jitter).
  if (bindingSummaryIsFresh()) return
  const next = normalizeBindingInfo(info)
  const prev = knownBindings.get(sessionId)
  // Never create entries for sessions that are not bound. For a previously
  // bound session that became unbound (e.g. /gemini --clear) drop its mark.
  if (!next.bound) {
    if (prev) {
      knownBindings.delete(sessionId)
      notifyKnownBindings()
    }
    return
  }
  if (prev) {
    if (!next.updatedAt && prev.updatedAt) next.updatedAt = prev.updatedAt
    if (!next.model && prev.model) next.model = prev.model
    if (!next.conversationId && prev.conversationId) next.conversationId = prev.conversationId
    if (next.contextTokens === null && prev.contextTokens !== null) next.contextTokens = prev.contextTokens
    if (!next.compactedAt && prev.compactedAt) next.compactedAt = prev.compactedAt
  }
  if (prev && sameBindingInfo(prev, next)) return
  knownBindings.set(sessionId, next)
  notifyKnownBindings()
}

// Overall refresh from the batch summary: only bound sessions are present,
// so entries missing from the response are dropped (no stale marks).
export function applyBindingsSummary(json) {
  if (!json || json.ok !== true || !json.bindings || typeof json.bindings !== 'object' || Array.isArray(json.bindings)) return false
  const next = new Map()
  const keys = Object.keys(json.bindings)
  for (let i = 0; i < keys.length; i++) {
    const sid = keys[i]
    const b = json.bindings[sid]
    if (!sid || !b || b.bound !== true) continue
    next.set(sid, normalizeBindingInfo({
      bound: true,
      excerpt: typeof b.excerpt === 'string' ? b.excerpt : '',
      running: b.running === true,
      activeTurnId: typeof b.active_turn_id === 'string' ? b.active_turn_id : null,
      updatedAt: typeof b.updated_at === 'string' ? b.updated_at : '',
      model: typeof b.model === 'string' ? b.model : '',
      conversationId: typeof b.conversation_id === 'string' ? b.conversation_id : '',
      context_tokens: b.context_tokens,
      compacted_at: typeof b.compacted_at === 'string' ? b.compacted_at : '',
      compacting: b.compacting === true,
    }))
  }
  let changed = next.size !== knownBindings.size
  if (!changed) {
    next.forEach(function (value, key) {
      if (!sameBindingInfo(knownBindings.get(key), value)) changed = true
    })
  }
  summaryActiveAt = Date.now()
  if (changed) {
    knownBindings.clear()
    next.forEach(function (value, key) { knownBindings.set(key, value) })
    notifyKnownBindings()
  }
  return true
}

export function anyKnownRunning() {
  let busy = false
  knownBindings.forEach(function (info) {
    if (info && info.bound && (info.running || info.activeTurnId)) busy = true
  })
  return busy
}

export function useKnownBindings() {
  const pair = useState(0)
  const bump = pair[1]
  useEffect(function () {
    const fn = function () { bump(function (v) { return v + 1 }) }
    knownBindingListeners.add(fn)
    return function () { knownBindingListeners.delete(fn) }
  }, [])
  return knownBindings
}

// Batch binding summary poll: visible only, every ~5s, silent fallback on
// 404/failure (the selected snapshot's rememberBinding keeps working).
export function useBindingsSummary(active, refreshKey) {
  useEffect(function () {
    if (!active) return undefined
    let disposed = false
    let timer = null
    let controller = null
    let inFlight = false
    const isHidden = function () { return typeof document !== 'undefined' && document.visibilityState === 'hidden' }
    const clearTimer = function () { if (timer) { clearTimeout(timer); timer = null } }
    const schedule = function () {
      if (disposed) return
      clearTimer()
      timer = setTimeout(tick, SUMMARY_POLL_MS)
    }
    const tick = function () {
      if (disposed || inFlight || isHidden()) return
      clearTimer()
      inFlight = true
      controller = typeof AbortController !== 'undefined' ? new AbortController() : null
      const init = { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } }
      if (controller) init.signal = controller.signal
      fetch(BINDINGS_SUMMARY_URL, init).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status)
        return res.json()
      }).then(function (json) {
        if (disposed) return
        inFlight = false
        if (json && json.ok === true) {
          let applied = false
          try { applied = applyBindingsSummary(json) } catch (e) { applied = false }
          if (!applied) resetBindingSummaryClock()
        } else resetBindingSummaryClock()
        schedule()
      }).catch(function (e) {
        if (disposed) return
        inFlight = false
        if (e && e.name === 'AbortError') return
        resetBindingSummaryClock()
        schedule()
      })
    }
    const onVisibility = function () {
      if (disposed) return
      if (isHidden()) { clearTimer(); return }
      // Coming back to the page: drop the old summary freshness so the
      // immediate tick runs, and let snapshot rememberBinding fill in
      // until that summary response arrives.
      resetBindingSummaryClock()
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
  }, [active, refreshKey])
}
export function snapshotUrl(sessionId, legacy, turnId) {
  if (legacy || !sessionId) {
    return '/agy-panel/api/snapshot' + (turnId ? '?turn_id=' + encodeURIComponent(turnId) : '')
  }
  return '/agy-panel/api/snapshot?dsh_session_id=' + encodeURIComponent(sessionId)
}

// Session snapshot polling for the employee center.
// Visible pages only; running -> 1s, idle -> 2.5s; AbortController + cleanup;
// errors keep the previous data and surface an error string.
export function useSessionSnapshot(dshSessionId, active, options) {
  const opts = options || {}
  const legacy = !!opts.legacy
  const turnId = opts.turnId ? String(opts.turnId) : ''
  const fast = !!opts.fast
  const sessionKey = String(dshSessionId || '')
  const key = sessionKey + (legacy ? '|legacy|' + turnId : '')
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
    if (!active) return undefined
    let disposed = false
    let timer = null
    let controller = null
    let inFlight = false
    let lastData = null
    const url = snapshotUrl(dshSessionId, legacy, turnId)
    const isHidden = function () { return typeof document !== 'undefined' && document.visibilityState === 'hidden' }
    const clearTimer = function () {
      if (timer) { clearTimeout(timer); timer = null }
    }
    const schedule = function () {
      if (disposed) return
      clearTimer()
      const ms = (fast || isSnapshotBusy(lastData)) ? POLL_RUNNING_MS : POLL_IDLE_MS
      timer = setTimeout(tick, ms)
    }
    const tick = function () {
      if (disposed || inFlight || isHidden()) return
      clearTimer()
      inFlight = true
      controller = typeof AbortController !== 'undefined' ? new AbortController() : null
      const init = { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } }
      if (controller) init.signal = controller.signal
      fetch(url, init).then(function (res) {
        return res.json().catch(function () { return null }).then(function (json) {
          if (!res.ok) {
            const msg = json && (json.message || json.error)
            throw new Error(msg ? String(msg) : ('HTTP ' + res.status))
          }
          if (!json || json.ok === false) {
            const msg = json && (json.message || json.error)
            throw new Error(msg ? String(msg) : 'bad snapshot')
          }
          return json
        })
      }).then(function (json) {
        if (disposed) return
        inFlight = false
        lastData = json
        setSt({ id: key, data: json, error: null, loading: false })
        try {
          if (json && json.session && typeof json.session.id === 'string' && json.session.id) {
            rememberBinding(json.session.id, deriveKnownBinding(json))
          }
        } catch (e) { /* binding memory must never break the view */ }
        schedule()
      }).catch(function (e) {
        if (disposed) return
        inFlight = false
        if (e && e.name === 'AbortError') return
        const msg = String((e && e.message) || e || '读取失败').slice(0, 240)
        setSt(function (prev) {
          return { id: key, data: prev.id === key ? prev.data : null, error: msg || '读取失败', loading: false }
        })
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
  }, [key, nonce, active, fast])

  const current = st.id === key ? st : { id: key, data: null, error: null, loading: true }
  return {
    data: current.data,
    error: current.error,
    loading: !!current.loading && !current.data,
    reload: function () { setNonce(function (n) { return n + 1 }) },
  }
}
