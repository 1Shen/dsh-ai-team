import { GROUP_ACTIVE_MODEL_PROVIDERS } from './i18n.js'
// ---- v3 G2 pure helpers: group routing / messages / memory / ids ----
import { escapeRe as groupEscapeRe, memberMentionAliases as groupMemberMentionAliases,
  providerAllowedChannels, resolveRoute } from '../../gateway/route-policy.mjs'
export { groupEscapeRe, groupMemberMentionAliases }
export { isPlainObject as groupIsPlainObject, matchesExplicitLeadMention as groupExplicitLeadMention,
  findKeywordHits as groupKeywordHits, providerDefaultChannel as groupProviderDefaultChannel } from '../../gateway/route-policy.mjs'

// v22 mention highlighting: split plain text into text / mention segments
// for the known member aliases plus the built-in ChatGPT aliases. Only an
// exact `@alias` token at a word boundary is highlighted (e-mails stay plain).
export function groupMentionSegments(text, members) {
  const s = text === null || text === undefined ? '' : String(text)
  if (!s) return []
  const aliases = []
  const seen = {}
  const addAlias = function (value) {
    const a = String(value === null || value === undefined ? '' : value).trim()
    const k = a.toLowerCase()
    if (!a || seen[k]) return
    seen[k] = true
    aliases.push(a)
  }
  addAlias('gpt'); addAlias('codex'); addAlias('ChatGPT')
  ;(Array.isArray(members) ? members : []).forEach(function (m) {
    groupMemberMentionAliases(m).forEach(addAlias)
  })
  aliases.sort(function (a, b) { return b.length - a.length })
  if (!aliases.length) return [{ type: 'text', text: s }]
  const re = new RegExp('@(?:' + aliases.map(groupEscapeRe).join('|') + ')(?=$|[\\s,，。；;、:!！?？]|[^A-Za-z0-9_-])', 'gi')
  const out = []
  let last = 0
  let m
  while ((m = re.exec(s))) {
    if (m.index > last) out.push({ type: 'text', text: s.slice(last, m.index) })
    out.push({ type: 'mention', text: m[0] })
    last = m.index + m[0].length
    if (re.lastIndex === m.index) re.lastIndex += 1
  }
  if (last < s.length) out.push({ type: 'text', text: s.slice(last) })
  return out.length ? out : [{ type: 'text', text: s }]
}

export function groupPreviewRoute(group, text, override) {
  return resolveRoute(group, text, override)
}

export function groupRouteReasonArray(value) {
  if (Array.isArray(value)) return value.filter(function (x) { return typeof x === 'string' && x.trim() }).map(function (x) { return x.trim() })
  if (typeof value === 'string' && value.trim()) return [value.trim()]
  return []
}

export function groupCallModeKey(mode) {
  if (mode === 'auto') return 'groupCallModeAuto'
  if (mode === 'all_unmentioned') return 'groupCallModeAllUnmentioned'
  if (mode === 'fallback') return 'groupCallModeFallback'
  if (mode === 'channel') return 'groupCallModeChannel'
  if (mode === 'all') return 'groupCallModeAll'
  return 'groupCallModeMention'
}

export function groupStatusKey(status) {
  switch (status) {
    case 'queued': return 'groupStatusQueued'
    case 'running': return 'groupStatusRunning'
    case 'pending_approval': return 'groupStatusPendingApproval'
    case 'needs_user': return 'groupStatusNeedsUser'
    case 'failed': return 'groupStatusFailed'
    case 'timeout': return 'groupStatusTimeout'
    case 'cancelled': return 'groupStatusCancelled'
    case 'done': return 'groupStatusDone'
    case 'partial': return 'groupStatusPartial'
    case 'waiting_handoff': return 'groupStatusWaitingHandoff'
    case 'needs_handoff': return 'groupStatusNeedsHandoff'
    case 'skipped': return 'groupStatusSkipped'
    default: return 'groupStatusUnknown'
  }
}

export function groupRouteErrorKey(code) {
  if (code === 'NO_AVAILABLE_MEMBER') return 'groupRouteNoAvailable'
  if (code === 'NO_DEFAULT_MEMBER') return 'groupRouteNoDefault'
  if (code === 'INVALID_OVERRIDE') return 'groupRouteInvalidOverride'
  return 'groupRouteErrorUnknown'
}

export function groupModelMembers(group) {
  const list = group && Array.isArray(group.members) ? group.members : []
  return list.filter(function (m) { return m && GROUP_ACTIVE_MODEL_PROVIDERS.indexOf(m.provider) !== -1 })
}

export function groupMemberAvatarKind(member) {
  if (member?.id === 'ds_intranet') return 'intranet'
  if (member && member.provider === 'gemini') return 'gemini'
  if (member && (member.provider === 'codex' || member.id === 'codex')) return 'codex'
  if (member && (member.provider === 'deepseek' || member.id === 'deepseek')) return 'deepseek'
  return 'deepseek'
}

export function groupMemberDmEmployee(member, meta) {
  if (member?.channel === 'intranet' || member?.memberId === 'ds_intranet' || meta?.id === 'ds_intranet') return 'ds_intranet'
  if ((meta && meta.provider === 'gemini') || (member && member.memberId === 'gemini')) return 'gemini'
  if ((meta && meta.provider === 'codex') || (member && (member.memberId === 'codex' || member.channel === 'codex'))) return 'codex'
  return 'deepseek'
}

// v20 Phase 1b: parse slim group-sync / synthesis headers injected into a
// member unified DM session S so the Gemini DM view can fold them cleanly.
export function parseGroupSyncPrompt(rawText) {
  const text = typeof rawText === 'string' ? rawText : ''
  if (!text) return null
  if (text.indexOf('[群聊整合]') === 0) {
    const lines = text.split(/\r?\n/)
    const memberCount = lines.slice(1).filter(function (l) { return l.trim().indexOf('- ') === 0 }).length
    return { kind: 'synthesis', hasConfig: false, hasMemory: false, deltaCount: memberCount, header: text, body: '' }
  }
  if (text.indexOf('[群聊设定') !== 0 && text.indexOf('[共享记忆]') !== 0 && text.indexOf('[群聊同步]') !== 0) {
    return null
  }
  const blocks = text.split(/\r?\n\r?\n/)
  const headerBlocks = []
  let hasConfig = false
  let hasMemory = false
  let deltaCount = 0
  let idx = 0
  while (idx < blocks.length) {
    const b = blocks[idx]
    if (b.indexOf('[群聊设定') === 0) { hasConfig = true; headerBlocks.push(b); idx += 1 }
    else if (b.indexOf('[共享记忆]') === 0) { hasMemory = true; headerBlocks.push(b); idx += 1 }
    else if (b.indexOf('[群聊同步]') === 0) {
      deltaCount += b.split(/\r?\n/).slice(1).filter(function (l) { return l.trim().indexOf('- ') === 0 }).length
      headerBlocks.push(b)
      idx += 1
    } else {
      break
    }
  }
  if (!headerBlocks.length) return null
  return {
    kind: 'group',
    hasConfig: hasConfig,
    hasMemory: hasMemory,
    deltaCount: deltaCount,
    header: headerBlocks.join('\n\n'),
    body: blocks.slice(idx).join('\n\n'),
  }
}

export function groupProviderAllowedChannels(provider) {
  const allowed = providerAllowedChannels(provider)
  return allowed.length ? allowed : ['local']
}

export function groupProviderLabel(provider) {
  if (provider === 'deepseek') return 'DeepSeek'
  if (provider === 'gemini') return 'Gemini'
  if (provider === 'codex') return 'ChatGPT'
  return String(provider || '')
}

export function isGroupSynthesisRoleName(name) {
  return typeof name === 'string' && /·整合$/.test(name)
}

export function groupSynthesisExecutorOf(synth) {
  if (synth && synth.executor === 'gemini') return 'gemini'
  if (synth && synth.executor === 'codex') return 'codex'
  return 'deepseek'
}

export function groupNormalizeEffortChoice(value) {
  if (typeof value !== 'string') return null
  const v = value.trim().toLowerCase()
  return v === 'normal' || v === 'high' ? v : null
}

export function groupActiveRunsOf(group) {
  if (!group || typeof group !== 'object') return []
  if (Array.isArray(group.activeRuns) && group.activeRuns.length) {
    return group.activeRuns.filter(function (r) { return r && r.id })
  }
  if (group.activeRun && group.activeRun.id) return [group.activeRun]
  return []
}

export function groupActiveBusyMembers(activeRuns) {
  const busy = new Set()
  ;(Array.isArray(activeRuns) ? activeRuns : []).forEach(function (r) {
    if (!r) return
    const members = Array.isArray(r.members) ? r.members : []
    members.forEach(function (m) {
      if (!m || !m.memberId) return
      const st = m.status || ''
      if (st === 'running' || st === 'queued' || st === 'needs_user' || st === 'waiting_handoff') busy.add(m.memberId)
    })
  })
  return busy
}

export function groupSynthesisRoleName(provider) {
  return (provider === 'gemini' ? 'Gemini' : (provider === 'codex' ? 'ChatGPT' : 'DeepSeek')) + '·整合'
}

export function groupRunHasMemberMessage(messages, runId, member) {
  if (!Array.isArray(messages) || !runId || !member) return false
  const mid = member.memberId || member.id || ''
  return messages.some(function (m) {
    return m && m.role === 'member' && m.runId === runId && m.memberId === mid && !isGroupSynthesisRoleName(m.roleName)
      && (!member.channel || !m.channel || m.channel === member.channel)
  })
}

export function groupRunHasSynthesisMessage(messages, runId) {
  if (!Array.isArray(messages) || !runId) return false
  return messages.some(function (m) { return m && m.runId === runId && m.role === 'member' && isGroupSynthesisRoleName(m.roleName) })
}

export function groupParseList(value) {
  const raw = Array.isArray(value) ? value : String(value === null || value === undefined ? '' : value).split(/[,，\n]/)
  const out = []
  raw.forEach(function (x) {
    if (typeof x !== 'string') return
    const s = x.trim()
    if (s && out.indexOf(s) === -1) out.push(s)
  })
  return out
}

export function groupTitleFromMessage(text) {
  const s = String(text === null || text === undefined ? '' : text)
  const lines = s.split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].replace(/\s+/g, ' ').trim()
    if (t) return t.slice(0, 80)
  }
  return ''
}

export function groupContentFromMessage(text) {
  return String(text === null || text === undefined ? '' : text).slice(0, 4000)
}

export function groupMakeRequestId() {
  try {
    if (typeof crypto !== 'undefined' && crypto && typeof crypto.randomUUID === 'function') return 'req-' + crypto.randomUUID()
  } catch (e) { /* ignore */ }
  return 'req-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12)
}


export function groupInboxTypeKey(type) {
  if (type === 'remote_approval') return 'groupInboxTypeRemote'
  if (type === 'deepseek_needs_user') return 'groupInboxTypeNeedsUser'
  if (type === 'gemini_handoff') return 'groupInboxTypeHandoff'
  return ''
}

export function groupInboxTypeLabel(t, type) {
  const key = groupInboxTypeKey(type)
  return key ? t(key) : String(type || '')
}

export function groupInboxWhere(t, item) {
  const it = item || {}
  if (it.source === 'remote' && !it.groupId) return t('groupInboxWhereRemote')
  const name = typeof it.groupName === 'string' && it.groupName.trim() ? it.groupName.trim() : ''
  if (name) return t('groupInboxWhereGroup', { name: name })
  if (it.groupId) return String(it.groupId)
  return t('groupInboxWhereRemote')
}

export function groupInboxWhen(t, item, nowMs) {
  const it = item || {}
  const now = Number.isFinite(nowMs) ? nowMs : Date.now()
  const exp = typeof it.expiresAt === 'number' ? it.expiresAt : (typeof it.expiresAt === 'string' && it.expiresAt ? Date.parse(it.expiresAt) : NaN)
  if (Number.isFinite(exp)) {
    const left = exp - now
    if (left <= 0) return t('groupInboxExpired')
    const mins = Math.max(1, Math.ceil(left / 60000))
    if (mins <= 1) return t('groupInboxExpiresSoon')
    return t('groupInboxExpiresIn', { n: mins })
  }
  const created = typeof it.createdAt === 'number' ? it.createdAt : (typeof it.createdAt === 'string' && it.createdAt ? Date.parse(it.createdAt) : NaN)
  if (Number.isFinite(created)) {
    const mins = Math.floor((now - created) / 60000)
    if (mins < 1) return t('groupInboxWaitUnderMinute')
    return t('groupInboxWaitMinutes', { n: mins })
  }
  return ''
}

export function groupInboxSummaryOf(t, item) {
  const it = item || {}
  const preview = typeof it.taskPreview === 'string' ? it.taskPreview : ''
  const reason = typeof it.waitReason === 'string' ? it.waitReason : ''
  return reason || preview || groupInboxTypeLabel(t, it.type)
}
