import { employeeById, fmtNumber, fmtSecs, toolsElapsedSeconds, totalTokensOf } from './format.js'
import { postJsonRemote } from './api.js'
import { groupMentionSegments } from './group-helpers.js'
import { remoteFoldPreview, remoteNeedsFold } from './remote-status.js'
import { geminiUsageFields } from '../../gateway/usage.mjs'
import React from 'react'
const h = React.createElement
const useState = React.useState
const useEffect = React.useEffect
const useRef = React.useRef
import { EMPLOYEES, REMOTE_FOLD_CHARS, REMOTE_FOLD_LINES } from './i18n.js'

export let ecErrorReporter = null
export function setEcErrorReporter(fn) { ecErrorReporter = fn }
export function EmployeesGlyph(props) {
  const size = (props && props.size) || 18
  return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true },
    h('circle', { cx: 8.5, cy: 8.6, r: 3.1, stroke: 'currentColor', strokeWidth: 1.8 }),
    h('path', { d: 'M3.2 18.7c.5-2.9 2.6-4.5 5.3-4.5s4.8 1.6 5.3 4.5', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' }),
    h('circle', { cx: 16.3, cy: 9.5, r: 2.3, stroke: 'currentColor', strokeWidth: 1.7 }),
    h('path', { d: 'M15.3 14.2c2.7-.3 4.8 1.2 5.4 4.1', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' }))
}

export function Spinner(props) {
  return h('span', { className: 'ec-spin' + (props && props.small ? ' ec-spin--sm' : ''), 'aria-hidden': true })
}

// Shared status-dot mapping + node renderer used by StatusDot (rails/rows) and
// PanelStatusDot (DeepSeek/Gemini/ChatGPT headers). `panel` mode mirrors the
// header dot semantics: busy/warn/error keep their tone, unknown/offline/idle
// collapse to idle and every other known level renders as ok.
export function resolveStatusTone(level, opts) {
  const o = opts || {}
  if (o.panel === true) {
    return level === 'busy' ? 'busy'
      : level === 'warn' ? 'warn'
        : level === 'error' ? 'error'
          : level === 'unknown' || level === 'offline' || level === 'idle' ? 'idle' : 'ok'
  }
  return (level === 'busy' || o.spinning === true) ? 'busy'
    : level === 'error' ? 'error'
      : level === 'warn' ? 'warn'
        : level === 'ok' ? 'ok'
          : level === 'offline' ? 'offline' : 'idle'
}

export function statusDotNode(props) {
  return h('span', Object.assign({
    className: props.className,
    title: props.label || '',
    role: 'img',
    'aria-label': props.label || '',
  }, props.style ? { style: props.style } : null, props.attrs || null))
}

export function StatusDot(props) {
  const level = props.level || 'idle'
  const px = props.size || 9
  const cls = resolveStatusTone(level, props)
  return statusDotNode({
    className: 'ec-statusdot ec-statusdot--' + cls,
    label: props.label,
    style: { width: (px + 4) + 'px', height: (px + 4) + 'px' },
  })
}

export function Avatar(props) {
  const emp = employeeById(props.kind) || EMPLOYEES[0]
  const size = props.size || 40
  const radius = props.radius !== undefined ? props.radius : Math.max(6, Math.round(size * 0.3))
  const badgePx = Math.max(12, Math.round(size * 0.4))
  const brokenPair = useState(false)
  const broken = brokenPair[0]
  const setBroken = brokenPair[1]
  const style = { width: size + 'px', height: size + 'px', borderRadius: radius + 'px', fontSize: Math.max(10, Math.round(size * 0.42)) + 'px' }
  return h('span', { className: 'ec-avatar' + (props.className ? ' ' + props.className : ''), style: style },
    broken || !emp.avatar
      ? h('span', { className: 'ec-avatar-fallback', style: { borderRadius: radius + 'px' }, role: 'img', 'aria-label': props.alt || emp.name }, emp.initial)
      : h('img', {
        className: 'ec-avatar-img',
        src: emp.avatar,
        alt: props.alt || emp.name,
        draggable: false,
        style: { borderRadius: radius + 'px' },
        onError: function () { setBroken(true) },
      }),
    props.dot ? h(StatusDot, { level: props.dot.level, label: props.dot.label, spinning: props.dot.spinning, size: props.dotSize || (size >= 40 ? 10 : 8) }) : null,
    emp.badge === 'globe'
      ? h('span', {
        className: 'ec-avatar-badge',
        'aria-hidden': true,
        style: { width: badgePx + 'px', height: badgePx + 'px' },
      }, h('svg', { width: Math.max(7, badgePx - 5), height: Math.max(7, badgePx - 5), viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('circle', { cx: 8, cy: 8, r: 5.4, stroke: 'currentColor', strokeWidth: 1.4 }),
        h('ellipse', { cx: 8, cy: 8, rx: 2.4, ry: 5.4, stroke: 'currentColor', strokeWidth: 1.2 }),
        h('path', { d: 'M2.6 8h10.8', stroke: 'currentColor', strokeWidth: 1.2 })))
      : null)
}

export function GeminiStatePill(props) {
  const t = props.t
  const state = props.state || 'idle'
  if (state === 'thinking' || state === 'tool') {
    return h('span', { className: 'ec-pill ec-pill--running' }, h(Spinner), h('span', null, t(state === 'tool' ? 'gsTool' : 'gsThinking')))
  }
  if (state === 'failed') {
    return h('span', { className: 'ec-pill ec-pill--failed' }, h('span', { className: 'ec-pill-dot', style: { background: 'var(--dsw-alias-state-error-primary)' } }), h('span', null, t('gsFailed')))
  }
  return h('span', { className: 'ec-pill ec-pill--idle' }, h('span', { className: 'ec-pill-dot' }), h('span', null, t('gsIdle')))
}

// ---------------------------------------------------------------------
// AI Team: leaf components
// ---------------------------------------------------------------------
export function ToolDetail(props) {
  const t = props.t
  const tool = props.tool || {}
  const isError = !!tool.error || (tool.state !== 'running' && tool.state !== 'done')
  const stateLabel = tool.state === 'running'
    ? t('toolRunning')
    : isError ? (tool.state === 'cancelled' ? t('statusCancelled') : t('toolError')) : t('toolDone')
  const kids = [
    h('div', { key: 'head', className: 'ec-tool-head' },
      h('span', { key: 'name', className: 'ec-tool-name' }, tool.display_name || tool.name || 'tool'),
      h('span', { key: 'state', className: 'ec-tool-state' + (isError ? ' ec-tool-state--error' : '') },
        tool.state === 'running' ? h(Spinner, { small: true }) : null,
        h('span', null, stateLabel))),
  ]
  if (tool.error) kids.push(h('div', { key: 'err', className: 'ec-error-item', role: 'alert' }, String(tool.error)))
  if (tool.args_text) {
    kids.push(h('div', { key: 'args' },
      h('div', { className: 'ec-k' }, t('argsLabel')),
      h('pre', { className: 'ec-code' }, tool.args_text)))
  }
  if (tool.output) {
    kids.push(h('details', { key: 'out', className: 'ec-details' },
      h('summary', null, t('outputLabel', { n: tool.output.length })),
      h('pre', { className: 'ec-code' }, tool.output)))
  } else if (typeof tool.summary === 'string' && tool.summary) {
    kids.push(h('div', { key: 'summary', className: 'ec-note' }, tool.summary))
  } else if (tool.state === 'done') {
    kids.push(h('div', { key: 'empty', className: 'ec-note' }, t('outputEmpty')))
  }
  if (tool.output_truncated) kids.push(h('div', { key: 'otr', className: 'ec-note' }, t('truncated')))
  return h('div', { className: 'ec-tool-card' }, kids)
}

// Tools of one turn: running tools are compact lines; finished tools fold
// into a single pill ("✓ 已调用 N 个工具 · Xs ▸") that expands on click.
export function ToolGroup(props) {
  const t = props.t
  const tools = props.tools || []
  const turn = props.turn || null
  const now = props.now
  const openPair = useState(false)
  const open = openPair[0]
  const setOpen = openPair[1]
  // A tool step only counts as live while its own turn is running; when a
  // turn was cancelled/failed mid-tool the frozen "running" step must not
  // keep spinning or count elapsed time forever.
  const turnLive = !!(turn && turn.status === 'running')
  const running = []
  const finished = []
  for (let i = 0; i < tools.length; i++) {
    if (turnLive && tools[i] && tools[i].state === 'running') running.push(tools[i])
    else finished.push(tools[i])
  }
  const nodes = []
  const startMs = turn && turn.started_at ? Date.parse(turn.started_at) : NaN
  const endMs = turnLive ? now : (turn && turn.finished_at ? Date.parse(turn.finished_at) : now)
  const elapsedOf = function (tool) {
    if (Number.isFinite(tool.duration_seconds) && tool.duration_seconds >= 0) return fmtSecs(tool.duration_seconds)
    if (Number.isFinite(startMs) && Number.isFinite(endMs)) return fmtSecs(Math.max(0, (endMs - startMs) / 1000))
    return ''
  }
  if (running.length) {
    running.forEach(function (tool, i) {
      const elapsed = elapsedOf(tool)
      nodes.push(h('div', { key: 'run-' + i, className: 'ec-tool-run' },
        h(Spinner, { small: true }),
        h('span', { className: 'ec-tool-run-name' }, tool.display_name || tool.name || 'tool'),
        elapsed ? h('span', { className: 'ec-tool-run-time' }, elapsed) : null))
    })
  }
  const capsuleTools = running.length ? finished : tools
  if (capsuleTools.length) {
    let errorCount = 0
    for (let i = 0; i < capsuleTools.length; i++) {
      const x = capsuleTools[i]
      if (x && (x.error || x.state !== 'done')) errorCount++
    }
    const n = capsuleTools.length
    const totalSec = toolsElapsedSeconds(capsuleTools, turn, now)
    let label = errorCount ? t('toolsCalledSomeFailed', { n: n, f: errorCount }) : t('toolsCalled', { n: n })
    if (totalSec !== null && totalSec > 0) label += ' · ' + fmtSecs(totalSec)
    label += open ? ' ▾' : ' ▸'
    nodes.push(h('button', {
      key: 'capsule',
      type: 'button',
      className: 'ec-tools-capsule' + (errorCount ? ' ec-tools-capsule--error' : ''),
      'aria-expanded': !!open,
      onClick: function () { setOpen(function (v) { return !v }) },
    }, label))
    if (open) {
      nodes.push(h('div', { key: 'expanded', className: 'ec-tools-expanded' }, capsuleTools.map(function (tool, i) {
        return h(ToolDetail, { key: 'td-' + i, tool: tool, t: t })
      })))
    }
  }
  return h('div', { className: 'ec-toolgroup' }, nodes)
}

export function visibleDmText(text) {
  const marker = '\n\n[本轮用户消息]\n'
  const pos = text.indexOf(marker)
  return pos >= 0 && /^\[(身份|个人人设|关于你的私下了解)\]/.test(text) ? text.slice(pos + marker.length) : text
}
export const EC_MIC_SVG = h('svg', { width: 16, height: 16, 'data-icon': 'dsw-icon-microphone-outline-regular', 'aria-hidden': true },
  h('use', { href: '#dsw-icon-microphone-outline-regular' }))
export const EC_STAT_GAUGE_SVG = h('svg', { width: 14, height: 14, 'data-icon': 'dsw-icon-gauge-outline-regular', 'aria-hidden': true },
  h('use', { href: '#dsw-icon-gauge-outline-regular' }))
export const EC_STAT_DB_SVG = h('svg', { width: 14, height: 14, 'data-icon': 'dsw-icon-database-outline-regular', 'aria-hidden': true },
  h('use', { href: '#dsw-icon-database-outline-regular' }))
export const EC_SEND_SVG = h('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': true },
  h('path', { d: 'M8.3125 0.980183C8.66767 1.0531 8.97902 1.20418 9.2627 1.43233C9.48724 1.61297 9.73029 1.85793 9.97949 2.10714L14.707 6.83468L13.293 8.24874L9 3.95577V15.0417H7V3.95577L2.70703 8.24874L1.29297 6.83468L6.02051 2.10714C6.26971 1.85793 6.51277 1.61297 6.7373 1.43233C6.97662 1.23986 7.28445 1.04402 7.6875 0.980183C7.8973 0.947006 8.1031 0.95516 8.3125 0.980183Z', fill: 'currentColor' }))
export const EC_STOP_SVG = h('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': true }, h('rect', { x: 3, y: 3, width: 10, height: 10, rx: 3, fill: 'currentColor' }))

/** Collapse empty draft strictly to 36px (matching native InputBar .input floor) and auto-grow up to 336px. */
export function resizeNativeTextarea(el, draft) {
  if (!el || !el.style) return
  try {
    if (!draft) { el.style.height = '36px'; return }
    el.style.height = '0px'
    const next = Math.min(336, Math.max(36, el.scrollHeight || 36))
    el.style.height = next + 'px'
  } catch (e) { /* ignore */ }
}

/** Exact native DSH token-format.ts compact formatter: 517 / 12.2K / 517K / 1.2M / 847M. */
export function formatCompactTokens(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return '0'
  const v = Math.round(value)
  const scaled = function (candidate) { return candidate >= 100 ? String(Math.round(candidate)) : String(Math.round(candidate * 10) / 10) }
  if (v < 1000) return String(v)
  if (v < 1000000) return scaled(v / 1000) + 'K'
  return scaled(v / 1000000) + 'M'
}

/** Exact native DSH token-format.ts cache-hit percentage without falsely rounding partial hits to 100%. */
export function formatCacheHitPercentNative(cacheReadTokens, promptTokens) {
  if (!Number.isFinite(promptTokens) || promptTokens <= 0) return null
  const cr = Math.max(0, Math.round(cacheReadTokens))
  const pt = Math.max(1, Math.round(promptTokens))
  const missed = pt - cr
  if (missed <= 0) return '100'
  const pct = Math.round((cr / pt) * 100)
  if (pct < 100) return String(pct)
  let places = 1
  let scaledGap = missed * 200
  const denomTens = Math.floor(pt / 10)
  while (denomTens > 0 && scaledGap <= denomTens && places < 6) { scaledGap *= 10; places += 1 }
  const denomOnes = pt % 10
  let loss = 5
  for (let k = 1; k < 5; k++) {
    const factor = k * 2 + 1
    const threshold = factor * denomTens + Math.floor((factor * denomOnes) / 10)
    if (scaledGap <= threshold) { loss = k; break }
  }
  return '99.' + '9'.repeat(places - 1) + String(10 - loss)
}

/** Token & activity metrics supported by the Gemini relay usage object (absent fields are never invented). */
export function geminiComposerMetrics(data) {
  const turns = [data?.turns, data?.group_turns].filter(Array.isArray).flat()
    .filter(Boolean).sort((a,b) => (Date.parse(a.started_at) || 0) - (Date.parse(b.started_at) || 0))
  const ids = new Set()
  let cacheWriteSum = 0
  let hasWrite = false
  let hasAny = false
  let turnsCount = 0
  let stepsCount = 0
  let lastTokens = null
  let totalTokens = 0
  let inputSum = 0
  let cacheReadSum = 0
  let outputSum = 0
  let hasInput = false
  let hasCacheField = false
  let hasOutput = false
  for (let i = 0; i < turns.length; i++) {
    const turn = turns[i]
    if (!turn || typeof turn !== 'object') continue
    const keys = [turn.turn_id, turn.run_id].filter(Boolean)
    if (keys.some(id => ids.has(id))) continue
    keys.forEach(id => ids.add(id))
    turnsCount += 1
    if (Array.isArray(turn.tools)) stepsCount += turn.tools.length
    else if (typeof turn.tool_count === 'number' && Number.isFinite(turn.tool_count)) stepsCount += Math.max(0, Math.round(turn.tool_count))
    const meta = turn.meta && typeof turn.meta === 'object' ? turn.meta : null
    const raw = (turn.usage && typeof turn.usage === 'object') ? turn.usage
      : (meta && meta.usage && typeof meta.usage === 'object' ? meta.usage
        : (meta && meta.last_step_usage && typeof meta.last_step_usage === 'object' ? meta.last_step_usage : null))
    if (!raw) continue
    const usage = geminiUsageFields(raw)
    if (Number.isFinite(usage.cache_write_tokens)) { cacheWriteSum += Math.max(0, usage.cache_write_tokens); hasWrite = true }
    const tokens = totalTokensOf(usage)
    if (typeof usage.input_tokens === 'number' && Number.isFinite(usage.input_tokens)) { inputSum += Math.max(0, usage.input_tokens); hasInput = true }
    if (typeof usage.cache_read_tokens === 'number' && Number.isFinite(usage.cache_read_tokens)) { cacheReadSum += Math.max(0, usage.cache_read_tokens); hasCacheField = true }
    if (typeof usage.output_tokens === 'number' && Number.isFinite(usage.output_tokens)) { outputSum += Math.max(0, usage.output_tokens); hasOutput = true }
    if (tokens === null) continue
    hasAny = true
    lastTokens = tokens
    totalTokens += tokens
  }
  return {
    hasAny: hasAny,
    turnsCount: turnsCount,
    stepsCount: stepsCount,
    lastTokens: lastTokens,
    totalTokens: totalTokens,
    inputSum: inputSum,
    cacheReadSum: cacheReadSum, cacheWriteSum, hasWrite,
    outputSum: outputSum,
    hasInput: hasInput,
    hasCacheField: hasCacheField,
    hasOutput: hasOutput,
    // Antigravity reports uncached input_tokens and cache_read_tokens as
    // separate parts of the prompt (total_tokens includes both). Native
    // cache-hit math divides cached prompt tokens by all prompt tokens.
    cacheHitPct: (hasInput && hasCacheField && (inputSum + cacheReadSum) > 0) ? Math.max(0, Math.min(100, Math.round((cacheReadSum / (inputSum + cacheReadSum)) * 100))) : null,
    cacheHitText: (hasInput && hasCacheField && (inputSum + cacheReadSum) > 0) ? formatCacheHitPercentNative(cacheReadSum, inputSum + cacheReadSum) : null,
  }
}

/** Shared native DSH StatsPills dock shell; Gemini/Codex build their own pills. */
export function MemberStatsDock(props) {
  if (!props.className) {
    const node = { className: 'ec-native-composer-dock', 'data-composer-dock': '' }
    if (props.ariaHidden === true) node['aria-hidden'] = 'true'
    return h('div', node, props.pills === undefined ? null : props.pills)
  }
  return h('div', { className: 'ec-native-composer-dock ' + props.className, 'data-composer-dock': '' }, props.pills === undefined ? null : props.pills)
}

/** Native DSH StatsPills-aligned dock for Gemini private chat (exact icons, K/M tok format, click-open detail dialog). */
export function GeminiStatsDock(props) {
  const t = props.t
  const m = props.metrics || { hasAny: false, turnsCount: 0, stepsCount: 0 }
  const [open, setOpen] = useState(false)
  const anchorRef = useRef(null)
  useEffect(function () {
    if (!open) return undefined
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return undefined
    const onPointer = function (e) {
      const root = anchorRef.current
      if (root && e && e.target && typeof root.contains === 'function' && root.contains(e.target)) return
      setOpen(false)
    }
    const onKey = function (e) { if (e && e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return function () {
      try { document.removeEventListener('pointerdown', onPointer) } catch (e) { /* ignore */ }
      try { document.removeEventListener('keydown', onKey) } catch (e) { /* ignore */ }
    }
  }, [open])
  useEffect(function () { if (!m.hasAny && open) setOpen(false) }, [m.hasAny, open])
  const pills = []
  if (!m.hasAny) pills.push(h('span', { key: 'empty', className: 'ec-stat-pill ec-codex-stat--empty' }, t('geminiNoUsage')))
  if (m.turnsCount > 0) {
    const actText = m.stepsCount > 0
      ? t('composerStatsCounts', { turns: m.turnsCount, steps: m.stepsCount })
      : t('composerStatsTurns', { turns: m.turnsCount })
    pills.push(h('span', { key: 'activity', className: 'ec-stat-anchor', 'data-composer-stat': 'activity' },
      h('span', { className: 'ec-stat-pill', title: actText },
        EC_STAT_GAUGE_SVG,
        h('span', { className: 'ec-stat-label' }, actText))))
  }
  if (m.hasAny) {
    const compactTotal = t('composerTokCount', { count: formatCompactTokens(m.totalTokens) })
    const exactTotal = t('composerTokCount', { count: fmtNumber(m.totalTokens) })
    const cacheStr = m.cacheHitText !== undefined && m.cacheHitText !== null ? m.cacheHitText : (m.cacheHitPct !== null && m.cacheHitPct !== undefined ? String(m.cacheHitPct) : null)
    const cacheText = cacheStr !== null ? t('composerCacheHit', { n: cacheStr }) : null
    const ariaText = cacheText ? (compactTotal + ' · ' + cacheText) : compactTotal
    const rows = []
    const binding = props.data && props.data.binding ? props.data.binding : null
    const ctxTokens = binding && binding.context_tokens !== undefined && binding.context_tokens !== null && Number.isFinite(Number(binding.context_tokens)) ? Number(binding.context_tokens) : null
    if (ctxTokens !== null) rows.push(h('dt', { key: 'ctx-k' }, t('geminiContextRow')), h('dd', { key: 'ctx-v' }, formatCompactTokens(ctxTokens)))
    if (m.lastTokens !== null) {
      rows.push(h('dt', { key: 'r-k' }, t('composerUsageRoundRow')), h('dd', { key: 'r-v' }, t('composerTokCount', { count: fmtNumber(m.lastTokens) })))
    }
    if (cacheStr !== null) {
      rows.push(h('dt', { key: 'c-k' }, t('composerUsageCacheHitRow')), h('dd', { key: 'c-v' }, cacheStr + '%'))
    }
    if (m.hasInput) {
      rows.push(h('dt', { key: 'i-k' }, t('composerUsageInputRow')), h('dd', { key: 'i-v' }, t('composerTokCount', { count: fmtNumber(m.inputSum) })))
    }
    if (m.hasCacheField) {
      rows.push(h('dt', { key: 'cr-k' }, t('composerUsageCacheReadRow')), h('dd', { key: 'cr-v' }, t('composerTokCount', { count: fmtNumber(m.cacheReadSum) })))
    }
    if (m.hasWrite) rows.push(h('dt', { key: 'cw-k' }, t('codexUsageCacheWrite')), h('dd', { key: 'cw-v' }, fmtNumber(m.cacheWriteSum)))
    if (m.hasOutput) {
      rows.push(h('dt', { key: 'o-k' }, t('composerUsageOutputRow')), h('dd', { key: 'o-v' }, t('composerTokCount', { count: fmtNumber(m.outputSum) })))
    }
    pills.push(h('span', { key: 'usage', ref: anchorRef, className: 'ec-stat-anchor', 'data-composer-stat': 'usage' },
      h('button', {
        type: 'button',
        className: 'ec-stat-pill',
        'aria-haspopup': 'dialog',
        'aria-expanded': open ? 'true' : 'false',
        'aria-label': ariaText,
        title: t('composerUsageTitle', { round: fmtNumber(m.lastTokens), total: fmtNumber(m.totalTokens) }),
        onClick: function () { setOpen(function (v) { return !v }) },
      },
      EC_STAT_DB_SVG,
      h('span', { className: 'ec-stat-label' },
        t('geminiTotal') + ' ' + compactTotal,
        cacheText ? h('span', { className: 'ec-stat-sep', 'aria-hidden': true }, '·') : null,
        cacheText || null)),
      open ? h('div', { className: 'ec-stat-dialog', role: 'dialog', 'aria-label': t('composerUsageDialogTitle') },
        h('div', { className: 'ec-stat-dialog-title' },
          h('span', { className: 'ec-stat-dialog-label' }, EC_STAT_DB_SVG, t('composerUsageDialogTitle')),
          h('span', { className: 'ec-stat-dialog-val' }, exactTotal)),
        h('div', { className: 'ec-stat-dialog-rule', 'aria-hidden': true }),
        h('dl', { className: 'ec-stat-dialog-dl' }, rows)) : null))
    for (const [key, value] of [['codexUsageInput', m.hasInput ? m.inputSum : null],
      ['geminiCache', m.hasCacheField || m.hasWrite ? m.cacheReadSum + m.cacheWriteSum : null],
      ['codexUsageOutput', m.hasOutput ? m.outputSum : null]]) {
      if (value == null) continue
      pills.push(h('span', { key, className: 'ec-stat-pill ec-codex-stat', title: t(key) + ' · ' + fmtNumber(value) },
        h('span', { className: 'ec-codex-stat-label' }, t(key)), h('span', { className: 'ec-codex-stat-val' }, formatCompactTokens(value))))
    }
  }
  return MemberStatsDock({ className: 'ec-codex-dock', pills: pills })
}
/** Native-matching rAF SVG waveform: updates 80 line elements directly with zero React state churn (mirrors Waveform.tsx). */
export class EcErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
    this.retry = this.retry.bind(this)
  }
  static getDerivedStateFromError(error) {
    return { error: error || new Error('render error') }
  }
  componentDidCatch(error) {
    try { console.warn('[employee-center] component error:', error) } catch (e) { /* ignore */ }
    if (typeof ecErrorReporter === 'function') ecErrorReporter('error-boundary', error, 'EcErrorBoundary')
  }
  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps && prevProps.resetKey !== this.props.resetKey) {
      try { this.setState({ error: null }) } catch (e) { /* ignore */ }
    }
  }
  retry() {
    try { this.setState({ error: null }) } catch (e) { /* ignore */ }
  }
  render() {
    if (this.state.error) {
      if (typeof this.props.renderFallback === 'function') {
        try { return this.props.renderFallback(this.state.error, this.retry) } catch (e) { /* fall through */ }
      }
      return h('div', { className: 'ec-errorbar', role: 'alert' },
        h('span', null, '组件异常：' + String((this.state.error && this.state.error.message) || this.state.error || '')),
        h('button', { type: 'button', className: 'ec-link', onClick: this.retry }, '重试'))
    }
    return this.props.children
  }
}
export function PanelStatusDot(props) {
  const t = props.t
  const level = resolveStatusTone(props.level, { panel: true })
  const label = typeof props.label === 'string' && props.label ? props.label : t(props.labelKey || 'dsIdle')
  return statusDotNode({
    className: 'ec-codex-dot ec-codex-dot--' + level,
    label: label,
    attrs: { 'data-panel-status': level, 'data-codex-status': props.codex ? level : undefined },
  })
}

export function NoSessionPlaceholder(props) {
  const t = props.t
  const kind = props.kind || 'gemini'
  const emp = employeeById(kind) || EMPLOYEES[0]
  return h('div', { className: 'ec-empty' },
    h(Avatar, { kind: kind, size: 64, alt: emp.name }),
    h('div', { className: 'ec-empty-title' }, t('noSessionSelected')),
    h('div', { className: 'ec-empty-hint' }, t('pickSession')))
}

// =====================================================================
// v2.1 「出差 DS」 remote workspace components
// =====================================================================
export const FS_REVEAL_URL = '/agy-panel/api/fs/reveal'
const LOCAL_FILE_EXT_RE = /\.(?:md|js|mjs|ts|tsx|json|css|html|yml|yaml|py|txt|log|png|jpg|svg|pdf)(?:#L\d+(?:-L?\d+)?)?$/i

export function revealPath(path, context) {
  const body = { path: String(path || '') }
  const ctx = context && typeof context === 'object' ? context : {}
  if (ctx.attachment) body.attachment = ctx.attachment
  if (ctx.groupId) body.group_id = String(ctx.groupId)
  if (ctx.anchorId) body.anchor_session_id = String(ctx.anchorId)
  return postJsonRemote(FS_REVEAL_URL, body)
}

export function revealErrorText(t, err) {
  const key = ({ PATH_OUT_OF_SCOPE: 'groupRevealOutOfScope', FILE_NOT_FOUND: 'groupRevealNotFound', CWD_UNAVAILABLE: 'groupRevealNoCwd', INVALID_PATH: 'groupRevealInvalid' })[err && err.code] || 'groupRevealFailed'
  return typeof t === 'function' ? t(key) : key
}

export function isLocalFilePathText(value) {
  const s = typeof value === 'string' ? value.trim() : ''
  if (!s || /\s/.test(s)) return false
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(s)) return false
  if (/^[A-Za-z]:[\\/]/.test(s)) return true
  if (/^~[\\/]/.test(s)) return true
  return s.indexOf('/') !== -1 && LOCAL_FILE_EXT_RE.test(s)
}

export function decodeRevealDisplay(raw) {
  const stripped = String(raw || '').replace(/#L\d+(?:-L?\d+)?$/i, '')
  let out = stripped.replace(/^file:\/\//i, '')
  try { out = decodeURIComponent(out) } catch { /* keep raw text */ }
  if (/^\/[A-Za-z]:\//.test(out)) out = out.slice(1)
  return out
}

function appendInlineText(out, text) {
  if (!text) return
  const last = out[out.length - 1]
  if (last && last.type === 'text') last.text += text
  else out.push({ type: 'text', text: text })
}

function pushPlainInline(out, chunk, members) {
  if (!chunk) return
  if (Array.isArray(members) && members.length) {
    const segs = groupMentionSegments(chunk, members)
    for (const seg of segs) {
      if (seg.type === 'mention') out.push({ type: 'mention', text: seg.text })
      else appendInlineText(out, seg.text)
    }
  } else appendInlineText(out, chunk)
}

function parseInlineChunk(out, chunk, members) {
  let i = 0
  let buf = ''
  const flush = function () { if (buf) { pushPlainInline(out, buf, members); buf = '' } }
  while (i < chunk.length) {
    const rest = chunk.slice(i)
    const md = /^\[([^\]\n]+)\]\(([^)\s]+)\)/.exec(rest)
    if (md) {
      const label = md[1]
      const target = md[2]
      if (/^file:\/\//i.test(target)) {
        flush()
        out.push({ type: 'file', text: md[0], label: label, rawPath: target, displayPath: decodeRevealDisplay(target) })
        i += md[0].length
        continue
      }
      if (/^https?:\/\//i.test(target)) {
        flush()
        out.push({ type: 'extlink', text: md[0], label: label, href: target })
        i += md[0].length
        continue
      }
    }
    if (chunk[i] === '`') {
      const end = chunk.indexOf('`', i + 1)
      if (end > i + 1) {
        const inner = chunk.slice(i + 1, end)
        if (isLocalFilePathText(inner)) {
          flush()
          out.push({ type: 'file', text: chunk.slice(i, end + 1), label: inner, rawPath: inner, displayPath: inner })
          i = end + 1
          continue
        }
      }
    }
    if (chunk[i] === 'h' || chunk[i] === 'H') {
      const urlMatch = /^https?:\/\/[^\s<>"'`]+/i.exec(rest)
      if (urlMatch) {
        let urlText = urlMatch[0]
        const trail = /[.,;:!?)\]}，。；：！？）】]+$/.exec(urlText)
        if (trail) urlText = urlText.slice(0, -trail[0].length)
        if (urlText.length > 8) {
          flush()
          out.push({ type: 'extlink', text: urlText, label: urlText, href: urlText })
          i += urlText.length
          continue
        }
      }
    }
    buf += chunk[i]
    i += 1
  }
  flush()
}

// Zero-dependency inline parser: fenced code blocks stay plain text; markdown
// file:// links and inline-code local paths become reveal segments, http(s)
// links become external-link segments, and @mentions stay highlighted.
export function groupInlineSegments(text, members) {
  const src = text === null || text === undefined ? '' : String(text)
  if (!src) return []
  const out = []
  const fence = /```[\s\S]*?(?:```|$)/g
  let last = 0
  let m
  while ((m = fence.exec(src))) {
    if (m.index > last) parseInlineChunk(out, src.slice(last, m.index), members)
    appendInlineText(out, m[0])
    last = m.index + m[0].length
    if (m.index === fence.lastIndex) fence.lastIndex += 1
  }
  if (last < src.length) parseInlineChunk(out, src.slice(last), members)
  return out
}

export function CollapsibleText(props) {
  const t = props.t
  const text = String(props.text === null || props.text === undefined ? '' : props.text)
  const maxChars = props.maxChars || REMOTE_FOLD_CHARS
  const maxLines = props.maxLines || REMOTE_FOLD_LINES
  const pair = useState(false)
  const expanded = pair[0]
  const setExpanded = pair[1]
  const revealErrPair = useState('')
  const revealError = revealErrPair[0]
  const setRevealError = revealErrPair[1]
  const long = remoteNeedsFold(text, maxChars, maxLines)
  const shown = long && !expanded ? remoteFoldPreview(text, maxChars, maxLines) : text
  const Tag = props.as || 'div'
  const revealContext = props.revealContext && typeof props.revealContext === 'object' ? props.revealContext : null
  const onRevealPath = typeof props.onRevealPath === 'function' ? props.onRevealPath : null
  const doReveal = function (rawPath) {
    setRevealError('')
    const run = onRevealPath ? onRevealPath(rawPath) : revealPath(rawPath, revealContext)
    return Promise.resolve(run).catch(function (err) { setRevealError(revealErrorText(t, err)) })
  }
  let content = shown
  const enableInline = (props.mentionMembers !== undefined && props.mentionMembers !== null) || !!revealContext || !!onRevealPath || props.inlineLinks === true
  if (enableInline) {
    const segs = groupInlineSegments(shown, props.mentionMembers || [])
    if (segs.some(function (seg) { return seg.type !== 'text' })) {
      content = segs.map(function (seg, i) {
        if (seg.type === 'mention') return h('span', { key: 'mn-' + i, className: 'ec-group-mention' }, seg.text)
        if (seg.type === 'file') {
          return h('button', {
            key: 'fl-' + i, type: 'button', className: 'ec-file-link', title: t('groupRevealTitle', { path: seg.displayPath }),
            onClick: function (e) { if (e && typeof e.preventDefault === 'function') e.preventDefault(); if (e && typeof e.stopPropagation === 'function') e.stopPropagation(); doReveal(seg.rawPath) },
          }, seg.label)
        }
        if (seg.type === 'extlink') return h('a', { key: 'el-' + i, className: 'ec-ext-link', href: seg.href, target: '_blank', rel: 'noopener noreferrer' }, seg.label)
        return seg.text
      })
    }
  }
  return h(React.Fragment, null,
    h(Tag, { className: props.className || undefined, style: { whiteSpace: 'pre-wrap' } }, content),
    revealError ? h('div', { className: 'ec-note ec-group-reveal-error', role: 'alert' }, revealError) : null,
    long
      ? h('button', {
        type: 'button',
        className: 'ec-link ec-remote-fold',
        'aria-expanded': expanded,
        onClick: function () { setExpanded(function (v) { return !v }) },
      }, expanded ? t('remoteFoldCollapse') : t('remoteFoldExpand'))
      : null)
}

export function restingBadge(state) {
  if (state?.status !== 'resting') return null
  const hint = '休假中 · ' + new Date(state.resetAt).toLocaleString('zh-CN') + ' 后再查'
  return h('span', { className:'ec-group-tag', title:hint, 'aria-label':hint },
    h('span', { style:{color:'#d97706'} }, '●'), ' 休假中')
}

export function MessageAttachments({ attachments }) {
  const [selected, select] = useState(null)
  const [failed, setFailed] = useState(null)
  if (!Array.isArray(attachments)) return null
  const images = attachments.filter(a => /^\/agy-panel\/api\/attachments\/[A-Za-z0-9._-]{1,80}\/[a-z0-9-]{8,64}\.(png|jpg|webp|gif)$/.test(a?.url))
  const files = attachments.filter(a => (a?.kind === 'local_file' && a.path) || (a?.kind === 'file' && a.roomKey && a.fileName))
  if (!images.length && !files.length) return null
  const reveal = file => {
    setFailed(null)
    revealPath(file.kind === 'local_file' ? file.path : '', file.kind === 'file' ? { attachment: { roomKey: file.roomKey, fileName: file.fileName } } : {})
      .catch(() => setFailed(file))
  }
  return h('div', { className: 'ec-msg-attachments' },
    images.map((image, i) => h('button', {
      key: i, type: 'button', className: 'ec-msg-att-btn', title: '查看大图', onClick: () => select(image),
    }, h('img', { className: 'ec-msg-att-img', loading: 'lazy', src: image.url, alt: image.name || '图片' }))),
    files.map((file, i) => h('button', { key: 'file-' + i, type: 'button', className: 'ec-file-chip',
      title: '定位文件 · ' + file.name, onClick: () => reveal(file) }, file.name)),
    failed ? h('span', { className: 'ec-note', role: 'alert' }, '无法定位文件') : null,
    selected ? h(ImageLightbox, { image: selected, onClose: () => select(null) }) : null)
}

export function ImageLightbox({ image, onClose }) {
  const dialog = React.useRef(null)
  useEffect(() => {
    const el = dialog.current
    el?.showModal()
    return () => el?.close()
  }, [])
  return h('dialog', {
    className: 'ec-img-lightbox', ref: dialog, 'aria-label': '图片预览', onCancel: onClose,
    onClick: e => { if (e.target === e.currentTarget) onClose() },
  }, h('img', { src: image.url, alt: image.name || '图片' }),
  h('button', { type: 'button', className: 'ec-btn', 'aria-label': '关闭预览', onClick: onClose }, '×'))
}

export function ToggleSwitch({ checked, disabled, label, onChange, 'aria-label': ariaLabel, dataAttr }) {
  return h('button', {
    ...dataAttr, type: 'button', role: 'switch', disabled, 'aria-label': ariaLabel || label,
    'aria-checked': checked ? 'true' : 'false', className: 'ec-switch' + (checked ? ' ec-switch--on' : ''),
    onClick: () => { if (!disabled) onChange(!checked) },
  }, label, h('span', { className: 'ec-switch-track', 'aria-hidden': true },
    h('span', { className: 'ec-switch-thumb' })))
}
