import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  CODEX_ERROR_MESSAGES,
  CODEX_PANEL_MAX_TURNS,
  createCodexPanelHost,
  createCodexPanelResource,
  defaultCodexBridgeDir,
} from '../codex-panel-host.js'
import {
  CODEX_PROGRESS_STATUS_MAP,
  DM_DEFAULT_DISPLAY_NAMES,
  DM_PROGRESS_EMPLOYEES,
  DM_PROGRESS_MAX_TURNS,
  DM_PROGRESS_TTL_MS,
  createDmProgressService,
  extractCodexDmTurns,
} from '../group-dm-progress.js'
import { createGroupStore } from '../group-store.js'

const PORT = 52880
const HOST = `127.0.0.1:${PORT}`
const ORIGIN = `http://${HOST}`
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
// Poll sleeps are unref'd so a failed assertion can never keep the test
// process alive through a leftover background poll loop.
const pollDelay = (ms) => new Promise((resolve) => {
  const timer = setTimeout(resolve, ms)
  timer.unref?.()
})

function fakeReq(method, url, headers = {}, body = '') {
  return { method, url, headers: new Headers(headers), async text() { return body } }
}

async function rejectsWith(promise, status, code, message) {
  await assert.rejects(promise, (err) => {
    assert.equal(err.status, status)
    assert.equal(err.code, code)
    if (message !== undefined) assert.equal(err.message, message)
    return true
  })
}

/**
 * Fully injected test harness: no real codex CLI process, no network, a temp
 * state file and a temp working directory. `resultFor(args, jobId)` decides the
 * captured job result; mutating `h.jobs.get(id).result` lets a test complete a
 * turn after it was already accepted.
 */
function createHarness(t, { resultFor = null, waitDelayMs = 2 } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'codex-panel-host-test-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  const work = path.join(root, 'work')
  fs.mkdirSync(work, { recursive: true })
  const stateFile = path.join(root, 'codex-bridge', 'codex-panel-dm.json')
  const h = {
    root,
    work,
    stateFile,
    clock: Date.parse('2026-12-21T02:00:00.000Z'), // Monday 10:00 Beijing -> DeepSeek peak
    calls: { start: [], wait: [], cancel: [], models: [], quota: [], cwd: [], status: [] },
    jobs: new Map(),
    seq: 0,
    missingAnchors: new Set(),
    resultFor: resultFor || ((args) => ({
      status: 'completed',
      final_text: 'ChatGPT 回答：' + args.prompt,
      usage: { input_tokens: 12, cached_input_tokens: 3, output_tokens: 7, reasoning_output_tokens: 2 },
      session_id: args.session_id || 'thread-1',
    })),
    modelsResult: {
      ok: true,
      cached: false,
      models: [
        { slug: 'gpt-5-codex', display_name: 'GPT-5 Codex', default_reasoning_level: 'medium', supported_reasoning_levels: ['low', 'medium', 'high'], secret_field: 'must-not-leak' },
      ],
    },
    quotaResult: {
      ok: true,
      label: 'ChatGPT',
      source: 'app-server',
      stale: false,
      fetchedAt: '2026-12-21T02:00:00.000Z',
      planType: 'plus',
      ordinaryUsageAllowed: true,
      spendControlReached: false,
      rateLimitReachedType: null,
      fiveH: { usedPct: 2, remainingPct: 98, windowMinutes: 300, resetsAt: '2026-12-21T07:00:00.000Z' },
      weekly: { usedPct: 10, remainingPct: 90, windowMinutes: 10080, resetsAt: '2026-12-28T00:00:00.000Z' },
      credits: { hasCredits: false, unlimited: false, balance: '0' },
      cached: false,
      accountId: 'acct-secret',
      raw_error: 'C:\\secret\\stderr',
    },
    statusResult: { version: 'codex-cli 9.9.9', logged_in: true },
  }
  h.startCodexJob = async (args) => {
    h.calls.start.push(args)
    const jobId = 'job-' + (++h.seq)
    h.jobs.set(jobId, { args, jobId, result: h.resultFor(args, jobId) })
    return { job_id: jobId, status: 'running', session_id: args.session_id || null }
  }
  h.waitCodexJob = async (jobId, sliceSeconds) => {
    h.calls.wait.push({ jobId, sliceSeconds })
    if (waitDelayMs > 0) await pollDelay(waitDelayMs)
    const job = h.jobs.get(jobId)
    return { job_id: jobId, ...((job && job.result) || { status: 'running' }) }
  }
  h.cancelCodexJob = async (jobId) => {
    h.calls.cancel.push(jobId)
    const job = h.jobs.get(jobId)
    if (job) job.result = { status: 'cancelled', error: 'cancelled by caller' }
    return { job_id: jobId, status: 'cancelled' }
  }
  h.listCodexModels = async (opts) => {
    h.calls.models.push(opts)
    if (typeof h.modelsResult === 'function') return h.modelsResult(opts)
    return h.modelsResult
  }
  h.quotaProbe = {
    getQuota: async (opts) => {
      h.calls.quota.push(opts)
      if (typeof h.quotaResult === 'function') return h.quotaResult(opts)
      return h.quotaResult
    },
  }
  h.getCodexStatus = async () => {
    h.calls.status.push(Date.now())
    if (typeof h.statusResult === 'function') return h.statusResult()
    return h.statusResult
  }
  h.resolveCwdForSession = async (anchor) => {
    h.calls.cwd.push(anchor)
    return h.missingAnchors.has(anchor) ? null : h.work
  }
  h.makeHost = (extra = {}) => createCodexPanelHost({
    bridgeDir: path.join(root, 'codex-bridge'),
    stateFile,
    startCodexJob: h.startCodexJob,
    waitCodexJob: h.waitCodexJob,
    cancelCodexJob: h.cancelCodexJob,
    listCodexModels: h.listCodexModels,
    getCodexStatus: h.getCodexStatus,
    quotaProbe: h.quotaProbe,
    resolveCwdForSession: h.resolveCwdForSession,
    now: () => h.clock,
    pollSliceMs: 5,
    timeoutMs: 60000,
    statusWaitMs: 300,
    ...extra,
  })
  h.waitIdle = async (host, timeoutMs = 3000) => {
    const until = Date.now() + timeoutMs
    while (Date.now() < until) {
      if (host._activeCount() === 0) return
      await delay(2)
    }
    throw new Error('host did not become idle in time')
  }
  return h
}

// ---------------------------------------------------------------------------
// Host: send / binding / prefs / persistence
// ---------------------------------------------------------------------------

test('codex host: send returns accepted, completes in background, updates binding/prefs/usage/reply (no BOM, redacted state)', async (t) => {
  const h = createHarness(t)
  const host = h.makeHost()
  const sent = await host.send({
    dsh_session_id: 'S-one',
    text: '帮我实现 X',
    model: 'gpt-5-codex',
    effort: 'high',
    sandbox: 'workspace-write',
    cwd: 'C:\\evil\\client-cwd', // must be ignored: Host resolver is authoritative
  })
  assert.equal(sent.ok, true)
  assert.equal(sent.accepted, true)
  assert.equal(typeof sent.turn_id, 'string')
  assert.ok(sent.turn_id.length > 0)

  assert.equal(h.calls.start.length, 1)
  const args = h.calls.start[0]
  assert.equal(args.prompt, '帮我实现 X')
  assert.equal(args.cwd, h.work, 'Host resolveCwdForSession wins over client cwd')
  assert.equal(args.sandbox, 'workspace-write')
  assert.equal(args.model, 'gpt-5-codex')
  assert.equal(args.effort, 'high')
  assert.equal(args.session_id, null, 'first thread has no binding yet')
  assert.equal(args.timeout_seconds, 60, 'timeoutMs converted to seconds')
  assert.equal(args.wait_seconds, 0)
  assert.ok(h.calls.cwd.includes('S-one'))
  assert.ok(h.calls.wait.length >= 1)
  assert.ok(h.calls.wait[0].sliceSeconds > 0 && h.calls.wait[0].sliceSeconds <= 0.006, 'poll slice passed in seconds')

  await h.waitIdle(host)
  const snap = await host.snapshot('S-one')
  assert.equal(snap.ok, true)
  assert.equal(snap.dsh_session_id, 'S-one')
  assert.equal(snap.bound, true)
  assert.equal(snap.session_id, 'thread-1')
  assert.equal(snap.running, false)
  assert.equal(snap.active_turn_id, null)
  assert.equal(snap.turns.length, 1)
  const turn = snap.turns[0]
  assert.equal(turn.id, sent.turn_id)
  assert.equal(turn.user_text, '帮我实现 X')
  assert.equal(turn.reply_text, 'ChatGPT 回答：帮我实现 X')
  assert.equal(turn.status, 'completed')
  assert.equal(turn.error, null)
  assert.equal(turn.model, 'gpt-5-codex')
  assert.equal(turn.effort, 'high')
  assert.equal(turn.sandbox, 'workspace-write')
  assert.equal(turn.job_id, 'job-1')
  assert.ok(turn.created_at && turn.finished_at)
  assert.deepEqual(turn.usage, { input_tokens: 12, cached_input_tokens: 3, output_tokens: 7, reasoning_output_tokens: 2 })
  assert.deepEqual(Object.keys(turn).sort(), [
    'created_at', 'effort', 'error', 'finished_at', 'id', 'job_id', 'model', 'reply_text',
    'sandbox', 'status', 'usage', 'user_text',
  ])
  assert.equal(snap.model, 'gpt-5-codex')
  assert.equal(snap.effort, 'high')
  assert.equal(snap.sandbox, 'workspace-write')
  assert.ok(typeof snap.updated_at === 'string' && snap.updated_at.length > 0)
  assert.equal(snap.codex_available, true)
  assert.equal(snap.codex_logged_in, true)

  // On-disk state: version 1, dm:<anchor> keys only, redacted fields, no BOM.
  const bytes = fs.readFileSync(h.stateFile)
  assert.notDeepEqual([...bytes.subarray(0, 3)], [0xEF, 0xBB, 0xBF], 'state file must not start with a UTF-8 BOM')
  const disk = JSON.parse(bytes.toString('utf8'))
  assert.equal(disk.version, 1)
  assert.deepEqual(Object.keys(disk.bindings), ['dm:S-one'])
  assert.equal(disk.bindings['dm:S-one'].codex_session_id, 'thread-1')
  assert.ok(typeof disk.bindings['dm:S-one'].updated_at === 'string')
  assert.deepEqual(disk.prefs['dm:S-one'], { model: 'gpt-5-codex', effort: 'high', sandbox: 'workspace-write' })
  assert.equal(disk.turns['dm:S-one'].length, 1)
  assert.equal(disk.turns['dm:S-one'][0].status, 'completed')
  assert.equal(JSON.stringify(disk).includes(h.work.replace(/\\/g, '\\\\')), false, 'cwd is not persisted')
  assert.deepEqual(Object.keys(disk).sort(), ['bindings', 'prefs', 'turns', 'version'])

  // A different anchor has its own isolated binding/state.
  const other = await host.snapshot('S-other')
  assert.equal(other.bound, false)
  assert.equal(other.session_id, null)
  assert.deepEqual(other.turns, [])
  assert.equal(other.sandbox, 'workspace-write', 'default sandbox')
  assert.equal(other.model, 'gpt-6.3-astra', 'unset model displays the gpt-6.3-astra default')
  assert.equal(other.effort, null)
})

test('codex host: second send resumes the bound thread; reset clears only the binding and keeps history/prefs', async (t) => {
  const h = createHarness(t)
  const host = h.makeHost()
  const first = await host.send({ dsh_session_id: 'S-resume', text: '第一问', model: 'gpt-5-codex', effort: 'xhigh', sandbox: 'read-only' })
  await h.waitIdle(host)
  const second = await host.send({ dsh_session_id: 'S-resume', text: '第二问' })
  await h.waitIdle(host)
  assert.equal(h.calls.start.length, 2)
  assert.equal(h.calls.start[0].session_id, null)
  assert.equal(h.calls.start[1].session_id, 'thread-1', 'resume passes the stored thread as session_id')
  assert.equal(h.calls.start[1].model, 'gpt-5-codex', 'omitted model falls back to stored prefs')
  assert.equal(h.calls.start[1].effort, 'xhigh')
  assert.equal(h.calls.start[1].sandbox, 'read-only')
  let snap = await host.snapshot('S-resume')
  assert.deepEqual(snap.turns.map((x) => x.id), [first.turn_id, second.turn_id], 'old -> new order')
  assert.equal(snap.bound, true)
  assert.equal(snap.session_id, 'thread-1')

  const reset = await host.reset({ dsh_session_id: 'S-resume' })
  assert.deepEqual(reset, { ok: true, reset: true })
  snap = await host.snapshot('S-resume')
  assert.equal(snap.bound, false)
  assert.equal(snap.session_id, null)
  assert.equal(snap.updated_at, null)
  assert.equal(snap.turns.length, 2, 'reset keeps turn history')
  assert.equal(snap.model, 'gpt-5-codex', 'reset keeps prefs')
  assert.equal(snap.effort, 'xhigh')
  assert.equal(snap.sandbox, 'read-only')
  const disk = JSON.parse(fs.readFileSync(h.stateFile, 'utf8'))
  assert.equal('dm:S-resume' in disk.bindings, false)
  assert.equal(disk.turns['dm:S-resume'].length, 2)

  const third = await host.send({ dsh_session_id: 'S-resume', text: '新对话' })
  await h.waitIdle(host)
  assert.equal(h.calls.start.length, 3)
  assert.equal(h.calls.start[2].session_id, null, 'after reset a fresh thread is started without the old session_id')
  snap = await host.snapshot('S-resume')
  assert.equal(snap.session_id, 'thread-1', 'new thread returned by the runner is bound again')
  assert.equal(snap.turns.length, 3)
  assert.equal(snap.turns[2].id, third.turn_id)

  // Reset on an unbound anchor is still a no-op success; resetting one anchor
  // never touches another anchor's binding.
  const noop = await host.reset({ dsh_session_id: 'S-unbound' })
  assert.deepEqual(noop, { ok: true, reset: true })
  assert.equal((await host.snapshot('S-resume')).bound, true)
})

// ---------------------------------------------------------------------------
// Host: single in-flight turn, busy, cancel
// ---------------------------------------------------------------------------

test('codex host: one in-flight turn per anchor (409 CODEX_BUSY), cancel marks cancelled and releases the anchor', async (t) => {
  const h = createHarness(t, { resultFor: () => ({ status: 'running' }) })
  const host = h.makeHost()

  await rejectsWith(host.cancel({ dsh_session_id: 'S-live' }), 409, 'NO_ACTIVE_TURN', CODEX_ERROR_MESSAGES.NO_ACTIVE_TURN)

  const sent = await host.send({ dsh_session_id: 'S-live', text: '长任务' })
  const running = await host.snapshot('S-live')
  assert.equal(running.running, true)
  assert.equal(running.active_turn_id, sent.turn_id)
  assert.equal(running.turns[0].status, 'running')
  assert.equal(running.turns[0].job_id, 'job-1')
  assert.equal(running.turns[0].finished_at, null)
  assert.equal(running.turns[0].usage, null)
  assert.equal(running.turns[0].error, null)

  // A second send, and a reset, are refused while the turn is active.
  await rejectsWith(host.send({ dsh_session_id: 'S-live', text: '第二条' }), 409, 'CODEX_BUSY', CODEX_ERROR_MESSAGES.BUSY)
  await rejectsWith(host.reset({ dsh_session_id: 'S-live' }), 409, 'CODEX_BUSY', CODEX_ERROR_MESSAGES.BUSY)
  assert.equal(h.calls.start.length, 1, 'busy send never starts a second job')

  // Another anchor is independent and can run while S-live is busy.
  const parallel = await host.send({ dsh_session_id: 'S-parallel', text: '另一个会话' })
  assert.equal(parallel.accepted, true)
  const pjob = h.jobs.get('job-2')
  pjob.result = { status: 'completed', final_text: '并行完成', usage: null, session_id: 'thread-p' }
  await delay(20)
  const psnap = await host.snapshot('S-parallel')
  assert.equal(psnap.running, false)
  assert.equal(psnap.turns[0].status, 'completed')

  // Cancel the original turn.
  const cancelled = await host.cancel({ dsh_session_id: 'S-live' })
  assert.deepEqual(cancelled, { ok: true, cancelled: true })
  assert.deepEqual(h.calls.cancel, ['job-1'])
  const snap = await host.snapshot('S-live')
  assert.equal(snap.running, false)
  assert.equal(snap.active_turn_id, null)
  const turn = snap.turns.find((x) => x.id === sent.turn_id)
  assert.equal(turn.status, 'cancelled')
  assert.equal(turn.error, '已取消。')
  assert.equal(turn.reply_text, '')
  assert.ok(typeof turn.finished_at === 'string')
  await h.waitIdle(host)

  // After cancellation the anchor accepts a new turn again.
  h.resultFor = () => ({ status: 'completed', final_text: '取消后继续', usage: null, session_id: 'thread-after-cancel' })
  const again = await host.send({ dsh_session_id: 'S-live', text: '继续' })
  await h.waitIdle(host)
  const after = await host.snapshot('S-live')
  const againTurn = after.turns.find((x) => x.id === again.turn_id)
  assert.equal(againTurn.status, 'completed')
  assert.equal(againTurn.reply_text, '取消后继续')
  assert.equal(after.session_id, 'thread-after-cancel')
  // Cancel raced after the job ended -> controlled 409, not a fake success.
  await rejectsWith(host.cancel({ dsh_session_id: 'S-live' }), 409, 'NO_ACTIVE_TURN', CODEX_ERROR_MESSAGES.NO_ACTIVE_TURN)
})

// ---------------------------------------------------------------------------
// Host: failure redaction
// ---------------------------------------------------------------------------

test('codex host: failure errors are fixed redacted messages (stderr/token/path never leak)', async (t) => {
  const leaks = ['C:\\Users\\alice\\secret', 'sk-live-TOKEN123456', 'Bearer eyJsecretValue', 'stderr raw dump', 'accountId=acct-123', 'D:\\private\\workspace']
  const noisy = leaks.join(' | ')
  const cases = [
    { error: noisy, expected: CODEX_ERROR_MESSAGES.FAILED },
    { error: 'Error: not logged in. Run codex login. ' + noisy, expected: CODEX_ERROR_MESSAGES.LOGIN },
    { error: 'timed out after 3600s ' + noisy, expected: CODEX_ERROR_MESSAGES.TIMEOUT },
  ]
  for (let i = 0; i < cases.length; i++) {
    const anchor = `S-fail-${i}`
    const h = createHarness(t, { resultFor: () => ({ status: 'failed', error: cases[i].error, session_id: `thread-fail-${i}` }) })
    const host = h.makeHost()
    await host.send({ dsh_session_id: anchor, text: '失败测试' })
    await h.waitIdle(host)
    const snap = await host.snapshot(anchor)
    const turn = snap.turns[0]
    assert.equal(turn.status, 'failed')
    assert.equal(turn.error, cases[i].expected)
    assert.equal(turn.reply_text, '')
    assert.equal(h.calls.start.length, 1)
    const exposed = JSON.stringify({ snap, diag: host.getDiagFlags({ probe: false }), quota: await host.quota() })
    for (const leak of leaks) assert.equal(exposed.includes(leak), false, 'leaked: ' + leak)
    assert.equal(exposed.includes('eyJsecretValue'), false)
  }
  // A "completed" job without any answer text is not reported as success.
  {
    const h = createHarness(t, { resultFor: () => ({ status: 'completed', final_text: '   ', usage: null, session_id: 'thread-empty' }) })
    const host = h.makeHost()
    await host.send({ dsh_session_id: 'S-empty-reply', text: '空回复' })
    await h.waitIdle(host)
    const snap = await host.snapshot('S-empty-reply')
    assert.equal(snap.turns[0].status, 'failed')
    assert.equal(snap.turns[0].error, CODEX_ERROR_MESSAGES.FAILED)
    assert.equal(snap.turns[0].reply_text, '')
  }
  // A runner exception while polling becomes the generic fixed error.
  {
    const h = createHarness(t)
    h.waitCodexJob = async () => { throw new Error('stderr C:\\secret\\token sk-leak123456789') }
    const host = h.makeHost()
    await host.send({ dsh_session_id: 'S-poll-throw', text: '轮询异常' })
    await h.waitIdle(host)
    const snap = await host.snapshot('S-poll-throw')
    assert.equal(snap.turns[0].status, 'failed')
    assert.equal(snap.turns[0].error, CODEX_ERROR_MESSAGES.FAILED)
    assert.equal(JSON.stringify(snap).includes('sk-leak'), false)
  }
})

test('codex host: own timeout marks the turn failed with the fixed timeout message and cancels the job', async (t) => {
  const h = createHarness(t, { resultFor: () => ({ status: 'running' }) })
  const host = h.makeHost({ timeoutMs: 25, pollSliceMs: 5 })
  await host.send({ dsh_session_id: 'S-timeout', text: '一直不结束' })
  await h.waitIdle(host, 2000)
  const snap = await host.snapshot('S-timeout')
  assert.equal(snap.turns[0].status, 'failed')
  assert.equal(snap.turns[0].error, CODEX_ERROR_MESSAGES.TIMEOUT)
  assert.equal(snap.running, false)
  await delay(20)
  assert.ok(h.calls.cancel.includes('job-1'), 'timed-out job is asked to cancel')
})

// ---------------------------------------------------------------------------
// Host: restart recovery
// ---------------------------------------------------------------------------

test('codex host: restart recovery marks an on-disk running turn as failed and persists it', async (t) => {
  const h = createHarness(t)
  const stale = {
    version: 1,
    bindings: { 'dm:S-crash': { codex_session_id: 'thread-old', updated_at: '2026-12-21T01:00:00.000Z' } },
    prefs: { 'dm:S-crash': { model: 'gpt-5-codex', effort: 'high', sandbox: 'read-only' } },
    turns: {
      'dm:S-crash': [
        {
          id: 'ct-old-done', user_text: '旧完成', reply_text: '旧回复', status: 'completed',
          created_at: '2026-12-21T00:50:00.000Z', finished_at: '2026-12-21T00:50:05.000Z', usage: null, error: null,
          model: 'gpt-5-codex', effort: 'high', sandbox: 'read-only', job_id: 'job-old-done',
        },
        {
          id: 'ct-old-running', user_text: '中断的任务', reply_text: '', status: 'running',
          created_at: '2026-12-21T01:00:00.000Z', finished_at: null, usage: null, error: null,
          model: 'gpt-5-codex', effort: 'high', sandbox: 'read-only', job_id: 'job-old-running',
        },
      ],
      'dm:S-other': [
        { id: 'ct-other-running', user_text: '另一会话', reply_text: '', status: 'running', created_at: '2026-12-21T01:00:00.000Z', finished_at: null, usage: null, error: null, model: null, effort: null, sandbox: 'workspace-write', job_id: 'job-other' },
      ],
    },
  }
  fs.mkdirSync(path.dirname(h.stateFile), { recursive: true })
  fs.writeFileSync(h.stateFile, JSON.stringify(stale), 'utf8')
  const host = h.makeHost()
  const onDiskRightAfterCreate = JSON.parse(fs.readFileSync(h.stateFile, 'utf8'))
  assert.equal(onDiskRightAfterCreate.turns['dm:S-crash'][1].status, 'failed', 'startup recovery rewrites the state file')
  assert.equal(onDiskRightAfterCreate.turns['dm:S-crash'][1].error, '任务中断，请重试。')
  const snap = await host.snapshot('S-crash')
  assert.equal(snap.running, false)
  assert.equal(snap.bound, true)
  assert.equal(snap.session_id, 'thread-old')
  assert.equal(snap.model, 'gpt-5-codex')
  assert.equal(snap.effort, 'high')
  assert.equal(snap.sandbox, 'read-only')
  assert.equal(snap.turns.length, 2)
  const done = snap.turns.find((x) => x.id === 'ct-old-done')
  const failed = snap.turns.find((x) => x.id === 'ct-old-running')
  assert.equal(done.status, 'completed')
  assert.equal(done.reply_text, '旧回复')
  assert.equal(failed.status, 'failed')
  assert.equal(failed.error, '任务中断，请重试。')
  assert.ok(typeof failed.finished_at === 'string')
  const other = await host.snapshot('S-other')
  assert.equal(other.turns[0].status, 'failed')
  assert.equal(other.turns[0].error, '任务中断，请重试。')
  const persisted = JSON.parse(fs.readFileSync(h.stateFile, 'utf8'))
  assert.equal(persisted.turns['dm:S-crash'][1].status, 'failed')
  assert.equal(persisted.turns['dm:S-other'][0].status, 'failed')
  assert.equal(persisted.bindings['dm:S-crash'].codex_session_id, 'thread-old', 'binding stays resumable after recovery')
})

// ---------------------------------------------------------------------------
// Host: models + quota
// ---------------------------------------------------------------------------

test('codex host: models passthrough/sanitized with cached fallback; quota combines availability, peak state and suggestion', async (t) => {
  const h = createHarness(t)
  const host = h.makeHost()

  // Snapshot status comes from the injected status probe.
  const snap = await host.snapshot('S-models')
  assert.equal(snap.codex_available, true)
  assert.equal(snap.codex_logged_in, true)
  assert.equal(h.calls.status.length, 1)

  // models(): whitelist fields, pass forceRefresh, never leak unknown fields.
  const listed = await host.models()
  assert.deepEqual(h.calls.models[0], { forceRefresh: false })
  assert.equal(listed.ok, true)
  assert.equal(listed.cached, false)
  assert.equal(listed.models.length, 1)
  assert.deepEqual(listed.models[0], {
    slug: 'gpt-5-codex',
    display_name: 'GPT-5 Codex',
    default_reasoning_level: 'medium',
    supported_reasoning_levels: ['low', 'medium', 'high'],
  })
  assert.equal(JSON.stringify(listed).includes('must-not-leak'), false)
  await host.models({ forceRefresh: true })
  assert.deepEqual(h.calls.models[1], { forceRefresh: true })

  // Failure keeps the old in-memory list; a hard throw is also contained.
  h.modelsResult = { ok: false, cached: false, models: [], error: 'C:\\secret\\stderr' }
  const fallback = await host.models()
  assert.equal(fallback.ok, false)
  assert.equal(fallback.models.length, 1)
  assert.equal(fallback.models[0].slug, 'gpt-5-codex')
  assert.equal(fallback.cached, true)
  assert.equal(JSON.stringify(fallback).includes('stderr'), false)
  h.modelsResult = () => { throw new Error('C:\\secret\\models-failed') }
  const thrown = await host.models()
  assert.equal(thrown.ok, false)
  assert.equal(thrown.models[0].slug, 'gpt-5-codex')
  h.modelsResult = { ok: true, cached: true, models: [{ slug: 'gpt-5.1-codex-max', display_name: 'GPT-5.1 Codex Max', default_reasoning_level: 'high', supported_reasoning_levels: ['high', 'xhigh'] }] }
  const replaced = await host.models()
  assert.equal(replaced.models[0].slug, 'gpt-5.1-codex-max')
  assert.equal(replaced.cached, true)

  // quota(): Monday 10:00 Beijing -> DeepSeek peak; ChatGPT 5h 98% / weekly 90% -> codex suggestion.
  const q = await host.quota()
  assert.equal(q.ok, true)
  assert.equal(q.available, true)
  assert.ok(q.availableReason.includes('ChatGPT'))
  assert.ok(q.availableReason.includes('98'))
  assert.equal(q.quota.ok, true)
  assert.equal(q.quota.fiveH.remainingPct, 98)
  assert.equal(q.quota.weekly.remainingPct, 90)
  assert.equal(q.quota.planType, 'plus')
  assert.equal(q.quota.ordinaryUsageAllowed, true)
  assert.equal(JSON.stringify(q).includes('acct-secret'), false, 'accountId is stripped')
  assert.equal(JSON.stringify(q).includes('raw_error'), false, 'unknown quota fields are stripped')
  assert.equal(q.peak.isPeak, true)
  assert.equal(q.peak.period, 'peak')
  assert.equal(typeof q.peak.label, 'string')
  assert.equal(typeof q.peak.reason, 'string')
  assert.equal(typeof q.peak.nextChangeAt, 'string')
  assert.equal(q.suggestion.memberId, 'codex')
  assert.equal(q.suggestion.reason, q.availableReason)
  assert.deepEqual(h.calls.quota[h.calls.quota.length - 1], { forceRefresh: false })
  await host.quota({ refresh: true })
  assert.deepEqual(h.calls.quota[h.calls.quota.length - 1], { forceRefresh: true })

  // Evening Beijing (12:00Z) is valley.
  h.clock = Date.parse('2026-12-21T12:00:00.000Z')
  const evening = await host.quota()
  assert.equal(evening.peak.isPeak, false)
  assert.equal(evening.peak.period, 'valley')
  h.clock = Date.parse('2026-12-21T02:00:00.000Z')

  // Quota exhausted -> suggestion falls back to DeepSeek.
  h.quotaResult = {
    ok: true, label: 'ChatGPT', source: 'app-server', stale: false, fetchedAt: '2026-12-21T02:00:00.000Z', planType: 'plus',
    ordinaryUsageAllowed: true, spendControlReached: false, rateLimitReachedType: null,
    fiveH: { usedPct: 100, remainingPct: 0, windowMinutes: 300, resetsAt: '2026-12-21T07:00:00.000Z' },
    weekly: { usedPct: 10, remainingPct: 90, windowMinutes: 10080, resetsAt: '2026-12-28T00:00:00.000Z' },
    credits: null, cached: false,
  }
  const exhausted = await host.quota()
  assert.equal(exhausted.ok, true)
  assert.equal(exhausted.available, false)
  assert.equal(exhausted.suggestion.memberId, 'deepseek')
  assert.ok(exhausted.suggestion.reason.includes('回退 DeepSeek'))
  assert.equal(exhausted.quota.fiveH.remainingPct, 0)

  // Probe returns a sanitized failure (not logged in) with hostile raw text:
  // error is replaced by the fixed codex-quota message, nothing raw leaks.
  h.quotaResult = { ok: false, code: 'cli-not-logged-in', error: 'C:\\Users\\x\\auth token sk-rawsecret123', cached: false }
  const notLoggedIn = await host.quota()
  assert.equal(notLoggedIn.ok, true)
  assert.equal(notLoggedIn.available, false)
  assert.equal(notLoggedIn.quota.ok, false)
  assert.equal(notLoggedIn.quota.code, 'cli-not-logged-in')
  assert.equal(JSON.stringify(notLoggedIn).includes('sk-rawsecret'), false)
  assert.equal(JSON.stringify(notLoggedIn).includes('C:\\\\Users'), false)
  assert.equal(notLoggedIn.suggestion.memberId, 'deepseek')
  assert.ok(notLoggedIn.availableReason.includes('未登录'))

  // Probe throws -> fixed redacted error payload, never the raw error.
  h.quotaResult = () => { throw new Error('C:\\secret\\quota stderr sk-quota-leak123') }
  const failed = await host.quota()
  assert.equal(failed.ok, false)
  assert.equal(failed.code, 'QUOTA_UNAVAILABLE')
  assert.equal(failed.message, CODEX_ERROR_MESSAGES.QUOTA_FAILED)
  assert.equal(failed.available, false)
  assert.equal(failed.quota, null)
  assert.equal(failed.suggestion.memberId, 'deepseek')
  assert.equal(JSON.stringify(failed).includes('sk-quota-leak'), false)
  assert.equal(JSON.stringify(failed).includes('C:\\\\secret'), false)
})

test('codex host: diag flags are cached redacted booleans only (probe:false never spawns)', async (t) => {
  const h = createHarness(t)
  const host = h.makeHost()
  assert.deepEqual(host.getDiagFlags({ probe: false }), { codex_available: null, codex_logged_in: null, codex_quota_ok: null })
  assert.equal(h.calls.status.length, 0)
  assert.equal(h.calls.quota.length, 0)

  await host.snapshot('S-diag')
  const afterStatus = host.getDiagFlags({ probe: false })
  assert.equal(afterStatus.codex_available, true)
  assert.equal(afterStatus.codex_logged_in, true)
  assert.equal(afterStatus.codex_quota_ok, null)
  assert.equal(h.calls.quota.length, 0)

  await host.quota()
  assert.deepEqual(host.getDiagFlags({ probe: false }), { codex_available: true, codex_logged_in: true, codex_quota_ok: true })
  assert.equal(h.calls.quota.length, 1)

  // Status probe failure -> fixed false booleans, raw error is not exposed.
  const broken = createHarness(t)
  broken.statusResult = () => { throw new Error('C:\\secret\\codex token sk-diag-leak123') }
  const brokenHost = broken.makeHost()
  const brokenSnap = await brokenHost.snapshot('S-diag-broken')
  assert.equal(brokenSnap.codex_available, false)
  assert.equal(brokenSnap.codex_logged_in, false)
  assert.equal(JSON.stringify(brokenSnap).includes('sk-diag-leak'), false)
  assert.deepEqual(brokenHost.getDiagFlags({ probe: false }), { codex_available: false, codex_logged_in: false, codex_quota_ok: null })
})

// ---------------------------------------------------------------------------
// Host: validation + cwd authority + state write failures + 20-turn cap
// ---------------------------------------------------------------------------

test('codex host: validates anchor/text/model/effort/sandbox/cwd; resolver is the only cwd authority', async (t) => {
  const h = createHarness(t)
  const host = h.makeHost()

  for (const bad of ['', '../evil', 'a'.repeat(201), 'bad id', 'x/y']) {
    await rejectsWith(host.send({ dsh_session_id: bad, text: 'hi' }), 400, 'INVALID_SESSION')
    await assert.rejects(host.snapshot(bad), (err) => err.status === 400 && err.code === 'INVALID_SESSION')
  }
  assert.equal(h.calls.start.length, 0)

  await rejectsWith(host.send({ dsh_session_id: 'S-val', text: '' }), 400, 'EMPTY_MESSAGE', '消息不能为空。')
  await rejectsWith(host.send({ dsh_session_id: 'S-val', text: '   \n\t ' }), 400, 'EMPTY_MESSAGE', '消息不能为空。')
  await rejectsWith(host.send({ dsh_session_id: 'S-val', text: 42 }), 400, 'BAD_REQUEST')
  await rejectsWith(host.send({ dsh_session_id: 'S-val', text: 'x'.repeat(30001) }), 413, 'MESSAGE_TOO_LONG')
  await rejectsWith(host.send({ dsh_session_id: 'S-val', text: 'ok', model: 'bad model!' }), 400, 'INVALID_MODEL')
  await rejectsWith(host.send({ dsh_session_id: 'S-val', text: 'ok', model: 'a'.repeat(81) }), 400, 'INVALID_MODEL')
  await rejectsWith(host.send({ dsh_session_id: 'S-val', text: 'ok', effort: 'super' }), 400, 'INVALID_EFFORT')
  await rejectsWith(host.send({ dsh_session_id: 'S-val', text: 'ok', sandbox: 'full' }), 400, 'INVALID_SANDBOX')
  assert.equal(h.calls.start.length, 0, 'rejected payloads never start a Codex job')

  // Client cwd is ignored while a resolver exists; a resolver miss is 400 SESSION_UNAVAILABLE
  // even when the client sent a perfectly valid directory.
  h.missingAnchors.add('S-nocwd')
  await rejectsWith(host.send({ dsh_session_id: 'S-nocwd', text: 'hi', cwd: h.work }), 400, 'SESSION_UNAVAILABLE')
  assert.equal(h.calls.start.length, 0)

  // Accepted boundary values: 30000 chars, 80-char model, all efforts, null effort, danger sandbox.
  const long = 'x'.repeat(30000)
  const sent = await host.send({ dsh_session_id: 'S-val', text: long, model: 'gpt-5.1_codex-x', effort: 'persistent', sandbox: 'danger-full-access', cwd: 'C:\\Windows\\System32' })
  assert.equal(sent.accepted, true)
  await h.waitIdle(host)
  assert.equal(h.calls.start[0].cwd, h.work)
  assert.equal(h.calls.start[0].model, 'gpt-5.1_codex-x')
  assert.equal(h.calls.start[0].effort, 'persistent')
  assert.equal(h.calls.start[0].sandbox, 'danger-full-access')
  assert.equal(h.calls.start[0].prompt.length, 30000)
  await host.send({ dsh_session_id: 'S-val', text: 'effort null', effort: null, model: 'gpt-5-codex', sandbox: 'read-only' })
  await h.waitIdle(host)
  assert.equal(h.calls.start[1].effort, null)
  assert.equal(h.calls.start[1].sandbox, 'read-only')
  for (const effort of ['low', 'medium', 'high', 'xhigh', 'max', 'ultra']) {
    await host.send({ dsh_session_id: 'S-val', text: 'effort ' + effort, effort, model: 'a'.repeat(80) })
    await h.waitIdle(host)
  }
  assert.equal(h.calls.start.length, 8)
  assert.equal(h.calls.start[7].model.length, 80)

  // Without a resolver (test/injection mode only) the passed cwd is used and validated.
  const h2 = createHarness(t)
  const bare = h2.makeHost({ resolveCwdForSession: undefined })
  await rejectsWith(bare.send({ dsh_session_id: 'S-bare', text: 'no cwd' }), 400, 'INVALID_CWD')
  await rejectsWith(bare.send({ dsh_session_id: 'S-bare', text: 'bad cwd', cwd: path.join(h2.root, 'nope') }), 400, 'INVALID_CWD')
  await rejectsWith(bare.send({ dsh_session_id: 'S-bare', text: 'not abs', cwd: 'relative-dir' }), 400, 'INVALID_CWD')
  assert.equal(h2.calls.start.length, 0)
  const bareSent = await bare.send({ dsh_session_id: 'S-bare', text: 'inject cwd', cwd: h2.work })
  assert.equal(bareSent.accepted, true)
  await h2.waitIdle(bare)
  assert.equal(h2.calls.start[0].cwd, h2.work)
})

test('codex host: a failed state write is an error (no fake success, no phantom turn, no job started)', async (t) => {
  const h = createHarness(t)
  const host = h.makeHost()
  const first = await host.send({ dsh_session_id: 'S-state', text: '第一条' })
  await h.waitIdle(host)
  assert.equal(h.calls.start.length, 1)
  // Make the state target unwritable: replace the file with a directory.
  fs.rmSync(h.stateFile)
  fs.mkdirSync(h.stateFile)
  await rejectsWith(host.send({ dsh_session_id: 'S-state', text: '第二条' }), 500, 'STATE_WRITE_FAILED', CODEX_ERROR_MESSAGES.STATE_WRITE_FAILED)
  assert.equal(h.calls.start.length, 1, 'no Codex job is started when the turn state cannot be persisted')
  const snap = await host.snapshot('S-state')
  assert.equal(snap.turns.length, 1, 'failed persist leaves no phantom running turn')
  assert.equal(snap.turns[0].id, first.turn_id)
  assert.equal(snap.running, false)
  assert.equal(snap.turns.every((x) => x.status !== 'running'), true)
  // reset() on the broken target must also report failure rather than ok.
  await rejectsWith(host.reset({ dsh_session_id: 'S-state' }), 500, 'STATE_WRITE_FAILED')
})

test('codex host: keeps at most the latest 20 turns per anchor (memory and disk)', async (t) => {
  const h = createHarness(t)
  const host = h.makeHost()
  const ids = []
  for (let i = 0; i < CODEX_PANEL_MAX_TURNS + 1; i++) {
    const r = await host.send({ dsh_session_id: 'S-cap', text: '消息 ' + i })
    ids.push(r.turn_id)
    await h.waitIdle(host)
  }
  assert.equal(ids.length, 21)
  const snap = await host.snapshot('S-cap')
  assert.equal(snap.turns.length, CODEX_PANEL_MAX_TURNS)
  assert.deepEqual(snap.turns.map((x) => x.id), ids.slice(1), 'oldest turn is dropped, order stays old -> new')
  assert.equal(snap.turns[0].user_text, '消息 1')
  assert.equal(snap.turns[19].user_text, '消息 20')
  assert.equal(snap.turns[19].status, 'completed')
  const disk = JSON.parse(fs.readFileSync(h.stateFile, 'utf8'))
  assert.equal(disk.turns['dm:S-cap'].length, 20)
  assert.equal(disk.turns['dm:S-cap'][0].id, ids[1])
})

test('codex host: dispose cancels active jobs, marks active turns cancelled and rejects new sends', async (t) => {
  const h = createHarness(t, { resultFor: () => ({ status: 'running' }) })
  const host = h.makeHost()
  const sent = await host.send({ dsh_session_id: 'S-dispose', text: '卸载时仍在跑' })
  await host.dispose()
  assert.ok(h.calls.cancel.includes('job-1'))
  const snap = await host.snapshot('S-dispose')
  assert.equal(snap.running, false)
  assert.equal(snap.turns.find((x) => x.id === sent.turn_id).status, 'cancelled')
  assert.equal(snap.turns.find((x) => x.id === sent.turn_id).error, '已取消。')
  await assert.rejects(host.send({ dsh_session_id: 'S-dispose', text: '之后' }), (err) => err.status === 503 && err.code === 'CODEX_UNAVAILABLE')
  await host.dispose() // idempotent
})

// ---------------------------------------------------------------------------
// Resource: HTTP-like fetch resource
// ---------------------------------------------------------------------------

test('codex resource: GET snapshot/models/quota + POST send/cancel/reset with 1MiB guard and error mapping', async (t) => {
  const h = createHarness(t)
  h.resultFor = () => ({ status: 'completed', final_text: 'HTTP 回答', usage: { input_tokens: 4, cached_input_tokens: 1, output_tokens: 2, reasoning_output_tokens: 0 }, session_id: 'thread-http' })
  const host = h.makeHost()
  const resource = createCodexPanelResource({ host, server: { getPort: () => PORT, getProtocol: () => 'http:' } })
  const jsonHeaders = { host: HOST, origin: ORIGIN, 'content-type': 'application/json' }
  const base = `http://x/agy-panel/api/codex`

  // GET snapshot: invalid/missing session -> 400 INVALID_SESSION.
  let res = await resource(fakeReq('GET', `${base}/snapshot`, { host: HOST }))
  assert.equal(res.status, 400)
  assert.deepEqual(await res.json(), { ok: false, code: 'INVALID_SESSION', message: '会话标识不合法' })
  res = await resource(fakeReq('GET', `${base}/snapshot?dsh_session_id=${encodeURIComponent('../x')}`, { host: HOST }))
  assert.equal(res.status, 400)
  assert.equal((await res.json()).code, 'INVALID_SESSION')

  // GET models?refresh=1
  res = await resource(fakeReq('GET', `${base}/models?refresh=1`, { host: HOST }))
  assert.equal(res.status, 200)
  assert.equal(res.headers.get('cache-control'), 'no-store')
  assert.equal(res.headers.get('content-type'), 'application/json; charset=utf-8')
  let body = await res.json()
  assert.equal(body.ok, true)
  assert.equal(body.models[0].slug, 'gpt-5-codex')
  assert.equal('secret_field' in body.models[0], false)
  assert.deepEqual(h.calls.models[h.calls.models.length - 1], { forceRefresh: true })
  res = await resource(fakeReq('GET', `${base}/models`, { host: HOST }))
  assert.equal(res.status, 200)
  assert.deepEqual(h.calls.models[h.calls.models.length - 1], { forceRefresh: false })

  // GET quota?refresh=1
  res = await resource(fakeReq('GET', `${base}/quota?refresh=1`, { host: HOST }))
  assert.equal(res.status, 200)
  body = await res.json()
  assert.equal(body.ok, true)
  assert.equal(body.available, true)
  assert.equal(body.suggestion.memberId, 'codex')
  assert.equal(JSON.stringify(body).includes('acct-secret'), false)
  assert.deepEqual(h.calls.quota[h.calls.quota.length - 1], { forceRefresh: true })

  // POST send validation mapping.
  res = await resource(fakeReq('POST', `${base}/send`, jsonHeaders, JSON.stringify({ dsh_session_id: 'S-http', text: '   ' })))
  assert.equal(res.status, 400)
  assert.equal((await res.json()).code, 'EMPTY_MESSAGE')
  res = await resource(fakeReq('POST', `${base}/send`, jsonHeaders, JSON.stringify({ dsh_session_id: '../bad', text: 'hi' })))
  assert.equal(res.status, 400)
  assert.equal((await res.json()).code, 'INVALID_SESSION')
  res = await resource(fakeReq('POST', `${base}/send`, jsonHeaders, JSON.stringify({ dsh_session_id: 'S-http', text: 'x'.repeat(30001) })))
  assert.equal(res.status, 413)
  assert.equal((await res.json()).code, 'MESSAGE_TOO_LONG')
  res = await resource(fakeReq('POST', `${base}/send`, jsonHeaders, JSON.stringify({ dsh_session_id: 'S-http', text: 'hi', sandbox: 'nope' })))
  assert.equal(res.status, 400)
  assert.equal((await res.json()).code, 'INVALID_SANDBOX')
  res = await resource(fakeReq('POST', `${base}/send`, jsonHeaders, '{not json'))
  assert.equal(res.status, 400)
  assert.equal((await res.json()).code, 'BAD_REQUEST')
  res = await resource(fakeReq('POST', `${base}/send`, jsonHeaders, JSON.stringify([1, 2, 3])))
  assert.equal(res.status, 400)
  assert.equal((await res.json()).code, 'BAD_REQUEST')

  // > 1 MiB body -> 413 PAYLOAD_TOO_LARGE before any host call.
  const startedBefore = h.calls.start.length
  const huge = JSON.stringify({ dsh_session_id: 'S-http', text: 'x'.repeat(1024 * 1024 + 100) })
  res = await resource(fakeReq('POST', `${base}/send`, jsonHeaders, huge))
  assert.equal(res.status, 413)
  assert.equal((await res.json()).code, 'PAYLOAD_TOO_LARGE')
  assert.equal(h.calls.start.length, startedBefore)

  // Valid send: body.cwd is never forwarded (Host resolves cwd itself).
  res = await resource(fakeReq('POST', `${base}/send`, jsonHeaders, JSON.stringify({
    dsh_session_id: 'S-http', text: '通过 HTTP 发送', model: 'gpt-5-codex', effort: 'high', sandbox: 'workspace-write', cwd: 'C:\\Windows\\System32',
  })))
  assert.equal(res.status, 200)
  body = await res.json()
  assert.equal(body.ok, true)
  assert.equal(body.accepted, true)
  assert.equal(typeof body.turn_id, 'string')
  assert.equal(h.calls.start[h.calls.start.length - 1].cwd, h.work)
  await h.waitIdle(host)
  res = await resource(fakeReq('GET', `${base}/snapshot?dsh_session_id=S-http`, { host: HOST }))
  assert.equal(res.status, 200)
  body = await res.json()
  assert.equal(body.ok, true)
  assert.equal(body.dsh_session_id, 'S-http')
  assert.equal(body.running, false)
  assert.equal(body.session_id, 'thread-http')
  assert.equal(body.turns[body.turns.length - 1].reply_text, 'HTTP 回答')
  assert.equal(body.turns[body.turns.length - 1].status, 'completed')

  // POST cancel when idle -> 409 NO_ACTIVE_TURN; then active cancel succeeds.
  res = await resource(fakeReq('POST', `${base}/cancel`, jsonHeaders, JSON.stringify({ dsh_session_id: 'S-http' })))
  assert.equal(res.status, 409)
  assert.equal((await res.json()).code, 'NO_ACTIVE_TURN')
  h.resultFor = () => ({ status: 'running' })
  res = await resource(fakeReq('POST', `${base}/send`, jsonHeaders, JSON.stringify({ dsh_session_id: 'S-http', text: '再来一轮' })))
  assert.equal(res.status, 200)
  await delay(15)
  res = await resource(fakeReq('POST', `${base}/cancel`, jsonHeaders, JSON.stringify({ dsh_session_id: 'S-http' })))
  assert.equal(res.status, 200)
  assert.deepEqual(await res.json(), { ok: true, cancelled: true })

  // POST reset -> binding cleared, history kept.
  res = await resource(fakeReq('POST', `${base}/reset`, jsonHeaders, JSON.stringify({ dsh_session_id: 'S-http' })))
  assert.equal(res.status, 200)
  assert.deepEqual(await res.json(), { ok: true, reset: true })
  res = await resource(fakeReq('GET', `${base}/snapshot?dsh_session_id=S-http`, { host: HOST }))
  body = await res.json()
  assert.equal(body.bound, false)
  assert.equal(body.session_id, null)
  assert.ok(body.turns.length >= 2)

  // Method/path routing.
  res = await resource(fakeReq('GET', `${base}/send`, { host: HOST }))
  assert.equal(res.status, 405)
  assert.equal((await res.json()).code, 'METHOD_NOT_ALLOWED')
  res = await resource(fakeReq('POST', `${base}/models`, jsonHeaders, '{}'))
  assert.equal(res.status, 405)
  res = await resource(fakeReq('GET', `${base}/does-not-exist`, { host: HOST }))
  assert.equal(res.status, 404)
  assert.equal((await res.json()).code, 'NOT_FOUND')
  res = await resource(fakeReq('POST', `${base}/does-not-exist`, jsonHeaders, '{}'))
  assert.equal(res.status, 404)
  // Direct (unprefixed) /api/codex/* paths are accepted too.
  res = await resource(fakeReq('GET', `http://x/api/codex/models`, { host: HOST }))
  assert.equal(res.status, 200)
  // 500 for a broken host, fixed message, no internal detail.
  const stub = {
    snapshot: async () => { throw new Error('C:\\secret\\token sk-internal123456') },
    models: async () => ({ ok: false, models: [], cached: false }),
    quota: async () => ({ ok: false }),
    send: async (input) => { stub.lastSend = input; throw Object.assign(new Error('ChatGPT 上一轮还没结束，请稍后再试。'), { status: 409, code: 'CODEX_BUSY' }) },
    cancel: async () => ({ ok: true, cancelled: true }),
    reset: async () => ({ ok: true, reset: true }),
  }
  const stubResource = createCodexPanelResource({ host: stub, server: { getPort: () => PORT, getProtocol: () => 'http:' } })
  res = await stubResource(fakeReq('GET', `${base}/snapshot?dsh_session_id=S-ok`, { host: HOST }))
  assert.equal(res.status, 500)
  body = await res.json()
  assert.deepEqual(body, { ok: false, code: 'INTERNAL_ERROR', message: '操作失败，请稍后重试。' })
  res = await stubResource(fakeReq('POST', `${base}/send`, jsonHeaders, JSON.stringify({ dsh_session_id: 'S-ok', text: 'hi', cwd: 'C:\\evil' })))
  assert.equal(res.status, 409)
  assert.deepEqual(await res.json(), { ok: false, code: 'CODEX_BUSY', message: 'ChatGPT 上一轮还没结束，请稍后再试。' })
  assert.equal('cwd' in stub.lastSend, false, 'the resource never forwards client cwd')
})

test('codex resource: enforces loopback host, Origin/CSRF marker and JSON content-type', async (t) => {
  const h = createHarness(t)
  const host = h.makeHost()
  const resource = createCodexPanelResource({ host, server: { getPort: () => PORT, getProtocol: () => 'http:' } })
  const base = `http://x/agy-panel/api/codex`
  const jsonHeaders = { host: HOST, origin: ORIGIN, 'content-type': 'application/json' }
  const sendBody = JSON.stringify({ dsh_session_id: 'S-auth', text: '鉴权测试' })

  // Wrong / missing Host authority.
  assert.equal((await resource(fakeReq('GET', `${base}/snapshot?dsh_session_id=S-auth`, {}))).status, 403)
  assert.equal((await resource(fakeReq('GET', `${base}/snapshot?dsh_session_id=S-auth`, { host: 'evil.example' }))).status, 403)
  assert.equal((await resource(fakeReq('GET', `${base}/snapshot?dsh_session_id=S-auth`, { host: `127.0.0.1:${PORT + 1}` }))).status, 403)
  // Cross-origin GET / POST.
  assert.equal((await resource(fakeReq('GET', `${base}/snapshot?dsh_session_id=S-auth`, { host: HOST, origin: 'http://evil.example' }))).status, 403)
  assert.equal((await resource(fakeReq('POST', `${base}/send`, { host: HOST, origin: 'http://evil.example', 'content-type': 'application/json' }, sendBody))).status, 403)
  // POST with no Origin and no custom marker -> 403 (CSRF); same-origin Origin works.
  assert.equal((await resource(fakeReq('POST', `${base}/send`, { host: HOST, 'content-type': 'application/json' }, sendBody))).status, 403)
  assert.equal(h.calls.start.length, 0)
  // POST must be application/json.
  let res = await resource(fakeReq('POST', `${base}/send`, { host: HOST, origin: ORIGIN, 'content-type': 'text/plain' }, sendBody))
  assert.equal(res.status, 415)
  assert.equal((await res.json()).code, 'UNSUPPORTED_MEDIA_TYPE')
  // Wrong HTTP method for a write path.
  res = await resource({ method: 'DELETE', url: `${base}/send`, headers: new Headers({ host: HOST, origin: ORIGIN }) })
  assert.equal(res.status, 405)
  // Missing port -> 503 from checkRequest via the shared server facts.
  const noPort = createCodexPanelResource({ host, server: { getPort: () => undefined, getProtocol: () => 'http:' } })
  res = await noPort(fakeReq('GET', `${base}/snapshot?dsh_session_id=S-auth`, { host: HOST }))
  assert.equal(res.status, 503)
  assert.equal((await res.json()).code, 'SERVICE_UNAVAILABLE')

  // Desktop transport: no Origin + explicit x-dsh-employee-center marker is accepted.
  res = await resource(fakeReq('POST', `${base}/send`, { host: HOST, 'content-type': 'application/json', accept: 'application/json', 'x-dsh-employee-center': '1', 'sec-fetch-mode': 'cors' }, sendBody))
  assert.equal(res.status, 200)
  assert.equal((await res.json()).accepted, true)
  await h.waitIdle(host)
  // Same-origin Origin accepted.
  res = await resource(fakeReq('POST', `${base}/send`, jsonHeaders, sendBody))
  assert.equal(res.status, 200)
  await h.waitIdle(host)
  assert.equal(h.calls.start.length, 2)

  assert.throws(() => createCodexPanelResource({ host: null, server: {} }), /requires a codex panel host/)
})

// ---------------------------------------------------------------------------
// DM progress: Codex read-only 4th source
// ---------------------------------------------------------------------------

function codexRunMeta(overrides = {}) {
  return {
    job_id: 'codex-job',
    session_id: 'codex-thread-secret',
    status: 'completed',
    cwd: 'C:\\secret\\workspace',
    model: 'gpt-5-codex',
    sandbox: 'workspace-write',
    created_at: '2026-12-21T01:00:00.000Z',
    updated_at: '2026-12-21T01:00:04.000Z',
    finished_at: '2026-12-21T01:00:05.000Z',
    exit_code: 0,
    error: 'raw stderr secret-token-xyz',
    final_text: 'ChatGPT 结论',
    usage: { input_tokens: 10, cached_input_tokens: 2, output_tokens: 5, reasoning_output_tokens: 1 },
    events_count: 3,
    ...overrides,
  }
}

test('dm-progress: codex is the 4th employee', () => {
  assert.deepEqual([...DM_PROGRESS_EMPLOYEES], ['deepseek', 'gemini', 'intranet', 'codex'])
  assert.equal(DM_DEFAULT_DISPLAY_NAMES.codex, 'ChatGPT')
  assert.deepEqual(Object.keys(CODEX_PROGRESS_STATUS_MAP).sort(), ['cancelled', 'completed', 'failed', 'running'])
  assert.equal(CODEX_PROGRESS_STATUS_MAP.completed, 'done')
  assert.equal(CODEX_PROGRESS_STATUS_MAP.failed, 'failed')
  assert.equal(CODEX_PROGRESS_STATUS_MAP.running, 'running')
  assert.equal(DM_PROGRESS_MAX_TURNS, 5)

  const saved = { runs: process.env.CODEX_RUNS_DIR, bridge: process.env.CODEX_BRIDGE_DIR, home: process.env.DSH_HOME }
  delete process.env.CODEX_RUNS_DIR
  delete process.env.CODEX_BRIDGE_DIR
  delete process.env.DSH_HOME
  try {
    assert.equal(defaultCodexBridgeDir(), path.join(os.homedir(), '.dsh', 'codex-bridge'))
    process.env.CODEX_BRIDGE_DIR = path.join(os.tmpdir(), 'custom-codex-bridge')
    assert.equal(defaultCodexBridgeDir(), process.env.CODEX_BRIDGE_DIR)
  } finally {
    for (const [key, envName] of [['runs', 'CODEX_RUNS_DIR'], ['bridge', 'CODEX_BRIDGE_DIR'], ['home', 'DSH_HOME']]) {
      if (saved[key] === undefined) delete process.env[envName]
      else process.env[envName] = saved[key]
    }
  }
})

test('group turns share anchor history but never enter DM progress', async t => {
  const host = createHarness(t).makeHost()
  const anchor = 'S-group-test'
  const id = host.beginGroupTurn(anchor, { group_id: 'g', run_id: 'r', user_text: 'group' })
  host.updateGroupJob(anchor, id, 'job')
  assert.equal((await host.snapshot(anchor)).running, true)
  assert.deepEqual(host.snapshotTurns('S-other'), [])
  host.finishGroupTurn(anchor, id, { status: 'completed', sessionId: 'thread', text: 'reply' })
  assert.equal(host.getBinding(anchor), 'thread')
  const [turn] = host.snapshotTurns(anchor)
  assert.equal(turn.reply_text, 'reply')
  const dm = { ...turn, source: 'dm', user_text: 'question' }
  const excluded = { codexJobIds: new Set(['job']), codexTurnIds: new Set([id]) }
  const result = extractCodexDmTurns([turn, dm, { ...dm, id: 'other' }, { ...dm, job_id: 'other' },
    { ...dm, id: 'private', job_id: 'private' }], { excluded })
  assert.deepEqual(result.turns.map(t => t.userText), ['question'])
  assert.equal(extractCodexDmTurns([turn]).turns.length, 0)
  assert.equal(extractCodexDmTurns([dm], { sinceMs: Date.parse(turn.finished_at) }).turns.length, 0)
})

test('dm-progress service: codex source projects ChatGPT item with TTL cache, running/failed statuses, clipping and partial on corrupt/failing source', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'codex-dm-service-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  let clock = Date.parse('2026-12-21T03:00:00.000Z')
  const store = createGroupStore(path.join(root, 'ec'), { now: () => clock })
  const g = store.createGroup({ name: 'codex 投影群', anchorSessionId: 'S-codex-dm', cwd: root })
  const turns = []
  let corrupt = false
  const longReply = '最终回复' + 'x'.repeat(700)
  for (let i = 1; i <= 6; i++) {
    const ts = new Date(Date.UTC(2026, 11, 21, 2, i, 0)).toISOString()
    turns.push(codexRunMeta({
      user_text: 'question', job_id: 'codex-r' + i, finished_at: ts, reply_text: i === 6 ? longReply : '回复 ' + i,
      usage: { input_tokens: 100 + i, cached_input_tokens: 1, output_tokens: 50, reasoning_output_tokens: 2 },
    }))
  }
  // Newest run is a failed one with no final_text and a raw error that must not surface.
  turns.push(codexRunMeta({
    job_id: 'codex-r-failed', status: 'failed', created_at: '2026-12-21T02:09:00.000Z', updated_at: '2026-12-21T02:09:01.000Z',
    finished_at: '2026-12-21T02:09:02.000Z', final_text: null, error: 'raw-secret-error C:\\secret\\token',
  }))

  const base = {
    store,
    now: () => clock,
    getDeepSeekEvents: async () => [],
    getGeminiSnapshot: () => ({ turns: [] }),
    getLoopbackOrigin: () => 'http://127.0.0.1:1',
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ tasks: [] }) }),
  }
  const service = createDmProgressService({ ...base, getCodexSnapshot: anchor => {
    assert.equal(anchor, 'S-codex-dm')
    return { turns, partial: corrupt }
  } })
  const first = await service.getDmProgress({ groupId: g.id, anchorSessionId: 'S-codex-dm' })
  assert.equal(first.ok, true)
  assert.equal(first.partial, false)
  assert.equal(first.generated_at, new Date(clock).toISOString())
  const item = first.items.find((it) => it.employee === 'codex')
  assert.ok(item, 'codex is projected as an employee item')
  assert.equal(item.memberId, 'codex')
  assert.equal(item.displayName, 'ChatGPT')
  assert.equal(item.turnCount, 5, 'only the newest 5 runs')
  assert.equal(item.turns.length, 5)
  assert.equal(item.running, false)
  assert.equal(item.latestSummary, '本轮未返回内容。', 'failed latest turn gets an honest status label, not a fake reply')
  assert.equal(item.latestAt, Date.parse('2026-12-21T02:09:02.000Z'))
  const ids = item.turns.map((x) => x.id)
  assert.deepEqual(ids, ['codex-r3', 'codex-r4', 'codex-r5', 'codex-r6', 'codex-r-failed'], 'ascending by time, oldest dropped')
  const failedTurn = item.turns[item.turns.length - 1]
  assert.equal(failedTurn.status, 'failed')
  assert.equal(failedTurn.replyText, '')
  assert.equal(failedTurn.userText, '')
  const clipped = item.turns.find((x) => x.id === 'codex-r6')
  assert.equal(clipped.status, 'done')
  assert.equal(clipped.replyText.length, 600)
  assert.equal(clipped.replyText.endsWith('…'), true)
  assert.equal(clipped.userText, 'question')
  assert.deepEqual(clipped.usage, { input_tokens: 106, cached_input_tokens: 1, output_tokens: 50, reasoning_output_tokens: 2 })
  assert.equal(JSON.stringify(first).includes('raw-secret-error'), false)
  assert.equal(JSON.stringify(first).includes('secret'), false)
  // Other three sources have no data here and are simply absent from items.
  assert.deepEqual(first.items.map((it) => it.employee), ['codex'])

  // 3s TTL cache: same response object inside the window, recomputed after it.
  clock += 2500
  const cached = await service.getDmProgress({ groupId: g.id, anchorSessionId: 'S-codex-dm' })
  assert.equal(cached, first, 'cache hit returns the same object; no fs rescan')
  clock += 600
  const recomputed = await service.getDmProgress({ groupId: g.id, anchorSessionId: 'S-codex-dm' })
  assert.notEqual(recomputed, first)
  assert.equal(recomputed.generated_at, new Date(clock).toISOString())
  assert.equal(service.cacheSize() >= 1, true)
  const forced = await service.getDmProgress({ groupId: g.id, anchorSessionId: 'S-codex-dm', refresh: true })
  assert.notEqual(forced, recomputed)
  assert.equal(forced.generated_at, new Date(clock).toISOString())
  service.clearCache()
  assert.equal(service.cacheSize(), 0)

  // Corrupt meta turns the view partial but still returns the good turns.
  corrupt = true
  const partial = await service.getDmProgress({ groupId: g.id, anchorSessionId: 'S-codex-dm', refresh: true })
  assert.equal(partial.ok, true)
  assert.equal(partial.partial, true)
  assert.equal(partial.items.find((it) => it.employee === 'codex').turns.length, 5)

  const failing = createDmProgressService({ ...base, getCodexSnapshot: async () => { throw new Error('unavailable') } })
  const degraded = await failing.getDmProgress({ groupId: g.id, anchorSessionId: 'S-codex-dm', refresh: true })
  assert.equal(degraded.ok, true)
  assert.equal(degraded.partial, true)
  assert.deepEqual(degraded.items, [])

  const getter = createDmProgressService({ ...base, getCodexSnapshot: async () => [codexRunMeta({ job_id: 'codex-from-getter', reply_text: '来自 getter' })] })
  const fromGetter = await getter.getDmProgress({ groupId: g.id, anchorSessionId: 'S-codex-dm', refresh: true })
  assert.equal(fromGetter.partial, false)
  const getterItem = fromGetter.items.find((it) => it.employee === 'codex')
  assert.equal(getterItem.turns.length, 1)
  assert.equal(getterItem.turns[0].id, 'codex-from-getter')
  assert.equal(getterItem.turns[0].replyText, '来自 getter')

  const legacy = await createDmProgressService(base).getDmProgress({ groupId: g.id, anchorSessionId: 'S-codex-dm', refresh: true })
  assert.equal(legacy.partial, false)
  assert.equal(legacy.items.some((it) => it.employee === 'codex'), false)
  assert.equal(DM_PROGRESS_TTL_MS, 3000)
})

test('v22 polish: default model is gpt-6.3-astra when unset, still switchable per preference', async (t) => {
  const h = createHarness(t)
  const host = h.makeHost()
  const snap0 = await host.snapshot('S-default-model')
  assert.equal(snap0.model, 'gpt-6.3-astra', 'unset model displays gpt-6.3-astra')
  await host.send({ dsh_session_id: 'S-default-model', text: '你好' })
  await h.waitIdle(host)
  assert.equal(h.calls.start.length, 1)
  assert.equal(h.calls.start[0].model, 'gpt-6.3-astra', 'unset model falls back to gpt-6.3-astra')
  const snap1 = await host.snapshot('S-default-model')
  assert.equal(snap1.model, 'gpt-6.3-astra')
  assert.equal(snap1.turns[0].model, 'gpt-6.3-astra')

  // Explicitly selecting another visible model still overrides the default.
  await host.send({ dsh_session_id: 'S-default-model', text: '换个模型', model: 'gpt-5-codex' })
  await h.waitIdle(host)
  assert.equal(h.calls.start[1].model, 'gpt-5-codex')
  assert.equal((await host.snapshot('S-default-model')).model, 'gpt-5-codex')
})
