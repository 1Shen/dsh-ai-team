import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { createGroupStore, deriveRoomId, MAX_GROUPS, MAX_ROOMS } from '../group-store.js'
import { createGroupRunner } from '../group-runner.js'

function makeTmpDir(prefix = 'dsh-v12-b-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

async function waitUntil(fn, ms = 3000) {
  const deadline = Date.now() + ms
  while (Date.now() < deadline) {
    if (fn()) return
    await new Promise(r => setTimeout(r, 10))
  }
  throw new Error('waitUntil timed out')
}

test('B2: pumpQueues from group B must NOT hijack group A waiting_handoff run or start its queued follow-up', async (t) => {
  const dir = makeTmpDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const wd = path.join(dir, 'ws')
  fs.mkdirSync(wd, { recursive: true })
  const store = createGroupStore(path.join(dir, 'ec'), { layout: 'rooms' })
  const gA = store.createGroup({ name: '群A', hubSessionId: 'hub-a', cwd: wd })
  const gB = store.createGroup({ name: '群B', hubSessionId: 'hub-b', cwd: wd })

  const quotaProbe = {
    async getQuota() {
      return { available: true, exhausted: true, weeklyRemaining: 0, fiveHourRemaining: 0 }
    },
  }
  let gemCalls = 0
  let dsBCalls = 0
  const runner = createGroupRunner({
    store,
    autoSeed: false,
    geminiQuota: quotaProbe,
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal({ sessionId }) {
          if (sessionId === 'hub-b') dsBCalls++
          return { text: 'DS reply' }
        },
        cancelLocal() {},
      },
      gemini: {
        isAvailable: () => true,
        async call() { gemCalls++; return { text: 'Gem reply' } },
        cancel() {},
      },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())

  // Group A triggers waiting_handoff on R1 (holds gemini:agy).
  const r1 = await runner.enqueueMessage({ groupId: gA.id, text: '@Gemini 第一轮等待接续' })
  await waitUntil(() => store.getRun(gA.id, r1.run.id)?.status === 'waiting_handoff')
  // v21: R2 is DeepSeek-only (deepseek:local), disjoint from R1's gemini:agy
  // slot, so R2 runs in parallel instead of queueing behind the waiting run.
  const r2 = await runner.enqueueMessage({ groupId: gA.id, text: '@DeepSeek 并行中的第二轮' })
  assert.equal(store.getGroupQueueState(gA.id).activeRunId, r1.run.id)
  assert.deepEqual(store.getGroupQueueState(gA.id).pendingQueue, [])
  await waitUntil(() => store.getRun(gA.id, r2.run.id)?.status === 'done')
  assert.equal(store.getRun(gA.id, r1.run.id).status, 'waiting_handoff', 'R1 stays waiting for manual handoff')

  // Group B finishes a task and triggers pumpQueues().
  await runner.enqueueMessage({ groupId: gB.id, text: '@DeepSeek 群B任务' })
  await waitUntil(() => dsBCalls === 1)
  await runner.waitIdle()

  // Group A's waiting_handoff R1 MUST still be active and untouched by group B's pump.
  assert.equal(store.getGroupQueueState(gA.id).activeRunId, r1.run.id)
  assert.deepEqual(store.getGroupQueueState(gA.id).pendingQueue, [])
  assert.equal(store.getRun(gA.id, r1.run.id).status, 'waiting_handoff')
  assert.equal(store.getRun(gA.id, r2.run.id).status, 'done')
  assert.equal(gemCalls, 0)

  // Importing R1 still succeeds cleanly; R2 already finished in parallel.
  const imp = await runner.importGeminiAppReply({ groupId: gA.id, runId: r1.run.id, memberId: 'gemini', text: '手动导入的回复' })
  assert.equal(imp.outcome, 'imported')
  await runner.waitIdle()
  assert.equal(store.getRun(gA.id, r1.run.id).status, 'done')
  assert.equal(store.getRun(gA.id, r2.run.id).status, 'done')
})

test('B3: concurrent first enqueueMessage with same request_id on native room deduplicates; existing anchor is reused (no hidden hub created)', async (t) => {
  const dir = makeTmpDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const wd = path.join(dir, 'ws')
  fs.mkdirSync(wd, { recursive: true })
  const store = createGroupStore(path.join(dir, 'ec'), { layout: 'rooms' })
  const anchor = 'session-b3-concurrent'
  const roomId = deriveRoomId(anchor)
  store.ensureNativeRoom({ roomId, anchorSessionId: anchor, cwd: wd, title: '并发首消息房间' })

  let hubCreated = 0
  let dsCalls = 0
  const runner = createGroupRunner({
    store,
    autoSeed: false,
    createHub: async (cwd) => {
      hubCreated++
      await new Promise(r => setTimeout(r, 40))
      return { sessionId: `hub-b3-${hubCreated}`, cwd }
    },
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal() { dsCalls++; return { text: 'OK' } },
        cancelLocal() {},
      },
      gemini: { isAvailable: () => false },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())

  const [a, b] = await Promise.all([
    runner.enqueueMessage({ groupId: roomId, text: '@DeepSeek 并发双击', requestId: 'req-same-1' }),
    runner.enqueueMessage({ groupId: roomId, text: '@DeepSeek 并发双击', requestId: 'req-same-1' }),
  ])
  await runner.waitIdle()
  assert.equal(hubCreated, 0, 'native room already has its anchor session S; no hidden hub is minted')
  assert.equal(a.run.id, b.run.id)
  assert.equal(b.deduplicated, true)
  assert.equal(dsCalls, 1)
  const detail = store.getGroupDetail(roomId)
  assert.equal(detail.messages.filter(m => m.role === 'user').length, 1)
})

test('B4: cancelGroupRun is not overwritten to done by a late-resolving adapter', async (t) => {
  const dir = makeTmpDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const wd = path.join(dir, 'ws')
  fs.mkdirSync(wd, { recursive: true })
  const store = createGroupStore(path.join(dir, 'ec'), { layout: 'rooms' })
  const g = store.createGroup({ name: '取消竞态群', hubSessionId: 'hub-b4', cwd: wd })

  let resolveAdapter
  const runner = createGroupRunner({
    store,
    autoSeed: false,
    adapters: {
      deepseek: {
        isAvailable: () => true,
        callLocal() {
          // Deliberately ignores abort signal and resolves late after cancel!
          return new Promise((resolve) => { resolveAdapter = resolve })
        },
        cancelLocal() {},
      },
      gemini: { isAvailable: () => false },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())

  const enq = await runner.enqueueMessage({ groupId: g.id, text: '@DeepSeek 慢任务' })
  await waitUntil(() => typeof resolveAdapter === 'function')
  await runner.cancelGroupRun(g.id)
  assert.equal(store.getRun(g.id, enq.run.id).status, 'cancelled')

  // Adapter resolves late with text after cancellation
  resolveAdapter({ text: '迟到的回复不应覆盖取消态' })
  await runner.waitIdle()

  const runAfter = store.getRun(g.id, enq.run.id)
  assert.equal(runAfter.status, 'cancelled')
  assert.equal(runAfter.members[0].status, 'cancelled')
  const detail = store.getGroupDetail(g.id)
  assert.equal(detail.messages.filter(m => m.role === 'member').length, 0)
  assert.equal(store.listMemories(g.id).length, 0)
})

test('B5: native rooms exceed legacy 30-group cap without ROOM_LIMIT and deleteRoom works cleanly', async (t) => {
  const dir = makeTmpDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const wd = path.join(dir, 'ws')
  fs.mkdirSync(wd, { recursive: true })
  const store = createGroupStore(path.join(dir, 'ec'), { layout: 'rooms' })

  assert.ok(MAX_ROOMS > MAX_GROUPS)
  for (let i = 0; i < MAX_GROUPS + 10; i++) {
    const anchor = `session-b5-${i}`
    const rid = deriveRoomId(anchor)
    const meta = store.ensureNativeRoom({ roomId: rid, anchorSessionId: anchor, cwd: wd, title: `房间${i}` })
    assert.equal(meta.id, rid)
  }
  assert.equal(store.listGroupSummaries().length, MAX_GROUPS + 10)

  const targetId = deriveRoomId('session-b5-0')
  assert.equal(store.deleteRoom(targetId), true)
  assert.equal(store.getGroupMeta(targetId), null)
  assert.equal(store.listGroupSummaries().length, MAX_GROUPS + 9)
})
