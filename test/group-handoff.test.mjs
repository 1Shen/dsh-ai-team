// Synthetic numeric strings for redaction tests only.
const sampleDigits1 = String(1).padStart(8, '0')
const sampleDigits2 = String(2).padStart(8, '0')
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { createGroupStore, redactSensitiveText, detectSensitiveContent } from '../group-store.js'
import { createGroupRunner, HANDOFF_SKIP_ERROR, HANDOFF_WAIT_REASON, MAX_HANDOFF_PROMPT_CHARS } from '../group-runner.js'
import { buildInboxItems } from '../group-inbox.js'

function makeTempDir(prefix = 'dsh-grp-handoff-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

const EXHAUSTED = Object.freeze({
  ok: true, available: true, weeklyRemaining: 0, fiveHourRemaining: 0.42,
  weeklyResetAt: '2026-12-26T07:02:00.000Z', fiveHourResetAt: '2026-12-19T12:02:00.000Z', exhausted: true, cached: false,
})
const HEALTHY = Object.freeze({
  ok: true, available: true, weeklyRemaining: 0.8, fiveHourRemaining: 0.7,
  weeklyResetAt: '2026-12-26T07:02:00.000Z', fiveHourResetAt: '2026-12-19T12:02:00.000Z', exhausted: false, cached: false,
})
const UNKNOWN = Object.freeze({
  ok: true, available: false, weeklyRemaining: null, fiveHourRemaining: null,
  weeklyResetAt: null, fiveHourResetAt: null, exhausted: false, error: 'failed', cached: false,
})

async function caught(promise) {
  try { await promise; return null } catch (err) { return err }
}

function makeHarness(t, options = {}) {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '员工协作群', hubSessionId: 'hub-1', cwd: dir })
  const groupPatch = {}
  if (options.synthesis !== undefined) {
    groupPatch.synthesis = options.synthesis
    // These regression tests exercise the DeepSeek synthesis path explicitly;
    // v21 changed the default executor to Gemini (covered by v21 tests).
    groupPatch.synthesisExecutor = 'deepseek'
  }
  if (options.autoMemory !== undefined) groupPatch.autoMemory = options.autoMemory
  if (options.geminiAppFallback !== undefined) groupPatch.geminiAppFallback = options.geminiAppFallback
  if (Object.keys(groupPatch).length) store.updateGroup(g.id, groupPatch)

  const calls = { gemini: [], deepseek: [], synth: [], quota: [], quotaArgs: [] }
  let quotaReply = options.quota === undefined ? null : options.quota
  const quotaProbe = options.noQuotaProbe === true ? null : {
    async getQuota(args) {
      calls.quota.push(args || {})
      calls.quotaArgs.push(args || {})
      if (typeof quotaReply === 'function') return await quotaReply(args, calls)
      return quotaReply
    },
  }
  const adapters = {
    deepseek: {
      isAvailable: () => true,
      async callLocal({ prompt, requestId, effort, signal }) {
        if (typeof requestId === 'string' && requestId.endsWith(':synthesis')) {
          calls.synth.push({ prompt, effort })
          if (options.dsSynthImpl) return await options.dsSynthImpl({ prompt, effort, signal })
          return { text: 'DeepSeek 整合：先做卡片布局，再补设置页。' }
        }
        calls.deepseek.push({ prompt, effort })
        if (options.dsImpl) return await options.dsImpl({ prompt, effort, signal })
        return { text: 'DeepSeek 结果：已完成分析并给出实现方案。' }
      },
      cancelLocal() {},
    },
    gemini: {
      isAvailable: () => true,
      async call(args) {
        calls.gemini.push(args)
        if (options.geminiImpl) return await options.geminiImpl(args)
        return { text: 'Gemini 结果：视觉与交互设计建议。' }
      },
      cancel() { calls.geminiCancel = (calls.geminiCancel || 0) + 1 },
    },
    relay: { isAvailable: () => false },
  }
  const runner = createGroupRunner({
    store, autoSeed: false, adapters, geminiQuota: quotaProbe,
    memberTimeoutMsOverride: options.timeoutMs || 2000,
    geminiBusyWaitMs: options.geminiBusyWaitMs === undefined ? 50 : options.geminiBusyWaitMs,
    geminiBusyRetryMs: options.geminiBusyRetryMs === undefined ? 5 : options.geminiBusyRetryMs,
  })
  t.after(() => runner.stop())
  return {
    dir, store, g, runner, calls, adapters,
    setQuota: (v) => { quotaReply = v },
  }
}

function memberOf(run, id) { return run.members.find(m => m.memberId === id) }
function messagesOf(store, gid) { return store.getGroupDetail(gid).messages }

test('precheck exhausted → Gemini member needs_handoff without calling agy; DeepSeek finishes; synthesis paused; activeRunId/queue kept; import resumes synthesis + advances queue', async (t) => {
  const h = makeHarness(t, { synthesis: true, quota: EXHAUSTED })
  const first = await h.runner.enqueueMessage({
    groupId: h.g.id,
    text: '请一起设计设置页并写实现代码',
    override: { members: ['deepseek', 'gemini'] },
    requestId: 'req-handoff-1',
  })
  const runId = first.run.id
  // The Gemini precheck may finish before enqueueMessage returns; wait for idle.
  await h.runner.waitIdle()

  assert.equal(h.calls.gemini.length, 0, 'precheck hit must NOT spawn the Gemini/agy turn')
  assert.equal(h.calls.quota.length, 1)
  assert.equal(h.calls.deepseek.length, 1, 'the other member still completes normally')
  assert.equal(h.calls.synth.length, 0, 'synthesis must not start while waiting for handoff')

  const run = h.store.getRun(h.g.id, runId)
  assert.equal(run.status, 'waiting_handoff')
  assert.equal(run.handoff.state, 'waiting')
  assert.equal(run.handoff.memberId, 'gemini')
  assert.equal(run.synthesis.status, 'none')
  assert.equal(h.store.getGroupQueueState(h.g.id).activeRunId, runId, 'activeRunId stays on the waiting run')
  assert.equal(h.store.getGroupMeta(h.g.id).activeRunStatus, 'waiting_handoff')

  const gem = memberOf(run, 'gemini')
  assert.equal(gem.status, 'needs_handoff')
  assert.equal(gem.waitReason, HANDOFF_WAIT_REASON)
  assert.equal(gem.attempts, 0, 'a precheck hit never attempts the agy call')
  assert.equal(gem.handoff.reason, 'quota_exhausted')
  assert.equal(gem.handoff.createdAt > 0, true)
  assert.equal(gem.handoff.retryCount, 0)
  assert.deepEqual(gem.handoff.quota, {
    weeklyRemaining: 0, fiveHourRemaining: 0.42,
    weeklyResetAt: '2026-12-26T07:02:00.000Z', fiveHourResetAt: '2026-12-19T12:02:00.000Z',
  })
  assert.equal(gem.text, undefined)
  assert.equal(gem.error, undefined)
  // Prompt = the same v20 slim prompt a normal call would receive: first-use [群聊设定] + [共享记忆] + user text.
  for (const marker of ['[群聊设定 · 员工协作群] 分工：规划/调研/设计/整合（', '语气：Gemini · 工作模式：', '[共享记忆]', '请一起设计设置页并写实现代码', '规则：只答自己职责，不替他人发言，不泄密；长交付落盘 docs/reports/；需交接时末尾附单行 GROUP_HANDOFF。']) {
    assert.ok(gem.handoff.prompt.includes(marker), 'handoff prompt missing section ' + marker)
  }
  // Disk persistence holds the same redacted prompt (no raw secrets anywhere).
  await h.store.flushAll()
  const disk = fs.readFileSync(path.join(h.dir, 'groups', `${h.g.id}.json`), 'utf8')
  assert.ok(disk.includes('"status":"waiting_handoff"') || disk.includes('"status": "waiting_handoff"'))
  const diskRun = JSON.parse(disk).runs.find(r => r.id === runId)
  assert.ok(diskRun.members.find(m => m.memberId === 'gemini').handoff.prompt.length > 100, 'prompt persisted on disk')

  const ds = memberOf(run, 'deepseek')
  assert.equal(ds.status, 'done')
  assert.ok(ds.text.includes('DeepSeek 结果'))
  let msgs = messagesOf(h.store, h.g.id)
  assert.equal(msgs.filter(m => m.role === 'member' && m.memberId === 'gemini').length, 0)
  assert.equal(msgs.filter(m => m.roleName === 'DeepSeek·整合').length, 0)

  // P0 inbox projection: exactly one gemini_handoff, summary only — never the full prompt.
  let items = buildInboxItems({ store: h.store, runner: h.runner })
  const handoffItems = items.filter(it => it.type === 'gemini_handoff')
  assert.equal(handoffItems.length, 1)
  assert.equal(handoffItems[0].runId, runId)
  assert.equal(handoffItems[0].memberId, 'gemini')
  assert.equal(handoffItems[0].groupId, h.g.id)
  assert.equal(handoffItems[0].hasCode, false)
  assert.equal('handoff' in handoffItems[0], false)
  assert.equal(JSON.stringify(handoffItems[0]).includes('[群聊设定'), false)

  // A new message while waiting queues; it must not start concurrently.
  const second = await h.runner.enqueueMessage({ groupId: h.g.id, text: '第二条排队消息', override: { members: ['deepseek'] }, requestId: 'req-handoff-2' })
  assert.equal(h.calls.deepseek.length, 1, 'queued while waiting: no new run starts')
  assert.equal(h.store.getGroupQueueState(h.g.id).activeRunId, runId)
  assert.deepEqual(h.store.getGroupQueueState(h.g.id).pendingQueue, [second.run.id])

  // Import the pasted reply → member done, message channel gemini-app, synthesis runs, then the queue advances.
  const trimmedImport = '  Gemini App 手动回复：采用左侧导航 + 卡片表单。  '
  const imported = await h.runner.importGeminiAppReply({ groupId: h.g.id, runId, memberId: 'gemini', text: trimmedImport })
  assert.equal(imported.outcome, 'imported')
  await h.runner.waitIdle()

  const done = h.store.getRun(h.g.id, runId)
  assert.equal(done.status, 'done')
  assert.equal(done.synthesis.status, 'done')
  assert.equal(done.finalAnswerText, 'DeepSeek 整合：先做卡片布局，再补设置页。')
  assert.ok(done.memoryId, 'auto task memory saved for the final answer')
  assert.equal(done.handoff.state, 'imported')
  assert.equal(h.calls.synth.length, 1)
  assert.ok(h.calls.synth[0].prompt.startsWith('[群聊整合]'))
  assert.ok(h.calls.synth[0].prompt.includes('- Gemini：Gemini App 手动回复：采用左侧导航 + 卡片表单。'))
  assert.ok(h.calls.synth[0].prompt.includes('- DeepSeek：DeepSeek 结果'))
  assert.equal(h.calls.synth[0].effort, 'high', 'synthesis stays high when autoEffort is on')
  const doneGem = memberOf(done, 'gemini')
  assert.equal(doneGem.status, 'done')
  assert.equal(doneGem.channel, 'gemini-app')
  assert.equal(doneGem.text, 'Gemini App 手动回复：采用左侧导航 + 卡片表单。')
  assert.ok(doneGem.handoff.importedAt > 0)
  assert.equal(doneGem.handoff.channel, 'gemini-app')
  assert.equal(doneGem.handoff.reason, 'quota_exhausted')
  assert.equal(doneGem.effort, done.effortPlan.gemini, 'planned effort fields are preserved on import')
  assert.equal(doneGem.effortRequested, done.effortPlan.gemini)
  assert.equal(doneGem.effortApplied, null)

  msgs = messagesOf(h.store, h.g.id)
  const gemMsgs = msgs.filter(m => m.role === 'member' && m.memberId === 'gemini')
  assert.equal(gemMsgs.length, 1)
  assert.equal(gemMsgs[0].channel, 'gemini-app')
  assert.equal(gemMsgs[0].runId, runId)
  assert.equal(gemMsgs[0].status, 'done')
  assert.equal(gemMsgs[0].text, 'Gemini App 手动回复：采用左侧导航 + 卡片表单。')
  assert.ok(gemMsgs[0].roleName, 'roleName is preserved on the imported message')
  assert.equal(gemMsgs[0].displayName, 'Gemini')
  const synthMsgs = msgs.filter(m => m.roleName === 'DeepSeek·整合')
  assert.equal(synthMsgs.length, 1)
  assert.equal(synthMsgs[0].channel, 'local')
  assert.equal(h.calls.deepseek.length, 2, 'queued second run started and finished after import')
  const secondRun = h.store.getRun(h.g.id, second.run.id)
  assert.equal(secondRun.status, 'done')
  assert.equal(h.store.getGroupQueueState(h.g.id).activeRunId, null)
  assert.equal(h.store.getGroupMeta(h.g.id).activeRunStatus, null)

  items = buildInboxItems({ store: h.store, runner: h.runner })
  assert.equal(items.some(it => it.type === 'gemini_handoff'), false)

  // Repeated import: conflict, no duplicate message/synthesis.
  const msgCountBefore = messagesOf(h.store, h.g.id).length
  const dup = await caught(h.runner.importGeminiAppReply({ groupId: h.g.id, runId, memberId: 'gemini', text: '再次导入' }))
  assert.ok(dup)
  assert.equal(dup.status, 409)
  assert.ok(['HANDOFF_ALREADY_IMPORTED', 'HANDOFF_NOT_WAITING'].includes(dup.code))
  assert.equal(messagesOf(h.store, h.g.id).length, msgCountBefore)
  assert.equal(h.calls.synth.length, 1)
})

test('pure Gemini (synthesis on, only one member) import → done with the imported text; no synthesis; finalAnswerText/memory set', async (t) => {
  const h = makeHarness(t, { synthesis: true, quota: EXHAUSTED })
  const { run } = await h.runner.enqueueMessage({ groupId: h.g.id, text: '@Gemini 只做一次界面文案建议', override: { members: ['gemini'] } })
  await h.runner.waitIdle()
  assert.equal(h.calls.gemini.length, 0)
  assert.equal(h.calls.deepseek.length, 0)
  const waiting = h.store.getRun(h.g.id, run.id)
  assert.equal(waiting.status, 'waiting_handoff')
  assert.equal(waiting.called.length, 1)

  const imported = await h.runner.importGeminiAppReply({ groupId: h.g.id, runId: run.id, memberId: 'gemini', text: '  只有 Gemini 的导入结果。  ' })
  assert.equal(imported.outcome, 'imported')
  await h.runner.waitIdle()
  const done = h.store.getRun(h.g.id, run.id)
  assert.equal(done.status, 'done')
  assert.equal(done.synthesis.status, 'none')
  assert.equal(done.finalAnswerText, '只有 Gemini 的导入结果。')
  assert.equal(h.calls.synth.length, 0)
  assert.equal(h.calls.deepseek.length, 0)
  assert.equal(h.calls.gemini.length, 0)
  const msgs = messagesOf(h.store, h.g.id)
  assert.equal(msgs.filter(m => m.role === 'member' && m.memberId === 'gemini').length, 1)
  assert.equal(msgs.find(m => m.role === 'member' && m.memberId === 'gemini').text, '只有 Gemini 的导入结果。')
  assert.ok(done.memoryId)
  assert.equal(h.store.getGroupQueueState(h.g.id).activeRunId, null)
  assert.equal(h.store.getGroupMeta(h.g.id).activeRunStatus, null)
})

test('quota error DURING the call → needs_handoff with the SAME prompt that was sent; non-quota/timeout/busy stay failed/timeout; fallback=false never prechecks or converts', async (t) => {
  // (a) explicit quota failure mid-call.
  {
    const h = makeHarness(t, { synthesis: true, quota: HEALTHY, geminiImpl: async () => { throw Object.assign(new Error('RESOURCE_EXHAUSTED: quota exhausted for Gemini Models'), { code: 'GEMINI_FAILED' }) } })
    const { run } = await h.runner.enqueueMessage({ groupId: h.g.id, text: '调用中额度失败的测试', override: { members: ['gemini'] } })
    await h.runner.waitIdle()
    const r = h.store.getRun(h.g.id, run.id)
    assert.equal(h.calls.gemini.length, 1)
    assert.equal(r.status, 'waiting_handoff')
    const m = memberOf(r, 'gemini')
    assert.equal(m.status, 'needs_handoff')
    assert.equal(m.handoff.reason, 'quota_exhausted')
    assert.equal(m.handoff.detectedDuringCall, true)
    assert.ok(m.handoff.prompt.length > 100)
    assert.equal(m.handoff.prompt, h.calls.gemini[0].prompt, 'handoff prompt is exactly the prompt passed to the adapter')
    assert.equal(m.text, undefined)
    assert.equal(m.error, undefined)
    assert.equal(h.calls.synth.length, 0)
    // user skipped so the round can end (also checks skip on a single member).
    const skipped = await h.runner.skipGeminiHandoff({ groupId: h.g.id, runId: run.id, memberId: 'gemini' })
    assert.equal(skipped.outcome, 'skipped')
    await h.runner.waitIdle()
    assert.equal(h.store.getRun(h.g.id, run.id).status, 'failed')
  }
  // (b) non-quota failure keeps old failed semantics and does NOT hand off.
  {
    const h = makeHarness(t, { quota: HEALTHY, geminiImpl: async () => { throw Object.assign(new Error('connection reset by peer'), { code: 'GEMINI_FAILED' }) } })
    const { run } = await h.runner.enqueueMessage({ groupId: h.g.id, text: '普通失败测试', override: { members: ['gemini'] } })
    await h.runner.waitIdle()
    const r = h.store.getRun(h.g.id, run.id)
    assert.equal(r.status, 'failed')
    const m = memberOf(r, 'gemini')
    assert.equal(m.status, 'failed')
    assert.equal(m.handoff, undefined)
    assert.equal(h.store.getGroupQueueState(h.g.id).activeRunId, null)
    assert.equal(h.store.getGroupMeta(h.g.id).activeRunStatus, null)
  }
  // (c) busy/timeout are not handoff either.
  {
    const h = makeHarness(t, { quota: HEALTHY, geminiBusyWaitMs: 25, geminiBusyRetryMs: 5 })
    let attempts = 0
    const realGemini = h.adapters.gemini.call
    h.adapters.gemini.call = async (args) => { attempts += 1; throw Object.assign(new Error('Gemini 正忙，排队中。'), { code: 'RELAY_BUSY', retryable: true }) }
    h.runner.setAdapter('gemini', h.adapters.gemini)
    const { run } = await h.runner.enqueueMessage({ groupId: h.g.id, text: '忙线测试', override: { members: ['gemini'] } })
    await h.runner.waitIdle()
    const r = h.store.getRun(h.g.id, run.id)
    assert.equal(r.status, 'failed')
    assert.equal(memberOf(r, 'gemini').status, 'timeout')
    assert.equal(memberOf(r, 'gemini').handoff, undefined)
    assert.ok(attempts >= 1)
    void realGemini
  }
  {
    const h = makeHarness(t, { quota: HEALTHY, geminiImpl: async () => { throw Object.assign(new Error('Gemini 响应超时。'), { name: 'TimeoutError', code: 'TIMEOUT' }) } })
    const { run } = await h.runner.enqueueMessage({ groupId: h.g.id, text: '超时测试', override: { members: ['gemini'] } })
    await h.runner.waitIdle()
    const r = h.store.getRun(h.g.id, run.id)
    assert.equal(memberOf(r, 'gemini').status, 'timeout')
    assert.equal(r.status, 'failed')
    assert.equal(memberOf(r, 'gemini').handoff, undefined)
  }
  // (d) fallback=false: exhausted quota is NOT prechecked, and a quota error in-call stays failed.
  {
    const h = makeHarness(t, { quota: EXHAUSTED, geminiAppFallback: false })
    const { run } = await h.runner.enqueueMessage({ groupId: h.g.id, text: '关闭兜底后正常调用', override: { members: ['gemini'] } })
    await h.runner.waitIdle()
    assert.equal(h.calls.quota.length, 0, 'fallback=false must not even consult the quota precheck')
    assert.equal(h.calls.gemini.length, 1)
    const r = h.store.getRun(h.g.id, run.id)
    assert.equal(r.status, 'done')
    assert.equal(memberOf(r, 'gemini').status, 'done')
    assert.equal(memberOf(r, 'gemini').handoff, undefined)
  }
  {
    const h = makeHarness(t, { quota: EXHAUSTED, geminiAppFallback: false, geminiImpl: async () => { throw Object.assign(new Error('quota exhausted (RESOURCE_EXHAUSTED)'), { code: 'GEMINI_FAILED' }) } })
    const { run } = await h.runner.enqueueMessage({ groupId: h.g.id, text: '关闭兜底后额度失败', override: { members: ['gemini'] } })
    await h.runner.waitIdle()
    const r = h.store.getRun(h.g.id, run.id)
    assert.equal(r.status, 'failed')
    assert.equal(memberOf(r, 'gemini').status, 'failed')
    assert.equal(memberOf(r, 'gemini').handoff, undefined)
  }
  // (e) unknown quota never blocks and never becomes a handoff.
  {
    const h = makeHarness(t, { quota: UNKNOWN })
    const { run } = await h.runner.enqueueMessage({ groupId: h.g.id, text: '未知额度正常调用', override: { members: ['gemini'] } })
    await h.runner.waitIdle()
    const r = h.store.getRun(h.g.id, run.id)
    assert.equal(r.status, 'done')
    assert.equal(h.calls.gemini.length, 1)
    assert.equal(memberOf(r, 'gemini').handoff, undefined)
  }
  // (f) no probe injected (old setup) → normal call.
  {
    const h = makeHarness(t, { noQuotaProbe: true })
    const { run } = await h.runner.enqueueMessage({ groupId: h.g.id, text: '无探针正常调用', override: { members: ['gemini'] } })
    await h.runner.waitIdle()
    assert.equal(h.store.getRun(h.g.id, run.id).status, 'done')
    assert.equal(h.calls.gemini.length, 1)
  }
})

test('import validation: empty/too long/sensitive/wrong group-run-member/old run are controlled; failed import keeps the waiting state and input; success trims; repeats conflict without duplicates', async (t) => {
  const h = makeHarness(t, { synthesis: true, quota: EXHAUSTED })
  // An older normal run (for wrong/old run-id checks).
  h.setQuota(HEALTHY)
  const oldRun = await h.runner.enqueueMessage({ groupId: h.g.id, text: '旧任务', override: { members: ['deepseek'] } })
  await h.runner.waitIdle()
  h.setQuota(EXHAUSTED)
  const { run } = await h.runner.enqueueMessage({ groupId: h.g.id, text: '等待导入的纯 Gemini 任务', override: { members: ['gemini'] } })
  await h.runner.waitIdle()
  const runId = run.id
  const before = messagesOf(h.store, h.g.id).length
  const expectErr = async (payload, status, code, forbidText) => {
    const err = await caught(h.runner.importGeminiAppReply(payload))
    assert.ok(err, 'expected error ' + code)
    assert.equal(err.status, status)
    assert.equal(err.code, code)
    if (forbidText) assert.equal(String(err.message).includes(forbidText), false)
    return err
  }
  await expectErr({ groupId: 'g-missing', runId, memberId: 'gemini', text: 'x' }, 404, 'GROUP_NOT_FOUND')
  await expectErr({ groupId: h.g.id, runId: 'r-missing', memberId: 'gemini', text: 'x' }, 404, 'RUN_NOT_FOUND')
  await expectErr({ groupId: h.g.id, runId, memberId: 'nobody', text: 'x' }, 404, 'HANDOFF_MEMBER_NOT_FOUND')
  await expectErr({ groupId: h.g.id, runId, memberId: 'deepseek', text: 'x' }, 404, 'HANDOFF_MEMBER_NOT_FOUND')
  await expectErr({ groupId: h.g.id, runId: oldRun.run.id, memberId: 'deepseek', text: 'x' }, 409, 'HANDOFF_NOT_WAITING')
  await expectErr({ groupId: h.g.id, runId, memberId: 'gemini', text: '' }, 400, 'EMPTY_HANDOFF_TEXT')
  await expectErr({ groupId: h.g.id, runId, memberId: 'gemini', text: '   \n\t ' }, 400, 'EMPTY_HANDOFF_TEXT')
  await expectErr({ groupId: h.g.id, runId, memberId: 'gemini', text: 'x'.repeat(20001) }, 400, 'HANDOFF_TEXT_TOO_LONG')
  const secret = 'sk-abcdefghijklmnopqrstuvwx'
  const sensitiveErr = await expectErr({ groupId: h.g.id, runId, memberId: 'gemini', text: '这里包含密钥 ' + secret }, 400, 'HANDOFF_TEXT_SENSITIVE', secret)
  assert.equal(JSON.stringify(sensitiveErr).includes(secret), false)
  await expectErr({ groupId: h.g.id, runId, memberId: 'gemini', text: '验证码 /relay ' + sampleDigits1 + ' 请查收' }, 400, 'HANDOFF_TEXT_SENSITIVE')
  // Nothing changed: still waiting, no new message.
  let r = h.store.getRun(h.g.id, runId)
  assert.equal(r.status, 'waiting_handoff')
  assert.equal(memberOf(r, 'gemini').status, 'needs_handoff')
  assert.equal(messagesOf(h.store, h.g.id).length, before)
  assert.equal(h.calls.synth.length, 0)

  // Exactly 20000 chars is accepted; whitespace is trimmed on store.
  const okText = ('A'.repeat(19998)) + '  '
  const ok = await h.runner.importGeminiAppReply({ groupId: h.g.id, runId, memberId: 'gemini', text: okText })
  assert.equal(ok.outcome, 'imported')
  await h.runner.waitIdle()
  r = h.store.getRun(h.g.id, runId)
  assert.equal(r.status, 'done')
  assert.equal(r.finalAnswerText.length, 19998)
  const errAgain = await caught(h.runner.importGeminiAppReply({ groupId: h.g.id, runId, memberId: 'gemini', text: 'again' }))
  assert.ok(errAgain)
  assert.equal(errAgain.status, 409)
  assert.equal(errAgain.code, 'HANDOFF_ALREADY_IMPORTED')
  const errSkip = await caught(h.runner.skipGeminiHandoff({ groupId: h.g.id, runId, memberId: 'gemini' }))
  assert.ok(errSkip)
  assert.equal(errSkip.status, 409)
  assert.equal(errSkip.code, 'HANDOFF_ALREADY_IMPORTED')
  assert.equal(messagesOf(h.store, h.g.id).filter(m => m.role === 'member' && m.memberId === 'gemini').length, 1)
})

test('skip with other successful members: one synthesis over remaining results, synthesis prompt explicitly states Gemini skipped; run partial; no fake Gemini message; queue advances', async (t) => {
  const h = makeHarness(t, { synthesis: true, quota: EXHAUSTED })
  const { run } = await h.runner.enqueueMessage({ groupId: h.g.id, text: '请一起调研设计', override: { members: ['deepseek', 'gemini'] } })
  await h.runner.waitIdle()
  assert.equal(h.store.getRun(h.g.id, run.id).status, 'waiting_handoff')
  const queued = await h.runner.enqueueMessage({ groupId: h.g.id, text: '排在后面的任务', override: { members: ['deepseek'] } })
  await h.runner.waitIdle()
  const skipped = await h.runner.skipGeminiHandoff({ groupId: h.g.id, runId: run.id, memberId: 'gemini' })
  assert.equal(skipped.outcome, 'skipped')
  await h.runner.waitIdle()
  const r = h.store.getRun(h.g.id, run.id)
  assert.equal(r.status, 'partial')
  assert.equal(r.synthesis.status, 'done')
  assert.equal(r.handoff.state, 'skipped')
  assert.ok(r.error.includes('已跳过（额度不足，未用 Gemini App 接续）'))
  assert.equal(h.calls.synth.length, 1)
  const sp = h.calls.synth[0].prompt
  assert.ok(sp.startsWith('[群聊整合] 汇总本轮各成员观点'))
  assert.ok(sp.includes('- Gemini：未参与（已跳过（额度不足，未用 Gemini App 接续））'), 'synthesis prompt explicitly states Gemini was skipped')
  assert.ok(sp.includes('- DeepSeek：DeepSeek 结果'), 'successful member reply present')
  assert.equal(sp.includes('Gemini（成功）'), false, 'a skipped Gemini must never be presented as a successful contribution')
  assert.equal(h.calls.synth[0].effort, 'high')
  const m = memberOf(r, 'gemini')
  assert.equal(m.status, 'skipped')
  assert.equal(m.error, HANDOFF_SKIP_ERROR)
  assert.ok(m.handoff.skippedAt > 0)
  assert.equal(m.text, undefined)
  const msgs = messagesOf(h.store, h.g.id)
  assert.equal(msgs.filter(x => x.memberId === 'gemini' && x.role === 'member').length, 0, 'skip must not fake a Gemini reply')
  assert.equal(msgs.filter(x => x.roleName === 'DeepSeek·整合').length, 1)
  assert.equal(r.finalAnswerText, 'DeepSeek 整合：先做卡片布局，再补设置页。')
  assert.ok(r.memoryId)
  assert.equal(h.store.getGroupQueueState(h.g.id).activeRunId, null)
  assert.equal(h.store.getRun(h.g.id, queued.run.id).status, 'done', 'queue advanced after skip')
  assert.equal(h.store.getInboxItems, undefined)
  assert.equal(buildInboxItems({ store: h.store, runner: h.runner }).some(it => it.type === 'gemini_handoff'), false)
  // Repeating skip or importing after skip → conflict, no extra synthesis/message.
  const again = await caught(h.runner.skipGeminiHandoff({ groupId: h.g.id, runId: run.id, memberId: 'gemini' }))
  assert.ok(again)
  assert.equal(again.status, 409)
  assert.equal(again.code, 'HANDOFF_ALREADY_SKIPPED')
  const importAfter = await caught(h.runner.importGeminiAppReply({ groupId: h.g.id, runId: run.id, memberId: 'gemini', text: '太晚的导入' }))
  assert.ok(importAfter)
  assert.equal(importAfter.status, 409)
  assert.equal(importAfter.code, 'HANDOFF_ALREADY_SKIPPED')
  assert.equal(h.calls.synth.length, 1)
})

test('skip edge cases: only Gemini → failed/partial with no fake result; synthesis off + other success → partial without synthesis; other member failed → failed and no synthesis', async (t) => {
  // (a) only Gemini.
  {
    const h = makeHarness(t, { synthesis: true, quota: EXHAUSTED })
    const { run } = await h.runner.enqueueMessage({ groupId: h.g.id, text: '只叫 Gemini', override: { members: ['gemini'] } })
    await h.runner.waitIdle()
    const queued = await h.runner.enqueueMessage({ groupId: h.g.id, text: '下一条', override: { members: ['deepseek'] } })
    await h.runner.waitIdle()
    await h.runner.skipGeminiHandoff({ groupId: h.g.id, runId: run.id, memberId: 'gemini' })
    await h.runner.waitIdle()
    const r = h.store.getRun(h.g.id, run.id)
    assert.equal(r.status, 'failed')
    assert.equal(r.finalAnswerText, '')
    assert.equal(r.synthesis.status, 'none')
    assert.ok(r.error.includes('已跳过（额度不足，未用 Gemini App 接续）'))
    assert.ok(r.error.includes('没有可用回复'))
    assert.equal(h.calls.synth.length, 0)
    assert.equal(h.calls.deepseek.length, 1, 'only the queued next run called DeepSeek')
    assert.equal(h.store.getRun(h.g.id, queued.run.id).status, 'done')
    assert.equal(messagesOf(h.store, h.g.id).filter(x => x.memberId === 'gemini' && x.role === 'member').length, 0)
    assert.equal(r.memoryId, undefined, 'no auto task memory for a reply-less failed run')
    assert.equal(h.store.listMemories(h.g.id).some(m => m.kind === 'task' && m.auto === true && m.source && m.source.runId === run.id), false)
    assert.equal(h.store.getGroupQueueState(h.g.id).activeRunId, null)
    assert.equal(buildInboxItems({ store: h.store, runner: h.runner }).some(it => it.type === 'gemini_handoff'), false)
  }
  // (b) synthesis=false, DeepSeek ok + Gemini skipped → partial, no synthesis, single success text usable.
  {
    const h = makeHarness(t, { synthesis: false, quota: EXHAUSTED })
    const { run } = await h.runner.enqueueMessage({ groupId: h.g.id, text: '关闭整合的多人任务', override: { members: ['deepseek', 'gemini'] } })
    await h.runner.waitIdle()
    await h.runner.skipGeminiHandoff({ groupId: h.g.id, runId: run.id, memberId: 'gemini' })
    await h.runner.waitIdle()
    const r = h.store.getRun(h.g.id, run.id)
    assert.equal(r.status, 'partial')
    assert.equal(r.synthesis.status, 'none')
    assert.equal(h.calls.synth.length, 0)
    assert.equal(r.finalAnswerText, 'DeepSeek 结果：已完成分析并给出实现方案。')
    assert.ok(r.error.includes('已跳过'))
    assert.ok(r.memoryId)
  }
  // (c) synthesis=true, other member failed, Gemini skipped → failed, no synthesis.
  {
    const h = makeHarness(t, { synthesis: true, quota: EXHAUSTED, dsImpl: async () => { throw Object.assign(new Error('DeepSeek 会话暂时不可用'), { code: 'DEEPSEEK_UNAVAILABLE' }) } })
    const { run } = await h.runner.enqueueMessage({ groupId: h.g.id, text: '其他成员失败的多人任务', override: { members: ['deepseek', 'gemini'] } })
    await h.runner.waitIdle()
    await h.runner.skipGeminiHandoff({ groupId: h.g.id, runId: run.id, memberId: 'gemini' })
    await h.runner.waitIdle()
    const r = h.store.getRun(h.g.id, run.id)
    assert.equal(r.status, 'failed')
    assert.equal(r.finalAnswerText, '')
    assert.equal(r.synthesis.status, 'none')
    assert.equal(h.calls.synth.length, 0)
    assert.equal(memberOf(r, 'deepseek').status, 'failed')
    assert.equal(memberOf(r, 'gemini').status, 'skipped')
    assert.ok(r.error.includes('已跳过'))
    assert.equal(h.store.getGroupQueueState(h.g.id).activeRunId, null)
  }
})

test('retry: still exhausted does not call agy (force re-check); success with same prompt/effort → channel agy + synthesis + queue; in-call quota/generic errors keep waiting with controlled lastError; one retry at a time', async (t) => {
  // (a)+(b)+(d)+(e): a single run walked through several retry outcomes.
  {
    let phase = 'precheck'
    let attempts = 0
    const h = makeHarness(t, {
      synthesis: true,
      quota: async () => (phase === 'precheck' || phase === 'still' ? EXHAUSTED : HEALTHY),
      geminiImpl: async ({ prompt, effort }) => {
        attempts += 1
        if (phase === 'healthy') return { text: 'Antigravity 重试成功的 Gemini 回复。' }
        if (phase === 'generic') throw Object.assign(new Error('connection reset by peer'), { code: 'GEMINI_FAILED' })
        if (phase === 'quota') throw Object.assign(new Error('RESOURCE_EXHAUSTED quota exhausted'), { code: 'GEMINI_FAILED' })
        return { text: 'unexpected' }
      },
    })
    phase = 'precheck'
    const { run } = await h.runner.enqueueMessage({ groupId: h.g.id, text: '重试路径测试', override: { members: ['gemini'] } })
    await h.runner.waitIdle()
    const runId = run.id
    assert.equal(h.store.getRun(h.g.id, runId).status, 'waiting_handoff')
    assert.equal(h.calls.gemini.length, 0)

    // still exhausted → no agy call, force refresh used, state kept, retryCount 1.
    phase = 'still'
    const still = await caught(h.runner.retryGeminiHandoff({ groupId: h.g.id, runId, memberId: 'gemini' }))
    assert.ok(still)
    assert.equal(still.status, 409)
    assert.equal(still.code, 'HANDOFF_STILL_EXHAUSTED')
    assert.equal(h.calls.gemini.length, 0)
    assert.equal(h.calls.quota.at(-1).force, true, 'retry re-checks quota with force')
    let r = h.store.getRun(h.g.id, runId)
    assert.equal(r.status, 'waiting_handoff')
    let m = memberOf(r, 'gemini')
    assert.equal(m.status, 'needs_handoff')
    assert.equal(m.handoff.retryCount, 1)
    assert.equal(m.handoff.lastError.code, 'quota_exhausted')
    assert.ok(m.handoff.lastError.message.includes('仍已用完'))
    assert.equal(m.handoff.prompt, h.store.getRun(h.g.id, runId).members.find(x => x.memberId === 'gemini').handoff.prompt, 'prompt kept')

    // generic error during retry → 502 controlled, still waiting, retryCount 2.
    phase = 'generic'
    const genericErr = await caught(h.runner.retryGeminiHandoff({ groupId: h.g.id, runId, memberId: 'gemini' }))
    assert.ok(genericErr)
    assert.equal(genericErr.status, 502)
    assert.equal(genericErr.code, 'HANDOFF_RETRY_FAILED')
    assert.ok(genericErr.message.includes('仍可粘贴 Gemini App 回复'))
    assert.equal(h.calls.gemini.length, 1)
    r = h.store.getRun(h.g.id, runId)
    assert.equal(r.status, 'waiting_handoff')
    m = memberOf(r, 'gemini')
    assert.equal(m.status, 'needs_handoff')
    assert.equal(m.handoff.retryCount, 2)
    assert.equal(m.handoff.lastError.code, 'retry_failed')
    assert.equal(m.handoff.lastError.message, 'connection reset by peer')
    assert.equal(h.store.getGroupQueueState(h.g.id).activeRunId, runId)
    assert.equal(h.calls.synth.length, 0)

    // quota error during the retry call → 409 still exhausted, state kept, retryCount 3.
    phase = 'quota'
    const quotaErr = await caught(h.runner.retryGeminiHandoff({ groupId: h.g.id, runId, memberId: 'gemini' }))
    assert.ok(quotaErr)
    assert.equal(quotaErr.status, 409)
    assert.equal(quotaErr.code, 'HANDOFF_STILL_EXHAUSTED')
    assert.equal(h.calls.gemini.length, 2)
    r = h.store.getRun(h.g.id, runId)
    assert.equal(r.status, 'waiting_handoff')
    m = memberOf(r, 'gemini')
    assert.equal(m.status, 'needs_handoff')
    assert.equal(m.handoff.retryCount, 3)
    assert.equal(m.handoff.lastError.code, 'quota_exhausted')

    // queue a follow-up while waiting: it must not start during failed retries.
    const queued = await h.runner.enqueueMessage({ groupId: h.g.id, text: '重试成功后执行的排队任务', override: { members: ['deepseek'] } })

    // success → same prompt, planned effort (medium), channel agy, done, no synthesis for single member, queue advances.
    phase = 'healthy'
    const good = await h.runner.retryGeminiHandoff({ groupId: h.g.id, runId, memberId: 'gemini' })
    assert.equal(good.outcome, 'retried')
    await h.runner.waitIdle()
    r = h.store.getRun(h.g.id, runId)
    assert.equal(r.status, 'done')
    assert.equal(r.synthesis.status, 'none')
    assert.equal(r.finalAnswerText, 'Antigravity 重试成功的 Gemini 回复。')
    assert.equal(r.handoff.state, 'retried')
    m = memberOf(r, 'gemini')
    assert.equal(m.status, 'done')
    assert.equal(m.channel, 'agy')
    assert.equal(m.text, 'Antigravity 重试成功的 Gemini 回复。')
    assert.equal(m.handoff.retryCount, 4)
    assert.ok(m.handoff.retriedAt > 0)
    assert.equal(m.handoff.lastError, undefined)
    assert.equal(h.calls.gemini.length, 3)
    assert.equal(h.calls.gemini[2].prompt, m.handoff.prompt, 'retry uses the SAME stored handoff prompt')
    const waitingEffort = h.store.getRun(h.g.id, runId).effortPlan ? h.store.getRun(h.g.id, runId).effortPlan.gemini : null
    assert.ok(['medium', 'high'].includes(h.calls.gemini[2].effort), 'retry keeps a planned Gemini effort')
    assert.equal(h.calls.gemini[2].effort, waitingEffort || h.calls.gemini[2].effort, 'retry keeps the member effort plan')
    const gemMsgs = messagesOf(h.store, h.g.id).filter(x => x.role === 'member' && x.memberId === 'gemini')
    assert.equal(gemMsgs.length, 1)
    assert.equal(gemMsgs[0].channel, 'agy')
    assert.equal(h.calls.synth.length, 0)
    assert.equal(h.store.getGroupQueueState(h.g.id).activeRunId, null)
    assert.equal(h.store.getRun(h.g.id, queued.run.id).status, 'done', 'queue advanced after retry success')
    // retrying an already-finished handoff → conflict, no extra call.
    const late = await caught(h.runner.retryGeminiHandoff({ groupId: h.g.id, runId, memberId: 'gemini' }))
    assert.ok(late)
    assert.equal(late.status, 409)
    assert.equal(h.calls.gemini.length, 3)
  }

  // (c) retry success in a multi-member round triggers synthesis with the agy result (channel agy).
  {
    const h = makeHarness(t, { synthesis: true, quota: async (args) => (args && args.force ? HEALTHY : EXHAUSTED) })
    const { run } = await h.runner.enqueueMessage({ groupId: h.g.id, text: '多成员重试成功', override: { members: ['deepseek', 'gemini'] } })
    await h.runner.waitIdle()
    assert.equal(h.store.getRun(h.g.id, run.id).status, 'waiting_handoff')
    const retried = await h.runner.retryGeminiHandoff({ groupId: h.g.id, runId: run.id, memberId: 'gemini' })
    assert.equal(retried.outcome, 'retried')
    await h.runner.waitIdle()
    const r = h.store.getRun(h.g.id, run.id)
    assert.equal(r.status, 'done')
    assert.equal(r.synthesis.status, 'done')
    assert.equal(h.calls.synth.length, 1)
    assert.ok(h.calls.synth[0].prompt.includes('Gemini 结果：视觉与交互设计建议。'))
    assert.equal(memberOf(r, 'gemini').channel, 'agy')
    assert.equal(messagesOf(h.store, h.g.id).filter(x => x.memberId === 'gemini' && x.role === 'member')[0].channel, 'agy')
  }

  // (f) single retry at a time: a second retry OR an import while retry is in flight is rejected.
  {
    let release
    const gate = new Promise(resolve => { release = resolve })
    const h = makeHarness(t, {
      synthesis: true,
      quota: async (args) => (args && args.force ? HEALTHY : EXHAUSTED),
      geminiImpl: async () => { await gate; return { text: '并发重试的最终回复' } },
    })
    const { run } = await h.runner.enqueueMessage({ groupId: h.g.id, text: '并发重试', override: { members: ['gemini'] } })
    await h.runner.waitIdle()
    const firstOutcome = h.runner.retryGeminiHandoff({ groupId: h.g.id, runId: run.id, memberId: 'gemini' })
      .then(value => ({ ok: true, value }), error => ({ ok: false, error }))
    // let the retry reach the adapter call
    for (let i = 0; i < 20 && h.calls.gemini.length === 0; i++) await new Promise(r => setTimeout(r, 1))
    assert.equal(h.calls.gemini.length, 1)
    const second = await caught(h.runner.retryGeminiHandoff({ groupId: h.g.id, runId: run.id, memberId: 'gemini' }))
    assert.ok(second)
    assert.equal(second.status, 409)
    assert.equal(second.code, 'HANDOFF_RETRY_IN_PROGRESS')
    const importDuring = await caught(h.runner.importGeminiAppReply({ groupId: h.g.id, runId: run.id, memberId: 'gemini', text: '并发导入' }))
    assert.ok(importDuring)
    assert.equal(importDuring.code, 'HANDOFF_RETRY_IN_PROGRESS')
    const skipDuring = await caught(h.runner.skipGeminiHandoff({ groupId: h.g.id, runId: run.id, memberId: 'gemini' }))
    assert.ok(skipDuring)
    assert.equal(skipDuring.code, 'HANDOFF_RETRY_IN_PROGRESS')
    release()
    const firstRes = await firstOutcome
    assert.equal(firstRes.ok, true, firstRes.error && firstRes.error.message)
    assert.equal(firstRes.value.outcome, 'retried')
    await h.runner.waitIdle()
    assert.equal(h.store.getRun(h.g.id, run.id).status, 'done')
    assert.equal(h.calls.gemini.length, 1)
  }
})

test('retry still exhausted for a multi-member round keeps DeepSeek output and waiting state; import afterwards still works', async (t) => {
  let healthy = false
  const h = makeHarness(t, { synthesis: true, quota: async (args) => ((args && args.force ? (healthy ? HEALTHY : EXHAUSTED) : EXHAUSTED)) })
  const { run } = await h.runner.enqueueMessage({ groupId: h.g.id, text: '多人等待后导入', override: { members: ['deepseek', 'gemini'] } })
  await h.runner.waitIdle()
  const still = await caught(h.runner.retryGeminiHandoff({ groupId: h.g.id, runId: run.id, memberId: 'gemini' }))
  assert.equal(still.code, 'HANDOFF_STILL_EXHAUSTED')
  assert.equal(h.calls.gemini.length, 0)
  assert.equal(memberOf(h.store.getRun(h.g.id, run.id), 'deepseek').status, 'done')
  const imported = await h.runner.importGeminiAppReply({ groupId: h.g.id, runId: run.id, memberId: 'gemini', text: '排除问题后导入的成功回复' })
  assert.equal(imported.outcome, 'imported')
  await h.runner.waitIdle()
  const r = h.store.getRun(h.g.id, run.id)
  assert.equal(r.status, 'done')
  assert.equal(r.synthesis.status, 'done')
  assert.equal(h.calls.synth.length, 1)
  assert.ok(h.calls.synth[0].prompt.includes('排除问题后导入的成功回复'))
  assert.ok(h.calls.synth[0].prompt.includes('DeepSeek 结果'))
})

test('cancel waiting run: cancelled (no agy cancel), other results/messages kept, handoff wait cleared, inbox item gone, queue advances; cancel during a retry aborts it', async (t) => {
  // (a) cancel a plain waiting run.
  {
    const h = makeHarness(t, { synthesis: true, quota: EXHAUSTED })
    const { run } = await h.runner.enqueueMessage({ groupId: h.g.id, text: '等待后取消的多人任务', override: { members: ['deepseek', 'gemini'] } })
    await h.runner.waitIdle()
    const queued = await h.runner.enqueueMessage({ groupId: h.g.id, text: '取消后应开始的下一条', override: { members: ['deepseek'] } })
    await h.runner.waitIdle()
    const cancelResult = await h.runner.cancelGroupRun(h.g.id, run.id)
    assert.equal(cancelResult.run.status, 'cancelled')
    await h.runner.waitIdle()
    const r = h.store.getRun(h.g.id, run.id)
    assert.equal(r.status, 'cancelled')
    assert.ok(r.finishedAt > 0)
    assert.equal(r.handoff.state, 'cancelled')
    const gem = memberOf(r, 'gemini')
    assert.equal(gem.status, 'cancelled')
    assert.equal(gem.error, '已取消。')
    assert.ok(gem.handoff.cancelledAt > 0)
    assert.equal(gem.handoff.prompt, undefined, 'waiting prompt cleared on cancel')
    const ds = memberOf(r, 'deepseek')
    assert.equal(ds.status, 'done')
    assert.ok(ds.text.includes('DeepSeek 结果'))
    const msgs = messagesOf(h.store, h.g.id)
    assert.equal(msgs.filter(x => x.role === 'member' && x.memberId === 'deepseek' && x.runId === run.id).length, 1, 'completed member message kept')
    assert.equal(msgs.filter(x => x.role === 'member' && x.memberId === 'gemini').length, 0)
    assert.equal(h.calls.geminiCancel || 0, 0, 'no agy cancel is called for a waiting run')
    assert.equal(h.calls.synth.length, 0)
    assert.equal(h.calls.gemini.length, 0)
    assert.equal(h.store.getRun(h.g.id, queued.run.id).status, 'done', 'queued next run started after cancel')
    assert.equal(h.store.getGroupQueueState(h.g.id).activeRunId, null)
    assert.equal(h.store.getGroupMeta(h.g.id).activeRunStatus, null)
    assert.equal(buildInboxItems({ store: h.store, runner: h.runner }).some(it => it.type === 'gemini_handoff'), false)
    // A cancelled handoff can no longer be imported/skipped/retried.
    for (const call of [
      () => h.runner.importGeminiAppReply({ groupId: h.g.id, runId: run.id, memberId: 'gemini', text: 'late' }),
      () => h.runner.skipGeminiHandoff({ groupId: h.g.id, runId: run.id, memberId: 'gemini' }),
      () => h.runner.retryGeminiHandoff({ groupId: h.g.id, runId: run.id, memberId: 'gemini' }),
    ]) {
      const err = await caught(call())
      assert.ok(err)
      assert.equal(err.status, 409)
    }
  }
  // (b) cancel during an in-flight retry: retry rejects, member cancelled, queue advances.
  {
    let aborted = false
    const h = makeHarness(t, {
      synthesis: true,
      quota: async (args) => (args && args.force ? HEALTHY : EXHAUSTED),
      geminiImpl: ({ signal }) => new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => { aborted = true; reject(Object.assign(new Error('已取消。'), { name: 'AbortError' })) })
      }),
    })
    const { run } = await h.runner.enqueueMessage({ groupId: h.g.id, text: '重试中取消', override: { members: ['gemini'] } })
    await h.runner.waitIdle()
    const queued = await h.runner.enqueueMessage({ groupId: h.g.id, text: '取消重试后执行', override: { members: ['deepseek'] } })
    const retryOutcome = h.runner.retryGeminiHandoff({ groupId: h.g.id, runId: run.id, memberId: 'gemini' })
      .then(value => ({ ok: true, value }), error => ({ ok: false, error }))
    for (let i = 0; i < 50 && h.calls.gemini.length === 0; i++) await new Promise(r => setTimeout(r, 1))
    assert.equal(h.calls.gemini.length, 1)
    const cancelled = await h.runner.cancelGroupRun(h.g.id, run.id)
    assert.equal(cancelled.run.status, 'cancelled')
    const retryRes = await retryOutcome
    const retryErr = retryRes.ok ? null : retryRes.error
    assert.ok(retryErr)
    assert.equal(retryErr.code, 'HANDOFF_NOT_WAITING')
    assert.equal(aborted, true, 'the retry adapter call is aborted')
    await h.runner.waitIdle()
    const r = h.store.getRun(h.g.id, run.id)
    assert.equal(r.status, 'cancelled')
    assert.equal(memberOf(r, 'gemini').status, 'cancelled')
    assert.equal(messagesOf(h.store, h.g.id).filter(x => x.role === 'member' && x.memberId === 'gemini').length, 0)
    assert.equal(h.store.getRun(h.g.id, queued.run.id).status, 'done')
    assert.equal(h.store.getGroupQueueState(h.g.id).activeRunId, null)
  }
})

test('restart: recoverInterruptedRuns protects a waiting_handoff active run, its prompt and pending queue; import still works on the new runner; interrupted running runs still fail', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store1 = createGroupStore(dir)
  const g = store1.createGroup({ name: '重启群', hubSessionId: 'hub-r', cwd: dir })
  store1.updateGroup(g.id, { synthesis: true, synthesisExecutor: 'deepseek' })
  const calls1 = { gemini: 0, deepseek: 0, synth: 0 }
  const adapters1 = {
    deepseek: { isAvailable: () => true, async callLocal({ requestId }) { if (requestId.endsWith(':synthesis')) { calls1.synth += 1; return { text: 'SYNTH' } } calls1.deepseek += 1; return { text: 'DEEPSEEK-RESULT' } }, cancelLocal() {} },
    gemini: { isAvailable: () => true, async call() { calls1.gemini += 1; return { text: 'GEMINI' } }, cancel() {} },
    relay: { isAvailable: () => false },
  }
  const runner1 = createGroupRunner({ store: store1, autoSeed: false, adapters: adapters1, geminiQuota: { getQuota: async () => EXHAUSTED } })
  const { run } = await runner1.enqueueMessage({ groupId: g.id, text: '重启后仍能接续的任务', override: { members: ['deepseek', 'gemini'] } })
  await runner1.waitIdle()
  const queued = await runner1.enqueueMessage({ groupId: g.id, text: '排队等重启后执行', override: { members: ['deepseek'] } })
  await store1.flushAll()
  assert.equal(store1.getRun(g.id, run.id).status, 'waiting_handoff')
  const promptBefore = memberOf(store1.getRun(g.id, run.id), 'gemini').handoff.prompt
  runner1.stop()
  // Simulate a second group whose running run was interrupted by the restart.
  const g2 = store1.createGroup({ name: '中断群', hubSessionId: 'hub-r2', cwd: dir })
  store1.addRun(g2.id, { id: 'r-interrupted', text: 'x', createdAt: 1, status: 'running', called: ['deepseek'], channels: { deepseek: 'local' }, members: [{ memberId: 'deepseek', channel: 'local', status: 'running', attempts: 1 }], synthesis: { status: 'none' } })
  store1.setGroupQueueState(g2.id, { activeRunId: 'r-interrupted', pendingQueue: [] })
  store1.setActiveRunStatus(g2.id, 'running')
  await store1.flushAll()

  // "Restart": new store instance + new runner (constructor calls recoverInterruptedRuns).
  const store2 = createGroupStore(dir)
  const calls2 = { gemini: 0, deepseek: 0, synth: 0 }
  const adapters2 = {
    deepseek: { isAvailable: () => true, async callLocal({ requestId }) { if (requestId.endsWith(':synthesis')) { calls2.synth += 1; return { text: 'SYNTH-AFTER-RESTART' } } calls2.deepseek += 1; return { text: 'DEEPSEEK-AFTER-RESTART' } }, cancelLocal() {} },
    gemini: { isAvailable: () => true, async call() { calls2.gemini += 1; return { text: 'GEMINI' } }, cancel() {} },
    relay: { isAvailable: () => false },
  }
  const runner2 = createGroupRunner({ store: store2, autoSeed: false, adapters: adapters2, geminiQuota: { getQuota: async () => EXHAUSTED } })
  t.after(() => runner2.stop())

  const r2 = store2.getRun(g.id, run.id)
  assert.equal(r2.status, 'waiting_handoff', 'waiting_handoff survives a restart')
  assert.equal(memberOf(r2, 'gemini').status, 'needs_handoff')
  assert.equal(memberOf(r2, 'gemini').handoff.prompt, promptBefore)
  assert.equal(memberOf(r2, 'deepseek').status, 'done')
  assert.equal(store2.getGroupQueueState(g.id).activeRunId, run.id)
  assert.deepEqual(store2.getGroupQueueState(g.id).pendingQueue, [queued.run.id], 'pending queue survives a restart')
  assert.equal(store2.getGroupMeta(g.id).activeRunStatus, 'waiting_handoff')
  assert.equal(calls2.deepseek, 0, 'the queued run is not started while still waiting after restart')
  assert.equal(store2.getRun(g2.id, 'r-interrupted').status, 'failed', 'a truly interrupted running run still fails as before')
  assert.equal(memberOf(store2.getRun(g2.id, 'r-interrupted'), 'deepseek').status, 'failed')
  assert.equal(store2.getGroupQueueState(g2.id).activeRunId, null)

  // The handoff is still resolvable on the new runner, synthesis runs, queue advances.
  const imported = await runner2.importGeminiAppReply({ groupId: g.id, runId: run.id, memberId: 'gemini', text: '重启后导入的手动回复' })
  assert.equal(imported.outcome, 'imported')
  await runner2.waitIdle()
  const done = store2.getRun(g.id, run.id)
  assert.equal(done.status, 'done')
  assert.equal(done.synthesis.status, 'done')
  assert.equal(calls2.synth, 1)
  assert.equal(store2.getRun(g.id, queued.run.id).status, 'done')
  assert.equal(store2.getGroupQueueState(g.id).activeRunId, null)
  runner2.stop()
})

test('store settings: geminiAppFallback default true, old-group migration true, update validation + partial preservation, resetDefaults true; snapshot carries it', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '设置群', hubSessionId: 'hub-s', cwd: dir })
  assert.equal(g.geminiAppFallback, true)
  assert.equal(store.getGroupMeta(g.id).geminiAppFallback, true)
  assert.equal(store.listGroupSummaries()[0].geminiAppFallback, true)
  assert.equal(store.getGroupDetail(g.id).geminiAppFallback, true)

  store.updateGroup(g.id, { geminiAppFallback: false, toneMode: 'casual' })
  let meta = store.getGroupMeta(g.id)
  assert.equal(meta.geminiAppFallback, false)
  assert.equal(meta.toneMode, 'casual')
  // partial updates keep the field (tone/autoEffort do not overwrite it).
  store.updateGroup(g.id, { autoEffort: false })
  meta = store.getGroupMeta(g.id)
  assert.equal(meta.geminiAppFallback, false)
  assert.equal(meta.autoEffort, false)
  assert.equal(meta.toneMode, 'casual')
  store.updateGroup(g.id, { toneMode: 'work' })
  assert.equal(store.getGroupMeta(g.id).geminiAppFallback, false)
  assert.equal(store.listGroupSummaries()[0].geminiAppFallback, false)
  // invalid value → 400 INVALID_GEMINI_APP_FALLBACK and no change.
  assert.throws(() => store.updateGroup(g.id, { geminiAppFallback: 'yes' }), e => e.status === 400 && e.code === 'INVALID_GEMINI_APP_FALLBACK')
  assert.equal(store.getGroupMeta(g.id).geminiAppFallback, false)
  // resetDefaults → true; an explicit field in the same patch wins.
  store.updateGroup(g.id, { resetDefaults: true })
  meta = store.getGroupMeta(g.id)
  assert.equal(meta.geminiAppFallback, true)
  assert.equal(meta.toneMode, 'work')
  assert.equal(meta.autoEffort, true)
  assert.equal(meta.synthesis, false)
  const resetWithFalse = store.updateGroup(g.id, { resetDefaults: true, geminiAppFallback: false })
  assert.equal(resetWithFalse.geminiAppFallback, false)
  store.updateGroup(g.id, { resetDefaults: true })

  // Old group JSON missing the field → normalises to true on read and persists on next touch.
  await store.flushAll()
  const idxPath = path.join(dir, 'groups-index.json')
  const raw = JSON.parse(fs.readFileSync(idxPath, 'utf8'))
  delete raw.groups[0].geminiAppFallback
  fs.writeFileSync(idxPath, JSON.stringify(raw), 'utf8')
  const store2 = createGroupStore(dir)
  const migrated = store2.getGroupMeta(g.id)
  assert.equal(migrated.geminiAppFallback, true)
  assert.equal(store2.listGroupSummaries()[0].geminiAppFallback, true)
  await store2.flushAll()
  const diskAfter = JSON.parse(fs.readFileSync(idxPath, 'utf8'))
  assert.equal(diskAfter.groups[0].geminiAppFallback, true, 'legacy group gets the default written back')
  // A stored explicit false is never overwritten by migration.
  store2.updateGroup(g.id, { geminiAppFallback: false })
  await store2.flushAll()
  const store3 = createGroupStore(dir)
  assert.equal(store3.getGroupMeta(g.id).geminiAppFallback, false)

  // group detail snapshot shape (used by GET /api/group/snapshot) includes the flag.
  const snap = store3.getGroupDetail(g.id)
  assert.equal(snap.geminiAppFallback, false)
})

test('handoff prompt length is capped and prompt never contains active verification codes (cross-run active code is redacted)', async (t) => {
  // Length cap: a very long task still yields a bounded stored prompt.
  {
    const h = makeHarness(t, { quota: EXHAUSTED, timeoutMs: 3000 })
    // Fill the prompt budget: profile (≤2500), shared memories (≤5000), recent chat (≤2400) + the 20000-char task
    // push the raw buildMemberPrompt output past MAX_HANDOFF_PROMPT_CHARS, so the stored copy must be capped.
    for (let i = 0; i < 3; i++) h.store.saveManualMemory({ group_id: h.g.id, scope: 'global', kind: 'profile', title: '档案' + i, content: '档'.repeat(833) })
    for (let i = 0; i < 12; i++) h.store.saveManualMemory({ group_id: h.g.id, scope: 'global', kind: 'fact', title: '资料' + i, content: '长'.repeat(470) })
    for (let i = 0; i < 9; i++) h.store.appendMessage(h.g.id, { role: 'user', text: '聊'.repeat(400) })
    const TOKENS = 'Authorization: Bearer supersecrettoken12345678，备用 sk-abcdefghijklmnopqrstuvwx。'
    const longTask = TOKENS + '长'.repeat(20000 - TOKENS.length)
    // Clarification answers (≤4000 chars) extend the member prompt task text,
    // pushing the raw prompt over the 30000 cap.
    const clarification = { answers: [0, 1, 2].map(i => ({ id: 'q' + i, question: '范围' + i + '？', answer: '扩'.repeat(980) })), assumptions: [] }
    const { run } = await h.runner.enqueueMessage({ groupId: h.g.id, text: longTask, override: { members: ['gemini'] }, clarification })
    await h.runner.waitIdle()
    const m = memberOf(h.store.getRun(h.g.id, run.id), 'gemini')
    assert.equal(m.status, 'needs_handoff')
    assert.ok(m.handoff.prompt.length <= 26000, 'P1-11 Gemini prompt budget caps under 26k (< 30k relay limit)')
    assert.ok(m.handoff.prompt.length <= MAX_HANDOFF_PROMPT_CHARS)
    assert.ok(m.handoff.prompt.length > 15000)
    // Secrets (Bearer / sk- key) were redacted before storage and before the cap.
    assert.equal(m.handoff.prompt.includes('supersecrettoken12345678'), false)
    assert.equal(m.handoff.prompt.includes('sk-abcdefghijklmnopqrstuvwx'), false)
    assert.ok(m.handoff.prompt.includes('[已脱敏]'))
  }
  // Active verification code registered by another group's intranet run is redacted if it appears in the prompt text.
  {
    const h = makeHarness(t, { quota: EXHAUSTED })
    const CODE = sampleDigits2
    let remoteResolve
    h.runner.setAdapter('relay', { isAvailable: () => true, async callIntranet({ onCode, onStatus }) { onCode(CODE, new Date(Date.now() + 600000).toISOString(), 'req-code-1'); onStatus('pending_approval', { requestId: 'req-code-1' }); return await new Promise(resolve => { remoteResolve = resolve }) }, cancelIntranet() { return {} } })
    const g2 = h.store.createGroup({ name: '内网群', hubSessionId: 'hub-2', cwd: h.dir })
    const g2run = await h.runner.enqueueMessage({ groupId: g2.id, text: '内网任务', override: { members: ['deepseek'], deepseekChannel: 'intranet' } })
    for (let i = 0; i < 30 && !remoteResolve; i++) await new Promise(r => setTimeout(r, 2))
    assert.ok(remoteResolve, 'intranet adapter reached pending')
    assert.ok(h.runner.getActiveCodes().includes(CODE))
    // Gemini-only group task mentions the active code; the stored handoff prompt must redact it.
    const g3 = h.store.createGroup({ name: 'Gemini 群', hubSessionId: 'hub-3', cwd: h.dir })
    const { run } = await h.runner.enqueueMessage({ groupId: g3.id, text: `请参考这个数字 ${CODE} 但不要告诉别人`, override: { members: ['gemini'] } })
    // Another group still has an intentionally pending intranet run, so wait for this run to settle directly.
    for (let i = 0; i < 200; i++) {
      const st = h.store.getRun(g3.id, run.id)
      if (st && st.status === 'waiting_handoff') break
      await new Promise(r => setTimeout(r, 2))
    }
    const m = memberOf(h.store.getRun(g3.id, run.id), 'gemini')
    assert.equal(m.status, 'needs_handoff')
    assert.equal(m.handoff.prompt.includes(CODE), false, 'active verification code must never be stored in handoff.prompt')
    assert.ok(m.handoff.prompt.includes('[已脱敏]'))
    // cleanup the pending intranet run
    await h.runner.cancelGroupRun(g2.id)
    remoteResolve({ text: 'done' })
    await h.runner.waitIdle()
    void g2run
  }
})

test('handoff prompt is identical to the prompt a normal (non-handoff) call receives under the same state/task', async (t) => {
  // Run a normal Gemini-only task to capture the prompt...
  const h = makeHarness(t, { quota: HEALTHY })
  const { run: normalRun } = await h.runner.enqueueMessage({ groupId: h.g.id, text: '对比提示词是否同源', override: { members: ['gemini'] } })
  await h.runner.waitIdle()
  const normalPrompt = h.calls.gemini[0].prompt
  assert.equal(h.store.getRun(h.g.id, normalRun.id).status, 'done')
  // ...then make quota unknown→still normal? Instead use call-time quota failure with the same prompt input by
  // comparing the stored prompt to the prompt the adapter received in a fresh runner with identical state history.
  const dir2 = makeTempDir()
  t.after(() => fs.rmSync(dir2, { recursive: true, force: true }))
  const store2 = createGroupStore(dir2)
  const g2 = store2.createGroup({ name: '员工协作群', hubSessionId: 'hub-1', cwd: dir2 })
  const captured = []
  const runner2 = createGroupRunner({
    store: store2, autoSeed: false,
    adapters: {
      deepseek: { isAvailable: () => true, async callLocal() { return { text: 'x' } }, cancelLocal() {} },
      gemini: { isAvailable: () => true, async call(args) { captured.push(args.prompt); throw Object.assign(new Error('quota exceeded RESOURCE_EXHAUSTED'), { code: 'GEMINI_FAILED' }) }, cancel() {} },
      relay: { isAvailable: () => false },
    },
    geminiQuota: { getQuota: async () => HEALTHY },
  })
  t.after(() => runner2.stop())
  const { run: r2 } = await runner2.enqueueMessage({ groupId: g2.id, text: '对比提示词是否同源', override: { members: ['gemini'] }, requestId: 'same-req' })
  await runner2.waitIdle()
  const m2 = memberOf(store2.getRun(g2.id, r2.id), 'gemini')
  assert.equal(m2.handoff.prompt, captured[0])
  // The builder content is the same as the normal call (same compact sections; ids may differ between stores).
  assert.ok(normalPrompt.startsWith('[群聊设定 · 员工协作群] 分工：规划/调研/设计/整合（'))
  assert.ok(m2.handoff.prompt.startsWith('[群聊设定 · 员工协作群] 分工：规划/调研/设计/整合（'))
  assert.ok(normalPrompt.endsWith('\n\n对比提示词是否同源'))
  assert.ok(m2.handoff.prompt.endsWith('\n\n对比提示词是否同源'))
  // sanity: redactSensitiveText is what the prompt store uses (unchanged text here).
  assert.equal(m2.handoff.prompt, redactSensitiveText(captured[0], []))
})
