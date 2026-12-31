import React from 'react'
import { memberPanelKey, usePageState } from './page-state.js'
import { createRoomNavigation } from './room-navigation.js'
import { createPrivateActions } from './private-actions.js'
import { createRoomActions } from './room-actions.js'
import { useRoomStatus } from './room-status.js'
import { DeepSeekWorkspace, DeepSeekWorkspaceNative, scheduleDiagReport, setDiagLastActive } from './deepseek-embed.js'
import { EcErrorBoundary, NoSessionPlaceholder } from './primitives.js'
import { WorkspaceShell } from './navigation.js'
import { RemoteStatePill, RemoteWorkspace } from './workspace-remote.js'
import { CodexWorkspace } from './workspace-codex.js'
import { GeminiWorkspace } from './workspace-gemini.js'
import { roomModeFromState, writeLocal } from './session-store.js'
import { GroupWorkspace } from './group.js'
import { GroupGlyph } from './navigation.js'
import { postJsonRemote } from './api.js'
import { MemoryRepoDrawer, PendingInboxBar, PendingInboxDrawer } from './drawers.js'
import { codexDiagFlags } from './codex-model.js'
import { QqSidebar } from './sidebar.js'
import { CreateGroupModal } from './create-group-modal.js'
import { GroupTopBar, PrivateTopBar } from './topbars.js'
import { baseName, employeeById } from './format.js'
const h = React.createElement
const useEffect = React.useEffect
const useState = React.useState
export function EmployeeCenterPage(props) {
  const state = usePageState(props)
  const navigation = createRoomNavigation(state)
  const privateActions = createPrivateActions(state)
  const rooms = createRoomActions(state, navigation)
  const status = useRoomStatus(state, navigation, rooms)
  const [createOpen, setCreateOpen] = useState(false)
  const [newChatBusy, setNewChatBusy] = useState(false)
  const {
    t, selected, effectiveEmployee, dsStatus, workspaces, selectedId, actionErr,
    noticeText, remoteHealth, remoteConn, remoteData, remoteLoading,
    remoteError, remoteHook, remoteCodes, remoteDraft, remoteApprovalIntranet,
    setRemoteApprovalIntranet, remoteSendingHere, remoteDisabledReason, remotePlaceholder, remoteComposerErr,
    remoteNoticeText, codexSnap, now, codexRunningHere, codexAwaitingHere,
    codexAwaiting, codexDraft, codexSendingHere, codexStoppingHere, codexComposerErr,
    setCodexComposerError, codexActionErr, codexQuotaState, scrollReset, data,
    snap, busyOther, busyTitle, occupiedVisible, runningHere,
    awaitingHere, draft, model, sendingHere, stoppingHere,
    composerErr, setComposerError, focusTick, groupSelectedGroup, mode,
    setMobilePage, setDrawerOpen, groupMode, drawerOpen, collapsed,
    groupPanelOpen, setGroupPanelOpen, setRepoOpen, healthAvailable, groupRunning,
    selectedGroupId, groupState, reloadGroups, groupCodesRef, groupClaimErrorsRef,
    reloadRooms, inboxFocus, mobilePage, inboxState, inboxOpen,
    inboxNotice, repoOpen, loadInbox, scheme, rootRef,
    sessionTitle, roomMetas, directDm, directDmEmployee, directItem,
    roomsState, codegraphBusyFor, codegraphNotice, syncCodegraph,
    geminiCompactingFor, compactNotice, compactGemini, known,
  } = state
  const {
    selectSession, updateCollapsed, openInbox, closeInbox, jumpFromInbox,
    openDirectDm, newDirectChat, enterGroupRoom,
  } = navigation
  const {
    setRemoteDraft, dismissRemoteComposerError, sendRemote, fillCodexDraft, changeCodexDraft,
    sendCodex, stopCodex, saveCodexSandbox, pickCodexStarter, fillDraft,
    changeDraft, changeModel, sendMessage, stopTurn, pickStarter,
    transferToDeepSeek,
  } = privateActions
  const {
    newRoom, enterNative, newDeepSeek, adoptNativeSession, goOccupied,
    enterGroupMode, openGroupHub, openGroupMemberDm, sendGroupMessage, cancelGroupRun,
    synthesizeGroupRun, updateGroupSettings, createGroup, archiveRoom,
  } = rooms
  void selectSession
  const { statusFor, activeRoomMeta, activeRoomId, activity, schemeClass } = status
  void newRoom
  void enterGroupMode
  void activeRoomId

  const viewKind = groupMode ? 'group' : (directDmEmployee ? 'direct' : 'member')
  const sessionChipId = viewKind === 'direct'
    ? (selectedId || (directItem && directItem.anchor_session_id) || '')
    : (selectedId || (activeRoomMeta && activeRoomMeta.anchorSessionId) || '')
  const graphKey = groupMode ? 'group:' + selectedGroupId : 'anchor:' + sessionChipId
  // The group snapshot stops polling in private chats.
  const groupGraph = groupMode ? groupState.capabilities?.codegraph : undefined
  const codegraphAvailable = typeof groupGraph === 'boolean' ? groupGraph : roomsState.capabilities?.codegraph !== false
  const codegraphBusy = codegraphBusyFor.has(graphKey)
  const commandNotice = codegraphBusy ? t('codegraphBusyDesc') : codegraphNotice[graphKey]?.text
  const onCodegraphSync = () => syncCodegraph(groupMode ? { groupId: selectedGroupId } : { anchorId: sessionChipId })
  const gemKnown = effectiveEmployee === 'gemini' && known && typeof known.get === 'function' ? known.get(sessionChipId) : null
  const gemSnapBinding = effectiveEmployee === 'gemini' && data && data.binding ? data.binding : null
  const snapOwn = !!(gemSnapBinding && data && data.session && data.session.id === sessionChipId)
  let gemBinding = null
  if (effectiveEmployee === 'gemini') {
    if (snapOwn) {
      const snapCtx = gemSnapBinding.context_tokens !== undefined && gemSnapBinding.context_tokens !== null && Number.isFinite(Number(gemSnapBinding.context_tokens)) ? Number(gemSnapBinding.context_tokens) : null
      const snapCompactedAt = typeof gemSnapBinding.compacted_at === 'string' ? gemSnapBinding.compacted_at : ''
      gemBinding = Object.assign({}, gemKnown || {}, {
        bound: !!gemSnapBinding.conversation_id,
        contextTokens: snapCtx !== null ? snapCtx : (gemKnown && gemKnown.contextTokens !== undefined ? gemKnown.contextTokens : null),
        compactedAt: snapCompactedAt || (gemKnown && gemKnown.compactedAt ? gemKnown.compactedAt : ''),
        compacting: data && data.compacting === true,
      })
    } else if (gemKnown) {
      gemBinding = gemKnown
    }
  }
  const gemCompactBusy = !!(gemBinding && gemBinding.compacting === true) || (!!sessionChipId && geminiCompactingFor[sessionChipId] === true)
  const compactNoticeText = compactNotice && compactNotice.sessionId === selectedId ? compactNotice.text : ''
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
        onEnter: enterNative, onNew: newDeepSeek, error: actionErr, hideTopbar: true,
        renderFactorySlot: props.renderFactorySlot, onSelectedSession: adoptNativeSession,
        notice: noticeText,
      })))
  } else if (effectiveEmployee === 'ds_intranet') {
    if (selectedId) {
      const rfTitle = (selected && selected.cwd ? baseName(selected.cwd) : '') || sessionTitle || t('remoteWorkspaceFallbackTitle')
      const remoteFallback = function (err, retry) {
        return h(WorkspaceShell, { t: t, className: 'ec-remote' },
          h('div', { className: 'ec-errorbar', style: { margin: '12px 16px 0' }, role: 'alert' },
            h('span', null, t('remoteWorkspaceError', { msg: String((err && err.message) || err || '') })),
            typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))
      }
      void rfTitle
      wsKids.push(h(EcErrorBoundary, { key: 'remote-workspace', resetKey: selectedId, renderFallback: remoteFallback },
        h(RemoteWorkspace, {
          key: 'remote', t: t, sessionId: selectedId, session: selected, hideTopbar: true,
          data: remoteData, loading: remoteLoading, error: remoteError, onReload: remoteHook.reload,
          health: remoteHealth, codes: remoteCodes,
          draft: remoteDraft, onDraftChange: setRemoteDraft,
          approvalIntranet: remoteApprovalIntranet, onApprovalChange: setRemoteApprovalIntranet,
          sending: remoteSendingHere,
          disabledReason: remoteDisabledReason, placeholder: remotePlaceholder,
          composerError: remoteComposerErr, onDismissComposerError: dismissRemoteComposerError,
          notice: remoteNoticeText,
          onSend: sendRemote,
          voiceTranscribe: props.voiceTranscribe, voiceAvailable: props.voiceAvailable,
        })))
    } else {
      wsKids.push(h(NoSessionPlaceholder, { key: 'none', t: t, kind: 'intranet' }))
    }
  } else if (effectiveEmployee === 'codex') {
    if (selectedId) {
      const codexFallback = function (err, retry) {
        return h(WorkspaceShell, { t: t, className: 'ec-codex', notice: noticeText },
          h('div', { className: 'ec-errorbar', style: { margin: '12px 16px 0' }, role: 'alert' },
            h('span', null, t('codexWorkspaceError', { msg: String((err && err.message) || err || '') })),
            typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))
      }
      wsKids.push(h(EcErrorBoundary, { key: 'codex-workspace', resetKey: selectedId, renderFallback: codexFallback },
        h(CodexWorkspace, {
          status: statusFor('codex'),
          key: 'codex-' + selectedId, t: t, sessionId: selectedId, session: selected, hideTopbar: true,
          data: codexSnap.data, snapLoading: codexSnap.loading, snapError: codexSnap.error, onReload: codexSnap.reload,
          now: now, runningHere: codexRunningHere, awaitingHere: codexAwaitingHere,
          awaitingText: codexAwaiting && codexAwaiting.sessionId === selectedId ? codexAwaiting.text : '',
          onRetryTurn: fillCodexDraft, draft: codexDraft, setDraft: changeCodexDraft,
          sendingHere: codexSendingHere, stoppingHere: codexStoppingHere,
          onSend: sendCodex, onStop: stopCodex, onSaveSandbox: saveCodexSandbox,
          composerError: codexComposerErr, onDismissError: function () { setCodexComposerError(null) },
          actionError: codexActionErr, onPickStarter: pickCodexStarter,
          quota: codexQuotaState.data, voiceTranscribe: props.voiceTranscribe, voiceAvailable: props.voiceAvailable,
          scrollReset: scrollReset, notice: commandNotice || noticeText, codegraphBusy, codegraphAvailable, onCodegraphSync,
        })))
    } else {
      wsKids.push(h(NoSessionPlaceholder, { key: 'none', t: t, kind: 'codex' }))
    }
  } else if (selectedId) {
    const gemFallback = function (err, retry) {
      return h(WorkspaceShell, { t: t, className: 'ec-gem', notice: compactNoticeText || noticeText },
        h('div', { className: 'ec-errorbar', style: { margin: '12px 16px 0' }, role: 'alert' },
          h('span', null, t('geminiError', { msg: String((err && err.message) || err || '') })),
          typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))
    }
    wsKids.push(h(EcErrorBoundary, { key: 'gem-workspace', resetKey: selectedId, renderFallback: gemFallback },
      h(GeminiWorkspace, {
        key: 'gem', t: t, sessionId: selectedId, session: selected, data: data, hideTopbar: true,
        snapLoading: snap.loading, snapError: snap.error, onReload: snap.reload, now: now,
        busyOther: busyOther, busyTitle: busyTitle, occupiedVisible: occupiedVisible, onGoOccupied: goOccupied,
        runningHere: runningHere, awaitingHere: awaitingHere, onRetryTurn: fillDraft,
        draft: draft, setDraft: changeDraft, model: model, setModel: changeModel,
        sendingHere: sendingHere, stoppingHere: stoppingHere, onSend: sendMessage, onStop: stopTurn,
        actionError: actionErr,
        onPickStarter: pickStarter, composerError: composerErr,
        onDismissError: function () { setComposerError(null) },
        scrollReset: scrollReset, focusTick: focusTick,
        codegraphBusy, codegraphAvailable, onCodegraphSync, notice: commandNotice || compactNoticeText || noticeText, onHandoffToDeepSeek: transferToDeepSeek,
        geminiBinding: gemBinding, geminiCompacting: gemCompactBusy,
        onCompactGemini: function () { return compactGemini(sessionChipId) },
        voiceTranscribe: props.voiceTranscribe, voiceAvailable: props.voiceAvailable,
      })))
  } else {
    wsKids.push(h(NoSessionPlaceholder, { key: 'none', t: t, kind: 'gemini' }))
  }

  const activeGroupName = (groupSelectedGroup && groupSelectedGroup.name) || (activeRoomMeta && (activeRoomMeta.name || activeRoomMeta.title)) || t('groupUnnamed')
  const activeGroupCwd = (groupSelectedGroup && groupSelectedGroup.cwd) || (activeRoomMeta && activeRoomMeta.cwd) || ''
  let sidebarControl = null
  if (mode === 'narrow') {
    sidebarControl = h('button', { type: 'button', className: 'ec-back-btn ec-sidebar-control', title: t('sessionsBack'),
      onClick: function () { setMobilePage('list'); setDrawerOpen(false) } }, '←')
  } else if (mode === 'mid') {
    const midTitle = groupMode ? activeGroupName : ((employeeById(effectiveEmployee) || {}).name || '')
    sidebarControl = h('button', {
      type: 'button', className: 'ec-ws-title-btn ec-sidebar-control', 'aria-haspopup': 'true', 'aria-expanded': !!drawerOpen,
      title: t('sessionMenuTitle'), onClick: function () { setDrawerOpen(function (v) { return !v }) },
    }, h('span', { className: 'ec-ws-title-text' }, midTitle),
    h('span', { className: 'ec-ws-caret', 'aria-hidden': true }, '▾'))
  } else if (mode === 'wide' && collapsed) {
    sidebarControl = h('button', { type: 'button', className: 'ec-back-btn ec-sidebar-control', title: t('sessionsExpand'),
      onClick: function () { updateCollapsed(false) } }, t('sessionsExpand'))
  }
  const toggleGroupPanel = function () {
    const open = !groupPanelOpen
    setGroupPanelOpen(open)
    writeLocal(memberPanelKey, open)
  }
  const groupTopbar = groupMode
    ? h(GroupTopBar, {
      t: t, sidebarControl: sidebarControl, groupId: selectedGroupId, name: activeGroupName,
      cwd: activeGroupCwd, groupPanelOpen: groupPanelOpen, onToggleGroupPanel: toggleGroupPanel,
    })
    : null
  const privateCwd = viewKind === 'direct'
    ? ((directItem && directItem.cwd) || '')
    : ((selected && selected.cwd) || (activeRoomMeta && activeRoomMeta.cwd) || '')
  const directRunning = effectiveEmployee === 'deepseek' ? dsStatus.level === 'busy' : (effectiveEmployee === 'codex' ? codexRunningHere : runningHere)
  const newDirect = function () {
    if (newChatBusy) return
    setNewChatBusy(true)
    Promise.resolve().then(function () { return newDirectChat() }).then(function () { setNewChatBusy(false) }, function () { setNewChatBusy(false) })
  }
  const privateTopbar = !groupMode
    ? h(PrivateTopBar, {
      t: t, sidebarControl: sidebarControl, viewKind: viewKind, employee: effectiveEmployee,
      cwd: privateCwd, anchorId: sessionChipId, sessionChipId: sessionChipId,
      groupId: selectedGroupId, groupName: activeGroupName, status: statusFor(effectiveEmployee),
      runningHere: directRunning, newChatBusy: newChatBusy, onNewChat: newDirect,
      onBack: function () {
        enterGroupRoom({
          id: (activeRoomMeta && activeRoomMeta.id) || selectedGroupId,
          anchorSessionId: (activeRoomMeta && activeRoomMeta.anchorSessionId) || selectedId || '',
        })
      },
    })
    : null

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
        codegraphBusy, codegraphAvailable, onCodegraphSync, commandNotice,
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
  const roomsList = Array.isArray(roomMetas) && roomMetas.length ? roomMetas : (Array.isArray(groupState.groups) ? groupState.groups : [])
  const sidebarProps = {
    t: t,
    directItems: directDm.items,
    statusFor: statusFor,
    rooms: roomsList,
    activeDirect: viewKind === 'direct' ? directDmEmployee : '',
    activeGroupId: (groupMode || viewKind === 'member') ? selectedGroupId : '',
    onSelectDirect: openDirectDm,
    onSelectGroup: enterGroupRoom,
    onArchiveRoom: archiveRoom,
    onOpenMemory: function () { setRepoOpen(true) },
    onCreateGroup: function () { setCreateOpen(true) },
  }
  let drop = null
  if (mode === 'mid' && drawerOpen) {
    drop = [
      h('div', { key: 'mask', className: 'ec-drop-mask', onClick: function () { setDrawerOpen(false) } }),
      h('div', { key: 'drop', className: 'ec-session-drop', role: 'dialog', 'aria-label': t('sessionMenuTitle') },
        h(QqSidebar, Object.assign({}, sidebarProps, { variant: 'drop', onCollapse: function () { setDrawerOpen(false) } }))),
    ]
  }
  const activeWsKids = groupMode
    ? (groupRoom ? [groupRoom] : [h('div', { key: 'group-empty', className: 'ec-empty ec-group-empty' },
      h(GroupGlyph, { size: 40 }),
      h('div', { className: 'ec-empty-title' }, t('groupEmptyRoomTitle')),
      h('div', { className: 'ec-empty-hint' }, t('groupEmptyRoomHint')))])
    : wsKids
  const workspaceNode = h('div', { key: 'ws', className: 'ec-ws' + (groupMode ? ' ec-ws--group' : '') + ' ec-ws--room' },
    groupMode ? groupTopbar : privateTopbar, activeWsKids, drop)

  let body
  if (mode === 'narrow') {
    if (mobilePage === 'list') {
      body = h('div', { key: 'body', className: 'ec-body ec-body--sidebar' },
        h(QqSidebar, Object.assign({}, sidebarProps, { variant: 'full' })))
    } else {
      body = h('div', { key: 'body', className: 'ec-body' }, workspaceNode)
    }
  } else {
    const inline = mode === 'wide' && !collapsed
    body = h('div', { key: 'body', className: 'ec-body' },
      inline ? h(QqSidebar, Object.assign({}, sidebarProps, { variant: 'inline', onCollapse: function () { updateCollapsed(true) } })) : null,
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
  if (createOpen) rootKids.push(h(CreateGroupModal, {
    key: 'create-group', t: t, open: true, workspaces: workspaces,
    onClose: function () { setCreateOpen(false) }, onSubmit: createGroup,
  }))
  if (repoOpen) rootKids.push(h(MemoryRepoDrawer, { key: 'repo', t, onClose: function () { setRepoOpen(false) } }))
  if (inboxOpen) {
    rootKids.push(h(PendingInboxDrawer, {
      key: 'inbox-drawer', t: t, open: true, items: inboxState.items, loaded: inboxState.loaded, loading: inboxState.loading,
      error: inboxState.error, now: Date.now(), onClose: closeInbox, onJump: jumpFromInbox,
      onRetry: function () { loadInbox() },
    }))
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
