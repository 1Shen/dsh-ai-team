import { groupDrafts, normalizeGroupBy, normalizeRoomMode } from './session-store.js'
import { baseName, employeeById, fmtRowTime, shortId } from './format.js'
import { copyText, getJsonSameOrigin, postJson } from './api.js'
import { codexTabStatus } from './session-status.js'
import React from 'react'
const h = React.createElement
const useState = React.useState
const useEffect = React.useEffect
import { DEFAULT_VIEW_MODE, EMPLOYEES, VIEW_MODES, translate } from './i18n.js'
import { Avatar, EcErrorBoundary, PanelStatusDot, Spinner, restingBadge } from './primitives.js'

export function GroupGlyph(props) {
  const size = (props && props.size) || 22
  return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true, className: 'ec-group-glyph' },
    h('circle', { cx: 9, cy: 8.5, r: 3.1, stroke: 'currentColor', strokeWidth: 1.7 }),
    h('path', { d: 'M2.8 19c.5-3.2 2.9-5.1 6.2-5.1s5.7 1.9 6.2 5.1', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' }),
    h('circle', { cx: 17.1, cy: 9.5, r: 2.4, stroke: 'currentColor', strokeWidth: 1.6 }),
    h('path', { d: 'M15.2 14.4c2.9.1 4.9 1.6 5.7 4.1', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }))
}

export function EmployeeRail(props) {
  const t = props.t
  const list = Array.isArray(props.employees) ? props.employees : EMPLOYEES
  const kids = list.map(function (emp) {
    const st = props.statusFor(emp.id)
    const active = props.employee === emp.id
    const label = (emp.title || emp.name) + ' · ' + st.label
    return h('button', {
      key: emp.id,
      type: 'button',
      className: 'ec-emp' + (active ? ' ec-emp--active' : ''),
      title: label,
      'aria-label': label,
      'aria-pressed': active,
      style: { '--ec-emp-accent': emp.accent },
      onClick: function () { props.onChange(emp.id) },
    },
      h('span', { className: 'ec-emp-ind', 'aria-hidden': true }),
      h(Avatar, { kind: emp.id, size: 40, alt: emp.name, dot: { level: st.level, label: st.label, spinning: st.spinning === true } }))
  })
  if (props.showGroup === true) {
    const glabel = t('groupEntry') + (props.groupRunning ? ' · ' + t('groupRunning') : '')
    kids.push(h('span', { key: 'group-sep', className: 'ec-rail-sep', 'aria-hidden': true }))
    kids.push(h('button', {
      key: 'group-entry',
      type: 'button',
      className: 'ec-emp ec-emp--group' + (props.groupMode ? ' ec-emp--active' : ''),
      title: t('groupEntryTitle'),
      'aria-label': glabel,
      'aria-pressed': !!props.groupMode,
      onClick: function () { if (typeof props.onGroup === 'function') props.onGroup() },
    },
      props.groupMode ? null : h('span', { className: 'ec-emp-ind', 'aria-hidden': true }),
      h('span', { className: 'ec-group-avatar ec-group-avatar--rail' },
        h(GroupGlyph, { size: 22 }),
        props.groupRunning ? h('span', { className: 'ec-group-run-dot' }, h(Spinner, { small: true })) : null)))
  }
  return h('nav', { className: 'ec-rail' + (props.narrowRail ? ' ec-rail--mid' : ''), 'aria-label': t('employeesLabel') }, kids)
}

export function MobileStrip(props) {
  const t = props.t
  const list = Array.isArray(props.employees) ? props.employees : EMPLOYEES
  const kids = list.map(function (emp) {
    const st = props.statusFor(emp.id)
    const active = props.employee === emp.id
    const label = (emp.title || emp.name) + ' · ' + st.label
    return h('button', {
      key: emp.id,
      type: 'button',
      role: 'tab',
      'aria-selected': active,
      className: 'ec-mstrip-item' + (active ? ' ec-mstrip-item--active' : ''),
      title: label,
      style: { '--ec-emp-accent': emp.accent },
      onClick: function () { props.onChange(emp.id) },
    },
      h(Avatar, { kind: emp.id, size: 28, alt: emp.name, dot: { level: st.level, label: st.label, spinning: st.spinning === true } }),
      h('span', { className: 'ec-mstrip-name' }, emp.name))
  })
  if (props.showGroup === true) {
    kids.push(h('button', {
      key: 'group-entry',
      type: 'button',
      role: 'tab',
      'aria-selected': !!props.groupMode,
      className: 'ec-mstrip-item ec-mstrip-item--group' + (props.groupMode ? ' ec-mstrip-item--active' : ''),
      title: t('groupEntryTitle'),
      onClick: function () { if (typeof props.onGroup === 'function') props.onGroup() },
    },
      h('span', { className: 'ec-group-avatar ec-group-avatar--strip' },
        h(GroupGlyph, { size: 18 }),
        props.groupRunning ? h('span', { className: 'ec-group-run-dot' }, h(Spinner, { small: true })) : null),
      h('span', { className: 'ec-mstrip-name' }, t('groupEntry'))))
  }
  return h('div', { className: 'ec-mobile-strip', role: 'tablist', 'aria-label': t('employeesLabel') }, kids)
}

export function FolderGlyph(props) {
  const size = (props && props.size) || 13
  return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, className: 'ec-folder-icon' },
    h('path', { d: 'M1.8 4.2c0-.7.5-1.2 1.2-1.2h3l1.3 1.5h5.7c.7 0 1.2.5 1.2 1.2v5.8c0 .7-.5 1.2-1.2 1.2H3c-.7 0-1.2-.5-1.2-1.2V4.2Z', stroke: 'currentColor', strokeWidth: 1.3, strokeLinejoin: 'round' }))
}

export const VIEW_LABEL_KEYS = { 'workspace-tree': 'viewTree', 'workspace': 'viewWorkspace', 'flat': 'viewFlat' }
export const EC_ARCHIVE_SVG = h('svg', { width: 14, height: 14, 'data-icon': 'dsw-icon-archive-outline-regular', 'aria-hidden': true },
  h('use', { href: '#dsw-icon-archive-outline-regular' }))
export const EC_MORE_SVG = h('svg', { width: 14, height: 14, 'data-icon': 'dsw-icon-ellipsis-outline-regular', 'aria-hidden': true },
  h('use', { href: '#dsw-icon-ellipsis-outline-regular' }))

export function SessionsPaneInner(props) {
  const t = props.t
  const variant = props.variant || 'inline'
  const tree = props.tree || { mode: DEFAULT_VIEW_MODE, sections: [], flat: [] }
  const viewMode = normalizeGroupBy(props.viewMode) || normalizeGroupBy(tree.mode) || DEFAULT_VIEW_MODE
  const [fallbackMenu, setFallbackMenu] = useState(null)
  useEffect(function () {
    if (!fallbackMenu) return undefined
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return undefined
    const close = function () { setFallbackMenu(null) }
    const onKey = function (e) { if (e && e.key === 'Escape') setFallbackMenu(null) }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', onKey)
    return function () {
      try { document.removeEventListener('pointerdown', close) } catch (e) { /* ignore */ }
      try { document.removeEventListener('keydown', onKey) } catch (e) { /* ignore */ }
    }
  }, [fallbackMenu])

  const openRowMenu = function (s, title, x, y) {
    if (!s.legacyRoom && typeof props.onOpenSessionMenu === 'function') {
      try {
        if (props.onOpenSessionMenu(s.id, title, { x: x, y: y })) return true
      } catch (e) { /* fall through to lightweight fallback menu */ }
    }
    if (typeof props.onArchiveSession === 'function') {
      setFallbackMenu({ session: s, title: title, x: x, y: y })
      return true
    }
    return false
  }

  const renderRow = function (row) {
    if (!row || !row.session) return null
    const s = row.session
    const title = s.displayTitle || s.title || shortId(s.id, 18)
    const selected = s.id === props.selectedId
    const canArchive = typeof props.onArchiveSession === 'function'
    const canMore = !s.legacyRoom && typeof props.onOpenSessionMenu === 'function'
    const hasActions = canArchive || canMore
    const archivingThis = !!props.archivingSessionId && props.archivingSessionId === s.id
    return h('div', {
      key: 'row-' + s.id,
      role: 'button',
      tabIndex: 0,
      className: 'ec-session' + (selected ? ' ec-session--active' : '') + (hasActions ? ' ec-session--has-actions' : ''),
      'aria-current': selected ? 'true' : undefined,
      title: title,
      onClick: function () { props.onSelect(s.id) },
      onKeyDown: function (e) {
        if (!e || e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') {
          if (typeof e.preventDefault === 'function') e.preventDefault()
          props.onSelect(s.id)
        }
      },
      onContextMenu: hasActions ? function (e) {
        if (!e) return
        const x = Number.isFinite(e.clientX) ? e.clientX : 0
        const y = Number.isFinite(e.clientY) ? e.clientY : 0
        if (openRowMenu(s, title, x, y) && typeof e.preventDefault === 'function') e.preventDefault()
      } : undefined,
    },
      h('span', { className: 'ec-session-top' },
        h('span', { className: 'ec-session-name' }, title),
        h('span', { className: 'ec-session-trail' },
          h('span', { className: 'ec-session-time' }, fmtRowTime(s.updatedAt)),
          hasActions ? h('span', { className: 'ec-session-actions' },
            canArchive ? h('button', {
              key: 'archive',
              type: 'button',
              className: 'ec-session-act',
              title: t('archiveSession'),
              'aria-label': t('archiveSession'),
              disabled: archivingThis,
              onClick: function (e) {
                if (e && typeof e.stopPropagation === 'function') e.stopPropagation()
                props.onArchiveSession(s)
              },
            }, EC_ARCHIVE_SVG) : null,
            canMore ? h('button', {
              key: 'more',
              type: 'button',
              className: 'ec-session-act',
              title: t('sessionMoreActions'),
              'aria-label': t('sessionMoreActions'),
              onClick: function (e) {
                if (e && typeof e.stopPropagation === 'function') e.stopPropagation()
                let x = e && Number.isFinite(e.clientX) ? e.clientX : 0
                let y = e && Number.isFinite(e.clientY) ? e.clientY : 0
                try {
                  const rect = e && e.currentTarget && typeof e.currentTarget.getBoundingClientRect === 'function' ? e.currentTarget.getBoundingClientRect() : null
                  if (rect) { x = rect.right; y = rect.bottom + 4 }
                } catch (err) { /* use click point */ }
                openRowMenu(s, title, x, y)
              },
            }, EC_MORE_SVG) : null) : null)),
      h('span', { className: 'ec-session-sub' },
        row.employeeRunning ? h(Spinner, { small: true }) : null,
        h('span', { className: 'ec-session-summary' }, row.summary),
        row.showBind ? h('span', { className: 'ec-session-bound', title: t('boundGemini'), 'aria-label': t('boundGemini') }, '✦') : null))
  }

  const renderSection = function (section, depth) {
    if (!section) return null
    const collapsed = section.type === 'workspace' && !!section.collapsed
    const rowCount = section.rows ? section.rows.length : 0
    const childCount = section.children ? section.children.length : 0
    const canToggle = section.type === 'workspace' && (rowCount > 0 || childCount > 0)
    const headKids = []
    if (canToggle) {
      headKids.push(h('button', {
        key: 'toggle',
        type: 'button',
        className: 'ec-ws-toggle',
        'aria-expanded': !collapsed,
        'aria-label': collapsed ? t('workspaceExpand') : t('workspaceCollapse'),
        title: collapsed ? t('workspaceExpand') : t('workspaceCollapse'),
        onClick: function () { if (props.onToggleWorkspace) props.onToggleWorkspace(section.workspaceId) },
        onDoubleClick: function (e) { if (e && typeof e.stopPropagation === 'function') e.stopPropagation() },
      }, collapsed ? '▸' : '▾'))
    } else {
      headKids.push(h('span', { key: 'toggle', className: 'ec-ws-toggle ec-ws-toggle--static', 'aria-hidden': true }, section.type === 'workspace' ? '▾' : '·'))
    }
    if (section.type === 'workspace') headKids.push(h(FolderGlyph, { key: 'folder', size: 13 }))
    headKids.push(h('span', { key: 'title', className: 'ec-ws-group-title', title: section.path || section.title }, section.title))
    if (section.running) {
      headKids.push(h('span', { key: 'run', className: 'ec-ws-run', title: t('workspaceRunning'), 'aria-label': t('workspaceRunning') }, h(Spinner, { small: true })))
    }
    headKids.push(h('span', { key: 'count', className: 'ec-ws-count' }, String(section.count)))
    if (section.type === 'workspace' && section.workspaceId && props.onNewRoom) {
      headKids.push(h('button', {
        key: 'create', type: 'button', className: 'ec-ws-new', disabled: props.newRoomBusy,
        title: t('roomNewConversation'), 'aria-label': section.title + ' ' + t('roomNewConversation'),
        onDoubleClick: function (e) { e.stopPropagation() },
        onClick: function (e) { e.stopPropagation(); props.onNewRoom({ workspaceId: section.workspaceId }) },
      }, '+'))
    }
    const body = []
    if (!collapsed) {
      if (rowCount) body.push(h('div', { key: 'rows', className: 'ec-ws-rows' }, section.rows.map(renderRow)))
      if (childCount) {
        for (let i = 0; i < section.children.length; i++) {
          body.push(h(React.Fragment, { key: 'child-' + (section.children[i].key || i) }, renderSection(section.children[i], depth + 1)))
        }
      }
    }
    return h('div', {
      key: section.key || ('sec-' + depth + '-' + (section.title || '')),
      className: 'ec-ws-group' + (depth > 0 ? ' ec-ws-group--nested' : '') + (section.type === 'ungrouped' ? ' ec-ws-group--ungrouped' : ''),
      'data-workspace-id': section.workspaceId || undefined,
    },
      h('div', {
        className: 'ec-ws-group-head',
        onDoubleClick: function (e) {
          if (!canToggle || typeof props.onToggleWorkspace !== 'function') return
          if (e && typeof e.preventDefault === 'function') e.preventDefault()
          props.onToggleWorkspace(section.workspaceId)
        },
      }, headKids),
      body.length ? h('div', { className: 'ec-ws-group-body' }, body) : null)
  }

  const body = []
  if (viewMode === 'flat') {
    const flatRows = Array.isArray(tree.flat) ? tree.flat : []
    if (flatRows.length) body.push(h('div', { key: 'flat', className: 'ec-ws-rows' }, flatRows.map(renderRow)))
  } else {
    const sections = Array.isArray(tree.sections) ? tree.sections : []
    for (let i = 0; i < sections.length; i++) body.push(h(React.Fragment, { key: 'sec-' + (sections[i].key || i) }, renderSection(sections[i], 0)))
  }
  if (!body.length) {
    body.push(h('div', { key: 'empty', className: 'ec-sessions-empty' },
      h('span', null, t('sessionsEmpty')),
      h('span', { className: 'ec-note' }, t('sessionsEmptyHint'))))
  }
  const headKids = [
    h('span', { key: 'title', className: 'ec-sessions-title' }, t('sessionsTitle')),
    typeof props.onNewRoom === 'function'
      ? h('button', {
        key: 'new-room', type: 'button', className: 'ec-sessions-new' + (props.newRoomBusy ? ' ec-sessions-new--busy' : ''),
        title: t('roomNewConversation'), 'aria-label': t('roomNewConversation'), disabled: !!props.newRoomBusy,
        onClick: function () { props.onNewRoom() },
      }, props.newRoomBusy ? t('roomNewCreating') : '+ ' + t('roomNewConversation'))
      : null,
    h('div', { key: 'switch', className: 'ec-view-switch', role: 'tablist', 'aria-label': t('viewModeLabel') },
      VIEW_MODES.map(function (m) {
        const active = viewMode === m
        return h('button', {
          key: m,
          type: 'button',
          role: 'tab',
          'aria-selected': active,
          className: 'ec-view-btn' + (active ? ' ec-view-btn--active' : ''),
          title: t(VIEW_LABEL_KEYS[m]),
          onClick: function () { if (props.onViewModeChange && !active) props.onViewModeChange(m) },
        }, t(VIEW_LABEL_KEYS[m]))
      })),
  ]
  if (props.onCollapse) {
    headKids.push(h('button', { key: 'collapse', type: 'button', className: 'ec-icon-btn', title: t('sessionsCollapse'), 'aria-label': t('sessionsCollapse'), onClick: props.onCollapse }, '«'))
  }
  return h('aside', { className: 'ec-sessions' + (variant === 'inline' ? ' ec-inline-sessions' : '') + (variant === 'full' ? ' ec-sessions--full' : ''), 'aria-label': t('sessionsTitle') },
    h('div', { className: 'ec-sessions-head' }, headKids),
    h('div', { className: 'ec-sessions-scroll' }, body),
    fallbackMenu ? h('div', {
      className: 'ec-session-menu',
      role: 'menu',
      style: { left: Math.max(8, fallbackMenu.x) + 'px', top: Math.max(8, fallbackMenu.y) + 'px' },
      onPointerDown: function (e) { if (e && typeof e.stopPropagation === 'function') e.stopPropagation() },
    },
      h('button', {
        type: 'button',
        role: 'menuitem',
        className: 'ec-session-menu-item',
        onClick: function () {
          const target = fallbackMenu.session
          setFallbackMenu(null)
          if (typeof props.onArchiveSession === 'function') props.onArchiveSession(target)
        },
      }, EC_ARCHIVE_SVG, h('span', null, t('archiveSession')))) : null)
}

export function SessionsPane(props) {
  const t = (props && props.t) || translate
  const variant = (props && props.variant) || 'inline'
  const fallback = function (err, retry) {
    return h('aside', { className: 'ec-sessions' + (variant === 'inline' ? ' ec-inline-sessions' : '') + (variant === 'full' ? ' ec-sessions--full' : ''), 'aria-label': t('sessionsTitle') },
      h('div', { className: 'ec-sessions-head' }, h('span', { className: 'ec-sessions-title' }, t('sessionsTitle'))),
      h('div', { className: 'ec-sessions-scroll' },
        h('div', { className: 'ec-errorbar', role: 'alert' },
          h('span', null, t('sessionsError', { msg: String((err && err.message) || err || '') })),
          h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')))))
  }
  return h(EcErrorBoundary, { renderFallback: fallback }, h(SessionsPaneInner, props))
}

export function WorkspaceTopBar(props) {
  const emp = employeeById(props.employee) || EMPLOYEES[0]
  return h('div', { className: 'ec-chat-head ec-shell-bar' },
    h('div', { className: 'ec-chat-id' },
      h(Avatar, { kind: props.employee, size: 34, alt: emp.name }),
      h('div', { className: 'ec-chat-idcol' },
        h('div', { className: 'ec-chat-line' },
          h('span', { className: 'ec-chat-name' }, emp.name),
          props.nameExtra || null,
          props.statusPill || null),
        h('div', { className: 'ec-chat-sub' },
          props.title ? h('span', { className: 'ec-chat-title', title: props.title }, props.title) : null,
          props.cwd ? h('span', { className: 'ec-chat-cwd', title: props.cwd }, props.cwd) : null,
          props.subExtra || null))),
    h('div', { className: 'ec-chat-actions' }, props.actions || null))
}

export function HandoffNotice(props) {
  if (!props.text) return null
  return h('div', { className: 'ec-handoff-note', role: 'status' },
    h('span', { className: 'ec-handoff-icon', 'aria-hidden': true }, 'ⓘ'),
    h('span', null, props.text))
}

export function WorkspaceShell(props) {
  return h('div', { className: 'ec-workspace-shell' + (props.className ? ' ' + props.className : '') },
    props.topbar || null,
    props.notice ? h(HandoffNotice, { t: props.t, text: props.notice }) : null,
    h('div', { className: 'ec-ws-shell-body' }, props.children))
}

export function DeepSeekStatePill(props) {
  const t = props.t
  const dsStatus = props.dsStatus || { level: 'idle', key: 'dsIdle' }
  const pillCls = dsStatus.level === 'busy' ? 'ec-pill--running' : dsStatus.level === 'warn' ? 'ec-pill--warn' : 'ec-pill--idle'
  const dot = dsStatus.level === 'busy'
    ? h(Spinner)
    : h('span', { className: 'ec-pill-dot', style: dsStatus.level === 'warn' ? { background: 'var(--dsw-alias-state-warn-primary)' } : undefined })
  return h('span', { className: 'ec-pill ' + pillCls }, dot, h('span', null, t(dsStatus.key)))
}

// Feedback belongs to the last copy attempt for this exact session and ID.
export function useSessionCopy(sessionId, id, timeout = 0) {
  const [result, setResult] = useState(null)
  const attempt = React.useRef(0)
  useEffect(() => {
    setResult(null)
    return () => { attempt.current++ }
  }, [sessionId, id])
  useEffect(() => {
    if (!result || !timeout) return
    const timer = setTimeout(() => setResult(null), timeout)
    return () => clearTimeout(timer)
  }, [result, timeout])
  const copy = () => {
    if (!id) return
    const ticket = ++attempt.current
    const finish = ok => {
      if (attempt.current === ticket) setResult({ sessionId, id, ok })
    }
    return copyText(id).then(() => finish(true), () => finish(false))
  }
  const current = result && result.sessionId === sessionId && result.id === id
  return { copy, feedback: current ? (result.ok ? ' ✓' : ' ×') : '', failed: current && !result.ok }
}

export function SessionChip({ id, label, t }) {
  const { copy, feedback } = useSessionCopy('', id, 1800)
  if (!id) return h('span', { className: 'ec-conv-none' }, t('bindingNone'))
  return h('button', { type: 'button', className: 'ec-conv-chip', title: t('copyBinding') + ' · ' + id,
    onClick: copy }, (label ? label + ' ' : '') + shortId(id, 8) + feedback)
}

export function ChatHeader(props) {
  const t = props.t
  const status = props.status
  const convId = props.binding?.conversation_id || props.data?.binding?.conversation_id
  const groupId = props.data?.group_conversation_id
  const data = props.data || null
  const session = data && data.session ? data.session : null
  const cwd = (session && session.cwd) || props.cwd || ''
  const title = (session && (session.title || baseName(session.cwd))) || (props.session && (props.session.displayTitle || props.session.title)) || baseName(cwd) || ''
  const both = groupId && convId && groupId !== convId
  const subExtra = [h(SessionChip, { key: groupId || convId || 'empty', t, id: groupId || convId, label: both ? t('sessionGroup') : '' })]
  if (both) subExtra.push(h(SessionChip, { key: convId, t, id: convId, label: t('sessionPrivate') }))
  if (status?.detail) subExtra.push(h('span', { key: 'detail', className: 'ec-chat-detail', title: String(status.detail) }, String(status.detail)))
  return h(WorkspaceTopBar, {
    t: t, employee: 'gemini', title: title, cwd: cwd,
    nameExtra: [],
    statusPill: h(PanelStatusDot, {
      t: t,
      level: status && (status.state === 'thinking' || status.state === 'tool') ? 'busy' : (status && status.state === 'failed' ? 'error' : 'ok'),
      labelKey: status && status.state === 'tool' ? 'gsTool' : (status && status.state === 'thinking' ? 'gsThinking' : (status && status.state === 'failed' ? 'gsFailed' : 'gsIdle')),
    }),
    subExtra, actions: [],
  })
}

export function BusyBanner(props) {
  const t = props.t
  return h('div', { className: 'ec-busy', role: 'status' },
    h('span', { className: 'ec-busy-icon', 'aria-hidden': true }, 'ⓘ'),
    h('span', null, props.title ? t('busyOther', { title: props.title }) : t('busyOtherUnknown')),
    props.canGo ? h('button', { type: 'button', className: 'ec-link-btn', onClick: props.onGo }, t('goView')) : null)
}

export function WebBridge({ t, roomId, messages, anchor, title }) {
  const [status, setStatus] = useState({})
  const [panel, show] = useState('')
  const [notice, notify] = useState('')
  const [prompt, setPrompt] = useState('')
  const [busy, setBusy] = useState(false)
  const base = '/agy-panel/api/gemini-web/'
  const generation = React.useRef(0)
  const pending = React.useRef(null)
  function refresh() {
    pending.current?.abort()
    const controller = new AbortController()
    pending.current = controller
    const apply = data => { if (!controller.signal.aborted) setStatus(data) }
    return getJsonSameOrigin(base + 'status', controller.signal).then(apply, () => apply({}))
  }
  useEffect(() => {
    show(''); setPrompt(''); notify(''); setBusy(false); refresh()
    return () => {
      generation.current++
      pending.current?.abort()
    }
  }, [roomId, anchor])
  const button = (label, onClick, title) => h('button', { type: 'button', className: 'ec-btn', disabled: busy, onClick, title }, label)
  async function run(action, body = {}) {
    const ticket = ++generation.current
    const current = () => ticket === generation.current
    setBusy(true)
    notify('')
    try {
      const result = await postJson(base + action, body)
      if (!current()) return
      if (result.warning) {
        setPrompt('')
        notify(t('webChrome'))
      } else if (action === 'token') {
        try { await copyText(result.token) } catch { if (current()) notify(t('webCopyError')); return }
        if (current()) notify(t('webCopied'))
      } else show('')
    } catch (err) {
      if (!current()) return
      show(action === 'token' ? 'pair' : 'research')
      const code = String(err.code || '')
      notify(t(code.startsWith('CHROME_') ? 'webChrome'
        : /^(INVALID_ROOM|ROOM_)/.test(code) ? 'webRoomError'
        : code === 'QUEUE_FULL' ? 'webQueueFull' : 'webFailed'))
    } finally { if (current()) setBusy(false) }
  }
  return h('div', { className: 'ec-web-row' },
    button(h('span', null, h('span', { className: 'ec-web-dot' + (status.running ? ' ec-web-dot--on' : ''), 'aria-hidden': true }, '● '), t('webResearch')), () => {
      const last = messages?.slice().reverse().find(m => m.role === 'user')
      setPrompt(groupDrafts.get(roomId) || (last?.text || '').slice(0, 1200))
      notify('')
      show('research')
    }),
    button('⚙', () => { refresh(); notify(''); show('pair') }, t('webPair')),
    panel ? h('div', { className: 'ec-web-modal' },
      h('div', { className: 'ec-web-box', role: 'dialog', 'aria-modal': true },
        h('strong', null, t(panel === 'research' ? 'webResearch' : 'webPair')),
        panel === 'research' ? [
          h('textarea', { value: prompt, onChange: e => setPrompt(e.target.value) }),
          button(t('webOpenDirect'), () => run('open')),
          button(t('webFill'), () => { if (prompt.trim()) run('send-prompt', { roomId, anchor_session_id: anchor, title, prompt, openWindow: true }) }),
        ] : [
          h('span', null, t('webInstall') + ' ' + (status.port || '—')),
          button(t('webCopy'), () => run('token')),
          button(t('webRotate'), () => run('token', { rotate: true })),
        ],
        h('span', { role: 'status' }, notice),
        button(t('webClose'), () => show('')))) : null)
}

export function RoomModeBar(props) {
  const t = props.t
  const mode = normalizeRoomMode(props.mode) || 'group'
  const items = [{ key: 'group', label: t('roomModeGroup'), title: props.roomDisplayTitle || t('roomModeGroupTitle') }]
  const ids = ['deepseek', 'gemini', 'codex']
  if (props.healthAvailable) ids.push('ds_intranet')
  const codexStatus = props.codexStatus || codexTabStatus(props.codexQuota, props.codexSnapshot)
  const codexStatusLabel = t(codexStatus.key || 'codexStatusUnknown')
  const deepseekStatus = props.deepseekStatus || null
  const geminiStatus = props.geminiStatus || null
  for (let i = 0; i < ids.length; i++) {
    const emp = employeeById(ids[i])
    if (!emp) continue
    if (emp.id === 'codex') items.push({ key: 'dm:codex', label: emp.name, title: emp.name + ' · ' + codexStatusLabel, codexStatus: codexStatus })
    else if (emp.id === 'deepseek') items.push({ key: 'dm:' + emp.id, label: emp.name, title: emp.name + (deepseekStatus && deepseekStatus.label ? ' · ' + deepseekStatus.label : ''), panelStatus: deepseekStatus })
    else if (emp.id === 'gemini') items.push({ key: 'dm:' + emp.id, label: emp.name, title: emp.name + (geminiStatus && geminiStatus.label ? ' · ' + geminiStatus.label : ''), panelStatus: geminiStatus })
    else items.push({ key: 'dm:' + emp.id, label: emp.name, title: emp.name, panelStatus: props.intranetStatus })
  }
  return h('div', { className: 'ec-room-bar', role: 'group', 'aria-label': t('roomModeLabel'), 'data-room-id': props.roomId || undefined },
    props.sessionControl,
    h('div', { className: 'ec-room-modes' },
      items.map(function (it) {
    const active = mode === it.key
    const badge = restingBadge(props.cooldowns?.[it.key.slice(3)])
        return h('button', {
          key: it.key,
          type: 'button',
          className: 'ec-room-mode' + (active ? ' ec-room-mode--active' : '') + (it.key === 'group' ? ' ec-room-mode--group' : ''),
          'aria-pressed': active ? 'true' : 'false',
          title: it.title,
          onClick: function () { if (!active && typeof props.onMode === 'function') props.onMode(it.key) },
        }, it.key === 'group' && props.groupRunning ? h(Spinner, { small: true }) : null,
          h('span', null, it.label), badge,
          !badge && it.codexStatus ? h(PanelStatusDot, { t: t, codex: true, level: it.codexStatus.level, label: codexStatusLabel }) : null,
          !badge && it.panelStatus ? h(PanelStatusDot, { t: t, level: it.panelStatus.level === 'idle' && it.key !== 'dm:ds_intranet' ? 'ok' : it.panelStatus.level, label: it.panelStatus.label }) : null)
      })),
    h('button', { type: 'button', className: 'ec-link', onClick: props.onMemoryRepo }, t('memoryRepoTitle')),
    mode === 'group' ? h('button', {
      type: 'button', className: 'ec-btn ec-group-members-toggle', 'aria-expanded': props.groupPanelOpen !== false,
      title: props.groupPanelOpen === false ? '展开群面板' : '收起群面板', onClick: props.onToggleGroupPanel,
    }, t('groupMembersToggle')) : null)
}

// ---------------------------------------------------------------------
// AI Team page (container-query root + selection/polling state)
// ---------------------------------------------------------------------
