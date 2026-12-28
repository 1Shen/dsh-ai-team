import React from 'react'
import { groupMemberAvatarKind, groupMemberDmEmployee, remoteErrorText } from './api.js'
import { Avatar, restingBadge } from './primitives.js'

const h = React.createElement

export function GroupMemberPanel(props) {
  const { members, busy, t } = props
  const [selected, select] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState('')
  const lock = React.useRef(false)
  const card = React.useRef(null)
  React.useEffect(() => {
    if (!selected) return
    const outside = e => { if (!card.current?.contains(e.target)) select('') }
    const escape = e => { if (e.key === 'Escape') select('') }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [selected])

  const groups = [[], [], []]
  for (const m of members) {
    const off = m.enabled === false
    const rest = !off && restingBadge(props.cooldowns?.[m.id])
    const working = !off && !rest && busy.has(m.id)
    const label = off ? '已停用' : rest ? rest.props.title : working ? '回复中' : '在线'
    const level = off ? 'idle' : rest ? 'warn' : working ? 'busy' : 'ok'
    const name = m.displayName || m.id
    const avatar = size => h(Avatar, { kind: groupMemberAvatarKind(m), size, alt: name, dot: { level, label } })
    const mention = () => { select(''); props.onMention(name) }
    const dm = () => { select(''); props.onOpenMemberDm(groupMemberDmEmployee({ memberId: m.id }, m)) }
    groups[off ? 2 : rest ? 1 : 0].push({ m, name, label, working, rest, avatar, mention, dm })
  }
  groups[0].sort((a, b) => Number(b.working) - Number(a.working))
  const button = (text, onClick, disabled) => h('button', { type: 'button', className: 'ec-btn', onClick, disabled }, text)
  function row({ m, name, label, working, rest, avatar, mention, dm }) {
    return h('div', { key: m.id, className: 'ec-qq-member-row', title: label },
      h('button', { type: 'button', onClick: () => { select(m.id); setError('') } },
        avatar(30), h('span', { className: 'ec-qq-member-name' }, h('span', { className: 'ec-group-head-member-name' }, name)),
        m.id === 'ds_intranet' ? h('span', { className: 'ec-group-head-channel' }, '内网') : null,
        rest ? h('small', null, '休假') : working ? h('small', null, label) : null),
      h('div', { className: 'ec-qq-member-quick' }, button('@', mention), button('私聊', dm)))
  }
  function profile({ m, name, label, avatar, mention, dm }) {
    const provider = { gemini: 'Antigravity', codex: 'Codex', ds_intranet: '内网' }[m.id] || '本地'
    async function toggle() {
      if (lock.current) return
      lock.current = true
      setSaving(true)
      setError('')
      try { await props.onToggleMemberEnabled(m.id, m.enabled === false) }
      catch (err) { setError(remoteErrorText(t, err, 'groupDistSaveFailed')) }
      finally { lock.current = false; setSaving(false) }
    }
    return h('div', { className: 'ec-qq-member-card', ref: card, role: 'dialog', 'aria-label': name },
      avatar(44), h('strong', null, name), h('span', null, provider + ' · ' + label),
      m.modelId ? h('small', null, m.modelId) : null,
      h('div', null, button('@TA 发言', mention), button('进入私聊', dm)),
      button(m.enabled === false ? '本群启用' : '本群停用', toggle, saving),
      error ? h('div', { role: 'alert', className: 'ec-errorbar' }, error) : null)
  }
  const current = groups.flat().find(x => x.m.id === selected)
  return h('aside', { className: 'ec-qq-member-panel' },
    groups.map((items, i) => items.length ? h('section', { key: i },
      h('h4', null, ['在线 / 工作中', '休假中', '已停用'][i] + ' · ' + items.length),
      items.map(row)) : null),
    current ? profile(current) : null)
}
