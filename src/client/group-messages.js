import React from 'react'
import { Avatar, CollapsibleText, MessageAttachments, Spinner, revealErrorText, revealPath } from './primitives.js'
import { MarkdownContent } from './markdown.js'
import { groupCallModeKey, groupMemberAvatarKind, groupMemberDmEmployee, groupModelMembers, groupNormalizeEffortChoice, groupRouteReasonArray, groupRunHasMemberMessage, groupRunHasSynthesisMessage, groupStatusKey, groupSynthesisExecutorOf, groupSynthesisRoleName, isGroupSynthesisRoleName } from './group-helpers.js'
import { copyText, remoteErrorText } from './api.js'
import { formatRemoteCountdown } from './remote-status.js'
const h = React.createElement
const useState = React.useState
export function GroupRunPill(props) {
  const t = props.t
  const status = typeof props.status === 'string' ? props.status : ''
  const reason = typeof props.reason === 'string' && props.reason.trim() ? props.reason.trim() : ''
  const cls = status === 'running' ? 'running'
    : (status === 'queued' || status === 'pending_approval' || status === 'needs_user' || status === 'partial'
      || status === 'waiting_handoff' || status === 'needs_handoff' || status === 'skipped') ? 'warn'
      : (status === 'failed' || status === 'timeout') ? 'failed'
        : status === 'done' ? 'ok' : 'idle'
  const spin = status === 'running'
  const dotStyle = cls === 'warn' ? { background: 'var(--dsw-alias-state-warn-primary)' }
    : cls === 'failed' ? { background: 'var(--dsw-alias-state-error-primary)' }
      : cls === 'idle' ? { background: 'var(--dsw-alias-state-idle-primary)' } : undefined
  return h('span', {
    className: 'ec-pill ec-pill--' + cls,
    title: reason || undefined, 'data-route-reason': reason || undefined,
  },
    spin ? h(Spinner, { small: true }) : h('span', { className: 'ec-pill-dot', style: dotStyle }),
    h('span', null, t(groupStatusKey(status))),
    reason && props.showReason === true ? h('span', { className: 'ec-group-run-pill-reason' }, reason) : null)
}

export function GROUP_channelLabel(t, channel) {
  if (channel === 'intranet') return t('groupChannelIntranet')
  if (channel === 'agy') return t('groupChannelAgy')
  if (channel === 'codex') return t('groupChannelCodex')
  if (channel === 'gemini-app') return t('groupChannelGeminiAppShort')
  if (channel === 'local') return t('groupChannelLocal')
  return ''
}

export function GroupMemberRunCard(props) {
  const t = props.t
  const member = props.member || {}
  const meta = props.meta || {
    id: member.memberId || '',
    provider: member.memberId === 'gemini' ? 'gemini' : (member.memberId === 'codex' ? 'codex' : 'deepseek'),
    displayName: member.memberId === 'codex' ? 'ChatGPT' : (member.memberId || ''),
    roleName: '',
  }
  const status = member.status || 'queued'
  const memberId = member.memberId || meta.id || ''
  const channel = member.channel || 'local'
  const copyPair = useState('')
  const copyState = copyPair[0]
  const setCopyState = copyPair[1]
  const key = (props.run && props.run.id ? props.run.id : '') + '|' + memberId
  const codeEntry = props.codes && typeof props.codes.get === 'function' ? props.codes.get(key) : null
  const claimError = props.claimErrors && typeof props.claimErrors.get === 'function' ? props.claimErrors.get(key) : ''
  const remaining = codeEntry && codeEntry.expiresAt ? (Date.parse(codeEntry.expiresAt) - props.now) : null
  const expired = remaining !== null && Number.isFinite(remaining) && remaining <= 0
  const copyCode = function () {
    if (!codeEntry || expired) return
    setCopyState('')
    Promise.resolve(copyText('/relay ' + codeEntry.code)).then(function () {
      setCopyState('copied')
      if (typeof props.onReload === 'function') props.onReload()
    }, function () { setCopyState('failed') })
  }
  const channelLabel = GROUP_channelLabel(t, channel)
  const dmEmployee = groupMemberDmEmployee(member, meta)
  const canOpenDm = typeof props.onOpenMemberDm === 'function'
  const openDm = function () {
    if (canOpenDm) props.onOpenMemberDm(dmEmployee)
  }
  const errMentionsDm = typeof member.error === 'string' && member.error.indexOf('私聊') !== -1
  const kids = []
  kids.push(h('div', { key: 'head', className: 'ec-group-member-run-head' },
    h(Avatar, { kind: groupMemberAvatarKind(meta), size: 26, alt: meta.displayName || memberId }),
    h('span', { className: 'ec-group-member-run-name' }, meta.displayName || memberId),
    channelLabel ? h('span', { className: 'ec-group-tag' + (channel === 'intranet' ? ' ec-group-tag--intranet' : '') }, channelLabel) : null,
    h(GroupRunPill, { t: t, status: status })))
  if (status === 'queued') {
    kids.push(h('div', { key: 'queued', className: 'ec-group-note' }, t('groupQueuedText') + (member.waitReason ? ' · ' + String(member.waitReason) : '') + (member.error ? ' · ' + String(member.error) : '')))
  } else if (status === 'running') {
    kids.push(h('div', { key: 'running', className: 'ec-group-note' },
      h(Spinner, { small: true }),
      ' ' + t('groupRunningText') + (member.waitReason ? ' · ' + String(member.waitReason) : ''),
      canOpenDm ? h('button', { type: 'button', className: 'ec-link ec-group-open-dm', onClick: openDm }, t('groupOpenMemberDm')) : null))
  } else if (status === 'pending_approval') {
    kids.push(h('div', { key: 'wait', className: 'ec-note' }, member.waitReason ? String(member.waitReason) : t('groupStatusPendingApproval')))
    if (codeEntry && typeof codeEntry.code === 'string' && codeEntry.code) {
      kids.push(h('div', { key: 'code', className: 'ec-remote-code-card' + (expired ? ' ec-remote-code-card--expired' : '') },
        h('div', { className: 'ec-remote-code-label' }, t('remoteCodeLabel')),
        h('div', { className: 'ec-remote-code' }, codeEntry.code),
        h('div', { className: 'ec-remote-code-row' },
          h('button', { type: 'button', className: 'ec-btn ec-remote-copy-relay', disabled: expired, onClick: copyCode }, copyState === 'copied' ? t('copied') : t('remoteCopyRelay')),
          remaining !== null && Number.isFinite(remaining)
            ? h('span', { className: 'ec-remote-code-countdown' + (expired ? ' ec-remote-code-expired' : '') }, expired ? t('remoteCodeExpired') : t('remoteCodeExpiresIn', { time: formatRemoteCountdown(remaining) }))
            : null),
        copyState === 'failed' ? h('div', { className: 'ec-note', role: 'alert' }, t('remoteCopyFailed')) : null))
    } else if (claimError) {
      kids.push(h('div', { key: 'claimerr', className: 'ec-note ec-group-claim-error', role: 'alert' }, String(claimError)))
    } else {
      kids.push(h('div', { key: 'claiming', className: 'ec-note' }, h(Spinner, { small: true }), ' ' + t('groupClaimingCode')))
    }
  } else if (status === 'needs_user') {
    kids.push(h('div', { key: 'needs', className: 'ec-group-needs' },
      h('div', null, t('groupNeedsUserText') + (member.waitReason ? ' · ' + String(member.waitReason) : '')),
      h('button', {
        type: 'button', className: 'ec-btn ec-group-open-hub ec-group-open-dm', disabled: !canOpenDm,
        onClick: openDm,
      }, canOpenDm ? t('groupOpenInDmApproval') : t('groupOpenInHub'))))
  } else if (status === 'failed' || status === 'timeout') {
    kids.push(h('div', { key: 'failed', className: 'ec-error-item ec-group-member-error', role: 'alert' },
      h('div', { className: 'ec-group-member-error-title' }, t(groupStatusKey(status))),
      h('div', null,
        member.error ? String(member.error) : t(status === 'timeout' ? 'groupMemberTimeoutFallback' : 'groupMemberFailedFallback'),
        canOpenDm && errMentionsDm ? h('button', { type: 'button', className: 'ec-link ec-group-open-dm', onClick: openDm }, t('groupOpenMemberDmView')) : null)))
  } else if (status === 'cancelled') {
    kids.push(h('div', { key: 'cancelled', className: 'ec-group-cancel-note' },
      t('groupStatusCancelled') + (member.error ? ' · ' + String(member.error) : ''),
      canOpenDm && errMentionsDm ? h('button', { type: 'button', className: 'ec-link ec-group-open-dm', onClick: openDm }, t('groupOpenMemberDmView')) : null))
  } else if (status === 'done') {
    if (!props.hasMessage && member.text) kids.push(h(MarkdownContent, { key: 'done-text', collapsible: true, t: t, text: String(member.text), className: 'ec-group-msg-text' }))
    else if (!props.hasMessage) kids.push(h('div', { key: 'done-note', className: 'ec-note' }, t('groupDoneInMessages')))
    else kids.push(h('div', { key: 'done-note', className: 'ec-note' }, t('groupDoneInMessages')))
  } else {
    kids.push(h('div', { key: 'unknown', className: 'ec-note' }, t('groupStatusUnknown') + (member.error ? ' · ' + String(member.error) : '')))
  }
  return h('div', {
    className: 'ec-group-member-run' + (props.highlight === true ? ' ec-group-member-highlight' : ''),
    'data-member-id': memberId,
    'data-remote-request-id': typeof member.remoteRequestId === 'string' && member.remoteRequestId ? member.remoteRequestId : undefined,
  }, kids)
}

export function GroupRunCard(props) {
  const t = props.t
  const group = props.group || {}
  const run = props.run
  if (!run || !run.id) return null
  const messages = Array.isArray(props.messages) ? props.messages : []
  const members = Array.isArray(run.members) ? run.members : []
  const calledCount = Array.isArray(run.called) ? run.called.length : members.length
  const modelList = groupModelMembers(group)
  const allowed = members.filter(function (m) {
    if (!m) return false
    const meta = modelList.find(function (x) { return x && x.id === m.memberId })
    return !!meta || m.memberId === 'deepseek' || m.memberId === 'gemini' || m.memberId === 'codex'
  })
  const reasons = groupRouteReasonArray(run.routeReason)
  const routeText = reasons.length ? reasons.join('；') : ''
  const synth = run.synthesis && run.synthesis.status && run.synthesis.status !== 'none' ? run.synthesis : null
  const configuredSynthMember = !synth && Array.isArray(group.members) ? group.members.find(function (m) { return m && m.id === (group.synthesisExecutor || 'gemini') }) : null
  const configuredSynthProvider = synth ? groupSynthesisExecutorOf(synth) : (configuredSynthMember ? configuredSynthMember.provider : (group.synthesisExecutor === 'deepseek' ? 'deepseek' : 'gemini'))
  const synthLabel = synth && typeof synth.roleName === 'string' && synth.roleName
    ? synth.roleName
    : (configuredSynthMember && configuredSynthMember.displayName ? configuredSynthMember.displayName + '·整合' : groupSynthesisRoleName(configuredSynthProvider))
  const synthAvatarKind = configuredSynthProvider === 'gemini' ? 'gemini' : (configuredSynthProvider === 'codex' ? 'codex' : 'deepseek')
  const hasSynthMessage = groupRunHasSynthesisMessage(messages, run.id)
  const integPair = useState(false)
  const integrating = integPair[0]
  const setIntegrating = integPair[1]
  const integErrPair = useState('')
  const integErr = integErrPair[0]
  const setIntegErr = integErrPair[1]
  const doneMemberCount = allowed.filter(function (m) { return m && m.status === 'done' && typeof m.text === 'string' && m.text.trim() }).length
  const synthFinished = hasSynthMessage || !!(synth && synth.status === 'done')
  const synthRunning = !!(synth && synth.status === 'running')
  const canIntegrate = !synthFinished && !synthRunning && doneMemberCount >= 2 && (run.status === 'done' || run.status === 'partial') && typeof props.onIntegrate === 'function'
  const doIntegrate = function () {
    if (integrating || typeof props.onIntegrate !== 'function') return
    setIntegrating(true)
    setIntegErr('')
    Promise.resolve().then(function () { return props.onIntegrate({ group_id: group.id, run_id: run.id }) }).then(function () {
      setIntegrating(false)
      if (typeof props.onReload === 'function') props.onReload()
    }, function (err) {
      setIntegrating(false)
      setIntegErr(remoteErrorText(t, err, 'groupIntegrateFailed'))
    })
  }
  const tracePair = useState(false)
  const traceOpen = tracePair[0]
  const setTraceOpen = tracePair[1]
  const rawTraces = run.contextTraces && typeof run.contextTraces === 'object' ? run.contextTraces : null
  const traceRows = rawTraces ? allowed.map(function (m) {
    const trace = rawTraces[m.memberId]
    if (!trace || typeof trace !== 'object') return null
    const meta = modelList.find(function (x) { return x && x.id === m.memberId }) || null
    return { memberId: m.memberId, name: (meta && meta.displayName) || (m.displayName || m.memberId), trace: trace }
  }).filter(Boolean) : []
  return h('div', {
    className: 'ec-group-run-card' + (props.terminal ? ' ec-group-run-card--terminal' : '') + (props.highlight === true ? ' ec-group-highlight' : ''),
    'data-run-id': run.id,
  },
    h('div', { className: 'ec-group-run-head' },
      h(GroupRunPill, { t: t, status: run.status || 'queued', reason: routeText || undefined }),
      h('span', { className: 'ec-group-run-title' }, t(props.terminal ? 'groupLastRunTitle' : 'groupCurrentRunTitle')),
      h('span', { className: 'ec-pill ec-pill--idle' }, h('span', null, t(groupCallModeKey(run.callMode)))),
      h('button', { type: 'button', className: 'ec-link ec-group-run-refresh', onClick: function () { if (typeof props.onReload === 'function') props.onReload() } }, t('refresh')),
      !props.terminal && typeof props.onCancel === 'function' ? h('button', {
        type: 'button', className: 'ec-link ec-group-run-cancel', disabled: props.canceling === true,
        onClick: function () { props.onCancel(run.id) },
      }, props.canceling === true ? t('groupCancelling') : t('groupRunCancelBtn')) : null),
    routeText ? h('div', { className: 'ec-group-route-reason' }, t('groupRouteReasonLabel') + '：' + routeText) : null,
    allowed.length ? h('div', { className: 'ec-group-run-members' }, allowed.map(function (m) {
      const meta = modelList.find(function (x) { return x && x.id === m.memberId }) || null
      const key = 'm-' + m.memberId
      const hasMsg = groupRunHasMemberMessage(messages, run.id, m)
      return h(GroupMemberRunCard, { key: key, t: t, groupId: group.id, run: run, member: m, meta: meta, hasMessage: hasMsg, codes: props.codes, claimErrors: props.claimErrors, now: props.now, onOpenHub: props.onOpenHub, onOpenMemberDm: props.onOpenMemberDm, onReload: props.onReload, onCancel: props.onCancel, canceling: props.canceling, highlight: !!(props.highlight === true && ((props.highlightMemberId && props.highlightMemberId === m.memberId) || (props.highlightRemoteRequestId && props.highlightRemoteRequestId === m.remoteRequestId))) })
    })) : null,
    synth ? h('div', { className: 'ec-group-synth' },
      h('div', { className: 'ec-group-synth-head' },
        h(Avatar, { kind: synthAvatarKind, size: 22, alt: synthLabel }),
        h('span', { className: 'ec-group-synth-name' }, synthLabel),
        h(GroupRunPill, { t: t, status: synth.status })),
      synth.status === 'done'
        ? (hasSynthMessage ? h('div', { className: 'ec-note' }, t('groupDoneInMessages')) : (synth.text ? h(MarkdownContent, { t, collapsible: true, text: String(synth.text), className: 'ec-group-msg-text' }) : null))
        : synth.status === 'failed' ? h('div', { className: 'ec-error-item', role: 'alert' }, synth.error ? String(synth.error) : t('groupSynthesisFailedFallback'))
          : synth.status === 'cancelled' ? h('div', { className: 'ec-group-cancel-note' }, synth.error ? String(synth.error) : t('groupSynthesisCancelledFallback'))
            : h('div', { className: 'ec-note' }, synth.status === 'queued' ? t('groupStatusQueued') : t('groupStatusRunning'))) : null,
    // v5: while the handoff is unresolved the synthesis card states that it is
    // waiting — no fake "generating" spinner.
    !synth && run.status === 'waiting_handoff' ? h('div', { className: 'ec-group-synth ec-group-synth--waiting', role: 'status' },
      h('div', { className: 'ec-group-synth-head' },
        h(Avatar, { kind: synthAvatarKind, size: 22, alt: synthLabel }),
        h('span', { className: 'ec-group-synth-name' }, synthLabel),
        h('span', { className: 'ec-group-tag ec-group-tag--waiting' }, t('groupStatusWaitingHandoff'))),
      h('div', { className: 'ec-note' }, t(calledCount >= 2 ? 'groupHandoffWaitSynthesisMulti' : 'groupHandoffWaitSynthesisSingle'))) : null,
    // Slim default: synthesis is OFF; an explicit one-click integration is
    // offered only for finished runs with at least two successful members.
    canIntegrate ? h('div', { className: 'ec-group-integrate-row' },
      h('button', {
        type: 'button', className: 'ec-btn ec-group-integrate-btn', disabled: integrating,
        title: t('groupIntegrateHint'), 'aria-busy': integrating ? 'true' : undefined, onClick: doIntegrate,
      }, integrating ? t('groupIntegrateRunning') : t('groupIntegrateBtn')),
      integErr ? h('span', { className: 'ec-group-integrate-error', role: 'alert' }, integErr) : null) : null,
    traceRows.length ? h('div', { className: 'ec-group-context-trace' },
      h('button', {
        type: 'button', className: 'ec-link ec-group-context-btn', 'aria-expanded': traceOpen ? 'true' : 'false',
        onClick: function () { setTraceOpen(!traceOpen) },
      }, t('groupContextTraceBtn') + (traceOpen ? ' ▾' : ' ▸')),
      traceOpen ? h('div', { className: 'ec-group-context-list' },
        traceRows.map(function (row) {
          const tr = row.trace
          const recent = tr.recent && typeof tr.recent === 'object' ? tr.recent : {}
          const hot = recent.hot && typeof recent.hot === 'object' ? recent.hot : {}
          const cards = recent.cards && typeof recent.cards === 'object' ? recent.cards : {}
          const expanded = Array.isArray(recent.expanded) ? recent.expanded : []
          const omitted = (Number(hot.omittedCount) || 0) + (Number(cards.omittedCount) || 0)
          return h('div', { key: 'trace-' + row.memberId, className: 'ec-group-context-member', 'data-member-id': row.memberId },
            h('div', { className: 'ec-group-context-head' },
              h('strong', null, row.name),
              h('span', { className: 'ec-note' }, t('groupContextTraceSummary', { cards: (Array.isArray(cards.turnIds) ? cards.turnIds.length : 0), expand: expanded.length }))),
            h('div', { className: 'ec-note' }, t('groupContextTraceHot', { hot: (Array.isArray(hot.messageIds) ? hot.messageIds.length : 0), trunc: (Array.isArray(hot.truncatedMessageIds) ? hot.truncatedMessageIds.length : 0) }) + (omitted ? ' · ' + t('groupContextTraceOmitted', { n: omitted }) : '')))
        })) : null) : null)
}

// v17 Phase A: local turn cards (zero model calls). Cards are derived from
// completed runs and hold only short extracts + message-id references;
// "展开原文" reads the full original from the already loaded messages and
export function GroupTurnCards(props) {
  const t = props.t
  const turns = Array.isArray(props.turns) ? props.turns : []
  const messages = Array.isArray(props.messages) ? props.messages : []
  const pair = useState(false)
  const open = pair[0]
  const setOpen = pair[1]
  const expandedPair = useState('')
  const expandedId = expandedPair[0]
  const setExpandedId = expandedPair[1]
  if (!turns.length) return null
  const msgById = new Map()
  messages.forEach(function (m) { if (m && m.id) msgById.set(m.id, m) })
  const shown = turns.slice(-8).reverse()
  const tap = function (id) { setExpandedId(expandedId === id ? '' : id) }
  return h('div', { className: 'ec-group-turn-cards' },
    h('button', {
      type: 'button', className: 'ec-link ec-group-turn-cards-toggle', 'aria-expanded': open ? 'true' : 'false',
      onClick: function () { setOpen(!open) },
    }, (open ? t('groupTurnCardsHide') : t('groupTurnCardsToggle', { n: turns.length })) + (open ? ' ▾' : ' ▸')),
    open ? h('div', { className: 'ec-group-turn-cards-list' }, shown.map(function (card) {
      if (!card || !card.turnId) return null
      const rows = []
      const addRow = function (key, label, status, summary, messageId) {
        const rowKey = card.turnId + ':' + key
        const entry = messageId ? msgById.get(messageId) : null
        const full = entry && typeof entry.text === 'string' ? entry.text : ''
        const isOpen = expandedId === rowKey
        rows.push(h('div', { key: rowKey, className: 'ec-group-turn-row', 'data-member-id': key },
          h('div', { className: 'ec-group-turn-row-head' },
            h('span', { className: 'ec-group-turn-row-name' }, label + '（' + (status || '') + '）'),
            h('span', { className: 'ec-group-turn-row-summary' }, summary || t('groupTurnNoText')),
            messageId ? h('button', { type: 'button', className: 'ec-link ec-group-turn-expand', 'aria-expanded': isOpen ? 'true' : 'false', onClick: function () { tap(rowKey) } }, isOpen ? t('groupTurnCollapse') : t('groupTurnExpand')) : null,
          ),
          isOpen ? h('div', { className: 'ec-group-turn-original' }, full || t('groupTurnOriginalMissing')) : null)
        )
      }
      ;(Array.isArray(card.members) ? card.members : []).forEach(function (m) {
        if (!m) return
        addRow(m.memberId || 'member', m.displayName || m.memberId || '成员', m.status, m.localSummary, m.messageId)
      })
      if (card.synthesisRef && (card.synthesisRef.localSummary || card.synthesisRef.messageId)) {
        const s = card.synthesisRef
        addRow('synthesis', s.roleName || s.displayName || '整合', s.status || 'done', s.localSummary, s.messageId)
      }
      return h('div', { key: 'turn-' + card.turnId, className: 'ec-group-turn-card', 'data-turn-id': card.turnId },
        h('div', { className: 'ec-group-turn-head' },
          h('span', { className: 'ec-group-turn-id' }, t('groupTurnCardTitle', { id: card.turnId })),
          h('span', { className: 'ec-pill ec-pill--idle' }, card.status || '')),
        h('div', { className: 'ec-group-turn-user' }, h('span', { className: 'ec-note' }, t('groupTurnUserLabel')), card.userModelTextExcerpt || t('groupTurnNoText')),
        rows)
    })) : null)
}

export function GroupMessageActions(props) {
  const t = props.t
  const pair = useState('')
  const copyState = pair[0]
  const setCopyState = pair[1]
  const doCopy = function () {
    Promise.resolve(copyText(String(props.text || ''))).then(function () {
      setCopyState('copied')
      if (typeof props.onReload === 'function') props.onReload()
    }, function () { setCopyState('failed') })
  }
  return h('div', { className: 'ec-group-msg-actions' },
    h('button', { type: 'button', className: 'ec-link ec-group-msg-action', onClick: doCopy }, copyState === 'copied' ? t('copied') : t('copy')),
    copyState === 'failed' ? h('span', { className: 'ec-note', role: 'alert' }, t('groupCopyFailed')) : null,
  )
}

export function groupHandoffTarget(group, handoff) {
  if (!handoff || typeof handoff !== 'object' || Array.isArray(handoff)) return null
  const to = typeof handoff.to === 'string' ? handoff.to.trim() : ''
  const task = typeof handoff.task === 'string' ? handoff.task.trim() : ''
  if (!to || !task || task.length > 300) return null
  const report = typeof handoff.report === 'string' && handoff.report.trim() ? handoff.report.trim() : ''
  if (report.length > 260) return null
  const members = group && Array.isArray(group.members) ? group.members : []
  const target = members.find(function (m) { return m && m.id === to && m.enabled !== false }) || null
  if (!target) return null
  const effort = groupNormalizeEffortChoice(handoff.effort)
  return { target: target, to: to, task: task, report: report, effort: effort }
}

export function groupHandoffInstruction(handoff) {
  const task = String(handoff && handoff.task ? handoff.task : '').trim()
  const report = String(handoff && handoff.report ? handoff.report : '').trim()
  return '请接手：' + task + (report ? '（参考报告：' + report + '）' : '')
}

export function GroupHandoffCard(props) {
  const t = props.t
  const info = props.info
  const busyPair = useState(false)
  const busy = busyPair[0]
  const setBusy = busyPair[1]
  const errPair = useState('')
  const error = errPair[0]
  const setError = errPair[1]
  if (!info) return null
  const name = info.target.displayName || info.to
  const card = props.card || {}
  const countdown = card.state === 'countdown'
  const checking = card.state === 'checking_quota'
  const dispatched = card.state === 'dispatched'
  const locked = ['queued', 'running', 'done', 'completed', 'triggered', 'limit'].includes(card.state) || card.reason === 'limit'
  const canCancel = countdown || checking || props.queued
  const running = props.running === true && !canCancel && !dispatched
  const remaining = Math.max(0, Math.ceil((card.dueAt - (props.now || Date.now())) / 1000))
  const status = countdown && remaining ? t('groupRelayCountdown', Object.assign({}, card, { n: remaining }))
    : checking || countdown ? t('groupRelayChecking')
    : props.queued ? t('groupRelayQueue')
    : dispatched ? t(card.auto ? 'groupRelaySent' : 'groupRelayManual')
    : card.state === 'cancelled' ? t('groupRelayCancelled')
    : card.reason ? t({
      disabled: 'groupRelayDisabled', single: 'groupRelaySingle', obsolete: 'groupRelayObsolete', limit: 'groupRelayLimit', visited: 'groupRelayVisited',
      intranet: 'groupRelayIntranet', restart: 'groupRelayRestart', unknown: 'groupRelayUnknown', exhausted: 'groupRelayExhausted',
      resting: 'groupRelayResting', target: 'groupRelayTarget',
    }[card.reason] || 'groupRelayFailed', card) : ''
  const doSend = function () {
    if (busy || running || locked || checking || dispatched) return
    setBusy(true); setError('')
    Promise.resolve().then(function () { return props.onHandoffSend(props.sourceMessageId, countdown) }).then(function () {
      setBusy(false)
    }, function () {
      setBusy(false); setError(t('groupHandoffFailed'))
    })
  }
  return h('div', { className: 'ec-group-handoff-card', 'data-handoff-to': info.to },
    h('div', { className: 'ec-group-handoff-head' },
      h('span', { className: 'ec-group-handoff-badge' }, t('groupHandoffBadge')),
      info.effort ? h('span', { className: 'ec-group-handoff-effort' }, t(info.effort === 'high' ? 'groupHandoffEffortHigh' : 'groupHandoffEffortNormal')) : null,
      h('span', { className: 'ec-group-handoff-task' }, t('groupHandoffSuggestion', { name: name, task: info.task }))),
    info.report ? h('div', { className: 'ec-group-handoff-report' }, t('groupHandoffReport', { path: info.report })) : null,
    status ? h('div', { className: 'ec-group-handoff-hint', role: 'status' }, status) : null,
    h('div', { className: 'ec-group-handoff-actions' },
      canCancel ? h('button', { type: 'button', className: 'ec-btn', onClick: function () {
        Promise.resolve().then(function () { return props.onHandoffCancel(props.sourceMessageId) })
          .catch(function () { setError(t('groupHandoffFailed')) })
      } }, t('cancel')) : null,
      checking || dispatched ? null : h('button', {
        type: 'button', className: 'ec-btn ec-btn--primary ec-group-handoff-go',
        disabled: busy || running || locked, title: running ? t('groupHandoffRunningHint') : undefined,
        onClick: doSend,
      }, busy ? t('groupHandoffSending') : countdown ? t('groupRelayNow') : t('groupHandoffGo', { name: name })),
      canCancel || dispatched ? null : h('button', {
        type: 'button', className: 'ec-btn ec-group-handoff-fill',
        disabled: busy, onClick: function () { if (typeof props.onHandoffFill === 'function') props.onHandoffFill(info, name) },
      }, t('groupHandoffFill'))),
    running ? h('div', { className: 'ec-group-handoff-hint' }, t('groupHandoffRunningHint')) : null,
    error && !dispatched && card.state !== 'cancelled' ? h('div', { className: 'ec-group-handoff-error', role: 'alert' }, error) : null)
}

export function GroupMessageItem(props) {
  const t = props.t
  const msg = props.msg || {}
  const role = msg.role === 'user' ? 'user' : msg.role === 'system' ? 'system' : 'member'
  const text = typeof msg.text === 'string' ? msg.text : ''
  const cleanupPair = useState(false)
  const cleanupOpen = cleanupPair[0]
  const setCleanupOpen = cleanupPair[1]
  const revealErrPair = useState('')
  const revealError = revealErrPair[0]
  const setRevealError = revealErrPair[1]
  const revealContext = { groupId: (props.group && props.group.id) || '', anchorId: props.anchorId || '' }
  if (msg.meta?.kind === 'quota_notice') return h('div', { className:'ec-assistant' },
    h(Avatar, { kind:groupMemberAvatarKind({id:msg.memberId}), size:28 }),
    h('div', { className:'ec-group-msg-card' }, h('strong', null, msg.displayName || msg.memberId),
      h('small', { className:'ec-group-tag' }, '休假通知'), h('div', null, text)))
  if (role === 'system') {
    const report = msg.meta?.externalReport
    if (report) return h('div', { className: 'ec-web-box' },
      h('small', null, t('webReport')), h('strong', null, report.title),
      h('span', null, text.split('\n').slice(1, -1).join('\n')),
      h('button', { type: 'button', className: 'ec-link ec-file-link', title: t('groupRevealTitle', { path: report.relPath }), onClick: function () {
        revealPath(report.relPath, revealContext).then(function () {}, function (err) { setRevealError(revealErrorText(t, err)) })
      } }, report.relPath),
      h('button', { type: 'button', className: 'ec-link', onClick: () => copyText(report.relPath).catch(() => {}) }, t('copy')),
      revealError ? h('div', { className: 'ec-note ec-group-reveal-error', role: 'alert' }, revealError) : null)
    const rec = msg.handoffRecord
    return h('div', { className: 'ec-group-sys' }, h('span', null, rec ? t(rec.auto ? 'groupRelayRecord' : 'groupRelayConfirm', rec) : text))
  }
  if (role === 'user') {
    const cleanup = msg.cleanup && msg.cleanup.changed === true && typeof msg.modelText === 'string' && msg.modelText !== text ? msg.cleanup : null
    return h('div', { className: 'ec-user-row ec-group-user-row' },
      h('div', { className: 'ec-group-user-col' },
        h('div', { className: 'ec-user-bubble ec-group-user-bubble' }, h(MessageAttachments, { attachments: msg.attachments }), h(CollapsibleText, { t: t, text: text, className: 'ec-group-msg-text', mentionMembers: (props.group && Array.isArray(props.group.members)) ? props.group.members : [], revealContext: revealContext })),
        cleanup ? h('div', { className: 'ec-group-cleanup' },
          h('button', {
            type: 'button', className: 'ec-link ec-group-cleanup-badge', 'aria-expanded': cleanupOpen ? 'true' : 'false',
            onClick: function () { setCleanupOpen(!cleanupOpen) },
          }, cleanupOpen ? t('groupVoiceCleanupHide') : t('groupVoiceCleanupBadge', { n: Number(cleanup.removedChars) || 0 })),
          cleanupOpen ? h('div', { className: 'ec-group-cleanup-diff' },
            h('div', { className: 'ec-note' }, t('groupVoiceCleanupSent')),
            h('div', { className: 'ec-group-cleanup-sent' }, msg.modelText)) : null) : null,
        h(GroupMessageActions, {
          t: t, text: text, onReload: props.onReload,
        })))
  }
  const memberMeta = (props.group && Array.isArray(props.group.members) ? props.group.members : []).find(function (m) { return m && m.id === msg.memberId })
  const displayName = msg.displayName || (memberMeta && memberMeta.displayName) || (msg.memberId === 'gemini' ? 'Gemini' : 'DeepSeek')
  const roleName = msg.roleName || (memberMeta && memberMeta.roleName) || ''
  const isSynth = isGroupSynthesisRoleName(msg.roleName)
  const isGeminiApp = msg.channel === 'gemini-app'
  const kind = memberMeta ? groupMemberAvatarKind(memberMeta) : (msg.memberId === 'gemini' ? 'gemini' : 'deepseek')
  return h('div', { className: 'ec-assistant ec-group-assistant', 'data-channel': typeof msg.channel === 'string' ? msg.channel : undefined },
    h('span', { className: 'ec-assistant-av' }, h(Avatar, { kind: kind, size: 28, alt: displayName })),
    h('div', { className: 'ec-assistant-body ec-group-msg-col' },
      h('div', { className: 'ec-group-msg-head' },
        // v5 manual import: the source badge IS the name ("Gemini · 经 Gemini App（手动）"),
        // so the header never reads as an ordinary Antigravity reply.
        h('span', { className: 'ec-group-msg-name' + (isGeminiApp ? ' ec-group-msg-name--gemini-app' : '') }, isGeminiApp ? t('groupChannelGeminiApp') : displayName),
        isSynth ? h('span', { className: 'ec-group-tag ec-group-tag--integration' }, roleName || t('groupIntegrationTag')) : null,
        msg.channel === 'intranet' ? h('span', { className: 'ec-group-tag ec-group-tag--intranet' }, t('groupChannelIntranet')) : null,
      ),
      h('div', { className: 'ec-group-msg-card' }, h(MarkdownContent, { t, text, collapsible: true, className: 'ec-group-msg-text', mentionMembers: (props.group && Array.isArray(props.group.members)) ? props.group.members : [], revealContext: revealContext })),
        h(GroupMessageActions, {
          t: t, text: text, onReload: props.onReload,
        }),
        (function () {
          const hInfo = groupHandoffTarget(props.group, msg.handoff)
          const hRunning = props.busyMemberIds && typeof props.busyMemberIds.has === 'function'
            ? (!!hInfo && props.busyMemberIds.has(hInfo.to))
            : (props.groupRunning === true)
          return h(GroupHandoffCard, {
            t: t,
            info: hInfo,
            sourceMessageId: msg.id, card: msg.autoHandoff, now: props.now,
            queued: !!(msg.autoHandoff && msg.autoHandoff.auto && (props.group.runs || []).some(function (r) {
              return r.id === msg.autoHandoff.childRunId && r.status === 'queued'
            })),
            onHandoffCancel: props.onHandoffCancel,
            running: hRunning,
            onHandoffSend: props.onHandoffSend,
            onHandoffFill: props.onHandoffFill,
          })
        })()))
}
