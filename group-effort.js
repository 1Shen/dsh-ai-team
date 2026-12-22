// G4.2 group-chat automatic reasoning-effort policy (pure functions).
//
// Server-side policy used by group-runner at enqueue time; the UI mirrors the
// same rules only for preview. Nothing here talks to a model, spawns a process
// or reads files.
//
// User policy: DeepSeek normal=low / complex=high; Gemini normal=medium /
// complex=high; ChatGPT (Codex) normal=low / complex=high. Auto mode NEVER
// selects max, xhigh, ultra or persistent (nor a Helium model).
// DeepSeek "intranet" (出差 DS) effort is uncontrolled remotely.

export const DEEPSEEK_EFFORTS = Object.freeze({ normal: 'low', complex: 'high' })
export const GEMINI_EFFORTS = Object.freeze({ normal: 'medium', complex: 'high' })
export const CODEX_EFFORTS = Object.freeze({ normal: 'low', complex: 'high' })
export const SYNTHESIS_EFFORT = 'high'

// Values auto mode must never produce (manual private-chat selection is not
// affected by this module). 'off' is intentionally not auto-selected either.
// 'ultra' / 'persistent' are Codex CLI-only tiers that auto mode must skip.
export const AUTO_EFFORT_DENYLIST = Object.freeze(['max', 'xhigh', 'off', 'minimal', 'none', 'Helium', 'ultra', 'persistent'])

export const EFFORT_COMPLEX_MIN_CHARS = 180
export const EFFORT_MAX_REASONS = 8

// Conservative complexity keywords. Deliberately excludes broad words such as
// 方案 / 设计 / 建议 / 帮 / 列清单 / 整理 and bare English code/design/plan.
export const COMPLEX_KEYWORDS_ZH = Object.freeze([
  '架构', '重构', '调试', '排障', '根因', '疑难', '多步', '长程', '审计', '安全评估',
  '并发', '性能', '迁移', '跨文件', '多文件', '完整实现', '完整方案', '详细设计', '方案设计',
  '评审', '测试', '排查', '优化', '部署', '复杂', '深入', '详细', '全面',
])

// English stems are matched with a leading word boundary so e.g. "latest" does
// not match "test". Covers: architect*, refactor*, debug*, troubleshoot*,
// root cause, audit*, security, concurren*, performance, migrat*, cross-file,
// multi-file, review*, test*, optimi*, deploy*, complex*, detailed*,
// comprehensive*. No bare code/design/help/scheme/plan.
export const COMPLEX_KEYWORDS_EN = Object.freeze([
  'architect', 'refactor', 'debug', 'troubleshoot', 'root cause', 'audit', 'security', 'concurren',
  'performance', 'migrat', 'cross-file', 'multi-file', 'review', 'test', 'optimi', 'deploy',
  'complex', 'detailed', 'comprehensive',
])

const COMPLEX_KEYWORDS_EN_RE = new RegExp('\\b(?:' + COMPLEX_KEYWORDS_EN.join('|') + ')', 'gi')

// v21: design/report references and hand-off phrases raise the effort to high.
const REPORT_DIR_RE = /docs[\\/]reports\b/i
const MARKDOWN_PATH_RE = /[\w.\\/-]+\.md\b/i
const REPORT_HANDOFF_PHRASES = Object.freeze(['按报告', '按方案', '参考报告', '接手实现'])

// Quoted literal output segments (「…」 『…』 “…” "…" '…') are excluded from
// keyword matching only. They still count for length and are never modified in
// the actual task text sent to models.
const QUOTED_LITERAL_RE = /「[^」]*」|『[^』]*』|“[^”]*”|"[^"]*"|'[^']*'/g

/**
 * Remove quoted literal segments before keyword scanning.
 * @param {string} text
 */
export function stripQuotedLiterals(text) {
  return String(text ?? '').replace(QUOTED_LITERAL_RE, ' ')
}

/** Normalize an explicit handoff/override effort choice. Returns 'normal' | 'high' | null. */
export function normalizeEffortChoice(value) {
  if (typeof value !== 'string') return null
  const v = value.trim().toLowerCase()
  return v === 'normal' || v === 'high' ? v : null
}

/**
 * Classify a task as 'low' (normal) or 'high' (complex).
 * Complex when ANY of:
 *  - taskText with all whitespace removed is >= 180 chars;
 *  - synthesisExpected === true;
 *  - the text OUTSIDE quoted literal output segments contains a conservative
 *    complexity keyword (Chinese list + English stems above).
 * Calling more than one member is NOT treated as complexity by itself: a
 * short question to two models should not force both into high effort.
 * @param {string} taskText
 * @param {{called?: string[]|number, synthesisExpected?: boolean}} [options]
 * @returns {{level:'low'|'high', reasons:string[]}}
 */
export function classifyEffort(taskText, { called = [], synthesisExpected = false } = {}) {
  const text = String(taskText ?? '')
  const reasons = []
  const stripped = text.replace(/\s+/g, '')
  if (stripped.length >= EFFORT_COMPLEX_MIN_CHARS) {
    reasons.push(`长任务（去空白后 ${stripped.length} 字 ≥ ${EFFORT_COMPLEX_MIN_CHARS}）`)
  }
  if (synthesisExpected === true) reasons.push('预计多模型整合')

  // Keyword scan only on text outside quoted literal output segments.
  const scan = stripQuotedLiterals(text)
  const matched = []
  const seen = new Set()
  for (const kw of COMPLEX_KEYWORDS_ZH) {
    if (scan.includes(kw)) {
      const key = kw.toLowerCase()
      if (!seen.has(key)) { seen.add(key); matched.push(kw) }
    }
  }
  for (const enMatch of scan.matchAll(COMPLEX_KEYWORDS_EN_RE)) {
    const key = String(enMatch[0]).toLowerCase()
    if (!seen.has(key)) { seen.add(key); matched.push(String(enMatch[0])) }
  }
  if (matched.length) reasons.push(`关键词：${matched.join('、')}`)
  // v21: referencing a design/report file or a hand-off phrase means high effort.
  if (REPORT_DIR_RE.test(scan) || MARKDOWN_PATH_RE.test(scan) || REPORT_HANDOFF_PHRASES.some(p => scan.includes(p))) {
    reasons.push('引用设计/报告文件')
  }

  return {
    level: reasons.length > 0 ? 'high' : 'low',
    reasons: reasons.slice(0, EFFORT_MAX_REASONS),
  }
}

export const EFFORT_MODES = Object.freeze(['sticky', 'per-turn', 'off'])
export const DEFAULT_EFFORT_MODE = 'sticky'

export function normalizeEffortMode(mode, autoEffort) {
  return EFFORT_MODES.includes(mode) ? mode : autoEffort === false ? 'off' : DEFAULT_EFFORT_MODE
}

export function providerEffortForLevel(provider, level) {
  if (!['deepseek', 'gemini', 'codex'].includes(provider)) return null
  return level === 'high' ? 'high' : provider === 'gemini' ? 'medium' : 'low'
}

export function validEffortLock(provider, lock) {
  return !!lock && ['manual', 'auto'].includes(lock.source) && !!lock.level &&
    providerEffortForLevel(provider, lock.level) === lock.level &&
    Number.isFinite(lock.updatedAt) && [0, 1].includes(lock.upgrades)
}

export function resolveStickyMemberEffort({ provider, level, existingLock, manualLock, synthesis = false, now = Date.now() }) {
  const old = validEffortLock(provider, existingLock) ? existingLock : null
  const effort = manualLock ?? providerEffortForLevel(provider, level)
  if (!effort || effort !== providerEffortForLevel(provider, effort)) {
    throw Object.assign(new Error('成员档位不合法。'), { status: 400, code: 'INVALID_EFFORT_LOCK' })
  }
  if (!manualLock && old && (synthesis || old.source === 'manual' || old.level === 'high' || effort !== 'high' || old.upgrades)) {
    return { effort: old.level, lock: old, changed: false, sticky: true, reason: '沿用会话锁定档位（保缓存）' }
  }
  const changed = !!old && old.level !== effort
  const lock = { level: effort, source: manualLock ? 'manual' : 'auto', updatedAt: now, upgrades: !manualLock && changed ? 1 : 0 }
  return { effort, lock, changed, sticky: false, reason: manualLock ? '手动锁定' : changed ? '会话升档' : '首次定档' }
}

export function buildEffortPlan({ autoEffort = true, effortMode, memberLocks = {}, members = [], channels = {},
  manualLock, taskText = '', called = [], synthesisExpected = false, explicitEffort = null } = {}) {
  effortMode = normalizeEffortMode(effortMode, autoEffort)
  const enabled = effortMode !== 'off'
  const explicit = enabled ? normalizeEffortChoice(explicitEffort) : null
  let level
  let reasons
  if (explicit) {
    // v21: explicit handoff/override locks the level; still never selects max/xhigh.
    level = explicit === 'high' ? 'high' : 'low'
    reasons = [explicit === 'high' ? '交接/显式指定高档位' : '交接/显式指定常规档位']
  } else {
    const classified = classifyEffort(taskText, { called, synthesisExpected })
    level = classified.level
    reasons = classified.reasons
  }
  const byMember = {}
  for (const id of Array.isArray(called) ? called : []) {
    const provider = members.find(m => m.id === id)?.provider || id
    const remote = channels[id] === 'intranet'
    const effort = remote ? 'uncontrolled' : enabled ? providerEffortForLevel(provider, level) : null
    byMember[id] = effortMode === 'sticky' && effort && !remote
      ? resolveStickyMemberEffort({ provider, level, existingLock: memberLocks[id],
        manualLock: typeof manualLock === 'string' ? manualLock : manualLock?.[id] })
      : { effort, lock: null, changed: false, sticky: false, reason: remote ? '出差通道' : effortMode }
  }
  return {
    effortMode, byMember,
    autoEffort: enabled,
    level,
    reasons,
    deepseek: enabled ? (level === 'high' ? DEEPSEEK_EFFORTS.complex : DEEPSEEK_EFFORTS.normal) : null,
    gemini: enabled ? (level === 'high' ? GEMINI_EFFORTS.complex : GEMINI_EFFORTS.normal) : null,
    codex: enabled ? (level === 'high' ? CODEX_EFFORTS.complex : CODEX_EFFORTS.normal) : null,
    synthesis: enabled ? SYNTHESIS_EFFORT : null,
    intranet: 'uncontrolled',
  }
}
