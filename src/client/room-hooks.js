import React from 'react'
import { GROUP_POLL_MS, GROUP_SNAPSHOT_URL, ROOMS_SNAPSHOT_URL } from './i18n.js'
import { getJsonSameOrigin } from './api.js'
const useState = React.useState
const useEffect = React.useEffect
// v3 G2 group snapshot polling: only while active (group mode), selected
// group present (or briefly without a group to fetch the list/default),
// and document visible. 1s recursive setTimeout, in-flight de-duped,
// hidden clears timer + aborts, visible ticks immediately. Old group data
// is never overwritten by loading/error states.
export function useGroupSnapshot(active, groupId, refreshKey, sourceSessionId, title) {
  const activeBool = !!active
  const gid = typeof groupId === 'string' ? groupId : ''
  const sourceId = typeof sourceSessionId === 'string' ? sourceSessionId : ''
  const titleText = typeof title === 'string' ? title : ''
  const pair = useState(function () { return { groups: [], group: null, capabilities: null, loading: false, error: null, errorStatus: 0, initialized: false } })
  const st = pair[0]
  const setSt = pair[1]
  useEffect(function () {
    if (!activeBool) return undefined
    let disposed = false
    let timer = null
    let controller = null
    let inFlight = false
    let reqSeq = 0
    const isHidden = function () { return typeof document !== 'undefined' && document.visibilityState === 'hidden' }
    const clearTimer = function () { if (timer) { clearTimeout(timer); timer = null } }
    const schedule = function () {
      if (disposed) return
      clearTimer()
      timer = setTimeout(tick, GROUP_POLL_MS)
    }
    const tick = function () {
      if (disposed || inFlight || isHidden()) return
      clearTimer()
      inFlight = true
      const seq = ++reqSeq
      controller = typeof AbortController !== 'undefined' ? new AbortController() : null
      const signal = controller?.signal
      const query = []
      if (gid) query.push('group_id=' + encodeURIComponent(gid))
      if (sourceId) query.push('source_session_id=' + encodeURIComponent(sourceId))
      if (titleText) query.push('title=' + encodeURIComponent(titleText))
      const url = GROUP_SNAPSHOT_URL + (query.length ? '?' + query.join('&') : '')
      Promise.resolve().then(function () {
        if (disposed || seq !== reqSeq) return
        return getJsonSameOrigin(url, signal)
      }).then(function (json) {
        if (disposed || seq !== reqSeq) return
        inFlight = false
        controller = null
        setSt(function (prev) {
          return {
            sourceId,
            groups: Array.isArray(json.groups) ? json.groups : prev.groups,
            group: json.group && typeof json.group === 'object' ? json.group : prev.group,
            capabilities: json.capabilities && typeof json.capabilities === 'object' ? json.capabilities : prev.capabilities,
            loading: false,
            error: null,
            errorStatus: 0,
            initialized: true,
          }
        })
        schedule()
      }).catch(function (e) {
        if (disposed || seq !== reqSeq) return
        inFlight = false
        controller = null
        if (e && e.name === 'AbortError') return
        const msg = (e && e.serverMessage) || ''
        setSt(function (prev) {
          return Object.assign({}, prev, {
            loading: false,
            error: msg,
            errorStatus: (e && e.status) || 0,
            initialized: true,
          })
        })
        schedule()
      })
    }
    const onVisibility = function () {
      if (disposed) return
      if (isHidden()) {
        clearTimer()
        reqSeq += 1
        inFlight = false
        if (controller) { try { controller.abort() } catch (e) { /* ignore */ } controller = null }
        return
      }
      tick()
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    setSt(function (prev) { return Object.assign({}, prev, { loading: true, error: null, errorStatus: 0 }) })
    tick()
    return function () {
      disposed = true
      reqSeq += 1
      clearTimer()
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
    }
  }, [activeBool, gid, refreshKey, sourceId, titleText])
  // The page gates different room IDs. A re-bound anchor can reuse the same ID.
  if (gid && st.group?.id === gid && st.sourceId !== sourceId) return { ...st, group: null }
  return st
}
// v8 room metadata + internal hidden-session blacklist. Polls slowly while
// visible so running/waiting badges on other rooms stay current without a
// second 1s loop; the selected room still uses useGroupSnapshot.
export function useRoomsSnapshot(active, refreshKey) {
  const activeBool = !!active
  const pair = useState({ rooms: [], hiddenSessionIds: [], capabilities: null, loading: false, error: '', initialized: false })
  const st = pair[0]
  const setSt = pair[1]
  useEffect(function () {
    if (!activeBool) return undefined
    let disposed = false
    let timer = null
    let reqSeq = 0
    let inFlight = false
    let controller = null
    const isHidden = function () { return typeof document !== 'undefined' && document.visibilityState === 'hidden' }
    const clearTimer = function () { if (timer) { clearTimeout(timer); timer = null } }
    const schedule = function () { if (!disposed) { clearTimer(); timer = setTimeout(tick, 4000) } }
    const tick = function () {
      if (disposed || inFlight || isHidden()) return
      clearTimer()
      const seq = ++reqSeq
      inFlight = true
      controller = typeof AbortController !== 'undefined' ? new AbortController() : null
      const signal = controller?.signal
      Promise.resolve().then(function () {
        if (disposed || seq !== reqSeq) return
        return getJsonSameOrigin(ROOMS_SNAPSHOT_URL, signal)
      }).then(function (json) {
        if (disposed || seq !== reqSeq) return
        inFlight = false
        controller = null
        setSt(prev => ({
          rooms: Array.isArray(json && json.rooms) ? json.rooms : [],
          capabilities: json?.capabilities && typeof json.capabilities === 'object' ? json.capabilities : prev.capabilities,
          hiddenSessionIds: Array.isArray(json && json.hiddenSessionIds) ? json.hiddenSessionIds.filter(function (x) { return typeof x === 'string' && x }) : [],
          loading: false,
          error: '',
          initialized: true,
        }))
        schedule()
      }, function (e) {
        if (disposed || seq !== reqSeq) return
        inFlight = false
        controller = null
        if (e && e.name === 'AbortError') return
        setSt(function (prev) { return Object.assign({}, prev, { loading: false, error: (e && e.serverMessage) || '', initialized: true }) })
        schedule()
      })
    }
    const onVisibility = function () {
      if (disposed) return
      if (isHidden()) { reqSeq++; clearTimer(); if (controller) { try { controller.abort() } catch (e) { /* ignore */ } controller = null } inFlight = false; return }
      tick()
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    setSt(function (prev) { return Object.assign({}, prev, { loading: true, error: '' }) })
    tick()
    return function () {
      disposed = true
      clearTimer()
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
    }
  }, [activeBool, refreshKey])
  return st
}
