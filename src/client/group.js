import React from 'react'
const h = React.createElement
const useState = React.useState
const useEffect = React.useEffect
const useRef = React.useRef
import { CODEX_DEFAULT_SANDBOX, CODEX_SANDBOX_LABEL_KEYS, CODEX_SANDBOX_MODES, EMPLOYEE_LIST_URL, EMPLOYEE_SAVE_URL, GROUP_ASSIGNMENT_GENERATE_URL, GROUP_CITED_MAX, GROUP_DEFAULT_INTRANET_KEYWORDS, GROUP_MAX_TEXT_CHARS, ID, PERSONA_LIST_URL } from './i18n.js'
import { copyText, formatRemoteCountdown, getJsonSameOrigin, groupActiveBusyMembers, groupActiveRunsOf, groupCallModeKey, groupDrafts, groupMakeRequestId, groupMemberAvatarKind, groupMemberDmEmployee, groupMemberMentionAliases, groupModelMembers, groupNormalizeEffortChoice, groupParseList, groupPreviewRoute, groupProviderAllowedChannels, groupProviderDefaultChannel, groupProviderLabel, groupRouteErrorKey, groupRouteReasonArray, groupRunHasMemberMessage, groupRunHasSynthesisMessage, groupStatusKey, groupSynthesisExecutorOf, groupSynthesisRoleName, groupUpdateCitations, isGroupSynthesisRoleName, postJsonRemote, remoteErrorText, useNow } from './api.js'
import { Avatar, CollapsibleText, EC_SEND_SVG, EcErrorBoundary, Spinner, resizeNativeTextarea, restingBadge } from './primitives.js'
import { GroupGlyph, WebBridge, WorkspaceShell } from './navigation.js'
import { EcVoiceButton } from './voice.js'
import { SharedComposerShell } from './composer-shell.js'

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
    meta.roleName ? h('span', { className: 'ec-group-role' }, meta.roleName) : null,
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
  if (msg.meta?.kind === 'quota_notice') return h('div', { className:'ec-assistant' },
    h(Avatar, { kind:groupMemberAvatarKind({id:msg.memberId}), size:28 }),
    h('div', { className:'ec-group-msg-card' }, h('strong', null, msg.displayName || msg.memberId),
      h('small', { className:'ec-group-tag' }, '休假通知'), h('div', null, text)))
  if (role === 'system') {
    const report = msg.meta?.externalReport
    if (report) return h('div', { className: 'ec-web-box' },
      h('small', null, t('webReport')), h('strong', null, report.title),
      h('span', null, text.split('\n').slice(1, -1).join('\n')),
      h('button', { type: 'button', className: 'ec-link', onClick: () => copyText(report.relPath).catch(() => {}) }, report.relPath))
    const rec = msg.handoffRecord
    return h('div', { className: 'ec-group-sys' }, h('span', null, rec ? t(rec.auto ? 'groupRelayRecord' : 'groupRelayConfirm', rec) : text))
  }
  if (role === 'user') {
    const cleanup = msg.cleanup && msg.cleanup.changed === true && typeof msg.modelText === 'string' && msg.modelText !== text ? msg.cleanup : null
    return h('div', { className: 'ec-user-row ec-group-user-row' },
      h('div', { className: 'ec-group-user-col' },
        h('div', { className: 'ec-user-bubble ec-group-user-bubble' }, h(CollapsibleText, { t: t, text: text, className: 'ec-group-msg-text', mentionMembers: (props.group && Array.isArray(props.group.members)) ? props.group.members : [] })),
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
        roleName ? h('span', { className: 'ec-group-role' }, roleName) : null,
        msg.channel === 'intranet' ? h('span', { className: 'ec-group-tag ec-group-tag--intranet' }, t('groupChannelIntranet')) : null,
      ),
      h('div', { className: 'ec-group-msg-card' }, h(CollapsibleText, { t: t, text: text, className: 'ec-group-msg-text', mentionMembers: (props.group && Array.isArray(props.group.members)) ? props.group.members : [] })),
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
      key: 'member-' + String(m.id || insert),
      insert: insert,
      label: insert,
      hint: typeof m.roleName === 'string' ? m.roleName : '',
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
  const manualPair = useState(false)
  const manual = manualPair[0]
  const setManual = manualPair[1]
  const mmPair = useState([])
  const manualMembers = mmPair[0]
  const setManualMembers = mmPair[1]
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
    setManual(false)
    setManualMembers([])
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
    const text = typeof fill.text === 'string' ? fill.text : ''
    draftRef.current = text
    setDraftState(text)
    setMention(null)
    setManual(false)
    setManualMembers([])
    setError('')
    try { if (taRef.current) taRef.current.focus() } catch (e) { /* ignore */ }
  }, [props.fillDraft && props.fillDraft.seq])

  const allModelMembers = groupModelMembers(group)
  const enabledMembers = allModelMembers.filter(function (m) { return m && m.enabled !== false })
  const dsMember = enabledMembers.find(m => m.id === 'deepseek')
  const autoRoute = groupPreviewRoute(group, draft)
  const validManualMembers = manualMembers.filter(function (id) { return enabledMembers.some(function (m) { return m.id === id }) })
  const manualRoute = manual && validManualMembers.length
    ? groupPreviewRoute(group, draft, { members: validManualMembers })
    : null
  const route = manual ? manualRoute : autoRoute
  const checked = manual ? (manualRoute || { called: [], channels: {} }) : autoRoute
  const calledIds = (manual ? validManualMembers : autoRoute.called) || []
  const overLimit = draft.length > GROUP_MAX_TEXT_CHARS
  let routeErrorText = ''
  if (manual && validManualMembers.length === 0) routeErrorText = t('groupSelectAtLeastOne')
  else if (!manual && autoRoute.error) routeErrorText = t(groupRouteErrorKey(autoRoute.error))
  else if (manual && manualRoute && manualRoute.error) routeErrorText = t(groupRouteErrorKey(manualRoute.error))
  const canSend = !!groupId && !sending && !overLimit && draft.trim().length > 0 && !routeErrorText && calledIds.length > 0
  const autoDsChan = dsMember && autoRoute.channels[dsMember.id] === 'intranet' ? 'intranet' : 'local'
  const mentionItems = mention ? groupMentionCandidates(enabledMembers, mention.query, t) : []
  const mentionActive = mention && mentionItems.length ? Math.min(Math.max(0, mention.index | 0), mentionItems.length - 1) : -1
  const initManualFromAuto = function (removeId) {
    let ids = Array.isArray(autoRoute.called) ? autoRoute.called.slice() : []
    if (removeId) ids = ids.filter(function (id) { return id !== removeId })
    setManual(true)
    setManualMembers(ids)
  }
  const removeChip = function (id) {
    if (!manual) initManualFromAuto(id)
    else setManualMembers(validManualMembers.filter(function (x) { return x !== id }))
  }
  const addMember = function (id) {
    if (!manual) return
    if (!enabledMembers.some(function (m) { return m.id === id })) return
    if (validManualMembers.indexOf(id) === -1) setManualMembers(validManualMembers.concat([id]))
  }
  const toggleDsChannel = function (id) {
    const other = id === 'deepseek' ? 'ds_intranet' : 'deepseek'
    if (!enabledMembers.some(m => m.id === other)) return
    setManual(true)
    setManualMembers([...new Set(calledIds.map(m => m === id ? other : m))])
  }
  const restoreAuto = function () {
    setManual(false)
    setManualMembers([])
    setError('')
  }
  let groupSeatValue = 'auto'
  if (manual && validManualMembers.length === 1) {
    const only = validManualMembers[0]
    groupSeatValue = only
  } else if (manual && validManualMembers.length > 1) {
    groupSeatValue = 'multi'
  }
  const selectGroupModel = function (value) {
    if (value === 'auto') { restoreAuto(); return }
    const picked = enabledMembers.find(function (m) { return m && m.id === value }) || null
    if (picked) {
      setManual(true)
      setManualMembers([picked.id])
      setError('')
    }
  }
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
    if (error) setError('')
    try { if (el) { el.focus(); const pos = start + text.length; setTimeout(function () { try { if (el && el.isConnected) el.setSelectionRange(pos, pos) } catch (e) { /* ignore */ } }, 0) } } catch (e) { /* ignore */ }
  }
  const manualOverrideOf = function () {
    if (!manual || validManualMembers.length === 0) return null
    return { members: validManualMembers.slice() }
  }
  const buildSendPayload = function (text, gid, override) {
    const payload = { group_id: gid, text: text, request_id: groupMakeRequestId() }
    if (override) payload.override = { members: override.members.slice() }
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
  const submit = function () {
    if (!canSend) return
    if (opLockRef.current || sendingRef.current) return
    const text = draft
    const gid = groupId
    const seq = seqRef.current
    const override = manualOverrideOf()
    opLockRef.current = true
    setError('')
    doSend(buildSendPayload(text, gid, override), text, gid, seq)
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
  const chips = calledIds.map(function (id) {
    const m = enabledMembers.find(function (x) { return x.id === id })
    if (!m) return null
    const chan = checked.channels ? checked.channels[id] : ''
    const isDs = m.provider === 'deepseek'
    const label = (m.displayName || id) + (isDs && chan === 'intranet' ? t('groupChipIntranetSuffix') : '')
    return h('span', { key: 'chip-' + id, className: 'ec-group-chip' + (isDs && chan === 'intranet' ? ' ec-group-chip--intranet' : '') },
      h('span', { className: 'ec-group-chip-name' }, label),
      h('button', { type: 'button', className: 'ec-group-chip-x', title: t('groupRemoveChipTitle', { name: m.displayName || id }), 'aria-label': t('groupRemoveChipTitle', { name: m.displayName || id }), onClick: function () { removeChip(id) } }, '×'),
      isDs ? h('button', {
        type: 'button', className: 'ec-group-ds-toggle' + (chan === 'intranet' ? ' ec-group-ds-toggle--intranet' : ''),
        title: t('groupToggleDsChannel'),
          onClick: () => toggleDsChannel(id),
      }, t(chan === 'intranet' ? 'groupDsIntranet' : 'groupDsLocal')) : null)
  })
  const addButtons = manual ? enabledMembers.filter(function (m) { return validManualMembers.indexOf(m.id) === -1 }).map(function (m) {
    return h('button', { key: 'add-' + m.id, type: 'button', className: 'ec-group-chip-add', onClick: function () { addMember(m.id) } }, '+ ' + (m.displayName || m.id))
  }) : []
  const reasons = groupRouteReasonArray(route && route.routeReason)
  let routeLine = ''
  if (routeErrorText) routeLine = routeErrorText
  else if (manual) routeLine = t('groupManualSpecified')
  else routeLine = reasons.length ? reasons.join('；') : t(groupCallModeKey(autoRoute.callMode))
  let hint
  if (overLimit) hint = h('span', { className: 'ec-over-limit', role: 'alert' }, t('groupTextTooLong', { max: GROUP_MAX_TEXT_CHARS }))
  else if (draft.length > 17000) hint = h('span', null, t('charCount', { n: draft.length }))
  else hint = null
  const groupSeatOptions = [h('option', { key: 'auto', value: 'auto' }, t('groupModelAuto'))]
  enabledMembers.forEach(function (m) {
    groupSeatOptions.push(h('option', { key: m.id, value: m.id }, m.displayName || m.id))
  })
  if (groupSeatValue === 'multi') groupSeatOptions.push(h('option', { key: 'multi', value: 'multi' }, t('groupModelMulti')))
  const groupModelSeat = h('span', { className: 'ec-native-model ec-group-model-seat' },
    h('select', {
      className: 'ec-model-select ec-native-model-select ec-group-model-select', value: groupSeatValue,
      'aria-label': t('groupModelSeat'), disabled: !groupId || sending,
      onChange: function (e) { selectGroupModel(e && e.target ? e.target.value : 'auto') },
    }, groupSeatOptions),
    h('span', { className: 'ec-native-model-chevron', 'aria-hidden': true }, h('svg', { viewBox: '0 0 12 12', width: 12, height: 12, fill: 'none' }, h('path', { d: 'M3 4.5L6 7.5L9 4.5', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }))))
  const sendTitle = sending ? t('sending') : t('send')
  const citedMessages = Array.isArray(props.citedMessages) ? props.citedMessages.filter(function (x) { return x && typeof x.id === 'string' && x.id }) : []
  return SharedComposerShell({
    t: t,
    wrapClassName: 'ec-composer-wrap ec-native-composer ec-group-composer',
    dataNative: 'group',
    // Slim single-line bar: only who will be called, plus add/remove controls.
    // Route reason, effort preview and tone hints are folded away.
    top: [
      h('div', { className: 'ec-group-preview' },
        h('span', { className: 'ec-group-preview-label' }, t('groupPreviewLabel')),
        chips.length ? chips : null,
        addButtons,
        manual ? h('span', { className: 'ec-group-manual-tag' }, t('groupManualSpecified')) : null,
        h('button', { type: 'button', className: 'ec-link ec-group-restore-auto', disabled: !manual, onClick: restoreAuto }, t('groupRestoreAuto'))),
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
      placeholder: t('groupComposerPlaceholder'), 'aria-label': t('groupComposerPlaceholder'),
      'aria-autocomplete': mention && mentionItems.length ? 'list' : 'none',
      'aria-expanded': mention && mentionItems.length ? 'true' : 'false',
      'aria-controls': mention && mentionItems.length ? 'ec-group-mention-menu' : undefined,
      'aria-activedescendant': mention && mentionItems.length ? 'ec-group-mention-opt-' + mentionActive : undefined,
      disabled: !groupId,
      onChange: function (e) {
        const v = e && e.target ? e.target.value : ''
        draftRef.current = v
        setDraftState(v)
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
        const active = ii === mentionActive
        return h('button', {
          key: item.key, id: 'ec-group-mention-opt-' + ii, type: 'button', role: 'option',
          'aria-selected': active ? 'true' : 'false',
          className: 'ec-group-mention-item' + (active ? ' ec-group-mention-item--active' : ''),
          onMouseDown: function (e) { if (e && typeof e.preventDefault === 'function') e.preventDefault() },
          onMouseEnter: function () { if (mention) setMention(Object.assign({}, mention, { index: ii })) },
          onClick: function () { selectMention(item) },
        }, h('span', { className: 'ec-group-mention-name' }, '@' + item.insert), item.hint ? h('span', { className: 'ec-group-mention-hint' }, item.hint) : null)
      })) : null,
    hint: hint,
    voiceActive: voiceActive,
    trailing: [
      group.voiceCleanup === false ? null : h('label', { className: 'ec-group-raw-toggle', title: t('groupVoiceRawHint') },
        h('input', {
          type: 'checkbox', checked: useRawText, disabled: sending,
          onChange: function (e) { setUseRawText(!!(e && e.target && e.target.checked)) },
        }), h('span', null, t('groupVoiceRawToggle'))),
      groupModelSeat,
      h(EcVoiceButton, { t: t, sessionId: groupId, disabled: groupVoiceDisabled, available: props.voiceAvailable, transcribe: props.voiceTranscribe, onText: insertGroupVoiceText, onActiveChange: setVoiceActive }),
      h('button', { type: 'button', className: 'ec-send-btn ec-native-primary', title: sendTitle, 'aria-label': sendTitle, 'aria-busy': sending ? 'true' : undefined, disabled: !canSend, onClick: submit }, EC_SEND_SVG),
    ],
  })
}

export function groupDistributionForm(group) {
  const g = group || {}
  const knownMembers = groupModelMembers(g)
  const executorValue = function (value, fallback) {
    if (typeof value !== 'string' || !value) return fallback
    if (knownMembers.length) return knownMembers.some(function (m) { return m && m.id === value }) ? value : fallback
    return (value === 'deepseek' || value === 'gemini') ? value : fallback
  }
  return {
    autoCall: g.autoCall !== false,
    synthesis: g.synthesis === true,
    synthesisExecutor: executorValue(g.synthesisExecutor, 'gemini'),
    autoHandoff: g.autoHandoff !== false,
    autoHandoffMaxHops: g.autoHandoffMaxHops || 10,
    voiceCleanup: g.voiceCleanup !== false,
    codexSandbox: typeof g.codexSandbox === 'string' && CODEX_SANDBOX_MODES.indexOf(g.codexSandbox) !== -1 ? g.codexSandbox : CODEX_DEFAULT_SANDBOX,
approval: g.approval === 'intranet' ? 'intranet' : 'local',
    memberTimeoutSec: String(g.memberTimeoutSec !== null && g.memberTimeoutSec !== undefined && Number.isFinite(Number(g.memberTimeoutSec)) ? Number(g.memberTimeoutSec) : 600),
    memberTimeoutUnlimited: g.memberTimeoutSec === null || g.memberTimeoutSec === undefined,
    intranetKeywordsText: (Array.isArray(g.intranetKeywords) ? g.intranetKeywords : GROUP_DEFAULT_INTRANET_KEYWORDS).join(', '),
    members: groupModelMembers(g).map(function (m) {
      return {
        id: m.id, provider: m.provider, displayName: m.displayName || m.id,
        modelId: typeof m.modelId === 'string' ? m.modelId : '',
      defaultChannel: m.defaultChannel || groupProviderDefaultChannel(m.provider),
      supportedChannels: Array.isArray(m.supportedChannels) ? m.supportedChannels.slice() : groupProviderAllowedChannels(m.provider),
      enabled: m.enabled !== false, roleName: m.roleName || '', prompt: m.prompt || '',
      keywordsText: (Array.isArray(m.keywords) ? m.keywords : []).join(', '),
      defaultCall: m.defaultCall === true,
      assignmentCustom: m.assignmentCustom === false ? false : true,
      }
    }),
  }
}

export function GroupDistributionDrawerInner(props) {
  const t = props.t
  const group = props.group || {}
  const roomFields = { group_id: group.id, anchor_session_id: props.anchorId || group.anchorSessionId || '', title: props.sessionTitle || group.name || '' }
  const formPair = useState(function () { return groupDistributionForm(group) })
  const form = formPair[0]
  const setForm = formPair[1]
  const busyPair = useState(false)
  const busy = busyPair[0]
  const setBusy = busyPair[1]
  const errPair = useState('')
  const error = errPair[0]
  const setError = errPair[1]
  const noticePair = useState('')
  const notice = noticePair[0]
  const setNotice = noticePair[1]
  const poolPair = useState([])
  const employeePool = poolPair[0]
  const setEmployeePool = poolPair[1]
  const genPromptPair = useState('')
  const genPrompt = genPromptPair[0]
  const setGenPrompt = genPromptPair[1]
  const genBusyPair = useState(false)
  const genBusy = genBusyPair[0]
  const setGenBusy = genBusyPair[1]
  const genErrorPair = useState('')
  const genError = genErrorPair[0]
  const setGenError = genErrorPair[1]
  const genDraftPair = useState(null)
  const genDraft = genDraftPair[0]
  const setGenDraft = genDraftPair[1]
  // v22: live DeepSeek peak/valley + ChatGPT quota suggestion for the
  // lead-coding switch. Read-only, neutral on failure, never blocks save.
  useEffect(function () {
    let alive = true
    try {
      Promise.resolve(getJsonSameOrigin(EMPLOYEE_LIST_URL)).then(function (json) {
        if (alive) setEmployeePool(Array.isArray(json && json.employees) ? json.employees : [])
      }, function () { /* pool is optional; errors are non-blocking */ })
    } catch (e) { /* ignore */ }
    return function () { alive = false }
  }, [group.id])
  const openRef = useRef(false)
  const loadedRef = useRef('')
  useEffect(function () {
    const gid = group.id || ''
    if (props.open && gid && (!openRef.current || loadedRef.current !== gid)) {
      loadedRef.current = gid
      setForm(groupDistributionForm(group))
      setError(''); setNotice('')
    }
    openRef.current = !!props.open
  }, [props.open, group.id])
  useEffect(function () {
    const onKey = function (e) { if (e && e.key === 'Escape' && !busy) { try { props.onClose() } catch (e2) { /* ignore */ } } }
    if (typeof document !== 'undefined') document.addEventListener('keydown', onKey)
    return function () { if (typeof document !== 'undefined') document.removeEventListener('keydown', onKey) }
  }, [busy, props.onClose])
  const patchForm = function (patch) { setForm(function (prev) { return Object.assign({}, prev, patch) }) }
  const patchMember = function (idx, patch) {
    setForm(function (prev) {
      const nextPatch = Object.assign({}, patch)
      if ((('roleName' in nextPatch) || ('prompt' in nextPatch)) && nextPatch.assignmentCustom !== false) nextPatch.assignmentCustom = true
      const members = prev.members.map(function (m, i) { return i === idx ? Object.assign({}, m, nextPatch) : m })
      return Object.assign({}, prev, { members: members })
    })
  }
  const validateAndBuild = function (overrideForm) {
    const src = overrideForm || form
    const timeoutUnlimited = src.memberTimeoutUnlimited === true
    const timeout = Number(src.memberTimeoutSec)
    if (!timeoutUnlimited && (!Number.isFinite(timeout) || timeout < 30 || timeout > 1800)) return { error: t('groupDistTimeoutInvalid') }
    const intranetKeywords = groupParseList(src.intranetKeywordsText)
    if (intranetKeywords.length > 30) return { error: t('groupDistKeywordsTooMany', { max: 30 }) }
    if (intranetKeywords.some(function (k) { return k.length > 40 })) return { error: t('groupDistKeywordTooLong', { max: 40 }) }
    const members = []
    for (let i = 0; i < src.members.length; i++) {
      const m = src.members[i]
      if (!m || !m.id) continue
      if (m.roleName.length > 60) return { error: t('groupDistRoleTooLong', { max: 60 }) }
      if (m.prompt.length > 4000) return { error: t('groupDistPromptTooLong', { max: 4000 }) }
      const kws = groupParseList(m.keywordsText)
      if (kws.length > 30) return { error: t('groupDistKeywordsTooMany', { max: 30 }) }
      if (kws.some(function (k) { return k.length > 40 })) return { error: t('groupDistKeywordTooLong', { max: 40 }) }
      const member = {
        id: m.id, provider: m.provider, displayName: m.displayName,
        roleName: m.roleName.trim(), prompt: m.prompt, keywords: kws,
        defaultCall: m.defaultCall === true, enabled: m.enabled !== false,
        defaultChannel: m.defaultChannel, supportedChannels: m.supportedChannels,
        assignmentCustom: m.assignmentCustom !== false,
      }
      if (typeof m.modelId === 'string' && m.modelId) member.modelId = m.modelId
      members.push(member)
    }
    return { payload: {
      group_id: group.id, autoCall: !!src.autoCall, synthesis: !!src.synthesis, synthesisExecutor: src.synthesisExecutor || 'gemini',
      approval: src.approval === 'intranet' ? 'intranet' : 'local', memberTimeoutSec: timeoutUnlimited ? null : Math.round(timeout),
      intranetKeywords: intranetKeywords, members: members,
      autoHandoff: src.autoHandoff !== false,
      autoHandoffMaxHops: src.autoHandoffMaxHops || 10,
      voiceCleanup: src.voiceCleanup !== false,
      codexSandbox: CODEX_SANDBOX_MODES.indexOf(src.codexSandbox) !== -1 ? src.codexSandbox : CODEX_DEFAULT_SANDBOX,
    } }
  }
  const save = function () {
    if (busy) return
    const built = validateAndBuild()
    if (built.error) { setError(built.error); setNotice(''); return }
    setBusy(true); setError(''); setNotice('')
    Promise.resolve().then(function () { return props.onSave(built.payload) }).then(function (updated) {
      setBusy(false)
      if (updated && Array.isArray(updated.members)) setForm(groupDistributionForm(updated))
      setNotice(t('groupDistSaved'))
    }, function (err) {
      setBusy(false); setNotice(''); setError(remoteErrorText(t, err, 'groupDistSaveFailed'))
    })
  }
  const resetDefaults = function () {
    if (busy) return
    setBusy(true); setError(''); setNotice('')
    Promise.resolve().then(function () { return props.onSave({ group_id: group.id, resetDefaults: true }) }).then(function (updated) {
      setBusy(false)
      setForm(groupDistributionForm(updated && Array.isArray(updated.members) ? updated : Object.assign({}, group, {
        autoCall: true, synthesis: false, synthesisExecutor: 'gemini', autoHandoff: true, autoHandoffMaxHops: 10, voiceCleanup: true, codexSandbox: CODEX_DEFAULT_SANDBOX, approval: 'local', memberTimeoutSec: null, memberTimeoutUnlimited: true,
        intranetKeywords: GROUP_DEFAULT_INTRANET_KEYWORDS.slice(),
      })))
      setNotice(t('groupDistResetDone'))
    }, function (err) {
      setBusy(false); setError(remoteErrorText(t, err, 'groupDistResetFailed'))
    })
  }
  const restoreMemberDefault = function (idx, m) {
    const emp = (Array.isArray(employeePool) ? employeePool : []).find(function (e) { return e && e.id === m.id })
    if (!emp) { setError(t('groupEmployeesLoadFailed')); return }
    patchMember(idx, { roleName: emp.defaultRoleName || '', prompt: emp.defaultPrompt || '', assignmentCustom: false })
    setNotice(''); setError('')
  }
  const generateAssignmentDraft = function () {
    if (genBusy || busy) return
    const prompt = String(genPrompt || '').trim()
    if (!prompt) { setGenError(t('groupDistAssignmentGenEmpty')); return }
    setGenBusy(true); setGenError(''); setNotice('')
    Promise.resolve().then(function () { return postJsonRemote(GROUP_ASSIGNMENT_GENERATE_URL, { ...roomFields, prompt: prompt }) }).then(function (json) {
      setGenBusy(false)
      const draft = json && json.draft && Array.isArray(json.draft.assignments) ? json.draft : null
      if (!draft) { setGenError(t('groupDistAssignmentGenFailed')); return }
      setGenDraft({
        summary: typeof draft.summary === 'string' ? draft.summary : '',
        executorName: json && json.executor && json.executor.displayName ? json.executor.displayName : '',
        assignments: draft.assignments.map(function (a) {
          return Object.assign({}, a, { include: a.matchStatus !== 'unmatched' && a.matchStatus !== 'duplicate' })
        }),
      })
    }, function (err) { setGenBusy(false); setGenError(remoteErrorText(t, err, 'groupDistAssignmentGenFailed')) })
  }
  const patchGeneratedAssignment = function (idx, patch) {
    setGenDraft(function (prev) {
      if (!prev) return prev
      return Object.assign({}, prev, { assignments: prev.assignments.map(function (a, i) { return i === idx ? Object.assign({}, a, patch) : a }) })
    })
  }
  const applyGeneratedAssignments = function () {
    if (!genDraft || busy) return
    const selected = (genDraft.assignments || []).filter(function (a) { return a && a.include !== false && a.employeeId && a.roleName && a.roleName.trim() })
    if (!selected.length) { setGenError(t('groupDistAssignmentGenEmpty')); return }
    const nextMembers = form.members.map(function (m) {
      const hit = selected.find(function (a) { return a.employeeId === m.id })
      if (!hit) return m
      return Object.assign({}, m, { roleName: hit.roleName.trim(), prompt: hit.prompt, assignmentCustom: true })
    })
    const nextForm = Object.assign({}, form, { members: nextMembers })
    const built = validateAndBuild(nextForm)
    if (built.error) { setGenError(built.error); return }
    setBusy(true); setGenError(''); setNotice('')
    Promise.resolve().then(function () { return props.onSave(built.payload) }).then(function (updated) {
      setBusy(false)
      if (updated && Array.isArray(updated.members)) setForm(groupDistributionForm(updated))
      else setForm(nextForm)
      setGenDraft(null)
      setNotice(t('groupDistAssignmentGenApplied'))
    }, function (err) { setBusy(false); setGenError(remoteErrorText(t, err, 'groupDistSaveFailed')) })
  }
  const memberRows = form.members.map(function (m, idx) {
    const isDs = m.provider === 'deepseek'
    return h('div', { key: m.id, className: 'ec-group-dist-member' },
      h('div', { className: 'ec-group-dist-member-head' },
        h(Avatar, { kind: groupMemberAvatarKind(m), size: 24, alt: m.displayName }),
        h('span', { className: 'ec-group-dist-member-name' }, m.displayName),
        h('span', { className: 'ec-group-tag' }, groupProviderLabel(m.provider)),
        h('span', { className: 'ec-group-dist-badge ' + (m.assignmentCustom === false ? 'ec-group-dist-badge--inherited' : 'ec-group-dist-badge--custom') }, t(m.assignmentCustom === false ? 'groupDistAssignmentBadgeInherited' : 'groupDistAssignmentBadgeCustom')),
        h('label', { className: 'ec-group-check' },
          h('input', { type: 'checkbox', checked: m.enabled, disabled: busy, 'aria-label': t('groupDistEnableAria', { name: m.displayName }), onChange: function (e) { patchMember(idx, { enabled: !!(e && e.target && e.target.checked) }) } }),
          h('span', null, t('groupDistEnabled'))),
        h('label', { className: 'ec-group-check' },
          h('input', { type: 'checkbox', checked: m.defaultCall, disabled: busy, 'aria-label': t('groupDistDefaultAria', { name: m.displayName }), onChange: function (e) { patchMember(idx, { defaultCall: !!(e && e.target && e.target.checked) }) } }),
          h('span', null, t('groupDistDefaultCall')))),
    isDs ? h('div', { className: 'ec-note' }, t('groupDistDeepSeekChannelNote')) : null,
      h('label', { className: 'ec-group-field' }, h('span', null, t('groupDistRoleName')),
        h('input', { type: 'text', className: 'ec-group-input', value: m.roleName, maxLength: 60, disabled: busy, onChange: function (e) { patchMember(idx, { roleName: e && e.target ? e.target.value : '' }) } })),
      h('label', { className: 'ec-group-field' }, h('span', null, t('groupDistPrompt')),
        h('textarea', { className: 'ec-textarea ec-group-dist-prompt', rows: 4, value: m.prompt, maxLength: 4000, disabled: busy, onChange: function (e) { patchMember(idx, { prompt: e && e.target ? e.target.value : '' }) } })),
      m.assignmentCustom !== false ? h('button', { type: 'button', className: 'ec-btn ec-group-restore-default', disabled: busy, title: t('groupDistRestoreGlobalHint'), onClick: function () { restoreMemberDefault(idx, m) } }, t('groupDistRestoreGlobal')) : null)
  })
  const availableEmployees = (Array.isArray(employeePool) ? employeePool : []).filter(function (emp) {
    return emp && emp.enabled !== false && !form.members.some(function (m) { return m && m.id === emp.id })
  })
  const selectableMembers = groupModelMembers({ members: form.members }).filter(function (m) { return m && m.enabled !== false })
  const synthExecutorOptions = selectableMembers.map(function (m) { return h('option', { key: 'sx-' + m.id, value: m.id }, m.displayName || m.id) })
  if (form.synthesisExecutor && !selectableMembers.some(function (m) { return m.id === form.synthesisExecutor })) {
    synthExecutorOptions.push(h('option', { key: 'sx-fallback', value: form.synthesisExecutor }, form.synthesisExecutor))
  }
  const addEmployeeToForm = function (emp) {
    if (!emp || !emp.id || busy) return
    const m = {
      id: emp.id, provider: emp.provider, displayName: emp.displayName || emp.id,
      roleName: emp.defaultRoleName || '', prompt: emp.defaultPrompt || '', keywords: [],
      defaultCall: false, enabled: true, assignmentCustom: false,
      defaultChannel: emp.defaultChannel || groupProviderDefaultChannel(emp.provider),
      supportedChannels: Array.isArray(emp.supportedChannels) ? emp.supportedChannels.slice() : groupProviderAllowedChannels(emp.provider),
      ...(emp.modelId ? { modelId: emp.modelId } : {}),
    }
    setForm(function (prev) {
      if (prev.members.some(function (x) { return x && x.id === m.id })) return prev
      return Object.assign({}, prev, { members: prev.members.concat([m]) })
    })
    setNotice('')
    setError('')
  }
  return h('div', { className: 'ec-drawer-layer' },
    h('div', { className: 'ec-drawer-mask', onClick: function () { if (!busy) props.onClose() } }),
    h('aside', { className: 'ec-drawer ec-group-drawer ec-group-distribution-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('groupDistributionTitle') },
      h('div', { className: 'ec-drawer-head' },
        h('div', { className: 'ec-drawer-headcol' },
          h('div', { className: 'ec-drawer-title' }, t('groupDistributionTitle')),
          h('div', { className: 'ec-note' }, t('groupDistHint'))),
        h('button', { type: 'button', className: 'ec-icon-btn ec-group-drawer-close', title: t('dismiss'), 'aria-label': t('dismiss'), disabled: busy, onClick: function () { if (!busy) props.onClose() } }, '✕')),
      h('div', { className: 'ec-drawer-body' },
        h('div', { className: 'ec-group-dist-section' },
          h('div', { className: 'ec-group-dist-section-title' }, t('groupDistGroupSettings')),
          h('label', { className: 'ec-group-check' }, h('input', { type: 'checkbox', checked: form.synthesis, disabled: busy, onChange: function (e) { patchForm({ synthesis: !!(e && e.target && e.target.checked) }) } }), h('span', null, t('groupDistSynthesis'))),
          h('label', { className: 'ec-group-field' }, h('span', null, t('groupDistSynthesisExecutor')),
            h('select', { className: 'ec-group-select', value: form.synthesisExecutor, disabled: busy, onChange: function (e) { patchForm({ synthesisExecutor: e && e.target ? e.target.value : 'deepseek' }) } }, synthExecutorOptions)),
          h('div', { className: 'ec-note' }, t('groupDistSynthesisExecutorHint')),
          h('label', { className: 'ec-group-check' },
            h('input', { type: 'checkbox', checked: form.autoHandoff, 'data-auto-handoff': '1', disabled: busy, onChange: function (e) { patchForm({ autoHandoff: !!(e && e.target && e.target.checked) }) } }),
            h('span', null, t('groupRelayAuto'))),
          form.autoHandoff ? h('label', { className: 'ec-group-field' }, h('span', null, t('groupRelayHops')),
            h('select', { className: 'ec-group-select', 'data-handoff-limit': '1', value: form.autoHandoffMaxHops, disabled: busy, onChange: function (e) { patchForm({ autoHandoffMaxHops: Number(e && e.target ? e.target.value : 10) || 10 }) } },
              ([3, 5, 8, 10].indexOf(Number(form.autoHandoffMaxHops)) === -1 ? [Number(form.autoHandoffMaxHops) || 10, 3, 5, 8, 10] : [3, 5, 8, 10]).map(function (n) { return h('option', { value: n, key: n }, String(n)) }))) : null,
          h('label', { className: 'ec-group-check' }, h('input', { type: 'checkbox', checked: form.voiceCleanup !== false, disabled: busy, onChange: function (e) { patchForm({ voiceCleanup: !!(e && e.target && e.target.checked) }) } }), h('span', null, t('groupDistVoiceCleanup'))),
          h('div', { className: 'ec-note' }, t('groupDistVoiceCleanupHint')),
          h('label', { className: 'ec-group-field' }, h('span', null, t('groupDistCodexSandbox')),
            h('select', { className: 'ec-group-select', 'data-codex-sandbox': '1', value: form.codexSandbox || CODEX_DEFAULT_SANDBOX, disabled: busy, onChange: function (e) { patchForm({ codexSandbox: e && e.target ? e.target.value : CODEX_DEFAULT_SANDBOX }) } },
              CODEX_SANDBOX_MODES.map(function (sb) { return h('option', { key: sb, value: sb }, t(CODEX_SANDBOX_LABEL_KEYS[sb] || 'codexSandboxWorkspaceWrite')) }))),
          h('div', { className: 'ec-note' }, t('groupDistCodexSandboxHint')),
          h('label', { className: 'ec-group-field' }, h('span', null, t('groupDistApproval')),
            h('select', { className: 'ec-group-select', value: form.approval, disabled: busy, onChange: function (e) { patchForm({ approval: e && e.target && e.target.value === 'intranet' ? 'intranet' : 'local' }) } },
              h('option', { value: 'local' }, t('groupDistApprovalLocal')),
              h('option', { value: 'intranet' }, t('groupDistApprovalIntranet')))),
          h('label', { className: 'ec-group-field' }, h('span', null, t('groupDistTimeoutLabel')),
            h('input', { type: 'number', className: 'ec-group-input', min: 30, max: 1800, value: form.memberTimeoutUnlimited === true ? '' : form.memberTimeoutSec, placeholder: form.memberTimeoutUnlimited === true ? t('groupDistTimeoutUnlimitedShort') : undefined, disabled: busy || form.memberTimeoutUnlimited === true, onChange: function (e) { patchForm({ memberTimeoutSec: e && e.target ? e.target.value : '' }) } })),
          h('label', { className: 'ec-group-check' }, h('input', { type: 'checkbox', checked: form.memberTimeoutUnlimited === true, disabled: busy, onChange: function (e) { patchForm({ memberTimeoutUnlimited: !!(e && e.target && e.target.checked) }) } }), h('span', null, t('groupDistTimeoutUnlimited'))),
          h('div', { className: 'ec-note' }, t('groupDistTimeoutUnlimitedHint')),
          h('label', { className: 'ec-group-field' }, h('span', null, t('groupDistIntranetKeywords')),
            h('input', { type: 'text', className: 'ec-group-input', value: form.intranetKeywordsText, disabled: busy, onChange: function (e) { patchForm({ intranetKeywordsText: e && e.target ? e.target.value : '' }) } }))),
        h('div', { className: 'ec-group-dist-section' },
          h('div', { className: 'ec-group-dist-section-title' }, t('groupDistMembersTitle')),
          h('div', { className: 'ec-note' }, t('groupDistMembersHint')),
          memberRows.length ? memberRows : h('div', { className: 'ec-note' }, t('groupDistNoMembers'))),
        availableEmployees.length ? h('div', { className: 'ec-group-dist-pool' },
          h('div', { className: 'ec-note' }, t('groupDistAvailableMembers')),
          availableEmployees.map(function (emp) {
            return h('button', {
              key: 'add-emp-' + emp.id, type: 'button', className: 'ec-btn ec-group-member-add', disabled: busy,
              onClick: function () { addEmployeeToForm(emp) },
            }, '+ ' + t('groupDistAddMember') + ' · ' + (emp.displayName || emp.id))
          })) : null,
        h('div', { className: 'ec-group-dist-section' },
          h('div', { className: 'ec-group-dist-section-title' }, t('groupDistAssignmentGenTitle')),
          h('div', { className: 'ec-note' }, t('groupDistAssignmentGenHint')),
          h('div', { className: 'ec-group-assign-gen' },
            h('textarea', { className: 'ec-textarea ec-group-assign-gen-prompt', rows: 3, value: genPrompt, maxLength: 2000, disabled: busy || genBusy, placeholder: t('groupDistAssignmentGenPlaceholder'), onChange: function (e) { setGenPrompt(e && e.target ? e.target.value : '') } }),
            h('div', { className: 'ec-group-assign-gen-actions' },
              h('button', { type: 'button', className: 'ec-btn ec-btn--primary ec-group-assign-gen-btn', disabled: busy || genBusy, onClick: generateAssignmentDraft }, genBusy ? t('groupDistAssignmentGenBusy') : t('groupDistAssignmentGenBtn'))),
            genError ? h('div', { className: 'ec-errorbar', role: 'alert' }, h('span', null, genError)) : null,
            genDraft ? h('div', { className: 'ec-group-assign-gen-draft' },
              genDraft.executorName ? h('div', { className: 'ec-note' }, genDraft.executorName) : null,
              genDraft.summary ? h('div', { className: 'ec-group-assign-gen-summary' }, t('groupDistAssignmentGenSummary') + '：' + genDraft.summary) : null,
              genDraft.assignments.map(function (a, i) {
                const member = groupModelMembers({ members: form.members }).find(function (m) { return m && m.id === a.employeeId }) || null
                const statusKey = a.matchStatus === 'explicit' ? 'groupDistAssignmentGenMatchExplicit' : (a.matchStatus === 'auto' ? 'groupDistAssignmentGenMatchAuto' : (a.matchStatus === 'duplicate' ? 'groupDistAssignmentGenMatchDuplicate' : 'groupDistAssignmentGenMatchUnmatched'))
                return h('div', { key: 'ga-' + i, className: 'ec-group-assign-gen-row' },
                  h('label', { className: 'ec-group-assign-gen-check' },
                    h('input', { type: 'checkbox', checked: a.include !== false, disabled: busy || genBusy, onChange: function (e) { patchGeneratedAssignment(i, { include: !!(e && e.target && e.target.checked) }) } }),
                    h('span', null, (member ? member.displayName : (a.displayName || t('groupDistAssignmentGenMatchUnmatched'))) + (a.employeeId ? ' · ' + a.employeeId : ''))),
                  h('div', { className: 'ec-group-assign-gen-match' }, t(statusKey) + (a.matchNote ? '：' + a.matchNote : '')),
                  h('label', { className: 'ec-group-field' }, h('span', null, t('groupDistAssignmentGenRole')),
                    h('input', { type: 'text', className: 'ec-group-input ec-group-assign-gen-role', value: a.roleName, maxLength: 60, disabled: busy || genBusy, onChange: function (e) { patchGeneratedAssignment(i, { roleName: e && e.target ? e.target.value : '' }) } })),
                  h('label', { className: 'ec-group-field' }, h('span', null, t('groupDistAssignmentGenPrompt')),
                    h('textarea', { className: 'ec-textarea ec-group-assign-gen-body', rows: 3, value: a.prompt, maxLength: 4000, disabled: busy || genBusy, onChange: function (e) { patchGeneratedAssignment(i, { prompt: e && e.target ? e.target.value : '' }) } })))
              }),
              h('div', { className: 'ec-group-assign-gen-actions' },
                h('button', { type: 'button', className: 'ec-btn ec-group-assign-gen-regenerate', disabled: busy || genBusy, onClick: generateAssignmentDraft }, t('groupDistAssignmentGenRegenerate')),
                h('button', { type: 'button', className: 'ec-btn ec-btn--primary ec-group-assign-gen-apply', disabled: busy || genBusy, onClick: applyGeneratedAssignments }, t('groupDistAssignmentGenApply')))) : null)),
        notice ? h('div', { className: 'ec-handoff-note', role: 'status' }, h('span', null, notice)) : null,
        error ? h('div', { className: 'ec-errorbar', role: 'alert' }, h('span', null, error)) : null,
        h('div', { className: 'ec-group-drawer-actions' },
          h('button', { type: 'button', className: 'ec-btn', disabled: busy, onClick: function () { if (!busy) props.onClose() } }, t('cancel')),
          h('button', { type: 'button', className: 'ec-btn', disabled: busy, onClick: resetDefaults }, t('groupDistResetDefaults')),
          h('button', { type: 'button', className: 'ec-btn ec-btn--primary', disabled: busy, onClick: save }, busy ? t('groupDistSaving') : t('groupDistSaveBtn'))))))
}

export function GroupDistributionDrawer(props) {
  const t = props.t
  if (!props.open) return null
  const fallback = function (err, retry) {
    return h('div', { className: 'ec-drawer-layer' },
      h('div', { className: 'ec-drawer-mask', onClick: props.onClose }),
      h('aside', { className: 'ec-drawer ec-group-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('groupDistributionTitle') },
        h('div', { className: 'ec-drawer-head' },
          h('div', { className: 'ec-drawer-title' }, t('groupDistributionTitle')),
          h('button', { type: 'button', className: 'ec-icon-btn ec-group-drawer-close', title: t('dismiss'), 'aria-label': t('dismiss'), onClick: props.onClose }, '✕')),
        h('div', { className: 'ec-drawer-body' },
          h('div', { className: 'ec-errorbar', role: 'alert' }, h('span', null, t('groupDistError', { msg: String((err && err.message) || err || '') })), typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))))
  }
return h(EcErrorBoundary, { renderFallback: fallback }, h(GroupDistributionDrawerInner, props))
  }

// Global employee manager (built-in DeepSeek/Gemini + persona cards).
export function EmployeeManagerDrawerInner(props) {
  const t = props.t
  const open = !!props.open
  const listPair = useState([])
  const list = listPair[0]
  const setList = listPair[1]
  const loadPair = useState(false)
  const loading = loadPair[0]
  const setLoading = loadPair[1]
  const errPair = useState('')
  const error = errPair[0]
  const setError = errPair[1]
  const noticePair = useState('')
  const notice = noticePair[0]
  const setNotice = noticePair[1]
  const busyPair = useState(false)
  const busy = busyPair[0]
  const setBusy = busyPair[1]
  const draftPair = useState(null)
  const draft = draftPair[0]
  const setDraft = draftPair[1]
  const tabPair = useState('employees')
  const managerTab = tabPair[0]
  const setManagerTab = tabPair[1]
  const personaPair = useState([])
  const personaList = personaPair[0]
  const setPersonaList = personaPair[1]
  const personaDir = useState('')
  const loadPersonas = function () {
    return Promise.resolve(getJsonSameOrigin(PERSONA_LIST_URL)).then(function (json) {
      personaDir[1](json.dir || '')
      setPersonaList(Array.isArray(json && json.personas) ? json.personas : [])
    }, function () { /* persona list optional for employee tab; persona tab shows empty */ })
  }
  const load = function () {
    setLoading(true)
    Promise.resolve(getJsonSameOrigin(EMPLOYEE_LIST_URL)).then(function (json) {
      setList(Array.isArray(json && json.employees) ? json.employees : [])
      setLoading(false)
    }, function () { setError(t('groupEmployeesLoadFailed')); setLoading(false) })
    loadPersonas()
  }
  useEffect(function () {
    if (!open) return
    setError(''); setNotice(''); setDraft(null); setManagerTab('employees')
    load()
  }, [open])
  if (!open) return null
  const startDraft = function (emp) {
    if (!emp) return
    const empProvider = emp.provider || 'deepseek'
    setDraft({
      editing: true, id: emp.id, displayName: emp.displayName || '', provider: empProvider,
      builtin: emp.builtin === true, modelId: emp.modelId || '',
      defaultRoleName: emp.defaultRoleName || '', defaultPrompt: emp.defaultPrompt || '', enabled: emp.enabled !== false,
    })
    setError(''); setNotice('')
  }
  const patchDraft = function (patch) {
    setDraft(function (prev) { return prev ? Object.assign({}, prev, patch) : prev })
  }
  const draftPayload = function (d) {
    return {
      id: d.id, displayName: d.displayName, provider: d.provider, modelId: d.modelId,
      enabled: d.enabled !== false, defaultRoleName: d.defaultRoleName || '', defaultPrompt: d.defaultPrompt || '',
    }
  }
  const saveDraft = function () {
    if (!draft || busy) return
    setBusy(true); setError(''); setNotice('')
    const payload = draftPayload(draft)
    Promise.resolve().then(function () { return postJsonRemote(EMPLOYEE_SAVE_URL, { employee: payload }) }).then(function (json) {
      setBusy(false)
      setDraft(null)
      setNotice(t('groupEmployeesSaved'))
      if (json && json.employee) setList(function (prev) {
        const exists = prev.some(function (e) { return e && e.id === json.employee.id })
        return exists ? prev.map(function (e) { return e && e.id === json.employee.id ? json.employee : e }) : prev.concat([json.employee])
      })
      load()
      if (typeof props.onChanged === 'function') props.onChanged()
    }, function (err) { setBusy(false); setError(remoteErrorText(t, err, 'groupEmployeesSaveFailed')) })
  }
  const rows = list.map(function (emp) {
    const provider = emp.provider || 'deepseek'
    return h('div', { key: 'emp-' + emp.id, className: 'ec-employee-card' },
      h('div', { className: 'ec-employee-head' },
        h(Avatar, { kind: groupMemberAvatarKind(emp), size: 24, alt: emp.displayName || emp.id }),
        h('span', { className: 'ec-group-dist-member-name' }, emp.displayName || emp.id),
        h('span', { className: 'ec-group-tag' }, groupProviderLabel(provider)),
        emp.builtin ? h('span', { className: 'ec-group-tag' }, '内置') : null,
        h('span', { className: 'ec-note' }, emp.enabled === false ? t('groupMemberDisabled') : t('groupDistEnabled'))),
        h('div', { className: 'ec-employee-meta' },
          h('div', { className: 'ec-note' }, 'ID：' + emp.id + (emp.modelId ? ' · 模型：' + emp.modelId : '')),
        h('div', { className: 'ec-note' }, t('groupEmployeesReadonly')),
        (emp.defaultRoleName || emp.defaultPrompt) ? h('div', { className: 'ec-note' }, (emp.defaultRoleName || '') + (emp.defaultPrompt ? ' · ' + emp.defaultPrompt : '')) : null),
      h('div', { className: 'ec-employee-actions' },
        h('button', { type: 'button', className: 'ec-btn ec-employee-edit', disabled: busy, onClick: function () { startDraft(emp) } }, t('groupEmployeesEdit'))))
  })
  const draftForm = draft ? h('div', { className: 'ec-employee-form' },
    h('div', { className: 'ec-group-dist-section-title' }, t('groupEmployeesEdit')),
    h('label', { className: 'ec-group-field' }, h('span', null, t('groupEmployeesId')),
      h('input', { type: 'text', className: 'ec-group-input', value: draft.id, disabled: true })),
    h('div', { className: 'ec-note' }, t('groupEmployeesIdHint')),
    h('label', { className: 'ec-group-field' }, h('span', null, t('groupEmployeesName')),
      h('input', { type: 'text', className: 'ec-group-input', value: draft.displayName, disabled: busy, maxLength: 40, onChange: function (e) { patchDraft({ displayName: e && e.target ? e.target.value : '' }) } })),
    h('div', { className: 'ec-note' }, t('groupEmployeesProvider') + '：' + groupProviderLabel(draft.provider) + (draft.builtin ? ' · ' + t('groupEmployeesReadonly') : '')),
    h('label', { className: 'ec-group-field' }, h('span', null, t('groupEmployeesModel')),
      h('input', { type: 'text', className: 'ec-group-input', value: draft.modelId, disabled: busy, maxLength: 80, onChange: function (e) { patchDraft({ modelId: e && e.target ? e.target.value : '' }) } })),
    h('div', { className: 'ec-note' }, t('groupEmployeesModelBuiltinHint')),
    h('label', { className: 'ec-group-field' }, h('span', null, t('groupEmployeesRole')),
      h('input', { type: 'text', className: 'ec-group-input', value: draft.defaultRoleName, disabled: busy, maxLength: 60, onChange: function (e) { patchDraft({ defaultRoleName: e && e.target ? e.target.value : '' }) } })),
    h('label', { className: 'ec-group-field' }, h('span', null, t('groupEmployeesPrompt')),
      h('textarea', { className: 'ec-textarea ec-group-dist-prompt', rows: 3, value: draft.defaultPrompt, disabled: busy, maxLength: 4000, onChange: function (e) { patchDraft({ defaultPrompt: e && e.target ? e.target.value : '' }) } })),
    h('label', { className: 'ec-group-check' }, h('input', { type: 'checkbox', checked: draft.enabled !== false, disabled: busy, onChange: function (e) { patchDraft({ enabled: !!(e && e.target && e.target.checked) }) } }), h('span', null, t('groupEmployeesEnabled'))),
    h('div', { className: 'ec-employee-actions' },
      h('button', { type: 'button', className: 'ec-btn ec-employee-cancel', disabled: busy, onClick: function () { setDraft(null); setError(''); setNotice('') } }, t('groupEmployeesCancel')),
      h('button', { type: 'button', className: 'ec-btn ec-btn--primary ec-employee-save', disabled: busy, onClick: saveDraft }, busy ? t('groupDistSaving') : t('groupEmployeesSave')))) : null
  const employeesTabUi = [
    rows.length ? h('div', { className: 'ec-employee-list' }, rows) : (!loading ? h('div', { className: 'ec-note' }, t('groupEmployeesEmpty')) : null),
    draftForm,
  ]
  const personasTabUi = [
    h('code', { key: 'dir' }, personaDir[0]),
    h('button', { key: 'copy', type: 'button', onClick: function () {
      copyText(personaDir[0]).then(function () { setNotice('已复制路径') }, function () { setError(t('clipboardFailed')) })
    } }, '复制路径'),
    h('button', { key: 'refresh', type: 'button', onClick: loadPersonas }, '刷新'),
    personaList.map(function (p) {
      return h('details', { key: p.file }, h('summary', null, p.file),
        h('pre', { style: { whiteSpace: 'pre-wrap' } }, p.content))
    }),
  ]
  return h('div', { className: 'ec-drawer-layer' },
    h('div', { className: 'ec-drawer-mask', onClick: function () { if (!busy) props.onClose() } }),
    h('aside', { className: 'ec-drawer ec-employees-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('groupEmployeesTitle') },
      h('div', { className: 'ec-drawer-head' },
        h('div', { className: 'ec-drawer-headcol' },
          h('div', { className: 'ec-drawer-title' }, t('groupEmployeesTitle')),
          h('div', { className: 'ec-note' }, t('groupEmployeesHint'))),
        h('button', { type: 'button', className: 'ec-icon-btn ec-group-drawer-close', title: t('dismiss'), 'aria-label': t('dismiss'), disabled: busy, onClick: function () { if (!busy) props.onClose() } }, '✕')),
    h('div', { className: 'ec-drawer-body' },
      loading ? h('div', { className: 'ec-note' }, t('loading')) : null,
      error ? h('div', { className: 'ec-errorbar', role: 'alert' }, h('span', null, error)) : null,
      notice ? h('div', { className: 'ec-handoff-note', role: 'status' }, h('span', null, notice)) : null,
      h('div', { className: 'ec-employee-tabs', role: 'tablist' },
        h('button', { type: 'button', role: 'tab', 'aria-selected': managerTab === 'employees', className: 'ec-employee-tab' + (managerTab === 'employees' ? ' ec-employee-tab--active' : ''), onClick: function () { setManagerTab('employees'); setError(''); setNotice('') } }, t('groupEmployeesTabEmployees')),
        h('button', { type: 'button', role: 'tab', 'aria-selected': managerTab === 'personas', className: 'ec-employee-tab' + (managerTab === 'personas' ? ' ec-employee-tab--active' : ''), onClick: function () { setManagerTab('personas'); setError(''); setNotice(''); setDraft(null); loadPersonas() } }, t('groupEmployeesTabPersonas'))),
      managerTab === 'employees' ? employeesTabUi : personasTabUi)))
}

export function EmployeeManagerDrawer(props) {
  const fallback = function (err, retry) {
    return h('div', { className: 'ec-drawer-layer' },
      h('div', { className: 'ec-drawer-mask', onClick: props.onClose }),
      h('aside', { className: 'ec-drawer ec-employees-drawer', role: 'dialog', 'aria-modal': 'true' },
        h('div', { className: 'ec-drawer-head' }, h('div', { className: 'ec-drawer-title' }, (props.t && props.t('groupEmployeesTitle')) || '成员管理')),
        h('div', { className: 'ec-errorbar', role: 'alert' }, h('span', null, String((err && err.message) || err || ''))),
        typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-btn', onClick: retry }, props.t && props.t('retry')) : null))
  }
  return h(EcErrorBoundary, { renderFallback: fallback }, h(EmployeeManagerDrawerInner, props))
}


// v20 Phase 2: collapsible per-employee DM progress card shown in the group
// stream between historical messages and activeRun/terminalRun.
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
  const distPair = useState(false)
  const distOpen = distPair[0]
  const setDistOpen = distPair[1]
  const empOpenPair = useState(false)
  const empOpen = empOpenPair[0]
  const setEmpOpen = empOpenPair[1]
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
    setDistOpen(false); setComposerFill(null); setCanceling(false); setActionError('')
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
    const synthRunning = !!(terminalRun && terminalRun.synthesis && terminalRun.synthesis.status === 'running')
    if ((!activeRuns.length && !synthRunning) || canceling) return
    setCanceling(true); setActionError('')
    Promise.resolve().then(function () { return targetRunId ? props.onCancelGroup(targetRunId) : props.onCancelGroup() }).then(function () {
      setCanceling(false)
    }, function (err) {
      setCanceling(false); setActionError(remoteErrorText(t, err, 'groupCancelFailed'))
    })
  }
  const saveDistribution = function (payload) {
    return props.onUpdateGroup(payload)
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
    const top = h('div', { className: 'ec-chat-head ec-shell-bar ec-group-bar' },
      h('div', { className: 'ec-chat-id' },
        h('span', { className: 'ec-group-avatar ec-group-avatar--room' }, h(GroupGlyph, { size: 20 })),
        h('div', { className: 'ec-chat-idcol' }, h('div', { className: 'ec-chat-line' }, h('span', { className: 'ec-chat-name' }, t('groupEntry'))))))
    let body
    if (props.loading) body = h('div', { className: 'ec-empty' }, h(Spinner), h('div', { className: 'ec-empty-hint' }, t('groupLoading')))
    else if (props.error) body = h('div', { className: 'ec-errorbar', role: 'alert', style: { margin: '12px 16px 0' } },
      h('span', null, t('groupLoadFailed', { msg: props.error || t('groupLoadErrorGeneric') })),
      typeof props.onRetry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: props.onRetry }, t('retry')) : null)
    else body = h('div', { className: 'ec-empty' }, h(GroupGlyph, { size: 44 }), h('div', { className: 'ec-empty-title' }, t('groupEmptyRoomTitle')), h('div', { className: 'ec-empty-hint' }, t('groupEmptyRoomHint')))
    return h(WorkspaceShell, { t: t, className: 'ec-group', topbar: top }, body)
  }
  const topbar = h('div', { className: 'ec-chat-head ec-shell-bar ec-group-bar' },
    h('div', { className: 'ec-chat-id' },
      h('span', { className: 'ec-group-avatar ec-group-avatar--room' }, h(GroupGlyph, { size: 20 })),
      h('div', { className: 'ec-chat-idcol' },
        h('div', { className: 'ec-chat-line' },
          h('span', { className: 'ec-chat-name' }, group.name || t('groupUnnamed')),
          h(WebBridge, { key: groupId, t, roomId: groupId, messages, anchor: group.anchorSessionId || props.anchorId, title: props.sessionTitle || group.name }),
          activeRun ? h(GroupRunPill, { t: t, status: activeRun.status || 'running', reason: groupRouteReasonArray(activeRun.routeReason).join('；') || undefined })
            : terminalRun ? h(GroupRunPill, { t: t, status: terminalRun.status || 'failed', reason: groupRouteReasonArray(terminalRun.routeReason).join('；') || undefined })
              : h('span', { className: 'ec-pill ec-pill--idle' }, h('span', { className: 'ec-pill-dot', style: { background: 'var(--dsw-alias-state-success-primary)' } }), h('span', null, t('groupIdle')))),
        h('div', { className: 'ec-chat-sub' },
          modelMembers.map(function (m) {
            const dis = m.enabled === false
            return h('span', { key: 'hm-' + m.id, className: 'ec-group-head-member' + (dis ? ' ec-group-head-member--off' : ''), title: (m.displayName || m.id) + (dis ? ' · ' + t('groupMemberDisabled') : '') },
              h(Avatar, { kind: groupMemberAvatarKind(m), size: 20, alt: m.displayName || m.id }),
              h('span', { className: 'ec-group-head-member-name' }, m.displayName || m.id),
              restingBadge(props.cooldowns?.[m.id]),
              m.id === 'ds_intranet' ? h('span', { className: 'ec-group-head-channel' }, '内网') : null)
          }),
          h('span', { className: 'ec-group-queue' }, t('groupQueueCount', { n: Math.max(0, Number(group.pendingQueueCount) || 0) }))))),
    h('div', { className: 'ec-chat-actions' },
      h('button', { key: 'dist', type: 'button', className: 'ec-btn ec-group-dist-btn', onClick: function () { setDistOpen(true) } }, t('groupDistributionBtn')),
      h('button', { key: 'employees', type: 'button', className: 'ec-btn ec-group-emp-btn', onClick: function () { setEmpOpen(true) } }, t('groupEmployeesBtn')),
        h('button', { key: 'cancel', type: 'button', className: 'ec-btn ec-group-cancel-btn', disabled: (!activeRuns.length && !(terminalRun && terminalRun.synthesis && terminalRun.synthesis.status === 'running')) || canceling, onClick: function () { doCancel() } }, canceling ? t('groupCancelling') : t('groupCancelBtn'))))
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
      t: t, msg: msg, group: group, onReload: props.onRetry,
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
    t: t, group: group, onSend: props.onSendGroup,
      citedMessages: citedMessages, onRemoveCitation: removeCitation, onClearCitations: function () { setCitedMessages([]); setCiteNotice('') },
    fillDraft: composerFill,
    voiceTranscribe: props.voiceTranscribe, voiceAvailable: props.voiceAvailable,
  })))
  if (distOpen) {
    body.push(h(GroupDistributionDrawer, { key: 'dist', t: t, open: true, group: group, anchorId: props.anchorId, sessionTitle: props.sessionTitle,
      onClose: function () { setDistOpen(false) }, onSave: saveDistribution, onReload: function () { setDistOpen(false); if (typeof props.onRetry === 'function') props.onRetry() } }))
  }
  if (empOpen) {
    body.push(h(EmployeeManagerDrawer, {
      key: 'employees', t: t, open: true,
      onClose: function () { setEmpOpen(false) },
      onChanged: function () { if (typeof props.onRetry === 'function') props.onRetry() },
    }))
  }
  return h(WorkspaceShell, { t: t, className: 'ec-group', topbar: topbar }, body)
}

// v7 P0 unified "等你决定" inbox: a thin always-visible top strip (employee
// and group modes) + a read-only drawer. It never approves/sends/claims
// codes and never shows verification codes — "去处理" only navigates.
