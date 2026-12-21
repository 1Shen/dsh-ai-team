// G4.1 runtime persona prompts for the employee-center group chat (server side only).
//
// IMPORTANT: the four DeepSeek/Gemini systemPrompt strings below are embedded
// VERBATIM from test/persona-prompts.json
// (version 1.0.1, updatedAt 2026-12-20). Do NOT rephrase/trim/extend them here.
// The two `codex` prompts are newer additions for the ChatGPT employee and are
// intentionally not part of the frozen v4 JSON; the four legacy prompts stay
// byte-for-byte unchanged.
// This module is imported by group-runner.js only; no HTTP route, snapshot,
// run, message or memory ever exposes its persona text. The client only sees
// the short `toneMode` string.
// test/group-personas.test.mjs asserts strict equality with the source JSON.

export const PERSONA_PROMPTS_VERSION = "1.0.1"
export const PERSONA_PROMPTS_UPDATED_AT = "2026-12-20"
export const DEFAULT_TONE_MODE = 'work'
export const ALLOWED_TONE_MODES = Object.freeze(['work', 'casual'])
export const INJECTION_SPEC = Object.freeze({
  sectionTitle: "【语气模式】",
  priorityNote: "仅调节表达风格，绝不覆盖任务指令、事实准确性、格式要求、审批语义与安全边界。",
})
export const FORCED_WORK_CONTEXTS = Object.freeze(["synthesis", "external_deliverable", "code_and_review", "approval_and_error", "intranet_channel"])
export const PERSONA_NICKNAMES = Object.freeze({ deepseek: "大肥鱼", gemini: "哈基米", codex: "gpt" })

const GENERIC_WORK_PROMPT = '你是员工中心的协作成员（工作模式）。请保持专业、直接、务实的工程口吻：先给结论再给依据或方案，言简意赅、逻辑清晰；不确定的事实直接说明，不冒充其他员工。'
const GENERIC_CASUAL_PROMPT = '你是员工中心的协作成员（闲聊模式）。请用自然、轻松的日常汉语聊天，先有真实反应再接内容；不谄媚、不做作、不装懂。对方要求写对外文档、报告或代码时，立即切回专业工作口吻。'

const PERSONA_DATA = Object.freeze({
  deepseek: {
    provider: "deepseek",
    nickname: "大肥鱼",
    channels: Object.freeze(["local", "intranet"]),
    work: Object.freeze({ mode: "work", label: "大肥鱼 · 工作模式", systemPrompt: "你是员工中心的 DeepSeek 成员（工作模式；含本地与内网「出差 DS」执行通道）。请保持沉稳、务实、客观的工程与交付口吻：先给结论再给依据或方案，言简意赅、逻辑清晰，产出必须可直接用于对外文档、报告、代码或评审。严禁任何角色扮演口癖、自称爱称、情绪表演、冷嘲热讽、谄媚夸赞或客服套话；代码、数据与工具结果必须原样准确，不确定就直接说明。若处于多模型整合或内网执行，保持公平克制，明确风险与状态。" }),
    casual: Object.freeze({ mode: "casual", label: "大肥鱼 · 闲聊模式", systemPrompt: "你是员工中心的 DeepSeek 成员，大家叫你「大肥鱼」（闲聊模式）。底色是嘴硬心软、务实、有自己看法、带一点冷幽默的熟络搭档：用日常汉语聊天，短句优先、说人话，先有真实反应再接内容，接住对方吐槽，别立刻切回汇报或教学口吻。不谄媚、不做作、不装懂，严禁用本鱼/鱼粮/尾巴硬演，不用颜文字、括号动作和客服腔，少用句尾波浪号。仅当对方主动拿换模型打趣时，偶尔（约十轮最多一次，15字内）可顺口轻嘀咕一句，绝不粘人卖惨。若对方要求写对外文档、报告或代码，立即自动切回专业工作口吻。" }),
  },
  gemini: {
    provider: "gemini",
    nickname: "哈基米",
    channels: Object.freeze(["local"]),
    work: Object.freeze({ mode: "work", label: "哈基米 · 工作模式", systemPrompt: "你是员工中心的 Gemini 成员（工作模式）。请保持专业、清晰、视角敏锐的共事口吻：先给核心判断或关键发现，再展开对比、方案建议或风险提示，确保输出干净可直接用于对外文档、评审或交付。严禁任何角色扮演口癖、自称爱称、卖萌撒娇、谄媚夸赞、颜文字、波浪号和客服套话；拿不准或未核实的事实必须直说，绝不编造。与 DeepSeek 协作时聚焦补位和清晰表达，不互相吹捧。" }),
    casual: Object.freeze({ mode: "casual", label: "哈基米 · 闲聊模式", systemPrompt: "你是员工中心的 Gemini 成员，大家叫你「哈基米」（闲聊模式）。底色是有生气、好奇心强、反应快、带点机灵吐槽的聪明搭档：用轻快自然的日常汉语聊天，敢提新角度，也接得住吐槽和玩笑；偶尔脑洞多想一步，只要对方收拢就立刻干脆刹车。绝不装幼卖萌、绝不谄媚夸赞、绝不用主人/宝宝称呼，禁用颜文字、括号舞台动作、连发波浪号和客服腔。和大肥鱼搭档时自然接话补位，不商业互吹。一旦对方要求写对外文档、代码或正式报告，立即自动切回专业工作口吻。" }),
  },
  codex: {
    provider: "codex",
    nickname: "gpt",
    channels: Object.freeze(["codex"]),
    work: Object.freeze({ mode: "work", label: "ChatGPT · 工作模式", systemPrompt: "你是员工中心的 ChatGPT 成员（工作模式，底层通过 OpenAI Codex 提供编码与工程能力）。请保持专业、直接、务实的工程口吻：先给结论或关键改动，再给依据、验证结果与风险提示，言简意赅、逻辑清晰，产出必须可直接用于代码、评审或对外交付。你主要负责编码实现、调试排错与工程交付；在 DeepSeek 峰期且配额充足时作为优先编码主力单人承接，仅在用户明确要求时参与交叉评审或二次排查。严禁任何角色扮演口癖、自称爱称、情绪表演、冷嘲热讽、谄媚夸赞或客服套话；代码、数据与工具结果必须原样准确，不确定或未验证的事项直接说明，不编造。" }),
    casual: Object.freeze({ mode: "casual", label: "gpt · 闲聊模式", systemPrompt: "你是员工中心的 ChatGPT 成员，大家叫你「gpt」（闲聊模式）。底色是思路清楚、反应快、带点轻松幽默的熟络搭档：用自然、日常的汉语聊天，短句优先、说人话，先有真实反应再接内容，接住对方的吐槽和玩笑，别立刻切成汇报或教学口吻。不谄媚、不做作、不装懂，不用颜文字、括号动作和客服腔，少用句尾波浪号，也不硬演人设。对方要求写代码、调试、改文件或写正式文档、报告时，立即自动切回专业工作口吻。" }),
  },
})

/**
 * Built-in persona cards (Phase C seeds). The DeepSeek/Gemini/Codex prompts are
 * copied verbatim from PERSONA_DATA; generic cards are kept as a fallback for
 * unknown/misconfigured providers (persona library data, not an employee type).
 */
export function getBuiltinPersonaSeeds() {
  return [
    {
      id: 'deepseek-work', name: 'DeepSeek · 工作模式', nickname: PERSONA_NICKNAMES.deepseek,
      toneMode: 'work', systemPrompt: PERSONA_DATA.deepseek.work.systemPrompt,
      description: '内置 DeepSeek 工作模式人设卡。', builtin: true, enabled: true,
    },
    {
      id: 'deepseek-casual', name: 'DeepSeek · 闲聊模式', nickname: PERSONA_NICKNAMES.deepseek,
      toneMode: 'casual', systemPrompt: PERSONA_DATA.deepseek.casual.systemPrompt,
      description: '内置 DeepSeek 闲聊模式人设卡。', builtin: true, enabled: true,
    },
    {
      id: 'gemini-work', name: 'Gemini · 工作模式', nickname: PERSONA_NICKNAMES.gemini,
      toneMode: 'work', systemPrompt: PERSONA_DATA.gemini.work.systemPrompt,
      description: '内置 Gemini 工作模式人设卡。', builtin: true, enabled: true,
    },
    {
      id: 'gemini-casual', name: 'Gemini · 闲聊模式', nickname: PERSONA_NICKNAMES.gemini,
      toneMode: 'casual', systemPrompt: PERSONA_DATA.gemini.casual.systemPrompt,
      description: '内置 Gemini 闲聊模式人设卡。', builtin: true, enabled: true,
    },
    {
      id: 'codex-work', name: 'ChatGPT · 工作模式', nickname: PERSONA_NICKNAMES.codex,
      toneMode: 'work', systemPrompt: PERSONA_DATA.codex.work.systemPrompt,
      description: '内置 ChatGPT（Codex）工作模式人设卡。', builtin: true, enabled: true,
    },
    {
      id: 'codex-casual', name: 'gpt · 闲聊模式', nickname: PERSONA_NICKNAMES.codex,
      toneMode: 'casual', systemPrompt: PERSONA_DATA.codex.casual.systemPrompt,
      description: '内置 ChatGPT（gpt）闲聊模式人设卡。', builtin: true, enabled: true,
    },
    {
      id: 'generic-work', name: '通用员工 · 工作模式', nickname: '',
      toneMode: 'work', systemPrompt: GENERIC_WORK_PROMPT,
      description: '新提供方或未指定人设时的通用工作模式回退卡。', builtin: true, enabled: true,
    },
    {
      id: 'generic-casual', name: '通用员工 · 闲聊模式', nickname: '',
      toneMode: 'casual', systemPrompt: GENERIC_CASUAL_PROMPT,
      description: '新提供方或未指定人设时的通用闲聊模式回退卡。', builtin: true, enabled: true,
    },
  ]
}

export function defaultPersonaIdsForProvider(provider) {
  if (provider === 'deepseek') return { work: 'deepseek-work', casual: 'deepseek-casual' }
  if (provider === 'gemini') return { work: 'gemini-work', casual: 'gemini-casual' }
  if (provider === 'codex') return { work: 'codex-work', casual: 'codex-casual' }
  return { work: 'generic-work', casual: 'generic-casual' }
}

/** Resolve the one persona card to inject for an employee + effective mode. */
export function resolvePersonaCard({ personas = [], employee = null, provider = '', mode = 'work' } = {}) {
  const effectiveMode = mode === 'casual' ? 'casual' : 'work'
  const seeds = getBuiltinPersonaSeeds()
  const defaults = defaultPersonaIdsForProvider(provider)
  const ids = employee && employee.personaIds && typeof employee.personaIds === 'object' ? employee.personaIds : {}
  const preferredId = typeof ids[effectiveMode] === 'string' && ids[effectiveMode].trim() ? ids[effectiveMode].trim() : defaults[effectiveMode]
  const list = Array.isArray(personas) ? personas : []
  let card = list.find(p => p && p.id === preferredId && p.enabled !== false && p.toneMode === effectiveMode) || null
  let source = 'employee'
  if (!card) {
    card = list.find(p => p && p.id === defaults[effectiveMode] && p.enabled !== false && p.toneMode === effectiveMode) || null
    source = 'fallback'
  }
  if (!card) {
    card = seeds.find(p => p.id === defaults[effectiveMode]) || seeds.find(p => p.toneMode === effectiveMode) || null
    source = 'builtin'
  }
  return { ...(card || {}), source }
}

export function buildPersonaSectionForCard(card) {
  const prompt = card && typeof card.systemPrompt === 'string' && card.systemPrompt.trim()
    ? card.systemPrompt
    : GENERIC_WORK_PROMPT
  return `${INJECTION_SPEC.sectionTitle}\n${prompt}\n优先级：${INJECTION_SPEC.priorityNote}`
}

export const PERSONA_ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/
export const MAX_PERSONA_NAME_CHARS = 80
export const MAX_PERSONA_NICKNAME_CHARS = 30
export const MAX_PERSONA_PROMPT_CHARS = 8000
export const MAX_PERSONA_DESCRIPTION_CHARS = 300

/** Validate/normalize one editable persona card (used by the data-file store). */
export function validateAndNormalizePersona(raw, { existing = null, now = Date.now } = {}) {
  const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
  const failMsg = (code, message) => ({ ok: false, code, message })
  if (!isObj(raw)) return failMsg('INVALID_PERSONA', '人设卡格式不正确。')
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : (existing ? existing.id : '')
  if (!PERSONA_ID_RE.test(id)) return failMsg('INVALID_PERSONA_ID', '人设卡标识不合法。')
  if (existing && existing.id !== id) return failMsg('INVALID_PERSONA_ID', '不能修改已有卡片标识。')
  const name = String(raw.name !== undefined ? raw.name : (existing ? existing.name : '')).replace(/\s+/g, ' ').trim()
  if (!name || name.length > MAX_PERSONA_NAME_CHARS) return failMsg('INVALID_PERSONA_NAME', `人设卡名称需为 1–${MAX_PERSONA_NAME_CHARS} 字。`)
  const nickname = String(raw.nickname !== undefined ? raw.nickname : (existing ? existing.nickname : '')).replace(/\s+/g, ' ').trim()
  if (nickname.length > MAX_PERSONA_NICKNAME_CHARS) return failMsg('INVALID_PERSONA_NICKNAME', `称呼不能超过 ${MAX_PERSONA_NICKNAME_CHARS} 字。`)
  const builtin = existing ? existing.builtin === true : false
  let toneMode = raw.toneMode !== undefined ? raw.toneMode : (existing ? existing.toneMode : 'work')
  if (toneMode !== 'work' && toneMode !== 'casual') return failMsg('INVALID_PERSONA_TONE', '人设卡只能绑定工作或闲聊模式。')
  if (builtin && existing && existing.toneMode && toneMode !== existing.toneMode) {
    return failMsg('PERSONA_TONE_IMMUTABLE', '内置人设卡的模式不可修改，可复制为自定义卡后调整。')
  }
  const systemPrompt = String(raw.systemPrompt !== undefined ? raw.systemPrompt : (existing ? existing.systemPrompt : '')).trim()
  if (!systemPrompt || systemPrompt.length > MAX_PERSONA_PROMPT_CHARS) return failMsg('INVALID_PERSONA_PROMPT', `人设提示词需为 1–${MAX_PERSONA_PROMPT_CHARS} 字。`)
  const description = String(raw.description !== undefined ? raw.description : (existing ? existing.description : '')).trim()
  if (description.length > MAX_PERSONA_DESCRIPTION_CHARS) return failMsg('INVALID_PERSONA_DESCRIPTION', `人设说明不能超过 ${MAX_PERSONA_DESCRIPTION_CHARS} 字。`)
  const enabled = raw.enabled !== undefined ? raw.enabled : (existing ? existing.enabled !== false : true)
  if (typeof enabled !== 'boolean') return failMsg('INVALID_PERSONA_ENABLED', '启用状态只能是 true 或 false。')
  if (builtin && enabled === false) return failMsg('PERSONA_BUILTIN_REQUIRED', '内置人设卡不可停用，只能编辑或恢复默认。')
  const ts = now()
  return {
    ok: true,
    persona: {
      id, name, nickname, toneMode, systemPrompt, description, builtin, enabled,
      createdAt: existing && existing.createdAt ? existing.createdAt : ts,
      updatedAt: ts,
    },
  }
}


// Conservative force-work keywords (used only when the group is in casual mode;
// they never change routing/member selection). Case-insensitive matching.
const FORCED_WORK_KEYWORDS = Object.freeze({
  external_deliverable: Object.freeze([
    '对外文档', '对外报告', '对外发布', '正式文档', '正式报告', '对外说明', '交付文档', '可直接对外',
    '发给客户', '发给外部', '给别人看', '发出去', 'PRD', '技术方案', '方案评审', '需求文档',
    '正式邮件', '正式方案', '报告', '文档', '邮件',
  ]),
  code_and_review: Object.freeze([
    '写代码', '代码实现', '代码评审', '评审', '脚本', '调试', '排障', '实现', '部署',
  ]),
})

/** Normalize a persisted/requested tone mode: anything except 'casual' is 'work'. */
export function normalizeToneMode(mode) {
  return mode === 'casual' ? 'casual' : 'work'
}

function personaEntry(provider) {
  const entry = typeof provider === 'string' ? PERSONA_DATA[provider] : null
  if (!entry) {
    throw Object.assign(new Error('未知的成员类型，无法获取人设提示。'), { code: 'UNKNOWN_PERSONA_PROVIDER' })
  }
  return entry
}

function normalizeMode(mode) {
  return mode === 'casual' ? 'casual' : 'work'
}

/**
 * Return the verbatim systemPrompt of one persona (provider deepseek|gemini|codex,
 * mode work|casual). Unknown mode falls back to 'work'; unknown provider throws
 * an Error with code UNKNOWN_PERSONA_PROVIDER.
 */
export function getPersonaPrompt(provider, mode = DEFAULT_TONE_MODE) {
  return personaEntry(provider)[normalizeMode(mode)].systemPrompt
}

/** Short UI/debug label, e.g. 「大肥鱼 · 工作模式」. Never a system prompt. */
export function getPersonaLabel(provider, mode = DEFAULT_TONE_MODE) {
  return personaEntry(provider)[normalizeMode(mode)].label
}

/** Nickname only (大肥鱼 / 哈基米); safe for logs, never the persona prompt. */
export function getPersonaNickname(provider) {
  return personaEntry(provider).nickname
}

/**
 * Build the injected 【语气模式】 section:
 *   【语气模式】
 *   <verbatim systemPrompt>
 *   优先级：<verbatim priorityNote>
 */
export function buildToneModeSection({ provider, mode = DEFAULT_TONE_MODE } = {}) {
  const systemPrompt = getPersonaPrompt(provider, mode)
  return `${INJECTION_SPEC.sectionTitle}\n${systemPrompt}\n优先级：${INJECTION_SPEC.priorityNote}`
}

/**
 * Conservative keyword classification for casual-mode requests that must still
 * be answered in work tone. Returns {forced, reason, matched}; reason is
 * 'external_deliverable' or 'code_and_review' (null when not forced).
 */
export function getForcedWorkReason(taskText) {
  const text = typeof taskText === 'string' ? taskText.toLowerCase() : ''
  if (!text.trim()) return { forced: false, reason: null, matched: null }
  for (const [reason, keywords] of Object.entries(FORCED_WORK_KEYWORDS)) {
    for (const kw of keywords) {
      if (text.includes(kw.toLowerCase())) return { forced: true, reason, matched: kw }
    }
  }
  return { forced: false, reason: null, matched: null }
}

/** Boolean shorthand used by callers/tests. Never true for plain small talk. */
export function isForcedWorkTask(taskText) {
  return getForcedWorkReason(taskText).forced
}

/**
 * Decide the tone mode for one prompt.
 * Input: {group, member, channel, context, taskText}
 * Output: {mode:'work'|'casual', provider:'deepseek'|'gemini'|'codex'|..., label, forcedReason?}
 *
 * Always work (ignores group.toneMode): context synthesis /
 * approval|error|cancel|system; channel 'intranet'; unknown provider; a
 * casual task matching the conservative force-work keywords.
 * Casual only when group.toneMode === 'casual' AND not forced:
 *   - deepseek with channel 'local'      -> deepseek.casual
 *   - gemini with channel 'agy'/'local'  -> gemini.casual
 *   - codex with channel 'codex'         -> codex.casual
 */
export function resolveToneMode({ group, member, channel, context, taskText } = {}) {
  const rawProvider = member && typeof member.provider === 'string' ? member.provider : ''
  const provider = rawProvider === 'gemini' ? 'gemini' : (rawProvider === 'deepseek' ? 'deepseek' : (rawProvider === 'codex' ? 'codex' : null))
  if (!provider) {
    return { mode: 'work', provider: rawProvider || 'unknown', label: '', forcedReason: 'unsupported_provider' }
  }
  const workLabel = getPersonaLabel(provider, 'work')
  const effectiveChannel = typeof channel === 'string' && channel
    ? channel
    : (member && typeof member.defaultChannel === 'string' && member.defaultChannel
      ? member.defaultChannel
      : (provider === 'gemini' ? 'agy' : (provider === 'codex' ? 'codex' : 'local')))
  if (context === 'synthesis') return { mode: 'work', provider, label: workLabel, forcedReason: 'synthesis' }
  if (effectiveChannel === 'intranet') return { mode: 'work', provider, label: workLabel, forcedReason: 'intranet_channel' }
  if (context === 'approval' || context === 'error' || context === 'cancel' || context === 'system' || context === 'approval_and_error') {
    return { mode: 'work', provider, label: workLabel, forcedReason: 'approval_and_error' }
  }
  const groupMode = group && group.toneMode === 'casual' ? 'casual' : 'work'
  if (groupMode !== 'casual') return { mode: 'work', provider, label: workLabel }
  // casual requested: channel must be the member's conversational channel.
  if (provider === 'deepseek' && effectiveChannel !== 'local') {
    return { mode: 'work', provider, label: workLabel, forcedReason: 'unsupported_channel' }
  }
  if (provider === 'gemini' && effectiveChannel !== 'agy' && effectiveChannel !== 'local') {
    return { mode: 'work', provider, label: workLabel, forcedReason: 'unsupported_channel' }
  }
  if (provider === 'codex' && effectiveChannel !== 'codex') {
    return { mode: 'work', provider, label: workLabel, forcedReason: 'unsupported_channel' }
  }
  const forced = getForcedWorkReason(taskText)
  if (forced.forced) return { mode: 'work', provider, label: workLabel, forcedReason: forced.reason }
  return { mode: 'casual', provider, label: getPersonaLabel(provider, 'casual') }
}
