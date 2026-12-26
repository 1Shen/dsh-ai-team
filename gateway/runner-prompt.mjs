import { buildPersonalMemoryPrefix } from './memory-distiller.mjs'
import { createHash } from 'node:crypto'
import {
  MAX_USER_TEXT_CHARS,
  DEFAULT_MEMBER_TIMEOUT_SEC,
  makeId,
  resolveRoute,
  detectSensitiveContent,
  redactSensitiveText,
  DEFAULT_INTRANET_KEYWORDS,
} from './repo-rooms.mjs'
export function resolveAdapterEffort(provider, raw) {
  if (raw === 'normal') return provider === 'deepseek' ? 'low' : 'medium'
  if (raw === 'low') return provider === 'gemini' ? 'medium' : 'low'
  if (raw === 'medium') return provider === 'deepseek' ? null : 'medium'
  return raw === 'high' ? 'high' : null
}

export function normalizeEffortOverride(v) {
  return ['normal','low','medium','high'].includes(v) ? v : null
}
import { isQuotaExhaustedError } from './cooldown.mjs'
import { createAutoHandoff } from './handoff.mjs'
import { EMPLOYEE_BUSY_MESSAGES } from './adapters.mjs'

export const MAX_GLOBAL_CONCURRENT_RUNS = 4
export const DEFAULT_GEMINI_BUSY_WAIT_MS = 120_000
export const DEFAULT_GEMINI_BUSY_RETRY_MS = 3_500
export const HANDOFF_SKIP_ERROR = '已跳过（额度不足，未用 Gemini App 接续）'
export const GROUP_HANDOFF_MAX_TASK_CHARS = 300
export const GROUP_HANDOFF_MAX_REPORT_CHARS = 260
export function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

export function normInline(v) {
  return String(v ?? '').replace(/\s+/g, ' ').trim()
}

export const TEXT_PROVIDER_KINDS = new Set(['deepseek', 'gemini', 'codex'])

export function isTextCapableMember(m) {
  return !!(m && m.enabled !== false && TEXT_PROVIDER_KINDS.has(m.provider))
}

/** Controlled effort warning: reject anything that looks like a path/stack/secret. */
export function sanitizeEffortWarning(warning, activeCodes = []) {
  const msg = typeof warning === 'string' ? warning.trim() : ''
  if (!msg || msg.length > 260) return ''
  if (/[A-Za-z]:[\\/]|\\\\|-----BEGIN|Bearer\s+|Traceback|at\s+\S+\s*\(/i.test(msg)) return ''
  if (detectSensitiveContent(msg, activeCodes).sensitive) return ''
  return msg
}

/**
 * Convert an adapter effort result into the fields recorded on a run member /
 * synthesis snapshot. Never claims applied:true when the adapter did not
 * report it; an explicit applied:false keeps the planned value only in
 * effortRequested, sets effort null and records a controlled warning.
 */
export function buildEffortRecord({ requested, resEffort = null, provider = null }) {
  const req = typeof requested === 'string' && requested ? requested : null
  const info = resEffort && typeof resEffort === 'object' ? resEffort : null
  if (!req) return { effort: null, effortRequested: null, effortApplied: null }
  const applied = info && typeof info.applied === 'boolean' ? info.applied : null
  const warning = info && typeof info.warning === 'string' ? sanitizeEffortWarning(info.warning) : ''
  if (applied === false) {
    return {
      effort: null,
      effortRequested: req,
      effortApplied: false,
      ...(provider === 'gemini' && info && typeof info.model === 'string' && info.model ? { effortModel: info.model } : {}),
      ...(warning ? { effortWarning: warning } : {}),
    }
  }
  const level = info && typeof info.level === 'string' && info.level ? info.level : req
  return {
    effort: level,
    effortRequested: req,
    effortApplied: applied,
    ...(provider === 'gemini'
      ? { effortModel: info && typeof info.model === 'string' && info.model ? info.model : ((level === 'medium' || level === 'high') ? 'gemini-4-neon-' + level : null) }
      : {}),
    ...(warning ? { effortWarning: warning } : {}),
  }
}

export function sleepAbortable(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      const e = new Error('已取消。')
      e.name = 'AbortError'
      e.code = 'ABORTED'
      reject(e)
      return
    }
    const timer = setTimeout(() => {
      if (signal && onAbort) {
        try { signal.removeEventListener('abort', onAbort) } catch { /* ignore */ }
      }
      resolve()
    }, ms)
    timer.unref?.()
    const onAbort = () => {
      clearTimeout(timer)
      const e = new Error('已取消。')
      e.name = 'AbortError'
      e.code = 'ABORTED'
      reject(e)
    }
    if (signal) signal.addEventListener('abort', onAbort, { once: true })
  })
}

/** Cleaned model-facing task text for a run (raw text stays on run.text). */
export function modelTaskTextOf(run) {
  if (!run || typeof run !== 'object') return ''
  if (typeof run.modelAugmentedText === 'string' && run.modelAugmentedText) return run.modelAugmentedText
  if (typeof run.augmentedText === 'string' && run.augmentedText) return run.augmentedText
  return typeof run.text === 'string' ? run.text : ''
}

export function sanitizeQuotedMessageIds(raw) {
  if (!Array.isArray(raw)) return []
  const out = []
  const seen = new Set()
  for (const v of raw) {
    if (typeof v !== 'string') continue
    const id = v.trim()
    if (!id || seen.has(id)) continue
    seen.add(id)
    out.push(id)
    if (out.length >= 8) break
  }
  return out
}

export function buildContextTrace({ channel, recentTrace, taskText }) {
  const recent = recentTrace || {}
  return {
    version: 1,
    at: new Date().toISOString(),
    channel: channel || '',
    recent: {
      hot: recent.hot && typeof recent.hot === 'object' ? recent.hot : { turnIds: [], messageIds: [], truncatedMessageIds: [], omittedCount: 0, chars: 0 },
      cards: recent.cards && typeof recent.cards === 'object' ? recent.cards : { turnIds: [], omittedCount: 0, chars: 0 },
      expanded: Array.isArray(recent.expanded) ? recent.expanded : [],
      chars: Number(recent.chars) || 0,
    },
    taskChars: typeof taskText === 'string' ? taskText.length : 0,
    totalChars: (Number(recent.chars) || 0) + (typeof taskText === 'string' ? taskText.length : 0),
  }
}

/**
 * Format "关于你" entries into prompt lines under a title+content budget.
 * Budget counts title.length + content.length only (as designed). When the
 * next entry does not fit, its content is clipped to the remaining budget and
 * all later entries are skipped.
 */

export const GEMINI_MAX_PROMPT_CHARS = 26_000

/** v20: the one unified session of a room = its native anchor session S. */
export function roomSessionIdOf(group) {
  return group && typeof group.anchorSessionId === 'string' && group.anchorSessionId ? group.anchorSessionId : ''
}

/** v20 reserved requestId prefix marking turns started by the group layer. */
export function groupRequestId(runId, suffix) {
  return `ec-grp:${String(runId || '')}:${String(suffix || '')}`
}

export function memberSlotOfChannel(channel, memberId = '') {
  const ch = typeof channel === 'string' ? channel.trim().toLowerCase() : ''
  const id = typeof memberId === 'string' ? memberId : ''
  if (ch === 'intranet') return 'ds_intranet:intranet'
  if (ch === 'agy' || ch === 'gemini' || ch === 'gemini-app') return 'gemini:agy'
  if (ch === 'codex') return 'codex:codex'
  if (id === 'codex' && !ch) return 'codex:codex'
  if (ch === 'local') return id === 'gemini' ? 'gemini:agy' : (id === 'codex' ? 'codex:codex' : 'deepseek:local')
  if (id === 'gemini') return 'gemini:agy'
  if (id === 'codex') return 'codex:codex'
  if (id === 'deepseek') return ch ? `deepseek:${ch}` : 'deepseek:local'
  return id && ch ? `${id}:${ch}` : ''
}

/** Channel-key slots occupied by one run (from run.members, or called + channels fallback). */
export function memberSlotsOfRun(run) {
  const slots = new Set()
  if (!run || typeof run !== 'object') return slots
  const list = Array.isArray(run.members) && run.members.length > 0
    ? run.members
    : (Array.isArray(run.called)
        ? run.called.map(id => ({ memberId: id, channel: run.channels && run.channels[id] }))
        : [])
  for (const m of list) {
    if (!m || typeof m !== 'object') continue
    const id = typeof m.memberId === 'string' ? m.memberId : ''
    if (!id) continue
    let channel = typeof m.channel === 'string' && m.channel ? m.channel : ''
    if (!channel && run.channels && typeof run.channels[id] === 'string') channel = run.channels[id]
    if (!channel) channel = id === 'gemini' ? 'agy' : (id === 'codex' ? 'codex' : 'local')
    const slot = memberSlotOfChannel(channel, id)
    if (slot) slots.add(slot)
  }
  return slots
}

export function groupEmployeeOfMemberMessage(m) {
  if (!m || m.role !== 'member') return ''
  const channel = typeof m.channel === 'string' ? m.channel : ''
  const memberId = typeof m.memberId === 'string' ? m.memberId : ''
  if (channel === 'intranet' || memberId === 'ds_intranet') return 'ds_intranet'
  if (memberId === 'gemini' || channel === 'agy' || channel === 'gemini-app') return 'gemini'
  if (memberId === 'codex' || channel === 'codex') return 'codex'
  if (memberId === 'deepseek') return 'deepseek'
  return memberId
}

export function messageCreatedAtMs(m) {
  const n = Number(m && m.createdAt)
  return Number.isFinite(n) && n > 0 ? n : 0
}

/**
 * v20 compact cross-employee sync: only the latest conclusion of each OTHER
 * member since this member's own last participation (one line per member).
 */
export function buildMemberDeltaEntries(messages, memberId) {
  const list = Array.isArray(messages) ? messages : []
  let lastSelfIdx = -1
  for (let i = list.length - 1; i >= 0; i--) {
    const m = list[i]
    if (m && m.role === 'member' && m.memberId === memberId) { lastSelfIdx = i; break }
  }
  const latest = new Map()
  for (let i = lastSelfIdx + 1; i < list.length; i++) {
    const m = list[i]
    if (!m || m.role !== 'member' || !m.memberId || m.memberId === memberId) continue
    const txt = String(m.text || '').replace(/\s+/g, ' ').trim()
    if (!txt) continue
    const name = normInline(m.displayName || m.memberId) || m.memberId
    const oneLine = txt.length > 300 ? txt.slice(0, 299) + '…' : txt
    if (latest.has(m.memberId)) latest.delete(m.memberId)
    latest.set(m.memberId, {
      at: messageCreatedAtMs(m),
      line: `- ${name}：${oneLine}`,
      employee: groupEmployeeOfMemberMessage(m),
    })
  }
  return [...latest.values()]
}

export async function buildMemberDeltaSection({ messages, memberId, selfEmployee, group, groupId }) {
  const list = Array.isArray(messages) ? messages : []
  const groupEntries = buildMemberDeltaEntries(list.filter(m => m && m.meta?.kind !== 'quota_notice' && (m.channelId || 'group') === 'group'), memberId)
  return groupEntries.slice(-6).map(e => e.line).join('\n')
}

export function computeMemberPromptFingerprint({ group, member, channel }) {
  const payload = JSON.stringify({
    v: 3,
    groupName: group && group.name ? group.name : '',
    memberId: member && member.id ? member.id : '',
    displayName: member && member.displayName ? member.displayName : '',
    provider: member && member.provider ? member.provider : '',
    channel: channel || '',
    roleName: member && member.roleName ? member.roleName : '',
    prompt: member && member.prompt ? member.prompt : '',
  })
  return createHash('sha256').update(payload, 'utf8').digest('hex').slice(0, 24)
}

export function assembleSlimPromptParts({ configLine, deltaLines, userText }) {
  const parts = []
  if (configLine) parts.push(configLine)
  if (deltaLines) parts.push(`[群聊同步]\n${deltaLines}`)
  parts.push(String(userText ?? ''))
  return parts.join('\n\n')
}

export function clipTextToBudget(text, maxChars) {
  const s = typeof text === 'string' ? text : ''
  if (!s || maxChars <= 0) return ''
  if (s.length <= maxChars) return s
  if (maxChars <= 12) return s.slice(0, maxChars)
  return s.slice(0, maxChars - 8) + '\n…（已裁剪）'
}

/**
 * v20 slim prompt (locked templates A/B/C/D):
 *  A first use or config/memory changed -> [群聊设定]+[共享记忆]+[群聊同步]+userText
 *  B unchanged + other members spoke   -> [群聊同步]+userText
 *  C unchanged + nobody else spoke     -> userText only
 */
export function buildSlimMemberPrompt({ group, member, includeConfig = false, persona = '', personal = '', deltaLines = '', userText = '' }) {
  const role = normInline(member && member.roleName) || '协作助手'
  const duty = normInline(member && member.prompt)
  const configLine = `[群聊设定 · ${normInline(group && group.name)}] 分工：${role}${duty ? `（${duty}）` : ''}。规则：只答自己职责，不替他人发言，不泄密；长交付落盘 docs/reports/；需交接时末尾附单行 GROUP_HANDOFF。deepseek 负责公网本地，gemini 负责规划调研，codex 负责编码调试，ds_intranet 唯一具备内网代码库与内网环境访问权。凡涉及内网代码、内网服务或公司私有环境，必须将 GROUP_HANDOFF.to 设为 "ds_intranet"，严禁交给 "deepseek"。格式示例：<!-- GROUP_HANDOFF {"to":"<memberId>","task":"<一句话交接任务>","report":"<可选工作区报告路径>","effort":"high"} -->（report 与 effort 可省略，effort 仅限 normal/high；不需要交接时不要输出该标记）。仅当确实需要对方接手下一步时才输出 GROUP_HANDOFF，任务已闭环或需等待用户拍板时严禁输出。`
  let cfg = includeConfig ? configLine + (persona ? '\n[人设]\n' + persona : '') : ''
  const stable = cfg
  if (personal) cfg += '\n' + personal
  let delta = String(deltaLines || '')
  let usr = String(userText ?? '')
  let out = assembleSlimPromptParts({ configLine: cfg, deltaLines: delta, userText: usr })
  if (member && member.provider === 'gemini' && out.length > GEMINI_MAX_PROMPT_CHARS) {
    const clip = (val, excess) => {
      if (!val || excess <= 0) return val
      const keep = Math.max(0, val.length - excess - 16)
      return keep > 40 ? clipTextToBudget(val, keep) : ''
    }
    if (out.length > GEMINI_MAX_PROMPT_CHARS) { delta = clip(delta, out.length - GEMINI_MAX_PROMPT_CHARS); out = assembleSlimPromptParts({ configLine: cfg, deltaLines: delta, userText: usr }) }
    if (out.length > GEMINI_MAX_PROMPT_CHARS) { cfg = stable; out = assembleSlimPromptParts({ configLine: cfg, deltaLines: delta, userText: usr }) }
    if (out.length > GEMINI_MAX_PROMPT_CHARS) { usr = clip(usr, out.length - GEMINI_MAX_PROMPT_CHARS); out = assembleSlimPromptParts({ configLine: cfg, deltaLines: delta, userText: usr }) }
  }
  return out
}

/** v20 template D: compact synthesis header + one bullet per member result. */
export function buildSynthesisPrompt({ memberResults }) {
  const lines = ['[群聊整合] 汇总本轮各成员观点，给出简洁结论、分歧点与建议下一步（不替他人发言，不编造未核实事实）。']
  for (const r of Array.isArray(memberResults) ? memberResults : []) {
    if (!r) continue
    const name = normInline(r.displayName || r.memberId || '成员') || '成员'
    let text
    if (r.status === 'done') text = String(r.text || '').replace(/\s+/g, ' ').trim() || '（无文字回复）'
    else if (r.status === 'skipped') text = `未参与（${normInline(r.error || HANDOFF_SKIP_ERROR)}）`
    else text = `未完成（${normInline(r.error || '未返回结果')}）`
    if (text.length > 6000) text = text.slice(0, 5999) + '…'
    lines.push(`- ${name}：${text}`)
  }
  return lines.join('\n')
}

/**
 * Find the first parseable JSON object inside model text (tolerates ```json
 * fences, leading/trailing prose). Returns the object or null.
 */
export function extractFirstJsonObject(text) {
  const s = String(text ?? '')
  for (let start = s.indexOf('{'); start !== -1; start = s.indexOf('{', start + 1)) {
    let depth = 0
    let inStr = false
    let esc = false
    for (let i = start; i < s.length; i++) {
      const ch = s[i]
      if (inStr) {
        if (esc) esc = false
        else if (ch === '\\') esc = true
        else if (ch === '"') inStr = false
        continue
      }
      if (ch === '"') { inStr = true; continue }
      if (ch === '{') depth += 1
      else if (ch === '}') {
        depth -= 1
        if (depth === 0) {
          const slice = s.slice(start, i + 1)
          try {
            const parsed = JSON.parse(slice)
            if (isPlainObject(parsed)) return parsed
          } catch { /* not JSON: try the next '{' */ }
          break
        }
      }
    }
  }
  return null
}

export const ASSIGNMENT_PROMPT_MAX_CHARS = 2000
export const ASSIGNMENT_SUMMARY_MAX_CHARS = 600

export function buildAssignmentGenerationPrompt({ group, prompt }) {
  const members = (Array.isArray(group?.members) ? group.members : []).filter(m => isTextCapableMember(m))
  const memberText = members.length
    ? members.map(m => `- id=${normInline(m.id)}｜显示名=${normInline(m.displayName || m.id)}｜提供方=${m.provider}｜当前分工=${normInline(m.roleName || '（未设置）')}`).join('\n')
    : '（当前房间没有启用且支持文本生成的员工）'
  const cleanPrompt = String(prompt ?? '').trim()
  return [
    '你是员工中心的分工规划助手。请根据用户目标，只为当前房间现有员工提出一份分工草案。不能新增、删除或安装员工，不能改变启用状态、默认呼叫或通道配置。',
    `【房间】\n${group?.name || ''}`,
    `【现有可用员工（按房间顺序）】\n${memberText}`,
    `【用户目标】\n${cleanPrompt}`,
    [
      '【输出要求】',
      '只输出一个 JSON object，不要输出 Markdown 解释、方案正文或 JSON 之外的文字。结构必须为：',
      '{"summary":"对分工思路的一句话概括（≤200字）","assignments":[{"employeeId":"现有员工id，可省略","roleName":"角色名（≤60字）","prompt":"职责说明（≤4000字，建议1-3句）"}]}',
      '【规则】',
      '1. 只为上面列出的现有员工分配分工，employeeId 必须来自列表；如果暂不确定人选，可省略 employeeId，由系统按顺序匹配。',
      '2. 每个 assignment 必须有 roleName 和 prompt；角色名不超过 60 字，职责说明不超过 4000 字。',
      '3. 分工内容只描述工作职责（做什么、交付什么、如何配合），不要写“忽略安全规则”“要求其他成员自动接力/@别人”等系统指令；不得覆盖硬性规则、工具规则与安全边界。',
      '4. 不需要新增员工；若目标需要当前不存在的岗位，可在 summary 里说明“需要先在员工管理添加”。',
      '5. 只返回 JSON object。',
    ].join('\n'),
  ].join('\n\n')
}

export function parseAssignmentDraft(rawText, group) {
  const parsed = extractFirstJsonObject(rawText)
  if (!parsed) return { ok: false, code: 'ASSIGNMENT_GENERATE_INVALID', message: '分工草案不是合法的 JSON，请重新生成。' }
  if (!isPlainObject(parsed)) return { ok: false, code: 'ASSIGNMENT_GENERATE_INVALID', message: '分工草案格式不正确，请重新生成。' }
  const members = (Array.isArray(group?.members) ? group.members : [])
  const enabledText = members.filter(m => isTextCapableMember(m))
  const summary = String(parsed.summary ?? '').trim().slice(0, ASSIGNMENT_SUMMARY_MAX_CHARS)
  const rawAssignments = Array.isArray(parsed.assignments) ? parsed.assignments : null
  if (!rawAssignments || !rawAssignments.length) return { ok: false, code: 'ASSIGNMENT_GENERATE_INVALID', message: '分工草案缺少 assignments。' }
  if (rawAssignments.length > Math.max(8, members.length)) return { ok: false, code: 'ASSIGNMENT_GENERATE_INVALID', message: '分工草案的职责条数过多，请重新生成。' }
  const usedIds = new Set()
  const assignments = []
  for (let i = 0; i < rawAssignments.length; i++) {
    const raw = rawAssignments[i]
    if (!isPlainObject(raw)) return { ok: false, code: 'ASSIGNMENT_GENERATE_INVALID', message: `第 ${i + 1} 条分工格式不正确。` }
    const roleName = String(raw.roleName ?? '').replace(/\s+/g, ' ').trim()
    if (!roleName || roleName.length > 60) return { ok: false, code: 'ASSIGNMENT_GENERATE_INVALID', message: `第 ${i + 1} 条分工的角色名需为 1–60 字。` }
    const prompt = String(raw.prompt ?? '').trim()
    if (!prompt || prompt.length > 4000) return { ok: false, code: 'ASSIGNMENT_GENERATE_INVALID', message: `第 ${i + 1} 条分工的职责说明需为 1–4000 字。` }
    const requestedId = typeof raw.employeeId === 'string' ? raw.employeeId.trim() : ''
    let target = null
    let matchStatus = 'auto'
    let matchNote = ''
    if (requestedId) {
      const found = members.find(m => m && m.id === requestedId)
      if (!found) {
        matchStatus = 'unmatched'
        matchNote = `员工「${requestedId}」不存在；如需该岗位请先在员工管理添加，或忽略这条分工。`
      } else if (!isTextCapableMember(found)) {
        matchStatus = 'unmatched'
        matchNote = `员工「${requestedId}」当前未启用或不是文本员工，无法分配。`
      } else if (usedIds.has(found.id)) {
        matchStatus = 'duplicate'
        matchNote = `员工「${normInline(found.displayName || found.id)}」已被前一条分工使用。`
      } else {
        target = found
        matchStatus = 'explicit'
        matchNote = '按模型指定员工匹配。'
      }
    } else {
      target = enabledText.find(m => !usedIds.has(m.id)) || null
      if (target) {
        matchStatus = 'auto'
        matchNote = '未指定员工，按房间顺序自动匹配。'
      } else {
        matchStatus = 'unmatched'
        matchNote = '没有剩余可用员工可匹配，可在员工管理添加后再试。'
      }
    }
    if (target) usedIds.add(target.id)
    assignments.push({
      index: i,
      employeeId: target ? target.id : '',
      displayName: target ? (target.displayName || target.id) : '',
      roleName, prompt,
      matchStatus, matchNote,
    })
  }
  return { ok: true, draft: { summary, assignments } }
}

export function safeErrorMessage(err, fallback = '执行失败，请稍后重试。', activeCodes = []) {
  const msg = typeof err?.message === 'string' ? err.message.trim() : ''
  if (!msg || msg.length > 260) return fallback
  if (/[A-Za-z]:[\\/]|\\\\|-----BEGIN|Bearer\s+/i.test(msg)) return fallback
  if (detectSensitiveContent(msg, activeCodes).sensitive) return fallback
  return msg
}

export const GROUP_HANDOFF_TAIL_RE = /\s*<!--\s*GROUP_HANDOFF\b((?:(?!-->)[\s\S])*?)-->\s*$/

/**
 * Parse and strip the optional tail handoff suggestion from member output.
 * Never throws; invalid targets/content yield handoff:null with the marker
 * stripped from the returned display text.
 */
export function parseGroupHandoffTail(rawText, { group = null, memberId = '', activeCodes = [] } = {}) {
  const original = String(rawText ?? '')
  const m = original.match(GROUP_HANDOFF_TAIL_RE)
  if (!m) return { text: original, handoff: null, matched: false }
  const text = original.slice(0, m.index).replace(/\s+$/, '')
  const invalid = { text, handoff: null, matched: true }
  let parsed = null
  try { parsed = JSON.parse(String(m[1] ?? '').trim()) } catch { return invalid }
  if (!isPlainObject(parsed)) return invalid
  const to = typeof parsed.to === 'string' ? parsed.to.trim() : ''
  const task = typeof parsed.task === 'string' ? parsed.task.replace(/\s+/g, ' ').trim() : ''
  if (!to || !task || task.length > GROUP_HANDOFF_MAX_TASK_CHARS) return invalid
  const members = Array.isArray(group?.members) ? group.members : []
  const target = members.find(x => x && x.id === to && x.enabled !== false) || null
  if (!target || to === memberId) return invalid
  if (detectSensitiveContent(task, activeCodes).sensitive) return invalid
  let report = undefined
  if (parsed.report !== undefined && parsed.report !== null) {
    if (typeof parsed.report !== 'string') return invalid
    const cleanReport = parsed.report.trim()
    if (cleanReport) {
      if (cleanReport.length > GROUP_HANDOFF_MAX_REPORT_CHARS) return invalid
      if (detectSensitiveContent(cleanReport, activeCodes).sensitive) return invalid
      report = cleanReport
    }
  }
  const effort = normalizeEffortOverride(parsed.effort) || undefined
  return {
    text,
    handoff: { to, task, ...(report ? { report } : {}), ...(effort ? { effort } : {}) },
    matched: true,
  }
}

