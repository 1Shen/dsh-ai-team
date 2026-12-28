import { groupDrafts } from './session-store.js'
import { baseName, employeeById, shortId } from './format.js'
import { copyText, getJsonSameOrigin, postJson } from './api.js'
import React from 'react'
const h = React.createElement
const useState = React.useState
const useEffect = React.useEffect
import { EMPLOYEES } from './i18n.js'
import { Avatar, PanelStatusDot, Spinner } from './primitives.js'

export function GroupGlyph(props) {
  const size = (props && props.size) || 22
  return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true, className: 'ec-group-glyph' },
    h('circle', { cx: 9, cy: 8.5, r: 3.1, stroke: 'currentColor', strokeWidth: 1.7 }),
    h('path', { d: 'M2.8 19c.5-3.2 2.9-5.1 6.2-5.1s5.7 1.9 6.2 5.1', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' }),
    h('circle', { cx: 17.1, cy: 9.5, r: 2.4, stroke: 'currentColor', strokeWidth: 1.6 }),
    h('path', { d: 'M15.2 14.4c2.9.1 4.9 1.6 5.7 4.1', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }))
}

export function WorkspaceTopBar(props) {
  const emp = employeeById(props.employee) || EMPLOYEES[0]
  return h('div', { className: 'ec-chat-head ec-shell-bar' },
    h('div', { className: 'ec-chat-id' },
      props.leading || null,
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
