import { normalizeRoomMode, readRoomModes, roomIdForAnchor, roomModeFromState, roomModeToEmployee, writeLocal, writeRoomMode } from './session-store.js'
import { CODEX_RESET_URL, LS_COLLAPSED, LS_LAST_EMPLOYEE, ROOM_ANCHOR_URL, ROOM_MODE_URL } from './i18n.js'
import { postJson, postJsonRemote } from './api.js'
import { DIRECT_DM_EMPLOYEES } from './direct-dm.js'
export function createRoomNavigation(state) {
  const {
    navigationSeq, setCollapsed, selectedGroupId, roomMetaById, selectedId, roomMetaByAnchor,
    t, reloadRooms, roomTitleHint, setSelectedGroupId, setSelectedId,
    abortHandoff, setGroupMode, setDrawerOpen, setMobilePage, setInboxFocus,
    healthAvailable, setEmployee, setActionError, setInboxOpen, loadInbox,
    setInboxNotice, inboxFocusSeqRef, groupMode, effectiveEmployee,
    directDm, directDmEmployee, setDirectDmEmployee, snap, codexSnap,
  } = state

  const updateCollapsed = function (v) {
    setCollapsed(!!v)
    writeLocal(LS_COLLAPSED, v ? '1' : '0')
  }

  // ---- v8 room selection / in-room mode switching ----
  const currentRoomId = function () {
    if (selectedGroupId && (roomMetaById.has(selectedGroupId) || !selectedId)) return selectedGroupId
    if (selectedId) {
      const byAnchor = roomMetaByAnchor.get(selectedId)
      return byAnchor && byAnchor.id ? byAnchor.id : roomIdForAnchor(selectedId)
    }
    return ''
  }
  const ensureLegacyAnchorFor = function (roomId) {
    const meta = roomMetaById.get(roomId)
    if (meta && meta.anchorSessionId) return Promise.resolve(meta.anchorSessionId)
    return postJsonRemote(ROOM_ANCHOR_URL, { room_id: roomId }).then(function (json) {
      const sid = json && typeof json.anchor_session_id === 'string' ? json.anchor_session_id : ''
      if (!sid) throw Object.assign(new Error(t('roomAnchorFailed')), { serverMessage: t('roomAnchorFailed') })
      reloadRooms()
      return sid
    })
  }
  const applyRoomMode = function (roomId, mode, anchorId, persist) {
    const normalized = normalizeRoomMode(mode) || 'group'
    if (!roomId) return Promise.resolve(false)
    navigationSeq.current++
    setDirectDmEmployee('')
    if (persist) {
      writeRoomMode(roomId, normalized)
      const payload = { room_id: roomId, mode: normalized }
      if (anchorId) payload.anchor_session_id = anchorId
      if (roomTitleHint) payload.title = roomTitleHint
      postJsonRemote(ROOM_MODE_URL, payload).then(function () { reloadRooms() }, function () { /* keep local mode */ })
    }
    setSelectedGroupId(roomId)
    if (anchorId) setSelectedId(anchorId)
    else if (normalized === 'group') setSelectedId('')
    if (normalized === 'group') {
      abortHandoff()
      setGroupMode(true)
      setDrawerOpen(false)
      setMobilePage('chat')
      setInboxFocus(null)
      return Promise.resolve(true)
    }
    let emp = roomModeToEmployee(normalized)
    if (emp === 'ds_intranet' && !healthAvailable) emp = 'deepseek'
    if (emp === 'deepseek' && normalized !== 'dm:deepseek') writeRoomMode(roomId, 'dm:deepseek')
    if (emp !== 'deepseek') abortHandoff()
    setGroupMode(false)
    setEmployee(emp)
    writeLocal(LS_LAST_EMPLOYEE, emp)
    setDrawerOpen(false)
    setMobilePage('chat')
    setActionError(null)
    setInboxFocus(null)
    return Promise.resolve(true)
  }
  const errorTextForRoom = function (e, fallbackKey) {
    const msg = e && typeof e.serverMessage === 'string' && e.serverMessage ? e.serverMessage : ''
    return msg || t(fallbackKey || 'roomModeFailed')
  }

  // ---- v7 P0 inbox handlers: navigation projection only, never approvals ----
  const openInbox = function () { setInboxOpen(true); loadInbox() }
  const closeInbox = function () { setInboxOpen(false) }
  const jumpFromInbox = function (item) {
    setInboxOpen(false)
    setInboxNotice('')
    if (!item || typeof item !== 'object') return
    const gid = typeof item.groupId === 'string' ? item.groupId : ''
    const token = (inboxFocusSeqRef.current += 1)
    // Private out-of-office DS pending: always enter the dedicated 出差 DS
    // direct-DM view (virtual anchor) instead of a room-scoped private thread.
    if (item.type === 'remote_approval' && item.source === 'remote' && !gid) {
      openDirectDm('ds_intranet')
      return
    }
    if (!gid) { setInboxNotice(t('groupInboxJumpMissing')); return }
    const meta = roomMetaById.get(gid)
    const anchor = meta && typeof meta.anchorSessionId === 'string' ? meta.anchorSessionId : ''
    applyRoomMode(gid, 'group', anchor, false).then(function () {
      setInboxFocus({
        kind: 'run', groupId: gid,
        runId: typeof item.runId === 'string' ? item.runId : '',
        memberId: typeof item.memberId === 'string' ? item.memberId : '',
        remoteRequestId: typeof item.remoteRequestId === 'string' ? item.remoteRequestId : '',
        jumpSeq: token,
      })
    })
  }
  function openAfterAnchor(rid, mode, persist) {
    const ticket = ++navigationSeq.current
    ensureLegacyAnchorFor(rid).then(anchor => {
      if (ticket === navigationSeq.current) return applyRoomMode(rid, mode, anchor, persist)
    }).catch(e => {
      if (ticket === navigationSeq.current) setActionError({ sessionId: selectedId, text: errorTextForRoom(e, 'roomAnchorFailed') })
    })
  }
  const switchEmployee = function (id) {
    if (id !== 'gemini' && id !== 'deepseek' && id !== 'ds_intranet' && id !== 'codex') return
    if (id === 'ds_intranet' && !healthAvailable) return
    const rid = currentRoomId()
    const meta = rid ? roomMetaById.get(rid) : null
    if (meta && meta.kind === 'legacy-group' && !meta.anchorSessionId) {
      openAfterAnchor(rid, 'dm:' + id, true)
      return
    }
    const anchor = selectedId || (meta && meta.anchorSessionId) || ''
    applyRoomMode(rid, 'dm:' + id, anchor, true)
  }
  const openDirectDm = function (employeeId) {
    if (!DIRECT_DM_EMPLOYEES.includes(employeeId)) return Promise.resolve(false)
    const ticket = ++navigationSeq.current
    if (employeeId !== (directDmEmployee || '')) abortHandoff()
    setDrawerOpen(false)
    setActionError(null)
    setInboxFocus(null)
    return Promise.resolve().then(function () { return directDm.ensure(employeeId) }).then(function (info) {
      if (ticket !== navigationSeq.current) return false
      const anchor = info && typeof info.anchor_session_id === 'string' ? info.anchor_session_id : ''
      if (!anchor) throw new Error(t('directDmOpenFailed'))
      setDirectDmEmployee(employeeId)
      setGroupMode(false)
      setSelectedGroupId('')
      setSelectedId(anchor)
      setEmployee(employeeId)
      writeLocal(LS_LAST_EMPLOYEE, employeeId)
      setMobilePage('chat')
      return true
    }).catch(function (err) {
      if (ticket === navigationSeq.current) setActionError({ sessionId: selectedId, text: errorTextForRoom(err, 'directDmOpenFailed') })
      return false
    })
  }
  const newDirectChat = function () {
    const emp = directDmEmployee || ''
    if (!emp) return Promise.resolve(null)
    if (emp === 'deepseek') {
      const ticket = ++navigationSeq.current
      setActionError(null)
      return Promise.resolve().then(function () { return directDm.ensure('deepseek', { reset: true }) }).then(function (info) {
        if (ticket !== navigationSeq.current) return null
        const anchor = info && typeof info.anchor_session_id === 'string' ? info.anchor_session_id : ''
        if (anchor) setSelectedId(anchor)
        setSelectedGroupId('')
        return info
      }).catch(function (err) {
        if (ticket === navigationSeq.current) setActionError({ sessionId: selectedId, text: errorTextForRoom(err, 'directDmNewFailed') })
        return null
      })
    }
    if (emp === 'gemini') {
      return postJson('/agy-panel/api/gemini/new', { dsh_session_id: selectedId }).then(function (json) {
        if (typeof snap?.reload === 'function') snap.reload()
        return json
      }, function (err) {
        setActionError({ sessionId: selectedId, text: errorTextForRoom(err, 'directDmNewFailed') })
        return null
      })
    }
    if (emp === 'codex') {
      return postJsonRemote(CODEX_RESET_URL, { dsh_session_id: selectedId }).then(function (json) {
        if (typeof codexSnap?.reload === 'function') codexSnap.reload()
        return json
      }, function (err) {
        setActionError({ sessionId: selectedId, text: errorTextForRoom(err, 'directDmNewFailed') })
        return null
      })
    }
    return Promise.resolve(null)
  }
  const enterGroupRoom = function (room) {
    if (!room || !room.id) return
    navigationSeq.current++
    setDirectDmEmployee('')
    abortHandoff()
    setGroupMode(true)
    setSelectedGroupId(room.id)
    setSelectedId(typeof room.anchorSessionId === 'string' ? room.anchorSessionId : '')
    setDrawerOpen(false)
    setMobilePage('chat')
    setInboxFocus(null)
    setActionError(null)
  }
  const selectSession = function (id) {
    if (!id) return
    if (id !== selectedId) abortHandoff()
    setDrawerOpen(false)
    setActionError(null)
    setInboxFocus(null)
    const localModes = readRoomModes()
    // Migrated legacy room row (synthetic until its first private use
    // claims a native anchor): default group; single chat lazily claims.
    if (String(id).indexOf('room:') === 0) {
      const rid = String(id).slice(5)
      const meta = roomMetaById.get(rid)
      const modeWanted = localModes[rid] || (meta && normalizeRoomMode(meta.lastMode)) || 'group'
      if (modeWanted.indexOf('dm:') === 0) {
        const anchor = meta && meta.anchorSessionId ? meta.anchorSessionId : ''
        if (anchor) {
          applyRoomMode(rid, modeWanted, anchor, false)
        } else {
          openAfterAnchor(rid, modeWanted, false)
        }
      } else {
        applyRoomMode(rid, 'group', (meta && meta.anchorSessionId) || '', false)
      }
      return
    }
    const byAnchor = roomMetaByAnchor.get(id)
    const rid = byAnchor && byAnchor.id ? byAnchor.id : roomIdForAnchor(id)
    // Unrecorded native rooms inherit the current room mode (like private
    // chat kept the selected employee across sessions); once a room has an
    // explicit saved lastMode/meta, its own value wins.
    let modeWanted = localModes[rid] || (byAnchor && normalizeRoomMode(byAnchor.lastMode)) || roomModeFromState(groupMode, effectiveEmployee)
    if (modeWanted.indexOf('dm:') === 0) {
      applyRoomMode(rid, modeWanted, id, false)
    } else {
      applyRoomMode(rid, 'group', id, false)
    }
  }

  return {
    currentRoomId, applyRoomMode, switchEmployee, errorTextForRoom, selectSession,
    updateCollapsed, openInbox, closeInbox, jumpFromInbox,
    openDirectDm, newDirectChat, enterGroupRoom,
  }
}
