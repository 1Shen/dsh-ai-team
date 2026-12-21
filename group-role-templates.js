// v17 Phase C: role assignment templates (global data file role-templates.json).
// Templates are pure data. Applying a template only changes roleName/prompt
// assignments matched to existing members (or global employee defaults); it
// never adds/removes members, never changes defaultCall/enabled, and never
// invokes a model.

export const ROLE_TEMPLATES_VERSION = 1
export const MAX_TEMPLATE_ROLES = 8
export const MAX_TEMPLATE_NAME_CHARS = 60
export const MAX_TEMPLATE_DESCRIPTION_CHARS = 300
export const MAX_TEMPLATE_ROLE_NAME_CHARS = 60
export const MAX_TEMPLATE_PROMPT_CHARS = 4000
export const TEMPLATE_ID_RE = /^[a-z][a-z0-9-]{1,40}$/

export function defaultRoleTemplatesSeed() {
  return [
    {
      id: 'classic-pair',
      name: '经典协作（DeepSeek + Gemini）',
      description: 'DeepSeek 负责规划、架构与编码，Gemini 负责调研、设计与评审。',
      builtin: true,
      roles: [
        {
          employeeId: 'deepseek',
          roleName: '规划/架构/编码/整合',
          prompt: '负责任务拆解与规划、系统架构设计、编码实现、调试排错、代码评审、数学与逻辑推理，以及多模型结果整合。',
        },
        {
          employeeId: 'gemini',
          roleName: '调研/设计/文案/长文档',
          prompt: '负责资料调研与检索、方案对比评估、UI/UX 与视觉设计、文案润色、翻译，以及长文档理解与总结。',
        },
      ],
    },
    {
      id: 'pair-review',
      name: '开发 + 独立评审',
      description: 'DeepSeek 负责实现与排错，Gemini 负责独立评审、风险检查与验收建议。',
      builtin: true,
      roles: [
        {
          employeeId: 'deepseek',
          roleName: '实现 / 调试',
          prompt: '负责具体实现、调试与修复，给出可验证的改动说明；涉及风险或未验证事项要明确标注。',
        },
        {
          employeeId: 'gemini',
          roleName: '独立评审 / 风险检查',
          prompt: '从独立第二视角评审方案与改动，优先指出正确性、安全、回归风险和遗漏的验收点；避免重复复述实现细节。',
        },
      ],
    },
    {
      id: 'research-write',
      name: '调研 + 成稿整合',
      description: 'Gemini 负责调研与材料整理，DeepSeek 负责结构化成稿与最终整合。',
      builtin: true,
      roles: [
        {
          employeeId: 'gemini',
          roleName: '调研 / 资料整理',
          prompt: '负责收集、对比和整理资料，明确区分已核实事实与推测；输出结构化要点供成稿使用。',
        },
        {
          employeeId: 'deepseek',
          roleName: '成稿 / 整合',
          prompt: '负责把成员产出整理为最终版本，保证结构清晰、事实准确、口径一致，并标明未决风险。',
        },
      ],
    },
    {
      id: 'peak-coding-trio',
      name: '峰谷编码三人组（Gemini + DeepSeek + ChatGPT）',
      description: 'Gemini 负责规划、设计与多模型整合；DeepSeek 在谷期或 ChatGPT 配额不可用时承接编码与兜底排错；ChatGPT 在 DeepSeek 峰期且配额充足时作为编码主力。平时由一人单人直出，仅在显式要求时交叉评审。',
      builtin: true,
      roles: [
        {
          employeeId: 'gemini',
          roleName: '规划 / 设计 / 整合',
          prompt: '负责任务拆解与规划、资料调研、方案对比、UI/视觉与长文档设计，以及多模型结果的整合与总结；不受 DeepSeek 峰谷影响，不参与日常编码主力竞争。',
        },
        {
          employeeId: 'deepseek',
          roleName: '谷期 / 兜底编码',
          prompt: '在 DeepSeek 谷期或 ChatGPT 配额未知、不可用、耗尽时承接编码实现、调试排错与工程交付；需要时主动兜底，平时单人直出，仅在明确要求时参与交叉评审。',
        },
        {
          employeeId: 'codex',
          roleName: '峰期编码主力',
          prompt: '在 DeepSeek 峰期且 ChatGPT 配额充足（5h 与周配额均可用）时作为优先编码主力，单人承接编码实现、调试排错与工程交付；谷期或配额不足时让位给 DeepSeek，仅在明确要求时参与交叉评审。',
        },
      ],
    },
  ]
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function cleanText(value, max) {
  return String(value ?? '').replace(/\r\n/g, '\n').trim().slice(0, max + 1)
}

/** Validate/normalize one template (used for custom edits of role-templates.json). */
export function validateRoleTemplate(raw, { existing = null, now = Date.now } = {}) {
  if (!isPlainObject(raw)) return { ok: false, code: 'INVALID_ROLE_TEMPLATE', message: '模板格式不正确。' }
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : (existing ? existing.id : '')
  if (!TEMPLATE_ID_RE.test(id)) return { ok: false, code: 'INVALID_TEMPLATE_ID', message: '模板标识需以小写字母开头，只含小写字母、数字和短横线。' }
  if (existing && existing.id !== id) return { ok: false, code: 'INVALID_TEMPLATE_ID', message: '不能修改已有模板的标识。' }
  const name = cleanText(raw.name !== undefined ? raw.name : (existing ? existing.name : ''), MAX_TEMPLATE_NAME_CHARS)
  if (!name || name.length > MAX_TEMPLATE_NAME_CHARS) return { ok: false, code: 'INVALID_TEMPLATE_NAME', message: `模板名称需为 1–${MAX_TEMPLATE_NAME_CHARS} 字。` }
  const description = cleanText(raw.description !== undefined ? raw.description : (existing ? existing.description : ''), MAX_TEMPLATE_DESCRIPTION_CHARS)
  if (description.length > MAX_TEMPLATE_DESCRIPTION_CHARS) return { ok: false, code: 'INVALID_TEMPLATE_DESCRIPTION', message: `模板说明不能超过 ${MAX_TEMPLATE_DESCRIPTION_CHARS} 字。` }
  const rawRoles = Array.isArray(raw.roles) ? raw.roles : []
  if (!rawRoles.length) return { ok: false, code: 'INVALID_TEMPLATE_ROLES', message: '模板至少需要一个角色。' }
  if (rawRoles.length > MAX_TEMPLATE_ROLES) return { ok: false, code: 'INVALID_TEMPLATE_ROLES', message: `模板角色最多 ${MAX_TEMPLATE_ROLES} 个。` }
  const roles = []
  for (let i = 0; i < rawRoles.length; i++) {
    const r = rawRoles[i]
    if (!isPlainObject(r)) return { ok: false, code: 'INVALID_TEMPLATE_ROLES', message: `第 ${i + 1} 个角色格式不正确。` }
    const roleName = cleanText(r.roleName, MAX_TEMPLATE_ROLE_NAME_CHARS)
    if (!roleName || roleName.length > MAX_TEMPLATE_ROLE_NAME_CHARS) return { ok: false, code: 'INVALID_TEMPLATE_ROLES', message: `第 ${i + 1} 个角色名需为 1–${MAX_TEMPLATE_ROLE_NAME_CHARS} 字。` }
    const prompt = String(r.prompt ?? '').trim()
    if (prompt.length > MAX_TEMPLATE_PROMPT_CHARS) return { ok: false, code: 'INVALID_TEMPLATE_ROLES', message: `第 ${i + 1} 个职责说明不能超过 ${MAX_TEMPLATE_PROMPT_CHARS} 字。` }
    const employeeId = typeof r.employeeId === 'string' && r.employeeId.trim() ? r.employeeId.trim() : ''
    if (employeeId && !/^[a-z][a-z0-9-]{1,30}$/.test(employeeId)) return { ok: false, code: 'INVALID_TEMPLATE_ROLES', message: `第 ${i + 1} 个角色指定了不合法的员工标识。` }
    const provider = typeof r.provider === 'string' && r.provider.trim() ? r.provider.trim() : ''
    if (provider === 'openai-compatible') {
      return { ok: false, code: 'INVALID_TEMPLATE_ROLES', message: `第 ${i + 1} 个角色使用了已移除的 HTTP 员工提供方。` }
    }
    const role = { roleName, prompt, ...(employeeId ? { employeeId } : {}), ...(provider ? { provider } : {}) }
    roles.push(role)
  }
  const ts = now()
  const template = {
    id, name, description, builtin: existing ? existing.builtin === true : false, roles,
    createdAt: existing && existing.createdAt ? existing.createdAt : ts,
    updatedAt: ts,
  }
  return { ok: true, template }
}

export function normalizeRoleTemplatesData(data, now = Date.now) {
  if (!isPlainObject(data)) return { version: ROLE_TEMPLATES_VERSION, templates: defaultRoleTemplatesSeed() }
  if (!Array.isArray(data.templates)) data.templates = []
  if (Number(data.version) !== ROLE_TEMPLATES_VERSION) data.version = ROLE_TEMPLATES_VERSION
  // v20: HTTP employees are removed. Ignore legacy templates/roles that only
  // exist for the removed openai-compatible provider (e.g. old `http-review`)
  // instead of failing to load old data.
  data.templates = data.templates.filter((t) => {
    if (!t || typeof t !== 'object') return false
    if (t.id === 'http-review') return false
    if (!Array.isArray(t.roles)) return true
    t.roles = t.roles.filter(r => !(r && r.provider === 'openai-compatible'))
    return t.roles.length > 0
  })
  for (const seed of defaultRoleTemplatesSeed()) {
    if (!data.templates.some(t => t && t.id === seed.id)) data.templates.push(JSON.parse(JSON.stringify(seed)))
  }
  // Fill timestamps for hand-edited templates that are otherwise valid.
  for (const t of data.templates) {
    if (!t || typeof t !== 'object') continue
    if (!t.createdAt) t.createdAt = now()
    if (!t.updatedAt) t.updatedAt = t.createdAt
    if (t.builtin === undefined) t.builtin = defaultRoleTemplatesSeed().some(s => s.id === t.id)
  }
  return data
}

/**
 * Match template roles against a target list (room members or global employees).
 * Exact employeeId wins; otherwise the first still-unassigned target with the
 * requested provider is used. Unmatched roles are reported and skipped.
 */
export function matchTemplateRoles(template, targets) {
  const list = Array.isArray(targets) ? targets.filter(t => t && typeof t.id === 'string') : []
  const used = new Set()
  const matched = []
  const skipped = []
  const roles = Array.isArray(template && template.roles) ? template.roles : []
  for (let i = 0; i < roles.length; i++) {
    const role = roles[i] || {}
    let target = null
    if (typeof role.employeeId === 'string' && role.employeeId) {
      target = list.find(t => t.id === role.employeeId) || null
    }
    if (!target && typeof role.provider === 'string' && role.provider) {
      target = list.find(t => !used.has(t.id) && t.provider === role.provider) || null
    }
    if (!target) {
      skipped.push({ index: i, roleName: role.roleName || '', employeeId: role.employeeId || '', provider: role.provider || '', reason: 'no_matching_member' })
      continue
    }
    used.add(target.id)
    matched.push({ index: i, targetId: target.id, displayName: target.displayName || target.id, roleName: role.roleName || '', prompt: role.prompt || '' })
  }
  return { matched, skipped }
}

export default {
  ROLE_TEMPLATES_VERSION,
  defaultRoleTemplatesSeed,
  validateRoleTemplate,
  normalizeRoleTemplatesData,
  matchTemplateRoles,
}
