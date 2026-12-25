// v17 Phase B: global employee profile validation & seed (no network, no secrets).
// The global `employees.json` stores only credential *references* (env var names),
// never secret values. Providers supported (v20: HTTP employees removed):
//   - deepseek: built-in DSH local/intranet channels (seed)
//   - gemini: built-in Antigravity CLI (seed)
//   - codex: built-in OpenAI Codex CLI / ChatGPT account (seed)
import { defaultPersonaIdsForProvider } from './group-personas.js'

export const EMPLOYEES_VERSION = 1
export const EMPLOYEE_PROVIDERS = new Set(['deepseek', 'gemini', 'codex'])
export const EMPLOYEE_ID_RE = /^(?:ds_intranet|[a-z][a-z0-9-]{1,30})$/
export const MAX_EMPLOYEE_NAME_CHARS = 40
export const MAX_EMPLOYEE_MODEL_CHARS = 80
export const MAX_EMPLOYEE_ROLE_CHARS = 60
export const MAX_EMPLOYEE_PROMPT_CHARS = 4000
export const BUILTIN_EMPLOYEE_IDS = Object.freeze(['deepseek', 'ds_intranet', 'gemini', 'codex'])

export function providerDefaultChannel(provider) {
  if (provider === 'deepseek') return 'local'
  if (provider === 'gemini') return 'agy'
  if (provider === 'codex') return 'codex'
  return 'local'
}

export function providerAllowedChannels(provider) {
  if (provider === 'deepseek') return ['local', 'intranet']
  if (provider === 'gemini') return ['agy']
  if (provider === 'codex') return ['codex']
  return []
}

export function providerDefaultDisplayName(provider) {
  if (provider === 'deepseek') return 'DeepSeek'
  if (provider === 'gemini') return 'Gemini'
  if (provider === 'codex') return 'ChatGPT'
  return '员工'
}

export function defaultEmployeeSeed() {
  return [
    {
      id: 'deepseek',
      displayName: 'DeepSeek',
      provider: 'deepseek',
      modelId: '',
      defaultChannel: 'local', defaultEffort: 'auto',
      supportedChannels: ['local'], capabilities: ['chat','code','public_analysis'], allowPersonalMemory: true, allowHandoffAuto: false,
      enabled: true,
      builtin: true,
      defaultRoleName: '架构/编码/调试/评审',
      defaultPrompt: '负责系统架构设计、编码实现、调试排错、代码评审、测试验证与逻辑推理。',
      personaIds: { work: 'deepseek-work', casual: 'deepseek-casual' },
    },
    {
      id: 'ds_intranet', displayName: '出差DS', provider: 'deepseek', modelId: '',
      defaultChannel: 'intranet', supportedChannels: ['intranet'], defaultEffort: 'auto',
      capabilities: ['intranet_code','intranet_env','intranet_docs'], allowPersonalMemory: false, allowHandoffAuto: false,
      builtin: true, enabled: true, defaultRoleName: '内网开发', defaultPrompt: '',
      personaIds: { work: 'deepseek-work', casual: 'deepseek-work' },
    },
    {
      id: 'gemini',
      displayName: 'Gemini',
      provider: 'gemini',
      modelId: '',
      defaultChannel: 'agy', defaultEffort: 'high',
      supportedChannels: ['agy'], defaultModel: 'gemini-4-neon-high', capabilities: ['chat','planning','research','code_review'], allowPersonalMemory: true, allowHandoffAuto: false,
      enabled: true,
      builtin: true,
      defaultRoleName: '规划/调研/设计/整合',
      defaultPrompt: '负责任务拆解与规划、资料调研与检索、方案对比评估、UI/UX 与视觉设计、长文档理解、文案润色，以及多模型结果整合与总结。',
      personaIds: { work: 'gemini-work', casual: 'gemini-casual' },
    },
    {
      id: 'codex',
      displayName: 'ChatGPT',
      provider: 'codex',
      modelId: 'gpt-6.3-astra',
      defaultChannel: 'codex', defaultEffort: 'medium',
      supportedChannels: ['codex'], capabilities: ['chat','coding','debugging','refactor'], allowPersonalMemory: true, allowHandoffAuto: false,
      enabled: true,
      builtin: true,
      defaultRoleName: '编码/实现/调试（峰期主力）',
      defaultPrompt: '负责编码实现、调试排错与工程交付；在 DeepSeek 峰期且配额充足时作为优先编码主力单人承接，仅在明确要求时参与交叉评审。',
      personaIds: { work: 'codex-work', casual: 'codex-casual' },
    },
  ]
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function fail(code, message) {
  return { ok: false, code, message }
}

function cleanLine(value, max) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max)
}

/**
 * Normalize one employee create/update input. For updates `existing` is the
 * stored record. Built-in provider/channel topology is immutable; display name,
 * model, defaults and enabled are editable.
 */
export function validateAndNormalizeEmployee(raw, { existing = null } = {}) {
  if (!isPlainObject(raw)) return fail('INVALID_EMPLOYEE', '员工配置格式不正确。')
  const idRaw = typeof raw.id === 'string' ? raw.id.trim() : (existing ? existing.id : '')
  if (!EMPLOYEE_ID_RE.test(idRaw)) return fail('INVALID_EMPLOYEE_ID', '员工标识需以小写字母开头，只含小写字母、数字和短横线，长度 2–31。')
  if (existing && existing.id !== idRaw) return fail('INVALID_EMPLOYEE_ID', '不能修改已有员工的标识。')
  const providerRaw = typeof raw.provider === 'string' && raw.provider.trim() ? raw.provider.trim() : (existing ? existing.provider : '')
  if (existing && providerRaw && providerRaw !== existing.provider) return fail('EMPLOYEE_PROVIDER_IMMUTABLE', '已有员工的提供方类型不可修改。')
  const provider = existing ? existing.provider : providerRaw
  if (!EMPLOYEE_PROVIDERS.has(provider)) return fail('INVALID_PROVIDER', `暂不支持的模型提供方「${provider || '空'}」。`)
  const displayNameRaw = raw.displayName !== undefined ? raw.displayName : (existing ? existing.displayName : providerDefaultDisplayName(provider))
  const displayName = cleanLine(displayNameRaw, MAX_EMPLOYEE_NAME_CHARS + 1)
  if (!displayName || displayName.length > MAX_EMPLOYEE_NAME_CHARS) return fail('INVALID_EMPLOYEE_NAME', `显示名需为 1–${MAX_EMPLOYEE_NAME_CHARS} 字。`)
  const roleRaw = raw.defaultRoleName !== undefined ? raw.defaultRoleName : (existing ? existing.defaultRoleName : '')
  const defaultRoleName = cleanLine(roleRaw, MAX_EMPLOYEE_ROLE_CHARS + 1)
  if (defaultRoleName.length > MAX_EMPLOYEE_ROLE_CHARS) return fail('INVALID_EMPLOYEE_ROLE', '默认角色名不能超过 60 字。')
  const promptRaw = raw.defaultPrompt !== undefined ? raw.defaultPrompt : (existing ? existing.defaultPrompt : '')
  const defaultPrompt = String(promptRaw ?? '').trim()
  if (defaultPrompt.length > MAX_EMPLOYEE_PROMPT_CHARS) return fail('INVALID_EMPLOYEE_PROMPT', `默认职责说明不能超过 ${MAX_EMPLOYEE_PROMPT_CHARS} 字。`)

  // Built-in DeepSeek/Gemini employees: modelId may stay empty — the adapter
  // then follows its native model + automatic effort selection (the employee
  // management form shows this hint).
  const modelId = cleanLine(raw.modelId !== undefined ? raw.modelId : (existing ? existing.modelId : ''), MAX_EMPLOYEE_MODEL_CHARS + 1)
  if (modelId.length > MAX_EMPLOYEE_MODEL_CHARS) return fail('INVALID_EMPLOYEE_MODEL', '模型 ID 不能超过 80 字。')

  // Channels: for built-ins / updates keep topology immutable.
  const allowed = providerAllowedChannels(provider)
  let supportedChannels
  let defaultChannel
  if (existing) {
    supportedChannels = Array.isArray(existing.supportedChannels) ? existing.supportedChannels.filter(c => allowed.includes(c)) : allowed.slice()
    if (!supportedChannels.length) supportedChannels = allowed.slice()
    defaultChannel = supportedChannels.includes(existing.defaultChannel) ? existing.defaultChannel : supportedChannels[0]
  } else {
    const requested = Array.isArray(raw.supportedChannels) ? raw.supportedChannels.filter(c => typeof c === 'string' && allowed.includes(c)) : []
    supportedChannels = [...new Set(requested.length ? requested : allowed.slice())]
    if (!supportedChannels.length) supportedChannels = allowed.slice()
    defaultChannel = typeof raw.defaultChannel === 'string' && supportedChannels.includes(raw.defaultChannel) ? raw.defaultChannel : supportedChannels[0]
  }
  if (provider === 'deepseek') {
    defaultChannel = idRaw === 'ds_intranet' ? 'intranet' : 'local'
    supportedChannels = [defaultChannel]
  }

  const enabledRaw = raw.enabled !== undefined ? raw.enabled : (existing ? existing.enabled !== false : true)
  if (typeof enabledRaw !== 'boolean') return fail('INVALID_EMPLOYEE_ENABLED', '启用状态只能是 true 或 false。')
  const defaultPersonaIds = defaultPersonaIdsForProvider(provider)
  const rawPersonaIds = raw.personaIds !== undefined ? raw.personaIds : (existing && isPlainObject(existing.personaIds) ? existing.personaIds : null)
  if (rawPersonaIds !== null && !isPlainObject(rawPersonaIds)) return fail('INVALID_PERSONA_IDS', '人设卡绑定格式不正确。')
  const personaIds = {}
  for (const mode of ['work', 'casual']) {
    const val = rawPersonaIds && rawPersonaIds[mode] !== undefined ? rawPersonaIds[mode] : defaultPersonaIds[mode]
    if (typeof val !== 'string') return fail('INVALID_PERSONA_IDS', `人设卡绑定（${mode}）必须是字符串。`)
    const trimmed = val.trim()
    if (trimmed && !/^[a-z0-9][a-z0-9_-]{0,63}$/.test(trimmed)) return fail('INVALID_PERSONA_IDS', '人设卡标识不合法。')
    personaIds[mode] = trimmed
  }
  const employee = {
    ...defaultEmployeeSeed().find(e => e.id === idRaw),
    id: idRaw, defaultEffort: existing?.defaultEffort || ({ deepseek: 'auto', gemini: 'high', codex: 'medium' })[provider],
    displayName,
    provider,
    modelId,
    defaultChannel,
    supportedChannels,
    enabled: enabledRaw,
    builtin: existing ? existing.builtin === true : false,
    defaultRoleName: defaultRoleName || providerDefaultDisplayName(provider),
    defaultPrompt,
    personaIds,
    ...(existing && existing.createdAt ? { createdAt: existing.createdAt } : {}),
    updatedAt: existing && Number(existing.updatedAt) ? existing.updatedAt : 0,
  }
  return { ok: true, employee }
}

/**
 * Public representation: never includes secret values. Legacy records whose
 * returning null so lists/room sync skip them without crashing.
 */
export function publicEmployee(employee) {
  if (!isPlainObject(employee)) return null
  if (!EMPLOYEE_PROVIDERS.has(employee.provider)) return null
  const out = JSON.parse(JSON.stringify(employee))
  const defaults = defaultPersonaIdsForProvider(out.provider)
  out.personaIds = {
    work: out.personaIds && typeof out.personaIds.work === 'string' ? out.personaIds.work : defaults.work,
    casual: out.personaIds && typeof out.personaIds.casual === 'string' ? out.personaIds.casual : defaults.casual,
  }
  delete out.http
  return out
}

/** Room member snapshot copied from a global employee (room overrides may be added later by the UI). */
export function roomMemberFromEmployee(employee, overrides = {}) {
  if (!isPlainObject(employee) || !EMPLOYEE_PROVIDERS.has(employee.provider)) return null
  const member = {
    id: employee.id,
    provider: employee.provider,
    displayName: employee.displayName,
    roleName: employee.defaultRoleName || providerDefaultDisplayName(employee.provider),
    prompt: employee.defaultPrompt || '',
    keywords: [],
    defaultCall: false,
    enabled: true,
    defaultEffort: employee.defaultEffort,
    defaultChannel: employee.defaultChannel || providerDefaultChannel(employee.provider),
    supportedChannels: Array.isArray(employee.supportedChannels) ? employee.supportedChannels.slice() : providerAllowedChannels(employee.provider),
  }
  if (typeof employee.modelId === 'string' && employee.modelId) member.modelId = employee.modelId
  return Object.assign(member, overrides || {})
}

export default {
  EMPLOYEES_VERSION,
  EMPLOYEE_PROVIDERS,
  BUILTIN_EMPLOYEE_IDS,
  defaultEmployeeSeed,
  validateAndNormalizeEmployee,
  publicEmployee,
  roomMemberFromEmployee,
  providerDefaultChannel,
  providerAllowedChannels,
  providerDefaultDisplayName,
}
