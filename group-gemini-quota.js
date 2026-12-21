// v5 Antigravity quota probe for the group-chat "Gemini App manual handoff".
//
// Read-only: runs the official `agy usage --json` command (no network API of
// our own, no token/credential reads), parses ONLY the Gemini Models weekly /
// 5-hour buckets, and returns controlled, whitelisted fields. Raw stdout /
// stderr / paths / spawn errors never leave this module. Any failure means
// "unknown" (available:false) and must never block a normal Gemini call.
//
// The parsing/spawn rules intentionally mirror the proven read-only probe of
// `tools/dsh-gemini-widget/lib/gemini-quota.mjs` (itself derived from
// dsh-multi-quota, MIT) but keep this plugin self-contained: no cross-plugin
// import, no config file reads, and only the env override the v5 spec names.
import os from 'node:os'
import path from 'node:path'
import { execFile } from 'node:child_process'

export const DEFAULT_QUOTA_TIMEOUT_MS = 9_000
export const DEFAULT_QUOTA_TTL_MS = 150_000 // ~2.5 min
export const DEFAULT_QUOTA_FAIL_TTL_MS = 20_000
export const GEMINI_QUOTA_GROUP_NAME = 'Gemini Models'
export const GEMINI_WEEKLY_BUCKET_ID = 'gemini-weekly'
export const GEMINI_FIVE_HOUR_BUCKET_ID = 'gemini-5h'
const MAX_STDOUT_BYTES = 2 * 1024 * 1024

const QUOTA_ENV_ALLOW_EXACT = new Set([
  'PATH', 'PATHEXT', 'SYSTEMROOT', 'WINDIR', 'COMSPEC', 'TEMP', 'TMP', 'HOME',
  'USERPROFILE', 'HOMEDRIVE', 'HOMEPATH', 'APPDATA', 'LOCALAPPDATA', 'LANG',
  'HTTP_PROXY', 'HTTPS_PROXY', 'NO_PROXY', 'ALL_PROXY', 'NODE_EXTRA_CA_CERTS',
  'PROGRAMFILES', 'PROGRAMFILES(X86)', 'PROGRAMDATA', 'PSMODULEPATH',
])
const QUOTA_ENV_ALLOW_PREFIXES = Object.freeze(['XDG_', 'SSL_CERT_', 'LC_', 'AGY_'])

function getEnvValue(env, name) {
  if (!env || typeof env !== 'object') return ''
  const target = String(name).toUpperCase()
  for (const key of Object.keys(env)) {
    if (key.toUpperCase() === target) {
      const v = env[key]
      return typeof v === 'string' ? v : ''
    }
  }
  return ''
}

/**
 * Minimal child environment: system/temp/proxy/certificate variables plus
 * AGY_/LC_/XDG_ prefixes. Never forwards unrelated API keys or tokens.
 */
export function buildQuotaEnv(sourceEnv = process.env) {
  const out = {}
  if (!sourceEnv || typeof sourceEnv !== 'object') return out
  for (const [key, value] of Object.entries(sourceEnv)) {
    if (typeof value !== 'string') continue
    const upper = key.toUpperCase()
    if (QUOTA_ENV_ALLOW_EXACT.has(upper) || QUOTA_ENV_ALLOW_PREFIXES.some(p => upper.startsWith(p))) out[key] = value
  }
  return out
}

/**
 * agy executable used for the read-only usage probe. `DSH_AGY_BIN` wins;
 * otherwise the documented Windows install path `%LOCALAPPDATA%\agy\bin\agy.exe`.
 */
export function resolveAgyBin(env = process.env) {
  const override = getEnvValue(env, 'DSH_AGY_BIN').trim()
  if (override) return override.replace(/^"(.*)"$/, '$1')
  if (process.platform === 'win32') {
    const local = getEnvValue(env, 'LOCALAPPDATA').trim() || path.join(os.homedir(), 'AppData', 'Local')
    return path.join(local, 'agy', 'bin', 'agy.exe')
  }
  return 'agy'
}

function toResetIso(value) {
  if (typeof value !== 'string' || !value.trim()) return null
  const ms = Date.parse(value)
  if (!Number.isFinite(ms)) return null
  const d = new Date(ms)
  // 1970 (or earlier) means "no reset scheduled", not "expired".
  if (Number.isNaN(d.getTime()) || d.getUTCFullYear() <= 1970) return null
  return d.toISOString()
}

function readFraction(bucket) {
  if (!bucket || typeof bucket !== 'object' || Array.isArray(bucket)) return null
  if (bucket.disabled === true) return null
  const f = bucket.remaining_fraction
  if (typeof f !== 'number' || !Number.isFinite(f) || f < 0 || f > 1) return null
  return f === 0 ? 0 : f // normalise -0
}

/**
 * Parse `agy usage --json` stdout. Only the `Gemini Models` group's
 * `gemini-weekly` / `gemini-5h` buckets are read; other pools are ignored.
 * Returns { ok:true, weeklyRemaining, fiveHourRemaining, weeklyResetAt,
 * fiveHourResetAt } (fractions 0..1 or null) or { ok:false, error:<code> }.
 * Error codes are fixed identifiers (never raw output).
 */
export function parseGeminiQuotaOutput(stdout) {
  let payload
  if (stdout && typeof stdout === 'object' && !Array.isArray(stdout)) {
    payload = stdout
  } else if (typeof stdout === 'string') {
    const text = stdout.replace(/^\uFEFF/, '').trim()
    if (!text) return { ok: false, error: 'invalid_output' }
    try { payload = JSON.parse(text) } catch { return { ok: false, error: 'invalid_output' } }
  } else {
    return { ok: false, error: 'invalid_output' }
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return { ok: false, error: 'invalid_output' }
  if (typeof payload.status === 'string' && payload.status.trim() && payload.status.trim().toUpperCase() !== 'SUCCESS') {
    return { ok: false, error: 'status_error' }
  }
  const data = payload.command && typeof payload.command === 'object' ? payload.command.data : null
  const groups = data && typeof data === 'object' && Array.isArray(data.groups) ? data.groups : null
  if (!groups) return { ok: false, error: 'no_usage_data' }
  const group = groups.find(g => g && typeof g === 'object' && g.name === GEMINI_QUOTA_GROUP_NAME)
  if (!group) return { ok: false, error: 'no_gemini_group' }
  const buckets = Array.isArray(group.buckets) ? group.buckets : []
  let weeklyRemaining = null
  let fiveHourRemaining = null
  let weeklyResetAt = null
  let fiveHourResetAt = null
  let sawWeekly = false
  let sawFive = false
  for (const bucket of buckets) {
    if (!bucket || typeof bucket !== 'object') continue
    if (bucket.id === GEMINI_WEEKLY_BUCKET_ID) {
      sawWeekly = true
      const f = readFraction(bucket)
      if (f !== null && weeklyRemaining === null) {
        weeklyRemaining = f
        weeklyResetAt = toResetIso(bucket.reset_time)
      }
    } else if (bucket.id === GEMINI_FIVE_HOUR_BUCKET_ID) {
      sawFive = true
      const f = readFraction(bucket)
      if (f !== null && fiveHourRemaining === null) {
        fiveHourRemaining = f
        fiveHourResetAt = toResetIso(bucket.reset_time)
      }
    }
  }
  if (weeklyRemaining === null && fiveHourRemaining === null) {
    if (sawWeekly || sawFive) return { ok: false, error: 'no_quota_fields' }
    return { ok: false, error: 'no_gemini_buckets' }
  }
  return { ok: true, weeklyRemaining, fiveHourRemaining, weeklyResetAt, fiveHourResetAt }
}

/** Only an explicitly known zero (weekly or 5h `remaining_fraction <= 0`) is "exhausted". */
export function isGeminiQuotaExhausted(quota) {
  if (!quota || quota.available !== true) return false
  const zero = (v) => typeof v === 'number' && Number.isFinite(v) && v <= 0
  return zero(quota.weeklyRemaining) || zero(quota.fiveHourRemaining)
}

const QUOTA_ERROR_CODE_TRUE = new Set(['GEMINI_QUOTA_EXHAUSTED', 'GEMINI_QUOTA_ERROR', 'QUOTA_EXHAUSTED'])
const NON_QUOTA_CODES = new Set([
  'RELAY_BUSY', 'GEMINI_BUSY_TIMEOUT', 'ABORTED', 'ABORT_ERR', 'TIMEOUT',
  'GEMINI_UNAVAILABLE', 'RELAY_UNAVAILABLE', 'RELAY_BAD_JSON', 'INVALID_CWD', 'EMPTY_RESPONSE',
])

const QUOTA_ERROR_PATTERNS = [
  /resource[\s_-]*exhausted/i,
  /\bquota\b/i,
  /quota[\s_-]*(?:exceeded|exhausted|limit)/i,
  /rate[\s_-]*limit/i,
  /too many requests/i,
  /\b429\b/,
  /limit\s+(?:has\s+been\s+)?(?:reached|exceeded)/i,
  /(?:reached|exceeded|hit)\s+(?:the\s+|your\s+|a\s+)?(?:\w+\s+){0,2}limit\b/i,
  /(?:usage|weekly|5[\s-]?hour|5h|daily|monthly|credit|credits|request)\s+limit/i,
  /(?:out of|no|insufficient|exhausted)\s+(?:remaining\s+)?(?:quota|credits?)/i,
  /credits?\s+(?:exhausted|depleted|used up)/i,
  /(?:额度|配额|用量|周额度|5\s*小时额度)[^\n]{0,12}(?:用完|用尽|耗尽|不足|为\s*0|为零)/,
  /(?:额度|配额|用量|周额度|5\s*小时额度)[^\n]{0,10}(?:达到|已达|超过)?上限/,
  /(?:达到|已达|超过)(?:额度|配额|用量|周|5\s*小时)?上限/,
  /(?:额度|配额)[^\n]{0,8}(?:上限|已满)/,
]
const NON_QUOTA_PATTERNS = [
  /another agy turn is running/i,
  /relay_busy/i,
  /gemini\s*正忙/,
  /gemini\s*上一轮还没结束/,
  /retries?\s+exhausted/i, // retry budget, not account quota
]
const CONTEXT_LENGTH_ONLY = /context\s*(?:window|length)|max(?:imum)?\s*(?:output\s*)?tokens?|token\s+limit|字数上限|长度上限|上下文/i
const QUOTA_STRONG = /resource[\s_-]*exhausted|\bquota\b|rate[\s_-]*limit|too many requests|\b429\b|额度|配额|weekly|5[\s-]?hour|5h\s+limit|usage\s+limit|credits?/i

function errorTextOf(err) {
  if (typeof err === 'string') return err
  if (!err || typeof err !== 'object') return ''
  const parts = []
  for (const key of ['code', 'name', 'message', 'error', 'detail', 'rawError', 'reason', 'statusText']) {
    const v = err[key]
    if (typeof v === 'string' && v) parts.push(v)
  }
  if (err.cause && typeof err.cause === 'object') {
    for (const key of ['code', 'message']) {
      if (typeof err.cause[key] === 'string' && err.cause[key]) parts.push(err.cause[key])
    }
  }
  return parts.join(' ')
}

/**
 * True ONLY for explicit quota/usage-limit failures. Busy/retryable, timeout,
 * cancellation, unavailable-channel and generic failures are NOT quota errors.
 */
export function isGeminiQuotaError(err) {
  if (!err) return false
  if (typeof err === 'object') {
    if (err.quotaExhausted === true) return true
    const code = typeof err.code === 'string' ? err.code : ''
    if (QUOTA_ERROR_CODE_TRUE.has(code)) return true
    if (NON_QUOTA_CODES.has(code) || err.retryable === true) return false
    if (err.name === 'AbortError' || err.name === 'TimeoutError') return false
  }
  const text = errorTextOf(err)
  if (!text) return false
  if (NON_QUOTA_PATTERNS.some(re => re.test(text))) return false
  const positive = QUOTA_ERROR_PATTERNS.some(re => re.test(text))
  if (!positive) return false
  if (CONTEXT_LENGTH_ONLY.test(text) && !QUOTA_STRONG.test(text)) return false
  return true
}

/** Whitelisted quota snapshot stored on member.handoff.quota. */
export function quotaSummaryForHandoff(quota) {
  if (!quota || quota.available !== true) return null
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
  const iso = (v) => (typeof v === 'string' && v ? v : null)
  return {
    weeklyRemaining: num(quota.weeklyRemaining),
    fiveHourRemaining: num(quota.fiveHourRemaining),
    weeklyResetAt: iso(quota.weeklyResetAt),
    fiveHourResetAt: iso(quota.fiveHourResetAt),
  }
}

function failureResult(code) {
  return {
    ok: true,
    available: false,
    weeklyRemaining: null,
    fiveHourRemaining: null,
    weeklyResetAt: null,
    fiveHourResetAt: null,
    exhausted: false,
    error: typeof code === 'string' && code ? code : 'quota_unavailable',
  }
}

/** Default spawn wrapper: read-only `agy usage --json`, hidden window, hard timeout. */
export function runAgyUsage({ bin, args = ['usage', '--json'], timeoutMs = DEFAULT_QUOTA_TIMEOUT_MS, env } = {}) {
  return new Promise((resolve, reject) => {
    if (typeof bin !== 'string' || !bin) {
      reject(Object.assign(new Error('agy executable unavailable'), { code: 'not_found' }))
      return
    }
    try {
      execFile(bin, args, {
        shell: false,
        windowsHide: true,
        timeout: Math.max(1000, Number(timeoutMs) || DEFAULT_QUOTA_TIMEOUT_MS),
        maxBuffer: MAX_STDOUT_BYTES,
        env: env || buildQuotaEnv(process.env),
      }, (err, stdout) => {
        if (err) {
          const code = err.code === 'ENOENT' || err.code === 'ENOTDIR'
            ? 'not_found'
            : ((err.killed === true || err.signal || err.code === 'ETIMEDOUT' || err.name === 'TimeoutError') ? 'timeout' : 'failed')
          // Only the fixed code travels upward; stderr/message/path are dropped.
          reject(Object.assign(new Error('agy usage probe failed'), { code }))
          return
        }
        resolve(typeof stdout === 'string' ? stdout : String(stdout ?? ''))
      })
    } catch (err) {
      reject(Object.assign(new Error('agy usage probe failed'), { code: err && err.code === 'ENOENT' ? 'not_found' : 'failed' }))
    }
  })
}

/**
 * Create an isolated quota probe (own cache / in-flight dedupe). Injectable:
 * runCli ({bin,args,timeoutMs,env}) -> Promise<string>, now(), env, bin.
 * getQuota({force}) never throws; failures return available:false and are
 * cached briefly (failTtlMs) so repeated polls do not respawn agy.
 */
export function createGeminiQuotaProbe(options = {}) {
  const opts = options && typeof options === 'object' ? options : {}
  const nowFn = typeof opts.now === 'function' ? opts.now : Date.now
  const env = opts.env && typeof opts.env === 'object' ? opts.env : process.env
  const bin = typeof opts.bin === 'string' && opts.bin.trim() ? opts.bin.trim() : resolveAgyBin(env)
  const timeoutMs = Number.isFinite(opts.timeoutMs) && opts.timeoutMs > 0 ? opts.timeoutMs : DEFAULT_QUOTA_TIMEOUT_MS
  const ttlMs = Number.isFinite(opts.ttlMs) && opts.ttlMs >= 0 ? opts.ttlMs : DEFAULT_QUOTA_TTL_MS
  const failTtlMs = Number.isFinite(opts.failTtlMs) && opts.failTtlMs >= 0 ? opts.failTtlMs : DEFAULT_QUOTA_FAIL_TTL_MS
  const runCli = typeof opts.runCli === 'function' ? opts.runCli : runAgyUsage

  /** @type {{ at:number, ok:boolean, result:object } | null} */
  let cache = null
  let inflight = null

  function withMeta(result, at, cached) {
    if (result.available === true) {
      return {
        ok: true,
        available: true,
        weeklyRemaining: result.weeklyRemaining,
        fiveHourRemaining: result.fiveHourRemaining,
        weeklyResetAt: result.weeklyResetAt,
        fiveHourResetAt: result.fiveHourResetAt,
        exhausted: isGeminiQuotaExhausted(result),
        fetchedAt: new Date(at).toISOString(),
        cached: cached === true,
      }
    }
    return {
      ok: true,
      available: false,
      weeklyRemaining: null,
      fiveHourRemaining: null,
      weeklyResetAt: null,
      fiveHourResetAt: null,
      exhausted: false,
      error: typeof result.error === 'string' && result.error ? result.error : 'quota_unavailable',
      fetchedAt: new Date(at).toISOString(),
      cached: cached === true,
    }
  }

  async function fetchOnce() {
    let stdout
    try {
      stdout = await runCli({ bin, args: ['usage', '--json'], timeoutMs, env: buildQuotaEnv(env) })
    } catch (err) {
      const code = err && typeof err.code === 'string' && ['not_found', 'timeout', 'failed'].includes(err.code) ? err.code : 'failed'
      return { available: false, error: code }
    }
    const parsed = parseGeminiQuotaOutput(stdout)
    if (!parsed || parsed.ok !== true) return { available: false, error: (parsed && parsed.error) || 'invalid_output' }
    return {
      available: true,
      weeklyRemaining: parsed.weeklyRemaining,
      fiveHourRemaining: parsed.fiveHourRemaining,
      weeklyResetAt: parsed.weeklyResetAt,
      fiveHourResetAt: parsed.fiveHourResetAt,
    }
  }

  async function getQuota(opts2 = {}) {
    const force = opts2 && opts2.force === true
    if (inflight) return inflight
    const t = nowFn()
    if (!force && cache) {
      const age = t - cache.at
      const ttl = cache.ok ? ttlMs : failTtlMs
      if (age >= 0 && age < ttl) return withMeta(cache.result, cache.at, true)
    }
    inflight = (async () => {
      try {
        const raw = await fetchOnce()
        const at = nowFn()
        const ok = raw.available === true
        cache = { at, ok, result: raw }
        return withMeta(raw, at, false)
      } catch {
        const at = nowFn()
        cache = { at, ok: false, result: { available: false, error: 'failed' } }
        return withMeta(cache.result, at, false)
      } finally {
        inflight = null
      }
    })()
    return inflight
  }

  /** Test/ops helper: drop the cache without spawning anything. */
  function invalidate() { cache = null }

  return { getQuota, invalidate, bin, timeoutMs, ttlMs, failTtlMs }
}
