import React from 'react'
import { REMOTE_HEALTH_URL, REMOTE_SNAPSHOT_URL } from './i18n.js'
import { remotePollDelay } from './remote-status.js'
const useState = React.useState
const useEffect = React.useEffect
const useRef = React.useRef
// Probe /dsh-relay/api/health once on mount. Only HTTP 200 + ok:true makes
// the third employee visible; 404/anything else hides it silently.
export function useRemoteHealth() {
  const pair = useState(function () { return { checked: false, available: false, configured: true } })
  const health = pair[0]
  const setHealth = pair[1]
  const noncePair = useState(0)
  const nonce = noncePair[0]
  const setNonce = noncePair[1]
  useEffect(function () {
    let disposed = false
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
    const init = { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } }
    if (controller) init.signal = controller.signal
    fetch(REMOTE_HEALTH_URL, init).then(function (res) {
      if (!res || res.status !== 200) throw new Error('HTTP ' + (res ? res.status : '?'))
      return res.json()
    }).then(function (json) {
      if (disposed) return
      if (json && json.ok === true) setHealth({ checked: true, available: true, configured: json.configured !== false })
      else setHealth({ checked: true, available: false, configured: false })
    }).catch(function () {
      if (disposed) return
      setHealth({ checked: true, available: false, configured: false })
    })
    return function () {
      disposed = true
      if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
    }
  }, [nonce])
  return {
    health: health,
    hide: function () { setHealth({ checked: true, available: false, configured: false }) },
    recheck: function () { setNonce(function (v) { return v + 1 }) },
  }
}

// Remote snapshot polling (ONLY the same-origin local /dsh-relay/api/snapshot).
// - chosen employee 'intranet': active_count>0 -> 2s, idle -> 4.5s
// - other employees: only continue at 8s while the last snapshot had
//   active_count>0; once active_count===0 (or when never active) stop.
// - hidden page: timer cleared + in-flight aborted; visible: immediate tick.
// - 404: call onUnavailable (hide the third employee silently); other errors
//   keep the old data and surface a controlled error.
// - selectedId/employee/nonce change -> immediate fetch.
export function useRemoteSnapshot(sessionId, employee, available, onSnapshot, onUnavailable) {
  const sid = typeof sessionId === 'string' ? sessionId : ''
  const avail = !!available
  const stPair = useState(function () { return { key: sid, data: null, error: null, loading: false } })
  const st = stPair[0]
  const setSt = stPair[1]
  const noncePair = useState(0)
  const nonce = noncePair[0]
  const setNonce = noncePair[1]
  const dataRef = useRef(null)
  const prevNonceRef = useRef(nonce)
  const callbacksRef = useRef({ onSnapshot: onSnapshot, onUnavailable: onUnavailable })
  callbacksRef.current.onSnapshot = onSnapshot
  callbacksRef.current.onUnavailable = onUnavailable

  useEffect(function () {
    setSt(function (prev) {
      if (prev.key === sid) return prev
      return { key: sid, data: null, error: null, loading: avail }
    })
  }, [sid, avail])

  useEffect(function () {
    if (!avail) return undefined
    let disposed = false
    let timer = null
    let controller = null
    let reqSeq = 0
    let inFlight = false
    const currentSid = sid
    const isHidden = function () { return typeof document !== 'undefined' && document.visibilityState === 'hidden' }
    const clearTimer = function () { if (timer) { clearTimeout(timer); timer = null } }
    const lastActiveCount = function () { return dataRef.current ? (Number(dataRef.current.active_count) || 0) : 0 }
    const schedule = function () {
      if (disposed) return
      clearTimer()
      const delay = remotePollDelay(employee, lastActiveCount(), avail)
      if (delay !== null) timer = setTimeout(tick, delay)
    }
    const tick = function () {
      if (disposed || inFlight || isHidden()) return
      clearTimer()
      const seq = ++reqSeq
      inFlight = true
      controller = typeof AbortController !== 'undefined' ? new AbortController() : null
      const url = REMOTE_SNAPSHOT_URL + (currentSid ? '?dsh_session_id=' + encodeURIComponent(currentSid) : '')
      const init = { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } }
      if (controller) init.signal = controller.signal
      fetch(url, init).then(function (res) {
        return res.json().catch(function () { return null }).then(function (json) {
          if (res.status === 404) {
            const err = new Error('HTTP 404')
            err.status = 404
            throw err
          }
          if (!res.ok) {
            const msg = json && (json.message || json.error)
            const err = new Error(msg ? String(msg) : ('HTTP ' + res.status))
            err.status = res.status
            throw err
          }
          if (!json || json.ok !== true) {
            const msg = json && (json.message || json.error)
            throw new Error(msg ? String(msg) : 'bad remote snapshot')
          }
          return json
        })
      }).then(function (json) {
        if (disposed || seq !== reqSeq) return
        inFlight = false
        dataRef.current = json
        setSt({ key: currentSid, data: json, error: null, loading: false })
        try {
          if (typeof callbacksRef.current.onSnapshot === 'function') callbacksRef.current.onSnapshot(json, currentSid)
        } catch (e) { /* cache/code bookkeeping must not break polling */ }
        schedule()
      }).catch(function (e) {
        if (disposed || seq !== reqSeq) return
        inFlight = false
        if (e && e.name === 'AbortError') return
        if (e && e.status === 404) {
          try {
            if (typeof callbacksRef.current.onUnavailable === 'function') callbacksRef.current.onUnavailable()
          } catch (err) { /* ignore */ }
          return
        }
        const msg = String((e && e.message) || e || '读取失败').slice(0, 240)
        setSt(function (prev) {
          return { key: currentSid, data: prev.key === currentSid ? prev.data : null, error: msg, loading: false }
        })
        schedule()
      })
    }
    const onVisibility = function () {
      if (disposed) return
      if (isHidden()) {
        reqSeq++
        inFlight = false
        clearTimer()
        if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
        return
      }
      // Only the selected intranet view, or a previously active snapshot
      // whose active_count is still >0, may resume polling on visible.
      // Merely having a selected session / no local snapshot is NOT reason
      // enough (it would keep the backend viewer window alive for nobody).
      if (employee === 'ds_intranet' || lastActiveCount() > 0) tick()
    }
    const nonceChanged = prevNonceRef.current !== nonce
    prevNonceRef.current = nonce
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    const immediate = nonceChanged || employee === 'ds_intranet'
    // Show "loading" only when a fetch is actually going to happen (or a
    // previously active background poll is scheduled). Switching sessions
    // while the third employee is NOT selected and last active_count===0
    // must not fetch at all.
    if (immediate || lastActiveCount() > 0) {
      setSt(function (prev) {
        if (prev.key === currentSid && prev.data) return prev
        return { key: currentSid, data: null, error: null, loading: true }
      })
    }
    if (immediate) tick()
    else schedule()
    return function () {
      disposed = true
      clearTimer()
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
    }
  }, [avail, sid, employee, nonce])

  const current = st.key === sid ? st : { key: sid, data: null, error: null, loading: avail }
  return {
    data: current.data,
    error: current.error,
    loading: !!current.loading && !current.data,
    reload: function () { setNonce(function (n) { return n + 1 }) },
  }
}
