import { postJsonRemote } from './api.js'
import { GROUP_CANCEL_URL, GROUP_CREATE_URL, GROUP_SEND_URL, GROUP_SYNTHESIZE_URL, GROUP_UPDATE_URL, ROOM_ARCHIVE_URL, ROOM_NEW_URL } from './i18n.js'
import { roomIdForAnchor, roomModeFromState, writeRoomMode } from './session-store.js'
import { normalizePath } from './format.js'
import { knownBindings } from './session-hooks.js'
export function createRoomActions(state, navigation) {
  const {
    roomMetaById, selectedId, selectedGroupId, roomTitleHint, reloadGroups,
    reloadRooms, loadInbox, groupSelectedGroup, sessionTitle, openSession,
    setActionError, t, abortHandoff, roomMetaByAnchor, setSelectedId,
    setSelectedGroupId, workspaces, newRoomBusy, setNewRoomBusy, groupMode,
    effectiveEmployee, setPendingNewAnchor, selected, remoteKnownRef, occupiedId,
    occupiedVisible, props, navigationSeq, setDirectDmEmployee, setHandoffNotice,
  } = state
  const { currentRoomId, applyRoomMode, switchEmployee, errorTextForRoom, selectSession, enterGroupRoom } = navigation

  // ---- v3 G2 group handlers (promises reject with controlled API errors) ----
  const enterGroupMode = function () {
    const rid = currentRoomId()
    if (!rid) return
    const meta = roomMetaById.get(rid)
    const anchor = selectedId || (meta && meta.anchorSessionId) || ''
    applyRoomMode(rid, 'group', anchor, true)
  }
  const withRoomAnchor = function (payload) {
    const body = Object.assign({}, payload || {})
    if (selectedId && typeof body.group_id === 'string' && body.group_id.indexOf('r-') === 0 && !body.anchor_session_id) body.anchor_session_id = selectedId
    if (typeof body.group_id === 'string' && body.group_id === selectedGroupId && !body.title && roomTitleHint) body.title = roomTitleHint
    return body
  }
  const sendGroupMessage = function (payload) {
    return postJsonRemote(GROUP_SEND_URL, withRoomAnchor(payload)).then(function (json) {
      reloadGroups()
      reloadRooms()
      loadInbox()
      return json
    })
  }
  const cancelGroupRun = function (runId) {
    const body = { group_id: selectedGroupId }
    if (typeof runId === 'string' && runId) body.run_id = runId
    return postJsonRemote(GROUP_CANCEL_URL, body).then(function (json) {
      reloadGroups()
      reloadRooms()
      loadInbox()
      return json
    })
  }
  const synthesizeGroupRun = function (payload) {
    return postJsonRemote(GROUP_SYNTHESIZE_URL, payload || {}).then(function (json) {
      reloadGroups()
      return json
    }, function (err) {
      reloadGroups()
      throw err
    })
  }
  // v5 manual Gemini App handoff. All three are explicit POSTs (same Host /
  // CSRF guards as every group write); nothing here opens a browser or
  // reads the clipboard — only the member card's click handlers do that.
  const updateGroupSettings = function (patch) {
    const payload = Object.assign({ group_id: selectedGroupId, anchor_session_id: selectedId || (groupSelectedGroup && groupSelectedGroup.anchorSessionId) || '', title: sessionTitle || (groupSelectedGroup && groupSelectedGroup.name) || '' }, patch || {})
    const url = GROUP_UPDATE_URL
    return postJsonRemote(url, payload).then(function (json) {
      reloadGroups()
      reloadRooms()
      return json && json.group ? json.group : json
    })
  }
  const createGroup = function (payload) {
    const body = payload && typeof payload === 'object' ? payload : {}
    return postJsonRemote(GROUP_CREATE_URL, { name: body.name, cwd: body.cwd }).then(function (json) {
      const group = json && json.group
      if (!group || !group.id) throw Object.assign(new Error(t('groupCreateFailed')), { serverMessage: t('groupCreateFailed') })
      reloadRooms()
      reloadGroups()
      enterGroupRoom(group)
      return group
    })
  }
  const archiveRoom = function (payload) {
    const body = payload && typeof payload === 'object' ? payload : {}
    const archived = body.archived === true
    return postJsonRemote(ROOM_ARCHIVE_URL, { room_id: body.roomId, archived: archived }).then(function (json) {
      reloadRooms()
      reloadGroups()
      setHandoffNotice({ text: t(archived ? 'archiveSuccess' : 'groupUnarchiveSuccess'), at: Date.now() })
      return json
    })
  }
  const openGroupHub = function (hubId) {
    try {
      if (typeof openSession === 'function' && hubId) openSession(hubId)
    } catch (e) { /* ignore */ }
  }
  const openGroupMemberDm = function (employeeId) {
    if (employeeId === 'gemini' || employeeId === 'deepseek' || employeeId === 'ds_intranet' || employeeId === 'codex') {
      switchEmployee(employeeId)
    }
  }

  const enterNative = function () {
    const sid = selectedId
    try {
      if (typeof openSession !== 'function') throw new Error('openSession unavailable')
      openSession(sid)
      setActionError(null)
    } catch (e) {
      setActionError({ sessionId: sid, text: t('dsOpenFailed') })
    }
  }
  const adoptNativeSession = function (id) {
    if (typeof id === 'string' && id) {
      navigationSeq.current++
      if (id !== selectedId) abortHandoff()
      const byAnchor = roomMetaByAnchor.get(id)
      const rid = byAnchor && byAnchor.id ? byAnchor.id : roomIdForAnchor(id)
      setSelectedId(id)
      if (rid) setSelectedGroupId(rid)
      setActionError(null)
    }
  }
  // v9 embedded new conversation: create a fresh native DSH session on the
  // Host and keep the employee center open, selecting it as a new room.
  // Never calls uiWorkspace.startSession (which jumps to the native new page).
  const newRoom = function (opts) {
    const targetId = opts && opts.workspaceId
    const target = targetId && workspaces && (workspaces.items || []).find(function (w) { return w.workspaceId === targetId })
    if (newRoomBusy) return Promise.resolve(null)
    const ticket = ++navigationSeq.current
    setNewRoomBusy(true)
    setActionError(null)
    const rid0 = currentRoomId()
    const meta0 = rid0 ? roomMetaById.get(rid0) : null
    const payload = {}
    const source = targetId ? (target && target.sessionIds && target.sessionIds[0]) : selectedId
    if (source) payload.source_session_id = source
    if (targetId) payload.require_source = true
    if (!targetId && meta0 && meta0.kind === 'legacy-group' && rid0) payload.room_id = rid0
    const finishNewRoom = function (sid) {
      if (typeof sid !== 'string' || !sid) throw Object.assign(new Error(t('roomNewFailed')), { serverMessage: t('roomNewFailed') })
      if (ticket !== navigationSeq.current) {
        reloadRooms()
        setNewRoomBusy(false)
        return sid
      }
      const newRid = roomIdForAnchor(sid)
      const mode = opts && opts.keepMode === false ? 'dm:deepseek' : roomModeFromState(groupMode, effectiveEmployee)
      setPendingNewAnchor(sid)
      writeRoomMode(newRid, mode)
      applyRoomMode(newRid, mode, sid, false)
      reloadRooms()
      setNewRoomBusy(false)
      setActionError(null)
      return sid
    }
    const failNewRoom = function (e) {
      setNewRoomBusy(false)
      if (ticket === navigationSeq.current) setActionError({ sessionId: selectedId, text: errorTextForRoom(e, 'roomNewFailed') })
      return null
    }
    // Prefer the native client Sessions service: it attaches the new
    // session to its workspace and publishes its list row before resolving.
    const cwdHint = (selected && selected.cwd) || (meta0 && meta0.cwd) || ''
    let wsId = targetId || ''
    if (!wsId && cwdHint && workspaces && Array.isArray(workspaces.items)) {
      const want = normalizePath(cwdHint)
      for (let i = 0; i < workspaces.items.length; i++) {
        const item = workspaces.items[i]
        if (item && normalizePath(item.path) === want && want) { wsId = item.workspaceId; break }
      }
    }
    if (!wsId && workspaces && Array.isArray(workspaces.items) && workspaces.items[0] && workspaces.items[0].workspaceId) wsId = workspaces.items[0].workspaceId
    const createViaHost = function () {
      if (targetId && !source) return Promise.resolve(failNewRoom(new Error(t('roomNewFailed'))))
      return postJsonRemote(ROOM_NEW_URL, payload).then(function (json) {
        return finishNewRoom(json && (json.anchor_session_id || json.session_id))
      }).catch(failNewRoom)
    }
    if (typeof props.createSession === 'function' && wsId) {
      return Promise.resolve().then(function () { return props.createSession({ workspaceId: wsId }) }).then(function (sid) {
        // Never reuse an occupied blank anchor.
        const occupied = !sid || sid === selectedId || roomMetaByAnchor.has(sid) || !!(knownBindings.get(sid) && knownBindings.get(sid).bound) || remoteKnownRef.current.has(sid)
        if (occupied) { return createViaHost() }
        return finishNewRoom(sid)
      }).catch(failNewRoom)
    }
    return createViaHost()
  }
  const newDeepSeek = function () { return newRoom() }
  const goOccupied = function () { if (occupiedId && occupiedVisible) selectSession(occupiedId) }

  return {
    newRoom, enterNative, newDeepSeek, adoptNativeSession, goOccupied,
    enterGroupMode, openGroupHub, openGroupMemberDm, sendGroupMessage, cancelGroupRun,
    synthesizeGroupRun, updateGroupSettings, createGroup, archiveRoom,
  }
}
