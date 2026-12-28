import React from 'react'
import { memberPanelKey, usePageState } from './page-state.js'
import { createRoomNavigation } from './room-navigation.js'
import { createPrivateActions } from './private-actions.js'
import { createRoomActions } from './room-actions.js'
import { useRoomStatus } from './room-status.js'
import { DeepSeekWorkspace, DeepSeekWorkspaceNative, scheduleDiagReport, setDiagLastActive } from './deepseek-embed.js'
import { EcErrorBoundary, NoSessionPlaceholder } from './primitives.js'
import { baseName } from './format.js'
import { GroupGlyph, RoomModeBar, SessionsPane, WorkspaceShell, WorkspaceTopBar } from './navigation.js'
import { RemoteStatePill, RemoteWorkspace } from './workspace-remote.js'
import { CodexWorkspace } from './workspace-codex.js'
import { GeminiWorkspace } from './workspace-gemini.js'
import { roomModeFromState, roomModeToEmployee, writeLocal } from './session-store.js'
import { GroupWorkspace } from './group.js'
import { postJsonRemote } from './api.js'
import { MemoryRepoDrawer, PendingInboxBar, PendingInboxDrawer } from './drawers.js'
import { codexDiagFlags } from './codex-model.js'
const h = React.createElement
const useEffect = React.useEffect
export function EmployeeCenterPage(props) {
  const state = usePageState(props)
  const navigation = createRoomNavigation(state)
  const privateActions = createPrivateActions(state)
  const rooms = createRoomActions(state, navigation)
  const status = useRoomStatus(state, navigation, rooms)
  const {
    t, viewPrefs, sessionTree, newRoomBusy, selected,
    effectiveEmployee, dsStatus, workspaces, selectedId, actionErr,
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
    sessionTitle,
  } = state
  const {
    setViewMode, selectSession, toggleWorkspace, updateCollapsed, switchEmployee,
    openInbox, closeInbox, jumpFromInbox,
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
    synthesizeGroupRun, updateGroupSettings,
  } = rooms
  const {
    paneSelectedId, handleArchiveSession, archivingSessionId, statusFor, activeRoomMeta,
    activeRoomId, activity, pendingArchiveConfirm, setPendingArchiveConfirm, schemeClass,
  } = status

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
        onEnter: enterNative, onNew: newDeepSeek, error: actionErr,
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
          sendingHere: codexSendingHere, stoppingHere: codexStoppingHere,
          onSend: sendCodex, onStop: stopCodex, onSaveSandbox: saveCodexSandbox,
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
        runningHere: runningHere, awaitingHere: awaitingHere, onRetryTurn: fillDraft,
        draft: draft, setDraft: changeDraft, model: model, setModel: changeModel,
        sendingHere: sendingHere, stoppingHere: stoppingHere, onSend: sendMessage, onStop: stopTurn,
        actionError: actionErr,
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
