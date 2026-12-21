// ChatGPT (Codex) private-chat Host for the employee center.
//
// Completely independent from the Gemini relay state (relay-state.json), the
// group room state (employee-center/) and the DSH CLI skill bindings
// (dsh-bindings.json): everything here lives under `<codex-bridge>/codex-panel-dm.json`
// keyed by `dm:<anchorSessionId>`, the same namespace convention the group layer
// uses for `group:<roomId>:codex`.
//
// The Host owns the state file (atomic tmp+rename writes, only redacted fields)
// and the single in-flight turn per anchor. The Codex CLI itself is only invoked
// through the injectable runner functions from bridge.
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { checkRequest, MAX_BODY_BYTES, MAX_MESSAGE_CHARS, ROUTE_PREFIX, SESSION_ID_RE } from './host.js'
import {
  cancelCodexJob as runnerCancelCodexJob,
  getCodexStatus as runnerGetCodexStatus,
  listCodexModels as runnerListCodexModels,
  startCodexJob as runnerStartCodexJob,
  waitCodexJob as runnerWaitCodexJob,
} from './bridge/codex-runner.mjs'
import {
  ERROR_MESSAGES as CODEX_QUOTA_ERROR_MESSAGES,
  createCodexQuotaProbe,
  isCodexQuotaAvailable,
} from './bridge/codex-quota.mjs'

// The peak/valley router is delivered by the domain layer. Imported lazily so
// this module can still be loaded (quota then reports `peak: null`) in
// environments where that module is not deployed yet.
let defaultGetDeepSeekPeakState = null
try {
  const peakModule = await import('./group-peak-router.js')
  if (peakModule && typeof peakModule.getDeepSeekPeakState === 'function') {
    defaultGetDeepSeekPeakState = peakModule.getDeepSeekPeakState
  }
} catch { /* optional at load time; index wiring always ships group-peak-router.js */ }

export const CODEX_PANEL_STATE_VERSION = 1
export const CODEX_PANEL_MAX_TURNS = 20
export const CODEX_PANEL_MAX_TEXT_CHARS = MAX_MESSAGE_CHARS
export const CODEX_MODEL_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/
// User-selected default for ChatGPT (aligned with ~/.codex/config.toml).
export const CODEX_DEFAULT_MODEL = 'gpt-6.3-astra'
export const CODEX_EFFORT_VALUES = Object.freeze(['low', 'medium', 'high', 'xhigh', 'max', 'ultra', 'persistent'])
export const CODEX_SANDBOX_MODES = Object.freeze(['read-only', 'workspace-write', 'danger-full-access'])
export const CODEX_DEFAULT_SANDBOX = 'workspace-write'
export const CODEX_DEFAULT_POLL_SLICE_MS = 2000
export const CODEX_DEFAULT_TIMEOUT_MS = 3600_000
export const CODEX_TURN_STATUSES = Object.freeze(['running', 'completed', 'failed', 'cancelled'])

export const CODEX_ERROR_MESSAGES = Object.freeze({
  INTERRUPTED: '任务中断，请重试。',
  LOGIN: 'ChatGPT（Codex）尚未登录，请在终端运行 codex login。',
  TIMEOUT: 'ChatGPT 响应超时，请稍后重试。',
  FAILED: 'ChatGPT（Codex）执行失败，请稍后重试。',
  CANCELLED: '已取消。',
  BUSY: 'ChatGPT 上一轮还没结束，请稍后再试。',
  NO_ACTIVE_TURN: '当前没有正在运行的 ChatGPT 轮次。',
  SESSION_UNAVAILABLE: '找不到该会话的工作目录，无法发送。',
  INVALID_CWD: '工作目录不存在或不可用。',
  START_FAILED: '无法启动 ChatGPT（Codex），请稍后重试。',
  CANCEL_FAILED: '停止请求没有送达，请稍后再试。',
  STATE_WRITE_FAILED: '保存 ChatGPT 会话状态失败，请稍后重试。',
  QUOTA_FAILED: '查询 ChatGPT（Codex）额度失败，请稍后重试。',
})

const EFFORT_SET = new Set(CODEX_EFFORT_VALUES)
const SANDBOX_SET = new Set(CODEX_SANDBOX_MODES)
const STATUS_SET = new Set(CODEX_TURN_STATUSES)
const TERMINAL_JOB_STATUSES = new Set(['completed', 'failed', 'cancelled'])
const DM_KEY_RE = /^dm:(.+)$/
const STATUS_CACHE_TTL_MS = 15000
const DIAG_QUOTA_FRESH_MS = 60000
const DEFAULT_STATUS_WAIT_MS = 350

/**
 * Default Codex bridge directory, mirroring codex-runner's getBridgeDir():
 * CODEX_BRIDGE_DIR or ~/.dsh/codex-bridge. (Intentionally not DSH_HOME: the
 * Codex runner/CLI writes there, so the Host and DM progress must agree.)
 */
export function defaultCodexBridgeDir() {
  const fromEnv = typeof process.env.CODEX_BRIDGE_DIR === 'string' ? process.env.CODEX_BRIDGE_DIR.trim() : ''
  if (fromEnv) return path.resolve(expandHome(fromEnv))
  return path.join(os.homedir(), '.dsh', 'codex-bridge')
}

function expandHome(raw) {
  const s = typeof raw === 'string' ? raw.trim() : ''
  if (!s) return ''
  if (s === '~') return os.homedir()
  if (s.startsWith('~/') || s.startsWith('~\\')) return path.join(os.homedir(), s.slice(2))
  return s
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function httpError(status, code, message) {
  return Object.assign(new Error(message), { status, code, expose: true })
}

function dmKey(anchor) {
  return 'dm:' + anchor
}

function nowIso(nowMs) {
  return new Date(nowMs).toISOString()
}

function finiteCount(v) {
  const n = Number(v)
  if (!Number.isFinite(n) || n < 0) return null
  return Math.floor(n)
}

/** Normalize Codex usage to the four public token counters (or null). */
export function normalizeCodexUsage(raw) {
  if (!isPlainObject(raw)) return null
  const pick = (...keys) => {
    for (const key of keys) {
      if (raw[key] !== undefined && raw[key] !== null) {
        const n = finiteCount(raw[key])
        if (n !== null) return n
      }
    }
    return null
  }
  const input = pick('input_tokens', 'inputTokens')
  const cached = pick('cached_input_tokens', 'cachedInputTokens')
  const output = pick('output_tokens', 'outputTokens')
  const reasoning = pick('reasoning_output_tokens', 'reasoningOutputTokens')
  if (input === null && cached === null && output === null && reasoning === null) return null
  return {
    input_tokens: input || 0,
    cached_input_tokens: cached || 0,
    output_tokens: output || 0,
    reasoning_output_tokens: reasoning || 0,
  }
}

/** Map a raw Codex error to one of the fixed, redacted public messages. */
export function sanitizeCodexError(raw) {
  const text = typeof raw === 'string' ? raw : (isPlainObject(raw) && typeof raw.message === 'string' ? raw.message : '')
  if (/not\s+logged\s+in|login|log\s*in|unauthori[sz]ed|authenticat|authoriz|\bauth\b|401\b|403\b/i.test(text)) {
    return CODEX_ERROR_MESSAGES.LOGIN
  }
  if (/timed?\s*out|timeout|超时/i.test(text)) return CODEX_ERROR_MESSAGES.TIMEOUT
  return CODEX_ERROR_MESSAGES.FAILED
}

function sanitizeTurn(raw) {
  if (!isPlainObject(raw)) return null
  const id = typeof raw.id === 'string' && raw.id ? raw.id : null
  if (!id) return null
  const status = typeof raw.status === 'string' && STATUS_SET.has(raw.status) ? raw.status : null
  if (!status) return null
  return {
    id,
    user_text: typeof raw.user_text === 'string' ? raw.user_text : '',
    reply_text: typeof raw.reply_text === 'string' ? raw.reply_text : '',
    status,
    created_at: typeof raw.created_at === 'string' ? raw.created_at : null,
    finished_at: typeof raw.finished_at === 'string' ? raw.finished_at : null,
    usage: normalizeCodexUsage(raw.usage),
    error: typeof raw.error === 'string' ? raw.error : null,
    model: typeof raw.model === 'string' && raw.model && CODEX_MODEL_ID_RE.test(raw.model) ? raw.model : null,
    effort: typeof raw.effort === 'string' && EFFORT_SET.has(raw.effort) ? raw.effort : null,
    sandbox: typeof raw.sandbox === 'string' && SANDBOX_SET.has(raw.sandbox) ? raw.sandbox : null,
    job_id: typeof raw.job_id === 'string' && raw.job_id ? raw.job_id : null,
    ...(raw.source === 'group' ? { source: 'group', group_id: raw.group_id, run_id: raw.run_id } : {}),
  }
}

function cloneTurn(turn) {
  return { ...turn, usage: turn.usage ? { ...turn.usage } : null }
}

function emptyState() {
  return { version: CODEX_PANEL_STATE_VERSION, bindings: {}, prefs: {}, turns: {} }
}

/** Drop anything that is not a redacted, recognized field before keeping it. */
function normalizeState(raw) {
  const state = emptyState()
  if (!isPlainObject(raw)) return state
  if (isPlainObject(raw.bindings)) {
    for (const [key, value] of Object.entries(raw.bindings)) {
      const m = DM_KEY_RE.exec(key)
      if (!m || !SESSION_ID_RE.test(m[1]) || !isPlainObject(value)) continue
      const sessionId = typeof value.codex_session_id === 'string' ? value.codex_session_id.trim() : ''
      if (!sessionId) continue
      state.bindings[key] = {
        codex_session_id: sessionId,
        updated_at: typeof value.updated_at === 'string' ? value.updated_at : null,
      }
    }
  }
  if (isPlainObject(raw.prefs)) {
    for (const [key, value] of Object.entries(raw.prefs)) {
      const m = DM_KEY_RE.exec(key)
      if (!m || !SESSION_ID_RE.test(m[1]) || !isPlainObject(value)) continue
      state.prefs[key] = {
        model: typeof value.model === 'string' && value.model && CODEX_MODEL_ID_RE.test(value.model) ? value.model : null,
        effort: typeof value.effort === 'string' && EFFORT_SET.has(value.effort) ? value.effort : null,
        sandbox: typeof value.sandbox === 'string' && SANDBOX_SET.has(value.sandbox) ? value.sandbox : CODEX_DEFAULT_SANDBOX,
      }
    }
  }
  if (isPlainObject(raw.turns)) {
    for (const [key, value] of Object.entries(raw.turns)) {
      const m = DM_KEY_RE.exec(key)
      if (!m || !SESSION_ID_RE.test(m[1]) || !Array.isArray(value)) continue
      const turns = value.map(sanitizeTurn).filter(Boolean).slice(-CODEX_PANEL_MAX_TURNS)
      if (turns.length) state.turns[key] = turns
    }
  }
  return state
}

function sanitizeModels(rawList) {
  const out = []
  const seen = new Set()
  for (const m of Array.isArray(rawList) ? rawList : []) {
    if (!isPlainObject(m)) continue
    const slug = typeof m.slug === 'string' ? m.slug.trim() : (typeof m.id === 'string' ? m.id.trim() : '')
    if (!slug || !CODEX_MODEL_ID_RE.test(slug) || seen.has(slug)) continue
    seen.add(slug)
    out.push({
      slug,
      display_name: typeof m.display_name === 'string' && m.display_name.trim() ? m.display_name.trim() : slug,
      default_reasoning_level: typeof m.default_reasoning_level === 'string' ? m.default_reasoning_level : null,
      supported_reasoning_levels: Array.isArray(m.supported_reasoning_levels)
        ? m.supported_reasoning_levels.filter((x) => typeof x === 'string')
        : [],
    })
  }
  return out
}

/** Whitelist a quota probe result; unknown/raw error text never leaves the Host. */
function sanitizeQuota(raw) {
  if (!isPlainObject(raw)) {
    return { ok: false, code: 'failed', error: CODEX_QUOTA_ERROR_MESSAGES.failed, cached: false }
  }
  if (raw.ok !== true) {
    const code = typeof raw.code === 'string' && Object.prototype.hasOwnProperty.call(CODEX_QUOTA_ERROR_MESSAGES, raw.code)
      ? raw.code
      : 'failed'
    return {
      ok: false,
      code,
      error: CODEX_QUOTA_ERROR_MESSAGES[code],
      cached: raw.cached === true,
      ...(raw.cooldown === true ? { cooldown: true } : {}),
    }
  }
  const out = { ok: true }
  for (const key of ['label', 'source', 'fetchedAt', 'planType', 'rateLimitReachedType']) {
    if (typeof raw[key] === 'string') out[key] = raw[key]
  }
  for (const key of ['stale', 'ordinaryUsageAllowed', 'spendControlReached', 'cached', 'cooldown']) {
    if (typeof raw[key] === 'boolean') out[key] = raw[key]
  }
  const win = (w) => {
    if (!isPlainObject(w)) return null
    const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
    const str = (v) => (typeof v === 'string' && v ? v : null)
    return {
      usedPct: num(w.usedPct),
      remainingPct: num(w.remainingPct),
      windowMinutes: num(w.windowMinutes),
      resetsAt: str(w.resetsAt),
    }
  }
  out.fiveH = win(raw.fiveH)
  out.weekly = win(raw.weekly)
  out.credits = isPlainObject(raw.credits)
    ? {
        hasCredits: raw.credits.hasCredits === true,
        unlimited: raw.credits.unlimited === true,
        balance: typeof raw.credits.balance === 'string' ? raw.credits.balance : '0',
      }
    : null
  return out
}

function normalizeCodexStatus(raw) {
  if (!isPlainObject(raw)) return { available: false, logged_in: false }
  const version = typeof raw.version === 'string' ? raw.version.trim() : ''
  const available = raw.available === true || raw.ok === true || Boolean(version)
  const loggedIn = raw.logged_in === true || raw.loggedIn === true
  return { available, logged_in: loggedIn }
}

function atomicWriteText(file, text) {
  const dir = path.dirname(file)
  fs.mkdirSync(dir, { recursive: true })
  const tmp = `${file}.tmp-${process.pid}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`
  let lastErr = null
  try {
    fs.writeFileSync(tmp, text, 'utf8')
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        fs.renameSync(tmp, file)
        return
      } catch (e) {
        lastErr = e
        if (e && (e.code === 'EPERM' || e.code === 'EACCES' || e.code === 'EBUSY')) {
          const until = Date.now() + 20 * (attempt + 1)
          while (Date.now() < until) { /* brief Windows retry */ }
          continue
        }
        break
      }
    }
    throw lastErr || new Error('rename failed')
  } catch (e) {
    try { fs.unlinkSync(tmp) } catch { /* ignore */ }
    throw e
  }
}

function delay(ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, Math.max(1, ms))
    timer.unref?.()
  })
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  })
}

function fail(status, code, message) {
  return jsonResponse({ ok: false, code, message }, status)
}

function errorToResponse(err, fallbackCode = 'INTERNAL_ERROR', fallbackMessage = '操作失败，请稍后重试。') {
  const status = Number(err && err.status)
  const code = typeof err?.code === 'string' ? err.code : ''
  if (Number.isInteger(status) && status >= 400 && status < 600 && /^[A-Z][A-Z0-9_]{1,48}$/.test(code)) {
    const msg = typeof err.message === 'string' && err.message && err.message.length <= 260 ? err.message : fallbackMessage
    return fail(status, code, msg)
  }
  return fail(500, fallbackCode, fallbackMessage)
}

/**
 * Create the ChatGPT DM Host.
 *
 * @param {object} [options] All external dependencies are injectable for tests:
 *   bridgeDir, stateFile, startCodexJob, waitCodexJob, cancelCodexJob,
 *   listCodexModels, getCodexStatus, quotaProbe, resolveCwdForSession, now,
 *   pollSliceMs, timeoutMs, getDeepSeekPeakState.
 */
export function createCodexPanelHost(options = {}) {
  const expanded = expandHome(options.bridgeDir)
  const bridgeDir = path.resolve(expanded || defaultCodexBridgeDir())
  const stateFile = typeof options.stateFile === 'string' && options.stateFile.trim()
    ? path.resolve(expandHome(options.stateFile))
    : path.join(bridgeDir, 'codex-panel-dm.json')
  const now = typeof options.now === 'function' ? options.now : () => Date.now()
  const startJob = typeof options.startCodexJob === 'function' ? options.startCodexJob : runnerStartCodexJob
  const waitJob = typeof options.waitCodexJob === 'function' ? options.waitCodexJob : runnerWaitCodexJob
  const cancelJob = typeof options.cancelCodexJob === 'function' ? options.cancelCodexJob : runnerCancelCodexJob
  const listModelsFn = typeof options.listCodexModels === 'function' ? options.listCodexModels : runnerListCodexModels
  const getStatusFn = typeof options.getCodexStatus === 'function' ? options.getCodexStatus : runnerGetCodexStatus
  const resolveCwdForSession = typeof options.resolveCwdForSession === 'function' ? options.resolveCwdForSession : null
  const peakStateFn = typeof options.getDeepSeekPeakState === 'function'
    ? options.getDeepSeekPeakState
    : defaultGetDeepSeekPeakState
  const pollSliceMs = Number.isFinite(options.pollSliceMs) && options.pollSliceMs > 0
    ? options.pollSliceMs
    : CODEX_DEFAULT_POLL_SLICE_MS
  const timeoutMs = Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
    ? options.timeoutMs
    : CODEX_DEFAULT_TIMEOUT_MS
  const statusWaitMs = Number.isFinite(options.statusWaitMs) && options.statusWaitMs >= 0
    ? options.statusWaitMs
    : DEFAULT_STATUS_WAIT_MS

  let quotaProbe = null
  if (typeof options.quotaProbe === 'function') quotaProbe = { getQuota: options.quotaProbe }
  else if (options.quotaProbe && typeof options.quotaProbe.getQuota === 'function') quotaProbe = options.quotaProbe
  else if (typeof options.getQuota === 'function') quotaProbe = { getQuota: options.getQuota }
  function ensureQuotaProbe() {
    if (!quotaProbe) quotaProbe = createCodexQuotaProbe()
    return quotaProbe
  }

  let state = readStateFromDisk()
  /** @type {Map<string, {turnId:string, jobId:string|null, startedAt:number, finished:boolean, disposed:boolean, cancelRequested:boolean, done:Promise<void>, resolveDone:()=>void}>} */
  const active = new Map()
  const pendingAnchors = new Set()
  let disposed = false
  let modelsCache = []
  let statusCache = { value: null, at: 0, inflight: null }
  let quotaCache = { has: false, at: 0, quota: null, available: false }
  let diagQuotaInflight = null
  let disposedJobs = []

  function readStateFromDisk() {
    let raw = null
    try { raw = JSON.parse(fs.readFileSync(stateFile, 'utf8')) } catch { raw = null }
    return normalizeState(raw)
  }

  function persistState() {
    const payload = JSON.stringify({
      version: CODEX_PANEL_STATE_VERSION,
      bindings: state.bindings,
      prefs: state.prefs,
      turns: state.turns,
    })
    try {
      atomicWriteText(stateFile, payload)
    } catch {
      throw httpError(500, 'STATE_WRITE_FAILED', CODEX_ERROR_MESSAGES.STATE_WRITE_FAILED)
    }
  }

  /**
   * Any on-disk `running` turn without a live in-memory task was interrupted by
   * a process restart: mark it failed so the UI never waits forever.
   */
  function recoverInterruptedTurns() {
    let changed = false
    const ts = nowIso(now())
    for (const [key, turns] of Object.entries(state.turns)) {
      const m = DM_KEY_RE.exec(key)
      if (!m) continue
      const anchor = m[1]
      const entry = active.get(anchor)
      for (const turn of turns) {
        if (turn.status !== 'running') continue
        if (entry && entry.turnId === turn.id && !entry.finished) continue
        turn.status = 'failed'
        turn.error = CODEX_ERROR_MESSAGES.INTERRUPTED
        turn.finished_at = ts
        changed = true
      }
    }
    return changed
  }

  // Startup recovery: rewrite the state file immediately when possible. If the
  // disk is read-only we keep the in-memory truth and retry on snapshot.
  if (recoverInterruptedTurns()) {
    try { persistState() } catch { /* snapshot retries best-effort */ }
  }

  function assertAnchor(anchor) {
    if (typeof anchor !== 'string' || !SESSION_ID_RE.test(anchor)) {
      throw httpError(400, 'INVALID_SESSION', '会话标识不合法')
    }
    return anchor
  }

  function activeEntryOf(anchor) {
    const entry = active.get(anchor)
    return entry && !entry.finished ? entry : null
  }

  function findTurn(key, turnId) {
    const turns = state.turns[key]
    if (!Array.isArray(turns)) return null
    return turns.find((t) => t.id === turnId) || null
  }

  function setBinding(key, sessionId) {
    if (typeof sessionId !== 'string' || !sessionId.trim()) return false
    state.bindings[key] = {
      codex_session_id: sessionId.trim(),
      updated_at: nowIso(now()),
    }
    return true
  }

  function setPrefs(key, turn) {
    state.prefs[key] = {
      model: turn.model || null,
      effort: turn.effort || null,
      sandbox: turn.sandbox && SANDBOX_SET.has(turn.sandbox) ? turn.sandbox : CODEX_DEFAULT_SANDBOX,
    }
  }

  // --- Codex status probe cache (for snapshot.codex_available / codex_logged_in) ---

  function startStatusProbe() {
    if (statusCache.inflight) return statusCache.inflight
    const run = Promise.resolve()
      .then(() => getStatusFn())
      .then((raw) => {
        const norm = normalizeCodexStatus(raw)
        statusCache.value = norm
        statusCache.at = now()
        return norm
      })
      .catch(() => {
        const norm = { available: false, logged_in: false }
        statusCache.value = norm
        statusCache.at = now()
        return norm
      })
      .finally(() => { statusCache.inflight = null })
    statusCache.inflight = run
    return run
  }

  async function readStatus({ force = false, waitMs = 0 } = {}) {
    const fresh = statusCache.value && (now() - statusCache.at) < STATUS_CACHE_TTL_MS
    if (!force && fresh) return statusCache.value
    const inflight = startStatusProbe()
    if (!(waitMs > 0)) {
      void inflight.catch(() => {})
      return statusCache.value
    }
    let timer = null
    const timeout = new Promise((resolve) => {
      timer = setTimeout(() => resolve(null), waitMs)
      timer.unref?.()
    })
    try {
      const result = await Promise.race([inflight.catch(() => null), timeout])
      return result || statusCache.value
    } finally {
      if (timer) clearTimeout(timer)
    }
  }

  async function snapshot(anchorSessionId) {
    const anchor = assertAnchor(anchorSessionId)
    if (recoverInterruptedTurns()) {
      try { persistState() } catch { /* keep serving the honest in-memory state */ }
    }
    const key = dmKey(anchor)
    const binding = state.bindings[key] || null
    const prefs = state.prefs[key] || null
    const entry = activeEntryOf(anchor)
    const status = await readStatus({ waitMs: statusWaitMs })
    return {
      ok: true,
      dsh_session_id: anchor,
      bound: Boolean(binding && binding.codex_session_id),
      session_id: binding && binding.codex_session_id ? binding.codex_session_id : null,
      running: Boolean(entry),
      active_turn_id: entry ? entry.turnId : null,
      turns: (state.turns[key] || []).map(cloneTurn),
      model: prefs && typeof prefs.model === 'string' && prefs.model ? prefs.model : CODEX_DEFAULT_MODEL,
      effort: prefs && typeof prefs.effort === 'string' && prefs.effort ? prefs.effort : null,
      sandbox: prefs && typeof prefs.sandbox === 'string' && SANDBOX_SET.has(prefs.sandbox) ? prefs.sandbox : CODEX_DEFAULT_SANDBOX,
      updated_at: binding && typeof binding.updated_at === 'string' ? binding.updated_at : null,
      codex_available: Boolean(status && status.available),
      codex_logged_in: Boolean(status && status.logged_in),
    }
  }

  // --- Models (dynamic list, cached fallback) ---

  async function models({ forceRefresh = false } = {}) {
    try {
      const raw = await listModelsFn({ forceRefresh: Boolean(forceRefresh) })
      const list = sanitizeModels(raw && Array.isArray(raw.models) ? raw.models : [])
      if (raw && raw.ok === true) {
        modelsCache = list
        return { ok: true, models: list.slice(), cached: raw.cached === true }
      }
      const fallback = list.length ? list : modelsCache
      return { ok: false, models: fallback.slice(), cached: fallback.length > 0 }
    } catch {
      return { ok: false, models: modelsCache.slice(), cached: modelsCache.length > 0 }
    }
  }

  // --- Quota + peak suggestion ---

  function safePeakState() {
    try {
      if (typeof peakStateFn !== 'function') return null
      const peak = peakStateFn(new Date(now()))
      if (!isPlainObject(peak)) return null
      const nextRaw = peak.nextChangeAt
      return {
        isPeak: peak.isPeak === true,
        period: typeof peak.period === 'string' ? peak.period : null,
        label: typeof peak.label === 'string' ? peak.label : null,
        reason: typeof peak.reason === 'string' ? peak.reason : null,
        nextChangeAt: typeof nextRaw === 'string' || typeof nextRaw === 'number' ? nextRaw : null,
      }
    } catch {
      return null
    }
  }

  async function quota({ refresh = false } = {}) {
    const peak = safePeakState()
    try {
      const probe = ensureQuotaProbe()
      if (!probe || typeof probe.getQuota !== 'function') throw new Error('quota probe unavailable')
      const raw = await probe.getQuota({ forceRefresh: Boolean(refresh) })
      const sanitized = sanitizeQuota(raw)
      const avail = isCodexQuotaAvailable(sanitized)
      const available = avail && avail.available === true
      const availableReason = avail && typeof avail.reason === 'string' && avail.reason ? avail.reason : (available ? 'ChatGPT 配额可用' : 'ChatGPT 配额状态未知')
      quotaCache = { has: true, at: now(), quota: sanitized, available }
      return {
        ok: true,
        quota: sanitized,
        available,
        availableReason,
        peak,
        suggestion: {
          memberId: available ? 'codex' : 'deepseek',
          reason: available ? availableReason : `${availableReason}，回退 DeepSeek`,
        },
      }
    } catch {
      quotaCache = { has: true, at: now(), quota: null, available: false }
      return {
        ok: false,
        code: 'QUOTA_UNAVAILABLE',
        message: CODEX_ERROR_MESSAGES.QUOTA_FAILED,
        quota: null,
        available: false,
        availableReason: 'ChatGPT 配额状态未知',
        peak,
        suggestion: { memberId: 'deepseek', reason: 'ChatGPT 配额状态未知，回退 DeepSeek' },
      }
    }
  }

  /**
   * Non-blocking, redacted flags for desktop-diag (booleans or null).
   * `probe: false` reports cached readiness only (no CLI/quota subprocess is
   * launched from telemetry refreshes); the Host passes false so diag reads
   * never spawn Codex behind the user's back.
   */
  function getDiagFlags({ probe = true } = {}) {
    try {
      if (probe) {
        const statusFresh = statusCache.value && (now() - statusCache.at) < STATUS_CACHE_TTL_MS
        if (!statusFresh && !statusCache.inflight) {
          try { void startStatusProbe().catch(() => {}) } catch { /* ignore */ }
        }
        if (!quotaCache.has || (now() - quotaCache.at) >= DIAG_QUOTA_FRESH_MS) {
          if (!diagQuotaInflight) {
            diagQuotaInflight = Promise.resolve()
              .then(() => quota({ refresh: false }))
              .catch(() => null)
              .finally(() => { diagQuotaInflight = null })
          }
        }
      }
    } catch { /* telemetry must never break the Host */ }
    return {
      codex_available: statusCache.value ? statusCache.value.available === true : null,
      codex_logged_in: statusCache.value ? statusCache.value.logged_in === true : null,
      codex_quota_ok: quotaCache.has ? quotaCache.available === true : null,
    }
  }

  // --- Send / background completion ---

  async function send(input = {}) {
    if (disposed) throw httpError(503, 'CODEX_UNAVAILABLE', 'ChatGPT（Codex）通道暂不可用，请稍后重试。')
    if (!isPlainObject(input)) throw httpError(400, 'BAD_REQUEST', '请求格式不正确')
    const anchor = assertAnchor(input.dsh_session_id)
    const text = input.text
    if (typeof text !== 'string') throw httpError(400, 'BAD_REQUEST', '请求格式不正确')
    if (!text.trim()) throw httpError(400, 'EMPTY_MESSAGE', '消息不能为空。')
    if (text.length > MAX_MESSAGE_CHARS) {
      throw httpError(413, 'MESSAGE_TOO_LONG', '消息过长（超过 30000 字符），请拆段发送或放到文件里。')
    }
    const key = dmKey(anchor)
    const prefs = state.prefs[key] || null

    let model = prefs && prefs.model ? prefs.model : CODEX_DEFAULT_MODEL
    if (input.model !== undefined && input.model !== null && input.model !== '') {
      if (typeof input.model !== 'string' || !CODEX_MODEL_ID_RE.test(input.model)) {
        throw httpError(400, 'INVALID_MODEL', '模型标识不合法')
      }
      model = input.model
    }

    let effort = prefs && prefs.effort ? prefs.effort : null
    if (input.effort !== undefined) {
      if (input.effort === null || input.effort === '') effort = null
      else if (typeof input.effort !== 'string' || !EFFORT_SET.has(input.effort)) {
        throw httpError(400, 'INVALID_EFFORT', '推理档位不合法')
      } else effort = input.effort
    }

    let sandbox = prefs && prefs.sandbox && SANDBOX_SET.has(prefs.sandbox) ? prefs.sandbox : CODEX_DEFAULT_SANDBOX
    if (input.sandbox !== undefined && input.sandbox !== null && input.sandbox !== '') {
      if (typeof input.sandbox !== 'string' || !SANDBOX_SET.has(input.sandbox)) {
        throw httpError(400, 'INVALID_SANDBOX', '沙箱模式不合法')
      }
      sandbox = input.sandbox
    }

    if (activeEntryOf(anchor) || pendingAnchors.has(anchor)) {
      throw httpError(409, 'CODEX_BUSY', CODEX_ERROR_MESSAGES.BUSY)
    }
    pendingAnchors.add(anchor)
    try {
      // cwd: when the Host resolver exists it is the only authority; a
      // client-supplied cwd is used only in tests/injections without a resolver.
      let cwd = null
      if (resolveCwdForSession) {
        try { cwd = await resolveCwdForSession(anchor) } catch { cwd = null }
        if (typeof cwd !== 'string' || !cwd.trim()) {
          throw httpError(400, 'SESSION_UNAVAILABLE', CODEX_ERROR_MESSAGES.SESSION_UNAVAILABLE)
        }
        cwd = cwd.trim()
      } else {
        if (typeof input.cwd !== 'string' || !input.cwd.trim()) {
          throw httpError(400, 'INVALID_CWD', CODEX_ERROR_MESSAGES.INVALID_CWD)
        }
        cwd = input.cwd.trim()
      }
      try {
        if (!path.isAbsolute(cwd) || !fs.statSync(cwd).isDirectory()) throw new Error('bad cwd')
      } catch {
        if (resolveCwdForSession) throw httpError(400, 'SESSION_UNAVAILABLE', CODEX_ERROR_MESSAGES.SESSION_UNAVAILABLE)
        throw httpError(400, 'INVALID_CWD', CODEX_ERROR_MESSAGES.INVALID_CWD)
      }
      cwd = path.resolve(cwd)

      if (activeEntryOf(anchor)) throw httpError(409, 'CODEX_BUSY', CODEX_ERROR_MESSAGES.BUSY)

      const createdIso = nowIso(now())
      const turnId = `ct-${now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`
      const turn = {
        id: turnId,
        user_text: text,
        reply_text: '',
        status: 'running',
        created_at: createdIso,
        finished_at: null,
        usage: null,
        error: null,
        model,
        effort,
        sandbox,
        job_id: null,
      }
      const previousTurns = state.turns[key]
      const turns = Array.isArray(previousTurns) ? previousTurns.slice() : []
      turns.push(turn)
      state.turns[key] = turns.slice(-CODEX_PANEL_MAX_TURNS)

      let resolveDone = null
      const done = new Promise((resolve) => { resolveDone = resolve })
      const entry = {
        turnId,
        jobId: null,
        startedAt: now(),
        finished: false,
        disposed: false,
        cancelRequested: false,
        done,
        resolveDone,
      }
      active.set(anchor, entry)
      try { persistState() } catch (err) {
        active.delete(anchor)
        // Roll the in-memory turn back: a state write that did not land must
        // not leave a phantom "running" turn visible to snapshots.
        if (previousTurns === undefined) delete state.turns[key]
        else state.turns[key] = previousTurns
        throw err
      }

      let job = null
      try {
        job = await startJob({
          prompt: text,
          cwd,
          sandbox,
          model,
          effort,
          session_id: state.bindings[key] ? state.bindings[key].codex_session_id : null,
          timeout_seconds: Math.max(1, Math.round(timeoutMs / 1000)),
          wait_seconds: 0,
        })
      } catch { job = null }

      const jobId = job && typeof job.job_id === 'string' && job.job_id ? job.job_id : null
      if (!jobId) {
        turn.status = 'failed'
        turn.error = CODEX_ERROR_MESSAGES.FAILED
        turn.reply_text = ''
        turn.finished_at = nowIso(now())
        active.delete(anchor)
        entry.finished = true
        entry.resolveDone()
        try { persistState() } catch { /* the original failure is what we report */ }
        throw httpError(503, 'CODEX_START_FAILED', CODEX_ERROR_MESSAGES.START_FAILED)
      }
      turn.job_id = jobId
      entry.jobId = jobId
      try {
        persistState()
      } catch (err) {
        try { await cancelJob(jobId) } catch { /* best effort */ }
        turn.status = 'failed'
        turn.error = CODEX_ERROR_MESSAGES.FAILED
        turn.finished_at = nowIso(now())
        entry.finished = true
        try { active.delete(anchor) } catch { /* ignore */ }
        entry.resolveDone()
        try { persistState() } catch { /* ignore */ }
        throw err
      }
      // Background completion: NOT awaited by the HTTP handler.
      void runTurn(anchor, key, turn, entry).catch(() => {})
      return { ok: true, accepted: true, turn_id: turnId }
    } finally {
      pendingAnchors.delete(anchor)
    }
  }

  async function runTurn(anchor, key, turn, entry) {
    let result = null
    let ourTimeout = false
    try {
      // Wall-clock deadline: the injectable `now` may be frozen in tests and is
      // only for displayed timestamps/TTLs, not for measuring how long a job ran.
      const deadline = Date.now() + timeoutMs
      while (!entry.finished && !entry.disposed && !disposed) {
        const remaining = deadline - Date.now()
        if (remaining <= 0) { ourTimeout = true; break }
        const sliceMs = Math.max(1, Math.min(pollSliceMs, remaining))
        let slice = null
        try { slice = await waitJob(entry.jobId, sliceMs / 1000) } catch { slice = null }
        if (entry.finished || entry.disposed || disposed) return
        if (!slice) break
        result = slice
        if (typeof result.status === 'string' && TERMINAL_JOB_STATUSES.has(result.status)) break
        if (typeof result.status === 'string' && !['running', 'queued', 'pending'].includes(result.status)) break
      }
      if (entry.finished || entry.disposed || disposed) return
      const finishedIso = nowIso(now())
      if (ourTimeout) {
        turn.status = 'failed'
        turn.error = CODEX_ERROR_MESSAGES.TIMEOUT
        turn.finished_at = finishedIso
        try { void Promise.resolve(cancelJob(entry.jobId)).catch(() => {}) } catch { /* ignore */ }
      } else if (!result) {
        turn.status = 'failed'
        turn.error = CODEX_ERROR_MESSAGES.FAILED
        turn.finished_at = finishedIso
      } else if (result.status === 'completed') {
        const finalText = typeof result.final_text === 'string' ? result.final_text : ''
        turn.usage = normalizeCodexUsage(result.usage)
        if (finalText.trim()) {
          turn.status = 'completed'
          turn.reply_text = finalText
          turn.error = null
          turn.finished_at = finishedIso
          setBinding(key, result.session_id)
          setPrefs(key, turn)
        } else {
          // Completed without any answer text is not a usable success.
          turn.status = 'failed'
          turn.error = CODEX_ERROR_MESSAGES.FAILED
          turn.finished_at = finishedIso
          setBinding(key, result.session_id)
        }
      } else if (result.status === 'cancelled') {
        turn.status = 'cancelled'
        turn.error = CODEX_ERROR_MESSAGES.CANCELLED
        turn.reply_text = ''
        turn.usage = normalizeCodexUsage(result.usage)
        turn.finished_at = finishedIso
      } else {
        turn.status = 'failed'
        turn.error = sanitizeCodexError(result.error || result.message || '')
        turn.usage = normalizeCodexUsage(result.usage)
        turn.finished_at = finishedIso
        setBinding(key, result.session_id)
      }
    } catch {
      if (!entry.finished) {
        turn.status = 'failed'
        turn.error = CODEX_ERROR_MESSAGES.FAILED
        turn.finished_at = nowIso(now())
      }
    } finally {
      entry.finished = true
      if (active.get(anchor) === entry) active.delete(anchor)
      try { persistState() } catch { /* background persistence is best effort */ }
      try { entry.resolveDone() } catch { /* ignore */ }
    }
  }

  async function cancel(input = {}) {
    if (!isPlainObject(input)) throw httpError(400, 'BAD_REQUEST', '请求格式不正确')
    const anchor = assertAnchor(input.dsh_session_id)
    const entry = activeEntryOf(anchor)
    if (!entry || !entry.jobId) throw httpError(409, 'NO_ACTIVE_TURN', CODEX_ERROR_MESSAGES.NO_ACTIVE_TURN)
    entry.cancelRequested = true
    try {
      await cancelJob(entry.jobId)
    } catch {
      entry.cancelRequested = false
      throw httpError(503, 'CANCEL_FAILED', CODEX_ERROR_MESSAGES.CANCEL_FAILED)
    }
    const key = dmKey(anchor)
    if (entry.finished || active.get(anchor) !== entry) {
      // runTurn may have observed the cancel result first; that is still success.
      const raced = findTurn(key, entry.turnId)
      if (raced && raced.status === 'cancelled') return { ok: true, cancelled: true }
      throw httpError(409, 'NO_ACTIVE_TURN', CODEX_ERROR_MESSAGES.NO_ACTIVE_TURN)
    }
    entry.finished = true
    active.delete(anchor)
    const turn = findTurn(key, entry.turnId)
    if (turn && turn.status === 'running') {
      turn.status = 'cancelled'
      turn.error = CODEX_ERROR_MESSAGES.CANCELLED
      turn.reply_text = ''
      turn.finished_at = nowIso(now())
    }
    try { persistState() } catch {
      try { entry.resolveDone() } catch { /* ignore */ }
      throw httpError(500, 'STATE_WRITE_FAILED', CODEX_ERROR_MESSAGES.STATE_WRITE_FAILED)
    }
    try { entry.resolveDone() } catch { /* ignore */ }
    return { ok: true, cancelled: true }
  }

  async function reset(input = {}) {
    if (!isPlainObject(input)) throw httpError(400, 'BAD_REQUEST', '请求格式不正确')
    const anchor = assertAnchor(input.dsh_session_id)
    if (activeEntryOf(anchor) || pendingAnchors.has(anchor)) {
      throw httpError(409, 'CODEX_BUSY', CODEX_ERROR_MESSAGES.BUSY)
    }
    const key = dmKey(anchor)
    if (state.bindings[key]) {
      delete state.bindings[key]
      persistState()
    }
    return { ok: true, reset: true }
  }

  async function dispose() {
    disposed = true
    const entries = Array.from(active.entries())
    const jobs = []
    for (const [, entry] of entries) {
      entry.disposed = true
      if (entry.jobId) {
        try {
          jobs.push(Promise.resolve(cancelJob(entry.jobId)).catch(() => {}))
        } catch { /* ignore */ }
      }
    }
    disposedJobs = jobs
    for (const [anchor, entry] of entries) {
      if (entry.finished) continue
      entry.finished = true
      if (active.get(anchor) === entry) active.delete(anchor)
      const key = dmKey(anchor)
      const turn = findTurn(key, entry.turnId)
      if (turn && turn.status === 'running') {
        turn.status = 'cancelled'
        turn.error = CODEX_ERROR_MESSAGES.CANCELLED
        turn.reply_text = ''
        turn.finished_at = nowIso(now())
      }
      try { entry.resolveDone() } catch { /* ignore */ }
    }
    if (entries.length) {
      try { persistState() } catch { /* uninstall path: best effort */ }
    }
    await Promise.allSettled(jobs)
  }

  function beginGroupTurn(anchor, meta) {
    const key = dmKey(assertAnchor(anchor))
    if (disposed || pendingAnchors.has(anchor) || activeEntryOf(anchor)) throw httpError(409, 'CODEX_BUSY', CODEX_ERROR_MESSAGES.BUSY)
    const turn = sanitizeTurn({
      ...meta, source: 'group', id: 'ct-' + crypto.randomUUID(),
      status: 'running', created_at: nowIso(now()),
    })
    const previous = state.turns[key] || []
    state.turns[key] = previous.concat(turn).slice(-CODEX_PANEL_MAX_TURNS)
    try { persistState() } catch (err) { state.turns[key] = previous; throw err }
    active.set(anchor, { turnId: turn.id, group: true })
    return turn.id
  }

  function updateGroupJob(anchor, id, jobId) {
    const entry = activeEntryOf(anchor)
    if (!entry?.group || entry.turnId !== id) return
    entry.jobId = jobId
    findTurn(dmKey(anchor), id).job_id = jobId
    try { persistState() } catch { /* retry on finish */ }
  }

  function finishGroupTurn(anchor, id, result) {
    const entry = activeEntryOf(anchor)
    if (!entry?.group || entry.turnId !== id) return
    active.delete(anchor)
    const key = dmKey(anchor)
    const turn = findTurn(key, id)
    turn.status = result.status
    turn.finished_at = nowIso(now())
    turn.reply_text = result.text || ''
    turn.job_id = result.jobId || turn.job_id
    turn.usage = normalizeCodexUsage(result.usage)
    if (turn.status === 'failed') turn.error = CODEX_ERROR_MESSAGES.FAILED
    if (turn.status === 'completed') setBinding(key, result.sessionId)
    try { persistState() } catch { /* keep completed reply in memory */ }
  }

  return {
    beginGroupTurn, updateGroupJob, finishGroupTurn,
    getBinding: anchor => state.bindings[dmKey(assertAnchor(anchor))]?.codex_session_id || null,
    peekActivity(anchor) {
      const last = anchor && state.turns[dmKey(anchor)]?.at(-1)
      const quota = quotaCache.quota
      return { running: active.has(anchor) || pendingAnchors.has(anchor),
        lastError: ['failed','error'].includes(last?.status),
        available: statusCache.value?.available ?? null, loggedIn: statusCache.value?.logged_in ?? null,
        quotaCode: quota?.code || (quota?.ok && !quotaCache.available ? 'exhausted' : null) }
    },
    snapshotTurns: anchor => (state.turns[dmKey(assertAnchor(anchor))] || []).map(cloneTurn),
    bridgeDir,
    stateFile,
    snapshot,
    models,
    quota,
    send,
    cancel,
    reset,
    dispose,
    getDiagFlags,
    // Test/ops introspection (never exposed over HTTP).
    _state: () => JSON.parse(JSON.stringify(state)),
    _activeCount: () => active.size,
  }
}

/**
 * Fetch-style resource for `/agy-panel/api/codex/*`.
 *
 *   GET  /api/codex/snapshot?dsh_session_id=S
 *   GET  /api/codex/models?refresh=1
 *   GET  /api/codex/quota?refresh=1
 *   POST /api/codex/send   { dsh_session_id, text, model?, effort?, sandbox? }
 *   POST /api/codex/cancel { dsh_session_id }
 *   POST /api/codex/reset  { dsh_session_id }
 *
 * Every request goes through the shared loopback/Origin/CSRF `checkRequest`
 * guard and the 1 MiB body cap. Errors are always { ok:false, code, message }.
 */
export function createCodexPanelResource({ host, server } = {}) {
  if (!host || typeof host.snapshot !== 'function') {
    throw new Error('createCodexPanelResource requires a codex panel host')
  }
  const GET_PATHS = new Set(['/api/codex/snapshot', '/api/codex/models', '/api/codex/quota'])
  const POST_PATHS = new Set(['/api/codex/send', '/api/codex/cancel', '/api/codex/reset'])

  async function handleGet(sub, url) {
    if (sub === '/api/codex/snapshot') {
      const sid = url.searchParams.get('dsh_session_id') || ''
      if (!sid || !SESSION_ID_RE.test(sid)) return fail(400, 'INVALID_SESSION', '会话标识不合法')
      return jsonResponse(await host.snapshot(sid), 200)
    }
    if (sub === '/api/codex/models') {
      const forceRefresh = url.searchParams.get('refresh') === '1'
      return jsonResponse(await host.models({ forceRefresh }), 200)
    }
    if (sub === '/api/codex/quota') {
      const refresh = url.searchParams.get('refresh') === '1'
      return jsonResponse(await host.quota({ refresh }), 200)
    }
    return fail(404, 'NOT_FOUND', '接口不存在')
  }

  return async function codexResource(request) {
    const port = typeof server?.getPort === 'function' ? server.getPort() : undefined
    const protocol = typeof server?.getProtocol === 'function' ? server.getProtocol() : 'http:'
    const method = String((request && request.method) || 'GET').toUpperCase()
    const rejection = checkRequest(request, { port, protocol })
    if (rejection) {
      const code = rejection === 405 ? 'METHOD_NOT_ALLOWED'
        : rejection === 415 ? 'UNSUPPORTED_MEDIA_TYPE'
          : rejection === 503 ? 'SERVICE_UNAVAILABLE' : 'FORBIDDEN'
      const message = rejection === 405 ? '方法不允许'
        : rejection === 415 ? '请求格式不正确'
          : rejection === 503 ? '服务暂不可用' : '请求被拒绝'
      return fail(rejection, code, message)
    }
    let url
    try { url = new URL(request.url) } catch { return fail(400, 'BAD_REQUEST', '请求格式不正确') }
    const sub = url.pathname.startsWith(ROUTE_PREFIX) ? url.pathname.slice(ROUTE_PREFIX.length) : url.pathname

    if (method === 'GET' || method === 'HEAD') {
      if (POST_PATHS.has(sub)) return fail(405, 'METHOD_NOT_ALLOWED', '方法不允许')
      if (!GET_PATHS.has(sub)) return fail(404, 'NOT_FOUND', '接口不存在')
      try {
        return await handleGet(sub, url)
      } catch (err) {
        return errorToResponse(err)
      }
    }

    // POST: writes are handled here for direct resource callers; in production
    // index.js forwards the three write paths through createNodeHandler.
    if (GET_PATHS.has(sub)) return fail(405, 'METHOD_NOT_ALLOWED', '方法不允许')
    if (!POST_PATHS.has(sub)) return fail(404, 'NOT_FOUND', '接口不存在')

    const contentLength = request.headers.get('content-length')
    if (contentLength !== null) {
      const n = Number(contentLength)
      if (Number.isFinite(n) && n > MAX_BODY_BYTES) return fail(413, 'PAYLOAD_TOO_LARGE', '请求内容过大')
    }
    let raw = ''
    try { raw = await request.text() } catch { return fail(400, 'BAD_REQUEST', '请求格式不正确') }
    if (Buffer.byteLength(raw, 'utf8') > MAX_BODY_BYTES) return fail(413, 'PAYLOAD_TOO_LARGE', '请求内容过大')
    let body = null
    try { body = raw.trim() ? JSON.parse(raw) : {} } catch { return fail(400, 'BAD_REQUEST', '请求格式不正确') }
    if (!isPlainObject(body)) return fail(400, 'BAD_REQUEST', '请求格式不正确')

    try {
      if (sub === '/api/codex/send') {
        // Never forward body.cwd: the Host resolves the working directory itself.
        const res = await host.send({
          dsh_session_id: body.dsh_session_id,
          text: body.text,
          model: body.model,
          effort: body.effort,
          sandbox: body.sandbox,
        })
        return jsonResponse(res, 200)
      }
      if (sub === '/api/codex/cancel') {
        return jsonResponse(await host.cancel({ dsh_session_id: body.dsh_session_id }), 200)
      }
      if (sub === '/api/codex/reset') {
        return jsonResponse(await host.reset({ dsh_session_id: body.dsh_session_id }), 200)
      }
    } catch (err) {
      return errorToResponse(err)
    }
    return fail(404, 'NOT_FOUND', '接口不存在')
  }
}
