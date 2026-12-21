// DeepSeek peak/valley (峰谷) state + zero-extra-model-step coding router.
//
// Pure decision helpers used by the group runner before enqueueing a task.
// Nothing here starts a process, hits the network or reads files: callers pass
// a fixed `now`/`peak` and the already-probed ChatGPT quota object.
//
// Canonical rules (same source as the installed `dsh-whale-widget` 0.4.3+):
//   - Peak (2x price): Beijing time (UTC+8) Monday–Friday, NOT a Chinese
//     statutory holiday, 09:00–12:00 and 14:00–18:00 (half-open intervals:
//     09:00 is peak, 12:00 sharp is valley, 14:00 is peak, 18:00 sharp is
//     valley).
//   - Valley (1x price): everything else — weekends (including "调休上班"
//     make-up workdays that fall on a weekend, which stay valley because the
//     weekend rule is checked first), 2026–2027 statutory holidays all day,
//     and weekday off-hours.
//   - The holiday list `HOLIDAY_VALLEY` is copied from the installed widget
//     (~/.dsh/profiles/desktop/node_modules/dsh-whale-widget/lib/index.js),
//     based on 国办发明电〔2025〕7 号 (2026) and 国办发明电〔2026〕10 号 (2027).
//     It only needs the *days off*; make-up weekend workdays are already
//     valley under the weekend rule. Update every November when the State
//     Council publishes the next year's schedule.
//
// Router precedence (matches design §2.2 decision tree):
//   explicit cross-review phrase -> not handled (upper layer runs multi-member)
//   planning / research / design / long docs / integration -> Gemini
//   coding / implementation / debugging -> ChatGPT when DeepSeek is peak and
//     ChatGPT quota is available; DeepSeek in valley or when quota is
//     exhausted/unknown; DeepSeek in valley
//   anything else -> not handled (keep existing routing)
// A task that matches both planning and coding keywords goes to Gemini,
// because the design checks the planning bucket before the coding bucket.
//
// `peak` and `quota` are injected for deterministic unit tests. When `peak` is
// omitted, `now` (Date/number/ISO string) or the real clock is used.

import { isCodexQuotaAvailable } from './bridge/codex-quota.mjs'

export const BEIJING_OFFSET_MS = 8 * 60 * 60 * 1000
export const DEEPSEEK_PEAK_HOURS = Object.freeze([[9, 12], [14, 18]])
export const PEAK_PRICE_MULTIPLIER = 2
export const VALLEY_PRICE_MULTIPLIER = 1
export const PEAK_LABEL = '高峰时段（2×）'
export const VALLEY_LABEL = '谷价时段（1×）'

// Same shape and dates as dsh-whale-widget's HOLIDAY_VALLEY (2026 + 2027).
// 2026: 33 days; 2027: 29 days. Only days off are listed; make-up weekend
// workdays (2026-01-04, 02-14, 02-28, 05-09, 09-20, 10-10; 2027-01-31, 02-14,
// 05-08, 09-26, 10-09) are valley through the weekend rule.
export const HOLIDAY_VALLEY = Object.freeze({
  // 2026 — 元旦 1/1–1/3（1/4 周日上班）
  '2026-01-01': 1, '2026-01-02': 1, '2026-01-03': 1,
  // 2026 — 春节 2/15–2/23（9 天；2/14、2/28 周六上班）
  '2026-02-15': 1, '2026-02-16': 1, '2026-02-17': 1, '2026-02-18': 1, '2026-02-19': 1,
  '2026-02-20': 1, '2026-02-21': 1, '2026-02-22': 1, '2026-02-23': 1,
  // 2026 — 清明 4/4–4/6
  '2026-04-04': 1, '2026-04-05': 1, '2026-04-06': 1,
  // 2026 — 劳动节 5/1–5/5（5/9 周六上班）
  '2026-05-01': 1, '2026-05-02': 1, '2026-05-03': 1, '2026-05-04': 1, '2026-05-05': 1,
  // 2026 — 端午 6/19–6/21
  '2026-06-19': 1, '2026-06-20': 1, '2026-06-21': 1,
  // 2026 — 中秋 9/25–9/27
  '2026-09-25': 1, '2026-09-26': 1, '2026-09-27': 1,
  // 2026 — 国庆 10/1–10/7（9/20 周日、10/10 周六上班）
  '2026-10-01': 1, '2026-10-02': 1, '2026-10-03': 1, '2026-10-04': 1,
  '2026-10-05': 1, '2026-10-06': 1, '2026-10-07': 1,
  // 2027 — 元旦 1/1–1/3（3 天）
  '2027-01-01': 1, '2027-01-02': 1, '2027-01-03': 1,
  // 2027 — 春节 2/5–2/13（9 天；1/31 周日、2/14 周日上班）
  '2027-02-05': 1, '2027-02-06': 1, '2027-02-07': 1, '2027-02-08': 1, '2027-02-09': 1,
  '2027-02-10': 1, '2027-02-11': 1, '2027-02-12': 1, '2027-02-13': 1,
  // 2027 — 清明 4/3–4/5（3 天）
  '2027-04-03': 1, '2027-04-04': 1, '2027-04-05': 1,
  // 2027 — 劳动节 5/1–5/5（5 天；5/8 周六上班）
  '2027-05-01': 1, '2027-05-02': 1, '2027-05-03': 1, '2027-05-04': 1, '2027-05-05': 1,
  // 2027 — 端午 6/9（1 天）
  '2027-06-09': 1,
  // 2027 — 中秋 9/15（1 天）
  '2027-09-15': 1,
  // 2027 — 国庆 10/1–10/7（7 天；9/26 周日、10/9 周六上班）
  '2027-10-01': 1, '2027-10-02': 1, '2027-10-03': 1, '2027-10-04': 1,
  '2027-10-05': 1, '2027-10-06': 1, '2027-10-07': 1,
})
export const HOLIDAY_VALLEY_LIST = Object.freeze(Object.keys(HOLIDAY_VALLEY).sort())

// --- Domain keyword tables (conservative; see classifyTaskDomain) -----------

const CROSS_REVIEW_KEYWORDS_ZH = Object.freeze([
  '复核', '二次排查', '交叉验证', '两家都看', '交叉评审', '相互评审', '独立评审',
  '交叉复核', '互相评审', '相互复核', '二次核查', '交叉检查',
])
const CROSS_REVIEW_KEYWORDS_EN = Object.freeze([
  'cross-review', 'cross review', 'independent review', 'second review',
  'second opinion', 'both review',
])

export const CODING_KEYWORDS_ZH = Object.freeze([
  '编码', '实现', '调试', '排错', '修复', '写代码', '改代码', '重构', '测试',
  '脚本', '函数', '组件', '接口', '报错', '编程', '开发', '排查', '单测',
  '单元测试', '部署', '编译',
])
export const CODING_KEYWORDS_EN = Object.freeze([
  'bug', 'bugs', 'buggy', 'debug', 'debugging', 'debugged', 'fix', 'fixes', 'fixed', 'fixing',
  'implement', 'implements', 'implemented', 'implementing', 'implementation',
  'refactor', 'refactors', 'refactored', 'refactoring',
  'test', 'tests', 'tested', 'testing',
  'code', 'coding', 'program', 'programs', 'programming',
  'script', 'scripts', 'function', 'functions', 'component', 'components',
  'endpoint', 'endpoints',
])

export const PLANNING_KEYWORDS_ZH = Object.freeze([
  '规划', '调研', '设计', '长文档', '长文', '整合', '总结', '方案对比', '方案评估',
  '需求分析', '视觉', '文案', '翻译', '文档', '架构图', '技术选型',
])
export const PLANNING_KEYWORDS_EN = Object.freeze([
  'plan', 'plans', 'planning', 'research', 'researching', 'design', 'designs', 'designing',
  'document', 'documents', 'documentation', 'docs', 'summary', 'summarize', 'summarizing',
  'integrate', 'integrating', 'integration', 'translation', 'translate',
  'copywriting', 'visual', 'ui', 'ux', 'prd', 'long-form', 'longform', 'roadmap',
])

// Phrases that contain a coding keyword but are NOT coding requests in this
// context. Removed only for the coding scan (planning/cross-review still see
// the original text), e.g. "帮我搭一下测试环境" stays unknown.
const NON_CODING_PHRASES_RE = /测试环境|测试服(?:务器)?|\btest(?:ing)?\s+environments?\b/gi

function escapeRegExp(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function matchKeywords(text, zh, en) {
  const matched = []
  const seen = new Set()
  if (zh && zh.length) {
    // Longest-first so "长文档" wins over "长文" and "单元测试" over "测试".
    const zhSorted = [...zh].sort((a, b) => b.length - a.length)
    const reZh = new RegExp(zhSorted.map(escapeRegExp).join('|'), 'g')
    for (const m of text.matchAll(reZh)) {
      const key = m[0]
      if (!seen.has(key)) { seen.add(key); matched.push(key) }
    }
  }
  if (en && en.length) {
    const reEn = new RegExp('\\b(?:' + en.map(escapeRegExp).join('|') + ')\\b', 'gi')
    for (const m of text.matchAll(reEn)) {
      const key = m[0].toLowerCase()
      if (!seen.has(key)) { seen.add(key); matched.push(key) }
    }
  }
  return matched
}

// --- Beijing-time calendar helpers ------------------------------------------

function toTimestamp(now) {
  if (now instanceof Date) return now.getTime()
  if (typeof now === 'number') return now
  if (typeof now === 'string' && now.trim()) return Date.parse(now)
  if (now === undefined || now === null) return Date.now()
  return NaN
}

/** Beijing wall-clock parts read through UTC getters (no host TZ dependency). */
function beijingParts(ms) {
  const bj = new Date(ms + BEIJING_OFFSET_MS)
  return {
    dateKey: bj.toISOString().slice(0, 10),
    dow: bj.getUTCDay(), // 0=Sunday, 6=Saturday
    hour: bj.getUTCHours(),
    minute: bj.getUTCMinutes(),
  }
}

function isPeakHour(hour) {
  for (const [start, end] of DEEPSEEK_PEAK_HOURS) {
    if (hour >= start && hour < end) return true
  }
  return false
}

/**
 * Low-level predicate on an epoch-millisecond instant. Weekends are checked
 * before holidays (so a make-up weekend workday is always valley); holidays
 * are full-day valley; otherwise only the half-open peak windows are peak.
 */
function isPeakAtMs(ms) {
  if (!Number.isFinite(ms)) return false
  const parts = beijingParts(ms)
  if (parts.dow === 0 || parts.dow === 6) return false
  if (HOLIDAY_VALLEY[parts.dateKey]) return false
  return isPeakHour(parts.hour)
}

/** Epoch ms of 00:00 Beijing time for the Beijing calendar day containing `ms`. */
function beijingDayStartMs(ms) {
  const shifted = ms + BEIJING_OFFSET_MS
  return Math.floor(shifted / 86400000) * 86400000 - BEIJING_OFFSET_MS
}

/**
 * Next instant strictly after `ms` at which isPeak flips. Scans Beijing hour
 * edges 00/09/12/14/18 for up to 16 days (covers the 9-day Spring Festival
 * plus surrounding weekends). Returns an ISO UTC string or null.
 */
function nextChangeIso(ms, currentIsPeak) {
  const day0 = beijingDayStartMs(ms)
  for (let d = 0; d <= 16; d++) {
    for (const edge of [0, 9, 12, 14, 18]) {
      const cand = day0 + d * 86400000 + edge * 3600000
      if (cand <= ms) continue
      if (isPeakAtMs(cand) !== currentIsPeak) return new Date(cand).toISOString()
    }
  }
  return null
}

/**
 * DeepSeek peak/valley state at an instant.
 * @param {Date|number|string} [now]
 * @returns {{isPeak:boolean, period:'peak'|'valley', label:string, reason:string, nextChangeAt:string|null}}
 */
export function getDeepSeekPeakState(now = new Date()) {
  const ms = toTimestamp(now)
  if (!Number.isFinite(ms)) {
    return {
      isPeak: false,
      period: 'valley',
      label: VALLEY_LABEL,
      reason: '时间无效，按谷价时段（1×）处理',
      nextChangeAt: null,
    }
  }
  const parts = beijingParts(ms)
  const isWeekend = parts.dow === 0 || parts.dow === 6
  const isHoliday = Boolean(HOLIDAY_VALLEY[parts.dateKey])
  let reason
  if (isWeekend) {
    // Weekend (including make-up work weekends) is checked first: always valley.
    reason = '周末（含调休上班的周末）全天谷价（1×）'
  } else if (isHoliday) {
    reason = `法定节假日（${parts.dateKey}）全天谷价（1×）`
  } else if (isPeakHour(parts.hour)) {
    reason = '工作日高峰时段（09:00–12:00、14:00–18:00，2× 价格）'
  } else {
    reason = '工作日非高峰时段（谷价 1×）'
  }
  const isPeak = isPeakAtMs(ms)
  return {
    isPeak,
    period: isPeak ? 'peak' : 'valley',
    label: isPeak ? PEAK_LABEL : VALLEY_LABEL,
    reason,
    nextChangeAt: nextChangeIso(ms, isPeak),
  }
}

/** Boolean shorthand: true only inside a weekday non-holiday peak window. */
export function isDeepSeekPeak(now = new Date()) {
  return getDeepSeekPeakState(now).isPeak
}

/**
 * Conservative task-domain classifier.
 * Explicit cross-review phrases win (domain='cross_review') even if coding or
 * planning keywords are also present. Otherwise planning is checked before
 * coding (design decision-tree order). `coding`/`planning`/`crossReview` are
 * independent raw detections; `matched` lists every matched keyword.
 * @param {string} text
 * @returns {{domain:'planning'|'coding'|'cross_review'|'unknown', coding:boolean, planning:boolean, crossReview:boolean, matched:string[]}}
 */
export function classifyTaskDomain(text) {
  const raw = typeof text === 'string' ? text : String(text ?? '')
  const lower = raw.toLowerCase()
  const crossMatched = matchKeywords(lower, CROSS_REVIEW_KEYWORDS_ZH, CROSS_REVIEW_KEYWORDS_EN)
  const crossReview = crossMatched.length > 0
  const planningMatched = matchKeywords(lower, PLANNING_KEYWORDS_ZH, PLANNING_KEYWORDS_EN)
  const planning = planningMatched.length > 0
  const codingText = lower.replace(NON_CODING_PHRASES_RE, ' ')
  const codingMatched = matchKeywords(codingText, CODING_KEYWORDS_ZH, CODING_KEYWORDS_EN)
  const coding = codingMatched.length > 0
  const matched = []
  const seen = new Set()
  for (const kw of [...crossMatched, ...planningMatched, ...codingMatched]) {
    if (!seen.has(kw)) { seen.add(kw); matched.push(kw) }
  }
  let domain = 'unknown'
  if (crossReview) domain = 'cross_review'
  else if (planning) domain = 'planning'
  else if (coding) domain = 'coding'
  return { domain, coding, planning, crossReview, matched }
}

/**
 * Normalize an injected peak value. A state object (anything with a boolean
 * `isPeak`) is passed through untouched so `result.peak` is the same object
 * the caller injected; booleans, Date/number/ISO strings and null/undefined
 * (compute from `now`) are converted to a full state object.
 */
function normalizePeak(peak, now) {
  if (peak && typeof peak === 'object' && typeof peak.isPeak === 'boolean') return peak
  if (typeof peak === 'boolean') {
    return {
      isPeak: peak,
      period: peak ? 'peak' : 'valley',
      label: peak ? PEAK_LABEL : VALLEY_LABEL,
      reason: peak ? '工作日高峰时段（2×）' : '非高峰时段（谷价 1×）',
      nextChangeAt: null,
    }
  }
  if (peak instanceof Date || typeof peak === 'number' || typeof peak === 'string') {
    return getDeepSeekPeakState(peak)
  }
  return getDeepSeekPeakState(now === null || now === undefined ? new Date() : now)
}

function checkQuota(quota, minRemainingPct) {
  try {
    const verdict = isCodexQuotaAvailable(quota, { minRemainingPct })
    return {
      available: verdict && verdict.available === true,
      reason: verdict && typeof verdict.reason === 'string' ? verdict.reason : 'ChatGPT 配额状态未知',
    }
  } catch {
    return { available: false, reason: 'ChatGPT 配额状态未知' }
  }
}

/**
 * Decide the auto coding-primary for one prompt.
 * @param {object} [options]
 * @param {string} [options.text]
 * @param {object|Date|number|string|null} [options.peak] injected peak state (or a time)
 * @param {object|null} [options.quota] result of codex-quota probe (never thrown by this fn)
 * @param {boolean} [options.routingEnabled=true]
 * @param {number} [options.minRemainingPct=0]
 * @param {Date|number|string|null} [options.now=null] used only when `peak` is omitted
 * @returns {{handled:boolean, targetId:'codex'|'deepseek'|'gemini'|null, reason:string, peak:object, quotaAvailable:boolean, quotaReason:string}}
 */
export function decidePeakCodingRoute({
  text,
  peak = null,
  quota = null,
  routingEnabled = true,
  minRemainingPct = 0,
  now = null,
} = {}) {
  const peakState = normalizePeak(peak, now)
  const { available: quotaAvailable, reason: quotaReason } = checkQuota(quota, minRemainingPct)
  const base = { peak: peakState, quotaAvailable, quotaReason }

  if (routingEnabled === false) {
    return { handled: false, targetId: null, reason: '自动路由已关闭，保持原有选人规则', ...base }
  }

  const classified = classifyTaskDomain(text)

  // Explicit review / second-opinion requests are orchestrated by the caller
  // (multi-member or handoff); the router must never override them.
  if (classified.crossReview) {
    return { handled: false, targetId: null, reason: '显式复核/二次排查类任务，交由上层多成员流程处理', ...base }
  }

  // Planning / research / design / long docs / integration -> Gemini,
  // regardless of DeepSeek peak/valley or ChatGPT quota.
  if (classified.planning) {
    return { handled: true, targetId: 'gemini', reason: '自动路由：命中规划/调研/设计类任务 → Gemini', ...base }
  }

  if (classified.coding) {
    if (peakState.isPeak) {
      if (quotaAvailable) {
        return { handled: true, targetId: 'codex', reason: `自动路由：DeepSeek 峰期 + ${quotaReason} → ChatGPT`, ...base }
      }
      // Peak but ChatGPT quota unknown/unavailable -> conservative fallback.
      return { handled: true, targetId: 'deepseek', reason: `自动路由：DeepSeek 峰期，ChatGPT 配额状态未知/不可用（${quotaReason}），回退 DeepSeek`, ...base }
    }
    return { handled: true, targetId: 'deepseek', reason: '自动路由：DeepSeek 谷期 → DeepSeek', ...base }
  }

  return { handled: false, targetId: null, reason: '未命中规划/调研/设计或编码/实现/调试类关键词，保持原有选人规则', ...base }
}

export default {
  BEIJING_OFFSET_MS,
  DEEPSEEK_PEAK_HOURS,
  PEAK_PRICE_MULTIPLIER,
  VALLEY_PRICE_MULTIPLIER,
  PEAK_LABEL,
  VALLEY_LABEL,
  HOLIDAY_VALLEY,
  HOLIDAY_VALLEY_LIST,
  CODING_KEYWORDS_ZH,
  CODING_KEYWORDS_EN,
  PLANNING_KEYWORDS_ZH,
  PLANNING_KEYWORDS_EN,
  getDeepSeekPeakState,
  isDeepSeekPeak,
  classifyTaskDomain,
  decidePeakCodingRoute,
}
