import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { EventEmitter } from 'node:events'

import {
  parseGeminiQuotaOutput,
  isGeminiQuotaExhausted,
  isGeminiQuotaError,
  quotaSummaryForHandoff,
  createGeminiQuotaProbe,
  buildQuotaEnv,
  resolveAgyBin,
  DEFAULT_QUOTA_TTL_MS,
  DEFAULT_QUOTA_FAIL_TTL_MS,
  DEFAULT_QUOTA_TIMEOUT_MS,
} from '../group-gemini-quota.js'
import { createGeminiAdapter } from '../group-adapters.js'

function usageEnvelope({ weekly = 0.98, five = 0.97, weeklyReset = '2026-12-26T07:02:00Z', fiveReset = '2026-12-19T12:02:00Z', status = 'SUCCESS', omitGemini = false, buckets } = {}) {
  const groups = []
  if (!omitGemini) {
    const gb = []
    if (buckets === undefined) {
      if (weekly !== undefined && weekly !== null) gb.push({ id: 'gemini-weekly', name: 'Weekly Limit Remaining', window: 'weekly', remaining_fraction: weekly, reset_time: weeklyReset })
      if (five !== undefined && five !== null) gb.push({ id: 'gemini-5h', name: 'Five Hour Limit Remaining', window: '5h', remaining_fraction: five, reset_time: fiveReset })
    } else {
      gb.push(...buckets)
    }
    groups.push({ name: 'Gemini Models', description: 'Models within this group: Gemini Neon', buckets: gb })
  }
  groups.push({
    name: 'Claude and GPT models',
    buckets: [
      { id: '3p-weekly', window: 'weekly', remaining_fraction: 1 },
      { id: '3p-5h', window: '5h', remaining_fraction: 1 },
    ],
  })
  return { conversation_id: '', status, response: 'table text', command: { name: 'usage', data: { groups } } }
}

test('quota parse: real-shape agy usage JSON → Gemini weekly/5h fractions + normalized reset ISO; other pools ignored', () => {
  const out = parseGeminiQuotaOutput(JSON.stringify(usageEnvelope({ weekly: 0.9873347878456116, five: 0.9793393611907959, weeklyReset: '2026-12-26T07:02:00Z', fiveReset: '2026-12-19T12:02:00Z' })))
  assert.deepEqual(out, {
    ok: true,
    weeklyRemaining: 0.9873347878456116,
    fiveHourRemaining: 0.9793393611907959,
    weeklyResetAt: '2026-12-26T07:02:00.000Z',
    fiveHourResetAt: '2026-12-19T12:02:00.000Z',
  })
  // parse accepts an already parsed object + BOM-prefixed text.
  assert.equal(parseGeminiQuotaOutput(usageEnvelope()).ok, true)
  assert.equal(parseGeminiQuotaOutput('\uFEFF' + JSON.stringify(usageEnvelope())).ok, true)
  // non-Gemini pool values (100%) never leak into the Gemini numbers.
  const onlyClaude = usageEnvelope({ omitGemini: true })
  assert.equal(parseGeminiQuotaOutput(onlyClaude).ok, false)
  assert.equal(parseGeminiQuotaOutput(onlyClaude).error, 'no_gemini_group')
  // reset with invalid / epoch / missing → null (never "expired 1970").
  const odd = parseGeminiQuotaOutput(usageEnvelope({ weekly: 1, weeklyReset: '1970-01-01T00:00:00Z', fiveReset: 'not-a-date' }))
  assert.equal(odd.ok, true)
  assert.equal(odd.weeklyResetAt, null)
  assert.equal(odd.fiveHourResetAt, null)
})

test('quota parse: missing/malformed fields are controlled failures; one usable window is enough; 0 is preserved', () => {
  assert.equal(parseGeminiQuotaOutput('not json').error, 'invalid_output')
  assert.equal(parseGeminiQuotaOutput('').error, 'invalid_output')
  assert.equal(parseGeminiQuotaOutput('null').error, 'invalid_output')
  assert.equal(parseGeminiQuotaOutput({ status: 'ERROR', command: { data: { groups: [] } } }).error, 'status_error')
  assert.equal(parseGeminiQuotaOutput({}).error, 'no_usage_data')
  assert.equal(parseGeminiQuotaOutput({ command: { data: { groups: 'x' } } }).error, 'no_usage_data')
  assert.equal(parseGeminiQuotaOutput(usageEnvelope({ buckets: [] })).error, 'no_gemini_buckets')
  assert.equal(parseGeminiQuotaOutput(usageEnvelope({ buckets: [{ id: 'gemini-weekly', remaining_fraction: '0.5' }, { id: 'gemini-5h' }] })).error, 'no_quota_fields')
  // Out-of-range or disabled buckets are not usable.
  assert.equal(parseGeminiQuotaOutput(usageEnvelope({ buckets: [{ id: 'gemini-weekly', remaining_fraction: 1.5 }, { id: 'gemini-5h', remaining_fraction: 0.5, disabled: true }] })).error, 'no_quota_fields')
  // Zero stays zero (not treated as missing).
  const zero = parseGeminiQuotaOutput(usageEnvelope({ weekly: 0, five: 0.5, weeklyReset: '2026-12-26T07:02:00Z' }))
  assert.equal(zero.ok, true)
  assert.equal(zero.weeklyRemaining, 0)
  assert.equal(zero.fiveHourRemaining, 0.5)
  // Missing one bucket still parses; the missing one is null/unknown.
  const partial = parseGeminiQuotaOutput(usageEnvelope({ weekly: 0.4, five: null }))
  assert.equal(partial.ok, true)
  assert.equal(partial.weeklyRemaining, 0.4)
  assert.equal(partial.fiveHourRemaining, null)
  assert.equal(partial.fiveHourResetAt, null)
})

test('isGeminiQuotaExhausted: only an explicitly known weekly/5h remaining_fraction <= 0 is exhausted; unknown is never exhausted', () => {
  assert.equal(isGeminiQuotaExhausted({ available: true, weeklyRemaining: 0, fiveHourRemaining: 0.5 }), true)
  assert.equal(isGeminiQuotaExhausted({ available: true, weeklyRemaining: 0.5, fiveHourRemaining: 0 }), true)
  assert.equal(isGeminiQuotaExhausted({ available: true, weeklyRemaining: 0.01, fiveHourRemaining: 0.0001 }), false)
  assert.equal(isGeminiQuotaExhausted({ available: true, weeklyRemaining: null, fiveHourRemaining: null }), false)
  assert.equal(isGeminiQuotaExhausted({ available: false, weeklyRemaining: 0, fiveHourRemaining: 0 }), false)
  assert.equal(isGeminiQuotaExhausted(null), false)
  assert.equal(isGeminiQuotaExhausted({ available: true, weeklyRemaining: '0', fiveHourRemaining: NaN }), false)
  assert.deepEqual(quotaSummaryForHandoff({ available: true, weeklyRemaining: 0, fiveHourRemaining: 0.5, weeklyResetAt: 'a', fiveHourResetAt: null, extra: 'x' }), {
    weeklyRemaining: 0, fiveHourRemaining: 0.5, weeklyResetAt: 'a', fiveHourResetAt: null,
  })
  assert.equal(quotaSummaryForHandoff({ available: false }), null)
})

test('isGeminiQuotaError: positive quota/usage-limit fixtures', () => {
  const positives = [
    new Error('RESOURCE_EXHAUSTED: You have exhausted your weekly quota'),
    { code: 'GEMINI_FAILED', message: 'Quota exceeded for quota metric gemini-requests' },
    { message: 'Rate limit exceeded, retry after 60s' },
    { message: 'Weekly limit reached for Gemini Models' },
    { message: '5-hour limit reached. Try again later.' },
    { message: '5h limit reached' },
    { message: 'You have reached your usage limit' },
    { message: 'HTTP 429 Too Many Requests' },
    { message: '额度已用完，请稍后再试' },
    { message: '周额度不足' },
    { message: '已达到上限' },
    { code: 'RESOURCE_EXHAUSTED' },
    { code: 'GEMINI_QUOTA_EXHAUSTED' },
    { quotaExhausted: true, message: 'whatever' },
    { error: 'out of credits' },
    'quota exhausted',
  ]
  for (const p of positives) assert.equal(isGeminiQuotaError(p), true, 'expected quota error for ' + JSON.stringify(p))
  const negatives = [
    null, undefined, '', new Error(''),
    new Error('Gemini 调用失败，请稍后重试'),
    new Error('Gemini 响应超时，请稍后重试'),
    { code: 'RELAY_BUSY', message: 'Gemini 正忙，排队中。', retryable: true },
    { code: 'RELAY_BUSY', message: 'quota rate limit 429', retryable: true },
    { code: 'GEMINI_BUSY_TIMEOUT', message: 'Gemini 通道持续被占用，排队超时。' },
    { code: 'ABORTED', message: '已取消。', name: 'AbortError' },
    { code: 'TIMEOUT', message: 'Gemini 响应超时。', name: 'TimeoutError' },
    new Error('another agy turn is running'),
    new Error('Gemini 上一轮还没结束'),
    new Error('connection reset by peer'),
    new Error('Gemini 未返回文字答复。'),
    new Error('找不到 Python，无法启动 Gemini 通道。'),
    new Error('context window limit reached'),
    new Error('maximum output tokens: limit reached'),
    new Error('retries exhausted'),
    new Error('invalid api key'),
  ]
  for (const n of negatives) assert.equal(isGeminiQuotaError(n), false, 'expected NON-quota error for ' + JSON.stringify(n))
})

test('quota probe: success cache TTL, cached flag, force refresh, failure short cache, errors never leak stderr/path', async () => {
  let now = 1_000_000
  let mode = 'ok'
  let calls = 0
  const probe = createGeminiQuotaProbe({
    now: () => now,
    env: { DSH_AGY_BIN: '/fake/agy' },
    runCli: async ({ bin, args, timeoutMs, env }) => {
      calls += 1
      assert.equal(bin, '/fake/agy')
      assert.deepEqual(args, ['usage', '--json'])
      assert.equal(timeoutMs, DEFAULT_QUOTA_TIMEOUT_MS)
      assert.equal(env.GEMINI_API_KEY, undefined, 'credential env must not be forwarded to agy')
      if (mode === 'ok') return JSON.stringify(usageEnvelope({ weekly: 0.2, five: 0.3 }))
      if (mode === 'exhausted') return JSON.stringify(usageEnvelope({ weekly: 0, five: 0.6 }))
      if (mode === 'throw-stderr') throw Object.assign(new Error('spawn failed: C:\\secret\\agy.exe stderr SECRET_TOKEN_123'), { code: 'failed', stderr: 'Bearer SECRET_TOKEN_123' })
      if (mode === 'garbage') return 'garbage SECRET_TOKEN_123'
      if (mode === 'not_found') throw Object.assign(new Error('nope'), { code: 'not_found' })
      if (mode === 'timeout') throw Object.assign(new Error('timeout'), { code: 'timeout' })
      return ''
    },
  })
  const a = await probe.getQuota()
  assert.equal(a.available, true)
  assert.equal(a.weeklyRemaining, 0.2)
  assert.equal(a.fiveHourRemaining, 0.3)
  assert.equal(a.exhausted, false)
  assert.equal(a.cached, false)
  assert.equal(a.ok, true)
  assert.equal(calls, 1)
  assert.equal(DEFAULT_QUOTA_TTL_MS, 150_000)
  assert.equal(DEFAULT_QUOTA_FAIL_TTL_MS, 20_000)

  now += DEFAULT_QUOTA_TTL_MS - 1
  const b = await probe.getQuota()
  assert.equal(b.cached, true)
  assert.equal(b.fetchedAt, a.fetchedAt)
  assert.equal(calls, 1)
  now += 1
  const c = await probe.getQuota()
  assert.equal(c.cached, false)
  assert.equal(calls, 2)
  assert.equal(c.fetchedAt, new Date(now).toISOString())
  mode = 'exhausted'
  const d = await probe.getQuota({ force: true })
  assert.equal(d.exhausted, true)
  assert.equal(d.weeklyRemaining, 0)
  assert.equal(calls, 3)

  // failure: available:false, fixed error code, short cache, no raw stderr/path in the result.
  mode = 'throw-stderr'
  now += 10
  const e = await probe.getQuota({ force: true })
  assert.equal(e.available, false)
  assert.equal(e.exhausted, false)
  assert.equal(e.error, 'failed')
  assert.equal(JSON.stringify(e).includes('SECRET_TOKEN_123'), false)
  assert.equal(JSON.stringify(e).includes('secret'), false)
  assert.equal(calls, 4)
  now += DEFAULT_QUOTA_FAIL_TTL_MS - 1
  const f = await probe.getQuota()
  assert.equal(f.available, false)
  assert.equal(f.cached, true)
  assert.equal(calls, 4, 'failure is cached briefly (no respawn on every poll)')
  now += 1
  mode = 'garbage'
  const g = await probe.getQuota()
  assert.equal(g.available, false)
  assert.equal(g.error, 'invalid_output')
  assert.equal(JSON.stringify(g).includes('SECRET_TOKEN_123'), false)
  assert.equal(calls, 5)
  mode = 'not_found'
  assert.equal((await probe.getQuota({ force: true })).error, 'not_found')
  mode = 'timeout'
  assert.equal((await probe.getQuota({ force: true })).error, 'timeout')
})

test('quota probe: concurrent calls share one in-flight read; a throwing probe never rejects', async () => {
  let calls = 0
  let release
  const gate = new Promise(resolve => { release = resolve })
  const probe = createGeminiQuotaProbe({
    now: () => 5000,
    runCli: async () => {
      calls += 1
      await gate
      return JSON.stringify(usageEnvelope({ weekly: 0.5, five: 0.5 }))
    },
  })
  const p1 = probe.getQuota()
  const p2 = probe.getQuota()
  release()
  const [r1, r2] = await Promise.all([p1, p2])
  assert.equal(calls, 1)
  assert.equal(r1.available, true)
  assert.equal(r2.available, true)
  // A second concurrent pair after cache expiry still dedupes.
  const bad = createGeminiQuotaProbe({ runCli: async () => { throw new Error('boom') } })
  const r = await bad.getQuota()
  assert.equal(r.available, false)
  assert.equal(r.ok, true)
})

test('quota spawn/env helpers: DSH_AGY_BIN override, default LOCALAPPDATA path, credential env stripped', () => {
  const oldPlatform = Object.getOwnPropertyDescriptor(process, 'platform')
  const env = {
    LOCALAPPDATA: 'C:\\Users\\x\\AppData\\Local',
    DSH_AGY_BIN: ' D:\\tools\\agy.exe ',
    GEMINI_API_KEY: 'secret-key', GOOGLE_APPLICATION_CREDENTIALS: 'C:\\creds.json',
    HTTPS_PROXY: 'http://127.0.0.1:7890', PATH: 'C:\\Windows', AGY_LOG: '1',
  }
  assert.equal(resolveAgyBin(env), 'D:\\tools\\agy.exe')
  assert.equal(resolveAgyBin({ ...env, DSH_AGY_BIN: '' }).endsWith(path.join('agy', 'bin', 'agy.exe')), true)
  const safe = buildQuotaEnv(env)
  assert.equal(safe.GEMINI_API_KEY, undefined)
  assert.equal(safe.GOOGLE_APPLICATION_CREDENTIALS, undefined)
  assert.equal(safe.HTTPS_PROXY, 'http://127.0.0.1:7890')
  assert.equal(safe.AGY_LOG, '1')
  assert.equal(safe.PATH, 'C:\\Windows')
  void oldPlatform
})

function fakeSpawn(stdoutText, closeCode = 0, stderrText = '') {
  const calls = []
  const spawn = (python, args, opts) => {
    calls.push({ python, args: [...args], opts })
    const child = new EventEmitter()
    child.pid = 5151
    child.stdout = new EventEmitter()
    child.stderr = new EventEmitter()
    child.stdin = {
      on() {},
      end() {
        setImmediate(() => {
          if (stderrText) child.stderr.emit('data', Buffer.from(stderrText))
          if (stdoutText) child.stdout.emit('data', Buffer.from(stdoutText))
          child.emit('close', closeCode, null)
        })
      },
    }
    return child
  }
  return { calls, spawn }
}

test('Gemini adapter classifies explicit quota errors (controlled message, quotaExhausted, no raw detail) and keeps busy/generic/timeout unchanged', async (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-handoff-adapter-'))
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }))
  const run = async (stdout, code = 1, stderr = '') => {
    const fake = fakeSpawn(stdout, code, stderr)
    const adapter = createGeminiAdapter({ relayPath: 'relay.py', pythonCandidates: () => ['fake-python'], spawn: fake.spawn })
    try {
      await adapter.call({ callerKey: 'ec-group-g-1', cwd, prompt: 'hi', signal: new AbortController().signal, timeoutMs: 5000 })
      return { ok: true }
    } catch (err) {
      return { ok: false, err }
    }
  }
  const quota = await run(JSON.stringify({ status: 'ERROR', code: 'failed', error: 'RESOURCE_EXHAUSTED: quota exhausted, token=SECRET123' }))
  assert.equal(quota.ok, false)
  assert.equal(quota.err.code, 'GEMINI_QUOTA_EXHAUSTED')
  assert.equal(quota.err.quotaExhausted, true)
  assert.equal(quota.err.message.includes('SECRET123'), false)
  // quota text that only appears on stderr (agy exited without a result event) is still classified, not leaked.
  const quotaStderr = await run('', 1, 'FATAL: weekly limit reached for this account SECRET_STDERR')
  assert.equal(quotaStderr.err.quotaExhausted, true)
  assert.equal(quotaStderr.err.message.includes('SECRET_STDERR'), false)
  // Generic failure keeps GEMINI_FAILED + the old sanitized generic message.
  const generic = await run(JSON.stringify({ status: 'ERROR', code: 'failed', error: 'weird internal failure' }))
  assert.equal(generic.err.code, 'GEMINI_FAILED')
  assert.equal(generic.err.message, 'Gemini 调用失败，请稍后重试')
  assert.equal(generic.err.quotaExhausted, undefined)
  // Busy stays RELAY_BUSY/retryable (never misclassified as quota even with "limit" words).
  const busy = await run(JSON.stringify({ status: 'ERROR', code: 'busy', error: 'another agy turn is running; rate limit 429' }))
  assert.equal(busy.err.code, 'RELAY_BUSY')
  assert.equal(busy.err.retryable, true)
  assert.equal(busy.err.quotaExhausted, undefined)
  // Cancelled stays ABORTED.
  const cancelled = await run(JSON.stringify({ status: 'CANCELLED', code: 'cancelled', error: 'cancelled by caller' }), 130)
  assert.equal(cancelled.err.name, 'AbortError')
  // Relay timeout payload keeps generic failed (the relay owns its timeout text).
  const timedOut = await run(JSON.stringify({ status: 'ERROR', code: 'timeout', error: 'agy timed out after 5s' }), 3)
  assert.equal(timedOut.err.code, 'GEMINI_FAILED')
  assert.equal(timedOut.err.message, 'Gemini 响应超时，请稍后重试')
})
