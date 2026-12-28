import { cleanupGroupFixture } from './group-fixture.mjs'
// v22 polish regression tests:
// 1) DeepSeek adapter waits for background child sessions before finalizing.
// 2) Production (no injected geminiQuota probe) skips the Gemini App preflight
//    and never downgrades a quota error to waiting_handoff.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createDeepSeekAdapter } from '../gateway/adapters.mjs'
import { createGroupRunner } from '../gateway/runner.mjs'
import { createGroupStore } from '../gateway/repo-rooms.mjs'

function makeTempDir(prefix = 'dsh-polish-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function rec(type, seq, data = {}) {
  return { type: 'event', event: { type, seq, data } }
}

function assistant(seq, text) {
  return rec('assistant/message', seq, { message: { content: [{ type: 'text', text }] } })
}

test('polish: DeepSeek adapter waits while background child sessions run, then returns the final wake-up reply (not the preamble)', async () => {
  const records = [
    rec('turn/start', 9),
    rec('user/message', 10, { source: { kind: 'user', rpcId: 'req-child' } }),
    assistant(12, '已派发子智能体，稍后汇总结果。'),
    rec('turn/end', 13, { reason: 'stop' }),
  ]
  let listCalls = 0
  let wakeInjected = false
  const sc = {
    async state() { return { cursor: 3, running: false, queue: [], pendingInput: [] } },
    async prompt() { return { accepted: true } },
    async wait() { return { reason: 'idle', state: { cursor: 13, running: false }, output: { records: [] } } },
    async events() { return { cursor: 23, hasMore: false, records: records.slice() } },
    cancel() { return { accepted: true } },
  }
  const adapter = createDeepSeekAdapter(sc, {
    childPollMs: 5,
    childSettleGraceMs: 100,
    listSessions: async () => {
      listCalls += 1
      if (listCalls <= 2) return [{ id: 'child-1', parentSessionId: 'hub-child', running: true }]
      if (!wakeInjected) {
        wakeInjected = true
        records.push(
          rec('turn/start', 20),
          assistant(22, '最终汇总：子任务全部完成。'),
          rec('turn/end', 23, { reason: 'stop' }),
        )
      }
      return [{ id: 'child-1', parentSessionId: 'hub-child', running: false }]
    },
  })
  const out = await adapter.callLocal({ sessionId: 'hub-child', prompt: '干活', requestId: 'req-child' })
  assert.equal(out.text, '最终汇总：子任务全部完成。', 'must pick the last wake-up assistant message, not the first-turn preamble')
  assert.ok(listCalls >= 3, 'adapter kept polling session summaries while the child was running')
  assert.equal(wakeInjected, true)
})

test('polish: without a session-list source the DeepSeek adapter keeps the legacy behavior (first turn reply)', async () => {
  const records = [
    rec('turn/start', 9),
    rec('user/message', 10, { source: { kind: 'user', rpcId: 'req-legacy' } }),
    assistant(12, '第一轮回答'),
    rec('turn/end', 13, { reason: 'stop' }),
  ]
  const sc = {
    async state() { return { cursor: 3, running: false, queue: [], pendingInput: [] } },
    async prompt() { return { accepted: true } },
    async wait() { return { reason: 'idle', state: { cursor: 13, running: false }, output: { records: [] } } },
    async events() { return { cursor: 13, hasMore: false, records: records.slice() } },
    cancel() { return { accepted: true } },
  }
  const adapter = createDeepSeekAdapter(sc)
  const out = await adapter.callLocal({ sessionId: 'hub-legacy', prompt: 'hi', requestId: 'req-legacy' })
  assert.equal(out.text, '第一轮回答')
})

test('polish: abort signal and timeout guard still stop the child-wait loop (never wait forever)', async () => {
  const records = [
    rec('turn/start', 9),
    rec('user/message', 10, { source: { kind: 'user', rpcId: 'req-wait' } }),
    assistant(12, '已派发子智能体。'),
    rec('turn/end', 13, { reason: 'stop' }),
  ]
  const sc = {
    async state() { return { cursor: 3, running: false, queue: [], pendingInput: [] } },
    async prompt() { return { accepted: true } },
    async wait() { return { reason: 'idle', state: { cursor: 13, running: false }, output: { records: [] } } },
    async events() { return { cursor: 13, hasMore: false, records: records.slice() } },
    cancel() { return { accepted: true } },
  }
  const listSessions = async () => [{ id: 'child-x', parentSessionId: 'hub-wait', running: true }]

  const ac = new AbortController()
  const abortAdapter = createDeepSeekAdapter(sc, { listSessions, childPollMs: 10, childSettleGraceMs: 50 })
  setTimeout(() => ac.abort(), 25)
  await assert.rejects(
    () => abortAdapter.callLocal({ sessionId: 'hub-wait', prompt: 'x', requestId: 'req-wait', signal: ac.signal }),
    (err) => err && (err.name === 'AbortError' || err.code === 'ABORTED'),
  )

  const timeoutAdapter = createDeepSeekAdapter(sc, { listSessions, childPollMs: 20, childSettleGraceMs: 50 })
  await assert.rejects(
    () => timeoutAdapter.callLocal({ sessionId: 'hub-wait', prompt: 'x', requestId: 'req-wait', timeoutMs: 40 }),
    (err) => err && (err.name === 'TimeoutError' || err.code === 'TIMEOUT'),
  )
})

test('polish: Gemini quota failure without an injected quota probe is a normal failed member (no waiting_handoff, no preflight)', async (t) => {
  const dir = makeTempDir()
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '无预检群', anchorSessionId: 'hub-noquota', cwd: dir })
  let gemCalls = 0
  const runner = createGroupRunner({
    store,
    autoSeed: false,
    memberTimeoutMsOverride: 5000,
    adapters: {
      deepseek: { isAvailable: () => true, callLocal: async () => ({ text: 'ds' }), cancelLocal() {} },
      gemini: {
        isAvailable: () => true,
        async call() {
          gemCalls += 1
          throw Object.assign(new Error('quota exhausted'), { code: 'GEMINI_QUOTA_EXHAUSTED', quotaExhausted: true })
        },
        cancel() {},
      },
      relay: { isAvailable: () => false },
    },
  })
  cleanupGroupFixture(t, dir, store, runner)
  const res = await runner.enqueueMessage({ groupId: g.id, text: '@Gemini 帮我写一段说明' })
  await runner.waitIdle()
  const run = store.getRun(g.id, res.run.id)
  const gm = run.members.find((m) => m.memberId === 'gemini')
  assert.equal(gemCalls, 1)
  assert.equal(gm.status, 'failed', 'quota error is now a normal failure, not needs_handoff')
  assert.notEqual(run.status, 'waiting_handoff')
  assert.equal(gm.handoff, undefined)
  assert.equal(run.handoff === undefined || run.handoff === null, true)
})
