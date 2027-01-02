import { channelDisplayName, memberCanonicalName } from '../../gateway/route-policy.mjs'
import { getJsonSameOrigin, postJsonRemote, remoteErrorText } from './api.js'
import { codexEffortChoices, normalizeCodexModels } from './codex-model.js'
import { groupMemberAvatarKind, groupMemberDmEmployee } from './group-helpers.js'
import React from 'react'
import { Avatar, restingBadge, revealPath, revealErrorText, ToggleSwitch } from './primitives.js'

import { WebBridge } from './navigation.js'
import {
  CODEX_DEFAULT_MODEL, CODEX_DEFAULT_SANDBOX, CODEX_MODELS_URL, CODEX_PREFS_URL, CODEX_SANDBOX_MODES,
  CODEX_EFFORT_LABEL_KEYS, EMPLOYEE_SAVE_URL, MODEL_OPTIONS, PERSONA_LIST_URL,
} from './i18n.js'

const h = React.createElement
const sandboxNames = { 'read-only': '只读', 'workspace-write': '工作区可写', 'danger-full-access': '完全访问' }
const option = (value, text) => h('option', { key: value, value }, text)
const button = (text, onClick, disabled) => h('button', { type: 'button', className: 'ec-btn', onClick, disabled }, text)
const field = (label, control) => h('label', { className: 'ec-group-field' }, label, control)
const notice = error => error ? h('div', { role: 'alert', className: 'ec-errorbar' }, error) : null

export function MemberConfigCard({ entry, group, anchor, t, onUpdateGroup, onClose, cardRef }) {
  const { m, name, label, avatar, mention, dm } = entry
  const codex = m.provider === 'codex'
  const gemini = m.provider === 'gemini'
  const remote = m.id === 'ds_intranet'
  const channelLabel = channelDisplayName(m.defaultChannel, m.id)
  const [displayName, rename] = React.useState(name)
  const [enabled, enable] = React.useState(m.enabled !== false)
  const [modelId, chooseModel] = React.useState(m.modelId || (codex ? CODEX_DEFAULT_MODEL : ''))
  const [effort, chooseEffort] = React.useState(m.defaultEffort || (codex ? 'medium' : gemini ? 'high' : 'auto'))
  const [sandbox, chooseSandbox] = React.useState(group.codexSandbox || CODEX_DEFAULT_SANDBOX)
  const [models, setModels] = React.useState([])
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState('')
  const lock = React.useRef(false)
  React.useEffect(() => {
    if (!codex) return
    let live = true
    getJsonSameOrigin(CODEX_MODELS_URL).then(data => {
      if (live) setModels(normalizeCodexModels(data))
    }, () => {}) // Offline: keep the current model and built-in fallback.
    return () => { live = false }
  }, [codex])

  const choices = new Map(codex ? models.map(x => [x.slug, x.display_name]) : MODEL_OPTIONS.map(x => [x.id, x.label]))
  if (codex && !choices.has(CODEX_DEFAULT_MODEL)) choices.set(CODEX_DEFAULT_MODEL, CODEX_DEFAULT_MODEL)
  if (gemini) choices.set('', '跟随默认')
  if (!choices.has(modelId)) choices.set(modelId, modelId)
  const known = models.find(x => x.slug === modelId)
  const levels = codex ? (known?.supported_reasoning_levels.length ? codexEffortChoices(models, modelId) : ['low','medium','high','xhigh'])
    : gemini ? ['low','medium','high'] : ['auto','normal','high']
  const fallback = known?.default_reasoning_level || (gemini ? 'high' : codex ? 'medium' : 'auto')
  const selected = levels.includes(effort) ? effort : levels.includes(fallback) ? fallback : levels[0]
  const effortLabel = v => v === 'auto' ? '自动' : v === 'normal' ? '普通' : t(CODEX_EFFORT_LABEL_KEYS[v])
  async function locate() {
    setError('')
    try {
      const { personas } = await getJsonSameOrigin(PERSONA_LIST_URL)
      const file = personas?.find(x => x?.memberId === m.id)
      if (!file?.path) return setError('未找到该成员的人设文件。')
      await revealPath(file.path, { groupId: group.id, anchorId: anchor })
    } catch (err) { setError(revealErrorText(t, err)) }
  }
  async function save() {
    if (lock.current) return
    const clean = displayName.trim()
    if (!clean || clean.length > 40) return setError('显示名需为 1–40 字。')
    lock.current = true
    setSaving(true)
    setError('')
    try {
      const employee = { id: m.id, displayName: clean, modelId, defaultEffort: remote ? m.defaultEffort || 'auto' : selected }
      await postJsonRemote(EMPLOYEE_SAVE_URL, { group_id: group.id, employee })
      const members = group.members.map(item => {
        const { id, provider, displayName, modelId, defaultEffort, defaultChannel, supportedChannels, roleName, prompt, keywords } = item
        const member = { id, provider, displayName, modelId, defaultEffort, defaultChannel, supportedChannels, roleName, prompt, keywords, enabled: item.enabled !== false }
        return id === m.id ? { ...member, ...employee, enabled } : member
      })
      const patch = { group_id: group.id, members }
      if (!enabled && group.synthesis && group.synthesisExecutor === m.id) patch.synthesis = false
      if (codex) {
        if (anchor) await postJsonRemote(CODEX_PREFS_URL, { dsh_session_id: anchor, sandbox })
        patch.codexSandbox = sandbox
      }
      await onUpdateGroup(patch)
      onClose()
    } catch (err) { setError(remoteErrorText(t, err, 'groupDistSaveFailed')) }
    finally { lock.current = false; setSaving(false) }
  }
  return h('div', { className: 'ec-qq-member-card', ref: cardRef, role: 'dialog', 'aria-label': name },
    h('div', { className: 'ec-member-profile' }, avatar(44),
      h('div', null, h('strong', null, name), h('small', null, '渠道：' + channelLabel + ' · ' + label)),
      button('×', onClose, saving)),
    notice(error),
    h(ToggleSwitch, { label: t('groupEnableHere'), checked: enabled, disabled: saving, onChange: enable }),
    h('small', null, '显示名、模型和思考强度同步到所有群。'),
    field('显示名', h('input', { className: 'ec-group-input', value: displayName, maxLength: 40, disabled: saving,
      onChange: e => rename(e.target.value) })),
    field('模型', codex || gemini ? h('select', { className: 'ec-group-select', value: modelId, disabled: saving,
      onChange: e => chooseModel(e.target.value) }, Array.from(choices, ([id, text]) => option(id, text)))
      : h('span', null, modelId || (remote ? '内网远端配置' : '跟随本机 DSH'))),
    field('思考强度', h('select', { className: 'ec-group-select', value: remote ? '' : selected, disabled: saving || remote,
      onChange: e => chooseEffort(e.target.value) }, remote ? option('', '由内网远端控制') : levels.map(v => option(v, effortLabel(v))))),
    gemini ? h('small', null, '选择「跟随默认」时按思考强度匹配 Neon 档位。指定模型时优先使用所选模型。') : null,
    codex ? field('执行权限', h('select', { className: 'ec-group-select', 'data-codex-sandbox': '1', value: sandbox,
      disabled: saving, onChange: e => chooseSandbox(e.target.value) }, CODEX_SANDBOX_MODES.map(v => option(v, sandboxNames[v])))) : null,
    button(t('groupShowPersona'), locate, saving),
    h('button', { type: 'button', className: 'ec-btn ec-btn--primary', onClick: save, disabled: saving }, saving ? '保存中…' : t('groupSaveMember')),
    h('div', { className: 'ec-member-actions' }, button('@TA 发言', mention, saving), button('进入私聊', dm, saving)))
}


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
    const name = memberCanonicalName(m)
    const avatar = size => h(Avatar, { kind: groupMemberAvatarKind(m), size, alt: name, dot: { level, label } })
    const mention = () => { select(''); props.onMention(name) }
    const dm = () => { select(''); props.onOpenMemberDm(groupMemberDmEmployee({ memberId: m.id }, m)) }
    groups[off ? 2 : rest ? 1 : 0].push({ m, name, label, working, rest, avatar, mention, dm })
  }
  groups[0].sort((a, b) => Number(b.working) - Number(a.working))
  function row({ m, name, label, working, rest, avatar, mention, dm }) {
    return h('div', { key: m.id, className: 'ec-qq-member-row', title: label },
      h('button', { type: 'button', onClick: () => { select(m.id); setError('') } },
        avatar(30), h('span', { className: 'ec-qq-member-name' }, h('span', { className: 'ec-group-head-member-name' }, name)),
        m.id === 'ds_intranet' ? h('span', { className: 'ec-group-head-channel' }, '内网') : null,
        rest ? h('small', null, '休假') : working ? h('small', null, label) : null),
      h('div', { className: 'ec-qq-member-quick' }, button('@', mention), button('私聊', dm)))
  }
  const { group, onUpdateGroup } = props
  const anchor = group.anchorSessionId || props.anchorId
  const local = members.filter(m => m.enabled !== false && m.id !== 'ds_intranet')
  const current = groups.flat().find(x => x.m.id === selected)
  async function update(patch) {
    if (lock.current) return
    lock.current = true
    setSaving(true)
    setError('')
    try { await onUpdateGroup({ group_id: group.id, ...patch }) }
    catch (err) { setError(remoteErrorText(t, err, 'groupDistSaveFailed')) }
    finally { lock.current = false; setSaving(false) }
  }
  return h('aside', { className: 'ec-qq-member-panel' },
    h('section', { className: 'ec-group-side-settings' },
      h('h4', null, t('groupDistributionTitle')), notice(error),
      h('label', { className: 'ec-group-side-row' }, t('groupModelLabel'), h('select', { className: 'ec-group-select ec-group-side-select', 'data-synthesis-select': '1',
        disabled: saving, value: group.synthesis ? group.synthesisExecutor : '',
        onChange: e => update(e.target.value ? { synthesis: true, synthesisExecutor: e.target.value } : { synthesis: false }),
      }, option('', t('groupSynthesisOff')), local.map(m => option(m.id, memberCanonicalName(m))))),
      h(ToggleSwitch, { label: t('groupAutoRelay'), checked: group.autoHandoff !== false, disabled: saving,
        onChange: autoHandoff => update({ autoHandoff, autoHandoffMaxHops: 10 }) }),
      h(ToggleSwitch, { label: t('groupCleanVoice'), checked: group.voiceCleanup !== false, disabled: saving,
        onChange: voiceCleanup => update({ voiceCleanup }) }),
      h(WebBridge, { t, roomId: group.id, messages: group.messages || [], anchor, title: props.sessionTitle || group.name })),
    h('section', { className: 'ec-group-side-members' },
      groups.map((items, i) => items.length ? h('section', { key: i },
        h('h4', null, ['在线 / 工作中', '休假中', '已停用'][i] + ' · ' + items.length),
        items.map(row)) : null)),
    current ? h(MemberConfigCard, { key: current.m.id, entry: current, group, anchor, t, onUpdateGroup,
      cardRef: card, onClose: () => select('') }) : null)
}
