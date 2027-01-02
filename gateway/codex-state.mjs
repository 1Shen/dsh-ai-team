import { meta, saveDm } from './db.mjs'
import { normalize } from './normalize.mjs'
import { codexUsageFields } from './usage.mjs'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { MAX_MESSAGE_CHARS, SESSION_ID_RE } from './routes-dm.mjs'
import { ERROR_MESSAGES as CODEX_QUOTA_ERROR_MESSAGES } from './adapters/codex-quota.mjs'

export const CODEX_PANEL_STATE_VERSION = 1
export const CODEX_PANEL_MAX_TURNS = 20
export const CODEX_PANEL_MAX_TEXT_CHARS = MAX_MESSAGE_CHARS
export const CODEX_MODEL_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/
export const CODEX_DEFAULT_MODEL = 'gpt-6.3-astra'
export const CODEX_EFFORT_VALUES = Object.freeze(['low', 'medium', 'high', 'xhigh', 'max', 'ultra', 'persistent'])
export const CODEX_SANDBOX_MODES = Object.freeze(['read-only', 'workspace-write', 'danger-full-access'])
export const CODEX_DEFAULT_SANDBOX = 'danger-full-access'
export const CODEX_DEFAULT_POLL_SLICE_MS = 2000
export const CODEX_DEFAULT_TIMEOUT_MS = 3600_000
export const CODEX_TURN_STATUSES = Object.freeze(['running', 'completed', 'failed', 'cancelled'])

export const CODEX_ERROR_MESSAGES = Object.freeze({
  INTERRUPTED: '任务中断，请重试。',
  LOGIN: 'Codex 渠道尚未登录，请在终端运行 codex login 完成 ChatGPT 授权。',
  TIMEOUT: 'ChatGPT 响应超时，请稍后重试。',
  FAILED: '经 Codex 渠道调用 ChatGPT 失败，请稍后重试。',
  CANCELLED: '已取消。',
  BUSY: 'ChatGPT 上一轮还没结束，请稍后再试。',
  NO_ACTIVE_TURN: '当前没有正在运行的 ChatGPT 轮次。',
  SESSION_UNAVAILABLE: '找不到该会话的工作目录，无法发送。',
  INVALID_CWD: '工作目录不存在或不可用。',
  START_FAILED: '无法启动 Codex 渠道，请稍后重试。',
  CANCEL_FAILED: '停止请求没有送达，请稍后再试。',
  STATE_WRITE_FAILED: '保存 ChatGPT 会话状态失败，请稍后重试。',
  QUOTA_FAILED: '查询 Codex 渠道额度失败，请稍后重试。',
})

export const EFFORT_SET = new Set(CODEX_EFFORT_VALUES)
export const SANDBOX_SET = new Set(CODEX_SANDBOX_MODES)
export const STATUS_SET = new Set(CODEX_TURN_STATUSES)
export const TERMINAL_JOB_STATUSES = new Set(['completed', 'failed', 'cancelled'])
export const DM_KEY_RE = /^dm:(.+)$/
export const STATUS_CACHE_TTL_MS = 15000
export const DIAG_QUOTA_FRESH_MS = 60000
export const DEFAULT_STATUS_WAIT_MS = 350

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

export function expandHome(raw) {
  const s = typeof raw === 'string' ? raw.trim() : ''
  if (!s) return ''
  if (s === '~') return os.homedir()
  if (s.startsWith('~/') || s.startsWith('~\\')) return path.join(os.homedir(), s.slice(2))
  return s
}

export function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

export function httpError(status, code, message) {
  return Object.assign(new Error(message), { status, code, expose: true })
}

export function dmKey(anchor) {
  return 'dm:' + anchor
}

export function nowIso(nowMs) {
  return new Date(nowMs).toISOString()
}

export function finiteCount(v) {
  const n = Number(v)
  if (!Number.isFinite(n) || n < 0) return null
  return Math.floor(n)
}

/** Normalize Codex usage to the four public token counters (or null). */
export function normalizeCodexUsage(raw) {
  if (!isPlainObject(raw)) return null
  const { input, cached, cacheWrite, output, reasoning } = codexUsageFields(raw, finiteCount)
  if (cacheWrite === null && input === null && cached === null && output === null && reasoning === null) return null
  return {
    input_tokens: input || 0,
    cached_input_tokens: cached || 0,
    ...(cacheWrite !== null ? { cache_write_input_tokens: cacheWrite } : {}),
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

export function sanitizeTurn(raw) {
  if (!isPlainObject(raw)) return null
  const id = typeof raw.id === 'string' && raw.id ? raw.id : null
  if (!id) return null
  const status = typeof raw.status === 'string' && STATUS_SET.has(raw.status) ? raw.status : null
  if (!status) return null
  return {
    id,
    ...(raw.attachments?.length ? { attachments: raw.attachments } : {}),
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

export function cloneTurn(turn) {
  return {
    ...turn,
    usage: turn.usage ? { ...turn.usage } : null,
    ...(Array.isArray(turn.timeline) ? { timeline: turn.timeline.map((item) => (item && typeof item === 'object' ? { ...item } : item)) } : {}),
    ...(typeof turn.thinkingText === 'string' && turn.thinkingText ? { thinkingText: turn.thinkingText } : {}),
  }
}

export function emptyState() {
  return { version: CODEX_PANEL_STATE_VERSION, bindings: {}, prefs: {}, turns: {} }
}

/** Drop anything that is not a redacted, recognized field before keeping it. */
export function normalizeState(raw) {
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
        ...(typeof value.sandbox === 'string' && SANDBOX_SET.has(value.sandbox) ? { sandbox: value.sandbox } : {}),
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

export function sanitizeModels(rawList) {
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
export function sanitizeQuota(raw) {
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

export function normalizeCodexStatus(raw) {
  if (!isPlainObject(raw)) return { available: false, logged_in: false }
  const version = typeof raw.version === 'string' ? raw.version.trim() : ''
  const available = raw.available === true || raw.ok === true || Boolean(version)
  const loggedIn = raw.logged_in === true || raw.loggedIn === true
  return { available, logged_in: loggedIn }
}

export function atomicWriteText(file, text) {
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

export function delay(ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, Math.max(1, ms))
    timer.unref?.()
  })
}

export function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  })
}

export function fail(status, code, message) {
  return jsonResponse({ ok: false, code, message }, status)
}

export function errorToResponse(err, fallbackCode = 'INTERNAL_ERROR', fallbackMessage = '操作失败，请稍后重试。') {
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
 *   pollSliceMs, timeoutMs.
 */

// One state owner per panel. The panel controls scheduling and cancellation.
export function createCodexTurnState({ db, stateFile, active, now }) {
  const state = readStateFromDisk()

  function readStateFromDisk() {
    if (db) return normalizeState(meta(db, "dm:codex"))
    let raw = null
    try { raw = JSON.parse(fs.readFileSync(stateFile, 'utf8')) } catch { raw = null }
    return normalizeState(raw)
  }

  function persistState() {
    if (db) return saveDm(db, 'codex', state)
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

  function setBinding(key, sessionId, sandbox = null) {
    if (typeof sessionId !== 'string' || !sessionId.trim()) return false
    const effectiveSandbox = sandbox && SANDBOX_SET.has(sandbox)
      ? sandbox
      : (state.prefs[key]?.sandbox || state.bindings[key]?.sandbox || CODEX_DEFAULT_SANDBOX)
    state.bindings[key] = {
      codex_session_id: sessionId.trim(),
      sandbox: effectiveSandbox,
      updated_at: nowIso(now()),
    }
    return true
  }

  function applyNormalizedEvent(turn, evt) {
    if (!turn || !evt || typeof evt !== 'object') return
    if (evt.type === 'text_delta' && typeof evt.text === 'string' && evt.text) {
      turn.reply_text = evt.text
      return
    }
    if (evt.type === 'thought_delta' && typeof evt.text === 'string' && evt.text) {
      turn.thinkingText = ((turn.thinkingText || '') + (turn.thinkingText ? '\n' : '') + evt.text).slice(-8000)
      return
    }
    if (evt.type !== 'tool_call' && evt.type !== 'tool_result') return
    if (!Array.isArray(turn.timeline)) turn.timeline = []
    const callId = typeof evt.callId === 'string' && evt.callId ? evt.callId : ''
    let item = callId ? turn.timeline.find((x) => x && x.callId === callId) : null
    if (!item) {
      item = { kind: 'tool', callId: callId || ('tool-' + turn.timeline.length), name: evt.name || 'tool', display_name: evt.name || 'tool', state: 'running', summary: '' }
      turn.timeline.push(item)
      if (turn.timeline.length > 60) turn.timeline = turn.timeline.slice(-60)
    }
    if (evt.name) { item.name = evt.name; item.display_name = evt.name }
    if (evt.type === 'tool_result') {
      item.state = evt.ok === false ? 'error' : 'done'
      if (evt.summary) item.summary = String(evt.summary).slice(0, 512)
    }
  }

  function pushTurnEvent(turn, rawEvt) {
    if (!turn || !rawEvt || typeof rawEvt !== 'object') return
    for (const evt of normalize(rawEvt, 'codex')) applyNormalizedEvent(turn, evt)
  }

  function setPrefs(key, turn) {
    state.prefs[key] = {
      model: turn.model || null,
      effort: turn.effort || null,
      sandbox: turn.sandbox && SANDBOX_SET.has(turn.sandbox) ? turn.sandbox : CODEX_DEFAULT_SANDBOX,
    }
  }

  return { state, persistState, recoverInterruptedTurns, assertAnchor, activeEntryOf, findTurn, setBinding, pushTurnEvent, setPrefs }
}
