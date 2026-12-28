import { EMPLOYEES, MODEL_OPTIONS } from './i18n.js'
import { geminiUsageFields } from '../../gateway/usage.mjs'
export function pad2(n) { return n < 10 ? '0' + n : String(n) }

export function asDate(value) {
  if (value === null || value === undefined || value === '') return null
  const d = typeof value === 'number' ? new Date(value) : new Date(String(value))
  return isNaN(d.getTime()) ? null : d
}

export function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() }

export function fmtClock(value) {
  const d = asDate(value)
  if (!d) return ''
  return pad2(d.getHours()) + ':' + pad2(d.getMinutes())
}

export function fmtRowTime(value) {
  const d = asDate(value)
  if (!d) return ''
  const now = new Date()
  const diff = Math.round((startOfDay(now) - startOfDay(d)) / 86400000)
  if (diff === 0) return fmtClock(d)
  if (diff === 1) return '昨天'
  if (d.getFullYear() === now.getFullYear()) return (d.getMonth() + 1) + '月' + d.getDate() + '日'
  return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate()
}

export function fmtTime(value) {
  const d = asDate(value)
  if (!d) return ''
  const now = new Date()
  const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()
  try {
    if (sameDay) return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
    return d.toLocaleString(undefined, { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
  } catch (e) {
    return sameDay ? d.toTimeString().slice(0, 8) : d.toLocaleString()
  }
}

export function dayKeyOf(value) {
  const d = asDate(value)
  if (!d) return ''
  return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate()
}

export function dayLabelOf(value, t) {
  const d = asDate(value)
  if (!d) return ''
  const now = new Date()
  const diff = Math.round((startOfDay(now) - startOfDay(d)) / 86400000)
  if (diff === 0) return t('today')
  if (diff === 1) return t('yesterday')
  if (d.getFullYear() === now.getFullYear()) return (d.getMonth() + 1) + '月' + d.getDate() + '日'
  return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日'
}

export function fmtSecs(sec) {
  if (!Number.isFinite(sec) || sec < 0) return ''
  if (sec < 60) {
    const r = Math.round(sec * 10) / 10
    return (r % 1 === 0 ? r.toFixed(0) : r.toFixed(1)) + 's'
  }
  const total = Math.round(sec)
  const m = Math.floor(total / 60)
  const s = total % 60
  return m + 'm ' + pad2(s) + 's'
}

export function fmtDuration(ms) {
  if (!Number.isFinite(ms) || ms < 0) return ''
  return fmtSecs(ms / 1000)
}

export function fmtNumber(n) {
  if (!Number.isFinite(n)) return '0'
  try { return n.toLocaleString() } catch (e) { return String(n) }
}

export function shortId(id, n) {
  const s = String(id || '')
  return s.length > n ? s.slice(0, n) : s
}

export function modelLabel(id) {
  const s = String(id || '')
  if (!s) return ''
  const m = /^(?:gemini-)?4-neon-(low|medium|high|xhigh)$/.exec(s)
  if (m) return 'Gemini 4 Neon (' + m[1].charAt(0).toUpperCase() + m[1].slice(1) + ')'
  return s
}

export function modelDisplay(id) {
  const s = String(id || '')
  if (!s) return ''
  for (let i = 0; i < MODEL_OPTIONS.length; i++) {
    if (MODEL_OPTIONS[i].id === s) return MODEL_OPTIONS[i].label
  }
  return modelLabel(s)
}

export function baseName(p) {
  if (!p) return ''
  const parts = String(p).replace(/[\\/]+$/, '').split(/[\\/]/)
  return parts[parts.length - 1] || String(p)
}

export function normalizePath(p) {
  return String(p || '').trim().replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase()
}

export function oneLine(s) { return String(s || '').replace(/\s+/g, ' ').trim() }
// One excerpt rule for both the snapshot fallback and the batch summary:
// collapse whitespace, trim, cap at 80 chars (same as Host excerptText).
export function excerptOf(value) {
  return String(value === null || value === undefined ? '' : value).replace(/\s+/g, ' ').trim().slice(0, 80)
}

// Clipboard handoff payload: whitespace-only text counts as "nothing read".
export function nonBlankClipboardText(value) {
  return typeof value === 'string' && value.trim() ? value : ''
}

export function employeeById(id) {
  if (id === 'intranet') id = 'ds_intranet'
  for (let i = 0; i < EMPLOYEES.length; i++) if (EMPLOYEES[i].id === id) return EMPLOYEES[i]
  return null
}

export function toolsElapsedSeconds(tools, turn, now) {
  let sum = 0
  let any = false
  for (let i = 0; i < tools.length; i++) {
    const d = tools[i] && tools[i].duration_seconds
    if (Number.isFinite(d) && d >= 0) { sum += d; any = true }
  }
  if (any) return sum
  if (turn) {
    if (Number.isFinite(turn.duration_seconds) && turn.duration_seconds >= 0) return turn.duration_seconds
    const a = asDate(turn.started_at)
    const b = turn.finished_at ? asDate(turn.finished_at) : (turn.status === 'running' ? new Date(now) : null)
    if (a && b) return Math.max(0, (b.getTime() - a.getTime()) / 1000)
  }
  return null
}

export function totalTokensOf(usage) {
  if (!usage || typeof usage !== 'object') return null
  const { input_tokens: input, cache_read_tokens: cacheRead, cache_write_tokens: cacheWrite,
    output_tokens: output, total_tokens: reported } = geminiUsageFields(usage)
  // Align with DSH native StatsPills total (uncachedInput + cacheRead + cacheWrite + output):
  // agy reports total_tokens = input_tokens + output_tokens excluding cache_read_tokens,
  // so include cache_read/cache_write when reported omits them so dialog rows sum to the total.
  if (input !== null || cacheRead !== null || cacheWrite !== null || output !== null) {
    const partsTotal = (input || 0) + (cacheRead || 0) + (cacheWrite || 0) + (output || 0)
    if (reported === null) return partsTotal
    if ((cacheRead || 0) > 0 && reported <= (input || 0) + (output || 0)) return partsTotal
    return reported
  }
  return reported
}
