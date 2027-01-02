import { channelDisplayName } from '../../gateway/route-policy.mjs'
import React from 'react'
import { Avatar, ToggleSwitch } from './primitives.js'
import { fmtRowTime } from './format.js'
import { directDmName } from './direct-dm.js'
import { remoteErrorText } from './api.js'

const useState = React.useState
const h = React.createElement
export const SHOW_ARCHIVED_KEY = 'ec.groups.showArchived.v1'

function readShowArchived() {
  try { return typeof localStorage !== 'undefined' && localStorage.getItem(SHOW_ARCHIVED_KEY) === '1' } catch (e) { return false }
}
function writeShowArchived(value) {
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(SHOW_ARCHIVED_KEY, value ? '1' : '0') } catch (e) { /* ignore */ }
}

function toneOf(key) {
  const s = String(key || '')
  let n = 0
  for (let i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) >>> 0
  return n % 6
}

export function GroupLetterAvatar(props) {
  const name = String(props.name || '').trim()
  const letter = Array.from(name)[0] || '群'
  const tone = toneOf(props.id || name)
  return h('span', {
    className: 'ec-qq-letter-avatar ec-qq-letter-avatar--t' + tone + (props.size ? ' ec-qq-letter-avatar--' + props.size : ''),
    'aria-hidden': 'true', 'data-group-avatar': props.id || undefined,
  }, letter)
}

function ArchiveIcon() {
  return h('svg', { viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': 'true', fill: 'none' },
    h('path', { d: 'M2.5 5.5h11v8h-11zM2 3h12v2.5H2zM6 8.2h4', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round' }))
}

function MemoryIcon() {
  return h('svg', { viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': 'true', fill: 'none' },
    h('path', { d: 'M8 4.2C6.8 3.2 4.9 2.8 2.5 3.1v9.3c2.4-.3 4.3.1 5.5 1.1m0-9.3c1.2-1 3.1-1.4 5.5-1.1v9.3c-2.4-.3-4.3.1-5.5 1.1m0-9.3v9.3', stroke: 'currentColor', strokeWidth: 1.35, strokeLinecap: 'round', strokeLinejoin: 'round' }))
}

export function QqSidebar(props) {
  const t = props.t
  const variant = props.variant || 'inline'
  const directItems = Array.isArray(props.directItems) ? props.directItems : []
  const rooms = Array.isArray(props.rooms) ? props.rooms : []
  const showPair = useState(readShowArchived)
  const showArchived = showPair[0]
  const setShowArchived = showPair[1]
  const busyPair = useState('')
  const busyId = busyPair[0]
  const setBusyId = busyPair[1]
  const errPair = useState('')
  const error = errPair[0]
  const setError = errPair[1]
  const activeDirect = props.activeDirect || ''
  const activeGroupId = props.activeGroupId || ''
  const toggleArchived = function () {
    const next = !showArchived
    setShowArchived(next)
    writeShowArchived(next)
  }
  const sortedRooms = rooms.filter(function (r) { return r && typeof r.id === 'string' }).slice().sort(function (a, b) {
    const ua = Math.max(Number(a.lastMessageAt) || 0, Number(a.updatedAt) || 0)
    const ub = Math.max(Number(b.lastMessageAt) || 0, Number(b.updatedAt) || 0)
    return ub - ua
  })
  const visibleRooms = sortedRooms.filter(function (r) { return showArchived || r.archived !== true })
  const archiveRoom = function (room) {
    if (!room || !room.id || busyId) return
    setBusyId(room.id)
    setError('')
    Promise.resolve().then(function () { return props.onArchiveRoom({ roomId: room.id, archived: room.archived !== true }) }).then(function () {
      setBusyId('')
    }, function (err) {
      setBusyId('')
      setError(remoteErrorText(t, err, 'archiveFailed'))
    })
  }
  const rows = directItems.map(function (item) {
    const displayName = item.display_name || directDmName(item.employee_id)
    const channelLabel = item.channel_label || channelDisplayName(item.channel, item.employee_id)
    const active = activeDirect === item.employee_id
    const st = typeof props.statusFor === 'function' ? props.statusFor(item.employee_id) : null
    return h('button', {
      key: 'direct-' + item.employee_id, type: 'button',
      className: 'ec-qq-direct-row' + (active ? ' ec-qq-row--active' : ''),
      'data-direct-employee': item.employee_id, 'aria-current': active ? 'page' : undefined,
      title: displayName + ' · 渠道：' + channelLabel,
      onClick: function () { if (typeof props.onSelectDirect === 'function') props.onSelectDirect(item.employee_id) },
    },
    h(Avatar, { kind: item.employee_id, size: 32, alt: displayName, dot: st ? { level: st.level, label: st.label, spinning: st.spinning } : null }),
    h('span', { className: 'ec-qq-row-body' },
      h('span', { className: 'ec-qq-row-title' }, displayName),
      h('span', { className: 'ec-qq-row-sub' }, channelLabel)),
    active ? h('span', { className: 'ec-qq-row-arrow', 'aria-hidden': true }, '›') : null)
  })
  const groupRows = visibleRooms.map(function (room) {
    const active = activeGroupId === room.id
    const title = room.name || room.title || t('groupUnnamed')
    const sender = typeof room.lastMessageSender === 'string' ? room.lastMessageSender.trim() : ''
    const preview = room.lastMessagePreview ? String(room.lastMessagePreview).replace(/\s+/g, ' ').slice(0, 80) : ''
    const sub = preview ? [sender, preview].filter(Boolean).join(' · ') : ''
    const archived = room.archived === true
    const running = room.activeRunStatus === 'running' || room.activeRunStatus === 'queued'
    const archiveLabel = archived ? t('groupUnarchive') : t('groupArchive')
    return h('div', {
      key: 'group-' + room.id, className: 'ec-qq-group-row' + (active ? ' ec-qq-row--active' : '') + (archived ? ' ec-qq-group-row--archived' : ''),
      'data-room-id': room.id, 'data-archived': archived ? 'true' : 'false',
    },
    h('button', {
      type: 'button', className: 'ec-qq-group-main', title: title,
      onClick: function () { if (typeof props.onSelectGroup === 'function') props.onSelectGroup(room) },
    },
    h('span', { className: 'ec-qq-letter-wrap' },
      h(GroupLetterAvatar, { id: room.id, name: title }),
      running ? h('span', { className: 'ec-qq-run-dot', 'aria-hidden': 'true' }) : null),
    h('span', { className: 'ec-qq-row-body' },
      h('span', { className: 'ec-qq-row-line' },
        h('span', { className: 'ec-qq-row-title' }, title),
        archived ? h('span', { className: 'ec-qq-archived-badge' }, t('groupArchived')) : null,
        h('span', { className: 'ec-qq-row-time' }, fmtRowTime(room.lastMessageAt || room.updatedAt))),
      sub ? h('span', { className: 'ec-qq-row-sub' }, sub) : null)),
    h('button', {
      type: 'button', className: 'ec-qq-row-archive', title: archiveLabel, 'aria-label': archiveLabel,
      'data-archive-room': room.id, disabled: busyId === room.id,
      onClick: function (e) { if (e && typeof e.stopPropagation === 'function') e.stopPropagation(); archiveRoom(room) },
    }, h(ArchiveIcon)))
  })
  return h('aside', {
    className: 'ec-sessions ec-qq-sidebar' + (variant === 'full' ? ' ec-sessions--full' : '') + ' ec-qq-sidebar--' + variant,
    'aria-label': t('groupSidebarLabel') || t('sessionsTitle') || 'AI',
  },
  h('div', { className: 'ec-sessions-head ec-qq-side-head' },
    h('span', { className: 'ec-sessions-title' }, t('directDmTitle')),
    props.onCollapse ? h('button', { type: 'button', className: 'ec-icon-btn ec-qq-collapse-btn', title: t('sessionsCollapse'), 'aria-label': t('sessionsCollapse'), onClick: props.onCollapse }, '«') : null),
  h('div', { className: 'ec-qq-direct-list', role: 'list' }, rows),
  h('div', { className: 'ec-sessions-head ec-qq-group-head' },
    h('span', { className: 'ec-sessions-title' }, t('groupListTitle')),
    h('button', { type: 'button', className: 'ec-sessions-new ec-qq-create-btn', 'data-create-group': '1', onClick: props.onCreateGroup }, '+ ' + t('groupNewBtn'))),
  error ? h('div', { className: 'ec-errorbar ec-qq-error', role: 'alert' }, h('span', null, error)) : null,
  h('div', { className: 'ec-sessions-scroll ec-qq-groups' + (variant === 'full' ? ' ec-qq-groups--full' : '') },
    groupRows.length ? groupRows : h('div', { className: 'ec-sessions-empty ec-qq-empty' }, t('groupNoRooms'))),
  h('div', { className: 'ec-qq-side-foot' },
    h(ToggleSwitch, { label: t('groupShowArchived'), checked: showArchived, onChange: toggleArchived, dataAttr: { 'data-show-archived': '1' } }),
    h('button', { type: 'button', className: 'ec-btn ec-qq-memory-btn', 'data-open-memory': '1', onClick: props.onOpenMemory },
      h(MemoryIcon), h('span', null, t('groupMemoryRepo')))))
}

export default QqSidebar
