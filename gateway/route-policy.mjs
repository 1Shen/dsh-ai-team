// Pure routing policy shared by the gateway and composer preview.
export function providerDefaultChannel(provider) {
  if (provider === 'deepseek') return 'local'
  if (provider === 'gemini') return 'agy'
  if (provider === 'codex') return 'codex'
  return 'local'
}

export const CHANNEL_CATALOG = Object.freeze({
  local: Object.freeze({ id: 'local', label: 'API', desc: '本机 DSH（API 渠道）' }),
  intranet: Object.freeze({ id: 'intranet', label: 'API · 内网', desc: '内网中继（API 渠道）' }),
  agy: Object.freeze({ id: 'agy', label: 'Antigravity', desc: 'Antigravity 渠道' }),
  codex: Object.freeze({ id: 'codex', label: 'Codex', desc: 'Codex 渠道' }),
  api: Object.freeze({ id: 'api', label: 'API', desc: 'API 渠道' }),
})

export const MEMBER_DEFAULT_NAMES = Object.freeze({
  deepseek: 'DeepSeek', gemini: 'Gemini', codex: 'ChatGPT', ds_intranet: '出差 DS',
})

export const MEMBER_ROUTE_LEGEND = Object.entries(MEMBER_DEFAULT_NAMES)
  .map(([id, name]) => id + '=' + name).join('、')

export function memberDefaultChannel(id, provider = id) {
  return id === 'ds_intranet' ? 'intranet' : providerDefaultChannel(provider)
}

export function channelDisplayName(channel, memberId = '') {
  const code = typeof channel === 'string' ? channel.trim().toLowerCase() : ''
  return CHANNEL_CATALOG[code]?.label || CHANNEL_CATALOG[memberDefaultChannel(memberId)].label
}

export function memberDefaultDisplayName(id) {
  return Object.hasOwn(MEMBER_DEFAULT_NAMES, id) ? MEMBER_DEFAULT_NAMES[id] : String(id || '').trim()
}

export function memberCanonicalName(member) {
  const name = member?.displayName
  return (typeof name === 'string' && name.trim()) || memberDefaultDisplayName(
    typeof member === 'string' ? member : member?.memberId || member?.id)
}

export function providerAllowedChannels(provider) {
  if (provider === 'deepseek') return ['local', 'intranet']
  if (provider === 'gemini') return ['agy']
  if (provider === 'codex') return ['codex']
  return []
}

export function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

export function escapeRe(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export const PROVIDER_MENTION_ALIASES = Object.freeze({
  codex: ['gpt', 'codex', 'ChatGPT'],
})

export function memberMentionAliases(m) {
  const out = []
  const seen = new Set()
  const push = (alias) => {
    if (typeof alias !== 'string') return
    const s = alias.trim()
    if (!s) return
    const key = s.toLowerCase()
    if (seen.has(key)) return
    seen.add(key)
    out.push(s)
  }
  if (!m) return out
  push(m.id)
  push(m.displayName)
  const extra = m.id === 'ds_intranet' ? ['出差DS','出差 DS','内网DS','内网 DS','内网','出差大肥鱼'] : PROVIDER_MENTION_ALIASES[m.provider]
  if (Array.isArray(extra)) for (const alias of extra) push(alias)
  return out
}

export function matchesExplicitLeadMention(textStr, aliases) {
  if (!textStr || !Array.isArray(aliases) || aliases.length === 0) return false
  const alts = aliases.map(escapeRe).join('|')
  if (new RegExp(`^\\s*(?:${alts})\\s*[,，:：]`, 'i').test(textStr)) return true
  if (new RegExp(`^\\s*(?:请|麻烦)?\\s*让\\s*(?:${alts})(?=$|[\\s,，:：]|[^A-Za-z0-9_-])`, 'i').test(textStr)) return true
  return false
}

export function findKeywordHits(textLower, keywords) {
  const hits = []
  if (!Array.isArray(keywords)) return hits
  for (const kw of keywords) {
    if (typeof kw !== 'string') continue
    const k = kw.trim()
    if (!k) continue
    if (textLower.includes(k.toLowerCase())) hits.push(k)
  }
  return hits
}

export function resolveRoute(group, text, override = null) {
  const members = Array.isArray(group?.members) ? group.members.filter(Boolean) : []
  const enabled = members.filter(m => m && m.enabled !== false)
  const byId = new Map(members.map(m => [m.id, m]))
  const enabledById = new Map(enabled.map(m => [m.id, m]))
  const textStr = String(text ?? '')

  const buildChannels = (calledIds) => {
    const channels = {}
    for (const id of calledIds) {
      const m = enabledById.get(id)
      if (!m) continue
      channels[id] = id === 'ds_intranet' ? 'intranet' : m.provider === 'deepseek' ? 'local' : m.defaultChannel || providerDefaultChannel(m.provider)
    }
    return channels
  }

  if (override && isPlainObject(override)) {
    let overrideEffort = null
    if (override.effort !== undefined && override.effort !== null && override.effort !== '') {
      if (typeof override.effort !== 'string') {
        return {
          callMode: 'mention', called: [], channels: {}, intranetNeeded: false,
          routeReason: [], keywords: {}, error: 'INVALID_OVERRIDE',
        }
      }
      const eff = override.effort.trim().toLowerCase()
      if (!['normal','low','medium','high'].includes(eff)) {
        return {
          callMode: 'mention', called: [], channels: {}, intranetNeeded: false,
          routeReason: [], keywords: {}, error: 'INVALID_OVERRIDE',
        }
      }
      overrideEffort = eff
    }
    const reqMembers = Array.isArray(override.members) ? override.members : null
    if (!reqMembers || reqMembers.length === 0) {
      return {
        callMode: 'mention',
        called: [],
        channels: {},
        intranetNeeded: false,
        routeReason: [],
        keywords: {},
        error: 'INVALID_OVERRIDE',
      }
    }
    const unique = []
    for (let id of reqMembers) {
      if (id === 'deepseek' && override.deepseekChannel === 'intranet') id = 'ds_intranet'
      if (typeof id !== 'string' || !enabledById.has(id)) {
        return {
          callMode: 'mention',
          called: [],
          channels: {},
          intranetNeeded: false,
          routeReason: [],
          keywords: {},
          error: 'INVALID_OVERRIDE',
        }
      }
      if (!unique.includes(id)) unique.push(id)
    }
    if (override.deepseekChannel !== undefined) {
      if (override.deepseekChannel !== 'local' && override.deepseekChannel !== 'intranet') {
        return {
          callMode: 'mention',
          called: [],
          channels: {},
          intranetNeeded: false,
          routeReason: [],
          keywords: {},
          error: 'INVALID_OVERRIDE',
        }
      }
    }
    const channels = buildChannels(unique)
    const intranetNeeded = unique.includes('ds_intranet')
    return {
      callMode: intranetNeeded && unique.length === 1 ? 'channel' : 'mention',
      called: unique,
      channels,
      intranetNeeded,
      routeReason: ['用户手动指定本轮成员'],
      keywords: {},
      ...(overrideEffort ? { explicitEffort: overrideEffort } : {}),
    }
  }

  if (enabled.length === 0) {
    return {
      callMode: 'fallback',
      called: [],
      channels: {},
      intranetNeeded: false,
      routeReason: [],
      keywords: {},
      error: 'NO_AVAILABLE_MEMBER',
    }
  }

  const hasAllMention = /(?:^|[\s,，。；;、])@(?:all|全员)(?=$|[\s,，。；;、:!！?？])/i.test(textStr)
  const hasIntranetMention = /(?:^|[\s,，。；;、])@(?:出差\s*ds|内网\s*ds|内网)(?=$|[\s,，。；;、:!！?？]|[^\x00-\x7f])/i.test(textStr)
    || /@(?:出差\s*DS|内网\s*DS)/i.test(textStr)

  const mentionedEnabled = []
  const ignoredMentions = []
  const atMentioned = []
  const leadMentioned = []
  for (const m of members) {
    const aliases = memberMentionAliases(m)
    const atHit = aliases.some(alias => {
      const re = new RegExp(`@${escapeRe(alias)}(?=$|[\\s,，。；;、:!！?？]|[^A-Za-z0-9_-])`, 'i')
      return re.test(textStr)
    })
    const leadHit = m.id !== 'ds_intranet' && !atHit && matchesExplicitLeadMention(textStr, aliases)
    if (atHit || leadHit) {
      if (m.enabled !== false) {
        if (!mentionedEnabled.includes(m.id)) mentionedEnabled.push(m.id)
        if (atHit && !atMentioned.includes(m.id)) atMentioned.push(m.id)
        if (leadHit && !leadMentioned.includes(m.id)) leadMentioned.push(m.id)
      } else {
        ignoredMentions.push(memberCanonicalName(m))
      }
    }
  }

  const routeReason = []
  const keywordsMap = {}

  if (hasAllMention) {
    const called = enabled.map(m => m.id)
    const intranetNeeded = called.includes('ds_intranet')
    const channels = buildChannels(called)
    routeReason.push('显式 @all / @全员')
    if (intranetNeeded) routeReason.push('全员包含出差 DS')
    return { callMode: 'all', called, channels, intranetNeeded, routeReason, keywords: keywordsMap, ignoredMentions }
  }

  if (mentionedEnabled.length > 0 || hasIntranetMention || ignoredMentions.length > 0) {
    const called = mentionedEnabled.slice()
    let intranetNeeded = called.includes('ds_intranet')
    if (hasIntranetMention) {
      if (enabledById.has('ds_intranet')) {
        if (!intranetNeeded) called.unshift('ds_intranet')
        intranetNeeded = true
        routeReason.push('显式 @出差DS / @内网，使用 DeepSeek 内网通道')
      } else {
        ignoredMentions.push('DeepSeek(内网)')
      }
    }
    if (mentionedEnabled.length > 0) {
      if (atMentioned.length > 0) {
        routeReason.push(`显式 @ ${atMentioned.map(id => byId.get(id)?.displayName || id).join('、')}`)
      }
      if (leadMentioned.length > 0) {
        routeReason.push(`显式点名 ${leadMentioned.map(id => byId.get(id)?.displayName || id).join('、')}`)
      }
    }
    if (called.length === 0) {
      return {
        callMode: 'mention',
        called: [],
        channels: {},
        intranetNeeded: false,
        routeReason,
        keywords: keywordsMap,
        ignoredMentions,
        error: 'NO_AVAILABLE_MEMBER',
      }
    }
    const callMode = intranetNeeded && called.length === 1 ? 'channel' : 'mention'
    const channels = buildChannels(called)
    return { callMode, called, channels, intranetNeeded, routeReason, keywords: keywordsMap, ignoredMentions }
  }

  // Only fall back to the relay when it is the sole enabled member.
  const called = enabled.filter(m => m.id !== 'ds_intranet').map(m => m.id)
  const finalCalled = called.length > 0 ? called : enabled.map(m => m.id)
  const intranetNeeded = finalCalled.includes('ds_intranet')
  routeReason.push('未指定成员，全员参与')
  return {
    callMode: 'all_unmentioned',
    called: finalCalled,
    channels: buildChannels(finalCalled),
    intranetNeeded,
    routeReason,
    keywords: keywordsMap,
  }
}
