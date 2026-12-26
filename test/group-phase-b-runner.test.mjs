// v20: HTTP employees removed. This file keeps the still-relevant Phase B
// runner coverage (member routing, synthesis executor selection, global
// employee availability overlay, adapter prechecks) using the built-in
// DeepSeek/Gemini employees only.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { createGroupStore } from '../gateway/repo-rooms.mjs'
import { createGroupRunner } from '../gateway/runner.mjs'

function makeTempDir(prefix = 'dsh-phaseb-runner-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function makeRunner(store, dir, handlers = {}) {
  const calls = { ds: [], gemini: [], hub: 0 }
  const adapters = {
    deepseek: {
      isAvailable: () => true,
      async callLocal(args) { calls.ds.push(args); if (typeof handlers.deepseek === 'function') return handlers.deepseek(args); return { text: 'DeepSeek 成员回答' } },
      cancelLocal() {},
    },
    gemini: {
      isAvailable: () => true,
      async call(args) {
        calls.gemini.push(args)
        if (typeof handlers.gemini === 'function') return handlers.gemini(args)
        if (args.prompt.includes('[群聊整合]')) return { text: 'Gemini 写出的整合结果。' }
        return { text: 'Gemini 成员回答' }
      },
      cancel() {},
    },
    relay: { isAvailable: () => false },
  }
  calls.adapters = adapters
  const runner = createGroupRunner({
    store, autoSeed: false,
    resolveDefaultCwd: async () => dir,
    createHub: async () => { calls.hub += 1; return { sessionId: 'hub-created-' + calls.hub } },
    adapters,
  })
  return { runner, calls }
}

test('Gemini employee as group member: @mention routes to the gemini adapter with its role prompt; no DeepSeek call', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const { runner, calls } = makeRunner(store, dir)
  t.after(() => runner.stop())
  const g = store.createGroup({ name: 'Gemini成员路由群', anchorSessionId: 'hub-gemini-route', cwd: dir })
  store.updateGroup(g.id, { members: g.members.map(m => m.id === 'deepseek' ? { ...m, defaultCall: false } : m) })
  const r = (await runner.enqueueMessage({ groupId: g.id, text: '@gemini 请调研一下这个方向' })).run
  await runner.waitIdle()
  assert.equal(calls.gemini.length, 1)
  assert.equal(calls.ds.length, 0)
  assert.ok(calls.gemini[0].prompt.includes('Gemini'))
  assert.ok(calls.gemini[0].prompt.includes('[群聊设定'))
  assert.equal(calls.gemini[0].callerKey, 'hub-gemini-route', 'group Gemini runs on the unified anchor session S')
  const run = store.getRun(g.id, r.id)
  assert.equal(run.status, 'done')
  assert.deepEqual(run.called, ['gemini'])
  assert.equal(run.channels.gemini, 'agy')
  const msg = store.getGroupDetail(g.id).messages.find(m => m.role === 'member')
  assert.equal(msg.memberId, 'gemini')
  assert.equal(msg.channel, 'agy')
  assert.equal(msg.text, 'Gemini 成员回答')
})

test('auto and manual synthesis can use the Gemini employee executor; DeepSeek only answers as member', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const { runner, calls } = makeRunner(store, dir)
  t.after(() => runner.stop())
  const g = store.createGroup({ name: 'Gemini整合执行者群', anchorSessionId: 'hub-gemini-synth', cwd: dir })
  store.updateGroup(g.id, { members: g.members, synthesis: true, synthesisExecutor: 'gemini' })
  const r = (await runner.enqueueMessage({ groupId: g.id, text: '两位一起回答', override: { members: ['deepseek', 'gemini'] } })).run
  await runner.waitIdle()
  const run = store.getRun(g.id, r.id)
  assert.equal(run.status, 'done')
  assert.equal(run.synthesis.status, 'done')
  assert.equal(run.synthesis.executor, 'gemini')
  assert.equal(run.synthesis.executorName, 'Gemini')
  assert.equal(run.synthesis.roleName, 'Gemini·整合')
  assert.equal(run.synthesis.channel, 'agy')
  assert.equal(run.synthesis.text, 'Gemini 写出的整合结果。')
  assert.equal(run.finalAnswerText, 'Gemini 写出的整合结果。')
  assert.equal(calls.ds.length, 1, 'DeepSeek answered only as a member')
  assert.equal(calls.ds[0].prompt.includes('[群聊整合]'), false)
  const synthCalls = calls.gemini.filter(c => c.prompt.includes('[群聊整合]'))
  assert.equal(synthCalls.length, 1)
  assert.ok(synthCalls[0].prompt.startsWith('[群聊整合]'))
  assert.equal(synthCalls[0].callerKey, 'hub-gemini-synth', 'synthesis runs on the executor session S')
  assert.ok(synthCalls[0].prompt.includes('DeepSeek 成员回答'))
  assert.ok(synthCalls[0].prompt.includes('Gemini 成员回答'))
  const synthMsgs = store.getGroupDetail(g.id).messages.filter(m => m.roleName === 'Gemini·整合')
  assert.equal(synthMsgs.length, 1)
  assert.equal(synthMsgs[0].memberId, 'gemini')
  assert.equal(synthMsgs[0].channel, 'agy')
  // Manual synthesis also works with the Gemini executor (new run with synthesis off).
  store.updateGroup(g.id, { synthesis: false, synthesisExecutor: 'gemini' })
  const r2 = (await runner.enqueueMessage({ groupId: g.id, text: '两位再回答一次', override: { members: ['deepseek', 'gemini'] } })).run
  await runner.waitIdle()
  assert.equal(calls.gemini.filter(c => c.prompt.includes('[群聊整合]')).length, 1, 'no auto synthesis with synthesis=false')
  const manual = await runner.synthesizeRun({ groupId: g.id, runId: r2.id })
  assert.equal(manual.run.synthesis.status, 'done')
  assert.equal(manual.run.synthesis.executor, 'gemini')
  assert.equal(manual.run.synthesis.roleName, 'Gemini·整合')
  assert.equal(manual.run.synthesis.text, 'Gemini 写出的整合结果。')
})

test('global employee disabled overlay blocks routing and runtime calls; re-enable restores without losing history config', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const { runner, calls } = makeRunner(store, dir)
  t.after(() => runner.stop())
  const g = store.createGroup({ name: '全局停用员工群', anchorSessionId: 'hub-disabled-overlay', cwd: dir })
  const geminiMember = g.members.find(m => m.id === 'gemini')
  store.updateGroup(g.id, { members: [{ ...geminiMember, defaultCall: true }] })
  store.saveEmployee({ id: 'gemini', enabled: false })
  const meta = store.getGroupMeta(g.id)
  assert.equal(meta.members[0].enabled, false)
  assert.equal(meta.members[0].employeeDisabled, true)
  await assert.rejects(() => runner.enqueueMessage({ groupId: g.id, text: '还能回答吗' }), e => e.status === 400 && (e.code === 'NO_AVAILABLE_MEMBER' || e.code === 'INVALID_OVERRIDE'))
  assert.equal(calls.gemini.length, 0)
  // Re-enable global employee: raw room member enabled/defaultCall preserved (overlay is read-only).
  store.saveEmployee({ id: 'gemini', enabled: true })
  const restored = store.getGroupMeta(g.id)
  assert.equal(restored.members[0].enabled, true)
  assert.equal(restored.members[0].employeeDisabled, undefined)
  const r = (await runner.enqueueMessage({ groupId: g.id, text: '现在回答' })).run
  await runner.waitIdle()
  assert.equal(calls.gemini.length, 1)
  assert.equal(store.getRun(g.id, r.id).status, 'done')
})

test('manual synthesizeRun prechecks the selected Gemini executor adapter (not DeepSeek); works with DeepSeek adapter absent', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const { runner, calls } = makeRunner(store, dir)
  t.after(() => runner.stop())
  const g = store.createGroup({ name: 'Gemini手动整合预检群', anchorSessionId: 'hub-gemini-precheck', cwd: dir })
  store.updateGroup(g.id, { members: g.members, synthesis: false, synthesisExecutor: 'gemini' })
  const r = (await runner.enqueueMessage({ groupId: g.id, text: '两位先回答，稍后手动整合', override: { members: ['deepseek', 'gemini'] } })).run
  await runner.waitIdle()
  assert.equal(store.getRun(g.id, r.id).status, 'done')
  assert.equal(calls.gemini.filter(c => c.prompt.includes('[群聊整合]')).length, 0)
  // Gemini adapter unavailable while DeepSeek is available -> controlled GEMINI error, not DEEPSEEK_UNAVAILABLE.
  runner.setAdapter('gemini', null)
  await assert.rejects(() => runner.synthesizeRun({ groupId: g.id, runId: r.id }), e => e.status === 503 && e.code === 'GEMINI_UNAVAILABLE')
  // DeepSeek adapter absent but Gemini adapter available -> manual synthesis still succeeds.
  runner.setAdapter('deepseek', null)
  runner.setAdapter('gemini', calls.adapters.gemini)
  const manual = await runner.synthesizeRun({ groupId: g.id, runId: r.id })
  assert.equal(manual.run.synthesis.status, 'done')
  assert.equal(manual.run.synthesis.executor, 'gemini')
  assert.equal(manual.run.synthesis.text, 'Gemini 写出的整合结果。')
  assert.equal(calls.gemini.filter(c => c.prompt.includes('[群聊整合]')).length, 1)
  // No member adapter was invoked during manual synthesis besides Gemini synthesis.
  assert.equal(calls.ds.length, 1, 'only the original DeepSeek member answer ran; no DeepSeek synthesis call')
})
