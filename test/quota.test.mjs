import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  parseCodexRateLimits,
  isCodexQuotaAvailable,
  createCodexQuotaProbe,
  readLatestRolloutRateLimits,
} from '../gateway/adapters/codex-quota.mjs'
import { buildExecArgs } from '../gateway/adapters/codex-adapter.mjs'

test('parseCodexRateLimits parses app-server camelCase payload and strips accountId', () => {
  const res = parseCodexRateLimits({
    ordinaryUsageAllowed: true,
    accountId: 'secret-account-id',
    rateLimits: {
      limitId: 'codex',
      primary: { usedPercent: 2.34, windowDurationMins: 300, resetsAt: 1797843527 },
      secondary: { usedPercent: 0, windowDurationMins: 10080, resetsAt: 1798430327 },
      credits: { hasCredits: false, unlimited: false, balance: '0' },
      spendControlReached: false,
      planType: 'plus',
      rateLimitReachedType: null,
    },
  }, { fetchedAt: '2026-12-21T04:00:00.000Z' })

  assert.equal(res.ok, true)
  assert.equal(res.planType, 'plus')
  assert.equal(res.ordinaryUsageAllowed, true)
  assert.equal(res.fiveH.usedPct, 2.3)
  assert.equal(res.fiveH.remainingPct, 97.7)
  assert.equal(res.fiveH.windowMinutes, 300)
  assert.match(res.fiveH.resetsAt, /^20\d\d-/)
  assert.equal(res.weekly.remainingPct, 100)
  assert.equal('accountId' in res, false)
})

test('parseCodexRateLimits parses rollout snake_case payload and handles 100% used as valid 0%', () => {
  const res = parseCodexRateLimits({
    rate_limits: {
      primary: { used_percent: 100, window_minutes: 300, resets_at: 1797843527 },
      secondary: { used_percent: 45, window_minutes: 10080, resets_at: 1798430327 },
      plan_type: 'pro',
      spend_control_reached: false,
    },
  }, { source: 'rollout-cache', stale: true })

  assert.equal(res.ok, true)
  assert.equal(res.source, 'rollout-cache')
  assert.equal(res.stale, true)
  assert.equal(res.fiveH.remainingPct, 0)
  assert.equal(res.weekly.remainingPct, 55)
  assert.equal(res.ordinaryUsageAllowed, false)
})

test('parseCodexRateLimits rejects malformed or out-of-range windows without returning fake 0%', () => {
  const bad1 = parseCodexRateLimits({ rateLimits: { primary: { usedPercent: Number.NaN }, secondary: null } })
  assert.equal(bad1.ok, false)
  assert.equal(bad1.code, 'cli-no-quota')

  const bad2 = parseCodexRateLimits({ rateLimits: { primary: { usedPercent: 150 } } })
  assert.equal(bad2.ok, false)
  assert.equal(bad2.code, 'cli-no-quota')
})

test('isCodexQuotaAvailable evaluates healthy, exhausted, blocked, and unknown states', () => {
  const healthy = parseCodexRateLimits({
    ordinaryUsageAllowed: true,
    rateLimits: {
      primary: { usedPercent: 10, windowDurationMins: 300, resetsAt: 1797843527 },
      secondary: { usedPercent: 5, windowDurationMins: 10080, resetsAt: 1798430327 },
      planType: 'plus',
    },
  })
  assert.equal(isCodexQuotaAvailable(healthy).available, true)
  assert.match(isCodexQuotaAvailable(healthy).reason, /5h 剩 90%/)

  const exhausted = parseCodexRateLimits({
    ordinaryUsageAllowed: false,
    rateLimits: {
      primary: { usedPercent: 100, windowDurationMins: 300, resetsAt: 1797843527 },
      secondary: { usedPercent: 5, windowDurationMins: 10080, resetsAt: 1798430327 },
    },
  })
  assert.equal(isCodexQuotaAvailable(exhausted).available, false)

  const unknown = { ok: false, code: 'cli-timeout', error: 'timeout' }
  assert.equal(isCodexQuotaAvailable(unknown).available, false)
  assert.match(isCodexQuotaAvailable(unknown).reason, /未知/)

  const notLoggedIn = { ok: false, code: 'cli-not-logged-in', error: 'not logged in' }
  assert.equal(isCodexQuotaAvailable(notLoggedIn).available, false)
  assert.match(isCodexQuotaAvailable(notLoggedIn).reason, /未登录/)
})

test('createCodexQuotaProbe coalesces concurrent calls, caches, respects cooldown, and falls back to rollout', async () => {
  let clock = 1_000_000
  let calls = 0
  const okPayload = parseCodexRateLimits({
    ordinaryUsageAllowed: true,
    rateLimits: {
      primary: { usedPercent: 12, windowDurationMins: 300, resetsAt: 1797843527 },
      secondary: { usedPercent: 3, windowDurationMins: 10080, resetsAt: 1798430327 },
    },
  })

  const probe = createCodexQuotaProbe({
    now: () => clock,
    fetcher: async () => {
      calls++
      await new Promise((r) => setTimeout(r, 20))
      return okPayload
    },
    rolloutReader: () => null,
  })

  // Concurrent calls coalesce into 1 fetch
  const [a, b] = await Promise.all([probe.getQuota(), probe.getQuota()])
  assert.equal(calls, 1)
  assert.equal(a.ok, true)
  assert.equal(b.ok, true)

  // Cached within TTL
  clock += 5_000
  const c = await probe.getQuota()
  assert.equal(calls, 1)
  assert.equal(c.cached, true)

  // Manual refresh triggers cooldown on immediate repeat
  const d = await probe.getQuota({ forceRefresh: true })
  assert.equal(calls, 2)
  assert.equal(d.cached, false)
  clock += 2_000
  const e = await probe.getQuota({ forceRefresh: true })
  assert.equal(calls, 2)
  assert.equal(e.cooldown, true)

  // Rollout fallback on timeout
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'codex-rollout-test-'))
  try {
    const sessDir = path.join(tmpHome, 'sessions', '2026', '12', '21')
    fs.mkdirSync(sessDir, { recursive: true })
    fs.writeFileSync(
      path.join(sessDir, 'rollout-test.jsonl'),
      JSON.stringify({
        timestamp: '2026-12-21T04:00:00.000Z',
        payload: {
          type: 'token_count',
          rate_limits: {
            primary: { used_percent: 20, window_minutes: 300, resets_at: 1797843527 },
            secondary: { used_percent: 10, window_minutes: 10080, resets_at: 1798430327 },
            plan_type: 'plus',
          },
        },
      }) + '\n',
      'utf8',
    )
    const fallbackProbe = createCodexQuotaProbe({
      fetcher: async () => ({ ok: false, code: 'cli-timeout', error: 'timeout' }),
      rolloutReader: () => readLatestRolloutRateLimits(tmpHome),
    })
    const fb = await fallbackProbe.getQuota()
    assert.equal(fb.ok, true)
    assert.equal(fb.source, 'rollout-cache')
    assert.equal(fb.stale, true)
    assert.equal(fb.fiveH.remainingPct, 80)
  } finally {
    fs.rmSync(tmpHome, { recursive: true, force: true })
  }
})

test('buildExecArgs passes -c model_reasoning_effort for both new and resume runs and rejects invalid values', () => {
  const a1 = buildExecArgs({ cwd: 'C:\\tmp', effort: 'high', sandbox: 'workspace-write' }, 'C:\\tmp\\out.txt')
  assert.ok(a1.includes('-c'))
  assert.ok(a1.includes('model_reasoning_effort=high'))

  const a2 = buildExecArgs({ session_id: 'thr_1', effort: 'low' }, 'C:\\tmp\\out.txt')
  assert.ok(a2.includes('-c'))
  assert.ok(a2.includes('model_reasoning_effort=low'))

  assert.throws(() => buildExecArgs({ effort: 'bogus' }, null), /invalid reasoning effort/)
})
