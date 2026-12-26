import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash, randomBytes } from 'node:crypto'
export function buildTurnCardsFromData({ messages, runs }) {
  messages = messages.filter(m => m.meta?.kind !== 'quota_notice' && (m.channelId || 'group') === 'group')
  const byId = new Map(messages.map(m => [m.id, m]))
  return Object.values(runs).filter(run => !run.quotaOnly).map(run => ({
    turnId: run.id, runId: run.id, modelSummary: null, userText: (byId.get(run.userMessageId)?.text || run.text || '').slice(0, 240),
    members: (run.members || []).map(m => ({ memberId: m.memberId, messageId: messages.find(x => x.runId === run.id && x.memberId === m.memberId)?.id, localSummary: (m.text || '').slice(0, 180) })),
  }))
}
import {
  EMPLOYEES_VERSION, BUILTIN_EMPLOYEE_IDS,
  defaultEmployeeSeed, validateAndNormalizeEmployee, publicEmployee,
  roomMemberFromEmployee, providerDefaultChannel, providerAllowedChannels,
  providerDefaultDisplayName,
} from './employees.mjs'
import { createPersonaStore } from './personas.mjs'

export const MAX_GROUPS = 30
export const MAX_ROOMS = 500
export const MAX_MESSAGES_PER_GROUP = 500
export const MAX_RUNS_PER_GROUP = 30
export function resolveLegacyMemoriesPath(dir) { return path.join(dir, 'memories.json') }
export const MAX_MEMBERS_PER_GROUP = 8
export const MAX_GROUP_NAME_CHARS = 40
export const MAX_USER_TEXT_CHARS = 20_000
export const MAX_MEMBER_PROMPT_CHARS = 4_000
export const MAX_ROLE_NAME_CHARS = 60
export const MAX_KEYWORDS_COUNT = 30
export const MAX_KEYWORD_CHARS = 40
export const DEFAULT_MEMBER_TIMEOUT_SEC = null
export const MIN_MEMBER_TIMEOUT_SEC = 30
export const MAX_MEMBER_TIMEOUT_SEC = 1800
export const MAX_SOURCE_BOT_ID_CHARS = 80

export const GROUP_ID_RE = /^(?:g|r)-[a-z0-9]{4,32}$/
export const ROOM_MODE_RE = /^(?:group|dm:(?:deepseek|gemini|intranet|ds_intranet|codex))$/

/** Stable room id for a native DSH session anchor (never exposes the UUID in filenames). */
export function deriveRoomId(anchorSessionId) {
  const s = typeof anchorSessionId === 'string' ? anchorSessionId : ''
  if (!s) return ''
  return 'r-' + createHash('sha256').update(s, 'utf8').digest('hex').slice(0, 12)
}
export const MEMBER_ID_RE = /^(?:ds_intranet|[a-z][a-z0-9-]{1,30})$/
export const ALLOWED_PROVIDERS = new Set(['deepseek', 'gemini', 'codex'])
export const ALLOWED_APPROVALS = new Set(['local', 'intranet'])
export const DEFAULT_SYNTHESIS = false
export const DEFAULT_SYNTHESIS_EXECUTOR = 'gemini'
export const TEXT_PROVIDER_SET = new Set(['deepseek', 'gemini', 'codex'])

export function allowedChannelsForProvider(provider) {
  const list = providerAllowedChannels(provider)
  if (Array.isArray(list) && list.length > 0) return list
  if (provider === 'codex') return ['codex']
  return Array.isArray(list) ? list : []
}

export function defaultChannelForProvider(provider) {
  const allowed = allowedChannelsForProvider(provider)
  const own = providerDefaultChannel(provider)
  if (allowed.includes(own)) return own
  if (provider === 'codex') return 'codex'
  return own
}

export function defaultDisplayNameForProvider(provider) {
  const own = providerDefaultDisplayName(provider)
  if (provider === 'codex' && (!own || own === '员工')) return 'ChatGPT'
  return own
}

export function isTextCapableMember(m) {
  return !!(m && m.enabled !== false && TEXT_PROVIDER_SET.has(m.provider))
}

export function memberExistsInGroup(g, id) {
  return !!(g && Array.isArray(g.members) && typeof id === 'string' && g.members.some(m => m && m.id === id))
}

export function resolveDefaultExecutorId(g, preferred = 'gemini') {
  const members = Array.isArray(g?.members) ? g.members : []
  if (members.some(m => m && m.id === preferred && isTextCapableMember(m))) return preferred
  const first = members.find(isTextCapableMember)
  return first ? first.id : preferred
}
export const GROUP_INDEX_VERSION = 3

/** Normalize a stored/requested tone mode: only 'casual' is casual, anything else is 'work'. */

export const DEFAULT_INTRANET_KEYWORDS = [
  '内网',
  '内网库',
  '内网服务器',
  '内网数据库',
  '线上环境',
  '测试服',
  '跳板机',
  '发版',
  '部署到内网',
  '远程验证',
  '出差DS',
  '出差 DS',
  '内网DS',
  '内网 DS',
]

export function defaultMembersTemplate() {
  return [
    {
      id: 'deepseek',
      provider: 'deepseek',
      displayName: 'DeepSeek',
      roleName: '架构/编码/调试/评审',
      prompt: '负责系统架构设计、编码实现、调试排错、代码评审、测试验证与逻辑推理。',
      keywords: ['架构', '代码', '实现', '调试', '报错', '评审', '测试', '数学', '推理'],
      defaultCall: false,
      enabled: true,
        defaultChannel: 'local',
      supportedChannels: ['local'], defaultEffort: 'auto',
        assignmentCustom: false,
    },
    { ...roomMemberFromEmployee(defaultEmployeeSeed().find(e => e.id === 'ds_intranet')), assignmentCustom: false },
    {
      id: 'gemini',
      provider: 'gemini',
      displayName: 'Gemini',
      roleName: '规划/调研/设计/整合',
      prompt: '负责任务拆解与规划、资料调研与检索、方案对比评估、UI/UX 与视觉设计、长文档理解、文案润色，以及多模型结果整合与总结。',
      keywords: ['规划', '拆解', '调研', '搜索', '资料', '比较', '评估', '设计', 'UI', 'UX', '视觉', '文案', '翻译', '长文', '图片', '整合', '总结'],
      defaultCall: true,
      enabled: true,
        defaultChannel: 'agy',
        supportedChannels: ['agy'],
        assignmentCustom: false,
    },
    {
      id: 'codex',
      provider: 'codex',
      displayName: 'ChatGPT',
      modelId: 'gpt-6.3-astra',
      roleName: '编码/实现/调试（峰期主力）',
      prompt: '负责编码实现、调试排错与工程交付；在 DeepSeek 峰期且配额充足时作为优先编码主力单人承接，仅在明确要求时参与交叉评审。',
      keywords: ['编码', '实现', '调试', '排错', '工程'],
      defaultCall: false,
      enabled: true,
        defaultChannel: 'codex',
        supportedChannels: ['codex'],
        assignmentCustom: false,
    },
  ]
}

export function resolveGroupDir(config = {}, env = process.env) {
  const expandHome = (p) => {
    const s = String(p || '').trim()
    if (!s) return ''
    if (s === '~') return os.homedir()
    if (s.startsWith('~/') || s.startsWith('~\\')) return path.join(os.homedir(), s.slice(2))
    return s
  }
  const fromCfg = typeof config?.groupDir === 'string' ? expandHome(config.groupDir) : ''
  if (fromCfg) return path.resolve(fromCfg)
  const fromEnv = typeof env?.DSH_EMPLOYEE_CENTER_GROUP_DIR === 'string' ? expandHome(env.DSH_EMPLOYEE_CENTER_GROUP_DIR) : ''
  if (fromEnv) return path.resolve(fromEnv)
  const dshHome = typeof env?.DSH_HOME === 'string' && env.DSH_HOME.trim()
    ? path.resolve(expandHome(env.DSH_HOME))
    : path.join(os.homedir(), '.dsh')
  return path.join(dshHome, 'employee-center')
}

export function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

export function deepClone(v) {
  return v === undefined ? undefined : JSON.parse(JSON.stringify(v))
}

export function makeId(prefix) {
  return `${prefix}-${randomBytes(6).toString('hex')}`
}

export function cleanStringList(list, maxCount, maxChars) {
  if (!Array.isArray(list)) return []
  const seen = new Set()
  const out = []
  for (const item of list) {
    if (typeof item !== 'string') continue
    const s = item.replace(/\s+/g, ' ').trim()
    if (!s || s.length > maxChars) continue
    const key = s.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(s)
    if (out.length >= maxCount) break
  }
  return out
}

export function validateAndNormalizeMembers(rawMembers) {
  if (!Array.isArray(rawMembers) || rawMembers.length === 0) {
    return { ok: false, code: 'INVALID_MEMBERS', message: '成员列表不能为空。' }
  }
  const sourceMembers = rawMembers
  if (sourceMembers.length === 0) {
    return { ok: false, code: 'INVALID_MEMBERS', message: '成员列表中没有受支持的员工。' }
  }
  if (sourceMembers.length > MAX_MEMBERS_PER_GROUP) {
    return { ok: false, code: 'INVALID_MEMBERS', message: `成员数量不能超过 ${MAX_MEMBERS_PER_GROUP} 个。` }
  }
  const seenIds = new Set()
  const out = []
  for (const raw of sourceMembers) {
    if (!isPlainObject(raw)) return { ok: false, code: 'INVALID_MEMBERS', message: '成员格式不正确。' }
    const id = typeof raw.id === 'string' ? raw.id.trim() : ''
    if (!MEMBER_ID_RE.test(id)) {
      return { ok: false, code: 'INVALID_MEMBERS', message: `成员标识 "${id}" 不合法。` }
    }
    if (seenIds.has(id)) {
      return { ok: false, code: 'INVALID_MEMBERS', message: `成员标识 "${id}" 重复。` }
    }
    seenIds.add(id)
    const provider = typeof raw.provider === 'string' ? raw.provider.trim() : ''
    if (!ALLOWED_PROVIDERS.has(provider)) {
      return { ok: false, code: 'INVALID_PROVIDER', message: `暂不支持的模型提供方 "${provider}"。` }
    }
    const displayName = typeof raw.displayName === 'string' && raw.displayName.trim()
      ? raw.displayName.replace(/\s+/g, ' ').trim().slice(0, 40)
      : defaultDisplayNameForProvider(provider)
    const roleName = typeof raw.roleName === 'string'
      ? raw.roleName.replace(/\s+/g, ' ').trim().slice(0, MAX_ROLE_NAME_CHARS)
      : ''
    const prompt = typeof raw.prompt === 'string' ? raw.prompt.trim() : ''
    if (prompt.length > MAX_MEMBER_PROMPT_CHARS) {
      return { ok: false, code: 'INVALID_MEMBERS', message: `成员职责说明超过 ${MAX_MEMBER_PROMPT_CHARS} 字上限。` }
    }
    const keywords = cleanStringList(raw.keywords, MAX_KEYWORDS_COUNT, MAX_KEYWORD_CHARS)
    const allowedChannels = allowedChannelsForProvider(provider)
    let supportedChannels = Array.isArray(raw.supportedChannels)
      ? raw.supportedChannels.filter(c => typeof c === 'string' && allowedChannels.includes(c))
      : allowedChannels.slice()
    if (supportedChannels.length === 0) supportedChannels = allowedChannels.slice()
    supportedChannels = [...new Set(supportedChannels)]
    if (provider !== 'deepseek' && supportedChannels.includes('intranet')) {
      return { ok: false, code: 'INVALID_CHANNEL', message: '仅 DeepSeek 支持内网通道。' }
    }
    let defaultChannel = typeof raw.defaultChannel === 'string' ? raw.defaultChannel.trim() : defaultChannelForProvider(provider)
    if (!supportedChannels.includes(defaultChannel)) {
      if (raw.defaultChannel !== undefined) {
        return { ok: false, code: 'INVALID_CHANNEL', message: `通道 "${raw.defaultChannel}" 与提供方不匹配。` }
      }
      defaultChannel = supportedChannels[0]
    }
    const member = {
      id,
      provider,
      displayName,
      roleName,
      prompt,
      keywords,
      defaultCall: raw.defaultCall === true,
      enabled: raw.enabled !== false,
      defaultChannel, defaultEffort: raw.defaultEffort || ({ deepseek: 'auto', gemini: 'high', codex: 'medium' })[provider],
      supportedChannels,
    }
    if (typeof raw.modelId === 'string' && raw.modelId.trim()) {
      member.modelId = raw.modelId.trim().slice(0, 80)
    }
    if (typeof raw.assignmentCustom === 'boolean') member.assignmentCustom = raw.assignmentCustom
    out.push(member)
  }
  return { ok: true, members: out }
}

export const SENSITIVE_PATTERNS = [
  { name: 'relay-code', re: /\/relay\s+\d{8}\b/i },
  { name: 'private-key', re: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/ },
  { name: 'bearer', re: /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/i },
  { name: 'kv-secret', re: /\b[A-Za-z0-9_]*(?:TOKEN|SECRET|PASSWORD|PASSWD|PWD|API_KEY|APIKEY|ACCESS_KEY|PRIVATE_KEY|AUTHORIZATION)\s*[=:]\s*['"]?[^\s'"]{4,}/i },
  { name: 'known-key-prefix', re: /\b(?:sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{20,}|xox[baprs]-[A-Za-z0-9-]{10,})\b/ },
]

export const CREDENTIAL_NUMBER_PATTERNS = [
  { name: 'cn-mobile', re: /(?<!\d)1[3-9]\d{9}(?!\d)/ },
  { name: 'cn-id-card', re: /(?<![0-9A-Za-z])[1-9]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx](?![0-9A-Za-z])/ },
]

export function isLikelyBankCardNumber(digits) {
  if (typeof digits !== 'string' || !/^\d{16,19}$/.test(digits)) return false
  return new Set(digits).size >= 2
}

export function findBankCardLike(text) {
  const re = /(?<![\d.\-/:])\d{16,19}(?![\d.\-/:])/g
  let m
  while ((m = re.exec(text)) !== null) {
    if (isLikelyBankCardNumber(m[0])) return m[0]
  }
  return null
}

export function detectSensitiveContent(text, activeCodes = []) {
  const s = typeof text === 'string' ? text : ''
  if (!s) return { sensitive: false, reason: null }
  if (Array.isArray(activeCodes) || activeCodes instanceof Set) {
    for (const code of activeCodes) {
      if (typeof code === 'string' && code.length >= 6 && s.includes(code)) {
        return { sensitive: true, reason: 'active-verification-code' }
      }
    }
  }
  for (const p of SENSITIVE_PATTERNS) {
    if (p.re.test(s)) return { sensitive: true, reason: p.name }
  }
  for (const p of CREDENTIAL_NUMBER_PATTERNS) {
    if (p.re.test(s)) return { sensitive: true, reason: p.name }
  }
  if (findBankCardLike(s)) return { sensitive: true, reason: 'bank-card' }
  return { sensitive: false, reason: null }
}

export function redactSensitiveText(text, activeCodes = []) {
  let s = typeof text === 'string' ? text : String(text ?? '')
  if (!s) return ''
  if (Array.isArray(activeCodes) || activeCodes instanceof Set) {
    for (const code of activeCodes) {
      if (typeof code === 'string' && code.length >= 6) {
        s = s.split(code).join('[已脱敏]')
      }
    }
  }
  s = s.replace(/\/relay\s+\d{8}\b/gi, '/relay [已脱敏]')
  s = s.replace(/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z0-9 ]*PRIVATE KEY-----|$)/g, '[已脱敏私钥]')
  s = s.replace(/\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi, 'Bearer [已脱敏]')
  s = s.replace(/(\b[A-Za-z0-9_]*(?:TOKEN|SECRET|PASSWORD|PASSWD|PWD|API_KEY|APIKEY|ACCESS_KEY|PRIVATE_KEY|AUTHORIZATION)\s*[=:]\s*['"]?)[^\s'"]{4,}/gi, '$1[已脱敏]')
  s = s.replace(/\b(?:sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{20,}|xox[baprs]-[A-Za-z0-9-]{10,})\b/g, '[已脱敏]')
  for (const p of CREDENTIAL_NUMBER_PATTERNS) {
    s = s.replace(new RegExp(p.re.source, 'g'), '[已脱敏]')
  }
  s = s.replace(/(?<![\d.\-/:])\d{16,19}(?![\d.\-/:])/g, (m) => (isLikelyBankCardNumber(m) ? '[已脱敏]' : m))
  return s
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
  const members = Array.isArray(group?.members) ? group.members : []
  const enabled = members.filter(m => m && m.enabled !== false)
  const byId = new Map(members.map(m => [m.id, m]))
  const enabledById = new Map(enabled.map(m => [m.id, m]))
  const deepseekMember = enabledById.get('deepseek')
  const textStr = String(text ?? '')
  const textLower = textStr.toLowerCase()
  const intranetHits = findKeywordHits(textLower, group?.intranetKeywords ?? DEFAULT_INTRANET_KEYWORDS)

  const buildChannels = (calledIds, forceDsChannel = null) => {
    const channels = {}
    for (const id of calledIds) {
      const m = enabledById.get(id)
      if (!m) continue
      channels[id] = id === 'ds_intranet' ? 'intranet' : m.provider === 'deepseek' ? 'local' : m.defaultChannel || defaultChannelForProvider(m.provider)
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
    let dsChan = null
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
      dsChan = override.deepseekChannel
    }
    const channels = buildChannels(unique, dsChan)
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
    const leadHit = !atHit && matchesExplicitLeadMention(textStr, aliases)
    if (atHit || leadHit) {
      if (m.enabled !== false) {
        if (!mentionedEnabled.includes(m.id)) mentionedEnabled.push(m.id)
        if (atHit && !atMentioned.includes(m.id)) atMentioned.push(m.id)
        if (leadHit && !leadMentioned.includes(m.id)) leadMentioned.push(m.id)
      } else {
        ignoredMentions.push(m.displayName || m.id)
      }
    }
  }

  const routeReason = []
  const keywordsMap = {}

  if (hasAllMention) {
    const called = enabled.map(m => m.id)
    const intranetNeeded = called.includes('ds_intranet')
    const channels = buildChannels(called, intranetNeeded ? 'intranet' : 'local')
    routeReason.push('显式 @all / @全员')
    if (intranetNeeded) {
      routeReason.push(hasIntranetMention ? '显式指定出差 DS 内网通道' : `命中内网关键词：${intranetHits.join('、')}`)
    }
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
    if (!intranetNeeded && deepseekMember && called.includes(deepseekMember.id) && intranetHits.length > 0) {
    }
    if (!called.some(id => byId.get(id)?.provider === 'deepseek') && intranetHits.length > 0) {
      routeReason.push('检测到内网关键词但未指定 DeepSeek（如需内网执行请 @DeepSeek 或 @出差 DS）')
    }
    const callMode = intranetNeeded && called.length === 1 ? 'channel' : 'mention'
    const channels = buildChannels(called, intranetNeeded ? 'intranet' : 'local')
    return { callMode, called, channels, intranetNeeded, routeReason, keywords: keywordsMap, ignoredMentions }
  }

  const defaults = enabled.filter(m => m.defaultCall === true).map(m => m.id)
  const fallback = defaults.length > 0 ? defaults : [enabled[0].id]
  let intranetNeeded = fallback.includes('ds_intranet')
  if (intranetHits.length > 0 && deepseekMember && fallback.includes(deepseekMember.id)) {
    if (!enabledById.has('ds_intranet')) return { error: 'NO_AVAILABLE_MEMBER', called: [], channels: {} }
    fallback[fallback.indexOf('deepseek')] = 'ds_intranet'
    intranetNeeded = true
    routeReason.push(`命中内网关键词（${intranetHits.slice(0, 4).join('、')}），DeepSeek 走内网通道`)
  }
  routeReason.push(`未点名，由默认成员 ${fallback.map(id => byId.get(id)?.displayName || id).join('、')} 负责`)
  return {
    callMode: 'fallback',
    called: fallback,
    channels: buildChannels(fallback, intranetNeeded ? 'intranet' : 'local'),
    intranetNeeded,
    routeReason,
    keywords: keywordsMap,
  }
}

