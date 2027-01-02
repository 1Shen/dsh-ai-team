import { groupActiveRunsOf } from './group-helpers.js'
import React from 'react'
import { GROUP_CLAIM_CODE_URL, INBOX_HIDDEN_POLL_MS, INBOX_POLL_MS, INBOX_URL, LS_LAST_EMPLOYEE, LS_LAST_SESSION, REMOTE_NOTICE_MS, translate } from './i18n.js'
import { anyKnownRunning, knownBindings, knownBindingsVersion, selectSelf, useBindingsSummary, useKnownBindings, useLocaleRevision, useNow, useSessionSnapshot, useStd } from './session-hooks.js'
import { EcDraftStore, readCollapsed, readLocal, readStoredEmployee, readStoredModel, roomIdForAnchor, writeLocal } from './session-store.js'
import { useRemoteHealth, useRemoteSnapshot } from './remote-hooks.js'
import { getJsonSameOrigin, postJson, postJsonRemote, remoteErrorText } from './api.js'
import { mergeRemoteKnown, pruneRemoteCodes } from './remote-status.js'
import { useGroupSnapshot, useRoomsSnapshot } from './room-hooks.js'
import { currentMainViewSessionId, filterVisibleSessions } from './workspace-tree.js'
import { knownCodexBindings, rememberCodexBinding, useCodexQuota, useCodexSnapshot } from './codex-model.js'
import { aggregateGemini, dsCodeOfStatus, isRunningTurn } from './session-status.js'
import { shortId } from './format.js'
import { useDirectDm } from './direct-dm.js'
import { formatCompactTokens } from './primitives.js'
const useRef = React.useRef
const useState = React.useState
const useEffect = React.useEffect
export const memberPanelKey = 'ec.group.members.open.v1'

export function usePageState(props) {
  const t = (props && props.t) || translate
  useLocaleRevision(props.locale)
  const rootRef = useRef(null)
  const openSession = props.openSession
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
  const [directDmEmployee, setDirectDmEmployee] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [mobilePage, setMobilePage] = useState('list')
  const collapsedPair = useState(readCollapsed)
  const collapsed = collapsedPair[0]
  const setCollapsed = collapsedPair[1]
  const [drawerOpen, setDrawerOpen] = useState(false)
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
  const noticePair = useState(null)
  const handoffNotice = noticePair[0]
  const setHandoffNotice = noticePair[1]
  const summaryPair = useState(0)
  const summaryNonce = summaryPair[0]
  const setSummaryNonce = summaryPair[1]
  const [geminiCompactingFor, setGeminiCompactingFor] = useState({})
  const geminiCompactingRef = useRef({})
  const [compactNotice, setCompactNotice] = useState(null)
  const codegraphPending = useRef(new Set())
  const [codegraphBusyFor, setCodegraphBusyFor] = useState(new Set())
  const [codegraphNotice, setCodegraphNotice] = useState({})
  // --- v2.1 出差 DS page state (all local; verification codes are ONLY in a ref) ---
  const remoteDraftTickPair = useState(0)
  const setRemoteDraftTick = remoteDraftTickPair[1]
  const remoteDraftsRef = useRef(EcDraftStore('dm:ds_intranet'))
  const [remoteApprovalIntranet, setRemoteApprovalIntranet] = useState(false)
  const [remoteSendingFor, setRemoteSendingFor] = useState('')
  const [remoteComposerError, setRemoteComposerError] = useState(null)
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
  const directDm = useDirectDm(true)
  // Never leave the panel without an employee: while health is unknown or
  // failed, an explicitly stored 'ds_intranet' renders the default employee.
  const effectiveEmployee = (employee === 'ds_intranet' && !healthAvailable && !directDmEmployee) ? 'deepseek' : employee
  const draftsRef = useRef(EcDraftStore('dm:gemini'))
  // --- v22 ChatGPT via Codex private chat state (scoped by session id) ---
  const codexDraftsRef = useRef(EcDraftStore('dm:codex'))
  const [codexSendingFor, setCodexSendingFor] = useState('')
  const [codexStoppingFor, setCodexStoppingFor] = useState('')
  const [codexAwaiting, setCodexAwaiting] = useState(null)
  const [codexComposerError, setCodexComposerError] = useState(null)
  const [codexActionError, setCodexActionError] = useState(null)
  const [codexBindingsVersion, setCodexBindingsVersion] = useState(0)
  // Pending Gemini -> DeepSeek draft handoff. Each click owns a token +
  // AbortController; leaving DeepSeek / changing session / unmounting /
  // starting another handoff aborts it (no setDraft, no clipboard, no notice).
  const handoffAbortRef = useRef(null)
  // Set right before a Gemini -> DeepSeek transfer switches selectedId to the
  // DeepSeek direct-DM anchor, so that controlled switch does not abort the
  // handoff it belongs to.
  const handoffTargetRef = useRef('')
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
  // A later navigation always wins over a pending anchor/new-room request.
  const navigationSeq = useRef(0)
  useEffect(() => () => { navigationSeq.current++ }, [])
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
  useEffect(function () {
    if (!selectedId || directDmEmployee) return
    const byAnchor = roomMetaByAnchor.get(selectedId)
    const rid = byAnchor && byAnchor.id ? byAnchor.id : roomIdForAnchor(selectedId)
    if (!rid || selectedGroupId === rid) return
    // Default group view waits for the plugin room list instead of inventing a
    // synthetic r-<hash> room; the picker effect below selects a real room.
    if (groupMode && !byAnchor) return
    setSelectedGroupId(rid)
  }, [selectedId, roomsState.rooms, directDmEmployee, groupMode])
  // v16 initial room selection for the default group view: once room
  // metadata is available, pick the room matching the current/remembered
  // native session, else the first non-archived room. Never leaves the
  // default view in DeepSeek private chat just because that was the last
  // mode used.
  useEffect(function () {
    if (!groupMode) return
    if (roomsState.loading) return
    const rooms = (Array.isArray(roomsState.rooms) ? roomsState.rooms : []).filter(function (r) { return r && r.id && r.archived !== true })
    if (!rooms.length) return
    if (selectedGroupId) return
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
  const groupCodesRef = useRef(new Map())
  const groupClaimErrorsRef = useRef(new Map())
  const groupClaimAttemptedRef = useRef(new Set())
  const groupCodesTickPair = useState(0)
  const setGroupCodesTick = groupCodesTickPair[1]
  const reloadGroups = function () { setGroupNonce(function (v) { return v + 1 }) }
  const activeRuns = groupActiveRunsOf(groupSelectedGroup)
  const pendingClaims = useRef(new Set())
  const groupRunning = (Array.isArray(groupState.groups) ? groupState.groups : []).some(function (g) { return g && (g.activeRunStatus === 'running' || g.activeRunStatus === 'queued') })
  useEffect(function () {
    // Leaving group mode (to a private thread) also drops one-time codes
    // and claim errors: they belong to the visible approval card only.
    const pendingKeys = new Set()
    for (const run of activeRuns) {
      if (!Array.isArray(run.members)) continue
      for (const m of run.members) {
        if (m?.status === 'pending_approval' && m.memberId) pendingKeys.add(run.id + '|' + m.memberId)
      }
    }
    pendingClaims.current = pendingKeys
    let changed = false
    groupCodesRef.current.forEach(function (v, k) { if (!pendingKeys.has(k)) { groupCodesRef.current.delete(k); changed = true } })
    groupClaimErrorsRef.current.forEach(function (v, k) { if (!pendingKeys.has(k)) { groupClaimErrorsRef.current.delete(k); changed = true } })
    if (changed) setGroupCodesTick(function (v) { return v + 1 })
    return () => { pendingClaims.current = new Set() }
  }, [groupMode, groupSelectedGroup])
  function claimGroupCode(gid, runId, memberId, key) {
    postJsonRemote(GROUP_CLAIM_CODE_URL, { group_id: gid, run_id: runId, member_id: memberId }).then(function (json) {
      if (!pendingClaims.current.has(key)) return
      if (json && typeof json.code === 'string' && json.code) {
        groupCodesRef.current.set(key, { code: json.code, expiresAt: typeof json.expires_at === 'string' ? json.expires_at : '', createdAt: Date.now() })
      } else {
        groupClaimErrorsRef.current.set(key, t('groupClaimUnavailable'))
      }
      setGroupCodesTick(function (v) { return v + 1 })
      reloadGroups()
    }, function (err) {
      if (!pendingClaims.current.has(key)) return
      groupClaimErrorsRef.current.set(key, remoteErrorText(t, err, 'groupClaimUnavailable'))
      setGroupCodesTick(function (v) { return v + 1 })
    })
  }
  useEffect(function () {
    if (!groupMode || !groupSelectedGroup || !selectedGroupId) return
    for (const run of activeRuns) {
      if (!Array.isArray(run.members)) continue
      run.members.forEach(function (m) {
        if (!m || m.status !== 'pending_approval' || !m.memberId) return
        const key = run.id + '|' + m.memberId
        if (groupClaimAttemptedRef.current.has(key)) return
        groupClaimAttemptedRef.current.add(key)
        claimGroupCode(groupSelectedGroup.id, run.id, m.memberId, key)
      })
    }
  }, [groupMode, groupSelectedGroup, selectedGroupId])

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
    const hidden = Array.isArray(roomsState.hiddenSessionIds) ? roomsState.hiddenSessionIds : []
    const hiddenSet = new Set(hidden)
    return base.filter(function (s) {
      if (hiddenSet.has(s.id)) return false
      return true
    })
  }, [sessionsState, workspaces, selectedId, mainViewId, roomsState.hiddenSessionIds, roomsState.rooms, known, knownBindingsVersion, codexBindingsVersion, pendingNewAnchor])

  // Default selection: the local session the user was viewing before entering
  // the panel (retainedBy.mainView > 0), else the last remembered selection,
  // else the most recently active known Gemini-bound session, else the first.
  useEffect(function () {
    if (directDmEmployee) return
    // Group mode selects its anchor from the plugin room record; never let the
    // private-session default picker override the room's anchor.
    if (groupMode) return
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
  }, [visible, selectedId, pendingNewAnchor, directDmEmployee, groupMode])

  useEffect(function () {
    if (!pendingNewAnchor) return
    if (sessionsState && sessionsState.byId && sessionsState.byId[pendingNewAnchor]) setPendingNewAnchor('')
  }, [sessionsState, pendingNewAnchor])

  useEffect(function () {
    if (selectedId) writeLocal(LS_LAST_SESSION, selectedId)
  }, [selectedId])

  const snap = useSessionSnapshot(selectedId, !!selectedId && !groupMode, { fast: !!awaiting && !groupMode })
  const data = snap.data
  async function syncCodegraph({ groupId, anchorId }) {
    if (!groupId && !anchorId) return
    const key = groupId ? 'group:' + groupId : 'anchor:' + anchorId
    const pending = codegraphPending.current
    if (pending.has(key)) return
    pending.add(key)
    setCodegraphBusyFor(new Set(pending))
    let text, duration = 6000
    try {
      const result = await postJsonRemote('/agy-panel/api/fs/codegraph-sync',
        groupId ? { group_id: groupId } : { anchor_session_id: anchorId })
      text = result.summary || t('codegraphDone')
    } catch (err) {
      if (err.code === 'CODEGRAPH_NOT_FOUND' || err.status === 503) duration = 12000
      text = err.serverMessage || t('codegraphFailed')
    } finally {
      pending.delete(key)
      setCodegraphBusyFor(new Set(pending))
      reloadRooms()
      reloadGroups()
    }
    const notice = { text }
    setCodegraphNotice(prev => ({ ...prev, [key]: notice }))
    setTimeout(() => setCodegraphNotice(prev => {
      if (prev[key] !== notice) return prev
      const next = { ...prev }
      delete next[key]
      return next
    }), duration)
  }

  const compactGemini = function (sessionId) {
    const sid = typeof sessionId === 'string' ? sessionId : ''
    if (!sid || geminiCompactingRef.current[sid]) return Promise.resolve(null)
    geminiCompactingRef.current[sid] = true
    setGeminiCompactingFor(function (prev) { return Object.assign({}, prev, { [sid]: true }) })
    setCompactNotice(null)
    const clear = function () {
      delete geminiCompactingRef.current[sid]
      setGeminiCompactingFor(function (prev) {
        const next = Object.assign({}, prev)
        delete next[sid]
        return next
      })
    }
    return postJson('/agy-panel/api/gemini/compact', { dsh_session_id: sid }).then(function (json) {
      const before = json && json.before_tokens !== undefined && json.before_tokens !== null && Number.isFinite(Number(json.before_tokens)) ? formatCompactTokens(Number(json.before_tokens)) : ''
      const after = json && json.after_tokens !== undefined && json.after_tokens !== null && Number.isFinite(Number(json.after_tokens)) ? formatCompactTokens(Number(json.after_tokens)) : ''
      const text = before && after ? t('geminiCompactDone', { before: before, after: after }) : t('geminiCompactSuccess')
      setCompactNotice({ sessionId: sid, text: text, at: Date.now() })
      return json
    }, function (err) {
      const msg = err && typeof err.serverMessage === 'string' && err.serverMessage ? err.serverMessage.slice(0, 300) : t('geminiCompactFailed')
      setCompactNotice({ sessionId: sid, text: msg, at: Date.now() })
      return null
    }).then(function (result) {
      try { setSummaryNonce(function (n) { return n + 1 }) } catch (e) { /* ignore */ }
      try { snap.reload() } catch (e) { /* ignore */ }
      try { reloadGroups() } catch (e) { /* ignore */ }
      clear()
      return result
    })
  }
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
  const directItem = directDmEmployee
    ? ((Array.isArray(directDm.items) ? directDm.items : []).find(function (x) { return x && x.employee_id === directDmEmployee }) || null)
    : null
  const selectedBase = selectedId && sessionsState && sessionsState.byId ? sessionsState.byId[selectedId] : null
  const selected = selectedBase || (directItem && selectedId && directItem.anchor_session_id === selectedId
    ? { id: selectedId, displayTitle: directItem.display_name || directDmEmployee, title: directItem.display_name || directDmEmployee, cwd: directItem.cwd || '', direct: true }
    : null)
  const selectedStatus = selected && statuses && typeof statuses.get === 'function' ? statuses.get(selected.id) : null
  const dsStatus = dsCodeOfStatus(selectedStatus)
  const summaryBusy = anyKnownRunning()
  const gemAgg = aggregateGemini(data, activeTurn, summaryBusy)

  const awaitingHere = !!(awaiting && awaiting.sessionId === selectedId)
  const composerErr = composerError && composerError.sessionId === selectedId ? composerError.text : ''
  const actionErr = actionError && actionError.sessionId === selectedId ? actionError.text : ''
  const sendingHere = !!selectedId && sendingFor === selectedId
  const stoppingHere = !!selectedId && stoppingFor === selectedId
  const draft = selectedId ? (draftsRef.current.get(selectedId) || '') : ''
  const noticeText = handoffNotice && handoffNotice.text ? handoffNotice.text : ''

  // --- v22 ChatGPT derived values ---
  const codexRunningHere = !!(codexSnap.data && (codexSnap.data.running === true
    || (Array.isArray(codexSnap.data.turns) && codexSnap.data.turns.some(isRunningTurn))))
  const codexSendingHere = !!selectedId && codexSendingFor === selectedId
  const codexStoppingHere = !!selectedId && codexStoppingFor === selectedId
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
  const remoteConn = remoteData && remoteData.connectivity && typeof remoteData.connectivity === 'object' ? remoteData.connectivity : null
  const remoteComposerErr = remoteComposerError && remoteComposerError.sessionId === selectedId ? remoteComposerError.text : ''
  const remoteNoticeText = remoteNotice && remoteNotice.sessionId === selectedId && remoteNotice.text ? remoteNotice.text : ''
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
  useEffect(function () {
    if (!compactNotice) return undefined
    const timer = setTimeout(function () { setCompactNotice(null) }, 6000)
    return function () { clearTimeout(timer) }
  }, [compactNotice])

  // A pending Gemini -> DeepSeek draft handoff is tied to one session and
  // to the DeepSeek workspace; changing session or unmounting aborts it.
  useEffect(function () {
    if (handoffTargetRef.current && handoffTargetRef.current === selectedId) {
      handoffTargetRef.current = ''
      return
    }
    handoffTargetRef.current = ''
    abortHandoff()
  }, [selectedId])
  useEffect(function () {
    return function () { abortHandoff() }
  }, [])

  // If the saved employee was 'ds_intranet' but health failed, fall back to
  // DeepSeek once the probe has actually completed (never before: a slow
  // probe must not overwrite a valid stored choice).
  useEffect(function () {
    if (directDmEmployee) return
    if (employee === 'ds_intranet' && healthChecked && !healthAvailable) {
      setEmployee('deepseek')
      writeLocal(LS_LAST_EMPLOYEE, 'deepseek')
    }
  }, [employee, healthChecked, healthAvailable, directDmEmployee])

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
  const sessionTitle = selected ? (selected.displayTitle || selected.title || shortId(selected.id, 18)) : ''

  return {
    setCollapsed, selectedGroupId, roomMetaById, selectedId, roomMetaByAnchor,
    t, reloadRooms, roomTitleHint, setSelectedGroupId, setSelectedId,
    abortHandoff, setGroupMode, setDrawerOpen, setMobilePage, setInboxFocus,
    healthAvailable, setEmployee, setActionError, setInboxOpen, loadInbox,
    setInboxNotice, inboxFocusSeqRef, groupMode, effectiveEmployee,
    draftsRef, setDraftTick, setFocusTick, setComposerError, setModel,
    codexDraftsRef, setCodexComposerError, codexSendingFor, codexStoppingFor, codexRunningHere,
    codexSnap, setCodexSendingFor, setCodexActionError, setCodexAwaiting, setScrollReset,
    setCodexStoppingFor, setHandoffNotice, reloadGroups, setSummaryNonce, handoffAbortRef, handoffTargetRef,
    employeeRef, selectedIdRef, fillDeepSeekDraft, sendingFor, awaiting,
    stoppingFor, busyOther, runningHere, turns, setSendingFor,
    model, setAwaiting, snap, setStoppingFor, remoteDraftsRef,
    setRemoteDraftTick, setRemoteComposerError, remoteSendingFor, remoteConfigured, remoteHook,
    remoteConn, remoteApprovalIntranet, setRemoteSendingFor, remoteCodesRef, setRemoteCodesTick,
    setRemoteNotice, groupSelectedGroup, openSession, workspaces, newRoomBusy,
    setNewRoomBusy, setPendingNewAnchor, selected, remoteKnownRef, occupiedId,
    occupiedVisible, groupNonce, roomsNonce, summaryNonce, sendingHere,
    remoteSendingHere, codexSendingHere, codexStoppingHere, statuses, codexQuotaState,
    gemAgg, remoteData, remoteHealth, scheme,
    dsStatus, actionErr, noticeText,
    roomMetas, directDm, directDmEmployee, setDirectDmEmployee, directItem,
    remoteLoading, remoteError, remoteCodes, remoteDraft, setRemoteApprovalIntranet,
    remoteDisabledReason, remotePlaceholder, remoteComposerErr, remoteNoticeText, now,
    codexAwaitingHere, codexAwaiting, codexDraft, codexComposerErr, codexActionErr,
    scrollReset, data, busyTitle, awaitingHere, draft,
    stoppingHere, composerErr, focusTick, mode, drawerOpen,
    roomsState, codegraphBusyFor, codegraphNotice, syncCodegraph,
    geminiCompactingFor, compactNotice, compactGemini, known,
    collapsed, groupPanelOpen, setGroupPanelOpen, setRepoOpen, groupRunning,
    groupState, groupCodesRef, groupClaimErrorsRef, inboxFocus, mobilePage,
    inboxState, inboxOpen, inboxNotice, repoOpen, rootRef,
    sessionTitle, props, navigationSeq,
  }
}
