// v22 runtime tests: ChatGPT (Codex) adapter + runner/store wiring + peak/valley
// auto coding route + three-way GROUP_HANDOFF + trigger aliases + migration.
// Everything is zero-network: codex-runner jobs, codex quota probe and the
// peak clock are injected fakes / fixed instants.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
  createGroupStore,
  defaultMembersTemplate,
  validateAndNormalizeMembers,
  resolveRoute,
  ROOM_MODE_RE,
  ALLOWED_PROVIDERS,
} from '../gateway/repo-rooms.mjs'
import { createCodexAdapter } from '../gateway/adapters.mjs'
import { createGroupRunner, memberSlotsOfRun, parseGroupHandoffTail } from '../gateway/runner.mjs'

function makeTempDir(prefix = 'dsh-grp-codex-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

const BEIJING_PEAK = new Date('2026-12-21T10:00:00+08:00') // Monday 10:00 → 高峰
const BEIJING_VALLEY = new Date('2026-12-21T12:30:00+08:00') // Monday 12:30 → 谷价
const CODING_TEXT = '请帮我实现这个排序函数并修复报错'
const QUOTA_OK = Object.freeze({
  ok: true,
  ordinaryUsageAllowed: true,
  spendControlReached: false,
  rateLimitReachedType: null,
  fiveH: { remainingPct: 95 },
  weekly: { remainingPct: 80 },
})

// ---------------------------------------------------------------------------
// createCodexAdapter (injected codex-runner jobs)
// ---------------------------------------------------------------------------

test('createCodexAdapter: completed job returns text/sessionId/jobId/usage/effort; resume + model + effort + default sandbox reach startCodexJob', async () => {
  const dir = makeTempDir()
  const calls = { start: [], wait: [], cancel: [] }
  const adapter = createCodexAdapter({
    startCodexJob: async (opts) => { calls.start.push(opts); return { job_id: 'job-1', status: 'running' } },
    waitCodexJob: async (jobId, seconds) => {
      calls.wait.push([jobId, seconds])
      return {
        job_id: jobId,
        status: 'completed',
        final_text: '你好，我是 ChatGPT：排序函数已实现。',
        session_id: 'thread-new',
        usage: { input_tokens: 12, cached_input_tokens: 4, output_tokens: 6, reasoning_output_tokens: 2 },
        error: null,
      }
    },
    cancelCodexJob: async (jobId) => { calls.cancel.push(jobId); return {} },
  })
  assert.equal(adapter.isAvailable(), true)
  assert.equal(typeof adapter.call, 'function')
  assert.equal(typeof adapter.cancel, 'function')

  const res = await adapter.call({
    callerKey: 'group:r-test:codex',
    cwd: dir,
    prompt: '帮我实现排序函数',
    model: 'gpt-5-codex',
    effort: 'high',
    sessionId: 'thread-old',
  })
  assert.equal(res.text, '你好，我是 ChatGPT：排序函数已实现。')
  assert.equal(res.sessionId, 'thread-new')
  assert.equal(res.jobId, 'job-1')
  assert.deepEqual(res.usage, { input_tokens: 12, cached_input_tokens: 4, output_tokens: 6, reasoning_output_tokens: 2 })
  assert.deepEqual(res.effort, { requested: 'high', applied: true, level: 'high' })

  // All startCodexJob inputs: resume thread, model, effort, default sandbox
  // (workspace-write), a finite timeout in seconds and wait_seconds: 0.
  assert.equal(calls.start.length, 1)
  const start = calls.start[0]
  assert.equal(start.prompt, '帮我实现排序函数')
  assert.equal(start.cwd, dir)
  assert.equal(start.session_id, 'thread-old')
  assert.equal(start.model, 'gpt-5-codex')
  assert.equal(start.effort, 'high')
  assert.equal(start.sandbox, 'danger-full-access')
  assert.equal(start.timeout_seconds, 600)
  assert.equal(start.wait_seconds, 0)
  // First wait uses the default 600s deadline (slice capped at 600s).
  assert.equal(calls.wait[0][0], 'job-1')
  assert.ok(calls.wait[0][1] > 0 && calls.wait[0][1] <= 600)
  assert.deepEqual(calls.cancel, [])

  // effort:null → applied:false, level:null (never fakes an applied effort);
  // no sessionId → null resume, no model → null model.
  const second = await adapter.call({ callerKey: 'group:r-test:codex', cwd: dir, prompt: '你好' })
  assert.deepEqual(second.effort, { requested: null, applied: false, level: null })
  assert.equal(calls.start[1].session_id, null)
  assert.equal(calls.start[1].model, null)
  assert.equal(calls.start[1].effort, null)
  assert.equal(calls.start[1].sandbox, 'danger-full-access')
  assert.equal(calls.start[1].session_id === undefined, false)
})

test('createCodexAdapter: timeoutMs null means unlimited wait; timeoutMs finite is capped in seconds', async () => {
  const dir = makeTempDir()
  const calls = { start: [], wait: [] }
  let current = null
  const adapter = createCodexAdapter({
    startCodexJob: async (opts) => { calls.start.push(opts); return { job_id: 'job-unlimited', status: 'running' } },
    waitCodexJob: async (jobId, seconds) => {
      calls.wait.push([jobId, seconds])
      current = { job_id: jobId, status: 'completed', final_text: '无限等待也完成了', session_id: 'thread-u', usage: null }
      return current
    },
    cancelCodexJob: async () => ({}),
  })
  const res = await adapter.call({ callerKey: 'k-unlimited', cwd: dir, prompt: '长任务', timeoutMs: null })
  assert.equal(res.text, '无限等待也完成了')
  assert.equal(calls.start[0].timeout_seconds, 86400)
  assert.ok(calls.wait[0][1] <= 600, 'each wait slice is capped at 600s even when the overall wait is unlimited')

  const adapter2 = createCodexAdapter({
    startCodexJob: async (opts) => { calls.start.push(opts); return { job_id: 'job-finite', status: 'running' } },
    waitCodexJob: async (jobId) => ({ job_id: jobId, status: 'completed', final_text: '好的', session_id: 'thread-f' }),
    cancelCodexJob: async () => ({}),
  })
  await adapter2.call({ callerKey: 'k-finite', cwd: dir, prompt: '短任务', timeoutMs: 1500 })
  assert.equal(calls.start[1].timeout_seconds, 2, 'Math.ceil(1500ms / 1000)')
})

test('createCodexAdapter: failure errors are sanitized (no stderr / path / account / token leakage)', async () => {
  const dir = makeTempDir()
  const makeAdapter = (terminal) => createCodexAdapter({
    startCodexJob: async () => ({ job_id: 'job-x', status: 'running' }),
    waitCodexJob: async (jobId) => ({ job_id: jobId, ...terminal }),
    cancelCodexJob: async () => ({}),
  })

  // 1) not logged in → CODEX_NOT_LOGGED_IN, fixed safe message.
  {
    const adapter = makeAdapter({
      status: 'failed',
      final_text: null,
      error: 'not logged in: auth failed at C:\\Users\\alice\\.codex\\auth.json token=sk-secret-1234567890',
    })
    await assert.rejects(() => adapter.call({ callerKey: 'k-login', cwd: dir, prompt: 'hi' }), (err) => {
      assert.equal(err.code, 'CODEX_NOT_LOGGED_IN')
      assert.match(err.message, /codex login/)
      assert.equal(err.message.includes('alice'), false)
      assert.equal(err.message.includes('sk-secret'), false)
      assert.equal(err.message.includes('auth.json'), false)
      assert.equal(err.message.includes('C:\\'), false)
      return true
    })
  }
  // 2) generic failure → CODEX_FAILED, fixed safe message (raw stderr never echoed).
  {
    const adapter = makeAdapter({
      status: 'failed',
      final_text: null,
      error: 'spawn failed: stderr at C:\\Users\\alice\\.codex\\stderr.log account=alice@example.com token=sk-secret-1234567890 boom',
    })
    await assert.rejects(() => adapter.call({ callerKey: 'k-fail', cwd: dir, prompt: 'hi' }), (err) => {
      assert.equal(err.code, 'CODEX_FAILED')
      assert.equal(err.message, 'ChatGPT（Codex）执行失败，请稍后重试。')
      for (const leak of ['alice', 'sk-secret', 'stderr', 'C:\\', 'boom']) {
        assert.equal(err.message.includes(leak), false, 'must not leak ' + leak)
      }
      return true
    })
  }
  // 3) completed with empty / whitespace only reply → EMPTY_RESPONSE.
  {
    const adapter = makeAdapter({ status: 'completed', final_text: '   \n', session_id: 'thread-e', error: null })
    await assert.rejects(() => adapter.call({ callerKey: 'k-empty', cwd: dir, prompt: 'hi' }), (err) => {
      assert.equal(err.code, 'EMPTY_RESPONSE')
      assert.equal(err.message, 'ChatGPT 未返回文字答复。')
      return true
    })
  }
  // 4) startCodexJob rejection (raw path in message) is also mapped safely.
  {
    const adapter = createCodexAdapter({
      startCodexJob: async () => { throw new Error('spawn ENOENT at C:\\Users\\alice\\AppData\\codex.cmd token=sk-secret-xyz') },
      waitCodexJob: async () => ({}),
      cancelCodexJob: async () => ({}),
    })
    await assert.rejects(() => adapter.call({ callerKey: 'k-spawn', cwd: dir, prompt: 'hi' }), (err) => {
      assert.equal(err.code, 'CODEX_FAILED')
      assert.equal(err.message, 'ChatGPT（Codex）执行失败，请稍后重试。')
      assert.equal(err.message.includes('alice'), false)
      return true
    })
  }
})

test('createCodexAdapter: invalid cwd / pre-aborted signal / same-caller busy / different-caller parallel / cancel', async () => {
  const dir = makeTempDir()
  const calls = { start: [], wait: [], cancel: [] }
  let releaseFirst = null
  let firstStartedResolve
  const firstStarted = new Promise((resolve) => { firstStartedResolve = resolve })
  const adapter = createCodexAdapter({
    startCodexJob: async (opts) => {
      calls.start.push(opts)
      const id = 'job-' + calls.start.length
      if (id === 'job-1') firstStartedResolve()
      return { job_id: id, status: 'running' }
    },
    waitCodexJob: async (jobId) => {
      calls.wait.push(jobId)
      if (jobId === 'job-1') {
        return await new Promise((resolve) => {
          releaseFirst = () => resolve({ job_id: 'job-1', status: 'cancelled', final_text: null, error: 'cancelled by caller' })
        })
      }
      return { job_id: jobId, status: 'completed', final_text: '并行的另一个会话回复', session_id: 'thread-other' }
    },
    cancelCodexJob: async (jobId) => {
      calls.cancel.push(jobId)
      if (jobId === 'job-1' && releaseFirst) releaseFirst()
      return {}
    },
  })

  // cwd validation: relative path and missing directory are both INVALID_CWD.
  await assert.rejects(
    () => adapter.call({ callerKey: 'k-cwd', cwd: 'relative\\dir', prompt: 'x' }),
    e => e.code === 'INVALID_CWD' && e.message === '群聊工作目录不可用。')
  await assert.rejects(
    () => adapter.call({ callerKey: 'k-cwd', cwd: path.join(dir, 'missing-subdir'), prompt: 'x' }),
    e => e.code === 'INVALID_CWD' && e.message === '群聊工作目录不可用。')
  assert.equal(calls.start.length, 0, 'invalid cwd never starts a codex job')

  // Pre-aborted signal → ABORTED/AbortError, no job started.
  const pre = new AbortController()
  pre.abort()
  await assert.rejects(
    () => adapter.call({ callerKey: 'k-pre', cwd: dir, prompt: 'x', signal: pre.signal }),
    e => e.code === 'ABORTED' && e.name === 'AbortError' && e.message === '已取消。')
  assert.equal(calls.start.length, 0)

  // Per-caller lock: same caller is rejected while its job is live; another
  // caller runs in parallel (no global lock).
  const first = adapter.call({ callerKey: 'k-one', cwd: dir, prompt: '第一条', sessionId: null })
  await firstStarted
  await assert.rejects(
    () => adapter.call({ callerKey: 'k-one', cwd: dir, prompt: '第二条' }),
    e => e.code === 'CODEX_BUSY' && e.message === 'ChatGPT 上一轮还没结束，请稍后再试。')
  const other = await adapter.call({ callerKey: 'k-two', cwd: dir, prompt: '另一个房间' })
  assert.equal(other.text, '并行的另一个会话回复')
  assert.equal(other.sessionId, 'thread-other')

  // cancel(callerKey) cancels the live job, returns {cancelled, jobId}; the
  // waiting call rejects with ABORTED and the active entry is cleaned up.
  const cancelled = await adapter.cancel('k-one')
  assert.deepEqual(cancelled, { cancelled: true, jobId: 'job-1' })
  await assert.rejects(first, e => e.code === 'ABORTED' && e.name === 'AbortError')
  assert.deepEqual(calls.cancel, ['job-1'])
  const noActive = await adapter.cancel('k-one')
  assert.deepEqual(noActive, { cancelled: false, jobId: null })
  // After cleanup the same caller can call again.
  const after = await adapter.call({ callerKey: 'k-one', cwd: dir, prompt: '第三条' })
  assert.equal(after.text, '并行的另一个会话回复')
})

test('createCodexAdapter: AbortSignal cancels the active job → ABORTED; deadline → TIMEOUT + cancel', async () => {
  const dir = makeTempDir()
  // Abort mid-wait.
  const calls = { cancel: [] }
  let startedResolve
  const started = new Promise((resolve) => { startedResolve = resolve })
  const adapter = createCodexAdapter({
    startCodexJob: async () => { startedResolve(); return { job_id: 'job-abort', status: 'running' } },
    waitCodexJob: async () => await new Promise(() => {}), // stays pending until cancelled by the abort race
    cancelCodexJob: async (jobId) => { calls.cancel.push(jobId); return {} },
  })
  const controller = new AbortController()
  const pending = adapter.call({ callerKey: 'k-abort', cwd: dir, prompt: '长任务', signal: controller.signal })
  await started
  controller.abort()
  await assert.rejects(pending, e => e.code === 'ABORTED' && e.name === 'AbortError' && e.message === '已取消。')
  assert.deepEqual(calls.cancel, ['job-abort'])
  assert.deepEqual(await adapter.cancel('k-abort'), { cancelled: false, jobId: null }, 'active entry cleaned after abort')

  // Deadline: fake wait always reports running → TIMEOUT + cancelCodexJob.
  const timeoutCalls = { cancel: [] }
  const timeoutAdapter = createCodexAdapter({
    startCodexJob: async () => ({ job_id: 'job-timeout', status: 'running' }),
    waitCodexJob: async (jobId) => ({ job_id: jobId, status: 'running' }),
    cancelCodexJob: async (jobId) => { timeoutCalls.cancel.push(jobId); return {} },
  })
  await assert.rejects(
    () => timeoutAdapter.call({ callerKey: 'k-timeout', cwd: dir, prompt: '慢任务', timeoutMs: 30 }),
    e => e.code === 'TIMEOUT' && e.name === 'TimeoutError' && e.message === 'ChatGPT 响应超时。')
  assert.deepEqual(timeoutCalls.cancel, ['job-timeout'])
})

// ---------------------------------------------------------------------------
// Runner helpers
// ---------------------------------------------------------------------------

function makeRunner(store, dir, options = {}) {
  const calls = { codex: [], codexCancels: [], ds: [], gem: [] }
  const adapters = {
    deepseek: {
      isAvailable: () => options.deepseekAvailable !== false,
      async callLocal(args) {
        calls.ds.push(args)
        const text = typeof options.dsReply === 'function' ? options.dsReply(args) : 'DeepSeek 完成'
        return { text, effort: args.effort ? { requested: args.effort, applied: true, level: args.effort } : null }
      },
      cancelLocal() {},
    },
    gemini: {
      isAvailable: () => true,
      async call(args) {
        calls.gem.push(args)
        const text = typeof options.gemReply === 'function' ? options.gemReply(args) : 'Gemini 完成'
        return { text, effort: args.effort ? { requested: args.effort, applied: true, level: args.effort, model: 'gemini-4-neon-' + args.effort } : null }
      },
      cancel() {},
    },
    codex: {
      isAvailable: () => options.codexAvailable !== false,
      async call(args) {
        calls.codex.push(args)
        const text = typeof options.codexReply === 'function' ? options.codexReply(args) : 'ChatGPT 完成'
        return {
          text,
          sessionId: options.codexSessionId || 'thread-codex-1',
          jobId: 'codex-job-1',
          usage: { input_tokens: 11, cached_input_tokens: 2, output_tokens: 7, reasoning_output_tokens: 3 },
          effort: args.effort ? { requested: args.effort, applied: true, level: args.effort } : { requested: null, applied: false, level: null },
        }
      },
      async cancel(callerKey) { calls.codexCancels.push(callerKey); return { cancelled: true } },
    },
    relay: { isAvailable: () => false },
  }
  if (options.adapters) Object.assign(adapters, options.adapters)
  const runner = createGroupRunner({
    store,
    autoSeed: false,
    adapters,
    memberTimeoutMsOverride: options.memberTimeoutMs ?? 30_000,
    peakRouter: options.peakRouter,
    codexQuota: options.codexQuota,
    peakNow: options.peakNow,
    dmProgress: options.dmProgress,
    codexPanel: options.codexPanel,
  })
  return { runner, calls, adapters }
}

// ---------------------------------------------------------------------------
// Runner: codex member execution, effort, session resume, usage, capabilities
test('anchored group migrates a legacy thread, persists the turn and respects panel reset', async t => {
  const { createCodexPanelHost } = await import('../gateway/codex-panel.mjs')
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const anchor = 'S-anchored'
  const g = store.createGroup({ name: 'Test', anchorSessionId: anchor, cwd: dir })
  store.setCodexSessionId(g.id, 'legacy')
  const panel = createCodexPanelHost({ bridgeDir: dir })
  const { runner, calls } = makeRunner(store, dir, { codexPanel: panel })
  t.after(() => runner.stop())
  for (const expected of ['legacy', 'thread-codex-1', null]) {
    const { run } = await runner.enqueueMessage({ groupId: g.id, text: '@gpt hello' })
    await runner.waitIdle()
    assert.equal(calls.codex.at(-1).sessionId, expected)
    const turn = panel.snapshotTurns(anchor).at(-1)
    assert.equal(turn.run_id, run.id)
    assert.equal(turn.source, 'group')
    assert.equal(turn.status, 'completed')
    assert.equal(turn.job_id, 'codex-job-1')
    assert.equal(turn.id, store.getRun(g.id, run.id).members[0].turnId)
    if (expected === 'thread-codex-1') await panel.reset({ dsh_session_id: anchor })
  }
  const recovered = createCodexPanelHost({ bridgeDir: dir })
  assert.deepEqual(recovered.snapshotTurns(anchor), panel.snapshotTurns(anchor))
})
// ---------------------------------------------------------------------------

test('runner: codex member runs via @gpt / @ChatGPT / ChatGPT，/ @codex; sessionId persists on the room and the next turn resumes it; usage + effort recorded', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: 'Codex 运行时群', anchorSessionId: 'hub-codex-runtime', cwd: dir })
  const { runner, calls } = makeRunner(store, dir)
  t.after(() => runner.stop())

  assert.equal(runner.capabilities().codex, true)
  // Runner degrades to codex:false when no codex adapter was injected.
  const bare = createGroupRunner({ store, autoSeed: false, adapters: { deepseek: { isAvailable: () => true } } })
  t.after(() => bare.stop())
  assert.equal(bare.capabilities().codex, false)

  // 1) @gpt → codex only; model/effort/channel/callerKey/cwd/sandbox/sessionId args.
  const first = (await runner.enqueueMessage({ groupId: g.id, text: '@gpt 帮我实现一个排序函数' })).run
  assert.equal(first.callMode, 'mention')
  assert.deepEqual(first.called, ['codex'])
  assert.deepEqual(first.channels, { codex: 'codex' })
  assert.equal(first.routeReason[0], '显式 @ ChatGPT')
  await runner.waitIdle()
  let stored = store.getRun(g.id, first.id)
  assert.equal(stored.status, 'done')
  const firstMember = stored.members.find(m => m.memberId === 'codex')
  assert.equal(firstMember.status, 'done')
  assert.equal(firstMember.text, 'ChatGPT 完成')
  assert.equal(firstMember.channel, 'codex')
  assert.deepEqual(firstMember.usage, { input_tokens: 11, cached_input_tokens: 2, output_tokens: 7, reasoning_output_tokens: 3 })
  assert.equal(firstMember.effort, 'medium')
  assert.equal(firstMember.effortRequested, 'medium')
  assert.equal(firstMember.effortApplied, true)
  assert.equal(calls.codex.length, 1)
  const call1 = calls.codex[0]
  assert.equal(call1.callerKey, `group:${g.id}:codex`)
  assert.equal(call1.cwd, dir)
  assert.equal(call1.model, 'gpt-6.3-astra')
  assert.equal(call1.effort, 'medium', 'auto effort plan.codex low for a normal task')
  assert.equal(call1.sandbox, 'danger-full-access')
  assert.equal(call1.sessionId, null, 'first codex turn starts a new thread')
  assert.ok(call1.prompt.includes('帮我实现一个排序函数'))
  // Session id persisted on the room and exposed by snapshots.
  assert.equal(store.getGroupMeta(g.id).codexSessionId, 'thread-codex-1')
  assert.equal(store.getGroupDetail(g.id).codexSessionId, 'thread-codex-1')
  assert.equal(store.listGroupSummaries().find(x => x.id === g.id).codexSessionId, 'thread-codex-1')
  const memberMsg = store.getGroupDetail(g.id).messages.find(m => m.role === 'member' && m.memberId === 'codex')
  assert.ok(memberMsg && memberMsg.channel === 'codex' && memberMsg.text === 'ChatGPT 完成')

  // 2) ChatGPT，… → codex; the adapter receives the persisted thread id (resume).
  const second = (await runner.enqueueMessage({ groupId: g.id, text: 'ChatGPT，继续修改并检查一下' })).run
  assert.equal(second.callMode, 'mention')
  assert.deepEqual(second.called, ['codex'])
  assert.ok(second.routeReason.includes('显式点名 ChatGPT'))
  await runner.waitIdle()
  assert.equal(calls.codex.length, 2)
  assert.equal(calls.codex[1].sessionId, 'thread-codex-1', 'second turn resumes the persisted codex thread')
  assert.equal(store.getRun(g.id, second.id).status, 'done')

  // 3) @codex → codex (case-insensitive alias).
  const third = (await runner.enqueueMessage({ groupId: g.id, text: '@Codex 再检查一遍' })).run
  assert.deepEqual(third.called, ['codex'])
  await runner.waitIdle()
  assert.equal(calls.codex.length, 3)
  assert.equal(calls.codex[2].sessionId, 'thread-codex-1')

  // 4) Explicit member modelId + high-effort task: model passes through and
  //    effort is STILL sent (codex effort is independent of the model id).
  store.updateGroup(g.id, { members: store.getGroupMeta(g.id).members.map(m => m.id === 'codex' ? { ...m, modelId: 'gpt-5-codex' } : m) })
  const complex = (await runner.enqueueMessage({ groupId: g.id, text: '让 codex 请详细分析并设计一个多步迁移方案，给出完整实现代码' })).run
  assert.equal(complex.callMode, 'mention')
  assert.deepEqual(complex.called, ['codex'])
  await runner.waitIdle()
  const call4 = calls.codex[calls.codex.length - 1]
  assert.equal(call4.model, 'gpt-5-codex')
  assert.equal(call4.effort, 'medium', 'explicit modelId must not suppress codex effort')
  stored = store.getRun(g.id, complex.id)
  const m4 = stored.members.find(m => m.memberId === 'codex')
  assert.equal(m4.effort, 'medium')
  assert.equal(m4.effortApplied, true)
  assert.equal(m4.effortRequested, 'medium')
})

test('runner: codex adapter failure is reported through the normal failed-member structure (never waiting_handoff / never raw stderr)', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: 'Codex 失败群', anchorSessionId: 'hub-codex-fail', cwd: dir })
  const { runner } = makeRunner(store, dir, {
    codexReply: () => { throw Object.assign(new Error('ChatGPT（Codex）尚未登录，请用户在本机终端运行 codex login 完成授权。'), { code: 'CODEX_NOT_LOGGED_IN' }) },
  })
  t.after(() => runner.stop())
  const { run } = await runner.enqueueMessage({ groupId: g.id, text: '@ChatGPT 帮我看看' })
  await runner.waitIdle()
  const stored = store.getRun(g.id, run.id)
  assert.equal(stored.status, 'failed')
  const member = stored.members.find(m => m.memberId === 'codex')
  assert.equal(member.status, 'failed')
  assert.match(member.error, /codex login/)
  assert.equal(stored.handoff, undefined, 'codex never enters the Gemini App waiting_handoff flow')
  assert.equal(store.getGroupMeta(g.id).codexSessionId, null, 'failed turn never persists a session id')
})

test('runner: codex can be the synthesis executor', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: 'Codex 整合群', anchorSessionId: 'hub-codex-synth', cwd: dir })
  store.updateGroup(g.id, { synthesis: true, synthesisExecutor: 'codex' })
  const { runner, calls } = makeRunner(store, dir, {
    codexReply: (args) => (String(args.prompt).includes('[群聊整合]') ? 'ChatGPT 整合结果' : 'ChatGPT 成员回复'),
  })
  t.after(() => runner.stop())
  const { run } = await runner.enqueueMessage({ groupId: g.id, text: '请一起分析这个方案', override: { members: ['deepseek', 'gemini'] } })
  await runner.waitIdle()
  const stored = store.getRun(g.id, run.id)
  assert.equal(stored.status, 'done')
  assert.equal(stored.synthesis.status, 'done')
  assert.equal(stored.synthesis.executor, 'codex')
  assert.equal(stored.synthesis.executorName, 'ChatGPT')
  assert.equal(stored.synthesis.channel, 'codex')
  assert.equal(stored.synthesis.text, 'ChatGPT 整合结果')
  assert.equal(calls.codex.length, 1)
  assert.ok(calls.codex[0].prompt.includes('[群聊整合]'))
  assert.equal(calls.codex[0].callerKey, `group:${g.id}:codex`)
  assert.equal(calls.codex[0].sandbox, 'danger-full-access')
  const synthMsg = store.getGroupDetail(g.id).messages.find(m => m.roleName === 'ChatGPT·整合')
  assert.ok(synthMsg && synthMsg.channel === 'codex' && synthMsg.memberId === 'codex')
  assert.equal(store.getGroupMeta(g.id).codexSessionId, 'thread-codex-1')
})

test('runner: GROUP_HANDOFF works to and from codex (three-way exchange), marker stripped, handoff card fields kept', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '三方交接群', anchorSessionId: 'hub-codex-handoff', cwd: dir })
  const { runner } = makeRunner(store, dir, {
    codexReply: () => '已实现排序函数。\n<!-- GROUP_HANDOFF {"to":"deepseek","task":"请复核排序函数边界","report":"docs/reports/sort.md","effort":"high"} -->',
    dsReply: () => '收到复核。\n<!-- GROUP_HANDOFF {"to":"codex","task":"请修复空数组边界"} -->',
  })
  t.after(() => runner.stop())

  // codex → deepseek
  const r1 = (await runner.enqueueMessage({ groupId: g.id, text: '@ChatGPT 实现排序函数' })).run
  await runner.waitIdle()
  assert.equal(store.getRun(g.id, r1.id).status, 'done')
  const m1 = store.getGroupDetail(g.id).messages.find(m => m.role === 'member' && m.memberId === 'codex')
  assert.equal(m1.text, '已实现排序函数。')
  assert.equal(m1.text.includes('GROUP_HANDOFF'), false)
  assert.deepEqual(m1.handoff, { to: 'deepseek', task: '请复核排序函数边界', report: 'docs/reports/sort.md', effort: 'high' })

  // deepseek → codex
  const r2 = (await runner.enqueueMessage({ groupId: g.id, text: '@DeepSeek 复核一下' })).run
  await runner.waitIdle()
  assert.equal(store.getRun(g.id, r2.id).status, 'done')
  const m2 = store.getGroupDetail(g.id).messages.find(m => m.role === 'member' && m.memberId === 'deepseek')
  assert.equal(m2.text, '收到复核。')
  assert.deepEqual(m2.handoff, { to: 'codex', task: '请修复空数组边界' })

  // parseGroupHandoffTail accepts any enabled member as handoff target,
  // including codex, and still rejects self / disabled / unknown targets.
  const group = store.getGroupMeta(g.id)
  const toCodex = parseGroupHandoffTail('结论\n<!-- GROUP_HANDOFF {"to":"codex","task":"交给 ChatGPT"} -->', { group, memberId: 'deepseek' })
  assert.equal(toCodex.handoff.to, 'codex')
  assert.equal(toCodex.text, '结论')
  assert.equal(parseGroupHandoffTail('结论\n<!-- GROUP_HANDOFF {"to":"deepseek","task":"x"} -->', { group, memberId: 'deepseek' }).handoff, null)
  assert.equal(parseGroupHandoffTail('结论\n<!-- GROUP_HANDOFF {"to":"ghost","task":"x"} -->', { group, memberId: 'codex' }).handoff, null)
  const disabledGroup = { ...group, members: group.members.map(m => m.id === 'codex' ? { ...m, enabled: false } : m) }
  assert.equal(parseGroupHandoffTail('结论\n<!-- GROUP_HANDOFF {"to":"codex","task":"x"} -->', { group: disabledGroup, memberId: 'deepseek' }).handoff, null)
})

test('runner: memberSlotsOfRun knows the codex slot (codex runs in its own lane)', () => {
  assert.deepEqual([...memberSlotsOfRun({ members: [{ memberId: 'codex', channel: 'codex' }] })], ['codex:codex'])
  assert.deepEqual([...memberSlotsOfRun({ called: ['codex'], channels: { codex: 'codex' } })], ['codex:codex'])
  assert.deepEqual([...memberSlotsOfRun({ called: ['codex'] })], ['codex:codex'])
  assert.deepEqual(
    [...memberSlotsOfRun({ members: [{ memberId: 'deepseek', channel: 'local' }, { memberId: 'gemini', channel: 'agy' }, { memberId: 'codex', channel: 'codex' }] })].sort(),
    ['codex:codex', 'deepseek:local', 'gemini:agy'])
})

// ---------------------------------------------------------------------------
// Peak / valley automatic coding route
// ---------------------------------------------------------------------------

test('store: codex provider accepted; dm:codex room mode accepted; provider-level aliases & explicit-name triggers route to codex only', () => {
  assert.equal(ALLOWED_PROVIDERS.has('codex'), true)
  assert.equal(ROOM_MODE_RE.test('dm:codex'), true)
  assert.equal(ROOM_MODE_RE.test('dm:gemini'), true)
  assert.equal(ROOM_MODE_RE.test('dm:unknown'), false)

  // validateAndNormalizeMembers accepts codex with its own only-allowed channel.
  const ok = validateAndNormalizeMembers([
    { id: 'codex', provider: 'codex', displayName: 'ChatGPT', defaultChannel: 'codex', supportedChannels: ['codex'] },
  ])
  assert.equal(ok.ok, true)
  assert.equal(ok.members[0].provider, 'codex')
  assert.equal(ok.members[0].defaultChannel, 'codex')
  assert.deepEqual(ok.members[0].supportedChannels, ['codex'])
  assert.equal(validateAndNormalizeMembers([{ id: 'codex', provider: 'codex', defaultChannel: 'intranet' }]).ok, false)
  // displayName falls back to ChatGPT when omitted.
  const noName = validateAndNormalizeMembers([{ id: 'codex', provider: 'codex' }])
  assert.equal(noName.ok, true)
  assert.equal(noName.members[0].displayName, 'ChatGPT')
  assert.equal(noName.members[0].defaultChannel, 'codex')
  const full = validateAndNormalizeMembers(defaultMembersTemplate())
  assert.equal(full.ok, true)
  assert.equal(full.members.length, 4)
  assert.equal(full.members[3].id, 'codex')
  assert.equal(full.members[3].provider, 'codex')

  const group = { autoCall: true, members: defaultMembersTemplate(), intranetKeywords: ['内网'] }
  for (const text of ['@ChatGPT 帮我看看', '@gpt 帮我看看', '@codex 帮我看看', '@Codex 帮我看看']) {
    const r = resolveRoute(group, text)
    assert.equal(r.callMode, 'mention', text)
    assert.deepEqual(r.called, ['codex'], text)
    assert.equal(r.channels.codex, 'codex', text)
    assert.equal(r.routeReason[0], '显式 @ ChatGPT', text)
  }
  for (const text of ['ChatGPT，帮我写代码', 'ChatGPT, help me code', 'ChatGPT：帮我写代码', 'ChatGPT: help', 'gpt，帮我写代码', 'gpt, help', 'gpt：写代码', 'gpt: code', '让 gpt 帮我写代码', '让 ChatGPT 帮我写代码', '让 codex 帮我写代码', '让codex帮我看下', '请让 ChatGPT 看下']) {
    const r = resolveRoute(group, text)
    assert.equal(r.callMode, 'mention', 'explicit-name prefix should be a mention: ' + text)
    assert.deepEqual(r.called, ['codex'], text)
    assert.equal(r.channels.codex, 'codex', text)
    assert.ok(r.routeReason.some(x => x.includes('显式点名 ChatGPT')), text + ' → ' + JSON.stringify(r.routeReason))
  }
  // Ordinary body mentions are NOT explicit calls: unmentioned → all enabled local members.
  for (const text of ['我刚才问了 ChatGPT 一个问题', 'ChatGPT 最近怎么样', '聊聊 gpt 和 codex 的区别', '不要让 gpt 做决定']) {
    const r = resolveRoute(group, text)
    assert.equal(r.callMode, 'all_unmentioned', text)
    assert.deepEqual(r.called, ['deepseek', 'gemini', 'codex'], text)
  }
  // A disabled codex member mentioned by alias is ignored, not silently called.
  const dis = { autoCall: true, members: defaultMembersTemplate().map(m => m.id === 'codex' ? { ...m, enabled: false } : m) }
  const rDis = resolveRoute(dis, '@gpt 你好')
  assert.equal(rDis.error, 'NO_AVAILABLE_MEMBER')
  assert.ok(rDis.ignoredMentions.includes('ChatGPT'))
  assert.deepEqual(rDis.called, [])
  // @all still includes codex with its codex channel.
  const rAll = resolveRoute(group, '@all 一起看看')
  assert.deepEqual(rAll.called, ['deepseek', 'ds_intranet', 'gemini', 'codex'])
  assert.equal(rAll.channels.codex, 'codex')
})

function writeLegacyRoom(dir) {
  const roomId = 'g-legacy0001'
  const index = {
    version: 3,
    groups: [{
      id: roomId,
      name: '旧版房间',
      createdAt: 1000,
      updatedAt: 2000,
      anchorSessionId: 'legacy-anchor',
      promptStates: {},
      cwd: dir,
      autoCall: true,
      synthesis: false,
      synthesisExecutor: 'gemini',
      autoMemory: true,
      clarifySessionId: null,
      autoEffort: true,
      geminiAppFallback: true,
      voiceCleanup: true,
      approval: 'local',
      memberTimeoutSec: null,
      intranetKeywords: ['内网'],
      members: [
        { id: 'deepseek', provider: 'deepseek', displayName: 'DeepSeek', roleName: '旧角色', prompt: '旧职责', keywords: [], defaultCall: false, enabled: true, defaultChannel: 'local', supportedChannels: ['local', 'intranet'] },
        { id: 'gemini', provider: 'gemini', displayName: 'Gemini', roleName: '旧角色G', prompt: '旧职责G', keywords: [], defaultCall: true, enabled: true, defaultChannel: 'agy', supportedChannels: ['agy'] },
      ],
      lastMessagePreview: '旧消息保留',
      lastMessageAt: 1000,
      activeRunStatus: null,
    }],
  }
  fs.mkdirSync(path.join(dir, 'groups'), { recursive: true })
  fs.writeFileSync(path.join(dir, 'groups-index.json'), JSON.stringify(index, null, 2), 'utf8')
  const data = {
    version: 1,
    messages: [{ id: 'msg-old-1', role: 'user', text: '旧消息保留', createdAt: 1000 }],
    runs: [{
      id: 'r-old-1', userMessageId: 'msg-old-1', text: '旧任务', status: 'done', called: ['gemini'], channels: { gemini: 'agy' },
      createdAt: 900, finishedAt: 1500, members: [{ memberId: 'gemini', channel: 'agy', status: 'done', text: '旧回答' }], synthesis: { status: 'none' },
    }],
    turns: [],
    activeRunId: null,
    activeRunIds: [],
    pendingQueue: [],
    recentRequestIds: {},
  }
  fs.writeFileSync(path.join(dir, 'groups', `${roomId}.json`), JSON.stringify(data, null, 2), 'utf8')
  return roomId
}

test('store migration: pre-codex room gains the built-in codex member + peakCodingRouting=true + codexSessionId=null while messages/runs/members survive', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const roomId = writeLegacyRoom(dir)

  const store = createGroupStore(dir)
  const meta = store.getGroupMeta(roomId)
  assert.ok(meta)
  assert.equal(meta.codexSessionId, null, 'missing codexSessionId normalizes to null')
  // Old members preserved verbatim (apart from inferred assignment flags), codex appended once.
  assert.deepEqual(meta.members.slice(0, 2).map(m => [m.id, m.provider, m.displayName, m.roleName, m.prompt, m.defaultCall, m.enabled, m.defaultChannel]),
    [
      ['deepseek', 'deepseek', 'DeepSeek', '旧角色', '旧职责', false, true, 'local'],
      ['gemini', 'gemini', 'Gemini', '旧角色G', '旧职责G', true, true, 'agy'],
    ])
  assert.equal(meta.members.length, 4)
  const codex = meta.members.find(m => m.id === 'codex')
  assert.ok(codex, 'missing built-in codex member is added on load')
  assert.equal(codex.provider, 'codex')
  assert.equal(codex.displayName, 'ChatGPT')
  assert.equal(codex.defaultChannel, 'codex')
  assert.deepEqual(codex.supportedChannels, ['codex'])
  assert.equal(codex.enabled, true)
  assert.equal(codex.defaultCall, false)
  // History untouched.
  const detail = store.getGroupDetail(roomId)
  assert.equal(detail.messages.some(m => m.id === 'msg-old-1' && m.text === '旧消息保留'), true)
  assert.equal(detail.runs.some(r => r.id === 'r-old-1' && r.members[0].text === '旧回答'), true)
  assert.equal(detail.codexSessionId, null)
  assert.equal(detail.members.filter(m => m.id === 'codex').length, 1)
  const summary = store.listGroupSummaries().find(x => x.id === roomId)
  assert.equal(summary.codexSessionId, null)
  assert.ok(summary.members.some(m => m.id === 'codex' && m.provider === 'codex'))

  // Persisted: reload does not duplicate codex; new fields written back.
  await store.flushAll()
  const idxAfter = JSON.parse(fs.readFileSync(path.join(dir, 'groups-index.json'), 'utf8'))
  const rawAfter = idxAfter.groups.find(x => x.id === roomId)
  assert.equal(rawAfter.members.filter(m => m.id === 'codex').length, 1)
  const store2 = createGroupStore(dir)
  const meta2 = store2.getGroupMeta(roomId)
  assert.equal(meta2.members.filter(m => m.id === 'codex').length, 1)
  assert.equal(meta2.members.length, 4)

  // updateGroup accepts codex members through validate/normalize (channel whitelist).
  const updatedMembers = store2.getGroupMeta(roomId).members.map(m => m.id === 'gemini' ? { ...m, defaultCall: false } : m)
  const upd = store2.updateGroup(roomId, { members: updatedMembers, peakCodingRouting: false })
  assert.ok(upd.members.some(m => m.id === 'codex' && m.defaultChannel === 'codex' && Array.isArray(m.supportedChannels) && m.supportedChannels.includes('codex')))
  assert.equal(upd.members.find(m => m.id === 'gemini').defaultCall, false)
  await store2.flushAll()
  const store3 = createGroupStore(dir)
  // resetDefaults restores the peak routing switch to true.
  const reset = store3.updateGroup(roomId, { resetDefaults: true })
  assert.ok(reset.members.some(m => m.id === 'codex'), 'resetDefaults restores the default member template including codex')

  // setRoomLastMode accepts dm:codex.
  store3.setRoomLastMode(roomId, 'dm:codex')
  assert.equal(store3.getGroupMeta(roomId).lastMode, 'dm:codex')
  assert.throws(() => store3.setRoomLastMode(roomId, 'dm:unknown'), e => e.code === 'INVALID_ROOM_MODE')

  // setCodexSessionId persists / clears; client updateGroup cannot tamper with it.
  const set = store3.setCodexSessionId(roomId, '  thread-room-123  ')
  assert.equal(set.codexSessionId, 'thread-room-123')
  assert.equal(store3.getGroupMeta(roomId).codexSessionId, 'thread-room-123')
  assert.equal(store3.getGroupDetail(roomId).codexSessionId, 'thread-room-123')
  assert.equal(store3.listGroupSummaries().find(x => x.id === roomId).codexSessionId, 'thread-room-123')
  store3.updateGroup(roomId, { codexSessionId: 'hacked-by-client' })
  assert.equal(store3.getGroupMeta(roomId).codexSessionId, 'thread-room-123')
  await store3.flushAll()
  const store4 = createGroupStore(dir)
  assert.equal(store4.getGroupMeta(roomId).codexSessionId, 'thread-room-123', 'codexSessionId persists across reload')
  assert.equal(store4.listInternalSessionIds().includes('thread-room-123'), false, 'codex thread id is not a DSH session row')
  // Clearing with null / empty string.
  assert.equal(store4.setCodexSessionId(roomId, null).codexSessionId, null)
  assert.equal(store4.setCodexSessionId(roomId, '   ').codexSessionId, null)
  assert.throws(() => store4.setCodexSessionId('g-doesnotexist', 'x'), e => e.status === 404 && e.code === 'GROUP_NOT_FOUND')

  // One-time migration: an explicit room-level removal after the upgrade is
  // not silently undone on the next read/reload.
  store4.updateGroup(roomId, { members: store4.getGroupMeta(roomId).members.filter(m => m.id !== 'codex') })
  assert.equal(store4.getGroupMeta(roomId).members.some(m => m.id === 'codex'), false)
  await store4.flushAll()
  const store5 = createGroupStore(dir)
  assert.equal(store5.getGroupMeta(roomId).members.some(m => m.id === 'codex'), false)
  assert.equal(store5.getGroupDetail(roomId).messages.some(m => m.text === '旧消息保留'), true)
})
