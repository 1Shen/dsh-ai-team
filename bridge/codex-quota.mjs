// Zero-dependency OpenAI Codex CLI real-time quota probe.
// Primary source: `codex app-server --stdio` JSON-RPC `account/rateLimits/read`
// (no model inference, no token/auth.json reads, no accountId/PII exposed).
// Optional read-only fallback: latest `token_count.rate_limits` in `~/.codex/sessions/`.

import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { StringDecoder } from 'node:string_decoder'
import { buildChildEnv, resolveCodexEntry } from './codex-runner.mjs'

export const DEFAULT_CACHE_TTL_MS = 60_000
export const DEFAULT_REFRESH_COOLDOWN_MS = 15_000
export const DEFAULT_TIMEOUT_MS = 15_000

export const ERROR_MESSAGES = Object.freeze({
  'cli-not-found': '未找到 Codex CLI，请确认已全局安装 @openai/codex。',
  'cli-not-logged-in': 'Codex CLI 尚未登录，请先在终端运行 codex login 完成 ChatGPT 授权。',
  'cli-timeout': '查询 ChatGPT（Codex）额度超时，请稍后重试。',
  'cli-invalid-json': 'Codex 额度接口返回了无法解析的数据。',
  'cli-no-quota': '未读取到可用的 ChatGPT（Codex）订阅额度窗口。',
  failed: '查询 ChatGPT（Codex）额度失败。',
})

function failResult(code, extra = {}) {
  const safeCode = Object.prototype.hasOwnProperty.call(ERROR_MESSAGES, code) ? code : 'failed'
  return {
    ok: false,
    code: safeCode,
    error: ERROR_MESSAGES[safeCode],
    ...extra,
  }
}

function normalizeWindow(raw) {
  if (!raw || typeof raw !== 'object') return null
  const usedRaw = raw.usedPercent !== undefined ? raw.usedPercent : raw.used_percent
  if (typeof usedRaw !== 'number' || !Number.isFinite(usedRaw) || usedRaw < 0 || usedRaw > 100) {
    return null
  }
  const usedPct = Math.round(usedRaw * 10) / 10
  const remainingPct = Math.max(0, Math.min(100, Math.round((100 - usedRaw) * 10) / 10))
  const minsRaw = raw.windowDurationMins !== undefined ? raw.windowDurationMins : raw.window_minutes
  const windowMinutes = typeof minsRaw === 'number' && Number.isFinite(minsRaw) && minsRaw > 0 ? Math.round(minsRaw) : null
  const resetsRaw = raw.resetsAt !== undefined ? raw.resetsAt : raw.resets_at
  let resetsAt = null
  if (typeof resetsRaw === 'number' && Number.isFinite(resetsRaw) && resetsRaw > 86400) {
    const d = new Date(resetsRaw * 1000)
    if (Number.isFinite(d.getTime()) && d.getUTCFullYear() > 1970) {
      resetsAt = d.toISOString()
    }
  } else if (typeof resetsRaw === 'string' && resetsRaw.trim()) {
    const ms = Date.parse(resetsRaw)
    if (Number.isFinite(ms)) {
      const d = new Date(ms)
      if (d.getUTCFullYear() > 1970) resetsAt = d.toISOString()
    }
  }
  return {
    usedPct,
    remainingPct,
    windowMinutes,
    resetsAt,
  }
}

function normalizeCredits(raw) {
  if (!raw || typeof raw !== 'object') return null
  const hasCredits = Boolean(raw.hasCredits ?? raw.has_credits)
  const unlimited = Boolean(raw.unlimited)
  const bal = raw.balance !== undefined && raw.balance !== null ? String(raw.balance) : '0'
  return { hasCredits, unlimited, balance: bal }
}

/**
 * Pure parser for both `account/rateLimits/read` RPC result and rollout `rate_limits` payload.
 * Never returns accountId, email, token, or raw error stacks.
 */
export function parseCodexRateLimits(raw, { source = 'app-server', stale = false, fetchedAt = new Date().toISOString() } = {}) {
  if (!raw || typeof raw !== 'object') return failResult('cli-invalid-json')
  const limit = raw.rateLimits || raw.rate_limits || (raw.primary || raw.secondary ? raw : null)
  if (!limit || typeof limit !== 'object') return failResult('cli-no-quota')

  const fiveH = normalizeWindow(limit.primary)
  const weekly = normalizeWindow(limit.secondary)
  if (!fiveH && !weekly) return failResult('cli-no-quota')

  const planRaw = limit.planType ?? limit.plan_type ?? raw.planType ?? raw.plan_type ?? null
  const planType = typeof planRaw === 'string' && planRaw.trim() ? planRaw.trim().toLowerCase() : null
  const spendControlReached = Boolean(limit.spendControlReached ?? limit.spend_control_reached ?? false)
  const rateLimitReachedRaw = limit.rateLimitReachedType ?? limit.rate_limit_reached_type ?? null
  const rateLimitReachedType = typeof rateLimitReachedRaw === 'string' && rateLimitReachedRaw.trim() ? rateLimitReachedRaw.trim() : null
  const ordinaryUsageAllowed = typeof raw.ordinaryUsageAllowed === 'boolean'
    ? raw.ordinaryUsageAllowed
    : (!spendControlReached && !rateLimitReachedType && (fiveH ? fiveH.remainingPct > 0 : true) && (weekly ? weekly.remainingPct > 0 : true))

  return {
    ok: true,
    label: 'ChatGPT',
    source,
    stale: Boolean(stale),
    fetchedAt,
    planType,
    ordinaryUsageAllowed,
    spendControlReached,
    rateLimitReachedType,
    fiveH,
    weekly,
    credits: normalizeCredits(limit.credits),
  }
}

/**
 * Pure decision helper for employee-center peak/off-peak coding router.
 * Unknown/failed probe conservatively returns available: false so routing falls back to DeepSeek.
 */
export function isCodexQuotaAvailable(quota, { minRemainingPct = 0 } = {}) {
  const floor = Number.isFinite(Number(minRemainingPct)) ? Math.max(0, Number(minRemainingPct)) : 0
  if (!quota || quota.ok !== true) {
    if (quota && quota.code === 'cli-not-logged-in') {
      return { available: false, reason: 'ChatGPT 未登录' }
    }
    return { available: false, reason: 'ChatGPT 配额状态未知' }
  }
  if (quota.ordinaryUsageAllowed === false) {
    return { available: false, reason: 'ChatGPT 当前额度已受限' }
  }
  if (quota.spendControlReached === true) {
    return { available: false, reason: 'ChatGPT 已触发消费上限' }
  }
  if (quota.rateLimitReachedType) {
    return { available: false, reason: `ChatGPT 已达限额（${quota.rateLimitReachedType}）` }
  }
  if (quota.fiveH && quota.fiveH.remainingPct <= floor) {
    return { available: false, reason: `ChatGPT 5h 配额不足（剩 ${quota.fiveH.remainingPct}%）` }
  }
  if (quota.weekly && quota.weekly.remainingPct <= floor) {
    return { available: false, reason: `ChatGPT 周配额不足（剩 ${quota.weekly.remainingPct}%）` }
  }
  const parts = []
  if (quota.fiveH) parts.push(`5h 剩 ${quota.fiveH.remainingPct}%`)
  if (quota.weekly) parts.push(`周剩 ${quota.weekly.remainingPct}%`)
  return {
    available: true,
    reason: parts.length ? `ChatGPT ${parts.join(' / ')}` : 'ChatGPT 配额可用',
  }
}

/**
 * Read-only fallback: scan newest Codex rollout jsonl files for the latest `token_count.rate_limits`.
 */
export function readLatestRolloutRateLimits(codexHome = process.env.CODEX_HOME || path.join(os.homedir(), '.codex')) {
  const sessionsRoot = path.join(codexHome, 'sessions')
  if (!fs.existsSync(sessionsRoot)) return null

  const files = []
  function walk(dir, depth = 0) {
    if (depth > 4) return
    let entries = []
    try { entries = fs.readdirSync(dir, { withFileTypes: true }) } catch { return }
    for (const e of entries) {
      const full = path.join(dir, e.name)
      if (e.isDirectory()) {
        walk(full, depth + 1)
      } else if (e.isFile() && e.name.endsWith('.jsonl')) {
        try {
          const st = fs.statSync(full)
          files.push({ full, mtimeMs: st.mtimeMs })
        } catch { /* ignore */ }
      }
    }
  }
  walk(sessionsRoot)
  files.sort((a, b) => b.mtimeMs - a.mtimeMs)

  for (const f of files.slice(0, 8)) {
    let text = ''
    try { text = fs.readFileSync(f.full, 'utf8') } catch { continue }
    const lines = text.split('\n')
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i].trim()
      if (!line || !line.includes('rate_limits')) continue
      try {
        const obj = JSON.parse(line)
        const rl = obj?.payload?.rate_limits
        if (rl && typeof rl === 'object') {
          const parsed = parseCodexRateLimits(
            { rate_limits: rl },
            {
              source: 'rollout-cache',
              stale: true,
              fetchedAt: typeof obj.timestamp === 'string' ? obj.timestamp : new Date(f.mtimeMs).toISOString(),
            },
          )
          if (parsed.ok) return parsed
        }
      } catch { /* ignore malformed line */ }
    }
  }
  return null
}

/**
 * Live JSON-RPC query against `codex app-server --stdio`.
 */
export function queryAppServerRateLimits({ timeoutMs = DEFAULT_TIMEOUT_MS, entry = null, env = null } = {}) {
  const target = entry || resolveCodexEntry()
  return new Promise((resolve) => {
    let settled = false
    let proc = null
    let timer = null
    const stderrChunks = []

    const done = (result) => {
      if (settled) return
      settled = true
      if (timer) { clearTimeout(timer); timer = null }
      if (proc && !proc.killed) {
        try { proc.stdin.end() } catch { /* ignore */ }
        try { proc.kill('SIGTERM') } catch { /* ignore */ }
      }
      resolve(result)
    }

    try {
      proc = spawn(target.command, [...target.prefixArgs, 'app-server', '--stdio'], {
        env: env || buildChildEnv(),
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
      })
    } catch (e) {
      if (e && e.code === 'ENOENT') return done(failResult('cli-not-found'))
      return done(failResult('failed'))
    }

    timer = setTimeout(() => done(failResult('cli-timeout')), Math.max(1000, Number(timeoutMs) || DEFAULT_TIMEOUT_MS))
    timer.unref?.()

    const decoder = new StringDecoder('utf8')
    let buf = ''
    proc.stdout.on('data', (chunk) => {
      buf += decoder.write(chunk)
      let nl
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim()
        buf = buf.slice(nl + 1)
        if (!line) continue
        let msg
        try { msg = JSON.parse(line) } catch { continue }
        if (msg && msg.id === 2) {
          if (msg.error) {
            const errMsg = String(msg.error.message || '')
            if (/auth|login|unauth|not logged in/i.test(errMsg)) return done(failResult('cli-not-logged-in'))
            return done(failResult('failed'))
          }
          return done(parseCodexRateLimits(msg.result, { source: 'app-server', stale: false }))
        }
      }
    })

    proc.stderr.on('data', (chunk) => {
      if (stderrChunks.length < 20) stderrChunks.push(chunk.toString('utf8'))
    })

    proc.on('error', (err) => {
      if (err && err.code === 'ENOENT') return done(failResult('cli-not-found'))
      return done(failResult('failed'))
    })

    proc.on('close', () => {
      const stderrText = stderrChunks.join('')
      if (/not logged in|unauthorized|auth/i.test(stderrText)) return done(failResult('cli-not-logged-in'))
      return done(failResult('cli-invalid-json'))
    })

    try {
      proc.stdin.write(JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { clientInfo: { name: 'dsh-codex-quota', version: '0.1.0' } },
      }) + '\n')
      proc.stdin.write(JSON.stringify({
        jsonrpc: '2.0',
        id: 2,
        method: 'account/rateLimits/read',
        params: {},
      }) + '\n')
    } catch {
      done(failResult('failed'))
    }
  })
}

/**
 * Stateful cached probe with single-flight coalescing, manual-refresh cooldown,
 * and optional rollout fallback. Injectable for zero-network unit tests.
 */
export function createCodexQuotaProbe({
  fetcher = queryAppServerRateLimits,
  rolloutReader = readLatestRolloutRateLimits,
  cacheTtlMs = DEFAULT_CACHE_TTL_MS,
  refreshCooldownMs = DEFAULT_REFRESH_COOLDOWN_MS,
  now = Date.now,
} = {}) {
  let cached = null
  let cachedAt = 0
  let lastManualRefreshAt = 0
  let inflight = null

  async function getQuota({ forceRefresh = false, timeoutMs = DEFAULT_TIMEOUT_MS, allowRolloutFallback = true } = {}) {
    const t = now()
    if (!forceRefresh && cached && (t - cachedAt) < cacheTtlMs) {
      return { ...cached, cached: true }
    }
    if (forceRefresh && cached && (t - lastManualRefreshAt) < refreshCooldownMs) {
      return { ...cached, cached: true, cooldown: true }
    }
    if (inflight) return inflight

    if (forceRefresh) lastManualRefreshAt = t
    inflight = (async () => {
      try {
        let res = await fetcher({ timeoutMs })
        if ((!res || !res.ok) && allowRolloutFallback && res?.code !== 'cli-not-logged-in' && typeof rolloutReader === 'function') {
          const fallback = rolloutReader()
          if (fallback && fallback.ok) res = fallback
        }
        if (res && res.ok) {
          cached = res
          cachedAt = now()
        }
        return { ...res, cached: false }
      } finally {
        inflight = null
      }
    })()
    return inflight
  }

  return {
    getQuota,
    clearCache() {
      cached = null
      cachedAt = 0
      lastManualRefreshAt = 0
    },
  }
}

const defaultProbe = createCodexQuotaProbe()

export function fetchCodexQuota(opts = {}) {
  return defaultProbe.getQuota(opts)
}
