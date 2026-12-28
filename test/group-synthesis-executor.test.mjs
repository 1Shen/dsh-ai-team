import { cleanupGroupFixture } from './group-fixture.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { createGroupStore } from '../gateway/repo-rooms.mjs'
import { createGroupRunner } from '../gateway/runner.mjs'

function makeTempDir(prefix = 'dsh-grp-synth-exec-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

test('synthesisExecutor: default gemini (v21), deepseek update persists, invalid rejected, resetDefaults restores gemini, old room normalizes', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '整合者设置群', anchorSessionId: 'hub-exec-set', cwd: dir })
  assert.equal(g.synthesisExecutor, 'gemini')
  const upd = store.updateGroup(g.id, { synthesisExecutor: 'deepseek' })
  assert.equal(upd.synthesisExecutor, 'deepseek')
  await store.flushAll()
  const store2 = createGroupStore(dir)
  assert.equal(store2.getGroupMeta(g.id).synthesisExecutor, 'deepseek')
  for (const bad of ['openai', 'DeepSeek', '', null, 1, true, {}, []]) {
    assert.throws(() => store2.updateGroup(g.id, { synthesisExecutor: bad }),
      e => e.status === 400 && e.code === 'INVALID_SYNTHESIS_EXECUTOR', 'invalid executor: ' + JSON.stringify(bad))
  }
  assert.equal(store2.getGroupMeta(g.id).synthesisExecutor, 'deepseek', 'invalid value does not change state')
  assert.equal(store2.updateGroup(g.id, { resetDefaults: true }).synthesisExecutor, 'gemini')
  // Simulate old persisted room without the field.
  await store2.flushAll()
  const idxPath = path.join(dir, 'groups-index.json')
  const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'))
  delete idx.groups[0].synthesisExecutor
  fs.writeFileSync(idxPath, JSON.stringify(idx, null, 2), 'utf8')
  const store3 = createGroupStore(dir)
  assert.equal(store3.getGroupMeta(g.id).synthesisExecutor, 'gemini')
})

test('auto synthesis runs on Gemini when synthesisExecutor=gemini; DeepSeek only answers as member', async (t) => {
  const dir = makeTempDir()
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: 'Gemini 自动整合群', anchorSessionId: 'hub-auto-gem', cwd: dir })
  store.updateGroup(g.id, { synthesis: true, synthesisExecutor: 'gemini' })
  const dsCalls = []
  const gemCalls = []
  const runner = createGroupRunner({
    store, autoSeed: false,
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal(args) { dsCalls.push(args); return { text: 'DeepSeek 成员回答' } },
        cancelLocal() {},
      },
      gemini: {
        isAvailable: () => true,
        async call(args) {
          gemCalls.push(args)
          if (args.prompt.includes('[群聊整合]')) {
            return { text: 'Gemini 自动整合结果。', effort: args.effort ? { requested: args.effort, applied: true, level: args.effort, model: 'gemini-4-neon-' + args.effort } : null }
          }
          return { text: 'Gemini 成员回答' }
        },
        cancel() {},
      },
      relay: { isAvailable: () => false },
    },
  })
  cleanupGroupFixture(t, dir, store, runner)
  const run = (await runner.enqueueMessage({ groupId: g.id, text: '两位一起回答', override: { members: ['deepseek', 'gemini'] } })).run
  await runner.waitIdle()
  const stored = store.getRun(g.id, run.id)
  assert.equal(stored.status, 'done')
  assert.equal(stored.synthesis.status, 'done')
  assert.equal(stored.synthesis.executor, 'gemini')
  assert.equal(stored.synthesis.roleName, 'Gemini·整合')
  assert.equal(stored.synthesis.channel, 'agy')
  assert.equal(stored.synthesis.text, 'Gemini 自动整合结果。')
  assert.equal(stored.finalAnswerText, 'Gemini 自动整合结果。')
  assert.equal(dsCalls.length, 1, 'DeepSeek only participated as a member')
  assert.equal(dsCalls[0].prompt.includes('[群聊整合]'), false)
  const synthCalls = gemCalls.filter(a => a.prompt.includes('[群聊整合]'))
  assert.equal(synthCalls.length, 1, 'Gemini performed the one synthesis call')
  assert.ok(synthCalls[0].prompt.startsWith('[群聊整合]'))
  assert.ok(synthCalls[0].prompt.includes('DeepSeek 成员回答') && synthCalls[0].prompt.includes('Gemini 成员回答'))
  assert.equal(synthCalls[0].callerKey, 'hub-auto-gem')
  assert.equal(synthCalls[0].effort, 'high')
  const synthMsgs = store.getGroupDetail(g.id).messages.filter(m => m.roleName === 'Gemini·整合')
  assert.equal(synthMsgs.length, 1)
  assert.equal(synthMsgs[0].memberId, 'gemini')
  assert.equal(synthMsgs[0].displayName, 'Gemini')
  assert.equal(synthMsgs[0].channel, 'agy')
  assert.equal(synthMsgs[0].text, 'Gemini 自动整合结果。')
})

test('on-demand synthesis uses the group executor (Gemini); missing executor adapter is a controlled 503', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: 'Gemini 按需整合群', anchorSessionId: 'hub-manual-gem', cwd: dir })
  store.updateGroup(g.id, { synthesisExecutor: 'gemini' })
  const dsCalls = []
  const gemCalls = []
  const runner = createGroupRunner({
    store, autoSeed: false,
    adapters: {
      deepseek: { isAvailable: () => true, async callLocal(args) { dsCalls.push(args); return { text: 'DeepSeek 成员回答' } }, cancelLocal() {} },
      gemini: {
        isAvailable: () => true,
        async call(args) {
          gemCalls.push(args)
          if (args.prompt.includes('[群聊整合]')) return { text: 'Gemini 按需整合结果。', effort: { requested: args.effort, applied: true, level: args.effort } }
          return { text: 'Gemini 成员回答' }
        },
        cancel() {},
      },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())
  const run = (await runner.enqueueMessage({ groupId: g.id, text: '两位一起回答', override: { members: ['deepseek', 'gemini'] } })).run
  await runner.waitIdle()
  assert.equal(gemCalls.length, 1, 'no automatic synthesis by default')
  const res = await runner.synthesizeRun({ groupId: g.id, runId: run.id })
  assert.equal(res.deduplicated, false)
  assert.equal(res.run.synthesis.status, 'done')
  assert.equal(res.run.synthesis.executor, 'gemini')
  assert.equal(res.run.synthesis.roleName, 'Gemini·整合')
  assert.equal(res.run.synthesis.text, 'Gemini 按需整合结果。')
  assert.equal(res.run.finalAnswerText, 'Gemini 按需整合结果。')
  assert.equal(dsCalls.length, 1)
  const synthCall = gemCalls.find(a => a.prompt.includes('[群聊整合]'))
  assert.ok(synthCall)
  assert.ok(synthCall.prompt.startsWith('[群聊整合]'))
  assert.equal(synthCall.callerKey, 'hub-manual-gem')
  assert.equal(synthCall.effort, 'high')
  const msgs = store.getGroupDetail(g.id).messages.filter(m => m.roleName === 'Gemini·整合')
  assert.equal(msgs.length, 1)
  assert.equal(msgs[0].memberId, 'gemini')
  assert.equal(msgs[0].channel, 'agy')

  // Another run; a runner without a Gemini adapter fails manual synthesis with 503 GEMINI_UNAVAILABLE, keeping replies.
  const g2 = store.createGroup({ name: '无 Gemini 适配器群', anchorSessionId: 'hub-no-gem', cwd: dir })
  store.updateGroup(g2.id, { synthesisExecutor: 'gemini' })
  const runner2 = createGroupRunner({
    store, autoSeed: false,
    adapters: {
      deepseek: { isAvailable: () => true, async callLocal() { return { text: 'DeepSeek 成员回答' } }, cancelLocal() {} },
      gemini: { isAvailable: () => true, async call() { return { text: 'Gemini 成员回答' } }, cancel() {} },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner2.stop())
  const run2 = (await runner2.enqueueMessage({ groupId: g2.id, text: '两位一起回答', override: { members: ['deepseek', 'gemini'] } })).run
  await runner2.waitIdle()
  // Swap to an adapter set missing Gemini entirely.
  runner2.setAdapter('gemini', null)
  await assert.rejects(() => runner2.synthesizeRun({ groupId: g2.id, runId: run2.id }), e => e.status === 503 && e.code === 'GEMINI_UNAVAILABLE')
  const stored2 = store.getRun(g2.id, run2.id)
  assert.equal(stored2.status, 'done')
  assert.equal(stored2.finalAnswerText.includes('DeepSeek 成员回答') && stored2.finalAnswerText.includes('Gemini 成员回答'), true)
  assert.equal(store.getGroupDetail(g2.id).messages.some(m => /·整合$/.test(String(m.roleName || ''))), false)
})
