import { MEMBER_ROUTE_LEGEND, memberCanonicalName, channelDisplayName } from './route-policy.mjs'
import { reportPath } from './intranet-report.mjs'
import { createHash } from 'node:crypto'
import { detectSensitiveContent, redactSensitiveText } from './repo-rooms.mjs'
export function resolveAdapterEffort(provider, raw) {
  if (provider === 'codex' && ['xhigh','max','ultra','persistent'].includes(raw)) return raw
  if (raw === 'normal') return provider === 'deepseek' ? 'low' : 'medium'
  if (raw === 'low') return provider === 'gemini' ? 'medium' : 'low'
  if (raw === 'medium') return provider === 'deepseek' ? null : 'medium'
  return raw === 'high' ? 'high' : null
}

export function normalizeEffortOverride(v) {
  return ['normal','low','medium','high'].includes(v) ? v : null
}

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
  if (typeof run.modelText === 'string' && run.modelText) return run.modelText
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

export function buildMemberDeltaEntries(messages, memberId, { currentRunId = '', activeCodes = [] } = {}) {
  const list = (messages || []).filter(m => m && m.meta?.kind !== 'quota_notice' && (m.channelId || 'group') === 'group')
  const lastSelf = list.findLastIndex(m => m.role === 'member' && m.memberId === memberId)
  const entries = []
  for (const m of list.slice(lastSelf + 1)) {
    const user = m.role === 'user'
    if (user ? currentRunId && m.runId === currentRunId : m.role !== 'member' || !m.memberId) continue
    const text = normInline(redactSensitiveText(m.text, activeCodes))
    if (!text) continue
    const name = user ? '用户' : normInline(memberCanonicalName(m))
    const truncated = text.length > 400
    entries.push({ at: messageCreatedAtMs(m), truncated, employee: user ? 'user' : groupEmployeeOfMemberMessage(m),
      line: '- ' + name + '：' + (truncated ? text.slice(0, 399) + '…' : text) })
  }
  return entries
}

export async function buildMemberDeltaSection({ messages, memberId, channel = '', currentRunId, activeCodes }) {
  const entries = buildMemberDeltaEntries(messages, memberId, { currentRunId, activeCodes })
  const recent = entries.slice(-20)
  const lines = recent.map(e => e.line)
  if (memberId !== 'ds_intranet' && channel !== 'intranet' && (entries.length > 20 || recent.some(e => e.truncated))) lines.unshift('（更早完整记录可调 read_group_history 查阅）')
  return lines.join('\n')
}

export function computeMemberPromptFingerprint({ group, member, channel }) {
  const payload = JSON.stringify({
    v: (member?.id === 'ds_intranet' || channel === 'intranet') ? 8 : 9,
    channelLabel: channelDisplayName(channel || member?.defaultChannel, member?.id),
    groupId: group?.id || '',
    groupName: group && group.name ? group.name : '',
    memberId: member && member.id ? member.id : '',
    displayName: member && member.displayName ? member.displayName : '',
    provider: member && member.provider ? member.provider : '',
    channel: channel || '',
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
export function buildSlimMemberPrompt({ group, member, channel = member?.defaultChannel, includeConfig = false, persona = '', personal = '', deltaLines = '', userText = '' }) {
  const remote = member?.id === 'ds_intranet' || channel === 'intranet'
  const memberName = normInline(memberCanonicalName(member))
  const channelLabel = channelDisplayName(channel || member?.defaultChannel, member?.id)
  const rule = remote
    ? '确需交接时在末尾单独一行写 <!-- GROUP_HANDOFF {"to":"<memberId>","task":"..."} -->，memberId 为路由 ID，仅限 deepseek（DeepSeek）/ gemini（Gemini）/ codex（ChatGPT）。任务已闭环或待用户拍板时省略。'
    : '需要完整前文时可调 MCP 工具 read_group_history。需要回忆更早的个人偏好或历史近况时可调 MCP 工具 search_user_memory。仅在确需他人接手下一步时调用 MCP 工具 group_handoff（传入 to/task，可附 report/effort；并行时传 from 与 room_id；路由 ID 为 ' + MEMBER_ROUTE_LEGEND + '；无需手写交接标记；任务已闭环或待用户拍板时不调用）。ds_intranet 唯一具备内网代码库与内网环境访问权，涉及内网必须交给 ds_intranet，严禁交给 deepseek。'
  const delivery = remote ? '重要结论与长交付直接写在回复正文里（本机不会自动拉取内网磁盘文件）' : '长交付落盘 docs/reports/'
  const configLine = `[群聊设定 · ${normInline(group?.name)} | room=${group?.id || ''} | 你是 ${memberName}（渠道=${channelLabel}，路由ID=${member?.id || ''}）] 规则：不替他人发言，不泄密；${delivery}；${rule}`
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
    const name = normInline(memberCanonicalName(r)) || '成员'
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

export function safeErrorMessage(err, fallback = '执行失败，请稍后重试。', activeCodes = []) {
  const msg = typeof err?.message === 'string' ? err.message.trim() : ''
  if (!msg || msg.length > 260) return fallback
  if (/[A-Za-z]:[\\/]|\\\\|-----BEGIN|Bearer\s+/i.test(msg)) return fallback
  if (detectSensitiveContent(msg, activeCodes).sensitive) return fallback
  return msg
}

export const GROUP_HANDOFF_TAIL_RE = /\s*<!--\s*GROUP_HANDOFF\b((?:(?!-->)[\s\S])*?)-->\s*$/

// Reserved IDs and aliases take precedence over editable display names.
const handoffAliases = new Map([
  ['gpt', 'codex'], ['chatgpt', 'codex'], ['出差ds', 'ds_intranet'],
  ['内网ds', 'ds_intranet'], ['内网', 'ds_intranet'],
])

export function resolveHandoffMemberId(value, group) {
  const key = typeof value === 'string' ? value.trim() : ''
  if (!key || !Array.isArray(group?.members)) return ''
  const members = group.members.filter(m => typeof m?.id === 'string')
  const folded = key.toLowerCase()
  const exact = members.find(m => m.id === key) || members.find(m => m.id.toLowerCase() === folded)
  const reserved = handoffAliases.get(folded.replace(/\s+/g, '')) || folded
  const target = exact || members.find(m => m.id === reserved)
  if (target) return target.enabled === false ? '' : target.id
  if (['deepseek', 'gemini', 'codex', 'ds_intranet'].includes(reserved)) return ''
  const matches = members.filter(m => m.enabled !== false && normInline(m.displayName).toLowerCase() === folded)
  return matches.length === 1 ? matches[0].id : ''
}

export function normalizeGroupHandoffInput(raw, { group, memberId = '', activeCodes = [], strictReport = false } = {}) {
  const fail = (code, message) => ({ ok: false, code, message })
  const to = resolveHandoffMemberId(raw?.to, group)
  if (!to) return fail('INVALID_HANDOFF_TARGET', '请指定本群已启用的目标成员。')
  if (to === memberId) return fail('SELF_HANDOFF', '不能将任务交接给自己。')
  let task = typeof raw.task === 'string' ? normInline(raw.task) : ''
  if (!task) return fail('INVALID_HANDOFF_TASK', '请填写非空的交接任务。')
  let report = typeof raw.report === 'string' ? raw.report.trim() : ''
  // Check the entire input before truncating the task or discarding a long path.
  if (detectSensitiveContent(task, activeCodes).sensitive || detectSensitiveContent(report, activeCodes).sensitive)
    return fail('SENSITIVE_CONTENT', '交接内容含敏感信息，请移除后重试。')
  if (task.length > GROUP_HANDOFF_MAX_TASK_CHARS)
    task = task.slice(0, GROUP_HANDOFF_MAX_TASK_CHARS - 1).replace(/[\uD800-\uDBFF]$/, '') + '…'
  if ((raw.report !== undefined && typeof raw.report !== 'string') || report.length > GROUP_HANDOFF_MAX_REPORT_CHARS) {
    if (strictReport) return fail('INVALID_HANDOFF_REPORT', '报告路径须为不超过 260 字符的字符串。')
    report = ''
  }
  if (report && to === 'ds_intranet') {
    const checked = reportPath(group.cwd, report)
    if (!checked.ok && strictReport) return checked
    report = checked.ok ? checked.remotePath : ''
  }
  const effort = normalizeEffortOverride(raw.effort)
  if (strictReport && raw.effort !== undefined && !effort)
    return fail('INVALID_HANDOFF_EFFORT', '请使用 normal 或 high 档位。')
  return { ok: true, handoff: { to, task, ...(report ? { report } : {}), ...(effort ? { effort } : {}) } }
}

// Keep older clients and intranet replies compatible. Never echo rejected marker content.
export function parseGroupHandoffTail(rawText, { group = null, memberId = '', activeCodes = [] } = {}) {
  const original = String(rawText ?? '')
  const m = original.match(GROUP_HANDOFF_TAIL_RE)
  if (!m) return { text: original, handoff: null, matched: false }
  const result = { text: original.slice(0, m.index).trimEnd(), handoff: null, matched: true }
  let raw
  try { raw = JSON.parse(m[1]) } catch { return { ...result, error: 'INVALID_HANDOFF_JSON' } }
  const parsed = normalizeGroupHandoffInput(raw, { group, memberId, activeCodes })
  return parsed.ok ? { ...result, handoff: parsed.handoff } : { ...result, error: parsed.code }
}
