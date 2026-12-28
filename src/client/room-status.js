import React from 'react'
import { useRoomStatusSummary } from './codex-model.js'
import { aggregateDeepSeek, codexTabStatus } from './session-status.js'
import { aggregateRemote } from './remote-status.js'
import { REMOTE_ACTIVE_STATES, ROOM_ARCHIVE_URL } from './i18n.js'
import { postJson, postJsonRemote } from './api.js'
import { shortId } from './format.js'
import { roomIdForAnchor } from './session-store.js'
const useEffect = React.useEffect
const useState = React.useState
export function useRoomStatus(state, navigation, rooms) {
  const {
    selectedId, groupNonce, roomsNonce, summaryNonce, sendingHere,
    remoteSendingHere, codexSendingHere, codexStoppingHere, t, statuses,
    codexQuotaState, gemAgg, remoteData, remoteHealth, scheme,
    roomMetaById, roomMetaByAnchor, workspaces, selectedGroupId, setGroupMode,
    setSelectedGroupId, setSelectedId, reloadRooms, setHandoffNotice, setActionError,
    roomRows, props,
  } = state
  const { currentRoomId } = navigation
  const { newRoom } = rooms

  const activity = useRoomStatusSummary(currentRoomId(), selectedId,
    [groupNonce, roomsNonce, summaryNonce, sendingHere, remoteSendingHere, codexSendingHere, codexStoppingHere].join(':'))
  const statusFor = function (id) {
    const state = activity?.[id] || (id === 'ds_intranet' ? activity?.intranet : null)
    const dot = (level, key) => ({ level, key, label: t(key), spinning: level === 'busy' })
    if (id === 'ds_intranet' && state?.pendingApproval) return dot('warn', 'remoteStatusPending')
    if (state?.running || activity?.group?.activeMembers?.includes(id) ||
        (id === 'codex' && codexSendingHere) || (id === 'gemini' && sendingHere) ||
        (id === 'ds_intranet' && remoteSendingHere)) return dot('busy', 'dsWorking')
    if (state?.lastError) return dot('error', 'groupStatusFailed')
    if (id === 'deepseek') {
      const ds = aggregateDeepSeek([selectedId], statuses)
      return dot(ds.level === 'idle' && statuses?.get(selectedId) ? 'ok' : ds.level, ds.key)
    }
    if (id === 'codex') {
      if (state?.available === false) return dot('error', 'codexStatusUnknown')
      if (state?.loggedIn === false || state?.quotaCode === 'cli-not-logged-in') return dot('warn', 'codexStatusLoggedOut')
      if (state?.quotaCode === 'exhausted') return dot('warn', 'codexStatusNoQuota')
      if (state?.available && state.loggedIn) return dot('ok', 'codexStatusOk')
      if (state && !state.available && !state.loggedIn && !codexQuotaState.data?.quota?.ok) return dot('idle','codexStatusUnknown')
      const cs = codexTabStatus(codexQuotaState.error ? null : codexQuotaState.data, null)
      return dot(cs.level, cs.key)
    }
    if (id === 'gemini') return state?.busyOther ? dot('warn','gsBusy') : state ? dot('ok','gsIdle') : dot(gemAgg.level, gemAgg.key)
    const localTasks = remoteData?.tasks || []
    const pending = (remoteData?.pending || []).filter(row => row.caller_session_id === selectedId)
    const ra = aggregateRemote(remoteHealth, remoteData && { ...remoteData, active_count: 0, pending })
    if (localTasks.some(row => row.state !== 'pending' && REMOTE_ACTIVE_STATES.includes(row.state))) return dot('busy', 'remoteStatusActive')
    return dot(ra.level, ra.key)
  }
  const schemeClass = scheme === 'dark' ? ' ec-dark' : (scheme === 'light' ? ' ec-light' : '')
  const activeRoomId = currentRoomId()
  useEffect(() => {
    postJson('/agy-panel/api/gemini-web/active', { roomId: activeRoomId }).catch(() => {})
  }, [activeRoomId])
  const activeRoomMeta = activeRoomId ? (roomMetaById.get(activeRoomId) || (selectedId ? roomMetaByAnchor.get(selectedId) : null) || null) : null
  const paneSelectedId = (!selectedId && activeRoomId && activeRoomMeta && activeRoomMeta.kind === 'legacy-group') ? ('room:' + activeRoomId) : selectedId
  const [archivingSessionId, setArchivingSessionId] = useState('')
  const [pendingArchiveConfirm, setPendingArchiveConfirm] = useState(null)

  // If the active native session or its room anchor gets archived (e.g. via
  // DSH's native right-click context menu), immediately exit groupMode and
  // clear selection so the default picker moves to the next active session.
  useEffect(function () {
    const archived = workspaces && Array.isArray(workspaces.archivedSessionIds) ? workspaces.archivedSessionIds : []
    if (!archived.length) return
    const set = new Set(archived)
    const curMeta = selectedGroupId ? roomMetaById.get(selectedGroupId) : null
    const activeAnchor = selectedId || (curMeta && curMeta.anchorSessionId) || ''
    if (activeAnchor && set.has(activeAnchor)) {
      setGroupMode(false)
      setSelectedGroupId('')
      setSelectedId('')
    }
  }, [workspaces, selectedId, selectedGroupId, roomMetaById])

  const handleArchiveSession = function (sessionObj, opts) {
    if (!sessionObj || !sessionObj.id) return
    const sid = sessionObj.id
    const title = sessionObj.displayTitle || sessionObj.title || shortId(sid, 18)
    setArchivingSessionId(sid)
    if (sessionObj.legacyRoom && sessionObj.roomId) {
      postJsonRemote(ROOM_ARCHIVE_URL, { room_id: sessionObj.roomId, archived: true }).then(function () {
        setArchivingSessionId('')
        if (selectedGroupId === sessionObj.roomId) {
          setGroupMode(false)
          setSelectedGroupId('')
          setSelectedId('')
        }
        reloadRooms()
        setHandoffNotice({ text: t('archiveSuccess'), at: Date.now() })
      }, function (err) {
        setArchivingSessionId('')
        setActionError({ sessionId: selectedId, text: (err && err.message) || t('archiveFailed') })
      })
      return
    }
    if (typeof props.archiveSession !== 'function') {
      setArchivingSessionId('')
      setActionError({ sessionId: selectedId, text: t('archiveFailed') })
      return
    }
    const owner = workspaces && (workspaces.items || []).find(function (w) { return (w.sessionIds || []).includes(sid) })
    const replaceLast = owner && owner.workspaceId && !roomRows.some(function (row) {
      return row.session.id !== sid && owner.sessionIds.includes(row.session.id)
    })
    Promise.resolve().then(function () {
      return props.archiveSession(sid, opts)
    }).then(function () {
      setArchivingSessionId('')
      setPendingArchiveConfirm(null)
      const rid = roomIdForAnchor(sid)
      if (replaceLast) {
        return newRoom({ workspaceId: owner.workspaceId })
      }
      if (selectedId === sid || selectedGroupId === rid) {
        setGroupMode(false)
        setSelectedGroupId('')
        setSelectedId('')
      }
      reloadRooms()
      setHandoffNotice({ text: t('archiveSuccess'), at: Date.now() })
    }, function (err) {
      setArchivingSessionId('')
      const rpcCode = err && err.rpcError && typeof err.rpcError.code === 'string' ? err.rpcError.code : ''
      const msg = err && err.message ? String(err.message) : ''
      if (!(opts && opts.stopActivity) && (rpcCode === 'workspace/session-active' || /session-active/i.test(msg))) {
        setPendingArchiveConfirm({ session: sessionObj, title: title })
        return
      }
      setPendingArchiveConfirm(null)
      setActionError({ sessionId: selectedId, text: t('archiveFailed') })
    })
  }

  return {
    paneSelectedId, handleArchiveSession, archivingSessionId, statusFor, activeRoomMeta,
    activeRoomId, activity, pendingArchiveConfirm, setPendingArchiveConfirm, schemeClass,
  }
}
