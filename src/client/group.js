import React from 'react'
import { groupActiveBusyMembers, groupActiveRunsOf, groupModelMembers, groupRunHasMemberMessage, groupRunHasSynthesisMessage, groupSynthesisExecutorOf, groupSynthesisRoleName } from './group-helpers.js'
import { useNow } from './session-hooks.js'
import { remoteErrorText } from './api.js'
import { GroupMessageItem, GroupMemberRunCard, GroupIntegrateBar, GroupTurnCards, groupHandoffInstruction } from './group-messages.js'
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
  const activeBusyMembers = groupActiveBusyMembers(activeRuns)
  const runs = group && Array.isArray(group.runs) ? group.runs : []
  const latestRun = runs.length ? runs[runs.length - 1] : null
  // Manual synthesis keeps its parent run terminal, outside activeRuns.
  const isIntegrating = run => ['running', 'queued'].includes(run?.synthesis?.status)
  const visibleRuns = activeRuns.slice()
  for (const run of runs) {
    if (run && (run === latestRun || isIntegrating(run)) && !activeRuns.some(a => a.id === run.id)) visibleRuns.push(run)
  }
  const runningHere = activeRuns.length > 0 || visibleRuns.some(isIntegrating)
  const modelMembers = groupModelMembers(group)
  const groupCodes = props.groupCodes && typeof props.groupCodes.get === 'function' ? props.groupCodes : new Map()
  const claimErrors = props.groupClaimErrors && typeof props.groupClaimErrors.get === 'function' ? props.groupClaimErrors : new Map()
  const needsTick = runningHere || groupCodes.size > 0 || messages.some(function (m) { return m && m.autoHandoff && m.autoHandoff.state === 'countdown' })
  const tickNow = useNow(!!needsTick)
  const now = needsTick ? tickNow : Date.now()
  const composerFillPair = useState(null)
  const composerFill = composerFillPair[0]
  const setComposerFill = composerFillPair[1]
  const [stoppingRuns, setStoppingRuns] = useState([])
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
  const progressSig = member => {
    const live = member?.live
    return [member?.memberId, member?.status, member?.text, member?.error, member?.waitReason,
      live?.updatedAt, live?.thinkingText?.length, live?.timeline?.length, live?.progressText].join(':')
  }
  const runSig = visibleRuns.map(run => [run.id, run.status, ...(run.members || []).map(progressSig), progressSig(run.synthesis)].join('|'))
  const contentSig = messages.map(function (m) {
    if (!m) return ''
    return [m.id || '', m.role || '', m.text || '', m.memberId || ''].join('\u0001')
  }).join('\u0002') + '\u0003' + runSig.join('\u0004') + '\u0003' + Array.from(groupCodes.keys()).join(',') + '\u0003' + groupId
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
    setComposerFill(null); setStoppingRuns([]); setActionError('')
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
  const doCancel = function (runId) {
    const targetRunId = typeof runId === 'string' && runId ? runId : ''
    if (!runningHere || stoppingRuns.includes('') || stoppingRuns.includes(targetRunId)) return
    if (!targetRunId && stoppingRuns.length) return
    setStoppingRuns(ids => [...ids, targetRunId])
    setActionError('')
    Promise.resolve().then(() => targetRunId ? props.onCancelGroup(targetRunId) : props.onCancelGroup())
      .catch(err => setActionError(remoteErrorText(t, err, 'groupCancelFailed')))
      .finally(() => setStoppingRuns(ids => ids.filter(id => id !== targetRunId)))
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
  if (!messages.length && !runningHere && !latestRun) {
    streamKids.push(h('div', { key: 'empty', className: 'ec-empty ec-group-empty' },
      h(GroupGlyph, { size: 40 }),
      h('div', { className: 'ec-empty-title' }, t('groupEmptyMessagesTitle')),
      h('div', { className: 'ec-empty-hint' }, t('groupEmptyMessagesHint'))))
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
  const runFallback = (err, retry) => h('div', { className: 'ec-group-msg-error', role: 'alert' },
    t('groupRunRenderFailed', { msg: String(err?.message || err || '') }),
    retry ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null)

  function addCard(run, member, isSynthesis = false) {
    const memberId = member.memberId
    const highlight = !!anchorHighlight && anchorHighlight.runId === run.id &&
      (!anchorHighlight.memberId && !anchorHighlight.remoteRequestId || anchorHighlight.memberId === memberId ||
        (anchorHighlight.remoteRequestId && anchorHighlight.remoteRequestId === member.remoteRequestId))
    const key = run.id + ':' + (isSynthesis ? 'synthesis' : memberId)
    streamKids.push(h(EcErrorBoundary, { key, resetKey: key, renderFallback: runFallback },
      h(GroupMemberRunCard, {
        t, run, member, isSynthesis, highlight, now, codes: groupCodes, claimErrors,
        meta: modelMembers.find(m => m.id === memberId),
        onOpenMemberDm: props.onOpenMemberDm, onReload: props.onRetry,
        onCancel: props.onCancelGroup ? doCancel : null,
        canceling: stoppingRuns.includes('') || stoppingRuns.includes(run.id),
      })))
  }
  const failed = status => ['failed', 'timeout', 'cancelled'].includes(status)
  for (const run of visibleRuns) {
    const active = activeRuns.includes(run)
    const latest = run.id === latestRun?.id
    for (const member of run.members || []) {
      if (!member || (!active && !(latest && failed(member.status)))) continue
      if (groupRunHasMemberMessage(messages, run.id, member)) continue
      addCard(run, member)
    }
    const synth = run.synthesis
    const hasAnswer = groupRunHasSynthesisMessage(messages, run.id)
    if (synth && !hasAnswer && (isIntegrating(run) || (failed(synth.status) && (latest || active)) || (active && synth.status === 'done'))) {
      const provider = synth.executor ? groupSynthesisExecutorOf(synth) : group.synthesisExecutor || 'gemini'
      const displayName = synth.roleName || (synth.executorName ? synth.executorName + '·整合' : groupSynthesisRoleName(provider))
      addCard(run, { ...synth, memberId: provider, displayName }, true)
    } else if ((!synth || synth.status === 'none') && run.status === 'waiting_handoff') {
      streamKids.push(h('div', { key: 'wait-' + run.id, className: 'ec-note', role: 'status' },
        t('groupStatusWaitingHandoff') + ' · ' + t((run.called || run.members || []).length >= 2 ? 'groupHandoffWaitSynthesisMulti' : 'groupHandoffWaitSynthesisSingle')))
    }
    if (latest && !runningHere && props.onIntegrate && ['done', 'partial'].includes(run.status)
        && !hasAnswer && synth?.status !== 'done'
        && (run.members || []).filter(m => m?.status === 'done' && m.text?.trim()).length >= 2) {
      streamKids.push(h(GroupIntegrateBar, { key: 'integrate-' + run.id, t, group, run, onIntegrate: props.onIntegrate, onReload: props.onRetry }))
    }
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
    t: t, group: group, onSend: props.onSendGroup, runningHere, stopping: stoppingRuns.length > 0, onStop: () => doCancel(),
    codegraphAvailable: props.codegraphAvailable, codegraphBusy: props.codegraphBusy, onCodegraphSync: props.onCodegraphSync, commandNotice: props.commandNotice,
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
