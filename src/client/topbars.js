import React from 'react'
import { Avatar, PanelStatusDot, revealErrorText, revealPath, formatCompactTokens } from './primitives.js'
import { SessionChip } from './navigation.js'
import { employeeById } from './format.js'
import { EMPLOYEES } from './i18n.js'
import { GroupLetterAvatar } from './sidebar.js'

const useState = React.useState
const h = React.createElement

function CwdButton(props) {
  const t = props.t
  const errPair = useState('')
  const error = errPair[0]
  const setError = errPair[1]
  const onClick = function () {
    setError('')
    revealPath(props.cwd, { groupId: props.groupId || '', anchorId: props.anchorId || '' }).catch(function (err) {
      setError(revealErrorText(t, err))
    })
  }
  return h('span', { className: 'ec-chat-cwd-wrap' },
    h('button', {
      type: 'button', className: 'ec-chat-cwd ec-file-link',
      title: t('groupRevealTitle', { path: props.cwd }), onClick: onClick,
    }, props.cwd),
    error ? h('div', { className: 'ec-note ec-group-reveal-error', role: 'alert' }, error) : null)
}

export function GroupTopBar(props) {
  const t = props.t
  const name = props.name || t('groupUnnamed')
  return h('div', { className: 'ec-chat-head ec-shell-bar ec-group-topbar' },
    h('div', { className: 'ec-chat-id' },
      props.sidebarControl || null,
      h(GroupLetterAvatar, { id: props.groupId, name: name }),
      h('div', { className: 'ec-chat-idcol' },
        h('div', { className: 'ec-chat-line' }, h('span', { className: 'ec-chat-name' }, name)),
        props.cwd ? h('div', { className: 'ec-chat-sub' }, h(CwdButton, { t: t, cwd: props.cwd, groupId: props.groupId || '' })) : null)),
    h('div', { className: 'ec-chat-actions' },
      h('button', {
        type: 'button', className: 'ec-btn ec-group-panel-toggle', 'data-group-panel-toggle': '1',
        'aria-pressed': props.groupPanelOpen ? 'true' : 'false',
        onClick: props.onToggleGroupPanel,
      }, props.groupPanelOpen ? t('groupPanelClose') : t('groupPanelOpen'))))
}

export function PrivateTopBar(props) {
  const t = props.t
  const emp = employeeById(props.employee) || EMPLOYEES[0]
  const direct = props.viewKind === 'direct'
  const canNew = direct && (props.employee === 'deepseek' || props.employee === 'gemini' || props.employee === 'codex')
  const status = props.status || { level: 'idle', label: '' }
  const isGemini = props.employee === 'gemini'
  const gemCtx = props.contextTokens !== undefined && props.contextTokens !== null && Number.isFinite(Number(props.contextTokens)) ? Number(props.contextTokens) : null
  const compactBusy = props.compactBusy === true
  const compactBtn = isGemini ? h('button', {
    type: 'button', className: 'ec-btn ec-private-compact-btn', 'data-gemini-compact': '1',
    disabled: props.runningHere === true || compactBusy || props.hasGeminiSession !== true,
    title: compactBusy ? t('geminiCompacting') : (gemCtx !== null ? t('geminiCompactTitleWithContext', { tokens: formatCompactTokens(gemCtx) }) : t('geminiCompactTitle')),
    onClick: props.onCompactGemini,
  }, compactBusy ? t('geminiCompactingShort') : t('geminiCompactBtn')) : null
  return h('div', { className: 'ec-chat-head ec-shell-bar ec-private-topbar ec-private-topbar--' + (direct ? 'direct' : 'member') },
    h('div', { className: 'ec-chat-id' },
      props.sidebarControl || null,
      direct ? null : h('button', {
        type: 'button', className: 'ec-btn ec-back-group-btn', 'data-back-group': '1',
        onClick: props.onBack,
      }, t('groupBackToGroup')),
      h(Avatar, { kind: props.employee, size: 34, alt: emp.name }),
      h('div', { className: 'ec-chat-idcol' },
        h('div', { className: 'ec-chat-line' },
          h('span', { className: 'ec-chat-name' }, emp.name),
          direct
            ? h('span', { className: 'ec-group-tag ec-private-badge' }, t('directDmBadge'))
            : h('span', { className: 'ec-group-tag ec-context-badge' }, t('groupContextBadge', { name: props.groupName || '' })),
          h(PanelStatusDot, { t: t, level: status.level, label: status.label || undefined })),
        h('div', { className: 'ec-chat-sub' },
          props.cwd ? h(CwdButton, { t: t, cwd: props.cwd, groupId: props.groupId || '', anchorId: props.anchorId || '' }) : null,
          props.sessionChipId ? h(SessionChip, { key: 'chip-' + props.sessionChipId, t: t, id: props.sessionChipId }) : null,
          props.subExtra || null))),
    h('div', { className: 'ec-chat-actions' },
      compactBtn,
      canNew ? h('button', {
        type: 'button', className: 'ec-btn ec-private-new-btn', 'data-direct-new': '1',
        disabled: props.runningHere === true || props.newChatBusy === true,
        onClick: props.onNewChat,
      }, props.newChatBusy === true ? t('directDmNewBusy') : t('directDmNewChat')) : null))
}

export default { GroupTopBar, PrivateTopBar }
