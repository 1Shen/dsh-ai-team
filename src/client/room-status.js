import React from 'react'
import { useRoomStatusSummary } from './codex-model.js'
import { aggregateDeepSeek, codexTabStatus } from './session-status.js'
import { aggregateRemote } from './remote-status.js'
import { REMOTE_ACTIVE_STATES } from './i18n.js'
import { postJson } from './api.js'
const useEffect = React.useEffect
export function useRoomStatus(state, navigation, rooms) {
  const {
    selectedId, groupNonce, roomsNonce, summaryNonce, sendingHere,
    remoteSendingHere, codexSendingHere, codexStoppingHere, t, statuses,
    codexQuotaState, gemAgg, remoteData, remoteHealth, scheme,
    roomMetaById, roomMetaByAnchor, workspaces, selectedGroupId, setGroupMode,
    setSelectedGroupId, setSelectedId, setDirectDmEmployee,
  } = state
  const { currentRoomId } = navigation
  void rooms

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
      setDirectDmEmployee('')
    }
  }, [workspaces, selectedId, selectedGroupId, roomMetaById, setDirectDmEmployee, setGroupMode, setSelectedGroupId, setSelectedId])

  return {
    statusFor, activeRoomMeta, activeRoomId, activity, schemeClass,
  }
}
