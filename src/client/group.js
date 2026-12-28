import { GroupMemberPanel } from './member-panel.js'
import React from 'react'
const h = React.createElement
const useState = React.useState
const useEffect = React.useEffect
const useRef = React.useRef
import { GROUP_CITED_MAX, GROUP_MAX_TEXT_CHARS } from './i18n.js'
import { copyText, formatRemoteCountdown, groupActiveBusyMembers, groupActiveRunsOf, groupCallModeKey, groupDrafts, groupMakeRequestId, groupMemberAvatarKind, groupMemberDmEmployee, groupMemberMentionAliases, groupModelMembers, groupNormalizeEffortChoice, groupPreviewRoute, groupRouteErrorKey, groupRouteReasonArray, groupRunHasMemberMessage, groupRunHasSynthesisMessage, groupStatusKey, groupSynthesisExecutorOf, groupSynthesisRoleName, groupUpdateCitations, isGroupSynthesisRoleName, remoteErrorText, useNow } from './api.js'
import { Avatar, MessageAttachments, CollapsibleText, EC_SEND_SVG, EC_STOP_SVG, EcErrorBoundary, Spinner, resizeNativeTextarea, revealErrorText, revealPath } from './primitives.js'
import { GroupGlyph, WorkspaceShell } from './navigation.js'
import { EcVoiceButton } from './voice.js'
import { SharedComposerShell, useAttachmentDraft } from './composer-shell.js'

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
    if (!props.hasMessage && member.text) kids.push(h(CollapsibleText, { key: 'done-text', t: t, text: String(member.text), className: 'ec-group-msg-text' }))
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
        ? (hasSynthMessage ? h('div', { className: 'ec-note' }, t('groupDoneInMessages')) : (synth.text ? h(CollapsibleText, { t: t, text: String(synth.text), className: 'ec-group-msg-text' }) : null))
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
// "带入原文" adds that message to the next message's explicit citations.
export function GroupTurnCards(props) {
  const t = props.t
  const turns = Array.isArray(props.turns) ? props.turns : []
  const messages = Array.isArray(props.messages) ? props.messages : []
  const citedIds = Array.isArray(props.citedIds) ? props.citedIds : []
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
        const cited = !!messageId && citedIds.indexOf(messageId) !== -1
        rows.push(h('div', { key: rowKey, className: 'ec-group-turn-row', 'data-member-id': key },
          h('div', { className: 'ec-group-turn-row-head' },
            h('span', { className: 'ec-group-turn-row-name' }, label + '（' + (status || '') + '）'),
            h('span', { className: 'ec-group-turn-row-summary' }, summary || t('groupTurnNoText')),
            messageId ? h('button', { type: 'button', className: 'ec-link ec-group-turn-expand', 'aria-expanded': isOpen ? 'true' : 'false', onClick: function () { tap(rowKey) } }, isOpen ? t('groupTurnCollapse') : t('groupTurnExpand')) : null,
            messageId && typeof props.onCite === 'function' ? h('button', {
              type: 'button', className: 'ec-link ec-group-turn-cite' + (cited ? ' ec-group-turn-cite--active' : ''), 'aria-pressed': cited ? 'true' : 'false',
              onClick: function () { props.onCite({ id: messageId, displayName: label, excerpt: summary || '' }) },
            }, cited ? t('groupCitedAction') : t('groupCiteAction')) : null),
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
    typeof props.onCite === 'function' ? h('button', {
      type: 'button', className: 'ec-link ec-group-msg-action ec-group-cite-action' + (props.cited ? ' ec-group-cite-action--active' : ''),
      'aria-pressed': props.cited ? 'true' : 'false', onClick: function () { props.onCite() },
    }, props.cited ? t('groupCitedAction') : t('groupCiteAction')) : null)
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
    if (busy || running) return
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
        disabled: busy || running, title: running ? t('groupHandoffRunningHint') : undefined,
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
          cited: props.cited === true,
          onCite: typeof props.onCite === 'function' ? function () { props.onCite(msg) } : undefined,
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
      h('div', { className: 'ec-group-msg-card' }, h(CollapsibleText, { t: t, text: text, className: 'ec-group-msg-text', mentionMembers: (props.group && Array.isArray(props.group.members)) ? props.group.members : [], revealContext: revealContext })),
        h(GroupMessageActions, {
          t: t, text: text, onReload: props.onReload,
          cited: props.cited === true,
          onCite: typeof props.onCite === 'function' ? function () { props.onCite(msg) } : undefined,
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

// ---- @ mention autocomplete helpers (GroupComposer) ----
// Returns { start, end, query } for an "@query" fragment ending at the caret,
// or null when the caret is not in a mention fragment. Only line start or a
// separator before "@" counts, so e-mail addresses never trigger.
export function groupMentionAt(text, caret) {
  const s = typeof text === 'string' ? text : ''
  const raw = Number.isFinite(caret) ? caret : s.length
  const pos = Math.max(0, Math.min(raw, s.length))
  const before = s.slice(0, pos)
  const m = /(^|[\s,，。；;、])@([^\s@]{0,20})$/.exec(before)
  if (!m) return null
  const query = m[2]
  return { start: pos - query.length - 1, end: pos, query: query }
}

// Candidates for the current mention query: enabled model members first,
// then everyone, then the DeepSeek intranet channel shortcut.
export function groupMentionCandidates(enabledMembers, query, t) {
  const list = []
  const members = Array.isArray(enabledMembers) ? enabledMembers : []
  let hasDeepSeek = false
  for (let i = 0; i < members.length; i++) {
    const m = members[i]
    if (!m || m.enabled === false) continue
    if (m.provider === 'deepseek') hasDeepSeek = true
    const insert = String(m.displayName || m.id || '')
    if (!insert) continue
    list.push({
      member: m,
      key: 'member-' + String(m.id || insert),
      insert: insert,
      label: insert,
      hint: '',
      // v22: `@gpt` / `@codex` / `@ChatGPT` all match the codex member
      // (mirrors group-store.js memberMentionAliases).
      search: (insert + ' ' + groupMemberMentionAliases(m).join(' ')).toLowerCase(),
    })
  }
  list.push({
    key: 'all',
    insert: 'all',
    label: t ? t('groupMentionAll') : '全员',
    hint: t ? t('groupMentionAllHint') : 'all',
    search: 'all 全员 everyone @all',
  })
  if (hasDeepSeek) {
    list.push({
      key: 'intranet',
      insert: '出差DS',
      label: t ? t('groupMentionIntranet') : '出差 DS（内网）',
      hint: t ? t('groupMentionIntranetHint') : '',
      search: '出差ds 出差 ds 内网ds 内网 ds intranet 出差ds',
    })
  }
  const q = String(query || '').trim().toLowerCase()
  if (!q) return list
  return list.filter(function (item) { return item.search.indexOf(q) !== -1 })
}

export function GroupComposer(props) {
  const t = props.t
  const group = props.group || null
  const groupId = group && typeof group.id === 'string' ? group.id : ''
  const draftPair = useState('')
  const draft = draftPair[0]
  const setDraftState = value => { groupDrafts.set(groupId, value); draftPair[1](value) }
  const draftRef = useRef('')
  draftRef.current = draft
  const groupRef = useRef(groupId)
  groupRef.current = groupId
  const confirmPair = useState(null)
  const pendingConfirm = confirmPair[0]
  const setPendingConfirm = confirmPair[1]
  const sendPair = useState(false)
  const sending = sendPair[0]
  const setSending = sendPair[1]
  const errPair = useState('')
  const error = errPair[0]
  const setError = errPair[1]
  // sendingRef guards the single /send request; opLockRef covers the submit flow.

  const voiceActivePair = useState(false)
  const voiceActive = voiceActivePair[0]
  const setVoiceActive = voiceActivePair[1]
  const rawTextPair = useState(false)
  const useRawText = rawTextPair[0]
  const setUseRawText = rawTextPair[1]
  const taRef = useRef(null)
  const composingRef = useRef(false)
  const sendingRef = useRef(false)
  const opLockRef = useRef(false)
  const seqRef = useRef(0)
  const mentionPair = useState(null)
  const mention = mentionPair[0]
  const setMention = mentionPair[1]
  const updateMentionFrom = function (text, caret) {
    const seg = groupMentionAt(text, caret)
    if (!seg) { setMention(null); return }
    setMention({ start: seg.start, end: seg.end, query: seg.query, index: 0 })
  }
  useEffect(function () {
    seqRef.current += 1
    opLockRef.current = false
    sendingRef.current = false
    draftRef.current = groupDrafts.get(groupId)
    draftPair[1](draftRef.current)
    setMention(null)
    setPendingConfirm(null)
    setSending(false)
    setError('')
    setUseRawText(false)
  }, [groupId])
  useEffect(function () {
    return function () {
      seqRef.current += 1
      opLockRef.current = false
      sendingRef.current = false
    }
  }, [])
  useEffect(function () {
    resizeNativeTextarea(taRef.current, draft)
  }, [draft])
  const fillSeqRef = useRef(0)
  useEffect(function () {
    const fill = props.fillDraft
    if (!fill || typeof fill !== 'object') return
    const seq = typeof fill.seq === 'number' ? fill.seq : 0
    if (!seq || seq === fillSeqRef.current) return
    fillSeqRef.current = seq
    const prev = fill.mode === 'append' ? draftRef.current : ''
    const text = prev + (prev && !/\s$/.test(prev) ? ' ' : '') + (typeof fill.text === 'string' ? fill.text : '')
    draftRef.current = text
    setDraftState(text)
    setMention(null)
    setPendingConfirm(null)
    setError('')
    try {
      taRef.current?.focus()
      requestAnimationFrame(() => taRef.current?.setSelectionRange?.(text.length, text.length))
    } catch (e) { /* ignore */ }
  }, [props.fillDraft && props.fillDraft.seq])

  const allModelMembers = groupModelMembers(group)
  const enabledMembers = allModelMembers.filter(function (m) { return m && m.enabled !== false })
  const media = useAttachmentDraft(groupId)
  const autoRoute = groupPreviewRoute(group, draft)
  const calledIds = autoRoute.called || []
  const overLimit = draft.length > GROUP_MAX_TEXT_CHARS
  let routeErrorText = ''
  if (autoRoute.error) routeErrorText = t(groupRouteErrorKey(autoRoute.error))
  const runningHere = props.runningHere === true
  const canSend = !!groupId && !runningHere && !props.stopping && !sending && !overLimit && !media.pending
    && (draft.trim().length > 0 || media.list.length > 0) && !routeErrorText && calledIds.length > 0
  useEffect(() => { if (runningHere) setPendingConfirm(null) }, [runningHere])
  const mentionItems = mention ? groupMentionCandidates(enabledMembers, mention.query, t) : []
  const mentionActive = mention && mentionItems.length ? Math.min(Math.max(0, mention.index | 0), mentionItems.length - 1) : -1
  const groupVoiceDisabled = !groupId || sending
  const insertGroupVoiceText = function (text) {
    if (typeof text !== 'string' || !text) return
    const base = draftRef.current || ''
    const el = taRef.current
    let start = base.length
    let end = base.length
    try { if (el && Number.isFinite(el.selectionStart) && Number.isFinite(el.selectionEnd)) { start = el.selectionStart; end = el.selectionEnd } } catch (e) { /* use end */ }
    if (start < 0 || start > base.length) start = base.length
    if (end < start || end > base.length) end = start
    const next = base.slice(0, start) + text + base.slice(end)
    draftRef.current = next
    setDraftState(next)
    if (pendingConfirm) setPendingConfirm(null)
    if (error) setError('')
    try { if (el) { el.focus(); const pos = start + text.length; setTimeout(function () { try { if (el && el.isConnected) el.setSelectionRange(pos, pos) } catch (e) { /* ignore */ } }, 0) } } catch (e) { /* ignore */ }
  }
  const buildSendPayload = function (text, gid) {
    const payload = { group_id: gid, text: text, request_id: groupMakeRequestId() }
    if (media.list.length) payload.attachments = media.list
    if (useRawText) payload.useRawText = true
    const cited = Array.isArray(props.citedMessages) ? props.citedMessages.filter(function (x) { return x && typeof x.id === 'string' && x.id }) : []
    if (cited.length) payload.quotedMessageIds = cited.map(function (x) { return x.id })
    return payload
  }
  const doSend = function (payload, text, gid, seq) {
    if (sendingRef.current) return
    sendingRef.current = true
    setSending(true)
    setError('')
    Promise.resolve().then(function () { return props.onSend(payload) }).then(function () {
      media.clear()
      if (groupDrafts.get(gid) === text) groupDrafts.delete(gid)
      if (seqRef.current !== seq || groupRef.current !== gid) return
      sendingRef.current = false
      setSending(false)
      opLockRef.current = false
      if (typeof props.onClearCitations === 'function') props.onClearCitations()
      if (groupRef.current === gid && draftRef.current === text) { draftRef.current = ''; setDraftState('') }
    }, function (err) {
      if (seqRef.current !== seq || groupRef.current !== gid) return
      sendingRef.current = false
      setSending(false)
      opLockRef.current = false
      setError(remoteErrorText(t, err, 'groupSendFailed'))
    })
  }
  const calledNames = calledIds.map(function (id) {
    const m = enabledMembers.find(function (x) { return x && x.id === id })
    return (m && (m.displayName || m.id)) || id
  })
  const doSubmit = function () {
    const text = draft
    const gid = groupId
    const seq = seqRef.current
    opLockRef.current = true
    setError('')
    doSend(buildSendPayload(text, gid), text, gid, seq)
  }
  const submit = function () {
    if (!canSend) return
    if (opLockRef.current || sendingRef.current) return
    // Unmentioned messages call every enabled local member: confirm before sending.
    if (autoRoute.callMode === 'all_unmentioned') {
      setPendingConfirm({ text: draft, calledIds: calledIds.slice(), calledNames: calledNames })
      return
    }
    doSubmit()
  }
  const confirmAllSend = function () {
    if (!canSend) return
    if (!pendingConfirm || opLockRef.current || sendingRef.current) return
    setPendingConfirm(null)
    doSubmit()
  }
  const cancelConfirmAll = function () {
    setPendingConfirm(null)
    try { if (taRef.current) taRef.current.focus() } catch (e) { /* ignore */ }
  }
  const selectMention = function (item) {
    if (!item || !mention) return
    const base = draftRef.current || ''
    const start = Math.max(0, Math.min(mention.start, base.length))
    const end = Math.max(start, Math.min(mention.end, base.length))
    const inserted = '@' + item.insert + ' '
    const next = base.slice(0, start) + inserted + base.slice(end)
    draftRef.current = next
    setDraftState(next)
    setMention(null)
    if (pendingConfirm) setPendingConfirm(null)
    if (error) setError('')
    const el = taRef.current
    try {
      if (el) {
        el.focus()
        const pos = start + inserted.length
        setTimeout(function () { try { if (el && el.isConnected) el.setSelectionRange(pos, pos) } catch (e) { /* ignore */ } }, 0)
      }
    } catch (e) { /* ignore */ }
  }
  const onKeyDown = function (e) {
    if (!e) return
    const native = e.nativeEvent || {}
    const composing = native.isComposing || e.keyCode === 229 || composingRef.current
    if (runningHere && e.key === 'Enter' && !e.shiftKey && !composing) {
      e.preventDefault?.()
      return
    }
    if (e.key === 'Escape' && pendingConfirm) {
      if (typeof e.preventDefault === 'function') e.preventDefault()
      cancelConfirmAll()
      return
    }
    if (!composing && !e.shiftKey && mention && mentionItems.length) {
      if (e.key === 'ArrowDown') {
        if (typeof e.preventDefault === 'function') e.preventDefault()
        setMention(Object.assign({}, mention, { index: (mentionActive + 1) % mentionItems.length }))
        return
      }
      if (e.key === 'ArrowUp') {
        if (typeof e.preventDefault === 'function') e.preventDefault()
        setMention(Object.assign({}, mention, { index: (mentionActive - 1 + mentionItems.length) % mentionItems.length }))
        return
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        if (typeof e.preventDefault === 'function') e.preventDefault()
        selectMention(mentionItems[mentionActive])
        return
      }
      if (e.key === 'Escape') {
        if (typeof e.preventDefault === 'function') e.preventDefault()
        setMention(null)
        return
      }
    }
    if (e.key !== 'Enter') return
    if (e.shiftKey) return
    if (composing) return
    if (typeof e.preventDefault === 'function') e.preventDefault()
    submit()
  }
  let hint
  if (overLimit) hint = h('span', { className: 'ec-over-limit', role: 'alert' }, t('groupTextTooLong', { max: GROUP_MAX_TEXT_CHARS }))
  else if (draft.length > 17000) hint = h('span', null, t('charCount', { n: draft.length }))
  else hint = null
  const sendTitle = sending ? t('sending') : t('send')
  const citedMessages = Array.isArray(props.citedMessages) ? props.citedMessages.filter(function (x) { return x && typeof x.id === 'string' && x.id }) : []
  return SharedComposerShell({
    t: t,
    wrapClassName: 'ec-composer-wrap ec-native-composer ec-group-composer',
    dataNative: 'group', media, insertText: insertGroupVoiceText,
    // Sending without an explicit @member calls everyone enabled: confirm first.
    top: [
      pendingConfirm ? h('div', { className: 'ec-group-confirm-all', role: 'alertdialog', 'aria-label': t('groupConfirmAllLabel') },
        h('span', { className: 'ec-group-confirm-all-text' }, t('groupConfirmAllText', { names: pendingConfirm.calledNames.join('、') })),
        h('button', { type: 'button', className: 'ec-btn ec-btn--primary ec-group-confirm-all-send', disabled: !canSend, onClick: confirmAllSend }, t('groupConfirmAllSend')),
        h('button', { type: 'button', className: 'ec-btn ec-group-confirm-all-cancel', disabled: sending, onClick: cancelConfirmAll }, t('groupConfirmAllCancel'))) : null,
      citedMessages.length ? h('div', { className: 'ec-group-citations' },
        h('span', { className: 'ec-note ec-group-citations-label' }, t('groupCitationHint')),
        citedMessages.map(function (cm) {
          return h('span', { key: 'cite-' + cm.id, className: 'ec-group-citation-chip' },
            h('span', { className: 'ec-group-citation-chip-text' }, (cm.displayName ? cm.displayName + '：' : '') + String(cm.excerpt || '').slice(0, 40)),
            h('button', {
              type: 'button', className: 'ec-group-chip-x', title: t('groupCitationRemove'), 'aria-label': t('groupCitationRemove'),
              onClick: function () { if (typeof props.onRemoveCitation === 'function') props.onRemoveCitation(cm.id) },
            }, '✕'))
        }),
        h('button', { type: 'button', className: 'ec-link ec-group-citations-clear', onClick: function () { if (typeof props.onClearCitations === 'function') props.onClearCitations() } }, t('groupCitationClear'))) : null,
      routeErrorText ? h('div', { className: 'ec-group-route-error', role: 'alert' }, routeErrorText) : null,
    ],
    error: error,
    showDismiss: true,
    onDismissError: function () { setError('') },
    draft: draft,
    textareaProps: {
      ref: taRef, value: draft,
      placeholder: runningHere ? t('groupRunningPlaceholder') : t('groupComposerPlaceholder'), 'aria-label': t('groupComposerPlaceholder'),
      'aria-autocomplete': mention && mentionItems.length ? 'list' : 'none',
      'aria-expanded': mention && mentionItems.length ? 'true' : 'false',
      'aria-controls': mention && mentionItems.length ? 'ec-group-mention-menu' : undefined,
      'aria-activedescendant': mention && mentionItems.length ? 'ec-group-mention-opt-' + mentionActive : undefined,
      disabled: !groupId,
      onChange: function (e) {
        const v = e && e.target ? e.target.value : ''
        draftRef.current = v
        setDraftState(v)
        if (pendingConfirm) setPendingConfirm(null)
        const caret = e && e.target && Number.isFinite(e.target.selectionStart) ? e.target.selectionStart : v.length
        const composingNow = composingRef.current || !!(e && e.nativeEvent && e.nativeEvent.isComposing)
        if (composingNow) setMention(null)
        else updateMentionFrom(v, caret)
        if (error) setError('')
      },
      onSelect: function (e) {
        const el = e && e.target
        if (!el || typeof el.value !== 'string') return
        const start = el.selectionStart
        const end = el.selectionEnd
        if (Number.isFinite(start) && Number.isFinite(end) && start !== end) { setMention(null); return }
        updateMentionFrom(el.value, Number.isFinite(end) ? end : el.value.length)
      },
      onBlur: function () { setMention(null) },
      onKeyDown: onKeyDown,
      onCompositionStart: function () { composingRef.current = true; setMention(null) },
      onCompositionEnd: function (e) {
        composingRef.current = false
        const el = (e && e.target) || taRef.current
        if (el && typeof el.value === 'string') {
          const caret = Number.isFinite(el.selectionStart) ? el.selectionStart : el.value.length
          updateMentionFrom(el.value, caret)
        }
      },
    },
    menu: mention && mentionItems.length ? h('div', { id: 'ec-group-mention-menu', className: 'ec-group-mention-menu', role: 'listbox', 'aria-label': t('groupMentionMenuLabel') },
      mentionItems.map(function (item, ii) {
        const m = item.member
        const active = ii === mentionActive
        return h('button', {
          key: item.key, id: 'ec-group-mention-opt-' + ii, type: 'button', role: 'option',
          'aria-selected': active ? 'true' : 'false',
          className: 'ec-group-mention-item' + (active ? ' ec-group-mention-item--active' : ''),
          onMouseDown: function (e) { if (e && typeof e.preventDefault === 'function') e.preventDefault() },
          onMouseEnter: function () { if (mention) setMention(Object.assign({}, mention, { index: ii })) },
          onClick: function () { selectMention(item) },
        }, m ? h(Avatar, { kind: groupMemberAvatarKind(m), size: 20, alt: m.displayName || m.id }) : null, h('span', { className: 'ec-group-mention-name' }, '@' + item.insert), item.hint ? h('span', { className: 'ec-group-mention-hint' }, item.hint) : null)
      })) : null,
    hint: hint,
    voiceActive: voiceActive,
    trailing: [
      group.voiceCleanup === false ? null : h('label', { className: 'ec-group-raw-toggle', title: t('groupVoiceRawHint') },
        h('input', {
          type: 'checkbox', checked: useRawText, disabled: sending,
          onChange: function (e) { setUseRawText(!!(e && e.target && e.target.checked)) },
        }), h('span', null, t('groupVoiceRawToggle'))),
      h(EcVoiceButton, { t: t, sessionId: groupId, disabled: groupVoiceDisabled, available: props.voiceAvailable, transcribe: props.voiceTranscribe, onText: insertGroupVoiceText, onActiveChange: setVoiceActive }),
      runningHere ? h('button', {
        type: 'button', className: 'ec-stop-btn ec-native-primary', disabled: !!props.stopping,
        'aria-label': t('stop'), title: t(props.stopping ? 'stopping' : 'stop'), onClick: () => props.onStop(),
      }, EC_STOP_SVG) : h('button', { type: 'button', className: 'ec-send-btn ec-native-primary', title: sendTitle, 'aria-label': sendTitle, 'aria-busy': sending ? 'true' : undefined, disabled: !canSend, onClick: submit }, EC_SEND_SVG),
    ],
  })
}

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
  const citedPair = useState([])
  const citedMessages = citedPair[0]
  const setCitedMessages = citedPair[1]
  const citeNoticePair = useState('')
  const citeNotice = citeNoticePair[0]
  const setCiteNotice = citeNoticePair[1]
  const citedIds = citedMessages.map(function (x) { return x && x.id }).filter(Boolean)
  useEffect(function () { setCitedMessages([]); setCiteNotice('') }, [groupId])
  const toggleCitation = function (msgOrRef) {
    const next = groupUpdateCitations(citedMessages, msgOrRef, GROUP_CITED_MAX)
    if (next.action === 'limit') {
      setCiteNotice(t('groupCiteMax', { max: GROUP_CITED_MAX }))
      return
    }
    if (next.action === 'none') return
    setCiteNotice('')
    setCitedMessages(next.items)
  }
  const removeCitation = function (id) {
    setCitedMessages(function (prev) { return prev.filter(function (x) { return !x || x.id !== id }) })
    setCiteNotice('')
  }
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
      cited: !!(msg && msg.id && citedIds.indexOf(msg.id) !== -1), onCite: toggleCitation,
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
  citeNotice ? body.push(h('div', { key: 'cite-notice', className: 'ec-note ec-group-cite-notice', role: 'status' }, citeNotice)) : null
  body.push(h(GroupTurnCards, {
    key: 'turn-cards', t: t, turns: Array.isArray(group.turns) ? group.turns : [], messages: messages,
    citedIds: citedIds, onCite: toggleCitation,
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
      citedMessages: citedMessages, onRemoveCitation: removeCitation, onClearCitations: function () { setCitedMessages([]); setCiteNotice('') },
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
