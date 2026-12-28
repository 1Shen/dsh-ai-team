import React from 'react'
import { groupActiveBusyMembers, groupActiveRunsOf, groupModelMembers } from './group-helpers.js'
import { useNow } from './session-hooks.js'
import { remoteErrorText } from './api.js'
import { GroupMessageItem, GroupRunCard, GroupTurnCards, groupHandoffInstruction } from './group-messages.js'
import { EcErrorBoundary, Spinner } from './primitives.js'
import { GroupGlyph, WorkspaceShell } from './navigation.js'
import { GroupComposer } from './group-composer.js'
import { GroupMemberPanel } from './member-panel.js'
const useState = React.useState
const useRef = React.useRef
const useEffect = React.useEffect
const h = React.createElement
export function GroupWorkspace(props) {
  const t = props.t
  const group = props.group && typeof props.group === 'object' ? props.group : null
  const groupId = group && typeof group.id === 'string' ? group.id : ''
  const messages = group && Array.isArray(group.messages) ? group.messages : []
  const activeRuns = groupActiveRunsOf(group)
  const activeRun = activeRuns.length ? activeRuns[0] : null
  const activeBusyMembers = groupActiveBusyMembers(activeRuns)
  const runs = group && Array.isArray(group.runs) ? group.runs : []
  const latestRun = runs.length ? runs[runs.length - 1] : null
  // A finished multi-member run with >=2 successful replies stays visible so
  // the on-demand "整合本轮" button is reachable even when synthesis is OFF.
  const latestDoneIntegrable = !!latestRun && latestRun.status === 'done'
    && Array.isArray(latestRun.called) && latestRun.called.length >= 2
    && (Array.isArray(latestRun.members) ? latestRun.members : []).filter(function (m) {
      return m && m.status === 'done' && typeof m.text === 'string' && m.text.trim()
    }).length >= 2
  const terminalRun = !activeRuns.length && latestRun && (latestRun.status === 'failed' || latestRun.status === 'cancelled' || latestRun.status === 'partial' || latestDoneIntegrable) ? latestRun : null
  const modelMembers = groupModelMembers(group)
  const groupCodes = props.groupCodes && typeof props.groupCodes.get === 'function' ? props.groupCodes : new Map()
  const claimErrors = props.groupClaimErrors && typeof props.groupClaimErrors.get === 'function' ? props.groupClaimErrors : new Map()
  const needsTick = !!activeRun || groupCodes.size > 0 || messages.some(function (m) { return m && m.autoHandoff && m.autoHandoff.state === 'countdown' })
  const tickNow = useNow(!!needsTick)
  const now = needsTick ? tickNow : Date.now()
  const composerFillPair = useState(null)
  const composerFill = composerFillPair[0]
  const setComposerFill = composerFillPair[1]
  const cancelPair = useState(false)
  const canceling = cancelPair[0]
  const setCanceling = cancelPair[1]
  const actionErrPair = useState('')
  const actionError = actionErrPair[0]
  const setActionError = actionErrPair[1]
  const streamRef = useRef(null)
  const nearBottomRef = useRef(true)
  const anchorPair = useState(null)
  const anchorHighlight = anchorPair[0]
  const setAnchorHighlight = anchorPair[1]
  const jumpPair = useState(false)
  const showJump = jumpPair[0]
  const setShowJump = jumpPair[1]
  const contentSig = messages.map(function (m) {
    if (!m) return ''
    return [m.id || '', m.role || '', m.text || '', m.memberId || ''].join('\u0001')
  }).join('\u0002') + '\u0003' + (activeRun ? [activeRun.id, activeRun.status || '', (activeRun.members || []).map(function (m) { return [m && m.memberId, m && m.status, m && m.text, m && m.error, m && m.waitReason].join(':') }).join('|'), activeRun.synthesis ? (activeRun.synthesis.status || '') + ':' + (activeRun.synthesis.text || '') + ':' + (activeRun.synthesis.error || '') : ''].join('\u0004') : '') + '\u0003' + (terminalRun ? [terminalRun.id, terminalRun.status || ''].join(':') : '') + '\u0003' + Array.from(groupCodes.keys()).join(',') + '\u0003' + groupId
  const onStreamScroll = function (e) {
    const el = (e && e.currentTarget) || streamRef.current
    let near = true
    if (el) {
      const height = typeof el.scrollHeight === 'number' ? el.scrollHeight : 0
      const top = typeof el.scrollTop === 'number' ? el.scrollTop : 0
      const client = typeof el.clientHeight === 'number' ? el.clientHeight : 0
      near = (height - top - client) < 48
    }
    nearBottomRef.current = near
    setShowJump(!near)
  }
  const scrollGroupToBottom = function () {
    const el = streamRef.current
    if (el) {
      try {
        const top = typeof el.scrollHeight === 'number' ? el.scrollHeight : 0
        if (typeof el.scrollTo === 'function') el.scrollTo({ top: top, behavior: 'auto' })
        else el.scrollTop = top
      } catch (e) {
        try { el.scrollTop = el.scrollHeight } catch (e2) { /* ignore */ }
      }
    }
    nearBottomRef.current = true
    setShowJump(false)
  }
  useEffect(function () {
    nearBottomRef.current = true
    setShowJump(false)
    scrollGroupToBottom()
    setComposerFill(null); setCanceling(false); setActionError('')
    setAnchorHighlight(null)
  }, [groupId])
  useEffect(function () {
    if (!nearBottomRef.current) return
    scrollGroupToBottom()
  }, [contentSig])
  // v7 P0 inbox jump: briefly highlight + scroll to the projected run/member
  // card. Never approves/changes any state; the snapshot stays authoritative.
  useEffect(function () {
    const ft = props.focusTarget
    if (!ft || ft.groupId !== groupId) return undefined
    const jumpSeq = ft.jumpSeq || 0
    setAnchorHighlight({ runId: ft.runId || '', memberId: ft.memberId || '', remoteRequestId: ft.remoteRequestId || '', stamp: jumpSeq })
    let tries = 0
    let retryTimer = null
    const locate = function () {
      try {
        const root = streamRef.current
        if (!root || typeof root.querySelector !== 'function') return false
        let el = null
        if (ft.memberId) {
          const mid = String(ft.memberId).replace(/["\\]/g, '\\$&')
          el = root.querySelector('[data-member-id="' + mid + '"]')
        }
        if (!el && ft.remoteRequestId) {
          const rid = String(ft.remoteRequestId).replace(/["\\]/g, '\\$&')
          el = root.querySelector('[data-remote-request-id="' + rid + '"]')
        }
        if (!el && ft.runId) {
          const rid = String(ft.runId).replace(/["\\]/g, '\\$&')
          el = root.querySelector('[data-run-id="' + rid + '"]')
        }
        if (!el) return false
        if (typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'center', behavior: 'smooth' })
        return true
      } catch (e) { return false }
    }
    if (!locate()) {
      retryTimer = setInterval(function () {
        tries += 1
        if (locate() || tries >= 8) { clearInterval(retryTimer); retryTimer = null }
      }, 250)
    }
    const clearTimer = setTimeout(function () { setAnchorHighlight(null) }, 2600)
    return function () {
      if (retryTimer) clearInterval(retryTimer)
      clearTimeout(clearTimer)
    }
  }, [groupId, props.focusTarget && props.focusTarget.jumpSeq])
  const synthRunning = runs.some(run => run?.synthesis?.status === 'running')
  const runningHere = activeRuns.length > 0 || synthRunning
  const doCancel = function (runId) {
    const targetRunId = typeof runId === 'string' && runId ? runId : ''
    if ((!activeRuns.length && !synthRunning) || canceling) return
    setCanceling(true); setActionError('')
    Promise.resolve().then(function () { return targetRunId ? props.onCancelGroup(targetRunId) : props.onCancelGroup() }).then(function () {
      setCanceling(false)
    }, function (err) {
      setCanceling(false); setActionError(remoteErrorText(t, err, 'groupCancelFailed'))
    })
  }
  const fillHandoff = function (info, name) {
    if (!info) return
    setComposerFill({
      seq: Date.now() + Math.random(),
      text: '@' + (name || info.to) + ' ' + groupHandoffInstruction(info),
    })
  }
  const sendHandoff = function (sourceMessageId, immediate) {
    return props.onCardAction('trigger', { group_id: groupId, sourceMessageId: sourceMessageId, immediate: immediate === true })
  }
  const cancelHandoff = function (sourceMessageId) {
    return props.onCardAction('cancel-auto', { group_id: groupId, sourceMessageId: sourceMessageId })
  }
  if (!group) {
    let body
    if (props.loading) body = h('div', { className: 'ec-empty' }, h(Spinner), h('div', { className: 'ec-empty-hint' }, t('groupLoading')))
    else if (props.error) body = h('div', { className: 'ec-errorbar', role: 'alert', style: { margin: '12px 16px 0' } },
      h('span', null, t('groupLoadFailed', { msg: props.error || t('groupLoadErrorGeneric') })),
      typeof props.onRetry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: props.onRetry }, t('retry')) : null)
    else body = h('div', { className: 'ec-empty' }, h(GroupGlyph, { size: 44 }), h('div', { className: 'ec-empty-title' }, t('groupEmptyRoomTitle')), h('div', { className: 'ec-empty-hint' }, t('groupEmptyRoomHint')))
    return h(WorkspaceShell, { t: t, className: 'ec-group' }, body)
  }
  const streamKids = []
  if (!messages.length && !activeRuns.length && !terminalRun) {
    streamKids.push(h('div', { key: 'empty', className: 'ec-empty ec-group-empty' },
      h(GroupGlyph, { size: 40 }),
      h('div', { className: 'ec-empty-title' }, t('groupEmptyRoomTitle')),
      h('div', { className: 'ec-empty-hint' }, t('groupEmptyRoomHint'))))
  }
  messages.forEach(function (msg, i) {
    const key = msg && msg.id ? String(msg.id) : ('msg-' + i)
    streamKids.push(h(EcErrorBoundary, {
      key: 'msg-' + key,
      renderFallback: function (err, retry) {
        return h('div', { className: 'ec-group-msg-error', role: 'alert' },
          t('groupMessageRenderFailed', { msg: String((err && err.message) || err || '') }),
          typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null)
      },
    }, h(GroupMessageItem, {
      t: t, msg: msg, group: group, onReload: props.onRetry, anchorId: props.anchorId || '',
      groupRunning: activeRuns.length > 0,
      busyMemberIds: activeBusyMembers,
      onHandoffSend: sendHandoff, onHandoffCancel: cancelHandoff, now: now,
      onHandoffFill: fillHandoff,
    })))
  })
  const runFallback = function (err, retry) {
    return h('div', { className: 'ec-group-run-card' },
      h('div', { className: 'ec-error-item', role: 'alert' }, t('groupRunRenderFailed', { msg: String((err && err.message) || err || '') })),
      typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null)
  }
  if (activeRuns.length) {
    activeRuns.forEach(function (aRun) {
      streamKids.push(h(EcErrorBoundary, { key: 'run-' + aRun.id, resetKey: aRun.id, renderFallback: runFallback },
        h(GroupRunCard, {
          t: t, group: group, run: aRun, messages: messages, codes: groupCodes, claimErrors: claimErrors, now: now,
          highlight: !!(anchorHighlight && anchorHighlight.runId === aRun.id),
          highlightMemberId: anchorHighlight ? (anchorHighlight.memberId || '') : '',
          highlightRemoteRequestId: anchorHighlight ? (anchorHighlight.remoteRequestId || '') : '',
          onOpenHub: props.onOpenHub, onOpenMemberDm: props.onOpenMemberDm, onReload: props.onRetry,
          onIntegrate: props.onIntegrate,
          onCancel: function () { doCancel(aRun.id) }, canceling: canceling,
        })))
    })
  } else if (terminalRun) {
    streamKids.push(h(EcErrorBoundary, { key: 'run-terminal-' + terminalRun.id, resetKey: terminalRun.id, renderFallback: runFallback },
      h(GroupRunCard, {
        t: t, group: group, run: terminalRun, messages: messages, codes: groupCodes, claimErrors: claimErrors, now: now, terminal: true,
        highlight: !!(anchorHighlight && terminalRun && anchorHighlight.runId === terminalRun.id),
        highlightMemberId: anchorHighlight ? (anchorHighlight.memberId || '') : '',
        highlightRemoteRequestId: anchorHighlight ? (anchorHighlight.remoteRequestId || '') : '',
        onOpenHub: props.onOpenHub, onOpenMemberDm: props.onOpenMemberDm, onReload: props.onRetry,
        onIntegrate: props.onIntegrate,
        onCancel: doCancel, canceling: canceling,
      })))
  }
  const stream = h('div', {
    key: 'stream', ref: streamRef, className: 'ec-remote-stream ec-group-stream', onScroll: onStreamScroll,
  }, h('div', { className: 'ec-remote-stream-inner' }, streamKids))
  const jump = showJump ? h('button', { key: 'jump', type: 'button', className: 'ec-jump', onClick: function () { scrollGroupToBottom() } }, '↓ ' + t('backToLatest')) : null
  const body = []
  if (props.error) {
    body.push(h('div', { key: 'refresh-err', className: 'ec-errorbar', role: 'alert', style: { margin: '8px 16px 0' } },
      h('span', null, t('groupRefreshFailed', { msg: props.error || t('groupLoadErrorGeneric') })),
      typeof props.onRetry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: props.onRetry }, t('retry')) : null))
  }
  if (actionError) {
    body.push(h('div', { key: 'action-err', className: 'ec-errorbar', role: 'alert', style: { margin: '8px 16px 0' } },
      h('span', null, actionError),
      h('button', { type: 'button', className: 'ec-link', onClick: function () { setActionError('') } }, t('dismiss'))))
  }
  body.push(h(GroupTurnCards, {
    key: 'turn-cards', t: t, turns: Array.isArray(group.turns) ? group.turns : [], messages: messages,
  }))
  body.push(h('div', { key: 'stream-wrap', className: 'ec-remote-stream-wrap' }, stream, jump))
  body.push(h(EcErrorBoundary, {
    key: 'group-composer-boundary',
    renderFallback: function (err, retry) {
      return h('div', { className: 'ec-composer-wrap ec-group-composer' },
        h('div', { className: 'ec-errorbar', role: 'alert' }, h('span', null, t('groupComposerError', { msg: String((err && err.message) || err || '') })), typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))
    },
  }, h(GroupComposer, {
    t: t, group: group, onSend: props.onSendGroup, runningHere, stopping: canceling, onStop: () => doCancel(),
    fillDraft: composerFill,
    voiceTranscribe: props.voiceTranscribe, voiceAvailable: props.voiceAvailable,
  })))
  return h(WorkspaceShell, { t: t, className: 'ec-group' },
    h('div', { className: 'ec-group-main-layout' },
      h('div', { className: 'ec-group-chat-col' }, body),
      props.groupPanelOpen !== false ? h(EcErrorBoundary, {
        key: 'group-panel', resetKey: groupId,
        renderFallback: (_, retry) => h('button', { type: 'button', className: 'ec-btn', onClick: retry }, t('groupPanelRetry')),
      }, h(GroupMemberPanel, {
        key: groupId, t, members: modelMembers, busy: activeBusyMembers, cooldowns: props.cooldowns,
        onMention: name => setComposerFill({ seq: Date.now() + Math.random(), mode: 'append', text: '@' + name + ' ' }),
        onOpenMemberDm: props.onOpenMemberDm,
        group, anchorId: props.anchorId, sessionTitle: props.sessionTitle, onUpdateGroup: props.onUpdateGroup,
      })) : null))
}

// v7 P0 unified "等你决定" inbox: a thin always-visible top strip (employee
// and group modes) + a read-only drawer. It never approves/sends/claims
// codes and never shows verification codes — "去处理" only navigates.
