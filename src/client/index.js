import React from 'react'
const h = React.createElement
const useState = React.useState
const useEffect = React.useEffect
const useRef = React.useRef
import { CODEX_CANCEL_URL, CODEX_DEFAULT_SANDBOX, CODEX_PREFS_URL, CODEX_RESET_URL, CODEX_SANDBOX_LABEL_KEYS, CODEX_SEND_URL, EMPLOYEES, GROUP_CANCEL_URL, GROUP_CLAIM_CODE_URL, GROUP_CREATE_URL, GROUP_SEND_URL, GROUP_SYNTHESIZE_URL, GROUP_UPDATE_URL, ID, INBOX_HIDDEN_POLL_MS, INBOX_POLL_MS, INBOX_URL, KIND, LS_COLLAPSED, LS_LAST_EMPLOYEE, LS_LAST_SESSION, LS_MODEL, MAX_MESSAGE_CHARS, NS, REMOTE_ACTIVE_STATES, REMOTE_NEW_URL, REMOTE_NOTICE_MS, REMOTE_REFRESH_DEBOUNCE_MS, REMOTE_REFRESH_URL, REMOTE_SEND_URL, ROOM_ANCHOR_URL, ROOM_ARCHIVE_URL, ROOM_MODE_URL, ROOM_NEW_URL, en, setTranslate, translate, zhNative } from './i18n.js'
import { EcDraftStore, aggregateDeepSeek, aggregateGemini, aggregateRemote, anyKnownRunning, baseName, buildWorkspaceTree, codexTabStatus, currentMainViewSessionId, dsCodeOfStatus, fillDeepSeekDraftWith, filterVisibleSessions, friendlyError, getJsonSameOrigin, groupActiveRunsOf, handoffTextFromGemini, isRunningTurn, knownBindings, knownBindingsVersion, mergeDraftText, mergeRemoteKnown, nonBlankClipboardText, normalizeGroupBy, normalizePath, normalizeRoomMode, postJson, postJsonRemote, pruneRemoteCodes, readCollapsed, readInitialSessionView, readLocal, readRoomModes, readStoredEmployee, readStoredModel, remoteErrorNeedsRefresh, remoteErrorText, roomIdForAnchor, roomModeFromState, roomModeToEmployee, selectSelf, shortId, useBindingsSummary, useGroupSnapshot, useKnownBindings, useLocaleRevision, useNow, useRemoteHealth, useRemoteSnapshot, useRoomsSnapshot, useSessionSnapshot, useStd, workspaceBranchIdsForSession, writeLocal, writeRoomMode, writeSessionViewPrefs } from './api.js'
import { Avatar, EcErrorBoundary, EmployeesGlyph, EyeGlyph, NoSessionPlaceholder, RightPaneView } from './primitives.js'
import { GroupGlyph, RoomModeBar, SessionsPane, WorkspaceShell, WorkspaceTopBar } from './navigation.js'
import { CodexWorkspace, GeminiWorkspace, RemoteStatePill, RemoteWorkspace, codexDiagFlags, codexErrorText, knownCodexBindings, rememberCodexBinding, useCodexQuota, useCodexSnapshot, useRoomStatusSummary } from './workspaces.js'
import { DeepSeekNativeConversation, DeepSeekNativeHost, DeepSeekWorkspace, DeepSeekWorkspaceNative, ProcessDrawer, clearDiagReportTimer, installDiagPanelProbe, pushDiagError, scheduleDiagReport, setDiagLastActive, setDiagPluginNavIntent } from './deepseek-embed.js'
import { MemoryRepoDrawer, PendingInboxBar, PendingInboxDrawer, buildRows } from './drawers.js'
import { GroupWorkspace } from './group.js'

import cssText from './styles.css'
const CSS = cssText
const memberPanelKey = 'ec.group.members.open.v1'
export function EmployeeCenterPage(props) {
  const t = (props && props.t) || translate
  useLocaleRevision(props.locale)
  const rootRef = useRef(null)
  const openSession = props.openSession
  const startSession = props.startSession
  const fillDeepSeekDraft = props.fillDeepSeekDraft
  // Standard hooks are injected by name: use<Source> for every provided source.
  const sessionsState = useStd(props, 'useSessions', selectSelf, null)
  const statuses = useStd(props, 'useSessionStatus', selectSelf, null)
  const workspaces = useStd(props, 'useWorkspaces', selectSelf, null)
  const scheme = useStd(props, 'useTheme', function (s) { return s && s.active ? s.active.colorScheme : '' }, '')
  const mobile = typeof props.useMobile === 'function' ? !!props.useMobile() : false
  const known = useKnownBindings()

  const [width, setWidth] = useState(0)
  const [employee, setEmployee] = useState(readStoredEmployee)
  const [selectedId, setSelectedId] = useState('')
  const [mobilePage, setMobilePage] = useState('list')
  const collapsedPair = useState(readCollapsed)
  const collapsed = collapsedPair[0]
  const setCollapsed = collapsedPair[1]
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [processOpen, setProcessOpen] = useState(false)
  const [jumpJob, setJumpJob] = useState('')
  const compErrPair = useState(null)
  const composerError = compErrPair[0]
  const setComposerError = compErrPair[1]
  const actErrPair = useState(null)
  const actionError = actErrPair[0]
  const setActionError = actErrPair[1]
  const sendPair = useState('')
  const sendingFor = sendPair[0]
  const setSendingFor = sendPair[1]
  const stopPair = useState('')
  const stoppingFor = stopPair[0]
  const setStoppingFor = stopPair[1]
  const newPair = useState('')
  const newingFor = newPair[0]
  const setNewingFor = newPair[1]
  const awaitingPair = useState(null)
  const awaiting = awaitingPair[0]
  const setAwaiting = awaitingPair[1]
  const modelPair = useState(readStoredModel)
  const model = modelPair[0]
  const setModel = modelPair[1]
  const focusPair = useState(0)
  const focusTick = focusPair[0]
  const setFocusTick = focusPair[1]
  const draftTickPair = useState(0)
  const setDraftTick = draftTickPair[1]
  const scrollPair = useState(0)
  const scrollReset = scrollPair[0]
  const setScrollReset = scrollPair[1]
  const viewPrefsPair = useState(readInitialSessionView)
  const viewPrefs = viewPrefsPair[0]
  const setViewPrefs = viewPrefsPair[1]
  const noticePair = useState(null)
  const handoffNotice = noticePair[0]
  const setHandoffNotice = noticePair[1]
  const summaryPair = useState(0)
  const summaryNonce = summaryPair[0]
  const setSummaryNonce = summaryPair[1]
  // --- v2.1 出差 DS page state (all local; verification codes are ONLY in a ref) ---
  const remoteDraftTickPair = useState(0)
  const setRemoteDraftTick = remoteDraftTickPair[1]
  const remoteDraftsRef = useRef(EcDraftStore('dm:ds_intranet'))
  const [remoteApprovalIntranet, setRemoteApprovalIntranet] = useState(false)
  const [remoteSendingFor, setRemoteSendingFor] = useState('')
  const [remoteNewingFor, setRemoteNewingFor] = useState('')
  const [remoteRefreshing, setRemoteRefreshing] = useState(false)
  const remoteRefreshLockRef = useRef(0)
  const [remoteNewOptimistic, setRemoteNewOptimistic] = useState({})
  const [remoteComposerError, setRemoteComposerError] = useState(null)
  const [remoteActionError, setRemoteActionError] = useState(null)
  const [remoteNotice, setRemoteNotice] = useState(null)
  const remoteCodesRef = useRef(new Map())
  const remoteCodesTickPair = useState(0)
  const setRemoteCodesTick = remoteCodesTickPair[1]
  const remoteKnownRef = useRef(new Map())
  const remoteHealthHook = useRemoteHealth()
  const remoteHealth = remoteHealthHook.health
  const healthChecked = remoteHealth.checked === true
  const healthAvailable = remoteHealth.available === true
  const remoteConfigured = remoteHealth.configured !== false
  // Never leave the panel without an employee: while health is unknown or
  // failed, an explicitly stored 'ds_intranet' renders the default employee.
  const effectiveEmployee = (employee === 'ds_intranet' && !healthAvailable) ? 'deepseek' : employee
  const draftsRef = useRef(EcDraftStore('dm:gemini'))
  const lastAutoExpandRef = useRef('')
  // --- v22 ChatGPT (Codex) private chat state (scoped by session id) ---
  const codexDraftsRef = useRef(EcDraftStore('dm:codex'))
  const [codexSendingFor, setCodexSendingFor] = useState('')
  const [codexStoppingFor, setCodexStoppingFor] = useState('')
  const [codexResettingFor, setCodexResettingFor] = useState('')
  const [codexAwaiting, setCodexAwaiting] = useState(null)
  const [codexComposerError, setCodexComposerError] = useState(null)
  const [codexActionError, setCodexActionError] = useState(null)
  const [codexBindingsVersion, setCodexBindingsVersion] = useState(0)
  // Pending Gemini -> DeepSeek draft handoff. Each click owns a token +
  // AbortController; leaving DeepSeek / changing session / unmounting /
  // starting another handoff aborts it (no setDraft, no clipboard, no notice).
  const handoffAbortRef = useRef(null)
  const employeeRef = useRef(employee)
  const selectedIdRef = useRef(selectedId)
  employeeRef.current = effectiveEmployee
  selectedIdRef.current = selectedId
  const abortHandoff = function () {
    const token = handoffAbortRef.current
    handoffAbortRef.current = null
    if (!token) return
    token.aborted = true
    if (token.controller) {
      try { token.controller.abort() } catch (e) { /* ignore */ }
    }
  }

  // v16: opening the employee center lands on the room's GROUP chat by
  // default (only an explicit room-mode click switches to a private tab).
  // Group mode stays an independent UI state, never persisted into
  // ec.last.employee.v1. Declared before hooks that pause private polling.
  const [groupMode, setGroupMode] = useState(true)
  // --- v7 P0 unified "等你决定" inbox: shared by employee + group views ---
  const [inboxOpen, setInboxOpen] = useState(false)
  const [inboxState, setInboxState] = useState({ items: [], loaded: false, loading: true, error: '' })
  const [inboxNotice, setInboxNotice] = useState('')
  const [inboxFocus, setInboxFocus] = useState(null)
  const inboxSeqRef = useRef(0)
  const inboxFocusSeqRef = useRef(0)
  const loadInbox = function () {
    const seq = ++inboxSeqRef.current
    return Promise.resolve().then(function () { return getJsonSameOrigin(INBOX_URL) }).then(function (json) {
      if (seq !== inboxSeqRef.current) return
      const items = Array.isArray(json && json.items) ? json.items.filter(function (x) { return x && typeof x === 'object' }) : []
      setInboxState({ items: items, loaded: true, loading: false, error: '' })
    }, function (err) {
      if (seq !== inboxSeqRef.current) return
      const msg = err && typeof err.serverMessage === 'string' && err.serverMessage
        ? err.serverMessage.slice(0, 200)
        : t('groupInboxLoadFailedShort')
      // Failure keeps the last successful items and never pretends count=0.
      setInboxState(function (prev) {
        return { items: prev.loaded ? prev.items : [], loaded: prev.loaded, loading: false, error: msg }
      })
    })
  }
  // 4s visible polling; hidden page drops to a 30s low-frequency tick and
  // refreshes immediately on return. Never every second; in-flight guarded.
  useEffect(function () {
    let stopped = false
    let timer = null
    let inFlight = false
    const isHidden = function () { return typeof document !== 'undefined' && document.visibilityState === 'hidden' }
    const clear = function () { if (timer) { clearTimeout(timer); timer = null } }
    const schedule = function (ms) { if (stopped) return; clear(); timer = setTimeout(tick, ms) }
    const tick = function () {
      if (stopped) return
      if (isHidden()) { schedule(INBOX_HIDDEN_POLL_MS); return }
      if (inFlight) return
      inFlight = true
      Promise.resolve(loadInbox()).then(function () {
        inFlight = false
        if (!stopped) schedule(INBOX_POLL_MS)
      }, function () {
        inFlight = false
        if (!stopped) schedule(INBOX_POLL_MS)
      })
    }
    const onVisibility = function () {
      if (stopped) return
      clear()
      if (isHidden()) schedule(INBOX_HIDDEN_POLL_MS)
      else tick()
    }
    tick()
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    return function () {
      stopped = true
      clear()
      inboxSeqRef.current += 1
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [props.locale])
  useEffect(function () {
    if (!inboxNotice) return undefined
    const timer = setTimeout(function () { setInboxNotice('') }, 6000)
    return function () { clearTimeout(timer) }
  }, [inboxNotice])
  // Batch binding summary (visible only, ~5s); silent fallback to snapshot memory.
  useBindingsSummary(!groupMode || !!awaiting || !!sendingFor, summaryNonce)

  const handleRemoteSnapshot = function (json, sid) {
    mergeRemoteKnown(remoteKnownRef.current, json, sid)
    if (pruneRemoteCodes(remoteCodesRef.current, json)) setRemoteCodesTick(function (v) { return v + 1 })
  }
  const handleRemoteUnavailable = function () { remoteHealthHook.hide() }
  const remoteHook = useRemoteSnapshot(selectedId, effectiveEmployee, healthAvailable && (!groupMode || remoteKnownRef.current.has(selectedId)), handleRemoteSnapshot, handleRemoteUnavailable)

  // --- v3 G2 group workspace / shared memory / claim-code state ---
  const [selectedGroupId, setSelectedGroupId] = useState('')
  const [groupNonce, setGroupNonce] = useState(0)
  const [groupCreateOpen, setGroupCreateOpen] = useState(false)
  const [groupPanelOpen, setGroupPanelOpen] = useState(() => readLocal(memberPanelKey) !== 'false')
  const [repoOpen, setRepoOpen] = useState(false)
  const [roomsNonce, setRoomsNonce] = useState(0)
  const roomsState = useRoomsSnapshot(true, roomsNonce)
  const [newRoomBusy, setNewRoomBusy] = useState(false)
  const [pendingNewAnchor, setPendingNewAnchor] = useState('')
  const reloadRooms = function () { setRoomsNonce(function (v) { return v + 1 }) }
  const roomMetas = Array.isArray(roomsState.rooms) ? roomsState.rooms : []
  const roomMetaById = new Map()
  const roomMetaByAnchor = new Map()
  for (let i = 0; i < roomMetas.length; i++) {
    const rm = roomMetas[i]
    if (!rm || typeof rm.id !== 'string') continue
    roomMetaById.set(rm.id, rm)
    if (typeof rm.anchorSessionId === 'string' && rm.anchorSessionId) roomMetaByAnchor.set(rm.anchorSessionId, rm)
  }
  const selectedNativeHint = selectedId && sessionsState && sessionsState.byId ? sessionsState.byId[selectedId] : null
  const selectedMetaHint = selectedId ? roomMetaByAnchor.get(selectedId) : null
  const roomTitleHint = (selectedMetaHint && (selectedMetaHint.title || selectedMetaHint.name)) ||
    (selectedNativeHint && (selectedNativeHint.displayTitle || selectedNativeHint.title)) || ''
  const groupState = useGroupSnapshot(groupMode, selectedGroupId, groupNonce, selectedId, roomTitleHint)
  const groupSelectedGroup = groupMode && selectedGroupId && groupState.group && groupState.group.id === selectedGroupId ? groupState.group : null
  const groupActiveRunIds = groupSelectedGroup
    ? (Array.isArray(groupSelectedGroup.activeRunIds) && groupSelectedGroup.activeRunIds.length
      ? groupSelectedGroup.activeRunIds.map(String)
      : groupActiveRunsOf(groupSelectedGroup).map(function (r) { return String(r.id) }))
    : []
  const groupActiveRunIdsKey = groupActiveRunIds.join(',')
  const prevGroupActiveRunIdsRef = useRef({ groupId: '', ids: [] })
  useEffect(function () {
    if (!selectedId) return
    const byAnchor = roomMetaByAnchor.get(selectedId)
    const rid = byAnchor && byAnchor.id ? byAnchor.id : roomIdForAnchor(selectedId)
    if (rid && selectedGroupId !== rid) setSelectedGroupId(rid)
  }, [selectedId, roomsState.rooms])
  // v16 initial room selection for the default group view: once room
  // metadata is available, pick the room matching the current/remembered
  // native session, else the first non-archived room. Never leaves the
  // default view in DeepSeek private chat just because that was the last
  // mode used.
  useEffect(function () {
    if (!groupMode || selectedGroupId) return
    if (roomsState.loading) return
    const rooms = (Array.isArray(roomsState.rooms) ? roomsState.rooms : []).filter(function (r) { return r && r.id && r.archived !== true })
    if (!rooms.length) return
    const bySel = selectedId ? roomMetaByAnchor.get(selectedId) : null
    let chosen = bySel || null
    if (!chosen) {
      const remembered = readLocal(LS_LAST_SESSION)
      if (remembered) chosen = rooms.find(function (r) { return r.anchorSessionId === remembered }) || null
    }
    if (!chosen) chosen = rooms[0]
    setSelectedGroupId(chosen.id)
    if (chosen.anchorSessionId) setSelectedId(chosen.anchorSessionId)
  }, [groupMode, selectedGroupId, roomsState.loading, roomsState.rooms, selectedId])
  const groupHubIdsRef = useRef(new Set())
  const groupHubVersionPair = useState(0)
  const groupHubVersion = groupHubVersionPair[0]
  const setGroupHubVersion = groupHubVersionPair[1]
  const groupCodesRef = useRef(new Map())
  const groupClaimErrorsRef = useRef(new Map())
  const groupClaimAttemptedRef = useRef(new Set())
  const groupCodesTickPair = useState(0)
  const setGroupCodesTick = groupCodesTickPair[1]
  const addGroupHubId = function (id) {
    if (typeof id !== 'string' || !id || groupHubIdsRef.current.has(id)) return
    groupHubIdsRef.current.add(id)
    setGroupHubVersion(function (v) { return v + 1 })
  }
  const reloadGroups = function () { setGroupNonce(function (v) { return v + 1 }) }
  let groupPendingSig = ''
  if (groupMode && groupSelectedGroup && groupSelectedGroup.activeRun && typeof groupSelectedGroup.activeRun.id === 'string') {
    const gRun = groupSelectedGroup.activeRun
    groupPendingSig = gRun.id + '::' + (Array.isArray(gRun.members) ? gRun.members : []).filter(function (m) { return m && m.status === 'pending_approval' }).map(function (m) { return m.memberId }).join(',')
  }
  const groupRunning = (Array.isArray(groupState.groups) ? groupState.groups : []).some(function (g) { return g && (g.activeRunStatus === 'running' || g.activeRunStatus === 'queued') })
  useEffect(function () {
    // Leaving group mode (to a private thread) also drops one-time codes
    // and claim errors: they belong to the visible approval card only.
    const g = groupSelectedGroup
    const run = g && g.activeRun
    const pendingKeys = new Set()
    if (g && run && Array.isArray(run.members)) run.members.forEach(function (m) { if (m && m.status === 'pending_approval') pendingKeys.add(run.id + '|' + m.memberId) })
    let changed = false
    groupCodesRef.current.forEach(function (v, k) { if (!pendingKeys.has(k)) { groupCodesRef.current.delete(k); changed = true } })
    groupClaimErrorsRef.current.forEach(function (v, k) { if (!pendingKeys.has(k)) { groupClaimErrorsRef.current.delete(k); changed = true } })
    if (changed) setGroupCodesTick(function (v) { return v + 1 })
  }, [groupMode, groupSelectedGroup])
  function claimGroupCode(gid, runId, memberId, key) {
    postJsonRemote(GROUP_CLAIM_CODE_URL, { group_id: gid, run_id: runId, member_id: memberId }).then(function (json) {
      if (json && typeof json.code === 'string' && json.code) {
        groupCodesRef.current.set(key, { code: json.code, expiresAt: typeof json.expires_at === 'string' ? json.expires_at : '', createdAt: Date.now() })
      } else {
        groupClaimErrorsRef.current.set(key, t('groupClaimUnavailable'))
      }
      setGroupCodesTick(function (v) { return v + 1 })
      reloadGroups()
    }, function (err) {
      groupClaimErrorsRef.current.set(key, remoteErrorText(t, err, 'groupClaimUnavailable'))
      setGroupCodesTick(function (v) { return v + 1 })
    })
  }
  useEffect(function () {
    if (!groupMode || !groupSelectedGroup || !selectedGroupId) return
    const run = groupSelectedGroup.activeRun
    if (!run || !run.id || !Array.isArray(run.members)) return
    run.members.forEach(function (m) {
      if (!m || m.status !== 'pending_approval' || !m.memberId) return
      const key = run.id + '|' + m.memberId
      if (groupClaimAttemptedRef.current.has(key)) return
      groupClaimAttemptedRef.current.add(key)
      claimGroupCode(groupSelectedGroup.id, run.id, m.memberId, key)
    })
  }, [groupMode, selectedGroupId, groupPendingSig])

  // Measure the panel itself (not the window): the container-query root also
  // carries container-type:inline-size, and JS picks the structural branch.
  useEffect(function () {
    const el = rootRef.current
    if (!el) return undefined
    const measure = function () {
      let w = 0
      try { w = el.getBoundingClientRect().width || el.clientWidth || 0 } catch (e) { w = 0 }
      setWidth(function (prev) { return Math.abs(prev - w) < 1 ? prev : w })
    }
    measure()
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure)
      ro.observe(el)
      return function () { try { ro.disconnect() } catch (e) { /* ignore */ } }
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', measure)
      return function () { window.removeEventListener('resize', measure) }
    }
    return undefined
  }, [])

  const mainViewId = currentMainViewSessionId(sessionsState)
  const visible = React.useMemo(function () {
    // v9: a native anchor stays blank when the room has only Gemini/group/
    // intranet activity (the DeepSeek transcript never receives a message).
    // Keep every anchor that the employee center knows as an active room,
    // bound Gemini conversation, or remote-activity caller; otherwise
    // switching away would hide that existing room from the list.
    const keepIds = []
    if (selectedId) keepIds.push(selectedId)
    else if (mainViewId) keepIds.push(mainViewId)
    if (pendingNewAnchor) keepIds.push(pendingNewAnchor)
    for (let i = 0; i < roomMetas.length; i++) {
      const rm = roomMetas[i]
      if (rm && typeof rm.anchorSessionId === 'string' && rm.anchorSessionId) keepIds.push(rm.anchorSessionId)
    }
    if (known && typeof known.forEach === 'function') {
      known.forEach(function (kb, id) { if (id && kb && kb.bound) keepIds.push(id) })
    }
    if (remoteKnownRef.current && typeof remoteKnownRef.current.forEach === 'function') {
      remoteKnownRef.current.forEach(function (value, id) { if (id) keepIds.push(id) })
    }
    // v22: blank anchors that own a ChatGPT private binding stay listed too.
    knownCodexBindings.forEach(function (value, id) { if (id) keepIds.push(id) })
    const base = filterVisibleSessions(sessionsState, workspaces, keepIds)
    const hubs = groupHubIdsRef.current
    const hidden = Array.isArray(roomsState.hiddenSessionIds) ? roomsState.hiddenSessionIds : []
    const hiddenSet = new Set(hidden)
    return base.filter(function (s) {
      if (hubs && hubs.size && hubs.has(s.id)) return false
      if (hiddenSet.has(s.id)) return false
      return true
    })
  }, [sessionsState, workspaces, selectedId, mainViewId, groupHubVersion, roomsState.hiddenSessionIds, roomsState.rooms, known, knownBindingsVersion, codexBindingsVersion, pendingNewAnchor])

  // Default selection: the local session the user was viewing before entering
  // the panel (retainedBy.mainView > 0), else the last remembered selection,
  // else the most recently active known Gemini-bound session, else the first.
  useEffect(function () {
    // v8: a migrated legacy room can be open in group mode with no native
    // anchor yet (selectedId ''). The unified default picker must not jump
    // to a unrelated native room in that case.
    if (groupMode && selectedGroupId) return
    // A migrated room's freshly claimed private anchor may not be present
    // in the native session list yet; never override the deliberate room
    // selection with an unrelated default native session.
    const selectedLegacyMeta = selectedGroupId ? roomMetaById.get(selectedGroupId) : null
    if (selectedId && selectedLegacyMeta && selectedLegacyMeta.kind === 'legacy-group') return
    // v9: a just-created embedded conversation may arrive from the session
    // stream a beat after /api/rooms/new returns; never replace it with an
    // older default session in the meantime.
    if (pendingNewAnchor && selectedId === pendingNewAnchor) return
    if (!visible.length) {
        if (selectedId) setSelectedId('')
        return
    }
    let has = false
    for (let i = 0; i < visible.length; i++) if (visible[i].id === selectedId) { has = true; break }
    if (has) return
    let pick = null
    for (let i = 0; i < visible.length; i++) {
      const rb = visible[i].retainedBy
      if (rb && rb.mainView > 0) { pick = visible[i]; break }
    }
    if (!pick) {
      const remembered = readLocal(LS_LAST_SESSION)
      if (remembered) {
        for (let i = 0; i < visible.length; i++) if (visible[i].id === remembered) { pick = visible[i]; break }
      }
    }
    if (!pick) {
      let best = null
      let bestAt = -Infinity
      for (let i = 0; i < visible.length; i++) {
        const kb = knownBindings.get(visible[i].id)
        if (!kb || !kb.bound) continue
        const at = Number(visible[i].updatedAt) || 0
        if (at > bestAt) { bestAt = at; best = visible[i] }
      }
      pick = best
    }
    if (!pick) pick = visible[0]
    setSelectedId(pick.id)
  }, [visible, selectedId, pendingNewAnchor])

  useEffect(function () {
    if (!pendingNewAnchor) return
    if (sessionsState && sessionsState.byId && sessionsState.byId[pendingNewAnchor]) setPendingNewAnchor('')
  }, [sessionsState, pendingNewAnchor])

  useEffect(function () {
    if (selectedId) writeLocal(LS_LAST_SESSION, selectedId)
  }, [selectedId])

  // When the selection changes, expand every workspace on the selected
  // branch (direct owner + ancestors) so the selected row is visible. A
  // manual collapse of the already-selected branch is not undone.
  useEffect(function () {
    if (!selectedId) return
    if (lastAutoExpandRef.current === selectedId) return
    // Do not mark the selection as handled until its direct workspace is
    // actually found: workspaces may load after the sessions/selection.
    const branchIds = workspaceBranchIdsForSession(selectedId, workspaces)
    if (!branchIds || !branchIds.length) return
    lastAutoExpandRef.current = selectedId
    setViewPrefs(function (prev) {
      let changed = false
      const nextCollapsed = Object.assign({}, prev.collapsed)
      for (let i = 0; i < branchIds.length; i++) {
        if (nextCollapsed[branchIds[i]]) { delete nextCollapsed[branchIds[i]]; changed = true }
      }
      if (!changed) return prev
      const next = { groupBy: prev.groupBy, collapsed: nextCollapsed }
      writeSessionViewPrefs(next)
      return next
    })
  }, [selectedId, workspaces])

  const snap = useSessionSnapshot(selectedId, !!selectedId && !groupMode, { fast: !!awaiting && !groupMode })
  const data = snap.data
  // --- v22 ChatGPT private snapshot + shared quota/peak status ---
  const codexSnap = useCodexSnapshot(selectedId, !!selectedId && !groupMode && effectiveEmployee === 'codex')
  const codexQuotaState = useCodexQuota(true)
  const mode = (mobile || (width > 0 && width < 600)) ? 'narrow' : ((width > 0 && width < 880) ? 'mid' : 'wide')
  const activeTurn = data && data.active_turn && data.active_turn.status === 'running' ? data.active_turn : null
  const activeSessionId = activeTurn && typeof activeTurn.dsh_session_id === 'string' ? activeTurn.dsh_session_id : ''
  const turns = data && Array.isArray(data.turns) ? data.turns : []
  const runningHere = !!(data && (turns.some(isRunningTurn)
    || (data.status && (data.status.state === 'thinking' || data.status.state === 'tool'))
    || (activeTurn && activeTurn.dsh_session_id === selectedId)))
  const occupiedId = activeSessionId
  const busyOther = !!activeTurn && activeTurn.dsh_session_id !== selectedId
  const occupiedSession = occupiedId && sessionsState && sessionsState.byId ? sessionsState.byId[occupiedId] : null
  const busyTitle = occupiedSession ? (occupiedSession.displayTitle || occupiedSession.title || occupiedId) : (occupiedId ? shortId(occupiedId, 16) : '')
  const occupiedVisible = !!occupiedId && visible.some(function (s) { return s.id === occupiedId })
  const selected = selectedId && sessionsState && sessionsState.byId ? sessionsState.byId[selectedId] : null
  const selectedStatus = selected && statuses && typeof statuses.get === 'function' ? statuses.get(selected.id) : null
  const dsStatus = dsCodeOfStatus(selectedStatus)
  const summaryBusy = anyKnownRunning()
  const gemAgg = aggregateGemini(data, activeTurn, summaryBusy)

  // v8 unified conversation list: every native session is a room; enrich
  // rows with Host room metadata (title/preview/status) and append migrated
  // legacy rooms that have no visible native anchor yet.
  const baseRoomRows = buildRows(visible, known, statuses, 'deepseek', t, activeSessionId, remoteKnownRef.current)
  const roomRows = baseRoomRows.map(function (row) {
    const s = row.session
    const derivedId = roomIdForAnchor(s.id)
    const meta = roomMetaById.get(derivedId) || roomMetaByAnchor.get(s.id) || null
    const rid = meta && meta.id ? meta.id : derivedId
    const title = (meta && (meta.title || meta.name)) || s.displayTitle || s.title || shortId(s.id, 18)
    const metaUpdated = Math.max(Number(meta && meta.updatedAt) || 0, Number(meta && meta.lastMessageAt) || 0)
    const updatedAt = Math.max(Number(s.updatedAt) || 0, metaUpdated)
    const groupRunning = !!(meta && (meta.activeRunStatus === 'running' || meta.activeRunStatus === 'queued'))
    const session = Object.assign({}, s, { title: title, displayTitle: title, updatedAt: updatedAt, roomId: rid, roomKind: 'native' })
    const summary = (meta && meta.lastMessagePreview) ? ('群聊 · ' + String(meta.lastMessagePreview).slice(0, 80)) : row.summary
    return Object.assign({}, row, {
      session: session,
      roomId: rid,
      summary: summary,
      running: !!(row.running || groupRunning),
      employeeRunning: !!(row.employeeRunning || groupRunning),
      groupRunning: groupRunning,
    })
  })
  const archivedSessionSet = new Set(workspaces && Array.isArray(workspaces.archivedSessionIds) ? workspaces.archivedSessionIds : [])
  const extraRoomRows = []
  for (let i = 0; i < roomMetas.length; i++) {
    const meta = roomMetas[i]
    if (!meta || meta.kind !== 'legacy-group') continue
    if (meta.archived === true) continue
    if (meta.anchorSessionId && archivedSessionSet.has(meta.anchorSessionId)) continue
    if (meta.anchorSessionId && visible.some(function (s) { return s.id === meta.anchorSessionId })) continue
    const rid = meta.id
    const title = meta.title || meta.name || rid
    const updatedAt = Math.max(Number(meta.updatedAt) || 0, Number(meta.lastMessageAt) || 0)
    const groupRunning = meta.activeRunStatus === 'running' || meta.activeRunStatus === 'queued'
    const synthetic = {
      id: 'room:' + rid,
      title: title,
      displayTitle: title,
      cwd: meta.cwd || '',
      updatedAt: updatedAt,
      roomId: rid,
      roomKind: 'legacy-group',
      legacyRoom: true,
      blank: false,
      origin: '',
    }
    extraRoomRows.push({
      session: synthetic,
      bound: false,
      showBind: false,
      summary: meta.lastMessagePreview ? ('群聊 · ' + String(meta.lastMessagePreview).slice(0, 80)) : '',
      running: groupRunning,
      employeeRunning: groupRunning,
      groupRunning: groupRunning,
      roomId: rid,
    })
  }
  const rows = roomRows.concat(extraRoomRows)
  const pinnedIds = workspaces && Array.isArray(workspaces.pinnedSessionIds) ? workspaces.pinnedSessionIds : []
  const sessionTree = buildWorkspaceTree(viewPrefs.groupBy, workspaces, roomRows, pinnedIds, viewPrefs.collapsed, t, extraRoomRows)
  const awaitingHere = !!(awaiting && awaiting.sessionId === selectedId)
  const composerErr = composerError && composerError.sessionId === selectedId ? composerError.text : ''
  const actionErr = actionError && actionError.sessionId === selectedId ? actionError.text : ''
  const sendingHere = !!selectedId && sendingFor === selectedId
  const stoppingHere = !!selectedId && stoppingFor === selectedId
  const newingHere = !!selectedId && newingFor === selectedId
  const draft = selectedId ? (draftsRef.current.get(selectedId) || '') : ''
  const noticeText = handoffNotice && handoffNotice.text ? handoffNotice.text : ''

  // --- v22 ChatGPT derived values ---
  const codexRunningHere = !!(codexSnap.data && (codexSnap.data.running === true
    || (Array.isArray(codexSnap.data.turns) && codexSnap.data.turns.some(isRunningTurn))))
  const codexSendingHere = !!selectedId && codexSendingFor === selectedId
  const codexStoppingHere = !!selectedId && codexStoppingFor === selectedId
  const codexResettingHere = !!selectedId && codexResettingFor === selectedId
  const codexDraft = selectedId ? (codexDraftsRef.current.get(selectedId) || '') : ''
  const codexAwaitingHere = !!(codexAwaiting && codexAwaiting.sessionId === selectedId)
  const now = useNow(!groupMode && (!!activeTurn || runningHere || awaitingHere || codexRunningHere || codexAwaitingHere))
  const codexComposerErr = codexComposerError && codexComposerError.sessionId === selectedId ? codexComposerError.text : ''
  const codexActionErr = codexActionError && codexActionError.sessionId === selectedId ? codexActionError.text : ''
  // --- v2.1 出差 DS derived values ---
  const remoteData = remoteHook.data
  const remoteLoading = remoteHook.loading
  const remoteError = remoteHook.error
  const remoteCodes = remoteCodesRef.current
  const remoteDraft = selectedId ? (remoteDraftsRef.current.get(selectedId) || '') : ''
  const remoteSendingHere = !!selectedId && remoteSendingFor === selectedId
  const remoteNewingHere = !!selectedId && remoteNewingFor === selectedId
  const remoteConn = remoteData && remoteData.connectivity && typeof remoteData.connectivity === 'object' ? remoteData.connectivity : null
  const remoteComposerErr = remoteComposerError && remoteComposerError.sessionId === selectedId ? remoteComposerError.text : ''
  const remoteActErr = remoteActionError && remoteActionError.sessionId === selectedId ? remoteActionError.text : ''
  const remoteNoticeText = remoteNotice && remoteNotice.text ? remoteNotice.text : ''
  const remoteOptimistic = selectedId && remoteNewOptimistic[selectedId] ? remoteNewOptimistic[selectedId] : null
  let remoteDisabledReason = ''
  if (!selectedId) remoteDisabledReason = t('placeholderNoSession')
  else if (!remoteConfigured) remoteDisabledReason = t('remoteUnconfiguredHint')
  else if (remoteConn && remoteConn.state === 'offline') {
    remoteDisabledReason = (typeof remoteConn.error === 'string' && remoteConn.error)
      ? remoteConn.error.slice(0, 300) : t('remoteOfflineGeneric')
  }
  let remotePlaceholder = t('remotePlaceholder')
  if (!selectedId) remotePlaceholder = t('placeholderNoSession')
  else if (!remoteConfigured) remotePlaceholder = t('remotePlaceholderUnconfigured')
  else if (remoteConn && remoteConn.state === 'offline') remotePlaceholder = t('remotePlaceholderOffline')

  // Clear "已发送，等待开始" as soon as a new turn shows up (beforeCount /
  // last turn id / running turn). No wall-clock window that a fast previous
  // turn could satisfy.
  useEffect(function () {
    if (!awaiting || awaiting.sessionId !== selectedId || !data) return
    const list = Array.isArray(data.turns) ? data.turns : []
    const last = list.length ? list[list.length - 1] : null
    const lastId = last ? String(last.turn_id || '') : ''
    const hasRunning = list.some(isRunningTurn)
    const isNew = list.length > awaiting.beforeCount
    const lastChanged = !!lastId && lastId !== (awaiting.beforeLastTurnId || '')
    if (hasRunning || isNew || lastChanged) setAwaiting(null)
  }, [data, awaiting, selectedId])

  useEffect(function () {
    if (!awaiting) return undefined
    const target = awaiting
    const timer = setTimeout(function () {
      setAwaiting(function (a) { return a && a.sentAt === target.sentAt ? null : a })
      setComposerError(function (cur) { return cur || { sessionId: target.sessionId, text: t('awaitingTimeout') } })
    }, 15000)
    return function () { clearTimeout(timer) }
  }, [awaiting])

  // v22: clear the optimistic ChatGPT "sent" state as soon as the snapshot
  // reports a new turn / running state / the same message; timeout is honest.
  useEffect(function () {
    if (!codexAwaiting || codexAwaiting.sessionId !== selectedId || !codexSnap.data) return
    const list = Array.isArray(codexSnap.data.turns) ? codexSnap.data.turns : []
    const last = list.length ? list[list.length - 1] : null
    const hasRunning = codexSnap.data.running === true || list.some(function (x) { return x && x.status === 'running' })
    const isNew = list.length > codexAwaiting.beforeCount
    const sameText = !!(last && String(last.user_text || '') === codexAwaiting.text)
    if (hasRunning || isNew || sameText) setCodexAwaiting(null)
  }, [codexSnap.data, codexAwaiting, selectedId])
  useEffect(function () {
    if (!codexAwaiting) return undefined
    const target = codexAwaiting
    const timer = setTimeout(function () {
      setCodexAwaiting(function (a) { return a && a.sentAt === target.sentAt ? null : a })
      setCodexComposerError(function (cur) { return cur || { sessionId: target.sessionId, text: t('awaitingTimeout') } })
    }, 15000)
    return function () { clearTimeout(timer) }
  }, [codexAwaiting])
  // v22: remember sessions that own a ChatGPT binding so blank native anchors
  // stay listed after switching away (keepIds).
  useEffect(function () {
    if (!selectedId || !codexSnap.data) return
    if (rememberCodexBinding(selectedId, codexSnap.data.bound === true)) setCodexBindingsVersion(function (v) { return v + 1 })
  }, [selectedId, codexSnap.data])

  useEffect(function () {
    if (!handoffNotice) return undefined
    const timer = setTimeout(function () { setHandoffNotice(null) }, 7000)
    return function () { clearTimeout(timer) }
  }, [handoffNotice])

  // A pending Gemini -> DeepSeek draft handoff is tied to one session and
  // to the DeepSeek workspace; changing session or unmounting aborts it.
  useEffect(function () {
    abortHandoff()
  }, [selectedId])
  useEffect(function () {
    return function () { abortHandoff() }
  }, [])

  // If the saved employee was 'ds_intranet' but health failed, fall back to
  // DeepSeek once the probe has actually completed (never before: a slow
  // probe must not overwrite a valid stored choice).
  useEffect(function () {
    if (employee === 'ds_intranet' && healthChecked && !healthAvailable) {
      setEmployee('deepseek')
      writeLocal(LS_LAST_EMPLOYEE, 'deepseek')
      setProcessOpen(false)
    }
  }, [employee, healthChecked, healthAvailable])

  useEffect(function () {
    if (!remoteNotice) return undefined
    const timer = setTimeout(function () { setRemoteNotice(null) }, REMOTE_NOTICE_MS)
    return function () { clearTimeout(timer) }
  }, [remoteNotice])

  useEffect(function () {
    if (mode !== 'mid') setDrawerOpen(false)
  }, [mode])

  useEffect(function () {
    if (!drawerOpen || typeof document === 'undefined') return undefined
    const onKey = function (e) { if (e && e.key === 'Escape') setDrawerOpen(false) }
    document.addEventListener('keydown', onKey)
    return function () { document.removeEventListener('keydown', onKey) }
  }, [drawerOpen])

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
  const persistRoomMode = function (roomId, mode, anchorId) {
    if (!roomId) return Promise.resolve(null)
    writeRoomMode(roomId, mode)
    const payload = { room_id: roomId, mode: mode }
    if (anchorId) payload.anchor_session_id = anchorId
    if (roomTitleHint) payload.title = roomTitleHint
    return postJsonRemote(ROOM_MODE_URL, payload).then(function (json) {
      reloadRooms()
      return json
    }, function () {
      // The local mode choice still holds; next successful group snapshot
      // or explicit switch retries persistence. Never block switching UI.
      return null
    })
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
      setProcessOpen(false)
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
    if (emp !== 'gemini') setProcessOpen(false)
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
    // Private out-of-office DS pending: switch that room to dm:ds_intranet and
    // keep the same local anchor session so its task card is located.
    if (item.type === 'remote_approval' && item.source === 'remote' && !gid) {
      const sid = typeof item.callerSessionId === 'string' ? item.callerSessionId : ''
      if (!sid) { setInboxNotice(t('groupInboxRemoteNoSession')); return }
      if (!healthAvailable) { setInboxNotice(t('groupInboxRemoteOffline')); return }
      const rid = roomIdForAnchor(sid)
      applyRoomMode(rid, 'dm:ds_intranet', sid, false)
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
  const switchEmployee = function (id) {
    if (id !== 'gemini' && id !== 'deepseek' && id !== 'ds_intranet' && id !== 'codex') return
    if (id === 'ds_intranet' && !healthAvailable) return
    const rid = currentRoomId()
    const meta = rid ? roomMetaById.get(rid) : null
    if (meta && meta.kind === 'legacy-group' && !meta.anchorSessionId) {
      ensureLegacyAnchorFor(rid).then(function (anchor) {
        return applyRoomMode(rid, 'dm:' + id, anchor, true)
      }).catch(function (e) { setActionError({ sessionId: selectedId, text: errorTextForRoom(e, 'roomAnchorFailed') }) })
      return
    }
    const anchor = selectedId || (meta && meta.anchorSessionId) || ''
    applyRoomMode(rid, 'dm:' + id, anchor, true)
  }
  const setViewMode = function (nextMode) {
    const normalized = normalizeGroupBy(nextMode)
    if (!normalized) return
    setViewPrefs(function (prev) {
      if (prev.groupBy === normalized) return prev
      const next = { groupBy: normalized, collapsed: prev.collapsed }
      writeSessionViewPrefs(next)
      return next
    })
  }
  const toggleWorkspace = function (workspaceId) {
    if (!workspaceId) return
    setViewPrefs(function (prev) {
      const nextCollapsed = Object.assign({}, prev.collapsed)
      if (nextCollapsed[workspaceId]) delete nextCollapsed[workspaceId]
      else nextCollapsed[workspaceId] = true
      const next = { groupBy: prev.groupBy, collapsed: nextCollapsed }
      writeSessionViewPrefs(next)
      return next
    })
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
          ensureLegacyAnchorFor(rid).then(function (sid) {
            return applyRoomMode(rid, modeWanted, sid, false)
          }).catch(function (e) { setActionError({ sessionId: selectedId, text: errorTextForRoom(e, 'roomAnchorFailed') }) })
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
  const changeDraft = function (text) {
    const sid = selectedId
    if (!sid) return
    if (text) draftsRef.current.set(sid, text)
    else draftsRef.current.delete(sid)
    setDraftTick(function (v) { return v + 1 })
  }
  const fillDraft = function (text) {
    const sid = selectedId
    if (!sid) return
    const next = String(text || '')
    if (next) draftsRef.current.set(sid, next)
    else draftsRef.current.delete(sid)
    setDraftTick(function (v) { return v + 1 })
    setFocusTick(function (v) { return v + 1 })
    setComposerError(null)
  }
  const pickStarter = function (text) {
    const sid = selectedId
    if (!sid) return
    const cur = draftsRef.current.get(sid) || ''
    const next = cur.trim() ? cur.replace(/\s+$/, '') + '\n' + text : text
    draftsRef.current.set(sid, next)
    setDraftTick(function (v) { return v + 1 })
    setFocusTick(function (v) { return v + 1 })
  }
  const changeModel = function (v) {
    setModel(v)
    writeLocal(LS_MODEL, v)
  }
  // ---- v22 ChatGPT (Codex) private handlers ----
  const changeCodexDraft = function (text) {
    const sid = selectedId
    if (!sid) return
    if (text) codexDraftsRef.current.set(sid, text)
    else codexDraftsRef.current.delete(sid)
    setDraftTick(function (v) { return v + 1 })
  }
  const pickCodexStarter = function (text) {
    const sid = selectedId
    if (!sid) return
    const cur = codexDraftsRef.current.get(sid) || ''
    const next = cur.trim() ? cur.replace(/\s+$/, '') + '\n' + text : text
    codexDraftsRef.current.set(sid, next)
    setDraftTick(function (v) { return v + 1 })
    setFocusTick(function (v) { return v + 1 })
  }
  const fillCodexDraft = function (text) {
    const sid = selectedId
    if (!sid) return
    const next = String(text || '')
    if (next) codexDraftsRef.current.set(sid, next)
    else codexDraftsRef.current.delete(sid)
    setDraftTick(function (v) { return v + 1 })
    setFocusTick(function (v) { return v + 1 })
    setCodexComposerError(null)
  }
  const sendCodex = function (payload) {
    const sid = selectedId
    if (!sid) return Promise.resolve(null)
    if (codexSendingFor === sid || codexStoppingFor === sid) return Promise.resolve(null)
    const opts = payload && typeof payload === 'object' ? payload : {}
    const text = typeof opts.text === 'string' ? opts.text : (codexDraftsRef.current.get(sid) || '')
    if (!text.trim() && !opts.attachments?.length) return Promise.resolve(null)
    if (text.length > MAX_MESSAGE_CHARS) {
      setCodexComposerError({ sessionId: sid, text: t('tooLong') })
      return Promise.resolve(null)
    }
    if (codexRunningHere) return Promise.resolve(null)
    const body = { dsh_session_id: sid, text: text, sandbox: typeof opts.sandbox === 'string' && opts.sandbox ? opts.sandbox : CODEX_DEFAULT_SANDBOX }
    if (opts.attachments?.length) body.attachments = opts.attachments
    if (typeof opts.model === 'string' && opts.model) body.model = opts.model
    if (typeof opts.effort === 'string' && opts.effort) body.effort = opts.effort
    const beforeCount = codexSnap.data && Array.isArray(codexSnap.data.turns) ? codexSnap.data.turns.length : 0
    const sentAt = Date.now()
    setCodexSendingFor(sid)
    setCodexComposerError(null)
    setCodexActionError(null)
    return postJson(CODEX_SEND_URL, body).then(function (json) {
      // Clear the draft only when it is still exactly the text that was sent.
      if ((codexDraftsRef.current.get(sid) || '') === text) {
        codexDraftsRef.current.delete(sid)
        setDraftTick(function (v) { return v + 1 })
      }
      setCodexAwaiting({ sessionId: sid, text: text, beforeCount: beforeCount, sentAt: sentAt })
      setCodexSendingFor(function (cur) { return cur === sid ? '' : cur })
      setCodexComposerError(null)
      setScrollReset(function (v) { return v + 1 })
      codexSnap.reload()
      return json
    }, function (err) {
      setCodexSendingFor(function (cur) { return cur === sid ? '' : cur })
      setCodexComposerError({ sessionId: sid, text: codexErrorText(t, err, 'sendFailed') })
      return null
    })
  }
  const stopCodex = function () {
    const sid = selectedId
    if (!sid || codexStoppingFor === sid) return Promise.resolve(null)
    setCodexStoppingFor(sid)
    setCodexComposerError(null)
    return postJson(CODEX_CANCEL_URL, { dsh_session_id: sid }).then(function (json) {
      setCodexStoppingFor(function (cur) { return cur === sid ? '' : cur })
      codexSnap.reload()
      return json
    }, function (err) {
      setCodexStoppingFor(function (cur) { return cur === sid ? '' : cur })
      setCodexComposerError({ sessionId: sid, text: codexErrorText(t, err, 'stopFailed') })
      return null
    })
  }
  const saveCodexSandbox = function (nextSandbox) {
    const sid = selectedId
    if (!sid || !nextSandbox) return Promise.resolve(null)
    setCodexActionError(null)
    return postJson(CODEX_PREFS_URL, { dsh_session_id: sid, sandbox: nextSandbox }).then(function (json) {
      const labelKey = CODEX_SANDBOX_LABEL_KEYS[nextSandbox] || 'codexSandboxWorkspaceWrite'
      setHandoffNotice({
        text: t(json && json.reset_session ? 'codexSandboxSavedReset' : 'codexSandboxSaved', { mode: t(labelKey) }),
        at: Date.now(),
      })
      codexSnap.reload()
      reloadGroups()
      return json
    }, function (err) {
      setCodexActionError({ sessionId: sid, text: codexErrorText(t, err, 'codexSandboxSaveFailed') })
      return null
    })
  }
  const resetCodex = function () {
    const sid = selectedId
    if (!sid || codexResettingFor === sid) return Promise.resolve(null)
    if (codexRunningHere) {
      setCodexActionError({ sessionId: sid, text: t('codexStopBeforeNew') })
      return Promise.resolve(null)
    }
    setCodexResettingFor(sid)
    setCodexActionError(null)
    setCodexComposerError(null)
    return postJson(CODEX_RESET_URL, { dsh_session_id: sid }).then(function (json) {
      codexDraftsRef.current.delete(sid)
      setDraftTick(function (v) { return v + 1 })
      setCodexAwaiting(function (a) { return a && a.sessionId === sid ? null : a })
      setScrollReset(function (v) { return v + 1 })
      setCodexResettingFor(function (cur) { return cur === sid ? '' : cur })
      codexSnap.reload()
      return json
    }, function (err) {
      setCodexResettingFor(function (cur) { return cur === sid ? '' : cur })
      setCodexActionError({ sessionId: sid, text: codexErrorText(t, err, 'newFailed') })
      return null
    })
  }
  const refreshSummary = function () { setSummaryNonce(function (v) { return v + 1 }) }
  const writeDraftFor = function (sid, text) {
    if (!sid) return
    if (text) draftsRef.current.set(sid, text)
    else draftsRef.current.delete(sid)
    setDraftTick(function (v) { return v + 1 })
    setFocusTick(function (v) { return v + 1 })
  }
  // Lightweight handoff DeepSeek -> Gemini: read the clipboard (may be
  // denied or whitespace-only -> just switch), switch to Gemini and merge
  // non-blank text into that session's draft. Clipboard is read only on
  // this explicit click; nothing is sent.
  const transferToGemini = function () {
    const sid = selectedId
    abortHandoff()
    setEmployee('gemini')
    writeLocal(LS_LAST_EMPLOYEE, 'gemini')
    setActionError(null)
    setDrawerOpen(false)
    const finish = function (text) {
      const copied = nonBlankClipboardText(text)
      if (copied) {
        const cur = sid ? (draftsRef.current.get(sid) || '') : ''
        writeDraftFor(sid, mergeDraftText(cur, copied))
        setHandoffNotice({ text: t('toGeminiFilled'), at: Date.now() })
      } else {
        setHandoffNotice({ text: t('toGeminiSwitchedNoClipboard'), at: Date.now() })
      }
    }
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
        Promise.resolve(navigator.clipboard.readText()).then(function (text) { finish(text) }, function () { finish('') })
      } else finish('')
    } catch (e) { finish('') }
  }
  // Handoff Gemini reply -> DeepSeek native draft. Never sends anything: the
  // injected fillDeepSeekDraft only fills/appends the draft and focuses.
  // Each click gets an AbortController; leaving DeepSeek, changing session,
  // unmounting or starting a newer handoff aborts the pending one.
  const transferToDeepSeek = function (replyText) {
    const sid = selectedId
    const payload = handoffTextFromGemini(replyText)
    if (!sid || !payload) return
    abortHandoff()
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
    const token = { controller: controller, aborted: false }
    handoffAbortRef.current = token
    const signal = controller ? controller.signal : undefined
    setEmployee('deepseek')
    writeLocal(LS_LAST_EMPLOYEE, 'deepseek')
    setActionError(null)
    setProcessOpen(false)
    setDrawerOpen(false)
    const isCurrent = function () {
      return handoffAbortRef.current === token && !token.aborted && !(signal && signal.aborted)
    }
    const stillSameTarget = function () {
      return employeeRef.current === 'deepseek' && selectedIdRef.current === sid
    }
    const release = function () {
      if (handoffAbortRef.current === token) handoffAbortRef.current = null
    }
    let fillPromise
    try {
      fillPromise = typeof fillDeepSeekDraft === 'function'
        ? fillDeepSeekDraft(sid, payload, signal)
        : { status: 'timeout', reason: 'unavailable' }
    } catch (e) {
      fillPromise = { status: 'timeout', reason: 'threw' }
    }
    Promise.resolve(fillPromise).catch(function () {
      return { status: 'timeout', reason: 'rejected' }
    }).then(function (result) {
      if (!isCurrent()) return
      if (result && (result.status === 'filled' || result.status === 'merged')) {
        if (!stillSameTarget()) { release(); return }
        const key = result.status === 'filled' ? 'handoffFilled' : (result.unchanged ? 'handoffAlready' : 'handoffMerged')
        setHandoffNotice({ text: t(key), at: Date.now() })
        release()
        return
      }
      // Clipboard fallback only on a timeout/failure to fill, and only if
      // the handoff was not aborted and we are still on the same target.
      if (!result || result.status !== 'timeout') { release(); return }
      if (!stillSameTarget()) { release(); return }
      const fallbackNotice = function (text) {
        if (!isCurrent() || !stillSameTarget()) { release(); return }
        setHandoffNotice({ text: text, at: Date.now() })
        release()
      }
      let canCopy = false
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          canCopy = true
          Promise.resolve(navigator.clipboard.writeText(payload)).then(function () {
            fallbackNotice(t('handoffCopied'))
          }, function () {
            fallbackNotice(t('handoffFailedBoth'))
          })
        }
      } catch (e) { canCopy = false }
      if (!canCopy) fallbackNotice(t('handoffFailedBoth'))
    })
  }
  const sendMessage = function (attachments) {
    const sid = selectedId
    if (!sid) return
    if (sendingFor === sid || (awaiting && awaiting.sessionId === sid) || stoppingFor === sid) return
    if (busyOther || runningHere) return
    const text = draftsRef.current.get(sid) || ''
    if (!text.trim() && !attachments?.length) return
    if (text.length > MAX_MESSAGE_CHARS) {
      setComposerError({ sessionId: sid, text: t('tooLong') })
      return
    }
    const beforeCount = turns.length
    const beforeLastTurnId = turns.length ? String(turns[turns.length - 1].turn_id || '') : ''
    const sentAt = Date.now()
    setSendingFor(sid)
    setComposerError(null)
    const body = { dsh_session_id: sid, text: text, model: model }
    if (attachments?.length) body.attachments = attachments
    return postJson('/agy-panel/api/gemini/send', body).then(function () {
      if ((draftsRef.current.get(sid) || '') === text) draftsRef.current.delete(sid)
      setDraftTick(function (v) { return v + 1 })
      setAwaiting({ sessionId: sid, beforeCount: beforeCount, beforeLastTurnId: beforeLastTurnId, sentAt: sentAt })
      setSendingFor(function (cur) { return cur === sid ? '' : cur })
      refreshSummary()
      snap.reload()
      return true
    }).catch(function (e) {
      setSendingFor(function (cur) { return cur === sid ? '' : cur })
      setComposerError({ sessionId: sid, text: friendlyError(t, e, 'sendFailed') })
    })
  }
  const stopTurn = function () {
    const sid = selectedId
    if (!sid || stoppingFor === sid) return
    setStoppingFor(sid)
    setComposerError(null)
    postJson('/agy-panel/api/gemini/cancel', { dsh_session_id: sid }).then(function () {
      setStoppingFor(function (cur) { return cur === sid ? '' : cur })
      refreshSummary()
      snap.reload()
    }).catch(function (e) {
      setStoppingFor(function (cur) { return cur === sid ? '' : cur })
      setComposerError({ sessionId: sid, text: friendlyError(t, e, 'stopFailed') })
    })
  }
  const startNew = function () {
    const sid = selectedId
    if (!sid || newingFor === sid) return
    if (runningHere || busyOther) {
      setActionError({ sessionId: sid, text: runningHere ? t('stopBeforeNew') : t('newBlockedBusy') })
      return
    }
    setNewingFor(sid)
    setActionError(null)
    postJson('/agy-panel/api/gemini/new', { dsh_session_id: sid }).then(function () {
      draftsRef.current.delete(sid)
      setDraftTick(function (v) { return v + 1 })
      setAwaiting(function (a) { return a && a.sessionId === sid ? null : a })
      setComposerError(null)
      setScrollReset(function (v) { return v + 1 })
      setProcessOpen(false)
      setJumpJob('')
      setNewingFor(function (cur) { return cur === sid ? '' : cur })
      refreshSummary()
      snap.reload()
    }).catch(function (e) {
      setNewingFor(function (cur) { return cur === sid ? '' : cur })
      setActionError({ sessionId: sid, text: friendlyError(t, e, 'newFailed') })
    })
  }
  // ---- v2.1 出差 DS handlers ----
  const setRemoteDraftFor = function (sid, text) {
    if (!sid) return
    if (typeof text === 'string' && text) remoteDraftsRef.current.set(sid, text)
    else remoteDraftsRef.current.delete(sid)
    setRemoteDraftTick(function (v) { return v + 1 })
  }
  const setRemoteDraft = function (text) { if (selectedId) setRemoteDraftFor(selectedId, text) }
  const dismissRemoteComposerError = function () { setRemoteComposerError(null) }
  const dismissRemoteActionError = function () { setRemoteActionError(null) }
  const remoteErrorFor = function (err, fallbackKey) { return remoteErrorText(t, err, fallbackKey) }
  const sendRemote = function () {
    const sid = selectedId
    if (!sid || remoteSendingFor === sid) return
    if (!remoteConfigured) {
      setRemoteComposerError({ sessionId: sid, text: t('remoteUnconfiguredHint') })
      remoteHook.reload()
      return
    }
    if (remoteConn && remoteConn.state === 'offline') {
      setRemoteComposerError({
        sessionId: sid,
        text: (typeof remoteConn.error === 'string' && remoteConn.error) ? remoteConn.error.slice(0, 300) : t('remoteOfflineGeneric'),
      })
      // Refresh the local snapshot so the topbar offline pill/status catches
      // up with the connection state that blocked this send.
      remoteHook.reload()
      return
    }
    const text = remoteDraftsRef.current.get(sid) || ''
    if (!text.trim()) return
    if (text.length > MAX_MESSAGE_CHARS) {
      setRemoteComposerError({ sessionId: sid, text: t('tooLong') })
      return
    }
    const approval = remoteApprovalIntranet ? 'intranet' : 'local'
    setRemoteSendingFor(sid)
    setRemoteComposerError(null)
    setRemoteActionError(null)
    postJsonRemote(REMOTE_SEND_URL, { dsh_session_id: sid, text: text, approval: approval }).then(function (json) {
      // Clear the draft only when it is still exactly the text that was sent.
      if ((remoteDraftsRef.current.get(sid) || '') === text) {
        remoteDraftsRef.current.delete(sid)
        setRemoteDraftTick(function (v) { return v + 1 })
      }
      setRemoteSendingFor(function (cur) { return cur === sid ? '' : cur })
      const request = json && json.request && typeof json.request === 'object' ? json.request : null
      const requestId = request && typeof request.id === 'string' ? request.id : ''
      // One-time verification code: kept ONLY in this in-memory ref Map,
      // keyed by request id. Never localStorage/sessionStorage/draft/log.
      if (requestId && typeof json.verification_code === 'string' && json.verification_code) {
        const expiresAt = typeof json.expires_at === 'string' && json.expires_at
          ? json.expires_at
          : (request && typeof request.expires_at === 'string' ? request.expires_at : '')
        remoteCodesRef.current.set(requestId, { code: json.verification_code, expires_at: expiresAt, createdAt: Date.now() })
        setRemoteCodesTick(function (v) { return v + 1 })
      }
      if (typeof json.warning === 'string' && json.warning) {
        setRemoteNotice({ text: json.warning.slice(0, 300), at: Date.now() })
      }
      // Only this session's optimistic pending-new marker is cleared.
      setRemoteNewOptimistic(function (prev) {
        if (!prev || !(sid in prev)) return prev
        const next = Object.assign({}, prev)
        delete next[sid]
        return next
      })
      remoteHook.reload()
    }).catch(function (err) {
      setRemoteSendingFor(function (cur) { return cur === sid ? '' : cur })
      // Failure keeps the draft, the pending-new marker and writes no code.
      setRemoteComposerError({ sessionId: sid, text: remoteErrorFor(err, 'remoteSendFailed') })
      // 502/503/504, REMOTE_UNAVAILABLE, NOT_CONFIGURED, offline codes and
      // network failures: pull the local snapshot immediately so the
      // topbar offline state is not stale. Draft/error are left untouched.
      if (remoteErrorNeedsRefresh(err)) remoteHook.reload()
    })
  }
  const newRemote = function () {
    const sid = selectedId
    if (!sid || remoteNewingFor === sid) return
    if (!remoteConfigured) {
      setRemoteActionError({ sessionId: sid, text: t('remoteUnconfiguredHint') })
      return
    }
    setRemoteNewingFor(sid)
    setRemoteActionError(null)
    postJsonRemote(REMOTE_NEW_URL, { dsh_session_id: sid }).then(function (json) {
      setRemoteNewingFor(function (cur) { return cur === sid ? '' : cur })
      const resetAt = json && typeof json.reset_at === 'string' ? json.reset_at
        : (json && json.session && typeof json.session.reset_at === 'string' ? json.session.reset_at : '')
      setRemoteNewOptimistic(function (prev) {
        const next = Object.assign({}, prev)
        next[sid] = { reset_at: resetAt }
        return next
      })
      if (json && typeof json.warning === 'string' && json.warning) {
        setRemoteNotice({ text: json.warning.slice(0, 300), at: Date.now() })
      }
      remoteHook.reload()
    }).catch(function (err) {
      setRemoteNewingFor(function (cur) { return cur === sid ? '' : cur })
      // Failed /new leaves old tasks and the pending-new marker untouched.
      setRemoteActionError({ sessionId: sid, text: remoteErrorFor(err, 'remoteNewFailed') })
    })
  }
  const refreshRemote = function () {
    if (remoteRefreshing) return
    const nowMs = Date.now()
    if (nowMs - remoteRefreshLockRef.current < REMOTE_REFRESH_DEBOUNCE_MS) {
      setRemoteNotice({ text: t('remoteRefreshTooSoon'), at: nowMs })
      return
    }
    remoteRefreshLockRef.current = nowMs
    setRemoteRefreshing(true)
    const sid = selectedId
    const body = sid ? { dsh_session_id: sid } : {}
    postJsonRemote(REMOTE_REFRESH_URL, body).then(function (json) {
      setRemoteRefreshing(false)
      const conn = json && json.connectivity && typeof json.connectivity === 'object' ? json.connectivity : null
      if (conn) remoteHook.applyConnectivity(conn)
      // A manual refresh is an explicit snapshot refresh: hide one-time
      // in-memory verification codes even if the remote request is still
      // pending (the card falls back to the intranet /relay pending hint).
      if (remoteCodesRef.current.size) {
        remoteCodesRef.current.clear()
        setRemoteCodesTick(function (v) { return v + 1 })
      }
      if (json && json.debounced === true) setRemoteNotice({ text: t('remoteRefreshDebounced'), at: Date.now() })
      remoteHook.reload()
    }).catch(function (err) {
      setRemoteRefreshing(false)
      setRemoteNotice({ text: remoteErrorFor(err, 'remoteRefreshFailed'), at: Date.now() })
    })
  }

  // ---- v3 G2 group handlers (promises reject with controlled API errors) ----
  const enterGroupMode = function () {
    const rid = currentRoomId()
    if (!rid) return
    const meta = roomMetaById.get(rid)
    const anchor = selectedId || (meta && meta.anchorSessionId) || ''
    applyRoomMode(rid, 'group', anchor, true)
  }
  const selectGroup = function (id) {
    if (!id) return
    setSelectedGroupId(id)
    setDrawerOpen(false)
    setMobilePage('chat')
    setInboxFocus(null)
  }
  const createGroup = function (name) {
    const payload = { name: name }
    if (selectedId) payload.source_session_id = selectedId
    return postJsonRemote(GROUP_CREATE_URL, payload).then(function (json) {
      const g = json && json.group ? json.group : null
      if (g && g.id) setSelectedGroupId(g.id)
      setGroupCreateOpen(false)
      setMobilePage('chat')
      reloadGroups()
      return g || json
    })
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
      setActionError({ sessionId: selectedId, text: errorTextForRoom(e, 'roomNewFailed') })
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
  const openProcess = function () { setJumpJob(''); setProcessOpen(true) }
  const openJob = function (jobId) { setJumpJob(jobId || ''); setProcessOpen(true) }
  const closeProcess = function () { setProcessOpen(false); setJumpJob('') }
  const goOccupied = function () { if (occupiedId && occupiedVisible) selectSession(occupiedId) }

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
  const visibleEmployees = EMPLOYEES.filter(function (emp) { return emp.id !== 'ds_intranet' || healthAvailable })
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

  const paneProps = {
    t: t,
    viewMode: viewPrefs.groupBy,
    onViewModeChange: setViewMode,
    tree: sessionTree,
    selectedId: paneSelectedId,
    onSelect: selectSession,
    onToggleWorkspace: toggleWorkspace,
    onNewRoom: newRoom,
    newRoomBusy: newRoomBusy,
    onArchiveSession: handleArchiveSession,
    onOpenSessionMenu: props.openSessionMenu,
    archivingSessionId: archivingSessionId,
  }
  const sessionTitle = selected ? (selected.displayTitle || selected.title || shortId(selected.id, 18)) : ''

  const wsKids = []
  if (effectiveEmployee === 'deepseek') {
    const dsFallback = function (err, retry) {
      return h('div', { className: 'ec-ws-fallback' },
        h(DeepSeekWorkspace, {
          t: t, session: selected, dsStatus: dsStatus, workspaces: workspaces,
          onEnter: enterNative, onNew: newDeepSeek, error: null,
        }),
        h('div', { className: 'ec-errorbar', role: 'alert' },
          h('span', null, t('dsWorkspaceError', { msg: String((err && err.message) || err || '') })),
          typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))
    }
    wsKids.push(h(EcErrorBoundary, { key: 'ds-workspace', resetKey: selectedId, renderFallback: dsFallback },
      h(DeepSeekWorkspaceNative, {
        key: 'ds', t: t, session: selected, dsStatus: dsStatus, workspaces: workspaces,
        onEnter: enterNative, onNew: newDeepSeek, onToGemini: transferToGemini, error: actionErr,
        renderFactorySlot: props.renderFactorySlot, onSelectedSession: adoptNativeSession,
        notice: noticeText,
      })))
  } else if (effectiveEmployee === 'ds_intranet') {
    if (selectedId) {
      const rfTitle = (selected && selected.cwd ? baseName(selected.cwd) : '') || sessionTitle || t('remoteWorkspaceFallbackTitle')
      const remoteFallback = function (err, retry) {
        return h(WorkspaceShell, {
          t: t, className: 'ec-remote',
          topbar: h(WorkspaceTopBar, {
            t: t, employee: 'ds_intranet', title: rfTitle, cwd: selected && selected.cwd ? selected.cwd : '',
            statusPill: h(RemoteStatePill, { t: t, health: remoteHealth, connectivity: remoteConn }),
          }),
        },
          h('div', { className: 'ec-errorbar', style: { margin: '12px 16px 0' }, role: 'alert' },
            h('span', null, t('remoteWorkspaceError', { msg: String((err && err.message) || err || '') })),
            typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))
      }
      wsKids.push(h(EcErrorBoundary, { key: 'remote-workspace', resetKey: selectedId, renderFallback: remoteFallback },
        h(RemoteWorkspace, {
          key: 'remote', t: t, sessionId: selectedId, session: selected,
          data: remoteData, loading: remoteLoading, error: remoteError, onReload: remoteHook.reload,
          health: remoteHealth, codes: remoteCodes,
          draft: remoteDraft, onDraftChange: setRemoteDraft,
          approvalIntranet: remoteApprovalIntranet, onApprovalChange: setRemoteApprovalIntranet,
          sending: remoteSendingHere, newing: remoteNewingHere, refreshing: remoteRefreshing,
          disabledReason: remoteDisabledReason, placeholder: remotePlaceholder,
          composerError: remoteComposerErr, onDismissComposerError: dismissRemoteComposerError,
          actionError: remoteActErr, notice: remoteNoticeText,
          pendingNew: remoteOptimistic ? { sessionId: selectedId, reset_at: remoteOptimistic.reset_at || '' } : null,
          onSend: sendRemote, onNew: newRemote, onRefresh: refreshRemote, onEnterNative: enterNative,
          voiceTranscribe: props.voiceTranscribe, voiceAvailable: props.voiceAvailable,
        })))
    } else {
      wsKids.push(h(NoSessionPlaceholder, { key: 'none', t: t, kind: 'intranet' }))
    }
  } else if (effectiveEmployee === 'codex') {
    if (selectedId) {
      const codexFallback = function (err, retry) {
        return h(WorkspaceShell, {
          t: t, className: 'ec-codex', notice: noticeText,
          topbar: h(WorkspaceTopBar, {
            t: t, employee: 'codex', title: sessionTitle,
            cwd: selected && selected.cwd ? selected.cwd : '',
          }),
        },
          h('div', { className: 'ec-errorbar', style: { margin: '12px 16px 0' }, role: 'alert' },
            h('span', null, t('codexWorkspaceError', { msg: String((err && err.message) || err || '') })),
            typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))
      }
      wsKids.push(h(EcErrorBoundary, { key: 'codex-workspace', resetKey: selectedId, renderFallback: codexFallback },
        h(CodexWorkspace, {
          status: statusFor('codex'),
          key: 'codex-' + selectedId, t: t, sessionId: selectedId, session: selected,
          data: codexSnap.data, snapLoading: codexSnap.loading, snapError: codexSnap.error, onReload: codexSnap.reload,
          now: now, runningHere: codexRunningHere, awaitingHere: codexAwaitingHere,
          awaitingText: codexAwaiting && codexAwaiting.sessionId === selectedId ? codexAwaiting.text : '',
          onRetryTurn: fillCodexDraft, draft: codexDraft, setDraft: changeCodexDraft,
          sendingHere: codexSendingHere, stoppingHere: codexStoppingHere, resettingHere: codexResettingHere,
          onSend: sendCodex, onStop: stopCodex, onReset: resetCodex, onSaveSandbox: saveCodexSandbox,
          composerError: codexComposerErr, onDismissError: function () { setCodexComposerError(null) },
          actionError: codexActionErr, onPickStarter: pickCodexStarter,
          quota: codexQuotaState.data, voiceTranscribe: props.voiceTranscribe, voiceAvailable: props.voiceAvailable,
          scrollReset: scrollReset, notice: noticeText,
        })))
    } else {
      wsKids.push(h(NoSessionPlaceholder, { key: 'none', t: t, kind: 'codex' }))
    }
  } else if (selectedId) {
    const gemFallback = function (err, retry) {
      return h(WorkspaceShell, {
        t: t, className: 'ec-gem', notice: noticeText,
        topbar: h(WorkspaceTopBar, {
          t: t, employee: 'gemini', title: sessionTitle,
          cwd: selected && selected.cwd ? selected.cwd : '',
        }),
      },
        h('div', { className: 'ec-errorbar', style: { margin: '12px 16px 0' }, role: 'alert' },
          h('span', null, t('geminiError', { msg: String((err && err.message) || err || '') })),
          typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))
    }
    wsKids.push(h(EcErrorBoundary, { key: 'gem-workspace', resetKey: selectedId, renderFallback: gemFallback },
      h(GeminiWorkspace, {
        key: 'gem', t: t, sessionId: selectedId, session: selected, data: data,
        snapLoading: snap.loading, snapError: snap.error, onReload: snap.reload, now: now,
        busyOther: busyOther, busyTitle: busyTitle, occupiedVisible: occupiedVisible, onGoOccupied: goOccupied,
        runningHere: runningHere, awaitingHere: awaitingHere, onRetryTurn: fillDraft, onOpenJob: openJob,
        draft: draft, setDraft: changeDraft, model: model, setModel: changeModel,
        sendingHere: sendingHere, stoppingHere: stoppingHere, onSend: sendMessage, onStop: stopTurn,
        onNew: startNew, newing: newingHere,
        newDisabled: runningHere || newingHere || sendingHere || stoppingHere || busyOther,
        onOpenProcess: openProcess, onEnterNative: enterNative, actionError: actionErr,
        onPickStarter: pickStarter, composerError: composerErr,
        onDismissError: function () { setComposerError(null) },
        scrollReset: scrollReset, focusTick: focusTick,
        notice: noticeText, onHandoffToDeepSeek: transferToDeepSeek,
        voiceTranscribe: props.voiceTranscribe, voiceAvailable: props.voiceAvailable,
      })))
  } else {
    wsKids.push(h(NoSessionPlaceholder, { key: 'none', t: t, kind: 'gemini' }))
  }

  const groupTitle = groupSelectedGroup ? (groupSelectedGroup.name || t('groupUnnamed')) : t('groupEntry')
  const roomDisplayTitle = (activeRoomMeta && (activeRoomMeta.title || activeRoomMeta.name)) || sessionTitle || (groupSelectedGroup && (groupSelectedGroup.name || t('groupUnnamed'))) || groupTitle || t('noSessionSelected')
  // Keep room navigation accessible at every width without a second group header.
  let sessionControl = null
  if (mode === 'narrow') {
    sessionControl = h('button', { type: 'button', className: 'ec-back-btn', title: t('sessionsBack'),
      onClick: () => { setMobilePage('list'); setDrawerOpen(false) } }, groupMode ? '←' : t('sessionsBack'))
  } else if (mode === 'mid') {
    sessionControl = h('button', {
      type: 'button', className: 'ec-ws-title-btn', 'aria-haspopup': 'true', 'aria-expanded': !!drawerOpen,
      title: t('sessionMenuTitle'), onClick: () => setDrawerOpen(v => !v),
    }, h('span', { className: 'ec-ws-title-text' }, roomDisplayTitle),
    h('span', { className: 'ec-ws-caret', 'aria-hidden': true }, '▾'))
  } else if (mode === 'wide' && collapsed) {
    sessionControl = h('button', { type: 'button', className: 'ec-back-btn', title: t('sessionsExpand'),
      onClick: () => updateCollapsed(false) }, t('sessionsExpand'))
  }
  const inlineNavigation = groupMode && !!(selectedId || activeRoomId)
  const topbar = sessionControl && !inlineNavigation ? h('div', { className: 'ec-ws-topbar' },
    sessionControl, mode !== 'mid' ? h('span', { className: 'ec-ws-topbar-title' }, roomDisplayTitle) : null) : null
  const roomModeBar = (selectedId || activeRoomId) ? h(RoomModeBar, {
    sessionControl: inlineNavigation ? sessionControl : null, roomDisplayTitle,
    groupPanelOpen, onToggleGroupPanel: () => {
      const open = !groupPanelOpen
      setGroupPanelOpen(open)
      writeLocal(memberPanelKey, open)
    },
    onMemoryRepo: function () { setRepoOpen(true) },
    cooldowns: activity?.cooldowns,
    t: t,
    mode: roomModeFromState(groupMode, effectiveEmployee),
    roomId: activeRoomId,
    healthAvailable: healthAvailable,
    codexQuota: codexQuotaState.error ? null : codexQuotaState.data,
    codexSnapshot: codexSnap.data,
    codexStatus: statusFor('codex'), intranetStatus: statusFor('ds_intranet'),
    deepseekStatus: statusFor('deepseek'),
    geminiStatus: statusFor('gemini'),
    groupRunning: !!(activity?.group?.running || activity?.group?.queued || activity?.group?.pendingAutoHandoff) || groupRunning || !!(activeRoomMeta && (activeRoomMeta.activeRunStatus === 'running' || activeRoomMeta.activeRunStatus === 'queued')),
    onMode: function (nextMode) {
      if (nextMode === 'group') enterGroupMode()
      else switchEmployee(roomModeToEmployee(nextMode))
    },
  }) : null
  let groupRoom = null
  if (groupMode && selectedGroupId) {
    const groupFallback = function (err, retry) {
      return h(WorkspaceShell, { t: t, className: 'ec-group' },
        h('div', { className: 'ec-errorbar', role: 'alert', style: { margin: '12px 16px 0' } },
          h('span', null, t('groupWorkspaceError', { msg: String((err && err.message) || err || '') })),
          typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))
    }
    groupRoom = h(EcErrorBoundary, { key: 'group-workspace', resetKey: selectedGroupId, renderFallback: groupFallback },
      h(GroupWorkspace, {
        cooldowns: activity?.cooldowns,
        key: 'group-room', groupPanelOpen, t: t, groupId: selectedGroupId, group: groupSelectedGroup,
        anchorId: selectedId, sessionTitle: sessionTitle,
        groups: groupState.groups, capabilities: groupState.capabilities,
        loading: groupState.loading, error: groupState.error, onRetry: reloadGroups,
        groupCodes: groupCodesRef.current, groupClaimErrors: groupClaimErrorsRef.current,
        onCardAction: function (action, payload) {
          const url = action === 'trigger' ? '/agy-panel/api/group/handoff/trigger' : '/agy-panel/api/group/handoff/cancel-auto'
          return postJsonRemote(url, payload).finally(function () { reloadGroups(); reloadRooms() })
        },
        onOpenHub: openGroupHub, onOpenMemberDm: openGroupMemberDm, onSendGroup: sendGroupMessage, onCancelGroup: cancelGroupRun,
        onIntegrate: synthesizeGroupRun,
        onUpdateGroup: updateGroupSettings,
        focusTarget: inboxFocus && inboxFocus.groupId === selectedGroupId ? inboxFocus : null,
        voiceTranscribe: props.voiceTranscribe, voiceAvailable: props.voiceAvailable,
      }))
  }

  let drop = null
  if (mode === 'mid' && drawerOpen) {
    drop = [
      h('div', { key: 'mask', className: 'ec-drop-mask', onClick: function () { setDrawerOpen(false) } }),
      h('div', { key: 'drop', className: 'ec-session-drop', role: 'dialog', 'aria-label': t('sessionMenuTitle') },
        h(SessionsPane, Object.assign({
          variant: 'drop',
          // Mid-width dropdown: the small collapse button only closes the
          // dropdown; it must not touch ec.panel.collapsed / wide collapse.
          onCollapse: function () { setDrawerOpen(false) },
        }, paneProps))),
    ]
  }
  const activeWsKids = groupMode
    ? (groupRoom ? [groupRoom] : [h('div', { key: 'group-empty', className: 'ec-empty ec-group-empty' },
      h(GroupGlyph, { size: 40 }),
      h('div', { className: 'ec-empty-title' }, t('groupEmptyRoomTitle')),
      h('div', { className: 'ec-empty-hint' }, t('groupEmptyRoomHint')))])
    : wsKids
  const workspaceNode = h('div', { key: 'ws', className: 'ec-ws' + (groupMode ? ' ec-ws--group' : '') + ' ec-ws--room' }, topbar, roomModeBar, activeWsKids, drop)

  let body
  if (mode === 'narrow') {
    if (mobilePage === 'list') {
      body = h('div', { key: 'body', className: 'ec-body' },
        h(SessionsPane, Object.assign({ variant: 'full' }, paneProps)))
    } else {
      body = h('div', { key: 'body', className: 'ec-body' }, workspaceNode)
    }
  } else {
    const inline = mode === 'wide' && !collapsed
    body = h('div', { key: 'body', className: 'ec-body' },
      inline ? h(SessionsPane, Object.assign({
        variant: 'inline',
        onCollapse: function () { updateCollapsed(true) },
      }, paneProps)) : null,
      workspaceNode)
  }

  const rootKids = []
  rootKids.push(h(PendingInboxBar, {
    key: 'inbox-bar', t: t, items: inboxState.items, loaded: inboxState.loaded, error: inboxState.error,
    open: inboxOpen,
    note: inboxNotice || ((inboxState.error && inboxState.loaded) ? t('groupInboxStaleNotice') : ''),
    onOpen: openInbox,
  }))
  rootKids.push(body)
  if (repoOpen) rootKids.push(h(MemoryRepoDrawer, { key: 'repo', t, onClose: function () { setRepoOpen(false) } }))
  if (inboxOpen) {
    rootKids.push(h(PendingInboxDrawer, {
      key: 'inbox-drawer', t: t, open: true, items: inboxState.items, loaded: inboxState.loaded, loading: inboxState.loading,
      error: inboxState.error, now: Date.now(), onClose: closeInbox, onJump: jumpFromInbox,
      onRetry: function () { loadInbox() },
    }))
  }
  if (pendingArchiveConfirm) {
    const busyArc = !!archivingSessionId
    rootKids.push(h('div', { key: 'archive-confirm', className: 'ec-drawer-layer ec-group-modal-layer' },
      h('div', { className: 'ec-drawer-mask', onClick: function () { if (!busyArc) setPendingArchiveConfirm(null) } }),
      h('div', { className: 'ec-group-modal ec-archive-confirm-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('archiveConfirmTitle') },
        h('div', { className: 'ec-drawer-head' },
          h('div', { className: 'ec-drawer-title' }, t('archiveConfirmTitle')),
          h('button', { type: 'button', className: 'ec-icon-btn', title: t('dismiss'), 'aria-label': t('dismiss'), disabled: busyArc, onClick: function () { setPendingArchiveConfirm(null) } }, '✕')),
        h('div', { className: 'ec-group-modal-body' },
          h('div', { className: 'ec-archive-confirm-desc' }, t('archiveConfirmDesc', { title: pendingArchiveConfirm.title })),
          h('div', { className: 'ec-group-modal-actions' },
            h('button', { type: 'button', className: 'ec-btn', disabled: busyArc, onClick: function () { setPendingArchiveConfirm(null) } }, t('cancel')),
            h('button', {
              type: 'button', className: 'ec-btn ec-btn--primary', disabled: busyArc,
              onClick: function () { handleArchiveSession(pendingArchiveConfirm.session, { stopActivity: true }) },
            }, t('archiveConfirmAction')))))))
  }
  if (processOpen) {
    const drawerFallback = function (err, retry) {
      return h('div', { className: 'ec-drawer-layer' },
        h('div', { className: 'ec-drawer-mask', onClick: closeProcess }),
        h('aside', { className: 'ec-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('drawerTitle') },
          h('div', { className: 'ec-drawer-head' },
            h('div', { className: 'ec-drawer-headcol' },
              h('div', { className: 'ec-drawer-title' }, t('drawerTitle')),
              h('div', { className: 'ec-note' }, t('drawerHint'))),
            h('button', { type: 'button', className: 'ec-icon-btn', title: t('dismiss'), 'aria-label': t('dismiss'), onClick: closeProcess }, '✕')),
          h('div', { className: 'ec-drawer-body' },
            h('div', { className: 'ec-errorbar', role: 'alert' },
              h('span', null, t('drawerError', { msg: String((err && err.message) || err || '') })),
              typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))))
    }
    rootKids.push(h(EcErrorBoundary, { key: 'process-drawer', resetKey: jumpJob + '|' + selectedId, renderFallback: drawerFallback },
      h(ProcessDrawer, {
        key: 'drawer', t: t, data: data, loading: snap.loading, error: snap.error,
        onClose: closeProcess, onReload: snap.reload, now: now, openSession: openSession,
        locale: props.locale, jumpJobId: jumpJob, sessionTitle: sessionTitle,
      })))
  }
  useEffect(function () {
    const codexFlags = codexDiagFlags(codexQuotaState.data, codexSnap.data)
    setDiagLastActive({
      panel: 'employees',
      employee: effectiveEmployee,
      group_mode: !!groupMode,
      room_mode: roomModeFromState(groupMode, effectiveEmployee),
      layout_mode: mode,
      has_session: !!selectedId,
      // v22 diagnostics: booleans only — never credentials / accountId.
      codex_available: codexFlags.available,
      codex_logged_in: codexFlags.loggedIn,
      codex_quota_ok: codexFlags.quotaOk,
    })
    scheduleDiagReport('page-state', 450)
  }, [effectiveEmployee, groupMode, mode, scheme, selectedId, codexQuotaState.data, codexSnap.data])

  return h('div', { ref: rootRef, className: 'ec-root ec-root--' + mode + schemeClass }, rootKids)
}

// Whole-page boundary registered as the `employees` main component: a render
// failure anywhere inside keeps the outer DSH shell intact and offers retry /
// reload. It re-creates the `.ec-root` container-query box so the fallback
// still fills the same region.
export function EmployeeCenterRoot(props) {
  const t = (props && props.t) || translate
  useLocaleRevision(props.locale)
  const fallback = function (err, retry) {
    return h('div', { className: 'ec-root ec-error-fallback' },
      h('div', { className: 'ec-page-fallback', role: 'alert' },
        h(Avatar, { kind: 'gemini', size: 64, alt: 'AI们' }),
        h('div', { className: 'ec-empty-title' }, t('pageErrorTitle')),
        h('div', { className: 'ec-empty-hint' }, t('pageErrorHint')),
        h('div', { className: 'ec-note' }, t('componentError', { msg: String((err && err.message) || err || '') })),
        h('div', { className: 'ec-ds-actions' },
          typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-btn', onClick: retry }, t('retry')) : null,
          h('button', {
            type: 'button', className: 'ec-btn ec-btn--primary',
            onClick: function () {
              try {
                if (typeof window !== 'undefined' && window.location && typeof window.location.reload === 'function') window.location.reload()
              } catch (e) { /* ignore */ }
            },
          }, t('reloadPage')))))
  }
  return h(EcErrorBoundary, { renderFallback: fallback }, h(EmployeeCenterPage, props))
}

// ---------------------------------------------------------------------
// Conversation header button + plugin apply
// ---------------------------------------------------------------------
export function OpenButton(props) {
  const t = (props && props.t) || translate
  useLocaleRevision(props.locale)
  return h('button', {
    type: 'button',
    className: 'agy-open-btn',
    title: t('openTitle'),
    'aria-label': t('openTitle'),
    onClick: function () {
      try { if (props.openPanel) props.openPanel() } catch (e) { console.warn('[agy-panel] openTab failed', e) }
    },
  }, h(EyeGlyph, { size: 14 }), h('span', null, t('open')))
}

export const plugin = {
  inject: ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs', 'uiWorkspace', 'sessions', 'layout'],
  apply: function (ctx) {
    setTranslate(ctx.locale.bind(NS))
    ctx.effect(function () { return ctx.locale.register(NS, { zh: zhNative, en: en }) }, 'agy-panel: dictionaries')
    ctx.effect(function () {
      if (typeof document === 'undefined') return undefined
      const el = document.createElement('style')
      el.setAttribute('data-dsh-agy-panel', 'style')
      el.textContent = CSS
      document.head.appendChild(el)
      return function () { if (el.parentNode) el.parentNode.removeChild(el) }
    }, 'agy-panel: styles')
    ctx.effect(function () {
      if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return undefined
      const onWinErr = function (ev) {
        const msg = (ev && ev.message) || (ev && ev.error && ev.error.message) || ''
        const file = (ev && ev.filename) || ''
        if (/agy-panel|employee-center/i.test(file + ' ' + msg) || (typeof document !== 'undefined' && document.querySelector && document.querySelector('.ec-root'))) {
          pushDiagError('window.error', msg || 'uncaught error', file ? baseName(file) : '')
        }
      }
      const onRej = function (ev) {
        const reason = ev && ev.reason
        const msg = reason && typeof reason.message === 'string' ? reason.message : String(reason || '')
        if (/agy-panel|employee-center/i.test(msg) || (typeof document !== 'undefined' && document.querySelector && document.querySelector('.ec-root'))) {
          pushDiagError('unhandledrejection', msg || 'unhandled rejection', '')
        }
      }
      window.addEventListener('error', onWinErr)
      window.addEventListener('unhandledrejection', onRej)
      return function () {
        try { window.removeEventListener('error', onWinErr) } catch (e) { /* ignore */ }
        try { window.removeEventListener('unhandledrejection', onRej) } catch (e) { /* ignore */ }
        clearDiagReportTimer()
      }
    }, 'agy-panel: client diag error telemetry')

    ctx.effect(function () {
      return ctx.sidebarRightTabs.register({
        id: ID,
        kind: KIND,
        title: function () { return translate('rightTabTitle') },
        guide: [{
          id: 'agy-panel',
          order: 60,
          title: function () { return translate('rightTabTitle') },
          description: function () { return translate('guideDesc') },
        }],
      })
    }, 'agy-panel: tab type')

    // UI actions are resolved lazily and guarded. uiWorkspace.openSession and
    // startSession switch the main view back to the conversation themselves
    // (they call layout.selectPanel(null)).
    const resolveWorkspace = function () {
      if (ctx.uiWorkspace) return ctx.uiWorkspace
      try { return typeof ctx.get === 'function' ? ctx.get('uiWorkspace') : null } catch (e) { return null }
    }
    ctx.effect(function () {
      return installDiagPanelProbe(ctx, resolveWorkspace)
    }, 'agy-panel: panel jump probe')
    const openSession = function (sessionId) {
      const ws = resolveWorkspace()
      if (!ws || typeof ws.openSession !== 'function') throw new Error('uiWorkspace.openSession unavailable')
      setDiagPluginNavIntent({ atMs: Date.now(), kind: 'plugin-openSession' })
      try { ws.openSession(sessionId) } finally { setDiagPluginNavIntent(null) }
    }
    const startSession = function (workspaceId) {
      const ws = resolveWorkspace()
      if (!ws || typeof ws.startSession !== 'function') throw new Error('uiWorkspace.startSession unavailable')
      setDiagPluginNavIntent({ atMs: Date.now(), kind: 'plugin-startSession' })
      try {
        if (workspaceId) ws.startSession(workspaceId)
        else ws.startSession()
      } finally { setDiagPluginNavIntent(null) }
    }
    const archiveNativeSession = function (sessionId, opts) {
      let ctrl = null
      try { ctrl = ctx.workspaces || (typeof ctx.get === 'function' ? ctx.get('workspaces') : null) } catch (e) { ctrl = null }
      if (ctrl && typeof ctrl.archiveSession === 'function') return ctrl.archiveSession(sessionId, opts)
      const ws = resolveWorkspace()
      if (ws && typeof ws.archiveSession === 'function') return ws.archiveSession(sessionId, opts)
      return Promise.reject(new Error('archiveSession unavailable'))
    }
    const openSessionContextMenu = function (sessionId, displayTitle, point) {
      if (!sessionId || !point) return false
      let cm = null
      try { cm = ctx.contextMenus || (typeof ctx.get === 'function' ? ctx.get('contextMenus') : null) } catch (e) { cm = null }
      if (!cm || typeof cm.open !== 'function') return false
      cm.open({ kind: 'session', value: { sessionId: sessionId, displayTitle: displayTitle || sessionId } }, point)
      return true
    }
    // v11/v12 (B1): the native Timeline dock inside the embedded DeepSeek
    // transcript cannot show its task-tree sidebar while the employee center
    // occupies main. Navigate to the native conversation, then wait for
    // sidebarRight to mount and adopt this session's store before calling
    // openTabIn(sessionId, 'timeline') (otherwise openTabIn is a silent no-op).
    let cancelPendingTimeline = null
    const openNativeTimeline = function (sessionId) {
      if (!sessionId) return
      if (typeof cancelPendingTimeline === 'function') {
        try { cancelPendingTimeline() } catch (e) { /* ignore */ }
        cancelPendingTimeline = null
      }
      try { openSession(sessionId) } catch (e) { /* fall through to sidebar */ }
      let sb = null
      try { sb = ctx.sidebarRight || (typeof ctx.get === 'function' ? ctx.get('sidebarRight') : null) } catch (e) { sb = null }
      if (!sb || typeof sb.openTabIn !== 'function') return
      const isTimelineShowing = function () {
        try {
          const mountedId = sb.mounted && typeof sb.mounted.getSnapshot === 'function' ? sb.mounted.getSnapshot() : undefined
          if (mountedId !== sessionId) return false
          const expanded = typeof sb.isExpanded === 'function' ? sb.isExpanded() : false
          const active = typeof sb.active === 'function' ? sb.active() : null
          return !!(expanded && active && active.kind === 'timeline')
        } catch (e) { return false }
      }
      const tryOpen = function () {
        try { sb.openTabIn(sessionId, 'timeline') } catch (e2) { /* tab type may be unavailable */ }
        return isTimelineShowing()
      }
      if (tryOpen()) return
      const timers = []
      let unsub = null
      let done = false
      const cleanup = function () {
        if (done) return
        done = true
        if (typeof unsub === 'function') { try { unsub() } catch (e) { /* ignore */ } unsub = null }
        for (let i = 0; i < timers.length; i++) { try { clearTimeout(timers[i]) } catch (e) { /* ignore */ } }
        timers.length = 0
        if (cancelPendingTimeline === cleanup) cancelPendingTimeline = null
      }
      cancelPendingTimeline = cleanup
      const attempt = function () {
        if (done) return
        if (tryOpen()) cleanup()
      }
      if (sb.mounted && typeof sb.mounted.subscribe === 'function') {
        try {
          unsub = sb.mounted.subscribe(function () {
            if (done) return
            const id = typeof sb.mounted.getSnapshot === 'function' ? sb.mounted.getSnapshot() : undefined
            if (id === sessionId) {
              if (typeof requestAnimationFrame === 'function') requestAnimationFrame(attempt)
              else attempt()
            }
          })
        } catch (e) { unsub = null }
      }
      const delays = [40, 120, 280, 560, 1000]
      for (let i = 0; i < delays.length; i++) {
        const isLast = i === delays.length - 1
        timers.push(setTimeout(function () {
          attempt()
          if (isLast) cleanup()
        }, delays[i]))
      }
    }
    const resolveSessions = function () {
      try { if (ctx.sessions) return ctx.sessions } catch (e) { /* optional lookup below */ }
      try { return typeof ctx.get === 'function' ? ctx.get('sessions') : null } catch (e) { return null }
    }
    // v9: the optional voice-input bundle mounts `remote.speech` as a
    // separate Cordis service. Observe it without making it a hard plugin
    // dependency; the mic button reports a controlled error if absent.
    let speechNamespace = null
    try {
      if (typeof ctx.inject === 'function') {
        ctx.inject(['remote.speech'], function (scope) {
          let svc = null
          try { svc = scope.get('remote.speech') } catch (e) { svc = null }
          if (!svc) { try { svc = scope.remote && scope.remote.speech ? scope.remote.speech : null } catch (e2) { svc = null } }
          speechNamespace = svc || null
          if (typeof scope.effect === 'function') {
            scope.effect(function () {
              return function () { if (speechNamespace === svc) speechNamespace = null }
            }, 'agy-panel: observe speech remote')
          }
        })
      }
    } catch (e) { speechNamespace = null }
    const voiceAvailable = function () {
      if (speechNamespace) return true
      try { if (typeof ctx.get === 'function' && ctx.get('remote.speech')) return true } catch (e) { /* not mounted */ }
      try { if (ctx.remote && ctx.remote.speech) return true } catch (e2) { /* not mounted */ }
      return false
    }
    // v10: DSH model-selection exposes per-session ModelDirectory through
    // the optional `modelDirectories` service. Observing it lazily keeps the
    // employee center independent of that plugin's load order.
    let modelDirectoriesService = null
    try {
      if (typeof ctx.inject === 'function') {
        ctx.inject(['modelDirectories'], function (scope) {
          let svc = null
          try { svc = scope.get('modelDirectories') } catch (e) { svc = null }
          modelDirectoriesService = svc || null
          if (typeof scope.effect === 'function') {
            scope.effect(function () {
              return function () { if (modelDirectoriesService === svc) modelDirectoriesService = null }
            }, 'agy-panel: observe model directories')
          }
        })
      }
    } catch (e) { modelDirectoriesService = null }
    const deepSeekModelDirectory = function (sessionId) {
      let svc = modelDirectoriesService
      if (!svc) { try { svc = typeof ctx.get === 'function' ? ctx.get('modelDirectories') : null } catch (e) { svc = null } }
      if (!svc || typeof svc.directoryFor !== 'function' || !sessionId) return null
      try { return svc.directoryFor(sessionId) } catch (e) { return null }
    }
    const stopEmbeddedSession = async function (sessionId) {
      const sessions = resolveSessions()
      if (!sessions || typeof sessions.scope !== 'function' || !sessionId) return
      let scoped = null
      try { scoped = sessions.scope(sessionId) } catch (e) { scoped = null }
      if (!scoped || typeof scoped.get !== 'function') return
      let conversation = null
      try { conversation = scoped.get('conversation') } catch (e) { conversation = null }
      if (conversation && typeof conversation.cancel === 'function') await conversation.cancel()
    }

    // Hand off a Gemini reply into the native DeepSeek composer without
    // sending it. The embedded host retains the session asynchronously after
    // the employee switch, so retry for the conversation input service; the
    // optional AbortSignal cancels a pending handoff (no setDraft/focus).
    const fillDeepSeekDraft = function (sessionId, text, signal) {
      return fillDeepSeekDraftWith(resolveSessions, sessionId, text, signal)
    }
    // v9 embedded new conversation: ISessions.create({workspaceId}) sends
    // session.create without a named sessionId, so the Host mints a BRAND-NEW
    // session (never reusing an existing blank like connectWorkspace does),
    // attaches it to the workspace, and the Client catalog publishes its row
    // before resolving. Never call openWorkspace/openSession/startSession:
    // the main panel stays on the employee center, which adopts the id.
    const createEmbeddedSession = async function (opts) {
      const sessions = resolveSessions()
      if (!sessions || typeof sessions.create !== 'function') {
        throw new Error('会话服务不可用，暂时无法新建会话。')
      }
      const request = {}
      if (opts && typeof opts.workspaceId === 'string' && opts.workspaceId) request.workspaceId = opts.workspaceId
      else if (opts && typeof opts.cwd === 'string' && opts.cwd) request.cwd = opts.cwd
      else throw new Error('缺少目标工作区，暂时无法新建会话。')
      return await sessions.create(request)
    }
    // v9: reuse the enabled DSH speech Remote (voice-input bundle). Audio is
    // captured in this browser; the Host keeps it transient and returns the
    // transcript only. Custom composers insert it into their own draft.
    const transcribeSpeech = async function (request, signal) {
      // DSH mounts this namespace as the Cordis service `remote.speech`
      // (see dsh-api-gateway createNamespace); look it up directly rather
      // than assuming the base remote service carries a `.speech` property.
      let speech = speechNamespace
      if (!speech) { try { speech = typeof ctx.get === 'function' ? ctx.get('remote.speech') : null } catch (e) { speech = null } }
      if (!speech) {
        try { const remote = ctx.remote; speech = remote && remote.speech ? remote.speech : null } catch (e2) { speech = null }
      }
      if (!speech || typeof speech.transcribe !== 'function') {
        return { ok: false, error: { code: 'speech/service-unavailable', message: translate('voiceUnavailable') } }
      }
      try {
        const req = { audioBase64: String(request && request.audioBase64 ? request.audioBase64 : '') }
        if (request && typeof request.providerId === 'string' && request.providerId) req.providerId = request.providerId
        if (request && typeof request.language === 'string' && request.language) req.language = request.language
        return await speech.transcribe(req, signal)
      } catch (e) {
        return { ok: false, error: { code: 'speech/transcription-failed', message: String((e && e.message) || e || translate('voiceFailed')) } }
      }
    }

    // v2 probe: a root factory declaring a session-scoped child slot. The
    // host retains the chosen local Session and wraps the child in the
    // framework SessionProvider; the child embeds conversation.content with
    // variant:'embedded', so the real DeepSeek Chat + Composer run here.
    ctx.effect(function () {
      return ctx.slots.registerFactory({
        name: 'employeeCenter.deepseek.host',
        scope: 'root',
        locale: NS,
        inject: function () {
          return {
            retain: function (id) {
              const svc = resolveSessions()
              if (!svc || typeof svc.retain !== 'function') throw new Error('sessions.retain unavailable')
              return svc.retain(id, { source: 'employeeCenter', facets: { conversation: true } })
            },
            connectWorkspace: function (workspaceId) {
              const ws = resolveWorkspace()
              if (!ws || typeof ws.connectWorkspace !== 'function') return Promise.reject(new Error('uiWorkspace.connectWorkspace unavailable'))
              return ws.connectWorkspace(workspaceId)
            },
          }
        },
        children: { 'employeeCenter.deepseek.conversation': { kind: 'single', scope: 'session' } },
      }, DeepSeekNativeHost)
    }, 'agy-panel: deepseek native host factory')

    ctx.effect(function () {
      return ctx.slots.inject('employeeCenter.deepseek.conversation', function () {
        return ctx.slots.register({
          name: 'employeeCenter.deepseek.conversation',
          locale: NS,
          inject: function () {
            return {
              locale: ctx.locale, t: translate,
              voiceTranscribe: transcribeSpeech, voiceAvailable: voiceAvailable,
              stopSession: stopEmbeddedSession, getModelDirectory: deepSeekModelDirectory,
              openNativeTimeline: openNativeTimeline,
            }
          },
        }, DeepSeekNativeConversation)
      })
    }, 'agy-panel: deepseek native conversation')

    ctx.effect(function () {
      return ctx.slots.inject('sidebar.panellist', function () {
        return ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'employees',
          order: 20,
          label: function () { return translate('panelLabel') },
        }, EmployeesGlyph)
      })
    }, 'agy-panel: employee nav entry')

    ctx.effect(function () {
      return ctx.slots.inject('main', function () {
        return ctx.slots.register({
          name: 'main',
          key: 'employees',
          locale: NS,
          inject: function () {
            return {
              locale: ctx.locale, openSession: openSession, startSession: startSession,
              archiveSession: archiveNativeSession, openSessionMenu: openSessionContextMenu,
              fillDeepSeekDraft: fillDeepSeekDraft, voiceTranscribe: transcribeSpeech, voiceAvailable: voiceAvailable, createSession: createEmbeddedSession,
            }
          },
        }, EmployeeCenterRoot)
      })
    }, 'agy-panel: employee center page')

    ctx.effect(function () {
      return ctx.slots.inject('sidebar.right.pane.tab', function () {
        return ctx.slots.register({
          name: 'sidebar.right.pane.tab',
          key: ID,
          locale: NS,
          inject: function () {
            return {
              locale: ctx.locale,
              openSession: openSession,
            }
          },
        }, RightPaneView)
      })
    }, 'agy-panel: tab body')

    ctx.effect(function () {
      return ctx.slots.inject('conversation.session.header.actions', function () {
        return ctx.slots.register({
          name: 'conversation.session.header.actions',
          id: 'agy-panel-open',
          order: 60,
          locale: NS,
          inject: function () {
            return {
              locale: ctx.locale,
              openPanel: function () { ctx.sidebarRight.openTab(KIND) },
            }
          },
        }, OpenButton)
      })
    }, 'agy-panel: header action')
  },
}

export default plugin
export * from './i18n.js'
export * from './api.js'
export * from './primitives.js'
export * from './navigation.js'
export * from './turn-stream.js'
export * from './voice.js'
export * from './workspaces.js'
export * from './deepseek-embed.js'
export * from './drawers.js'
export * from './group.js'
export * from './member-panel.js'
