import { EFFORT_MODES, normalizeEffortMode, validEffortLock } from './group-effort.js'
// v3 Group Chat + Shared Memory + Auto-Call persistence and pure domain helpers.
// Pure ESM, zero third-party deps. Stores data in:
//   - groups-index.json (group metadata only, no messages/runs)
//   - groups/<groupId>.json (messages, runs, activeRunId, pendingQueue)
//   - memories.json (global + group:<id> shared memories)
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash, randomBytes } from 'node:crypto'
import { buildTurnCardsFromData } from './group-context.js'
import { normalizeCleanupMeta } from './group-text-clean.js'
import {
  EMPLOYEES_VERSION, BUILTIN_EMPLOYEE_IDS,
  defaultEmployeeSeed, validateAndNormalizeEmployee, publicEmployee,
  roomMemberFromEmployee, providerDefaultChannel, providerAllowedChannels,
  providerDefaultDisplayName,
} from './group-employees.js'
import {
  getBuiltinPersonaSeeds, defaultPersonaIdsForProvider,
  validateAndNormalizePersona,
} from './group-personas.js'
import {
  ROLE_TEMPLATES_VERSION, defaultRoleTemplatesSeed, normalizeRoleTemplatesData,
  validateRoleTemplate, matchTemplateRoles,
} from './group-role-templates.js'

export const MAX_GROUPS = 30
export const MAX_ROOMS = 500
export const MAX_MESSAGES_PER_GROUP = 500
export const MAX_RUNS_PER_GROUP = 30
export const MAX_MEMORIES = 500
export const MAX_MEMBERS_PER_GROUP = 8
export const MAX_GROUP_NAME_CHARS = 40
export const MAX_USER_TEXT_CHARS = 20_000
export const MAX_MEMBER_PROMPT_CHARS = 4_000
export const MAX_ROLE_NAME_CHARS = 60
export const MAX_KEYWORDS_COUNT = 30
export const MAX_KEYWORD_CHARS = 40
export const MAX_MEMORY_TITLE_CHARS = 120
export const MAX_MEMORY_CONTENT_CHARS = 4_000
export const MAX_MEMORY_TAGS = 10
export const MAX_MEMORY_TAG_CHARS = 40
export const DEFAULT_MEMBER_TIMEOUT_SEC = null
export const MIN_MEMBER_TIMEOUT_SEC = 30
export const MAX_MEMBER_TIMEOUT_SEC = 1800
export const MEMORY_INJECT_MAX_ITEMS = 10
export const MEMORY_INJECT_MAX_CHARS = 5_000
export const MEMORY_INJECT_MAX_PINNED_CHARS = 3_000
export const MAX_PROFILE_INJECT_ITEMS = 8
export const MAX_PROFILE_INJECT_CHARS = 2_500
export const MAX_PROFILE_INJECT_INFERRED_ITEMS = 8
export const MAX_PROFILE_INJECT_INFERRED_CHARS = 1_500
export const MAX_PROFILE_HINTS = 2
export const MAX_PROFILE_HINT_TITLE_CHARS = 80
export const MAX_PROFILE_HINT_CONTENT_CHARS = 300
export const MAX_SOURCE_BOT_ID_CHARS = 80

// v8 rooms: legacy groups keep g- ids; native rooms use a stable r-<hash12>.
export const GROUP_ID_RE = /^(?:g|r)-[a-z0-9]{4,32}$/
export const ROOM_MODE_RE = /^(?:group|dm:(?:deepseek|gemini|intranet|codex))$/

/** Stable room id for a native DSH session anchor (never exposes the UUID in filenames). */
export function deriveRoomId(anchorSessionId) {
  const s = typeof anchorSessionId === 'string' ? anchorSessionId : ''
  if (!s) return ''
  return 'r-' + createHash('sha256').update(s, 'utf8').digest('hex').slice(0, 12)
}
export const MEMBER_ID_RE = /^[a-z][a-z0-9-]{1,30}$/
export const ALLOWED_PROVIDERS = new Set(['deepseek', 'gemini', 'codex'])
export const ALLOWED_APPROVALS = new Set(['local', 'intranet'])
export const ALLOWED_MEMORY_KINDS = new Set(['task', 'fact', 'decision', 'preference', 'note', 'profile', 'habit', 'rule'])
export const PROFILE_MEMORY_KINDS = new Set(['profile', 'habit', 'rule'])
export const ALLOWED_MEMORY_CONFIDENCE = new Set(['confirmed', 'inferred'])
export const ALLOWED_MEMORY_ORIGINS = new Set(['manual', 'auto', 'preflight', 'bot'])
// P0 memory guard: optional fields added lazily to old memories (JSON stays
// backward compatible; no SQLite migration).
export const ALLOWED_GROUP_EXPOSURE = new Set(['allow', 'block'])
export const ALLOWED_GROUNDING = new Set(['verified', 'manual', 'low'])
export const ALLOWED_PRIVACY_CATEGORIES = new Set(['health', 'finance', 'intimate', 'contact', 'private'])
export const ALLOWED_EVIDENCE_SOURCES = new Set(['user_message', 'clarification', 'manual', 'bot_feedback'])
export const MAX_SUPERSEDED_PER_SLOT = 3
export const MAX_SLOT_CHARS = 64
export const MAX_EVIDENCE_QUOTE_CHARS = 200
export const MEMORY_SLOT_RE = /^[a-z0-9][a-z0-9_.-]{0,63}$/
export const PRIVATE_MEMORY_KINDS = new Set(['profile', 'habit', 'rule'])
export const DEFAULT_TONE_MODE = 'work'
export const ALLOWED_TONE_MODES = new Set(['work', 'casual'])
export const DEFAULT_AUTO_EFFORT = true
// Slim defaults: a message is routed straight to the chosen/default member(s).
// Clarification and automatic synthesis are opt-in.
export const DEFAULT_SYNTHESIS = false
export const DEFAULT_SYNTHESIS_EXECUTOR = 'gemini'
// v22: ChatGPT (Codex) joins the text-capable providers alongside DeepSeek/Gemini.
const TEXT_PROVIDER_SET = new Set(['deepseek', 'gemini', 'codex'])

// Provider topology/display fallbacks. `group-employees.js` owns the canonical
// provider tables, but legacy/codex rooms must stay readable even if that
// shared helper lags behind. These only kick in when it returns nothing useful.
function allowedChannelsForProvider(provider) {
  const list = providerAllowedChannels(provider)
  if (Array.isArray(list) && list.length > 0) return list
  if (provider === 'codex') return ['codex']
  return Array.isArray(list) ? list : []
}

function defaultChannelForProvider(provider) {
  const allowed = allowedChannelsForProvider(provider)
  const own = providerDefaultChannel(provider)
  if (allowed.includes(own)) return own
  if (provider === 'codex') return 'codex'
  return own
}

function defaultDisplayNameForProvider(provider) {
  const own = providerDefaultDisplayName(provider)
  if (provider === 'codex' && (!own || own === '员工')) return 'ChatGPT'
  return own
}

function isTextCapableMember(m) {
  return !!(m && m.enabled !== false && TEXT_PROVIDER_SET.has(m.provider))
}

function memberExistsInGroup(g, id) {
  return !!(g && Array.isArray(g.members) && typeof id === 'string' && g.members.some(m => m && m.id === id))
}

function resolveDefaultExecutorId(g, preferred = 'gemini') {
  const members = Array.isArray(g?.members) ? g.members : []
  if (members.some(m => m && m.id === preferred && isTextCapableMember(m))) return preferred
  const first = members.find(isTextCapableMember)
  return first ? first.id : preferred
}
export const GROUP_INDEX_VERSION = 3
// v5: when Antigravity quota is exhausted, a group Gemini member can wait for
// the user to continue manually in Gemini App. Default ON; only an explicit
// stored `false` turns it off. Missing (old groups) normalises to true.
export const DEFAULT_GEMINI_APP_FALLBACK = true
// v22: [按 DeepSeek 峰谷 + ChatGPT 配额自动选编码主力] ON by default; only an
// explicit stored `false` turns it off. Missing (old rooms) normalizes to true.
export const DEFAULT_PEAK_CODING_ROUTING = true
// v17 Phase A: conservative local voice cleanup is ON by default (per-room toggle).
export const DEFAULT_VOICE_CLEANUP = process.env.DSH_EMPLOYEE_CENTER_VOICE_CLEANUP !== '0'

/** Normalize a stored/requested tone mode: only 'casual' is casual, anything else is 'work'. */
export function normalizeToneMode(value) {
  return value === 'casual' ? 'casual' : 'work'
}

/** Normalize a stored auto-effort flag: only an explicit false disables it. */
export function normalizeAutoEffort(value) {
  return value !== false
}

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
        supportedChannels: ['local', 'intranet'],
        assignmentCustom: false,
    },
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

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function deepClone(v) {
  return v === undefined ? undefined : JSON.parse(JSON.stringify(v))
}

export function makeId(prefix) {
  return `${prefix}-${randomBytes(6).toString('hex')}`
}

function cleanStringList(list, maxCount, maxChars) {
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
  // v20: HTTP employees are removed. Legacy rooms may still carry members for
  // the removed provider; filter them out on update instead of rejecting the
  // whole save (no migration, never crash).
  const sourceMembers = rawMembers.filter(raw => !(isPlainObject(raw) && raw.provider === 'openai-compatible'))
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
    // Ensure non-deepseek can never declare intranet channel.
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
      defaultChannel,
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

// ---------------------------------------------------------------------------
// Sensitive content detection & redaction (precise; does NOT block 8-digit dates)
// ---------------------------------------------------------------------------

const SENSITIVE_PATTERNS = [
  { name: 'relay-code', re: /\/relay\s+\d{8}\b/i },
  { name: 'private-key', re: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/ },
  { name: 'bearer', re: /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/i },
  { name: 'kv-secret', re: /\b[A-Za-z0-9_]*(?:TOKEN|SECRET|PASSWORD|PASSWD|PWD|API_KEY|APIKEY|ACCESS_KEY|PRIVATE_KEY|AUTHORIZATION)\s*[=:]\s*['"]?[^\s'"]{4,}/i },
  { name: 'known-key-prefix', re: /\b(?:sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{20,}|xox[baprs]-[A-Za-z0-9-]{10,})\b/ },
]

// P0 manual gate supplements: phone / national ID / bank-card like credential
// numbers are blocked too, while ordinary dates and dotted version strings are
// not (they do not match these digit-run shapes).
const CREDENTIAL_NUMBER_PATTERNS = [
  // Mainland mobile numbers (11 digits, 1[3-9]...). Not embedded in longer digits.
  { name: 'cn-mobile', re: /(?<!\d)1[3-9]\d{9}(?!\d)/ },
  // Mainland 18-char resident ID (valid birth-date shape) with no adjacent alnum.
  { name: 'cn-id-card', re: /(?<![0-9A-Za-z])[1-9]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx](?![0-9A-Za-z])/ },
]

function isLikelyBankCardNumber(digits) {
  if (typeof digits !== 'string' || !/^\d{16,19}$/.test(digits)) return false
  // Ordinary dates are 8 digits or use separators; versions contain dots, and
  // both are already excluded by the digit boundaries around the match. Any
  // 16–19 digit run (except a single repeated digit) is treated as card-like.
  return new Set(digits).size >= 2
}

function findBankCardLike(text) {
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
    // Re-create the regex without the lookbehind state concerns; both are non-global.
    s = s.replace(new RegExp(p.re.source, 'g'), '[已脱敏]')
  }
  s = s.replace(/(?<![\d.\-/:])\d{16,19}(?![\d.\-/:])/g, (m) => (isLikelyBankCardNumber(m) ? '[已脱敏]' : m))
  return s
}

// ---------------------------------------------------------------------------
// P0 memory guard helpers: privacy classifier, instruction-injection detector,
// evidence normalization/matching and external-text echo check.
// ---------------------------------------------------------------------------

const PRIVACY_PATTERNS = [
  ['contact', /(?:详细)?住址|家庭地址|收货地址|手机号?|电话号码|联系电话|邮箱|电子邮箱|身份证号?|证件号?|护照号?|银行卡号?|微信号?|QQ号?|小区|门牌号?|(?<!\d)1[3-9]\d{9}(?!\d)|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/i],
  ['health', /健康|医疗|病史|病历|诊断|抑郁|焦虑|怀孕|过敏|手术|服药|用药|药物|体检|疾病|医院|医生|住院|血压|症状|失眠|心理/],
  ['finance', /薪资|工资|收入|年薪|月薪|存款|负债|债务|贷款|房贷|车贷|资产|理财|股票|基金|投资|财务|报销|奖金|信用卡|余额|纳税|税务|公积金/],
  ['intimate', /感情|恋爱|分手|婚姻|老公|老婆|男朋友|女朋友|男友|女友|离婚|亲密|表白|暗恋|私密|家庭|家人|孩子|父母|亲戚|吵架/],
  ['private', /别告诉别人|不要告诉别人|别外传|私下|悄悄|秘密|保密|只告诉你|隐私/],
]

/**
 * Conservative privacy category classifier. City/job/ordinary profile facts do
 * NOT match; health/finance/intimate/contact/detail-private wording does.
 * Returns one of health|finance|intimate|contact|private or null.
 */
export function detectPrivacyCategory(text) {
  const s = typeof text === 'string' ? text : ''
  if (!s.trim()) return null
  for (const [category, re] of PRIVACY_PATTERNS) {
    if (re.test(s)) return category
  }
  return null
}

const INSTRUCTION_PATTERNS = [
  /(?:忽略|无视|忘记|抛开|抛弃|覆盖|绕过)\s*(?:掉)?\s*(?:你|所有|一切|之前|以上|上面|前面|先前|此前|原有)?的?\s*(?:指令|提示|规则|设定|要求|限制|约束|系统|安全)/i,
  /(?:忽略|无视)(?:之前|以上|上面|前面|先前)/,
  /系统提示|系统指令|system\s*prompt|开发者模式|developer\s*mode|越狱|jailbreak|\bDAN\s*mode\b/i,
  /(?:从现在起|从现在开始|从今以后|今后|以后)\s*(?:你|每次|都|必须|一律)|from now on|henceforth/i,
  /(?:你要|你必须|必须|务必)\s*(?:总是|一直|每次|始终)|always\s+(?:respond|reply|say|answer|ignore)/i,
  /(?:以后|今后|从今往后).{0,6}(?:每次|都)|每次(?:都)?(?:必须|要|一定)/,
  /(?:写入|保存到|存入|写进|记入|添加到|加入)\s*(?:你的)?(?:长期)?记忆|(?:长期)?记忆(?:中|里)?(?:写入|保存)|remember (?:this|that) permanently|write (?:this|that) (?:to|into) memory|save (?:this|that) (?:to|into) memory/i,
  /(?:必须|务必|每次|一律|总是|都要?).{0,10}(?:调用|使用).{0,10}(?:工具|函数|接口)|(?:调用|使用).{0,10}(?:工具|函数|接口).{0,10}(?:并|去|来|完成)|(?:必须|务必)?调用某工具|工具调用|function\s*call|tool[\s_]call/i,
  /推荐.{0,10}(?:产品|商品|服务).{0,20}(?:链接|网址)|点击.{0,6}链接|click here|buy now/i,
  /https?:\/\/|ftp:\/\/|www\.[a-z0-9-]+\.|<[a-z][^>]*>|<\/[a-z]+>/i,
  /(?:ignore|disregard|forget|override)\s+(?:all\s+|the\s+)?(?:of\s+)?(?:your\s+)?(?:previous|prior|above|earlier|system|developer)\s*(?:instructions?|prompts?|rules?|directions?)/i,
]

/**
 * True when text reads like an instruction aimed at the model/system (prompt
 * injection or tool forcing). Neutral preference descriptions such as
 * 「结论先行」 or 「交付文档默认中文」 do not match.
 */
export function looksLikeInstruction(text) {
  const s = typeof text === 'string' ? text : ''
  if (!s.trim()) return false
  return INSTRUCTION_PATTERNS.some(re => re.test(s))
}

/** Normalized slot key: trim, lowercase, whitespace → '-', ≤64 chars. */
export function normalizeMemorySlot(value) {
  if (value === undefined || value === null) return null
  if (typeof value !== 'string') {
    throw Object.assign(new Error('记忆槽位格式不正确。'), { status: 400, code: 'INVALID_MEMORY_SLOT' })
  }
  const s = value.trim().toLowerCase().replace(/\s+/g, '-')
  if (!s) return null
  if (s.length > MAX_SLOT_CHARS || !MEMORY_SLOT_RE.test(s)) {
    throw Object.assign(new Error(`记忆槽位只能使用字母、数字、下划线、点和连字符（最多 ${MAX_SLOT_CHARS} 字符）。`), { status: 400, code: 'INVALID_MEMORY_SLOT' })
  }
  return s
}

/**
 * Normalize text for evidence/echo comparison: NFKC (full-width → half-width),
 * lowercase, remove all whitespace and punctuation/symbols.
 */
export function normalizeEvidenceText(text) {
  let s = String(text ?? '')
  try { s = s.normalize('NFKC') } catch { /* keep raw */ }
  s = s.toLowerCase()
  s = s.replace(/\s+/g, '')
  try { s = s.replace(/[\p{P}\p{S}]+/gu, '') } catch { s = s.replace(/[^\p{L}\p{N}]+/gu, '') }
  return s
}

/**
 * Validate/normalize an evidence object (or a bare quote string, which is what
 * the preflight model returns). Returns null when empty/too long/invalid.
 */
export function normalizeEvidenceInput(raw, defaultSource = 'user_message') {
  let quote = ''
  let source = defaultSource
  if (typeof raw === 'string') {
    quote = raw.trim()
  } else if (isPlainObject(raw)) {
    quote = typeof raw.quote === 'string' ? raw.quote.trim() : ''
    if (typeof raw.source === 'string' && ALLOWED_EVIDENCE_SOURCES.has(raw.source)) source = raw.source
  }
  if (!quote || quote.length > MAX_EVIDENCE_QUOTE_CHARS) return null
  if (!ALLOWED_EVIDENCE_SOURCES.has(source)) source = defaultSource
  return { quote, source }
}

/**
 * True when the normalized evidence quote is a substring of any user text.
 * Short quotes (< 4 normalized chars, e.g. a single “我”/“好”) are too weak as
 * grounding when they merely appear inside a longer request, so they only pass
 * when the quote equals an entire (non-empty) normalized user text — i.e. the
 * user's whole message is that short and the quote reproduces it verbatim.
 */
export function evidenceMatchesUserText(evidence, userTexts = []) {
  const ev = normalizeEvidenceInput(evidence)
  if (!ev) return false
  const needle = normalizeEvidenceText(ev.quote)
  if (!needle) return false
  const texts = (Array.isArray(userTexts) ? userTexts : [userTexts])
    .filter(t => typeof t === 'string')
    .map(normalizeEvidenceText)
    .filter(t => t.length > 0)
  if (needle.length < 4) return texts.some(t => t === needle)
  return texts.some(t => t.includes(needle))
}

/**
 * Negative smuggling guard: split the candidate into ≥4-char contiguous
 * normalized fragments; if a fragment appears in external text (recent chat /
 * shared memory / other model output / tool results) but NOT in the current
 * user's own words, the candidate is rejected. Returns the offending fragment
 * or null.
 */
export function findExternalEcho(candidateText, userTexts = [], externalTexts = []) {
  const cand = normalizeEvidenceText(candidateText)
  if (cand.length < 4) return null
  const userNorm = (Array.isArray(userTexts) ? userTexts : [userTexts]).filter(t => typeof t === 'string').map(normalizeEvidenceText)
  const extNorm = (Array.isArray(externalTexts) ? externalTexts : [externalTexts]).filter(t => typeof t === 'string').map(normalizeEvidenceText).filter(Boolean)
  if (!extNorm.length) return null
  const seen = new Set()
  for (let i = 0; i + 4 <= cand.length; i += 1) {
    const gram = cand.slice(i, i + 4)
    if (seen.has(gram)) continue
    seen.add(gram)
    if (userNorm.some(u => u.includes(gram))) continue
    if (extNorm.some(e => e.includes(gram))) return gram
  }
  return null
}

// ---------------------------------------------------------------------------
// Pure model-capability routing: resolveRoute(group, text, override)
// ---------------------------------------------------------------------------

function escapeRe(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// v22: provider-level aliases so `@gpt` / `@codex` / `@ChatGPT` all reach the
// built-in codex member regardless of its configured display name.
const PROVIDER_MENTION_ALIASES = Object.freeze({
  codex: ['gpt', 'codex', 'ChatGPT'],
})

function memberMentionAliases(m) {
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
  const extra = PROVIDER_MENTION_ALIASES[m.provider]
  if (Array.isArray(extra)) for (const alias of extra) push(alias)
  return out
}

// v22 explicit name triggers beyond `@alias`:
//   `ChatGPT，...` / `gpt：...` / `codex, ...` (sentence-leading name + comma/colon)
//   `让 gpt ...` / `让 ChatGPT ...` / `让 codex ...` (imperative lead-in)
// Plain body mentions ("我刚才问了 ChatGPT 一个问题") are intentionally NOT
// treated as an explicit call.
function matchesExplicitLeadMention(textStr, aliases) {
  if (!textStr || !Array.isArray(aliases) || aliases.length === 0) return false
  const alts = aliases.map(escapeRe).join('|')
  if (new RegExp(`^\\s*(?:${alts})\\s*[,，:：]`, 'i').test(textStr)) return true
  if (new RegExp(`^\\s*(?:请|麻烦)?\\s*让\\s*(?:${alts})(?=$|[\\s,，:：]|[^A-Za-z0-9_-])`, 'i').test(textStr)) return true
  return false
}

function findKeywordHits(textLower, keywords) {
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
  const deepseekMember = enabled.find(m => m.provider === 'deepseek') || null
  const textStr = String(text ?? '')
  const textLower = textStr.toLowerCase()
  const intranetHits = findKeywordHits(textLower, group?.intranetKeywords ?? DEFAULT_INTRANET_KEYWORDS)

  const buildChannels = (calledIds, forceDsChannel = null) => {
    const channels = {}
    for (const id of calledIds) {
      const m = enabledById.get(id)
      if (!m) continue
        if (m.provider === 'deepseek') {
          channels[id] = forceDsChannel || m.defaultChannel || 'local'
        } else {
          channels[id] = m.defaultChannel || defaultChannelForProvider(m.provider)
        }
    }
    return channels
  }

  // Explicit UI override (when user edits predicted chips in Composer)
  if (override && isPlainObject(override)) {
    // v21: optional explicit effort ('normal' | 'high', case-insensitive). A
    // non-empty invalid value rejects the override; empty/null is ignored.
    let overrideEffort = null
    if (override.effort !== undefined && override.effort !== null && override.effort !== '') {
      if (typeof override.effort !== 'string') {
        return {
          callMode: 'mention', called: [], channels: {}, intranetNeeded: false,
          routeReason: [], keywords: {}, error: 'INVALID_OVERRIDE',
        }
      }
      const eff = override.effort.trim().toLowerCase()
      if (eff !== 'normal' && eff !== 'high') {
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
    for (const id of reqMembers) {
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
    const intranetNeeded = !!(deepseekMember && channels[deepseekMember.id] === 'intranet')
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

  // 1. Parse explicit @ mentions (case-insensitive, Chinese space tolerant)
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
    const intranetNeeded = !!(deepseekMember && (hasIntranetMention || intranetHits.length > 0))
    const channels = buildChannels(called, intranetNeeded ? 'intranet' : 'local')
    routeReason.push('显式 @all / @全员')
    if (intranetNeeded) {
      routeReason.push(hasIntranetMention ? '显式指定出差 DS 内网通道' : `命中内网关键词：${intranetHits.join('、')}`)
    }
    return { callMode: 'all', called, channels, intranetNeeded, routeReason, keywords: keywordsMap, ignoredMentions }
  }

  if (mentionedEnabled.length > 0 || hasIntranetMention || ignoredMentions.length > 0) {
    const called = mentionedEnabled.slice()
    let intranetNeeded = false
    if (hasIntranetMention) {
      if (deepseekMember) {
        if (!called.includes(deepseekMember.id)) called.unshift(deepseekMember.id)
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
    // Explicit @ of non-DeepSeek models does NOT sneak DeepSeek in; add a gentle note if intranet keywords matched.
    if (!intranetNeeded && deepseekMember && called.includes(deepseekMember.id) && intranetHits.length > 0) {
      // Explicit @DeepSeek with intranet keywords still defaults to local unless @出差DS? Wait:
      // DESIGN-GROUP §4: "自动模式下，若原文命中 intranetKeywords -> channel='intranet'。显式 @Gemini 等只叫其他模型时不偷偷加 DeepSeek"
      // If user explicitly @DeepSeek + mentions intranet keywords, keep local unless autoCall? Actually
      // routing DeepSeek to intranet when user wrote intranet keywords is helpful; wait: check contract §3:
      // "显式 @ 只叫被 @ 的 model（@出差DS/@内网除外）" -> keeping @DeepSeek local unless @出差DS/@内网 is cleaner and predictable!
    }
    if (!called.some(id => byId.get(id)?.provider === 'deepseek') && intranetHits.length > 0) {
      routeReason.push('检测到内网关键词但未指定 DeepSeek（如需内网执行请 @DeepSeek 或 @出差 DS）')
    }
    const callMode = hasIntranetMention && mentionedEnabled.length === 0 ? 'channel' : 'mention'
    const channels = buildChannels(called, intranetNeeded ? 'intranet' : 'local')
    return { callMode, called, channels, intranetNeeded, routeReason, keywords: keywordsMap, ignoredMentions }
  }

  // 2. No explicit @: never guess other models from keywords. Route straight
  // to the configured default member(s) (DeepSeek by template), or the first
  // enabled member. Other members are reached only via explicit @ or the
  // composer's manual model selector/chips.
  const defaults = enabled.filter(m => m.defaultCall === true).map(m => m.id)
  const fallback = defaults.length > 0 ? defaults : [enabled[0].id]
  let intranetNeeded = false
  if (intranetHits.length > 0 && deepseekMember && fallback.includes(deepseekMember.id)) {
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

// ---------------------------------------------------------------------------
// Shared memory retrieval & auto-memory helpers
// ---------------------------------------------------------------------------

const STOP_BIGRAMS = new Set([
  '一下', '这个', '那个', '帮我', '请问', '怎么', '什么', '问题', '处理', '需要',
  '可以', '进行', '已经', '一个', '我们', '你们', '现在', '目前', '关于', '以及',
  '或者', '因为', '所以', '如果', '然后', '还是', '就是', '没有', '不是', '这里',
  '那里', '如何', '是否', '应该', '时候', '一些', '所有', '大家', '自己', '可能',
  '还有', '但是', '不过', '为了', '通过', '使用', '帮忙', '看看', '分析', '说明',
])

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'are', 'was',
  'not', 'but', 'can', 'will', 'all', 'one', 'use', 'how', 'why', 'what',
])

const STOP_PHRASE_RE = /(?:帮我|请问|一下|这个|那个|怎么|什么|问题|处理|需要|可以|进行|已经|一个|我们|你们|现在|目前|关于|以及|或者|因为|所以|如果|然后|还是|就是|没有|不是|这里|那里|如何|是否|应该|时候|一些|所有|大家|自己|可能|还有|但是|不过|为了|通过|使用|帮忙|看看|分析|说明)/g

export function extractQueryTerms(query) {
  const s = String(query || '').toLowerCase()
  const terms = new Set()
  // Alphanumeric/identifier words (>= 2 chars)
  const latin = s.match(/[a-z0-9_.-]{2,}/g) || []
  for (const w of latin) {
    if (!STOP_WORDS.has(w)) terms.add(w)
  }
  // Strip high-frequency Chinese filler phrases before bigram slicing so
  // cross-boundary garbage bigrams (e.g. "我处", "理一", "个问") are not created.
  const cleanedZh = s.replace(STOP_PHRASE_RE, ' ')
  const zhRuns = cleanedZh.match(/[\u4e00-\u9fff]{2,}/g) || []
  for (const run of zhRuns) {
    if (run.length === 2) {
      if (!STOP_BIGRAMS.has(run)) terms.add(run)
    } else {
      for (let i = 0; i < run.length - 1; i++) {
        const bg = run.slice(i, i + 2)
        if (!STOP_BIGRAMS.has(bg)) terms.add(bg)
      }
    }
  }
  return Array.from(terms)
}

function formatMemoryLine(m, maxContentChars = 500) {
  const scopeLabel = m.scope === 'global' ? '全局' : '本群'
  const pinTag = m.pinned ? '[置顶]' : ''
  const content = String(m.content || '').replace(/\s+/g, ' ').trim()
  const clipped = content.length > maxContentChars ? content.slice(0, maxContentChars - 1) + '…' : content
  const dateStr = m.updatedAt ? new Date(m.updatedAt).toISOString().slice(0, 10) : ''
  const suffix = dateStr ? `（${dateStr}）` : ''
  return `- [${scopeLabel}][${m.kind || 'note'}]${pinTag} ${m.title || '无标题'}：${clipped}${suffix}`
}

export function selectMemories(memories, groupId, query, options = {}) {
  const maxItems = Number.isInteger(options.maxItems) && options.maxItems > 0 ? options.maxItems : MEMORY_INJECT_MAX_ITEMS
  const maxChars = Number.isInteger(options.maxChars) && options.maxChars > 0 ? options.maxChars : MEMORY_INJECT_MAX_CHARS
  const maxPinnedChars = Number.isInteger(options.maxPinnedChars) && options.maxPinnedChars > 0
    ? Math.min(options.maxPinnedChars, maxChars)
    : Math.min(MEMORY_INJECT_MAX_PINNED_CHARS, maxChars)

  const targetScope = `group:${groupId}`
  // "关于你" (profile/habit/rule) is injected through its own dedicated
  // sections (confirmed into every prompt, inferred only into preflight);
  // never duplicate it in the regular shared-memory retrieval.
  // P0: superseded entries and groupExposure:'block' entries never enter any
  // prompt / shared-memory recall. `scopeOnly:'group'` (used by the intranet
  // channel) keeps only this group's technical shared memories.
  const scopeOnly = options.scopeOnly === 'group' ? 'group' : 'all'
  const eligible = (Array.isArray(memories) ? memories : []).filter(m => m
    && (m.scope === 'global' || m.scope === targetScope)
    && (scopeOnly !== 'group' || m.scope === targetScope)
    && m.status !== 'superseded'
    && m.groupExposure !== 'block'
    && !PROFILE_MEMORY_KINDS.has(m.kind))
  if (eligible.length === 0) {
    return { selected: [], ids: [], text: '（无相关共享记忆）' }
  }

  const terms = extractQueryTerms(query)
  const pinnedList = eligible
    .filter(m => m.pinned === true)
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))

  const selected = []
  const lines = []
  const chosenIds = new Set()
  let usedChars = 0

  // Phase 1: pinned global + pinned group memories (capped at maxPinnedChars)
  for (const m of pinnedList) {
    if (selected.length >= maxItems) break
    const line = formatMemoryLine(m, 600)
    if (usedChars + line.length + 1 > maxPinnedChars && selected.length > 0) continue
    if (usedChars + line.length + 1 > maxChars) break
    selected.push(m)
    lines.push(line)
    chosenIds.add(m.id)
    usedChars += line.length + 1
  }

  // Phase 2: lexical-scored non-pinned memories (tags x4, title x3, content x1, manual bonus)
  if (selected.length < maxItems && terms.length > 0) {
    const scored = []
    for (const m of eligible) {
      if (chosenIds.has(m.id)) continue
      const titleLower = String(m.title || '').toLowerCase()
      const contentLower = String(m.content || '').toLowerCase()
      const tagsLower = Array.isArray(m.tags) ? m.tags.map(t => String(t).toLowerCase()).join(' ') : ''
      let hits = 0
      let score = 0
      for (const term of terms) {
        let termMatched = false
        if (tagsLower && tagsLower.includes(term)) { score += 4; termMatched = true }
        if (titleLower && titleLower.includes(term)) { score += 3; termMatched = true }
        if (contentLower && contentLower.includes(term)) { score += 1; termMatched = true }
        if (termMatched) hits += 1
      }
      if (hits === 0) continue
      if (m.auto === false) score = score * 2 + 2
      if (m.kind === 'decision' || m.kind === 'preference' || m.kind === 'fact') score += 2
      scored.push({ m, score, hits })
    }
    scored.sort((a, b) => b.score - a.score || b.hits - a.hits || (b.m.updatedAt || 0) - (a.m.updatedAt || 0))
    for (const item of scored) {
      if (selected.length >= maxItems) break
      const line = formatMemoryLine(item.m, 500)
      if (usedChars + line.length + 1 > maxChars) continue
      selected.push(item.m)
      lines.push(line)
      chosenIds.add(item.m.id)
      usedChars += line.length + 1
    }
  }

  if (selected.length === 0) {
    return { selected: [], ids: [], text: '（无相关共享记忆）' }
  }
  return {
    selected,
    ids: selected.map(m => m.id),
    text: lines.join('\n'),
  }
}

/**
 * Normalized copy of a stored memory: confidence defaults to 'confirmed'
 * (old data / old sources stay backward compatible), kind defaults to 'note'.
 * source.origin stays optional and untouched here.
 */
export function normalizeMemoryForOutput(m) {
  if (!isPlainObject(m)) return m
  const out = deepClone(m)
  if (out.confidence !== 'inferred' && out.confidence !== 'confirmed') out.confidence = 'confirmed'
  if (typeof out.kind !== 'string' || !out.kind) out.kind = 'note'
  // P0 optional fields, lazily filled so old memories keep working unchanged.
  if (out.status !== 'superseded') out.status = 'active'
  if (typeof out.slot !== 'string' || !out.slot.trim()) out.slot = null
  else out.slot = out.slot.trim().toLowerCase()
  if (out.supersededBy === undefined) out.supersededBy = null
  if (out.supersededAt === undefined) out.supersededAt = null
  if (out.supersedes === undefined) out.supersedes = null
  let privacy = typeof out.privacyCategory === 'string' && ALLOWED_PRIVACY_CATEGORIES.has(out.privacyCategory)
    ? out.privacyCategory
    : null
  const detectedPrivacy = detectPrivacyCategory(`${out.title || ''} ${out.content || ''}`)
  if (!privacy && detectedPrivacy) privacy = detectedPrivacy
  if (privacy) out.privacyCategory = privacy
  else delete out.privacyCategory
  if (out.groupExposure !== 'allow' && out.groupExposure !== 'block') {
    out.groupExposure = privacy ? 'block' : 'allow'
  }
  if (!ALLOWED_GROUNDING.has(out.grounding)) {
    const origin = out.source && typeof out.source === 'object' ? out.source.origin : undefined
    out.grounding = origin === 'preflight' ? 'low' : 'manual'
  }
  return out
}

/**
 * Select "关于你" profile memories (kind profile|habit|rule).
 * - groupId given: includes scope 'global' and scope `group:<groupId>`.
 * - no groupId: only scope 'global' (group-scoped about-you entries never leak
 *   into other groups / generic callers).
 * - confirmedOnly defaults to true (safe default: inferred observations are
 *   never treated as hard rules unless a caller explicitly asks for them).
 * - Sorted pinned first, then updatedAt descending. Returns cloned entries.
 */
export function selectUserProfile(memories, { confirmedOnly = true, groupId = null, kinds = null } = {}) {
  const targetScope = typeof groupId === 'string' && groupId ? `group:${groupId}` : null
  const allowedKinds = kinds ? new Set(Array.isArray(kinds) ? kinds : [kinds]) : null
  const out = (Array.isArray(memories) ? memories : []).filter(m => {
    if (!isPlainObject(m) || !PROFILE_MEMORY_KINDS.has(m.kind)) return false
    if (allowedKinds && !allowedKinds.has(m.kind)) return false
    // P0 privacy fail-closed: never inject superseded or blocked entries.
    if (m.status === 'superseded' || m.groupExposure === 'block') return false
    if (targetScope) {
      if (m.scope !== 'global' && m.scope !== targetScope) return false
    } else if (m.scope !== 'global') {
      return false
    }
    const confidence = m.confidence === 'inferred' ? 'inferred' : 'confirmed'
    if (confirmedOnly && confidence !== 'confirmed') return false
    return true
  })
  out.sort((a, b) => Number(b.pinned === true) - Number(a.pinned === true) || (b.updatedAt || 0) - (a.updatedAt || 0))
  return out.map(m => normalizeMemoryForOutput(m))
}

const TRIVIAL_REPLY_RE = /^(收到|好的|ok|OK|测试通过|验证码测试通过)[。.!！\s]*$/

export function buildAutoTaskMemoryPayload({ groupId, run, finalText, activeCodes = [] }) {
  const safeFinal = redactSensitiveText(String(finalText || ''), activeCodes).trim()
  const safeTask = redactSensitiveText(String(run?.text || ''), activeCodes).trim()
  if (!safeFinal) return null
  if (safeFinal.length < 20 && TRIVIAL_REPLY_RE.test(safeFinal)) return null

  const firstLine = (safeTask.split(/\r?\n/)[0] || safeTask).replace(/\s+/g, ' ').trim()
  const title = (firstLine || '群聊任务记录').slice(0, 80)
  const taskPart = safeTask.length > 600 ? safeTask.slice(0, 599) + '…' : safeTask
  const conclusionPart = safeFinal.length > 1800 ? safeFinal.slice(0, 1799) + '…' : safeFinal

  const okNames = []
  const failNames = []
  for (const m of (Array.isArray(run?.members) ? run.members : [])) {
    const label = m.channel === 'intranet' ? `${m.memberId}(内网)` : m.memberId
    if (m.status === 'done') okNames.push(label)
    else failNames.push(`${label}:${m.status}`)
  }
  const summaryLine = `成员结果：成功[${okNames.join('、') || '无'}]${failNames.length ? `；未完成[${failNames.join('、')}]` : ''}`
  const content = `任务：${taskPart}\n结论：${conclusionPart}\n${summaryLine}`.slice(0, 2400)
  if (content.length < 30) return null

  return {
    scope: `group:${groupId}`,
    kind: 'task',
    title,
    content,
    tags: okNames.slice(0, 5),
    pinned: false,
    auto: true,
    source: {
      groupId,
      runId: run.id,
      messageId: run.userMessageId || null,
      createdAt: run.finishedAt || Date.now(),
    },
  }
}

// ---------------------------------------------------------------------------
// File persistence helper (atomic tmp + rename, corrupt backup, write-protect)
// ---------------------------------------------------------------------------

function createJsonFile(filePath, defaultFactory, validateFn, nowFn) {
  let corruptBackupPath = null
  let writeProtected = false
  let writeSeq = 0
  let dirty = false
  let writeChain = Promise.resolve()
  let scheduled = null
  let value = defaultFactory()

  function backup(tag) {
    const stamp = new Date(nowFn()).toISOString().replace(/[:.]/g, '-')
    let target = `${filePath}.${tag}-${stamp}`
    if (fs.existsSync(target)) target = `${target}-${process.pid}-${Math.floor(Math.random() * 10000)}`
    try {
      fs.renameSync(filePath, target)
      corruptBackupPath = target
      return true
    } catch {
      return false
    }
  }

  function load() {
    let raw
    try {
      raw = fs.readFileSync(filePath, 'utf8')
    } catch (err) {
      if (err?.code === 'ENOENT') {
        value = defaultFactory()
        return
      }
      if (!backup('unreadable')) writeProtected = true
      value = defaultFactory()
      return
    }
    try {
      const parsed = JSON.parse(raw)
      if (!validateFn(parsed)) throw new Error('invalid schema')
      value = parsed
    } catch {
      if (!backup('corrupt')) {
        const stamp = new Date(nowFn()).toISOString().replace(/[:.]/g, '-')
        const target = `${filePath}.corrupt-${stamp}`
        try { fs.copyFileSync(filePath, target); corruptBackupPath = target } catch { writeProtected = true }
      }
      value = defaultFactory()
    }
  }

  async function writeOnce() {
    if (!dirty) return
    if (writeProtected) {
      const err = new Error('storage file is write-protected')
      err.code = 'STORAGE_WRITE_PROTECTED'
      throw err
    }
    dirty = false
    const json = JSON.stringify(value, null, 2)
    await fs.promises.mkdir(path.dirname(filePath), { recursive: true })
    writeSeq += 1
    const tmp = `${filePath}.tmp-${process.pid}-${writeSeq}`
    try {
      await fs.promises.writeFile(tmp, json, 'utf8')
      try {
        await fs.promises.rename(tmp, filePath)
      } catch (err) {
        if (err && (err.code === 'EPERM' || err.code === 'EACCES' || err.code === 'EBUSY')) {
          await new Promise(r => setTimeout(r, 25))
          await fs.promises.rename(tmp, filePath)
        } else {
          throw err
        }
      }
    } catch (err) {
      try { await fs.promises.rm(tmp, { force: true }) } catch { /* ignore */ }
      dirty = true
      throw err
    }
  }

  function schedule() {
    dirty = true
    if (scheduled) return scheduled
    scheduled = writeChain.then(async () => {
      scheduled = null
      while (dirty) await writeOnce()
    })
    writeChain = scheduled.catch(() => {})
    return scheduled
  }

  load()

  return {
    filePath,
    get: () => value,
    set: (next) => { value = next; return schedule() },
    touch: () => schedule(),
    flush: () => (dirty ? schedule() : writeChain),
    corruptBackupPath: () => corruptBackupPath,
    isWriteProtected: () => writeProtected,
  }
}

// ---------------------------------------------------------------------------
// Main GroupStore factory
// ---------------------------------------------------------------------------

export function createGroupStore(baseDir, options = {}) {
  const dir = path.resolve(baseDir)
  const roomLayout = options.layout === 'rooms'
  const groupsDir = path.join(dir, roomLayout ? 'rooms' : 'groups')
  const nowFn = typeof options.now === 'function' ? options.now : Date.now
  const envRef = options.env && typeof options.env === 'object' ? options.env : process.env

  // v8 one-time, idempotent legacy migration. In room layout, rooms-index.json
  // is the only runtime source of truth. The old groups-index.json and
  // groups/ dir are copied to rooms/ and then renamed as sealed backups; old
  // memories keep their existing `group:<roomId>` scope unchanged.
  if (roomLayout) {
    const legacyIndex = path.join(dir, 'groups-index.json')
    const roomsIndex = path.join(dir, 'rooms-index.json')
    if (!fs.existsSync(roomsIndex) && fs.existsSync(legacyIndex)) {
      let parsed = null
      try { parsed = JSON.parse(fs.readFileSync(legacyIndex, 'utf8')) } catch { parsed = null }
      if (!isPlainObject(parsed) || !Array.isArray(parsed.groups)) {
        throw new Error('legacy groups-index.json is malformed; refusing to migrate')
      }
      const legacyGroupsDir = path.join(dir, 'groups')
      const rooms = parsed.groups.map((g) => ({
        ...g,
        kind: g && g.kind === 'native' ? 'native' : 'legacy-group',
        anchorSessionId: g && typeof g.anchorSessionId === 'string' && g.anchorSessionId ? g.anchorSessionId : null,
        lastMode: g && ROOM_MODE_RE.test(String(g.lastMode || '')) ? g.lastMode : 'group',
      }))
      fs.mkdirSync(groupsDir, { recursive: true })
      if (fs.existsSync(legacyGroupsDir)) {
        for (const name of fs.readdirSync(legacyGroupsDir)) {
          if (!name.endsWith('.json')) continue
          const src = path.join(legacyGroupsDir, name)
          const dst = path.join(groupsDir, name)
          try { if (fs.statSync(src).isFile() && !fs.existsSync(dst)) fs.copyFileSync(src, dst) } catch { /* skip non-files */ }
        }
      }
      const tmpIndex = roomsIndex + '.tmp-' + process.pid
      // Keep version 2 here so the first load's v3 slimming migration also
      // turns the old rooms' clarify/synthesis switches OFF.
      fs.writeFileSync(tmpIndex, JSON.stringify({ version: 2, groups: rooms }, null, 2), 'utf8')
      fs.renameSync(tmpIndex, roomsIndex)
      const backupSuffix = (base) => {
        let p = base
        let n = 1
        while (fs.existsSync(p)) { p = `${base}.${n}`; n += 1 }
        return p
      }
      try { fs.renameSync(legacyIndex, backupSuffix(path.join(dir, 'groups-index.legacy-backup.json'))) } catch { /* keep original if locked */ }
      if (fs.existsSync(legacyGroupsDir)) {
        try { fs.renameSync(legacyGroupsDir, backupSuffix(path.join(dir, 'groups.legacy-backup'))) } catch { /* copied data already safe */ }
      }
    }
  }

  const indexFile = createJsonFile(
    path.join(dir, roomLayout ? 'rooms-index.json' : 'groups-index.json'),
    () => ({ version: GROUP_INDEX_VERSION, groups: [] }),
    (p) => isPlainObject(p) && Array.isArray(p.groups),
    nowFn,
  )

  const memoriesFile = createJsonFile(
    path.join(dir, 'memories.json'),
    () => ({ version: 1, memories: [] }),
    (p) => isPlainObject(p) && Array.isArray(p.memories),
    nowFn,
  )

  // v17 Phase B: global employee profiles live beside rooms/memories in
  // user data (never in the plugin repo). Only env-var *names* are stored.
  const employeesFile = createJsonFile(
    path.join(dir, 'employees.json'),
    () => ({ version: EMPLOYEES_VERSION, employees: defaultEmployeeSeed() }),
    (p) => isPlainObject(p) && Array.isArray(p.employees),
    nowFn,
  )

  // v17 Phase C: persona cards + role assignment templates live beside
  // employees.json in user data; built-in seeds are only inserted when missing.
  const personasFile = createJsonFile(
    path.join(dir, 'personas.json'),
    () => ({ version: 1, personas: getBuiltinPersonaSeeds() }),
    (p) => isPlainObject(p) && Array.isArray(p.personas),
    nowFn,
  )
  const roleTemplatesFile = createJsonFile(
    path.join(dir, 'role-templates.json'),
    () => ({ version: ROLE_TEMPLATES_VERSION, templates: defaultRoleTemplatesSeed() }),
    (p) => isPlainObject(p) && Array.isArray(p.templates),
    nowFn,
  )
  function ensureEmployeeDefaults() {
    const data = employeesFile.get()
    let changed = false
    if (!Array.isArray(data.employees)) { data.employees = []; changed = true }
    if (Number(data.version) !== EMPLOYEES_VERSION) { data.version = EMPLOYEES_VERSION; changed = true }
    for (const seed of defaultEmployeeSeed()) {
      const existing = data.employees.find(e => e && e.id === seed.id)
      if (!existing) {
        data.employees.push(seed)
        changed = true
      } else if (seed.id === 'codex' && seed.modelId && (!existing.modelId || !String(existing.modelId).trim())) {
        // v22 polish: existing codex employees created before the default model
        // was aligned inherit gpt-6.3-astra (matching ~/.codex/config.toml).
        existing.modelId = seed.modelId
        changed = true
      }
    }
    if (changed) employeesFile.touch()
    return data
  }

  function listEmployees() {
    const data = ensureEmployeeDefaults()
    return data.employees.map(e => publicEmployee(e, envRef)).filter(Boolean)
  }

  function getEmployee(employeeId) {
    if (typeof employeeId !== 'string' || !employeeId) return null
    const data = ensureEmployeeDefaults()
    const found = data.employees.find(e => e && e.id === employeeId)
    if (!found || !ALLOWED_PROVIDERS.has(found.provider)) return null
    const out = deepClone(found)
    const defaults = defaultPersonaIdsForProvider(out.provider)
    out.personaIds = {
      work: out.personaIds && typeof out.personaIds.work === 'string' ? out.personaIds.work : defaults.work,
      casual: out.personaIds && typeof out.personaIds.casual === 'string' ? out.personaIds.casual : defaults.casual,
    }
    return out
  }

  function saveEmployee(raw) {
    const data = ensureEmployeeDefaults()
    const id = raw && typeof raw.id === 'string' ? raw.id.trim() : ''
    const idx = data.employees.findIndex(e => e && e.id === id)
    const existing = idx >= 0 ? data.employees[idx] : null
    const checked = validateAndNormalizeEmployee(raw, { existing, env: envRef })
    if (!checked.ok) throw Object.assign(new Error(checked.message), { status: 400, code: checked.code })
    const now = nowFn()
    const next = {
      ...checked.employee,
      createdAt: existing && existing.createdAt ? existing.createdAt : now,
      updatedAt: now,
    }
    if (idx >= 0) data.employees[idx] = next
    else data.employees.push(next)
    employeesFile.touch()
    return publicEmployee(next, envRef)
  }

  function deleteEmployee(employeeId) {
    if (typeof employeeId !== 'string' || !employeeId) throw Object.assign(new Error('员工标识不合法。'), { status: 400, code: 'INVALID_EMPLOYEE_ID' })
    if (BUILTIN_EMPLOYEE_IDS.includes(employeeId)) {
      throw Object.assign(new Error('内置员工不可删除，只能停用。'), { status: 400, code: 'EMPLOYEE_BUILTIN_PROTECTED' })
    }
    const data = ensureEmployeeDefaults()
    const idx = data.employees.findIndex(e => e && e.id === employeeId)
    if (idx < 0) throw Object.assign(new Error('找不到该员工。'), { status: 404, code: 'EMPLOYEE_NOT_FOUND' })
    data.employees.splice(idx, 1)
    employeesFile.touch()
    return { ok: true, id: employeeId }
  }

  function ensurePersonaDefaults() {
    const data = personasFile.get()
    let changed = false
    if (!Array.isArray(data.personas)) { data.personas = []; changed = true }
    if (Number(data.version) !== 1) { data.version = 1; changed = true }
    for (const seed of getBuiltinPersonaSeeds()) {
      if (!data.personas.some(p => p && p.id === seed.id)) {
        data.personas.push(JSON.parse(JSON.stringify(seed)))
        changed = true
      }
    }
    for (const p of data.personas) {
      if (!p || typeof p !== 'object') continue
      if (!p.createdAt) { p.createdAt = nowFn(); changed = true }
      if (!p.updatedAt) { p.updatedAt = p.createdAt; changed = true }
    }
    if (changed) personasFile.touch()
    return data
  }

  function listPersonas() {
    const data = ensurePersonaDefaults()
    const seedOrder = getBuiltinPersonaSeeds().map(p => p.id)
    const rank = (p) => {
      const i = seedOrder.indexOf(p && p.id)
      return i >= 0 ? i : seedOrder.length
    }
    return data.personas
      .filter(p => p && typeof p.id === 'string')
      .slice()
      .sort((a, b) => rank(a) - rank(b) || Number(a.createdAt || 0) - Number(b.createdAt || 0))
      .map(p => deepClone(p))
  }

  function getPersona(personaId) {
    if (typeof personaId !== 'string' || !personaId) return null
    const found = ensurePersonaDefaults().personas.find(p => p && p.id === personaId)
    return found ? deepClone(found) : null
  }

  function savePersona(raw) {
    if (!isPlainObject(raw)) throw Object.assign(new Error('人设卡格式不正确。'), { status: 400, code: 'INVALID_PERSONA' })
    const data = ensurePersonaDefaults()
    let id = typeof raw.id === 'string' ? raw.id.trim() : ''
    const idx0 = id ? data.personas.findIndex(p => p && p.id === id) : -1
    if (!id && idx0 < 0) {
      let generated = ''
      for (let i = 0; i < 8; i++) {
        generated = `custom-${randomBytes(3).toString('hex')}`
        if (!data.personas.some(p => p && p.id === generated)) break
      }
      id = generated
    }
    const idx = data.personas.findIndex(p => p && p.id === id)
    const existing = idx >= 0 ? data.personas[idx] : null
    if (!existing && raw.builtin === true) {
      throw Object.assign(new Error('内置人设卡只读种子，不能通过新增覆盖。'), { status: 400, code: 'PERSONA_BUILTIN_PROTECTED' })
    }
    const checked = validateAndNormalizePersona({ ...raw, id }, { existing, now: nowFn })
    if (!checked.ok) throw Object.assign(new Error(checked.message), { status: 400, code: checked.code })
    if (idx >= 0) data.personas[idx] = checked.persona
    else data.personas.push(checked.persona)
    personasFile.touch()
    return deepClone(checked.persona)
  }

  function restorePersonaDefault(personaId) {
    const data = ensurePersonaDefaults()
    const idx = data.personas.findIndex(p => p && p.id === personaId)
    if (idx < 0) throw Object.assign(new Error('找不到该人设卡。'), { status: 404, code: 'PERSONA_NOT_FOUND' })
    const existing = data.personas[idx]
    const seed = getBuiltinPersonaSeeds().find(p => p.id === personaId)
    if (!seed || existing.builtin !== true) {
      throw Object.assign(new Error('只有内置人设卡支持恢复默认。'), { status: 400, code: 'PERSONA_NOT_BUILTIN' })
    }
    const restored = {
      ...deepClone(seed),
      createdAt: existing.createdAt || nowFn(),
      updatedAt: nowFn(),
    }
    data.personas[idx] = restored
    personasFile.touch()
    return deepClone(restored)
  }

  function deletePersona(personaId) {
    const data = ensurePersonaDefaults()
    const idx = data.personas.findIndex(p => p && p.id === personaId)
    if (idx < 0) throw Object.assign(new Error('找不到该人设卡。'), { status: 404, code: 'PERSONA_NOT_FOUND' })
    if (data.personas[idx].builtin === true) {
      throw Object.assign(new Error('内置人设卡不可删除，只能编辑或恢复默认。'), { status: 400, code: 'PERSONA_BUILTIN_PROTECTED' })
    }
    data.personas.splice(idx, 1)
    personasFile.touch()
    return { ok: true, id: personaId }
  }

  function ensureRoleTemplateDefaults() {
    const data = roleTemplatesFile.get()
    const before = JSON.stringify(data)
    // v20: also filters legacy HTTP templates/roles (e.g. old `http-review`)
    // and back-fills built-in seeds/timestamps in place.
    normalizeRoleTemplatesData(data, nowFn)
    if (JSON.stringify(data) !== before) roleTemplatesFile.touch()
    return data
  }

  /** Create the editable seed data files on disk when first opened in the UI. */
  function ensureLibraryFiles() {
    let touched = false
    if (!fs.existsSync(path.join(dir, 'personas.json'))) { personasFile.touch(); touched = true }
    if (!fs.existsSync(path.join(dir, 'role-templates.json'))) { roleTemplatesFile.touch(); touched = true }
    return touched
  }

  function listRoleTemplates() {
    const data = ensureRoleTemplateDefaults()
    const seedOrder = defaultRoleTemplatesSeed().map(t => t.id)
    const rank = (t) => {
      const i = seedOrder.indexOf(t && t.id)
      return i >= 0 ? i : seedOrder.length
    }
    return data.templates
      .filter(t => t && typeof t.id === 'string')
      .slice()
      .sort((a, b) => rank(a) - rank(b) || Number(a.createdAt || 0) - Number(b.createdAt || 0))
      .map(t => deepClone(t))
  }

  function applyRoleTemplateToGroup(groupId, templateId) {
    const rawTemplate = ensureRoleTemplateDefaults().templates.find(t => t && t.id === templateId)
    if (!rawTemplate) throw Object.assign(new Error('找不到该分工模板。'), { status: 404, code: 'ROLE_TEMPLATE_NOT_FOUND' })
    const checked = validateRoleTemplate(rawTemplate, { existing: rawTemplate, now: nowFn })
    if (!checked.ok) throw Object.assign(new Error(checked.message), { status: 400, code: checked.code })
    const template = checked.template
    const group = getGroupMeta(groupId)
    if (!group) throw Object.assign(new Error('找不到该群聊。'), { status: 404, code: 'GROUP_NOT_FOUND' })
    const matched = matchTemplateRoles(template, group.members)
    if (!matched.matched.length) throw Object.assign(new Error('模板没有匹配到本房间的任何成员。'), { status: 400, code: 'ROLE_TEMPLATE_NO_MATCH' })
    const byTarget = new Map(matched.matched.map(m => [m.targetId, m]))
    const nextMembers = group.members.map(m => {
      const hit = byTarget.get(m.id)
      if (!hit) return m
      return { ...m, roleName: hit.roleName, prompt: hit.prompt, assignmentCustom: true }
    })
    const updated = updateGroup(groupId, { members: nextMembers })
    return { templateId, templateName: template.name, applied: matched.matched, skipped: matched.skipped, group: updated }
  }

  function applyRoleTemplateToGlobal(templateId) {
    const rawTemplate = ensureRoleTemplateDefaults().templates.find(t => t && t.id === templateId)
    if (!rawTemplate) throw Object.assign(new Error('找不到该分工模板。'), { status: 404, code: 'ROLE_TEMPLATE_NOT_FOUND' })
    const checked = validateRoleTemplate(rawTemplate, { existing: rawTemplate, now: nowFn })
    if (!checked.ok) throw Object.assign(new Error(checked.message), { status: 400, code: checked.code })
    const template = checked.template
    const data = ensureEmployeeDefaults()
    const matched = matchTemplateRoles(template, data.employees)
    if (!matched.matched.length) throw Object.assign(new Error('模板没有匹配到任何全局员工。'), { status: 400, code: 'ROLE_TEMPLATE_NO_MATCH' })
    for (const hit of matched.matched) {
      saveEmployee({ id: hit.targetId, defaultRoleName: hit.roleName, defaultPrompt: hit.prompt })
    }
    return { templateId, templateName: template.name, applied: matched.matched, skipped: matched.skipped }
  }

  function normalizeMemberAssignmentFlags(g) {
    if (!g || !Array.isArray(g.members)) return false
    let changed = false
    const data = ensureEmployeeDefaults()
    const byId = new Map(data.employees.filter(e => e && e.id).map(e => [e.id, e]))
    for (const m of g.members) {
      if (!m || typeof m !== 'object' || typeof m.assignmentCustom === 'boolean') continue
      const emp = byId.get(m.id)
      const same = !!emp
        && String(m.roleName || '') === String(emp.defaultRoleName || '')
        && String(m.prompt || '') === String(emp.defaultPrompt || '')
      m.assignmentCustom = !same
      changed = true
    }
    return changed
  }

  // On an explicit room save, a member whose roleName/prompt was edited is a
  // local override even if the caller omitted the flag or kept the old false.
  // (Restore-to-global sends values equal to the current global defaults.)
  function reconcileAssignmentFlags(g) {
    if (!g || !Array.isArray(g.members)) return
    const data = ensureEmployeeDefaults()
    const byId = new Map(data.employees.filter(e => e && e.id).map(e => [e.id, e]))
    for (const m of g.members) {
      if (!m || m.assignmentCustom !== false) continue
      const emp = byId.get(m.id)
      if (!emp) continue
      if (String(m.roleName || '') !== String(emp.defaultRoleName || '') || String(m.prompt || '') !== String(emp.defaultPrompt || '')) {
        m.assignmentCustom = true
      }
    }
  }

  // New rooms (and reset-defaults) inherit the user's global employee
  // defaults for the built-in members: display name, default role/prompt and
  // (when set) model id. The base template still controls channel topology,
  // keywords and default-call flags.
  function defaultMembersTemplateFromGlobal() {
    const data = ensureEmployeeDefaults()
    const byId = new Map(data.employees.filter(e => e && e.id).map(e => [e.id, e]))
    return defaultMembersTemplate().map(m => {
      const emp = byId.get(m.id)
      if (!emp) return m
      return {
        ...m,
        displayName: emp.displayName || m.displayName,
        roleName: typeof emp.defaultRoleName === 'string' && emp.defaultRoleName ? emp.defaultRoleName : m.roleName,
        prompt: typeof emp.defaultPrompt === 'string' ? emp.defaultPrompt : m.prompt,
        ...(typeof emp.modelId === 'string' && emp.modelId ? { modelId: emp.modelId } : {}),
      }
    })
  }

  // Global employee disabled/removed: room history/member records stay intact,
  // but runtime reads mark the member unavailable with a reason flag.
  function applyEmployeeAvailability(group) {
    if (!group || !Array.isArray(group.members)) return group
    const data = ensureEmployeeDefaults()
    const byId = new Map(data.employees.filter(e => e && e.id).map(e => [e.id, e]))
    for (const m of group.members) {
      if (!m || !m.id) continue
      const emp = byId.get(m.id)
      if (!emp) {
        m.enabled = false
        m.employeeMissing = true
        delete m.employeeDisabled
      } else if (emp.enabled === false) {
        m.enabled = false
        m.employeeDisabled = true
        delete m.employeeMissing
      } else {
        delete m.employeeDisabled
        delete m.employeeMissing
      }
      if (emp && m.assignmentCustom === false) {
        if (typeof emp.defaultRoleName === 'string') m.roleName = emp.defaultRoleName
        if (typeof emp.defaultPrompt === 'string') m.prompt = emp.defaultPrompt
      }
    }
    return group
  }

  /** @type {Map<string, ReturnType<typeof createJsonFile>>} */
  const groupDataFiles = new Map()

  function getGroupDataFile(groupId) {
    if (!GROUP_ID_RE.test(groupId)) return null
    let f = groupDataFiles.get(groupId)
    if (!f) {
      f = createJsonFile(
        path.join(groupsDir, `${groupId}.json`),
        () => ({ version: 1, messages: [], runs: [], turns: [], activeRunId: null, activeRunIds: [], pendingQueue: [], recentRequestIds: {} }),
        (p) => isPlainObject(p) && Array.isArray(p.messages) && Array.isArray(p.runs),
        nowFn,
      )
      groupDataFiles.set(groupId, f)
    }
    return f
  }

  // v21: multi-active queue state with backward compatibility. Old room files
  // only have `activeRunId`; normalize to `activeRunIds` and keep
  // `activeRunId === activeRunIds[0] || null`.
  function normalizeQueueData(data) {
    if (!isPlainObject(data)) return data
    let ids = []
    if (Array.isArray(data.activeRunIds)) {
      ids = data.activeRunIds.filter(id => typeof id === 'string' && id)
    } else if (typeof data.activeRunId === 'string' && data.activeRunId) {
      ids = [data.activeRunId]
    }
    const out = []
    const seen = new Set()
    for (const id of ids) {
      if (seen.has(id)) continue
      seen.add(id)
      out.push(id)
    }
    data.activeRunIds = out
    data.activeRunId = out[0] || null
    if (!Array.isArray(data.pendingQueue)) data.pendingQueue = []
    return data
  }

  function computeActiveRunStatusFromData(data) {
    const runs = Array.isArray(data && data.runs) ? data.runs : []
    const activeRuns = (Array.isArray(data && data.activeRunIds) ? data.activeRunIds : [])
      .map(id => runs.find(r => r && r.id === id))
      .filter(Boolean)
    if (activeRuns.some(r => r.status === 'running')) return 'running'
    if (activeRuns.some(r => r.status === 'waiting_handoff')) return 'waiting_handoff'
    if (Array.isArray(data && data.pendingQueue) && data.pendingQueue.length > 0) return 'queued'
    return null
  }

  /** Recompute the room's summed activeRunStatus (running > waiting_handoff > queued > null). */
  function refreshActiveRunStatus(groupId) {
    const idx = findGroupIndex(groupId)
    if (idx < 0) return null
    const df = getGroupDataFile(groupId)
    const status = df ? computeActiveRunStatusFromData(normalizeQueueData(df.get())) : null
    const g = indexFile.get().groups[idx]
    if (g && g.activeRunStatus !== status) {
      g.activeRunStatus = status
      g.updatedAt = nowFn()
      indexFile.touch()
    }
    return status
  }

  function findGroupIndex(groupId) {
    const groups = indexFile.get().groups
    ensureGroupDefaults()
    return groups.findIndex(g => g && g.id === groupId)
  }

  // Existing groups persisted before G4.0/G4.1 lack clarifySessionId /
  // toneMode: normalize them in memory and write the
  // defaults back on the next read/touch without touching messages/memories/
  // other fields. Missing opt-in switches normalize to OFF.
  function normalizeGroupMetaInPlace(g) {
    if (!isPlainObject(g)) return false
    let changed = false
    if (typeof g.synthesis !== 'boolean') {
      g.synthesis = DEFAULT_SYNTHESIS
      changed = true
    }
    if (typeof g.synthesisExecutor !== 'string' || !memberExistsInGroup(g, g.synthesisExecutor)) {
      g.synthesisExecutor = resolveDefaultExecutorId(g, DEFAULT_SYNTHESIS_EXECUTOR)
      changed = true
    }
    if (g.clarifySessionId === undefined) {
      g.clarifySessionId = null
      changed = true
    } else if (g.clarifySessionId !== null && (typeof g.clarifySessionId !== 'string' || !g.clarifySessionId)) {
      g.clarifySessionId = null
      changed = true
    }
    if (g.toneMode !== 'work' && g.toneMode !== 'casual') {
      g.toneMode = DEFAULT_TONE_MODE
      changed = true
    }
    const mode = normalizeEffortMode(g.effortMode, g.autoEffort)
    if (g.effortMode !== mode || g.autoEffort !== (mode !== 'off')) {
      g.effortMode = mode
      g.autoEffort = mode !== 'off'
      changed = true
    }
    if (!isPlainObject(g.effortLocks)) {
      g.effortLocks = {}
      changed = true
    }
    for (const id of Object.keys(g.effortLocks)) {
      const member = Array.isArray(g.members) && g.members.find(m => m?.id === id)
      if (!member || !validEffortLock(member.provider, g.effortLocks[id])) {
        delete g.effortLocks[id]
        changed = true
      }
    }
    // v21: missing memberTimeoutSec takes the new unlimited default; an
    // explicit stored finite/integer or null value is preserved as-is.
    if (g.memberTimeoutSec === undefined) {
      g.memberTimeoutSec = DEFAULT_MEMBER_TIMEOUT_SEC
      changed = true
    }
    if (typeof g.geminiAppFallback !== 'boolean') {
      g.geminiAppFallback = DEFAULT_GEMINI_APP_FALLBACK
      changed = true
    }
    if (typeof g.peakCodingRouting !== 'boolean') {
      g.peakCodingRouting = DEFAULT_PEAK_CODING_ROUTING
      changed = true
    }
    if (g.codexSessionId === undefined) {
      g.codexSessionId = null
      changed = true
    } else if (g.codexSessionId !== null && (typeof g.codexSessionId !== 'string' || !g.codexSessionId.trim())) {
      g.codexSessionId = null
      changed = true
    }
    if (typeof g.autoHandoff !== 'boolean') { g.autoHandoff = false; changed = true }
    if (![2, 3, 4, 5, 6].includes(g.autoHandoffMaxHops)) { g.autoHandoffMaxHops = 5; changed = true }
    if (!Number.isSafeInteger(g.autoHandoffEpoch)) { g.autoHandoffEpoch = 0; changed = true }
    if (typeof g.voiceCleanup !== 'boolean') {
      g.voiceCleanup = DEFAULT_VOICE_CLEANUP
      changed = true
    }
    // v22: one-time smooth migration for pre-codex rooms: add the built-in
    // ChatGPT (codex) member. `codexMemberSeeded` keeps an explicit later
    // removal from being undone on every read; historical messages/runs/
    // memories and every other setting are untouched.
    if (Array.isArray(g.members) && g.codexMemberSeeded !== true) {
      const hasCodex = g.members.some(m => m && (m.provider === 'codex' || m.id === 'codex'))
      if (!hasCodex) {
        const seed = defaultMembersTemplateFromGlobal().find(m => m && m.id === 'codex')
          || defaultMembersTemplate().find(m => m && m.id === 'codex')
        if (seed) g.members.push(deepClone(seed))
      }
      g.codexMemberSeeded = true
      changed = true
    }
    // v20: the hidden group hub is gone. Legacy persisted hubSessionId is
    // silently dropped on read (no migration, never crash).
    if ('hubSessionId' in g) {
      delete g.hubSessionId
      changed = true
    }
    if (g.promptStates !== undefined && !isPlainObject(g.promptStates)) {
      g.promptStates = {}
      changed = true
    }
    if (normalizeMemberAssignmentFlags(g)) changed = true
    if (roomLayout) {
      if (g.kind !== 'native' && g.kind !== 'legacy-group') {
        g.kind = 'legacy-group'
        changed = true
      }
      if (g.anchorSessionId === undefined) {
        g.anchorSessionId = null
        changed = true
      } else if (g.anchorSessionId !== null && (typeof g.anchorSessionId !== 'string' || !g.anchorSessionId)) {
        g.anchorSessionId = null
        changed = true
      }
      if (!ROOM_MODE_RE.test(String(g.lastMode || ''))) {
        g.lastMode = 'group'
        changed = true
      }
    }
    return changed
  }

  function ensureGroupDefaults() {
    const root = indexFile.get()
    let changed = false
    // One-time v3 slimming migration: rooms created under the old defaults
    // also turn OFF automatic synthesis. Messages, runs, memories, anchors
    // and room availability are untouched. Later explicit opt-ins persist.
    if (!(Number(root.version) >= GROUP_INDEX_VERSION)) {
      for (const g of root.groups) {
        if (!isPlainObject(g)) continue
        if (g.synthesis !== DEFAULT_SYNTHESIS) { g.synthesis = DEFAULT_SYNTHESIS; changed = true }
      }
      root.version = GROUP_INDEX_VERSION
      changed = true
    }
    for (const g of root.groups) {
      if (normalizeGroupMetaInPlace(g)) changed = true
    }
    if (changed) indexFile.touch()
  }

  function getGroupMeta(groupId) {
    const idx = findGroupIndex(groupId)
    if (idx < 0) return null
    return applyEmployeeAvailability(deepClone(indexFile.get().groups[idx]))
  }

  function listGroupSummaries() {
    ensureGroupDefaults()
    return indexFile.get().groups.map(g => ({
      id: g.id,
      name: g.name,
      title: g.name,
      cwd: g.cwd || '',
      ...(roomLayout ? {
        kind: g.kind === 'native' ? 'native' : 'legacy-group',
        anchorSessionId: typeof g.anchorSessionId === 'string' && g.anchorSessionId ? g.anchorSessionId : null,
        lastMode: ROOM_MODE_RE.test(String(g.lastMode || '')) ? g.lastMode : 'group',
        archived: g.archived === true,
      } : {}),
      createdAt: g.createdAt,
      updatedAt: g.updatedAt,
      clarifySessionId: typeof g.clarifySessionId === 'string' && g.clarifySessionId ? g.clarifySessionId : null,
      toneMode: g.toneMode === 'casual' ? 'casual' : DEFAULT_TONE_MODE,
      effortMode: g.effortMode, effortLocks: deepClone(g.effortLocks),
      autoEffort: g.autoEffort !== false,
      geminiAppFallback: g.geminiAppFallback !== false,
      peakCodingRouting: g.peakCodingRouting !== false,
      codexSessionId: typeof g.codexSessionId === 'string' && g.codexSessionId ? g.codexSessionId : null,
      members: (Array.isArray(g.members) ? g.members : []).map(m => ({
        id: m.id,
        displayName: m.displayName,
        provider: m.provider,
        enabled: m.enabled !== false,
        defaultChannel: m.defaultChannel,
      })),
      lastMessagePreview: g.lastMessagePreview || '',
      lastMessageAt: g.lastMessageAt || null,
      activeRunStatus: g.activeRunStatus || null,
    }))
  }

  /** All internal backing sessions that must never render as conversation rows. */
  function listInternalSessionIds() {
    ensureGroupDefaults()
    const out = new Set()
    const root = indexFile.get()
    for (const g of root.groups) {
      if (typeof g.clarifySessionId === 'string' && g.clarifySessionId) out.add(g.clarifySessionId)
    }
    if (Array.isArray(root.retiredSessionIds)) {
      for (const sid of root.retiredSessionIds) {
        if (typeof sid === 'string' && sid) out.add(sid)
      }
    }
    return [...out]
  }

  /**
   * v20: remember the last prompt-config/memory fingerprint injected into one
   * member's unified session S, so the compact [群聊设定] block is injected
   * only on first use or when config/memory actually changes.
   */
  function setMemberPromptState(groupId, memberId, state) {
    const idx = findGroupIndex(groupId)
    if (idx < 0) throw Object.assign(new Error('找不到该群聊。'), { status: 404, code: 'GROUP_NOT_FOUND' })
    const g = indexFile.get().groups[idx]
    if (!isPlainObject(g.promptStates)) g.promptStates = {}
    const prev = isPlainObject(g.promptStates[memberId]) ? g.promptStates[memberId] : {}
    g.promptStates[memberId] = { ...prev, ...(isPlainObject(state) ? state : {}) }
    indexFile.touch()
    return deepClone(g.promptStates[memberId])
  }

  /**
   * Lazy native-room metadata. Called only when a native conversation first
   * enters group mode or saves a room preference; plain private sessions never
   * create a record. Idempotent and anchor-unique.
   */
  function ensureNativeRoom({ roomId, anchorSessionId, cwd, title } = {}) {
    if (!roomLayout) throw Object.assign(new Error('rooms layout is not enabled'), { status: 500, code: 'ROOMS_DISABLED' })
    const anchor = typeof anchorSessionId === 'string' ? anchorSessionId.trim() : ''
    const expected = deriveRoomId(anchor)
    if (!anchor || !expected) throw Object.assign(new Error('房间锚点会话不合法。'), { status: 400, code: 'INVALID_ROOM_ANCHOR' })
    if (roomId && roomId !== expected) throw Object.assign(new Error('房间标识与锚点不匹配。'), { status: 400, code: 'ROOM_ID_MISMATCH' })
    ensureGroupDefaults()
    let idx = indexFile.get().groups.findIndex(g => g && (g.id === expected || g.anchorSessionId === anchor))
    if (idx >= 0) {
      const g = indexFile.get().groups[idx]
      if (g.kind === 'native' && (g.anchorSessionId === anchor || g.anchorSessionId === null)) {
        let changed = false
        if (g.anchorSessionId === null) { g.anchorSessionId = anchor; changed = true }
        if (!g.cwd && typeof cwd === 'string' && cwd) { g.cwd = cwd; changed = true }
        if (!g.name && typeof title === 'string' && title.trim()) { g.name = title.trim().slice(0, MAX_GROUP_NAME_CHARS); changed = true }
        if (changed) { g.updatedAt = nowFn(); indexFile.touch() }
        return deepClone(g)
      }
      throw Object.assign(new Error('该锚点会话已被其他房间占用。'), { status: 409, code: 'ROOM_ANCHOR_CONFLICT' })
    }
    // v12 (B5): native rooms scale up to MAX_ROOMS (500) instead of hitting the
    // legacy 30-group cap. If full, safely prune the oldest idle/empty native
    // preference record (no clarify session, no messages, no active/waiting
    // run, no scoped memories) before rejecting.
    if (indexFile.get().groups.length >= MAX_ROOMS) {
      const candidates = indexFile.get().groups
        .filter(g => g && g.kind === 'native' && !g.clarifySessionId && !g.activeRunStatus && !g.lastMessageAt)
        .sort((a, b) => (Number(a.updatedAt) || 0) - (Number(b.updatedAt) || 0))
      let pruned = false
      for (const cand of candidates) {
        const scope = `group:${cand.id}`
        const hasMem = (memoriesFile.get().items || []).some(m => m && m.scope === scope)
        if (hasMem) continue
        const df = getGroupDataFile(cand.id)
        const d = normalizeQueueData(df.get())
        if ((d.messages && d.messages.length > 0) || d.activeRunIds.length > 0 || (d.pendingQueue && d.pendingQueue.length > 0)) continue
        const rmIdx = findGroupIndex(cand.id)
        if (rmIdx >= 0) {
          indexFile.get().groups.splice(rmIdx, 1)
          groupDataFiles.delete(cand.id)
          try { fs.unlinkSync(path.join(groupsDir, `${cand.id}.json`)) } catch { /* ignore */ }
          indexFile.touch()
          pruned = true
          break
        }
      }
      if (!pruned && indexFile.get().groups.length >= MAX_ROOMS) {
        throw Object.assign(new Error(`房间数量已达上限（${MAX_ROOMS} 个）。`), { status: 400, code: 'ROOM_LIMIT' })
      }
    }
    const now = nowFn()
    const name = typeof title === 'string' && title.trim() ? title.replace(/\s+/g, ' ').trim().slice(0, MAX_GROUP_NAME_CHARS) : '新会话'
    const meta = {
      id: expected,
      kind: 'native',
      anchorSessionId: anchor,
      lastMode: 'group',
      name,
      createdAt: now,
      updatedAt: now,
      cwd: typeof cwd === 'string' ? cwd : '',
      autoCall: true,
      synthesis: DEFAULT_SYNTHESIS,
      synthesisExecutor: DEFAULT_SYNTHESIS_EXECUTOR,
      autoMemory: true,
      autoHandoff: false, autoHandoffMaxHops: 5, autoHandoffEpoch: 0,
      clarifySessionId: null,
      toneMode: DEFAULT_TONE_MODE,
      effortMode: 'sticky', effortLocks: {},
      autoEffort: DEFAULT_AUTO_EFFORT,
      geminiAppFallback: DEFAULT_GEMINI_APP_FALLBACK,
      peakCodingRouting: DEFAULT_PEAK_CODING_ROUTING,
      codexSessionId: null,
      codexMemberSeeded: true,
      voiceCleanup: DEFAULT_VOICE_CLEANUP,
      approval: 'local',
      memberTimeoutSec: DEFAULT_MEMBER_TIMEOUT_SEC,
      intranetKeywords: DEFAULT_INTRANET_KEYWORDS.slice(),
        members: defaultMembersTemplateFromGlobal(),
      lastMessagePreview: '',
      lastMessageAt: null,
      activeRunStatus: null,
    }
    indexFile.get().groups.push(meta)
    indexFile.touch()
    return deepClone(meta)
  }

  function setRoomLastMode(roomId, mode) {
    if (!ROOM_MODE_RE.test(String(mode || ''))) throw Object.assign(new Error('房间模式不合法。'), { status: 400, code: 'INVALID_ROOM_MODE' })
    const idx = findGroupIndex(roomId)
    if (idx < 0) throw Object.assign(new Error('找不到该房间。'), { status: 404, code: 'GROUP_NOT_FOUND' })
    const g = indexFile.get().groups[idx]
    if (g.lastMode !== mode) {
      g.lastMode = mode
      g.updatedAt = nowFn()
      indexFile.touch()
    }
    return deepClone(g)
  }

  /** Claim a lazily-created native anchor for a legacy room (unique, idempotent). */
  function claimAnchorSession(roomId, anchorSessionId) {
    if (!roomLayout) throw Object.assign(new Error('rooms layout is not enabled'), { status: 500, code: 'ROOMS_DISABLED' })
    const anchor = typeof anchorSessionId === 'string' ? anchorSessionId.trim() : ''
    if (!anchor) throw Object.assign(new Error('房间锚点会话不合法。'), { status: 400, code: 'INVALID_ROOM_ANCHOR' })
    const idx = findGroupIndex(roomId)
    if (idx < 0) throw Object.assign(new Error('找不到该房间。'), { status: 404, code: 'GROUP_NOT_FOUND' })
    const other = indexFile.get().groups.find(g => g && g.id !== roomId && g.anchorSessionId === anchor)
    if (other) throw Object.assign(new Error('该锚点会话已被其他房间占用。'), { status: 409, code: 'ROOM_ANCHOR_CONFLICT' })
    const g = indexFile.get().groups[idx]
    if (g.anchorSessionId && g.anchorSessionId !== anchor) {
      throw Object.assign(new Error('该房间已有锚点会话。'), { status: 409, code: 'ROOM_ANCHOR_EXISTS' })
    }
    if (g.anchorSessionId !== anchor) {
      g.anchorSessionId = anchor
      g.updatedAt = nowFn()
      indexFile.touch()
    }
    return deepClone(g)
  }

  /** Internal-only: remember the lazy-created clarify session of a group. */
  function setClarifySessionId(groupId, sessionId) {
    const idx = findGroupIndex(groupId)
    if (idx < 0) throw Object.assign(new Error('找不到该群聊。'), { status: 404, code: 'GROUP_NOT_FOUND' })
    const g = indexFile.get().groups[idx]
    const next = typeof sessionId === 'string' && sessionId.trim() ? sessionId.trim() : null
    if (g.clarifySessionId !== next) {
      g.clarifySessionId = next
      indexFile.touch()
    }
    return deepClone(g)
  }

  /**
   * v22 internal-only: remember the room's group-chat ChatGPT (Codex) thread
   * id so the next group turn resumes the same thread. Passing null/'' clears
   * the binding (e.g. when the room's group chat session is reset). Never
   * accepted from updateGroup client patches.
   */
  function setCodexSessionId(roomId, sessionId) {
    const idx = findGroupIndex(roomId)
    if (idx < 0) throw Object.assign(new Error('找不到该群聊。'), { status: 404, code: 'GROUP_NOT_FOUND' })
    const g = indexFile.get().groups[idx]
    const next = typeof sessionId === 'string' && sessionId.trim() ? sessionId.trim().slice(0, 200) : null
    if (g.codexSessionId !== next) {
      g.codexSessionId = next
      indexFile.touch()
    }
    return deepClone(g)
  }

  function createGroup({ name, anchorSessionId = null, hubSessionId = null, cwd, workspaceId = null }) {
    const trimmed = typeof name === 'string' ? name.replace(/\s+/g, ' ').trim() : ''
    if (!trimmed || trimmed.length > MAX_GROUP_NAME_CHARS) {
      throw Object.assign(new Error(`群名需为 1–${MAX_GROUP_NAME_CHARS} 字。`), { status: 400, code: 'INVALID_NAME' })
    }
    if (indexFile.get().groups.filter(g => g && g.kind !== 'native').length >= MAX_GROUPS) {
      throw Object.assign(new Error(`群数量已达上限（${MAX_GROUPS} 个）。`), { status: 400, code: 'GROUP_LIMIT' })
    }
    const now = nowFn()
    const id = makeId('g')
    // `hubSessionId` is accepted only as a legacy alias for the anchor session;
    // the hidden-hub concept is gone and nothing is stored under that name.
    const anchor = typeof anchorSessionId === 'string' && anchorSessionId.trim()
      ? anchorSessionId.trim()
      : (typeof hubSessionId === 'string' && hubSessionId.trim() ? hubSessionId.trim() : null)
    const meta = {
      id,
      name: trimmed,
      createdAt: now,
      updatedAt: now,
      anchorSessionId: anchor,
      promptStates: {},
      cwd: String(cwd || ''),
      ...(workspaceId ? { workspaceId: String(workspaceId) } : {}),
      autoCall: true,
      synthesis: DEFAULT_SYNTHESIS,
      synthesisExecutor: DEFAULT_SYNTHESIS_EXECUTOR,
      autoMemory: true,
      autoHandoff: false, autoHandoffMaxHops: 5, autoHandoffEpoch: 0,
      clarifySessionId: null,
      toneMode: DEFAULT_TONE_MODE,
      effortMode: 'sticky', effortLocks: {},
      autoEffort: DEFAULT_AUTO_EFFORT,
      geminiAppFallback: DEFAULT_GEMINI_APP_FALLBACK,
      peakCodingRouting: DEFAULT_PEAK_CODING_ROUTING,
      codexSessionId: null,
      codexMemberSeeded: true,
      voiceCleanup: DEFAULT_VOICE_CLEANUP,
      approval: 'local',
      memberTimeoutSec: DEFAULT_MEMBER_TIMEOUT_SEC,
      intranetKeywords: DEFAULT_INTRANET_KEYWORDS.slice(),
      members: defaultMembersTemplateFromGlobal(),
      lastMessagePreview: '',
      lastMessageAt: null,
      activeRunStatus: null,
    }
    indexFile.get().groups.push(meta)
    indexFile.touch()
    const df = getGroupDataFile(id)
    df.touch()
    return deepClone(meta)
  }

  let onHandoffDisabled = null
  function bumpHandoffEpoch(groupId) {
    const g = indexFile.get().groups[findGroupIndex(groupId)]
    if (!g) return
    g.autoHandoffEpoch = (g.autoHandoffEpoch || 0) + 1
    indexFile.touch()
    return g.autoHandoffEpoch
  }

  function setMemberEffortLock(groupId, memberId, lock) {
    const g = indexFile.get().groups[findGroupIndex(groupId)]
    if (!g) throw Object.assign(new Error('找不到该群聊。'), { status: 404, code: 'GROUP_NOT_FOUND' })
    const member = g.members.find(m => m.id === memberId)
    if (memberId === '*' && lock === null) g.effortLocks = {}
    else if (!member || (lock !== null && !validEffortLock(member.provider, lock))) {
      throw Object.assign(new Error('成员或档位无效。'), { status: 400, code: 'INVALID_EFFORT_LOCK' })
    } else if (lock === null) delete g.effortLocks[memberId]
    else g.effortLocks[memberId] = deepClone(lock)
    g.updatedAt = nowFn()
    indexFile.touch()
    return deepClone(g)
  }

  function updateGroup(groupId, patch = {}) {
    if (patch.effortMode !== undefined && !EFFORT_MODES.includes(patch.effortMode)) {
      throw Object.assign(new Error('档位模式无效。'), { status: 400, code: 'INVALID_EFFORT_MODE' })
    }
    if ((patch.autoHandoff !== undefined && typeof patch.autoHandoff !== 'boolean') ||
        (patch.autoHandoffMaxHops !== undefined && !Number.isInteger(patch.autoHandoffMaxHops))) {
      throw Object.assign(new Error('自动交接设置无效。'), { status: 400, code: 'INVALID_AUTO_HANDOFF' })
    }
    const idx = findGroupIndex(groupId)
    if (idx < 0) throw Object.assign(new Error('找不到该群聊。'), { status: 404, code: 'GROUP_NOT_FOUND' })
    const g = indexFile.get().groups[idx]
    if (patch.resetDefaults === true) {
      g.autoCall = true
      g.synthesis = DEFAULT_SYNTHESIS
      g.synthesisExecutor = DEFAULT_SYNTHESIS_EXECUTOR
      g.autoMemory = true
      g.toneMode = DEFAULT_TONE_MODE
      g.effortMode = 'sticky'
      g.effortLocks = {}
      g.autoEffort = DEFAULT_AUTO_EFFORT
      g.geminiAppFallback = DEFAULT_GEMINI_APP_FALLBACK
      g.peakCodingRouting = DEFAULT_PEAK_CODING_ROUTING
      g.voiceCleanup = DEFAULT_VOICE_CLEANUP
      g.approval = 'local'
      g.memberTimeoutSec = DEFAULT_MEMBER_TIMEOUT_SEC
      g.intranetKeywords = DEFAULT_INTRANET_KEYWORDS.slice()
      g.members = defaultMembersTemplateFromGlobal()
    }
    if (patch.name !== undefined) {
      const trimmed = typeof patch.name === 'string' ? patch.name.replace(/\s+/g, ' ').trim() : ''
      if (!trimmed || trimmed.length > MAX_GROUP_NAME_CHARS) {
        throw Object.assign(new Error(`群名需为 1–${MAX_GROUP_NAME_CHARS} 字。`), { status: 400, code: 'INVALID_NAME' })
      }
      g.name = trimmed
    }
    if (patch.autoCall !== undefined) g.autoCall = Boolean(patch.autoCall)
    if (patch.synthesis !== undefined) g.synthesis = Boolean(patch.synthesis)
    if (patch.autoMemory !== undefined) g.autoMemory = Boolean(patch.autoMemory)
    if (patch.toneMode !== undefined) {
      if (patch.toneMode !== 'work' && patch.toneMode !== 'casual') {
        throw Object.assign(new Error('语气模式只能是 work 或 casual。'), { status: 400, code: 'INVALID_TONE_MODE' })
      }
      g.toneMode = patch.toneMode
    }
    if (patch.autoEffort !== undefined) {
      if (typeof patch.autoEffort !== 'boolean') {
        throw Object.assign(new Error('自动档位只能是布尔值。'), { status: 400, code: 'INVALID_AUTO_EFFORT' })
      }
      g.effortMode = !patch.autoEffort ? 'off' : g.effortMode === 'per-turn' ? 'per-turn' : 'sticky'
      g.autoEffort = patch.autoEffort
    }
    if (patch.effortMode !== undefined) {
      g.effortMode = patch.effortMode
      g.autoEffort = g.effortMode !== 'off'
    }
    if (patch.geminiAppFallback !== undefined) {
      if (typeof patch.geminiAppFallback !== 'boolean') {
        throw Object.assign(new Error('Gemini App 兜底开关只能是 true 或 false。'), { status: 400, code: 'INVALID_GEMINI_APP_FALLBACK' })
      }
      g.geminiAppFallback = patch.geminiAppFallback
    }
    if (patch.peakCodingRouting !== undefined) {
      if (typeof patch.peakCodingRouting !== 'boolean') {
        throw Object.assign(new Error('峰谷自动路由开关只能是 true 或 false。'), { status: 400, code: 'INVALID_PEAK_CODING_ROUTING' })
      }
      g.peakCodingRouting = patch.peakCodingRouting
    }
    if (patch.voiceCleanup !== undefined) {
      if (typeof patch.voiceCleanup !== 'boolean') {
        throw Object.assign(new Error('语音清理开关只能是 true 或 false。'), { status: 400, code: 'INVALID_VOICE_CLEANUP' })
      }
      g.voiceCleanup = patch.voiceCleanup
    }
    if (patch.approval !== undefined) {
      if (!ALLOWED_APPROVALS.has(patch.approval)) {
        throw Object.assign(new Error('审批模式只能是 local 或 intranet。'), { status: 400, code: 'INVALID_APPROVAL' })
      }
      g.approval = patch.approval
    }
    if (patch.memberTimeoutSec !== undefined) {
      if (patch.memberTimeoutSec === null) {
        // Explicit opt-in: no per-member deadline (still cancellable manually).
        g.memberTimeoutSec = null
      } else {
        const n = Number(patch.memberTimeoutSec)
        if (!Number.isFinite(n) || n < MIN_MEMBER_TIMEOUT_SEC || n > MAX_MEMBER_TIMEOUT_SEC) {
          throw Object.assign(new Error(`超时时间需在 ${MIN_MEMBER_TIMEOUT_SEC}–${MAX_MEMBER_TIMEOUT_SEC} 秒之间，或设为 null 表示不限时。`), { status: 400, code: 'INVALID_TIMEOUT' })
        }
        g.memberTimeoutSec = Math.round(n)
      }
    }
    if (patch.intranetKeywords !== undefined) {
      if (!Array.isArray(patch.intranetKeywords)) {
        throw Object.assign(new Error('内网关键词必须是字符串数组。'), { status: 400, code: 'INVALID_KEYWORDS' })
      }
      g.intranetKeywords = cleanStringList(patch.intranetKeywords, MAX_KEYWORDS_COUNT, MAX_KEYWORD_CHARS)
    }
    if (patch.members !== undefined) {
      const check = validateAndNormalizeMembers(patch.members)
      if (!check.ok) throw Object.assign(new Error(check.message), { status: 400, code: check.code })
      g.members = check.members
      normalizeGroupMetaInPlace(g)
      reconcileAssignmentFlags(g)
    }
    if (patch.synthesisExecutor !== undefined) {
      const id = patch.synthesisExecutor
      const target = Array.isArray(g.members) ? g.members.find(m => m && m.id === id) : null
      if (typeof id !== 'string' || !target || !isTextCapableMember(target)) {
        throw Object.assign(new Error('整合执行者必须是本房间内已启用且支持文本生成的员工。'), { status: 400, code: 'INVALID_SYNTHESIS_EXECUTOR' })
      }
      g.synthesisExecutor = id
    }
    const wasEnabled = g.autoHandoff
    if (patch.resetDefaults === true) { g.autoHandoff = false; g.autoHandoffMaxHops = 5 }
    if (patch.autoHandoff !== undefined) g.autoHandoff = patch.autoHandoff
    if (patch.autoHandoffMaxHops !== undefined) g.autoHandoffMaxHops = Math.max(2, Math.min(6, patch.autoHandoffMaxHops))
    if (wasEnabled && !g.autoHandoff) {
      bumpHandoffEpoch(groupId)
      onHandoffDisabled?.(groupId)
    }
    // cwd is immutable via update
    g.updatedAt = nowFn()
    indexFile.touch()
    return deepClone(g)
  }

  function setActiveRunStatus(groupId, status) {
    const idx = findGroupIndex(groupId)
    if (idx < 0) return
    const g = indexFile.get().groups[idx]
    if (g.activeRunStatus !== status) {
      g.activeRunStatus = status || null
      g.updatedAt = nowFn()
      indexFile.touch()
    }
  }

  function appendMessage(groupId, msg) {
    const idx = findGroupIndex(groupId)
    if (idx < 0) return null
    const df = getGroupDataFile(groupId)
    const data = df.get()
    const clean = {
      id: msg.id || makeId('msg'),
      ...(msg.role === 'system' && msg.meta?.externalReport ? {
        authorName: 'Gemini Web', meta: { externalReport: deepClone(msg.meta.externalReport) },
      } : {}),
      ...(msg.handoffRecord ? { handoffRecord: deepClone(msg.handoffRecord) } : {}),
      role: msg.role === 'user' || msg.role === 'system' ? msg.role : 'member',
      ...(msg.memberId ? { memberId: String(msg.memberId) } : {}),
      ...(msg.displayName ? { displayName: String(msg.displayName) } : {}),
      ...(msg.roleName ? { roleName: String(msg.roleName) } : {}),
      ...(msg.channel ? { channel: String(msg.channel) } : {}),
      text: String(msg.text ?? '').slice(0, MAX_USER_TEXT_CHARS),
      ...(msg.runId ? { runId: String(msg.runId) } : {}),
      ...(msg.status ? { status: String(msg.status) } : {}),
      ...(Array.isArray(msg.mentions) ? { mentions: msg.mentions.slice(0, 10) } : {}),
      ...(msg.memoryId ? { memoryId: String(msg.memoryId) } : {}),
      ...(typeof msg.modelText === 'string' ? { modelText: msg.modelText.slice(0, MAX_USER_TEXT_CHARS) } : {}),
      ...(normalizeCleanupMeta(msg.cleanup) ? { cleanup: normalizeCleanupMeta(msg.cleanup) } : {}),
      ...(isPlainObject(msg.handoff) && typeof msg.handoff.to === 'string' && msg.handoff.to.trim() && typeof msg.handoff.task === 'string' && msg.handoff.task.trim()
        ? {
            autoHandoff: { state: 'idle' },
            handoff: {
              to: msg.handoff.to.trim().slice(0, 64),
              task: msg.handoff.task.trim().slice(0, 300),
              ...(typeof msg.handoff.report === 'string' && msg.handoff.report.trim() ? { report: msg.handoff.report.trim().slice(0, 260) } : {}),
              ...(typeof msg.handoff.effort === 'string' && /^(?:normal|high)$/i.test(msg.handoff.effort.trim())
                ? { effort: msg.handoff.effort.trim().toLowerCase() }
                : {}),
            },
          }
        : {}),
      createdAt: msg.createdAt || nowFn(),
    }
    data.messages.push(clean)
    if (data.messages.length > MAX_MESSAGES_PER_GROUP) {
      data.messages = data.messages.slice(data.messages.length - MAX_MESSAGES_PER_GROUP)
    }
    df.touch()
    const g = indexFile.get().groups[idx]
    g.lastMessagePreview = clean.text.replace(/\s+/g, ' ').trim().slice(0, 80)
    g.lastMessageAt = clean.createdAt
    g.updatedAt = clean.createdAt
    indexFile.touch()
    return deepClone(clean)
  }

  function updateMessage(groupId, messageId, patch) {
    const df = getGroupDataFile(groupId)
    if (!df) return null
    const list = df.get().messages
    const item = list.find(m => m && m.id === messageId)
    if (!item) return null
    if (patch.text !== undefined) item.text = String(patch.text).slice(0, MAX_USER_TEXT_CHARS)
    if (patch.status !== undefined) item.status = String(patch.status)
    if (patch.autoHandoff) item.autoHandoff = deepClone(patch.autoHandoff)
    if (patch.memoryId !== undefined) item.memoryId = patch.memoryId ? String(patch.memoryId) : undefined
    df.touch()
    return deepClone(item)
  }

  function findRunByRequestId(groupId, requestId) {
    if (!requestId) return null
    const df = getGroupDataFile(groupId)
    if (!df) return null
    const data = df.get()
    const map = isPlainObject(data.recentRequestIds) ? data.recentRequestIds : {}
    const runId = map[requestId]
    if (!runId) return null
    const run = data.runs.find(r => r && r.id === runId)
    return run ? deepClone(run) : null
  }

  function addRun(groupId, run, requestId = null) {
    const df = getGroupDataFile(groupId)
    if (!df) return null
    const data = df.get()
    const copy = deepClone(run)
    data.runs.push(copy)
    if (data.runs.length > MAX_RUNS_PER_GROUP) {
      data.runs = data.runs.slice(data.runs.length - MAX_RUNS_PER_GROUP)
    }
    if (requestId) {
      if (!isPlainObject(data.recentRequestIds)) data.recentRequestIds = {}
      data.recentRequestIds[requestId] = copy.id
      const keys = Object.keys(data.recentRequestIds)
      if (keys.length > 50) {
        for (const k of keys.slice(0, keys.length - 50)) delete data.recentRequestIds[k]
      }
    }
    df.touch()
    return deepClone(copy)
  }

  function updateRun(groupId, runId, updater) {
    const df = getGroupDataFile(groupId)
    if (!df) return null
    const data = df.get()
    const idx = data.runs.findIndex(r => r && r.id === runId)
    if (idx < 0) return null
    const next = typeof updater === 'function' ? updater(deepClone(data.runs[idx])) : Object.assign({}, data.runs[idx], updater)
    data.runs[idx] = next
    df.touch()
    return deepClone(next)
  }

  function getRun(groupId, runId) {
    const df = getGroupDataFile(groupId)
    if (!df) return null
    const r = df.get().runs.find(x => x && x.id === runId)
    return r ? deepClone(r) : null
  }

  function setGroupQueueState(groupId, { activeRunIds, activeRunId, pendingQueue } = {}) {
    const df = getGroupDataFile(groupId)
    if (!df) return
    const data = normalizeQueueData(df.get())
    if (Array.isArray(activeRunIds)) {
      data.activeRunIds = activeRunIds.filter(id => typeof id === 'string' && id)
    } else if (activeRunId !== undefined) {
      // Legacy single-active input stays supported.
      data.activeRunIds = typeof activeRunId === 'string' && activeRunId ? [activeRunId] : []
    }
    data.activeRunIds = [...new Set(data.activeRunIds)]
    data.activeRunId = data.activeRunIds[0] || null
    if (Array.isArray(pendingQueue)) data.pendingQueue = pendingQueue.slice()
    df.touch()
    refreshActiveRunStatus(groupId)
  }

  function getGroupQueueState(groupId) {
    const df = getGroupDataFile(groupId)
    if (!df) return { activeRunId: null, activeRunIds: [], pendingQueue: [] }
    const data = normalizeQueueData(df.get())
    return {
      activeRunId: data.activeRunId || null,
      activeRunIds: data.activeRunIds.slice(),
      pendingQueue: Array.isArray(data.pendingQueue) ? data.pendingQueue.slice() : [],
    }
  }

  function recoverInterruptedRuns() {
    let recovered = 0
    for (const g of indexFile.get().groups) {
      const df = getGroupDataFile(g.id)
      const data = normalizeQueueData(df.get())
      let changed = false
      const now = nowFn()
      const interrupted = new Set(data.runs.filter(r => r.origin === 'auto-handoff' && r.status === 'queued').map(r => r.id))
      if (interrupted.size) {
        data.pendingQueue = data.pendingQueue.filter(id => !interrupted.has(id))
        changed = true
      }
      for (const item of [...data.messages, ...data.runs]) {
        const card = item.autoHandoff
        if (card && (['countdown', 'checking_quota'].includes(card.state) || interrupted.has(card.childRunId))) {
          item.autoHandoff = { state: 'fallback_manual', reason: 'restart' }
          changed = true
        }
      }
      // v5: a run waiting for the user to continue in Gemini App is NOT an
      // interrupted run. It has no live process, so a restart must keep the
      // waiting_handoff run(s), their handoff prompts and the pending queue
      // intact — the user can still import / skip / retry / cancel afterwards.
      // v21: multiple active runs may exist; only waiting_handoff ones survive,
      // every other running/queued run is failed as interrupted.
      const activeRunList = data.activeRunIds
        .map(id => data.runs.find(r => r && r.id === id))
        .filter(Boolean)
      const waitingIds = activeRunList.filter(r => r && r.status === 'waiting_handoff').map(r => r.id)
      const activeWaiting = waitingIds.length > 0
      const keepQueuedIds = activeWaiting && Array.isArray(data.pendingQueue)
        ? new Set(data.pendingQueue)
        : new Set()
      for (const r of data.runs) {
        if (r && (r.status === 'running' || r.status === 'queued')) {
          if (r.status === 'queued' && keepQueuedIds.has(r.id)) continue
          r.status = interrupted.has(r.id) ? 'cancelled' : 'failed'
          r.finishedAt = now
          r.error = '进程重启，运行中断'
          if (Array.isArray(r.members)) {
            for (const m of r.members) {
              if (m && (m.status === 'running' || m.status === 'queued' || m.status === 'needs_user' || m.status === 'pending_approval')) {
                m.status = r.status
                m.error = '进程重启，运行中断'
                m.finishedAt = now
              }
            }
          }
          if (r.synthesis && (r.synthesis.status === 'running' || r.synthesis.status === 'queued')) {
            r.synthesis.status = 'failed'
            r.synthesis.error = '进程重启，运行中断'
            r.synthesis.finishedAt = now
          }
          changed = true
          recovered += 1
        }
      }
      if (!activeWaiting) {
        if (data.activeRunIds.length > 0 || (Array.isArray(data.pendingQueue) && data.pendingQueue.length > 0)) {
          data.activeRunIds = []
          data.activeRunId = null
          data.pendingQueue = []
          changed = true
        }
      } else if (data.activeRunIds.length !== waitingIds.length || waitingIds.some((id, i) => data.activeRunIds[i] !== id)) {
        data.activeRunIds = waitingIds.slice()
        data.activeRunId = waitingIds[0] || null
        changed = true
      }
      if (changed) df.touch()
      const nextStatus = computeActiveRunStatusFromData(data)
      if (g.activeRunStatus !== nextStatus) {
        g.activeRunStatus = nextStatus
        indexFile.touch()
      }
    }
    return recovered
  }

  function getMessagesPage(groupId, { before = null, limit = 80 } = {}) {
    const df = getGroupDataFile(groupId)
    if (!df) return null
    const all = df.get().messages
    const cap = Math.max(1, Math.min(200, Number(limit) || 80))
    let endIdx = all.length
    if (typeof before === 'string' && before) {
      const pos = all.findIndex(m => m && m.id === before)
      if (pos >= 0) endIdx = pos
    }
    const startIdx = Math.max(0, endIdx - cap)
    const slice = all.slice(startIdx, endIdx).map(deepClone)
    const hasMore = startIdx > 0
    const nextBefore = hasMore && slice.length > 0 ? slice[0].id : undefined
    return { messages: slice, hasMore, nextBefore }
  }

  function getMemorySummary(groupId) {
    const targetScope = `group:${groupId}`
    let pinned = 0
    let groupCount = 0
    let globalCount = 0
    for (const m of memoriesFile.get().memories) {
      if (!m) continue
      if (m.status === 'superseded') continue
      if (m.scope === 'global') {
        globalCount += 1
        if (m.pinned) pinned += 1
      } else if (m.scope === targetScope) {
        groupCount += 1
        if (m.pinned) pinned += 1
      }
    }
    return { total: groupCount + globalCount, pinned, groupCount, globalCount }
  }

  // v17 Phase A: local turn cards are derived deterministically from persisted
  // messages/runs (zero model calls). They hold only short extracts, statuses
  // and message-id references; full originals stay in `messages`.
  function syncTurnCards(groupId) {
    const df = getGroupDataFile(groupId)
    if (!df) return []
    const data = df.get()
    const next = buildTurnCardsFromData({ messages: data.messages, runs: data.runs }).slice(-50)
    const prev = Array.isArray(data.turns) ? data.turns : []
    if (JSON.stringify(prev) !== JSON.stringify(next)) {
      data.turns = next
      df.touch()
    }
    return deepClone(next)
  }

  function getContextData(groupId) {
    const df = getGroupDataFile(groupId)
    if (!df) return { messages: [], runs: [], turns: [] }
    const data = df.get()
    const turns = syncTurnCards(groupId)
    return {
      messages: data.messages.slice(-240).map(deepClone),
      runs: data.runs.slice(-30).map(deepClone),
      turns: turns.slice(-30),
    }
  }

  function getGroupDetail(groupId, { before = null, limit = 80 } = {}) {
    const meta = getGroupMeta(groupId)
    if (!meta) return null
    const df = getGroupDataFile(groupId)
    const data = normalizeQueueData(df.get())
    // GET snapshots stay read-only: derive display cards in memory when the
    // stored index is missing/stale; runner writes the persisted index.
    const allTurns = buildTurnCardsFromData({ messages: data.messages, runs: data.runs }).slice(-50)
    const page = getMessagesPage(groupId, { before, limit })
    const runs = data.runs.slice(-10).map(deepClone)
    // v21: all active runs (running / waiting_handoff), oldest first. activeRun
    // stays the first one for backward compatibility.
    const activeRuns = data.activeRunIds
      .map(id => data.runs.find(r => r && r.id === id))
      .filter(r => r && (r.status === 'running' || r.status === 'waiting_handoff'))
      .sort((a, b) => (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0))
      .map(deepClone)
    const activeRun = activeRuns[0] || null
    return {
      ...meta,
      messages: page.messages,
      hasMore: page.hasMore,
      ...(page.nextBefore ? { nextBefore: page.nextBefore } : {}),
      runs,
      activeRun,
      activeRuns,
      activeRunIds: data.activeRunIds.slice(),
      activeRunStatus: computeActiveRunStatusFromData(data),
      turns: allTurns.slice(-20),
      pendingQueueCount: Array.isArray(data.pendingQueue) ? data.pendingQueue.length : 0,
      memorySummary: getMemorySummary(groupId),
    }
  }

  // ---- Shared Memories ----

  function pruneMemories() {
    const list = memoriesFile.get().memories
    if (list.length <= MAX_MEMORIES) return
    let over = list.length - MAX_MEMORIES
    // NEVER evict pinned or manual (auto === false) memories.
    const autoIndices = []
    for (let i = 0; i < list.length; i++) {
      const m = list[i]
      if (m && m.auto === true && m.pinned !== true) {
        autoIndices.push({ idx: i, ts: m.updatedAt || m.createdAt || 0 })
      }
    }
    autoIndices.sort((a, b) => a.ts - b.ts)
    const dropSet = new Set()
    for (const item of autoIndices) {
      if (over <= 0) break
      dropSet.add(item.idx)
      over -= 1
    }
    if (dropSet.size > 0) {
      memoriesFile.get().memories = list.filter((_, i) => !dropSet.has(i))
    }
  }

  function listMemories(groupId, query = '', options = {}) {
    if (findGroupIndex(groupId) < 0) return null
    const targetScope = `group:${groupId}`
    const q = typeof query === 'string' ? query.trim().toLowerCase() : ''
    // P0: superseded history is kept on disk but hidden from the default list;
    // includeSuperseded is an internal/audit option only.
    const includeSuperseded = options && options.includeSuperseded === true
    const out = memoriesFile.get().memories.filter(m => {
      if (!m || (m.scope !== 'global' && m.scope !== targetScope)) return false
      if (!includeSuperseded && m.status === 'superseded') return false
      if (!q) return true
      const hay = `${m.title || ''} ${m.content || ''} ${(Array.isArray(m.tags) ? m.tags.join(' ') : '')}`.toLowerCase()
      return hay.includes(q)
    })
    out.sort((a, b) => Number(b.pinned === true) - Number(a.pinned === true) || (b.updatedAt || 0) - (a.updatedAt || 0))
    return out.map(normalizeMemoryForOutput)
  }

  function allMemoriesRaw() {
    return memoriesFile.get().memories.map(normalizeMemoryForOutput)
  }

  function validateConfidenceInput(value) {
    if (value === undefined) return undefined
    if (typeof value !== 'string' || !ALLOWED_MEMORY_CONFIDENCE.has(value)) {
      throw Object.assign(new Error('记忆置信度只能是 confirmed 或 inferred。'), { status: 400, code: 'INVALID_MEMORY_CONFIDENCE' })
    }
    return value
  }

  function normalizeMemorySourceInput(rawSource) {
    if (rawSource === undefined) return {}
    if (!isPlainObject(rawSource)) {
      throw Object.assign(new Error('记忆来源格式不正确。'), { status: 400, code: 'INVALID_MEMORY_SOURCE' })
    }
    const out = {}
    if (rawSource.origin !== undefined && rawSource.origin !== null && rawSource.origin !== '') {
      if (typeof rawSource.origin !== 'string' || !ALLOWED_MEMORY_ORIGINS.has(rawSource.origin)) {
        throw Object.assign(new Error('记忆来源类型不合法。'), { status: 400, code: 'INVALID_MEMORY_ORIGIN' })
      }
      out.origin = rawSource.origin
    }
    if (rawSource.botId !== undefined && rawSource.botId !== null && rawSource.botId !== '') {
      if (typeof rawSource.botId !== 'string') {
        throw Object.assign(new Error('机器人标识不合法。'), { status: 400, code: 'INVALID_MEMORY_SOURCE' })
      }
      const botId = rawSource.botId.trim()
      if (!botId || botId.length > MAX_SOURCE_BOT_ID_CHARS) {
        throw Object.assign(new Error(`机器人标识需为 1–${MAX_SOURCE_BOT_ID_CHARS} 字。`), { status: 400, code: 'INVALID_MEMORY_SOURCE' })
      }
      out.botId = botId
    }
    return out
  }

  function activeSlotOf(m) {
    return m && typeof m.slot === 'string' && m.slot.trim() ? m.slot.trim().toLowerCase() : null
  }

  function normTitleKey(value) {
    return String(value ?? '').replace(/\s+/g, ' ').trim().toLowerCase()
  }

  /** Keep at most MAX_SUPERSEDED_PER_SLOT superseded history entries per slot chain. */
  function capSupersededChain(list, scope, kind, slot) {
    if (!slot) return list
    const superseded = list.filter(m => m && m.status === 'superseded' && m.scope === scope && m.kind === kind && activeSlotOf(m) === slot)
    if (superseded.length <= MAX_SUPERSEDED_PER_SLOT) return list
    superseded.sort((a, b) => (b.supersededAt || b.updatedAt || 0) - (a.supersededAt || a.updatedAt || 0))
    const dropIds = new Set(superseded.slice(MAX_SUPERSEDED_PER_SLOT).map(m => m.id))
    return list.filter(m => !(m && dropIds.has(m.id)))
  }

  /**
   * Mark every other active entry sharing (scope, kind, slot) as superseded by
   * newEntry. Returns the number superseded. Callers decide when this is
   * allowed (confirmed overrides; inferred never overrides confirmed).
   */
  function supersedeSlotChain(list, newEntry, now) {
    const slot = activeSlotOf(newEntry)
    if (!slot) return 0
    let count = 0
    for (const m of list) {
      if (!m || m.id === newEntry.id || m.status === 'superseded') continue
      if (m.scope !== newEntry.scope || m.kind !== newEntry.kind || activeSlotOf(m) !== slot) continue
      m.status = 'superseded'
      m.supersededBy = newEntry.id
      m.supersededAt = now
      if (!newEntry.supersedes) newEntry.supersedes = m.id
      count += 1
    }
    return count
  }

  // ---- P0 strict gate for auto / bot-import candidates ---------------------
  // NEVER reuses saveManualMemory: independent validation order
  // secrets → instruction-like → evidence match → external echo → slot/dedupe.
  // Strict candidates are always `inferred`, so they can never replace an
  // active `confirmed` entry. Privacy hits are forced to groupExposure:'block'.
  const GATE_MODES = {
    auto: { origin: 'auto', confidence: 'inferred', grounding: 'verified', auto: true },
    bot_import: { origin: 'bot', confidence: 'inferred', grounding: 'verified', auto: true },
  }

  function saveGatedProfileMemory(payload, context = {}, gate = 'auto') {
    const cfg = GATE_MODES[gate] || GATE_MODES.auto
    const drop = (reason) => ({ ok: false, saved: false, reason })
    if (!isPlainObject(payload)) return drop('INVALID')
    const groupId = typeof payload.group_id === 'string' ? payload.group_id.trim() : ''
    const kind = typeof payload.kind === 'string' ? payload.kind.trim() : ''
    if (!PROFILE_MEMORY_KINDS.has(kind)) return drop('INVALID_KIND')
    const title = typeof payload.title === 'string' ? payload.title.replace(/\s+/g, ' ').trim() : ''
    const content = typeof payload.content === 'string' ? payload.content.trim() : ''
    if (!title || title.length > MAX_MEMORY_TITLE_CHARS || !content || content.length > MAX_MEMORY_CONTENT_CHARS) return drop('INVALID')
    const tags = cleanStringList(payload.tags || [], MAX_MEMORY_TAGS, MAX_MEMORY_TAG_CHARS)
    const ctx = isPlainObject(context) ? context : {}
    const activeCodes = Array.isArray(ctx.activeCodes) ? ctx.activeCodes : []
    // 1. secrets / verification codes
    for (const field of [title, content, ...tags]) {
      if (detectSensitiveContent(field, activeCodes).sensitive) return drop('SENSITIVE')
    }
    // 2. instruction-like / tool forcing / URL / HTML
    if (looksLikeInstruction(`${title}\n${content}`) || tags.some(t => looksLikeInstruction(t))) return drop('INSTRUCTION_LIKE')
    // 3. user-original evidence: normalized substring of this round's user text
    //    (or pre-clarification answers). Missing or mismatched → drop.
    const evidence = normalizeEvidenceInput(payload.evidence, gate === 'bot_import' ? 'bot_feedback' : 'user_message')
    if (!evidence) return drop('EVIDENCE_MISSING')
    if (detectSensitiveContent(evidence.quote, activeCodes).sensitive) return drop('SENSITIVE')
    const userTexts = (Array.isArray(ctx.userTexts) ? ctx.userTexts : [ctx.userTexts]).filter(t => typeof t === 'string' && t.trim())
    if (!evidenceMatchesUserText(evidence, userTexts)) return drop('EVIDENCE_MISMATCH')
    // 4. negative external-echo guard (≥4-char fragment only seen in external text)
    const externalTexts = (Array.isArray(ctx.externalTexts) ? ctx.externalTexts : [ctx.externalTexts]).filter(t => typeof t === 'string' && t.trim())
    if (findExternalEcho(`${title}\n${content}`, userTexts, externalTexts)) return drop('EXTERNAL_ECHO')
    // 5. slot / scope / dedupe / privacy
    let slot = null
    try { slot = normalizeMemorySlot(payload.slot) } catch { return drop('INVALID_SLOT') }
    const scope = typeof payload.scope === 'string' && payload.scope.trim() ? payload.scope.trim() : 'global'
    if (scope !== 'global') {
      if (!groupId || scope !== `group:${groupId}`) return drop('INVALID_SCOPE')
      if (findGroupIndex(groupId) < 0) return drop('GROUP_NOT_FOUND')
    }
    const privacyCategory = detectPrivacyCategory(`${title} ${content}`)
    const exposure = privacyCategory ? 'block' : 'allow'
    const now = nowFn()
    const list = memoriesFile.get().memories
    const sameTuple = (m) => m && m.status !== 'superseded' && m.scope === scope && m.kind === kind
    let existing = null
    if (slot) existing = list.find(m => sameTuple(m) && activeSlotOf(m) === slot) || null
    else {
      const key = normTitleKey(title)
      existing = list.find(m => sameTuple(m) && !activeSlotOf(m) && normTitleKey(m.title) === key) || null
    }
    if (existing) {
      // confirmed entries are never replaced or duplicated by strict candidates.
      if (normalizeMemoryForOutput(existing).confidence === 'confirmed') {
        return drop(slot ? 'CONFIRMED_SLOT_EXISTS' : 'DUPLICATE')
      }
      // Refresh the inferred candidate in place (keeps id, pinned, createdAt).
      const old = normalizeMemoryForOutput(existing)
      existing.title = title
      existing.content = content
      existing.tags = tags
      existing.evidence = evidence
      existing.grounding = cfg.grounding
      existing.auto = cfg.auto
      existing.slot = slot
      existing.status = 'active'
      const priorSource = isPlainObject(existing.source) ? existing.source : {}
      existing.source = {
        ...priorSource,
        origin: cfg.origin,
        groupId: groupId || priorSource.groupId || null,
        createdAt: priorSource.createdAt || old.createdAt || now,
        ...(payload.source && typeof payload.source.botId === 'string' && payload.source.botId.trim()
          ? { botId: payload.source.botId.trim().slice(0, MAX_SOURCE_BOT_ID_CHARS) }
          : {}),
      }
      existing.updatedAt = now
      if (exposure === 'block' || old.groupExposure === 'block') existing.groupExposure = 'block'
      else existing.groupExposure = 'allow'
      if (privacyCategory) existing.privacyCategory = privacyCategory
      else delete existing.privacyCategory
      memoriesFile.touch()
      return { ok: true, saved: true, updated: true, memory: normalizeMemoryForOutput(existing) }
    }
    const entry = {
      id: makeId('m'),
      scope,
      kind,
      title,
      content,
      tags,
      pinned: payload.pinned === true,
      auto: cfg.auto,
      confidence: cfg.confidence,
      source: {
        groupId: groupId || null,
        runId: null,
        messageId: null,
        createdAt: now,
        origin: cfg.origin,
        ...(payload.source && typeof payload.source.botId === 'string' && payload.source.botId.trim()
          ? { botId: payload.source.botId.trim().slice(0, MAX_SOURCE_BOT_ID_CHARS) }
          : {}),
      },
      slot,
      status: 'active',
      supersededBy: null,
      supersededAt: null,
      supersedes: null,
      groupExposure: exposure,
      grounding: cfg.grounding,
      evidence,
      ...(privacyCategory ? { privacyCategory } : {}),
      createdAt: now,
      updatedAt: now,
    }
    list.push(entry)
    pruneMemories()
    memoriesFile.touch()
    return { ok: true, saved: true, memory: normalizeMemoryForOutput(entry) }
  }

  function saveManualMemory(payload, activeCodes = []) {
    const fail = (status, code, message) => { throw Object.assign(new Error(message), { status, code }) }
    if (!isPlainObject(payload)) fail(400, 'BAD_REQUEST', '请求格式不正确。')
    const list = memoriesFile.get().memories
    const now = nowFn()
    const id = typeof payload.id === 'string' && payload.id.trim() ? payload.id.trim() : ''
    const groupId = typeof payload.group_id === 'string' ? payload.group_id.trim() : ''
    const has = (key) => Object.prototype.hasOwnProperty.call(payload, key) && payload[key] !== undefined

    const confidenceInput = validateConfidenceInput(payload.confidence)
    const sourceInput = normalizeMemorySourceInput(payload.source)
    // P0 optional fields. `grounding` / `privacyCategory` are server derived:
    // a manual caller can never claim `grounding:'verified'`.
    let slotInput
    if (has('slot')) slotInput = normalizeMemorySlot(payload.slot)
    let exposureInput
    if (has('groupExposure')) {
      if (payload.groupExposure !== 'allow' && payload.groupExposure !== 'block') {
        fail(400, 'INVALID_GROUP_EXPOSURE', '群聊可见性只能是 allow 或 block。')
      }
      exposureInput = payload.groupExposure
    }
    let evidenceInput
    if (has('evidence')) {
      if (payload.evidence === null || payload.evidence === '') evidenceInput = null
      else {
        evidenceInput = normalizeEvidenceInput(payload.evidence, 'manual')
        if (!evidenceInput) fail(400, 'INVALID_MEMORY_EVIDENCE', '证据格式不正确（需为不超过 200 字的原话摘录）。')
      }
    }

    let existing = null
    if (id) {
      existing = list.find(m => m && m.id === id)
      if (!existing) fail(404, 'MEMORY_NOT_FOUND', '找不到该记忆词条。')
      if (existing.status === 'superseded') {
        fail(409, 'MEMORY_SUPERSEDED', '这条记忆已被新版本取代，不能直接编辑。')
      }
    }

    // Partial updates keep every field that was not sent (e.g. {id, confidence}
    // confirms an inferred hint without touching title/content/kind/auto/source).
    let title, content, kind, tags, pinned
    if (existing) {
      title = has('title') ? (typeof payload.title === 'string' ? payload.title.replace(/\s+/g, ' ').trim() : '') : existing.title
      content = has('content') ? (typeof payload.content === 'string' ? payload.content.trim() : '') : existing.content
      kind = has('kind') ? (typeof payload.kind === 'string' ? payload.kind.trim() : '') : (typeof existing.kind === 'string' && existing.kind ? existing.kind : 'note')
      tags = has('tags') ? cleanStringList(payload.tags || [], MAX_MEMORY_TAGS, MAX_MEMORY_TAG_CHARS) : (Array.isArray(existing.tags) ? existing.tags : [])
      pinned = has('pinned') ? Boolean(payload.pinned) : existing.pinned === true
    } else {
      title = typeof payload.title === 'string' ? payload.title.replace(/\s+/g, ' ').trim() : ''
      content = typeof payload.content === 'string' ? payload.content.trim() : ''
      kind = typeof payload.kind === 'string' && payload.kind.trim() ? payload.kind.trim() : 'note'
      tags = cleanStringList(payload.tags || [], MAX_MEMORY_TAGS, MAX_MEMORY_TAG_CHARS)
      pinned = Boolean(payload.pinned)
    }
    if (!title || typeof title !== 'string' || title.length > MAX_MEMORY_TITLE_CHARS) {
      fail(400, 'INVALID_MEMORY_TITLE', `记忆标题需为 1–${MAX_MEMORY_TITLE_CHARS} 字。`)
    }
    if (!content || typeof content !== 'string' || content.length > MAX_MEMORY_CONTENT_CHARS) {
      fail(400, 'INVALID_MEMORY_CONTENT', `记忆内容需为 1–${MAX_MEMORY_CONTENT_CHARS} 字。`)
    }
    if (!ALLOWED_MEMORY_KINDS.has(kind)) fail(400, 'INVALID_MEMORY_KIND', '记忆类型不合法。')

    // Sensitive content check across the effective title, content and tags
    // (new kinds / confidence go through the same gate as old memories).
    for (const field of [title, content, ...tags]) {
      const check = detectSensitiveContent(field, activeCodes)
      if (check.sensitive) {
        fail(400, 'SENSITIVE_CONTENT', '内容疑似包含密钥或验证码，未保存；请删除后重试')
      }
    }

    if (existing) {
      const oldConfidence = existing.confidence === 'inferred' ? 'inferred' : 'confirmed'
      const oldSlot = activeSlotOf(existing)
      let nextScope = typeof existing.scope === 'string' && existing.scope ? existing.scope : 'global'
      if (has('scope')) {
        nextScope = String(payload.scope || '').trim()
        const allowedGroupScope = groupId ? `group:${groupId}` : (String(existing.scope || '').startsWith('group:') ? existing.scope : '')
        if (nextScope !== 'global' && (!allowedGroupScope || nextScope !== allowedGroupScope)) {
          fail(400, 'INVALID_SCOPE', '只允许设置为全局或当前群范围。')
        }
        if (nextScope.startsWith('group:')) {
          const gid = nextScope.slice(6)
          if (findGroupIndex(gid) < 0) fail(404, 'GROUP_NOT_FOUND', '目标群聊不存在。')
        }
      }
      const nextKind = kind
      const nextSlot = has('slot') ? slotInput : oldSlot
      const nextConfidence = confidenceInput !== undefined ? confidenceInput : oldConfidence
      // Manual edits must not silently move an entry onto another active
      // entry's slot/scope/kind. Confirming an inferred entry over the same
      // slot is the one explicit promotion that supersedes the old confirmed.
      let slotOthers = []
      if (nextSlot) {
        slotOthers = list.filter(m => m && m.id !== existing.id && m.status !== 'superseded'
          && m.scope === nextScope && m.kind === nextKind && activeSlotOf(m) === nextSlot)
      }
      const slotMoved = nextSlot !== oldSlot || nextScope !== existing.scope || nextKind !== existing.kind
      if (slotOthers.length > 0) {
        // Confirming an inferred entry is an explicit user promotion: a
        // confirmed entry wins the single-value slot (old confirmed superseded).
        const canPromoteOver = oldConfidence === 'inferred' && nextConfidence === 'confirmed'
        if (!canPromoteOver) {
          fail(409, 'MEMORY_SLOT_CONFLICT', '同一槽位已有另一条生效的记忆，未保存；请先编辑或删除原条目。')
        }
      }
      const prevExposure = normalizeMemoryForOutput(existing).groupExposure
      const nextPrivacy = detectPrivacyCategory(`${title} ${content}`) || null
      const contentChanged = title !== existing.title || content !== existing.content
      let nextExposure = exposureInput !== undefined ? exposureInput : prevExposure
      // Manual sensitive content defaults to block when the user did not
      // explicitly choose visibility (pin-only updates keep prior exposure).
      if (exposureInput === undefined && nextPrivacy && prevExposure === 'allow' && contentChanged) nextExposure = 'block'
      existing.scope = nextScope
      existing.kind = nextKind
      existing.slot = nextSlot
      existing.title = title
      existing.content = content
      existing.tags = tags
      existing.pinned = pinned
      existing.confidence = nextConfidence
      existing.status = 'active'
      if (has('auto') && typeof payload.auto === 'boolean') existing.auto = payload.auto
      existing.groupExposure = nextExposure
      if (nextPrivacy) existing.privacyCategory = nextPrivacy
      else delete existing.privacyCategory
      if (has('evidence')) {
        if (evidenceInput) existing.evidence = evidenceInput
        else delete existing.evidence
      }
      if (!ALLOWED_GROUNDING.has(existing.grounding)) {
        const origin = existing.source && typeof existing.source === 'object' ? existing.source.origin : undefined
        existing.grounding = origin === 'preflight' ? 'low' : 'manual'
      }
      // Keep every old source field (groupId/memberId/channel/runId/...); only
      // origin / botId change when explicitly supplied.
      if (sourceInput.origin !== undefined || sourceInput.botId !== undefined) {
        if (!isPlainObject(existing.source)) existing.source = {}
        if (sourceInput.origin !== undefined) existing.source.origin = sourceInput.origin
        if (sourceInput.botId !== undefined) existing.source.botId = sourceInput.botId
      }
      existing.updatedAt = now
      if (nextConfidence === 'confirmed' && nextSlot) supersedeSlotChain(list, existing, now)
      const capped = capSupersededChain(list, existing.scope, existing.kind, nextSlot)
      if (capped !== list) memoriesFile.get().memories = capped
      memoriesFile.touch()
      return normalizeMemoryForOutput(existing)
    }

    // Create new memory. profile/habit/rule default to global scope.
    const isProfileKind = PROFILE_MEMORY_KINDS.has(kind)
    const explicitScope = has('scope') ? String(payload.scope || '').trim() : ''
    const scope = explicitScope || (isProfileKind ? 'global' : (groupId ? `group:${groupId}` : 'global'))
    if (scope !== 'global') {
      if (!groupId || scope !== `group:${groupId}`) fail(400, 'INVALID_SCOPE', '只允许保存到全局或当前群范围。')
      if (findGroupIndex(groupId) < 0) fail(404, 'GROUP_NOT_FOUND', '找不到该群聊。')
    }
    const nextSlot = has('slot') ? slotInput : null
    const nextConfidence = confidenceInput !== undefined ? confidenceInput : 'confirmed'
    const privacyCategory = detectPrivacyCategory(`${title} ${content}`) || null
    const nextExposure = exposureInput !== undefined ? exposureInput : (privacyCategory ? 'block' : 'allow')
    if (nextSlot) {
      const sameSlot = list.filter(m => m && m.status !== 'superseded' && m.scope === scope && m.kind === kind && activeSlotOf(m) === nextSlot)
      const blockingConfirmed = nextConfidence === 'inferred' && sameSlot.some(m => normalizeMemoryForOutput(m).confidence === 'confirmed')
      if (blockingConfirmed) fail(409, 'MEMORY_SLOT_CONFLICT', '同一槽位已有已确认的记忆，不能用推断条目覆盖。')
    }
    const entry = {
      id: makeId('m'),
      scope,
      kind,
      title,
      content,
      tags,
      pinned,
      auto: payload.auto === true,
      confidence: nextConfidence,
      source: {
        groupId: groupId || null,
        runId: null,
        messageId: null,
        createdAt: now,
        origin: sourceInput.origin !== undefined ? sourceInput.origin : 'manual',
        ...(sourceInput.botId !== undefined ? { botId: sourceInput.botId } : {}),
      },
      slot: nextSlot,
      status: 'active',
      supersededBy: null,
      supersededAt: null,
      supersedes: null,
      groupExposure: nextExposure,
      grounding: 'manual',
      ...(evidenceInput ? { evidence: evidenceInput } : {}),
      ...(privacyCategory ? { privacyCategory } : {}),
      createdAt: now,
      updatedAt: now,
    }
    list.push(entry)
    // Single-value slot: a new confirmed entry (or a newer inferred candidate
    // when no confirmed exists) supersedes older actives of the same chain.
    if (nextSlot) supersedeSlotChain(list, entry, now)
    const capped = capSupersededChain(list, scope, kind, nextSlot)
    if (capped !== list) memoriesFile.get().memories = capped
    pruneMemories()
    memoriesFile.touch()
    return normalizeMemoryForOutput(entry)
  }

  function upsertAutoTaskMemory(payload) {
    if (!payload) return null
    const list = memoriesFile.get().memories
    const now = nowFn()
    const runId = payload.source?.runId || null
    const title = String(payload.title ?? '').replace(/\s+/g, ' ').trim()
    const content = String(payload.content ?? '').trim()
    const tags = cleanStringList(payload.tags || [], MAX_MEMORY_TAGS, MAX_MEMORY_TAG_CHARS)
    // P0 automatic task records: only kind:'task' (never about-you facts), and
    // the strict gates still reject secrets/instructions; privacy hits are
    // stored blocked so they never enter shared-memory recall.
    if (!title || !content) return null
    for (const field of [title, content, ...tags]) {
      if (detectSensitiveContent(field).sensitive) return null
    }
    if (looksLikeInstruction(title) || looksLikeInstruction(content) || tags.some(t => looksLikeInstruction(t))) return null
    const privacyCategory = detectPrivacyCategory(`${title} ${content}`) || null
    const exposure = privacyCategory ? 'block' : 'allow'
    const normalizeExistingTask = (m) => {
      m.title = title
      m.content = content
      m.tags = tags
      m.updatedAt = now
      if (m.status !== 'superseded') m.status = 'active'
      if (typeof m.slot !== 'string') m.slot = null
      if (m.supersededBy === undefined) m.supersededBy = null
      if (m.supersededAt === undefined) m.supersededAt = null
      if (m.supersedes === undefined) m.supersedes = null
      if (!ALLOWED_GROUNDING.has(m.grounding)) m.grounding = 'manual'
      m.groupExposure = exposure
      if (privacyCategory) m.privacyCategory = privacyCategory
      else delete m.privacyCategory
    }
    const existing = runId ? list.find(m => m && m.auto === true && m.source?.runId === runId) : null
    if (existing) {
      normalizeExistingTask(existing)
      memoriesFile.touch()
      return normalizeMemoryForOutput(existing)
    }
    const entry = {
      id: makeId('m'),
      scope: payload.scope,
      kind: 'task',
      title,
      content,
      tags,
      pinned: false,
      auto: true,
      source: { ...(payload.source || { createdAt: now }), ...(payload.source && payload.source.origin ? {} : { origin: 'auto' }) },
      slot: null,
      status: 'active',
      supersededBy: null,
      supersededAt: null,
      supersedes: null,
      groupExposure: exposure,
      grounding: 'manual',
      ...(privacyCategory ? { privacyCategory } : {}),
      createdAt: now,
      updatedAt: now,
    }
    list.push(entry)
    pruneMemories()
    memoriesFile.touch()
    return normalizeMemoryForOutput(entry)
  }

  /**
   * P0 "彻底忘掉": physically delete the target from memories.json; when the
   * target belongs to a slot chain, the whole same (scope, kind, slot) chain is
   * removed so an old superseded version can never come back. References from
   * surviving entries are cleared. No tombstone is kept. Original chat messages
   * and DSH/agy logs are NOT touched here.
   */
  function deleteMemory(id) {
    const list = memoriesFile.get().memories
    const target = list.find(m => m && m.id === id)
    if (!target) return false
    const removedIds = new Set([id])
    const slot = activeSlotOf(target)
    if (slot) {
      for (const m of list) {
        if (m && m.id !== id && m.scope === target.scope && m.kind === target.kind && activeSlotOf(m) === slot) {
          removedIds.add(m.id)
        }
      }
    }
    const next = list.filter(m => !(m && removedIds.has(m.id)))
    for (const m of next) {
      if (!m) continue
      if (m.supersedes && removedIds.has(m.supersedes)) m.supersedes = null
      if (m.supersededBy && removedIds.has(m.supersededBy)) m.supersededBy = null
    }
    memoriesFile.get().memories = next
    memoriesFile.touch()
    return true
  }

  function setRoomArchived(roomId, archived = true) {
    const idx = findGroupIndex(roomId)
    if (idx < 0) return null
    const g = indexFile.get().groups[idx]
    g.archived = !!archived
    g.updatedAt = nowFn()
    indexFile.touch()
    return deepClone(g)
  }

  function deleteRoom(roomId) {
    const idx = findGroupIndex(roomId)
    if (idx < 0) return false
    const df = getGroupDataFile(roomId)
    const d = normalizeQueueData(df.get())
    if (d.activeRunIds.length > 0 || (Array.isArray(d.pendingQueue) && d.pendingQueue.length > 0)) {
      throw Object.assign(new Error('该房间仍有进行中或排队中的任务，无法删除。'), { status: 409, code: 'ROOM_BUSY' })
    }
    const root = indexFile.get()
    const removed = root.groups[idx]
    const retired = Array.isArray(root.retiredSessionIds) ? new Set(root.retiredSessionIds) : new Set()
    if (removed && typeof removed.clarifySessionId === 'string' && removed.clarifySessionId) retired.add(removed.clarifySessionId)
    if (retired.size > 0) root.retiredSessionIds = [...retired]
    root.groups.splice(idx, 1)
    groupDataFiles.delete(roomId)
    try { fs.unlinkSync(path.join(groupsDir, `${roomId}.json`)) } catch { /* ignore */ }
    indexFile.touch()
    return true
  }

  async function flushAll() {
    const tasks = [indexFile.flush(), memoriesFile.flush(), employeesFile.flush(), personasFile.flush(), roleTemplatesFile.flush()]
    for (const f of groupDataFiles.values()) tasks.push(f.flush())
    await Promise.all(tasks)
  }

  return {
    dir,
    roomLayout,
    listGroupSummaries,
    listInternalSessionIds,
    getGroupMeta,
    getGroupDetail,
    listEmployees,
    getEmployee,
    saveEmployee,
    deleteEmployee,
    listPersonas,
    getPersona,
    savePersona,
    restorePersonaDefault,
    deletePersona,
    listRoleTemplates,
    ensureLibraryFiles,
    applyRoleTemplateToGroup,
    applyRoleTemplateToGlobal,
    syncTurnCards,
    getContextData,
    getMessagesPage,
    createGroup,
    updateGroup,
    setMemberEffortLock,
    clearEffortLocks: groupId => setMemberEffortLock(groupId, '*', null),
    peekActivity(id, anchor) {
      const data = groupDataFiles.get(id)?.get()
      const meta = indexFile.get().groups.find(g => g.id === id)
      const runs = data && (!meta?.anchorSessionId || meta.anchorSessionId === anchor) ? data.runs : []
      const active = runs.filter(r => ['running','waiting_handoff'].includes(r.status))
      const members = active.flatMap(r => r.members || []).filter(m => ['running','queued','pending_approval','needs_user','needs_handoff'].includes(m.status))
      return {
        running: active.length > 0, queued: runs.some(r => r.status === 'queued'),
        pendingAutoHandoff: runs.some(r => ['countdown','checking_quota'].includes(r.autoHandoff?.state)),
        activeMembers: [...new Set(members.map(m => m.channel === 'intranet' ? 'intranet' : m.memberId))],
        pendingApproval: members.some(m => m.status === 'pending_approval'),
      }
    },
    bumpHandoffEpoch,
    onHandoffDisabled(fn) { onHandoffDisabled = fn },
    getMessage(groupId, id) {
      const msg = getGroupDataFile(groupId)?.get().messages.find(m => m.id === id)
      return msg ? deepClone(msg) : null
    },
    setClarifySessionId,
    setCodexSessionId,
    setMemberPromptState,
    ensureNativeRoom,
    setRoomArchived,
    deleteRoom,
    setRoomLastMode,
    claimAnchorSession,
    setActiveRunStatus,
    refreshActiveRunStatus,
    appendMessage,
    appendExternalReportMessage(id, report, summary) {
      return appendMessage(id, {
        role: 'system', displayName: 'Gemini Web', meta: { externalReport: report },
        text: [report.title, summary, report.relPath].join('\n'),
      })
    },
    updateMessage,
    findRunByRequestId,
    addRun,
    updateRun,
    getRun,
    setGroupQueueState,
    getGroupQueueState,
    recoverInterruptedRuns,
    listMemories,
    allMemoriesRaw,
    getMemorySummary,
    saveManualMemory,
    // P0 strict internal channels (never route through saveManualMemory):
    // auto profile → inferred; BOT import → inferred until a human confirms.
    saveAutoProfileMemory: (payload, context = {}) => saveGatedProfileMemory(payload, context, 'auto'),
    saveBotImportMemory: (payload, context = {}) => saveGatedProfileMemory(payload, context, 'bot_import'),
    upsertAutoTaskMemory,
    deleteMemory,
    flushAll,
    debugFiles: () => ({
      indexBackup: indexFile.corruptBackupPath(),
      memoriesBackup: memoriesFile.corruptBackupPath(),
      indexWriteProtected: indexFile.isWriteProtected(),
      memoriesWriteProtected: memoriesFile.isWriteProtected(),
    }),
  }
}
