import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { createGroupStore } from '../group-store.js'
import { createGroupRunner } from '../group-runner.js'

function makeTempDir(prefix = 'dsh-grp-phase-a-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function makeRunner(store, dir, handlers = {}) {
  const calls = { ds: [], gemini: [], preflight: [], intranet: [] }
  const runner = createGroupRunner({
    store, autoSeed: false,
    resolveDefaultCwd: async () => dir,
    createHub: async () => ({ sessionId: 'hub-created-' + Math.random().toString(36).slice(2, 8) }),
    adapters: {
      preflight: async (args) => {
        calls.preflight.push(args)
        if (typeof handlers.preflight === 'function') return handlers.preflight(args)
        return { text: JSON.stringify({ needsClarification: false, questions: [], assumptions: [], profileHints: [] }) }
      },
      deepseek: {
        isAvailable: () => true,
        async callLocal(args) {
          calls.ds.push(args)
          if (typeof handlers.deepseek === 'function') return handlers.deepseek(args)
          return { text: '结论：DeepSeek 完成本轮。' }
        },
        cancelLocal() {},
      },
      gemini: {
        isAvailable: () => true,
        async call(args) {
          calls.gemini.push(args)
          if (typeof handlers.gemini === 'function') return handlers.gemini(args)
          return { text: '结论：Gemini 完成本轮。' }
        },
        cancel() {},
      },
      relay: {
        isAvailable: () => true,
        async callIntranet(args) {
          calls.intranet.push(args)
          if (typeof handlers.intranet === 'function') return handlers.intranet(args)
          return { text: '结论：出差 DS 完成本轮。' }
        },
        cancelIntranet() {},
      },
    },
  })
  return { runner, calls }
}

test('voiceCleanup setting: default on, persisted false/true, invalid rejected, resetDefaults restores default, old room normalizes', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '语音清理设置', hubSessionId: 'hub-voice-settings', cwd: dir })
  assert.equal(g.voiceCleanup, true, 'new room defaults voice cleanup on')
  assert.equal(store.updateGroup(g.id, { voiceCleanup: false }).voiceCleanup, false)
  await store.flushAll()
  const store2 = createGroupStore(dir)
  assert.equal(store2.getGroupMeta(g.id).voiceCleanup, false)
  assert.throws(() => store2.updateGroup(g.id, { voiceCleanup: 'no' }), e => e.status === 400 && e.code === 'INVALID_VOICE_CLEANUP')
  assert.equal(store2.getGroupMeta(g.id).voiceCleanup, false)
  assert.equal(store2.updateGroup(g.id, { resetDefaults: true }).voiceCleanup, true)
  // Old room missing the field normalizes to default (true).
  await store2.flushAll()
  const idxPath = path.join(dir, 'groups-index.json')
  const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'))
  delete idx.groups[0].voiceCleanup
  fs.writeFileSync(idxPath, JSON.stringify(idx, null, 2), 'utf8')
  const store3 = createGroupStore(dir)
  assert.equal(store3.getGroupMeta(g.id).voiceCleanup, true)
})

test('enqueue voice cleanup: original stored/displayed intact, cleaned modelText sent to member prompt, metadata recorded; useRawText and room switch skip cleanup', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const { runner, calls } = makeRunner(store, dir)
  t.after(() => runner.stop())
  const g = store.createGroup({ name: '语音清理群', hubSessionId: 'hub-voice-1', cwd: dir })
  const raw = '嗯，第一行  内容\n这个这个需求先做'
  const cleaned = '第一行 内容\n这个需求先做'
  const first = (await runner.enqueueMessage({ groupId: g.id, text: raw, override: { members: ['deepseek'] } })).run
  await runner.waitIdle()
  const detail = store.getGroupDetail(g.id)
  const userMsg = detail.messages.find(m => m.role === 'user')
  assert.equal(userMsg.text, raw, 'chat record keeps original raw text')
  assert.equal(userMsg.modelText, cleaned, 'derived modelText stored separately')
  assert.equal(userMsg.cleanup.changed, true)
  assert.equal(userMsg.cleanup.removedChars, raw.length - cleaned.length)
  const storedRun = store.getRun(g.id, first.id)
  assert.equal(storedRun.text, raw)
  assert.equal(storedRun.modelText, cleaned)
  assert.equal(storedRun.cleanup.changed, true)
  assert.equal(calls.ds.length, 1)
  assert.ok(calls.ds[0].prompt.endsWith('\n\n' + cleaned), 'member prompt uses cleaned modelText as the user task')
  assert.equal(calls.ds[0].prompt.includes('嗯，第一行'), false, 'raw fillers are not sent to the model')
  // Trace exists per member, with memory/recent/profile metadata.
  const tr = storedRun.contextTraces.deepseek
  assert.ok(tr && tr.memory && tr.recent && tr.profile)
  assert.equal(tr.taskChars, cleaned.length)
  assert.equal(tr.recent.hot.messageIds.includes(userMsg.id), false, 'own task is not duplicated in recent context')

  // useRawText=true: only this message uses raw text; record/modelText/flag reflect it.
  const second = (await runner.enqueueMessage({ groupId: g.id, text: '呃，这次用原文', useRawText: true, override: { members: ['deepseek'] } })).run
  await runner.waitIdle()
  assert.equal(calls.ds.length, 2)
  // v20 scene C (config unchanged, nobody else spoke since DeepSeek's last reply): raw user text only.
  assert.equal(calls.ds[1].prompt, '呃，这次用原文')
  const secondStored = store.getRun(g.id, second.id)
  assert.equal(secondStored.cleanup.enabled, false)
  assert.equal(secondStored.cleanup.changed, false)
  assert.equal(secondStored.modelText, '呃，这次用原文')

  // Room switch OFF: cleanup skipped for later messages.
  store.updateGroup(g.id, { voiceCleanup: false })
  await runner.enqueueMessage({ groupId: g.id, text: '嗯，房间关闭后原文', override: { members: ['deepseek'] } })
  await runner.waitIdle()
  assert.equal(calls.ds[2].prompt, '嗯，房间关闭后原文')
  const thirdUserMsg = store.getGroupDetail(g.id).messages.filter(m => m.role === 'user').slice(-1)[0]
  assert.equal(thirdUserMsg.cleanup.enabled, false)
  assert.equal(thirdUserMsg.cleanup.changed, false)
})

test('per-member contextTrace is channel-accurate for mixed intranet/normal members; memory snapshots are frozen metadata', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const { runner, calls } = makeRunner(store, dir)
  t.after(() => runner.stop())
  const g = store.createGroup({ name: '混合通道追踪群', hubSessionId: 'hub-mixed-trace', cwd: dir })
  store.saveManualMemory({ group_id: g.id, scope: 'global', kind: 'fact', title: '全局技术记忆', content: 'global-only-token', pinned: true, tags: ['trace'] })
  store.saveManualMemory({ group_id: g.id, scope: `group:${g.id}`, kind: 'fact', title: '本群技术记忆', content: 'group-only-token', pinned: true, tags: ['trace'] })
  const result = await runner.enqueueMessage({
    groupId: g.id, text: '检查 trace 记忆',
    override: { members: ['deepseek', 'gemini'], deepseekChannel: 'intranet' },
  })
  await runner.waitIdle()
  const run = store.getRun(g.id, result.run.id)
  assert.equal(run.status, 'done')
  const dsTrace = run.contextTraces.deepseek
  const gmTrace = run.contextTraces.gemini
  assert.ok(dsTrace && gmTrace)
  const dsTitles = dsTrace.memory.snapshots.map(s => s.title)
  const gmTitles = gmTrace.memory.snapshots.map(s => s.title)
  assert.ok(dsTitles.includes('本群技术记忆'))
  assert.equal(dsTitles.includes('全局技术记忆'), false, 'intranet trace must not claim the global memory was injected')
  assert.ok(gmTitles.includes('全局技术记忆') && gmTitles.includes('本群技术记忆'))
  assert.equal(dsTrace.channel, 'intranet')
  assert.equal(dsTrace.profile.rulesOnly, true)
  assert.equal(gmTrace.profile.rulesOnly, false)
  assert.ok(dsTrace.memory.snapshots.every(s => typeof s.chars === 'number' && !('content' in s)), 'snapshot stores metadata, not memory body')
  // Actual prompts line up with per-member traces.
  const dsPrompt = calls.intranet[0].prompt
  const gmPrompt = calls.gemini[0].prompt
  assert.ok(dsPrompt.includes('本群技术记忆') && !dsPrompt.includes('全局技术记忆'))
  assert.ok(gmPrompt.includes('全局技术记忆') && gmPrompt.includes('本群技术记忆'))
  // run-level legacy ids remain for backward compatibility but are not used by the new UI when traces exist.
  assert.ok(Array.isArray(run.injectedMemoryIds) && run.injectedMemoryIds.length >= 1)
  // Renaming/deleting a memory later must not mutate the historical trace snapshot.
  const before = JSON.stringify(run.contextTraces)
  const mems = store.listMemories(g.id)
  const target = mems.find(m => m.title === '本群技术记忆')
  store.deleteMemory(target.id)
  const afterRun = store.getRun(g.id, run.id)
  assert.equal(JSON.stringify(afterRun.contextTraces), before, 'contextTrace is a historical snapshot')
})

test('turn cards persist locally (zero extra model calls); v20 slim prompt injects no recent transcript, cards or quoted originals; quoted ids still recorded', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  let replyNo = 0
  const { runner, calls } = makeRunner(store, dir, {
    deepseek: async () => {
      replyNo += 1
      return replyNo === 1
        ? { text: '结论：完成。\n\n细节：修改了 `src/legacy-parser.js`，测试通过。' + '补充细节。'.repeat(80) }
        : { text: '结论：第 ' + replyNo + ' 轮完成。\n\n细节：继续处理。' + '补充细节。'.repeat(80) }
    },
  })
  t.after(() => runner.stop())
  const g = store.createGroup({ name: '回合卡集成群', hubSessionId: 'hub-turn-cards', cwd: dir })
  const r1 = (await runner.enqueueMessage({ groupId: g.id, text: '第一轮：处理 legacy-parser 并写报告', override: { members: ['deepseek'] } })).run
  await runner.waitIdle()
  const d1 = store.getGroupDetail(g.id)
  const msg1 = d1.messages.find(m => m.role === 'member')
  assert.equal(msg1.roleName, '架构/编码/调试/评审')
  // Send two more turns so the first turn moves out of hot into L1 cards.
  store.updateGroup(g.id, { members: [{ id: 'deepseek', provider: 'deepseek', displayName: 'DeepSeek', roleName: '规划', prompt: '', enabled: true, defaultCall: true, defaultChannel: 'local', supportedChannels: ['local', 'intranet'] }, { id: 'gemini', provider: 'gemini', displayName: 'Gemini', roleName: '调研', prompt: '', enabled: false, defaultCall: false, defaultChannel: 'agy', supportedChannels: ['agy'] }] })
  const r2 = (await runner.enqueueMessage({ groupId: g.id, text: '第二轮：继续修复', override: { members: ['deepseek'] } })).run
  await runner.waitIdle()
  const r3 = (await runner.enqueueMessage({ groupId: g.id, text: '第三轮：继续修复并引用第一轮 src/legacy-parser.js', override: { members: ['deepseek'] } })).run
  await runner.waitIdle()
  const cards = store.getGroupDetail(g.id).turns
  assert.equal(cards.length, 3)
  assert.deepEqual(cards.map(c => c.turnId), [r1.id, r2.id, r3.id])
  assert.ok(cards[0].members[0].localSummary.includes('src/legacy-parser.js'))
  assert.ok(cards[0].members[0].localSummary.length <= 200)
  assert.ok(cards[0].members[0].messageId)
  assert.equal(cards[0].modelSummary, null)
  assert.equal(calls.ds.length, 3, 'no extra model calls for turn cards')
  // v20 slim prompt: no recent-chat transcript / turn cards are re-injected into the same session S.
  const thirdPrompt = calls.ds[2].prompt
  assert.equal(thirdPrompt, '第三轮：继续修复并引用第一轮 src/legacy-parser.js')
  assert.equal(thirdPrompt.includes('【最近 1–2 轮原文】'), false)
  assert.equal(thirdPrompt.includes('补充细节。'), false, 'old member replies are not repeated into the prompt')
  const r3Trace = store.getRun(g.id, r3.id).contextTraces.deepseek
  assert.equal(r3Trace.recent.cards.turnIds.length, 0)
  assert.equal(r3Trace.recent.hot.turnIds.length, 0)

  // Fourth turn: still zero extra model calls and no transcript/card injection.
  const r4 = (await runner.enqueueMessage({ groupId: g.id, text: '第四轮：继续修复并参考 src/legacy-parser.js' })).run
  await runner.waitIdle()
  const r4Run = store.getRun(g.id, r4.id)
  const fourthPrompt = calls.ds[3].prompt
  assert.equal(fourthPrompt, '第四轮：继续修复并参考 src/legacy-parser.js')
  assert.equal(fourthPrompt.includes('【更早回合卡】'), false)
  assert.equal(fourthPrompt.includes('【最近 1–2 轮原文】'), false)
  const r4Trace = r4Run.contextTraces.deepseek
  assert.deepEqual(r4Trace.recent.cards.turnIds, [])
  assert.equal(r4Trace.recent.hot.turnIds.length, 0)
  assert.equal(r4Trace.recent.expanded.length, 0)

  // Explicit citation ids are still recorded on the run, but v20 does not inject quoted originals into the slim prompt.
  const r5 = (await runner.enqueueMessage({ groupId: g.id, text: '第五轮：按引用修改', quotedMessageIds: [msg1.id] })).run
  await runner.waitIdle()
  const r5Run = store.getRun(g.id, r5.id)
  assert.deepEqual(r5Run.quotedMessageIds, [msg1.id])
  const fifthPrompt = calls.ds[4].prompt
  assert.equal(fifthPrompt, '第五轮：按引用修改')
  assert.equal(fifthPrompt.includes('【引用原文】'), false)
  const r5Trace = r5Run.contextTraces.deepseek
  assert.equal(r5Trace.recent.expanded.length, 0)
  assert.equal(r5Run.cleanup.changed, false)
  assert.equal(calls.ds.length, 5, 'still no extra model calls for turn cards/context')
  assert.equal(store.getGroupDetail(g.id).turns.length, 5)
})

test('P1 regression: capitalized names in a normal task do not auto-expand history; P2 quoted ids are capped at 8 server-side', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const { runner, calls } = makeRunner(store, dir)
  t.after(() => runner.stop())
  const g = store.createGroup({ name: 'P1 误判回归群', hubSessionId: 'hub-p1-regress', cwd: dir })
  const oldUser = store.appendMessage(g.id, { role: 'user', text: '旧任务：看看 Gemini 和 DeepSeek 的 Phase 结论' })
  const oldReply = store.appendMessage(g.id, { role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: '规划/架构/编码', channel: 'local', text: '旧回复：Gemini 与 DeepSeek 的 Phase 历史内容，不该被自动展开。', runId: 'r-old', status: 'done' })
  store.addRun(g.id, {
    id: 'r-old', userMessageId: oldUser.id, text: '旧任务', status: 'done', called: ['deepseek'], channels: { deepseek: 'local' },
    createdAt: 1, finishedAt: 2, members: [{ memberId: 'deepseek', channel: 'local', status: 'done' }], synthesis: { status: 'none' },
  })
  const r = (await runner.enqueueMessage({ groupId: g.id, text: '@DeepSeek 审核 Gemini 和 DeepSeek 的 Phase A 的完成情况，参考 OpenAI 与 OK' })).run
  await runner.waitIdle()
  const run = store.getRun(g.id, r.id)
  assert.equal(run.contextTraces.deepseek.recent.expanded.length, 0, 'no auto-expanded originals for ordinary capitalized names')
  assert.equal(calls.ds[0].prompt.includes('【引用原文】'), false)
  assert.equal(calls.ds[0].prompt.includes('旧回复：Gemini 与 DeepSeek 的 Phase 历史内容'), false, 'v20 slim prompt does not inject old transcript/history')

  const ids = Array.from({ length: 10 }, (_, i) => 'm-quote-' + i)
  const r2 = (await runner.enqueueMessage({ groupId: g.id, text: '请审阅', quotedMessageIds: ids })).run
  await runner.waitIdle()
  const run2 = store.getRun(g.id, r2.id)
  assert.deepEqual(run2.quotedMessageIds, ids.slice(0, 8), 'server cap matches UI cap: 8')
  assert.ok(oldReply.id)
})
