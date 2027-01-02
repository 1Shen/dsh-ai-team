import { memberCanonicalName, memberDefaultDisplayName } from '../../gateway/route-policy.mjs'
import React from 'react'
import { Avatar, CollapsibleText, MessageAttachments, Spinner, ToolGroup, revealErrorText, revealPath } from './primitives.js'
import { MarkdownContent } from './markdown.js'
import { groupMemberAvatarKind, groupMemberDmEmployee, groupNormalizeEffortChoice, groupStatusKey, isGroupSynthesisRoleName } from './group-helpers.js'
import { copyText, remoteErrorText } from './api.js'
import { formatRemoteCountdown } from './remote-status.js'
const h = React.createElement
const useState = React.useState
export function GroupRunPill(props) {
  const t = props.t
  const status = typeof props.status === 'string' ? props.status : ''
  const cls = (status === 'queued' || status === 'pending_approval' || status === 'needs_user' || status === 'partial'
      || status === 'waiting_handoff' || status === 'needs_handoff' || status === 'skipped') ? 'warn'
      : (status === 'failed' || status === 'timeout') ? 'failed'
        : status === 'done' ? 'ok' : 'idle'
  const dotStyle = cls === 'warn' ? { background: 'var(--dsw-alias-state-warn-primary)' }
    : cls === 'failed' ? { background: 'var(--dsw-alias-state-error-primary)' }
      : cls === 'idle' ? { background: 'var(--dsw-alias-state-idle-primary)' } : undefined
  return h('span', { className: 'ec-pill ec-pill--' + cls },
    h('span', { className: 'ec-pill-dot', style: dotStyle }),
    h('span', null, t(groupStatusKey(status))))
}

function groupBubble({ t, displayName, kind, channel, integration, live, highlight, attrs, controls, body, footer }) {
  const isGeminiApp = channel === 'gemini-app'
  return h('div', {
    className: 'ec-assistant ec-group-assistant' + (live ? ' ec-group-live-assistant' : '') + (highlight ? ' ec-group-member-highlight' : ''),
    'data-channel': channel, ...attrs,
  },
    h('span', { className: 'ec-assistant-av' }, h(Avatar, { kind, size: 28, alt: displayName })),
    h('div', { className: 'ec-assistant-body ec-group-msg-col' },
      h('div', { className: 'ec-group-msg-head' },
        h('span', { className: 'ec-group-msg-name' + (isGeminiApp ? ' ec-group-msg-name--gemini-app' : '') }, isGeminiApp ? t('groupChannelGeminiApp') : displayName),
        integration ? h('span', { className: 'ec-group-tag ec-group-tag--integration' }, integration) : null,
        channel === 'intranet' ? h('span', { className: 'ec-group-tag ec-group-tag--intranet' }, t('groupChannelIntranet')) : null,
        controls),
      h('div', { className: 'ec-group-msg-card' }, body),
      footer))
}

function LiveThinking({ t, text }) {
  const [expanded, setExpanded] = useState(false)
  const previewRef = React.useRef(null)
  const [clipped, setClipped] = useState(false)
  const preview = Array.from(text.split('\n').slice(-4).join('\n')).slice(-240).join('')
  // A narrow bubble can wrap even a short thought beyond four visual lines.
  React.useEffect(() => {
    const el = previewRef.current
    if (!el || expanded || preview !== text) return
    const measure = () => setClipped(el.firstElementChild?.offsetHeight > el.clientHeight + 1)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [expanded, preview, text])
  return h('div', { className: 'ec-group-live-think' },
    expanded ? h('pre', { className: 'ec-group-live-think-full' }, text)
      : h('div', { className: 'ec-group-live-think-preview', ref: previewRef }, h('span', null, preview)),
    expanded || clipped || preview !== text ? h('button', {
      type: 'button', className: 'ec-link ec-group-live-think-toggle', 'aria-expanded': expanded,
      onClick: () => setExpanded(value => !value),
    }, expanded ? t('groupThinkCollapse') : t('groupThinkExpand')) : null)
}

export function GroupMemberRunCard(props) {
  const t = props.t
  const member = props.member || {}
  const meta = props.meta || {
    id: member.memberId || '',
    provider: member.memberId === 'gemini' ? 'gemini' : (member.memberId === 'codex' ? 'codex' : 'deepseek'),
    displayName: memberDefaultDisplayName(member.memberId),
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
  const dmEmployee = groupMemberDmEmployee(member, meta)
  const canOpenDm = typeof props.onOpenMemberDm === 'function'
  const openDm = function () {
    if (canOpenDm) props.onOpenMemberDm(dmEmployee)
  }
  const errMentionsDm = typeof member.error === 'string' && member.error.indexOf('私聊') !== -1
  const kids = []
  const run = props.run || {}
  const active = ['queued', 'running', 'needs_user', 'pending_approval'].includes(status)
  const isSynth = props.isSynthesis
  const controls = h(React.Fragment, null,
    status === 'running'
      ? h('span', { className: 'ec-group-live-status', role: 'status' }, h(Spinner, { small: true }), t('groupThinkingStatus'))
      : h(GroupRunPill, { t, status }),
    canOpenDm && (status === 'running' || status === 'queued' || status === 'needs_user')
      ? h('button', { type: 'button', className: 'ec-link ec-group-open-dm', onClick: openDm }, t('groupOpenMemberDm')) : null,
    active && props.onCancel ? h('button', {
      type: 'button', className: 'ec-link ec-group-run-cancel', disabled: props.canceling,
      title: t('groupRunCancelBtn'), onClick: () => props.onCancel(run.id),
    }, props.canceling ? t('groupCancelling') : t('groupStopShort')) : null)
  if (status === 'queued') {
    kids.push(h('div', { key: 'queued', className: 'ec-group-note' }, t('groupQueuedText') + (member.waitReason ? ' · ' + String(member.waitReason) : '') + (member.error ? ' · ' + String(member.error) : '')))
  } else if (status === 'running') {
    const live = member.live || {}
    const started = new Date(member.startedAt)
    if (Array.isArray(live.timeline) && live.timeline.length) {
      kids.push(h(ToolGroup, { key: 'tools', t, tools: live.timeline, now: props.now,
        turn: { status, started_at: Number.isFinite(started.getTime()) ? started.toISOString() : undefined } }))
    }
    if (live.thinkingText?.trim()) kids.push(h(LiveThinking, { key: 'thinking', t, text: live.thinkingText.trim() }))
    if (live.progressText) kids.push(h('div', { key: 'progress', className: 'ec-note' }, live.progressText))
    if (!kids.length) kids.push(h('div', { key: 'running', className: 'ec-group-note' },
      t('groupRunningText') + (member.waitReason ? ' · ' + String(member.waitReason) : '')))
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
        member.error ? String(member.error) : t(isSynth ? 'groupSynthesisFailedFallback' : status === 'timeout' ? 'groupMemberTimeoutFallback' : 'groupMemberFailedFallback'),
        canOpenDm && errMentionsDm ? h('button', { type: 'button', className: 'ec-link ec-group-open-dm', onClick: openDm }, t('groupOpenMemberDmView')) : null)))
  } else if (status === 'cancelled') {
    kids.push(h('div', { key: 'cancelled', className: 'ec-group-cancel-note' },
      t('groupStatusCancelled') + (member.error ? ' · ' + String(member.error) : ''),
      canOpenDm && errMentionsDm ? h('button', { type: 'button', className: 'ec-link ec-group-open-dm', onClick: openDm }, t('groupOpenMemberDmView')) : null))
  } else if (status === 'done') {
    if (!props.hasMessage && member.text) kids.push(h(MarkdownContent, { key: 'done-text', collapsible: true, t: t, text: String(member.text), className: 'ec-group-msg-text' }))
    else return null
  } else {
    kids.push(h('div', { key: 'unknown', className: 'ec-note' }, t('groupStatusUnknown') + (member.error ? ' · ' + String(member.error) : '')))
  }
  return groupBubble({
    t, kind: groupMemberAvatarKind(meta), channel, live: true, highlight: props.highlight,
    displayName: member.displayName || meta.displayName || memberDefaultDisplayName(memberId),
    integration: isSynth ? t('groupIntegrationTag') : null,
    attrs: { 'data-run-id': run.id, 'data-member-id': memberId, 'data-member-status': status,
      'data-remote-request-id': member.remoteRequestId || undefined },
    controls, body: kids,
  })
}

export function GroupIntegrateBar(props) {
  const { t, group, run } = props
  const [integrating, setIntegrating] = useState(false)
  const [integErr, setIntegErr] = useState('')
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
  return h('div', { className: 'ec-group-integrate-bar' },
      h('button', {
        type: 'button', className: 'ec-btn ec-group-integrate-btn', disabled: integrating,
        title: t('groupIntegrateHint'), 'aria-busy': integrating ? 'true' : undefined, onClick: doIntegrate,
      }, integrating ? t('groupIntegrateRunning') : t('groupIntegrateBtn')),
      integErr ? h('span', { className: 'ec-group-integrate-error', role: 'alert' }, integErr) : null)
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
        addRow(m.memberId || 'member', memberCanonicalName(m) || '成员', m.status, m.localSummary, m.messageId)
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
  const name = info.target.displayName || memberDefaultDisplayName(info.to)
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
    h('div', { className:'ec-group-msg-card' }, h('strong', null, memberCanonicalName(msg)),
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
  const displayName = msg.displayName || (memberMeta && memberMeta.displayName) || memberDefaultDisplayName(msg.memberId) || '成员'
  const roleName = msg.roleName || (memberMeta && memberMeta.roleName) || ''
  const isSynth = isGroupSynthesisRoleName(msg.roleName)
  return groupBubble({
    t, displayName, kind: groupMemberAvatarKind(memberMeta || { id: msg.memberId }), channel: msg.channel,
    integration: isSynth ? roleName || t('groupIntegrationTag') : null,
    body: h(MarkdownContent, { t, text, collapsible: true, className: 'ec-group-msg-text', mentionMembers: props.group?.members || [], revealContext }),
    footer: h(React.Fragment, null,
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
        })())
  })
}
