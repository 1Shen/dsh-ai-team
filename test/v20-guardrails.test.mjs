// v20 Phase 1b backend guardrails: shared-session busy gate, turn attribution,
// attribution-aware cancel, unified session S, compact prompt templates A–D.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { createGroupStore } from '../group-store.js'
import { createGroupRunner } from '../group-runner.js'
import { createDeepSeekAdapter, createGeminiAdapter, extractTurnInfo, EMPLOYEE_BUSY_MESSAGES } from '../group-adapters.js'

function makeTempDir(prefix = 'dsh-v20-guard-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

const GROUP_REQ = 'ec-grp:r1:deepseek'

function ev(type, seq, data = {}) {
  return { type: 'event', event: { type, seq, data } }
}
function userMsg(seq, rpcId) {
  return ev('user/message', seq, { id: 'u-' + seq, role: 'user', content: [{ type: 'text', text: 'q' }], source: { kind: 'user', rpcId } })
}
function assistantMsg(seq, text) {
  return ev('assistant/message', seq, { message: { id: 'a-' + seq, role: 'assistant', content: [{ type: 'text', text }] } })
}
function toolCall(seq) {
  return ev('assistant/message', seq, { message: { id: 'a-tool-' + seq, role: 'assistant', content: [{ type: 'tool-call', toolCallId: 'tc1', toolName: 'read', args: {} }] } })
}
function turnStart(seq, turn = 1) { return ev('turn/start', seq, { turn }) }
function turnEnd(seq, kind = 'completed', turn = 1) { return ev('turn/end', seq, { turn, reason: { kind } }) }

test('extractTurnInfo: attributes text and end reason to the exact turn echoing source.rpcId; ignores earlier/later private turns', () => {
  const records = [
    turnStart(1, 1),
    userMsg(2, 'dm-private-before'),
    assistantMsg(3, '私聊前答'),
    turnEnd(4, 'completed', 1),
    turnStart(5, 2),
    userMsg(6, GROUP_REQ),
    toolCall(7),
    assistantMsg(8, '群聊最终答复'),
    turnEnd(9, 'completed', 2),
    turnStart(10, 3),
    userMsg(11, 'dm-private-after'),
    assistantMsg(12, '私聊后答'),
    turnEnd(13, 'completed', 3),
  ]
  const info = extractTurnInfo(records, { afterSeq: 4, requestId: GROUP_REQ })
  assert.equal(info.started, true)
  assert.equal(info.ended, true)
  assert.equal(info.userSeq, 6)
  assert.equal(info.text, '群聊最终答复')
  assert.equal(info.endReason, 'completed')
  // A cursor after our turn excludes it: the same rpcId is never re-attributed.
  assert.equal(extractTurnInfo(records, { afterSeq: 9, requestId: GROUP_REQ }).started, false)
  // Our message still queued behind a private turn: no user/message with our rpcId yet.
  assert.equal(extractTurnInfo(records.slice(0, 4), { afterSeq: 0, requestId: GROUP_REQ }).started, false)
  // Aborted turn reason is surfaced.
  const aborted = [turnStart(1), userMsg(2, GROUP_REQ), assistantMsg(3, '半截'), turnEnd(4, 'aborted')]
  const a = extractTurnInfo(aborted, { afterSeq: -1, requestId: GROUP_REQ })
  assert.equal(a.started, true)
  assert.equal(a.ended, true)
  assert.equal(a.endReason, 'aborted')
})

test('DeepSeek adapter busy gate: running / queued / pendingInput rejects before effort and prompt', async () => {
  for (const busyState of [
    { cursor: 3, running: true, queue: [], pendingInput: [] },
    { cursor: 3, running: false, queue: [{ id: 'm-1', rpcId: 'ec-grp:r0:deepseek', placement: 'queued' }], pendingInput: [] },
    { cursor: 3, running: false, queue: [], pendingInput: [{ kind: 'approval' }] },
  ]) {
    const seen = { prompt: 0, wait: 0, resolveAgent: 0, cancel: 0, events: 0, updateQueue: 0 }
    const sc = {
      async state() { return busyState },
      async prompt() { seen.prompt += 1; return { accepted: true } },
      async wait() { seen.wait += 1; return { reason: 'idle', state: { running: false, queue: [], pendingInput: [], cursor: 3 } } },
      async events() { seen.events += 1; return { records: [] } },
      async resolveAgent() { seen.resolveAgent += 1; return { agent: { model: { current: async () => ({ provider: 'deepseek', model: 'x' }), select: async () => {} } } } },
      cancel() { seen.cancel += 1; return { accepted: true } },
      async updateQueue() { seen.updateQueue += 1; return { accepted: true } },
    }
    const adapter = createDeepSeekAdapter(sc)
    await assert.rejects(
      () => adapter.callLocal({ sessionId: 'S', prompt: 'hi', requestId: GROUP_REQ, effort: 'high' }),
      (e) => e.code === 'EMPLOYEE_BUSY_IN_DM' && e.message === EMPLOYEE_BUSY_MESSAGES.deepseek,
    )
    assert.deepEqual(seen, { prompt: 0, wait: 0, resolveAgent: 0, cancel: 0, events: 0, updateQueue: 0 }, 'busy gate must run before effort/prompt')
  }
})

test('DeepSeek adapter attribution: foreign pending approval is ignored; only our turn text is returned; external DM stop is reported', async () => {
  // Scenario 1: a foreign (private) approval waits first, then our turn runs and completes.
  {
    const records = [
      turnStart(1, 1), userMsg(2, 'dm-private'), toolCall(3),
    ]
    let ourTurn = false
    const statuses = []
    const sc = {
      async state() { return { cursor: 0, running: false, queue: [], pendingInput: [] } },
      async prompt() { return { accepted: true } },
      async wait() {
        if (!ourTurn) {
          return { reason: 'input-required', state: { running: true, queue: [], pendingInput: [{ kind: 'approval' }], cursor: 3 }, output: { records: [] } }
        }
        return { reason: 'idle', state: { running: false, queue: [], pendingInput: [], cursor: 9 }, output: { records: [] } }
      },
      async events() { return { records: records.slice() } },
      cancel() { return { accepted: true } },
    }
    const origWait = sc.wait
    let waitCalls = 0
    sc.wait = async (...a) => {
      waitCalls += 1
      if (waitCalls === 2) {
        // Private turn finished, our turn completes.
        records.push(turnEnd(4, 'completed', 1), turnStart(5, 2), userMsg(6, GROUP_REQ), assistantMsg(7, '私聊上下文里的答复'), assistantMsg(8, '群聊本轮专属答复'), turnEnd(9, 'completed', 2))
        ourTurn = true
      }
      return await origWait(...a)
    }
    const adapter = createDeepSeekAdapter(sc, { waitSliceMs: 50, needsUserPollMs: 2 })
    const res = await adapter.callLocal({ sessionId: 'S', prompt: '群聊问题', requestId: GROUP_REQ, onStatus: (s) => statuses.push(s) })
    assert.equal(res.text, '群聊本轮专属答复', 'must never return the private turn text')
    assert.equal(res.requestId, GROUP_REQ)
    assert.equal(statuses.includes('needs_user'), false, 'a private pending approval must not be reported as group needs_user')
  }
  // Scenario 2: external DM stop aborts our turn -> TURN_ABORTED_IN_DM with the standard message.
  {
    const records = [turnStart(1, 1), userMsg(2, GROUP_REQ), assistantMsg(3, '半截回复'), turnEnd(4, 'aborted', 1)]
    const sc = {
      async state() { return { cursor: 0, running: false, queue: [], pendingInput: [] } },
      async prompt() { return { accepted: true } },
      async wait() { return { reason: 'idle', state: { running: false, queue: [], pendingInput: [], cursor: 4 }, output: { records: [] } } },
      async events() { return { records } },
      cancel() { return { accepted: true } },
    }
    const adapter = createDeepSeekAdapter(sc)
    await assert.rejects(
      () => adapter.callLocal({ sessionId: 'S', prompt: 'q', requestId: GROUP_REQ }),
      (e) => e.code === 'TURN_ABORTED_IN_DM' && e.message === EMPLOYEE_BUSY_MESSAGES.turnStoppedInDm,
    )
  }
  // Scenario 3: our turn ends while a foreign DM turn queued behind keeps the session running -> timeout slice returns OUR answer.
  {
    const records = [turnStart(1, 1), userMsg(2, GROUP_REQ), assistantMsg(3, '群聊答复'), turnEnd(4, 'completed', 1), turnStart(5, 2), userMsg(6, 'dm-private-after')]
    let waitCalls = 0
    const sc = {
      async state() { return { cursor: 0, running: false, queue: [], pendingInput: [] } },
      async prompt() { return { accepted: true } },
      async wait() {
        waitCalls += 1
        return { reason: 'timeout', state: { running: true, queue: [{ id: 'm-dm', rpcId: 'dm-private-after', placement: 'queued' }], pendingInput: [], cursor: 6 }, output: { records: [] } }
      },
      async events() { return { records } },
      cancel() { return { accepted: true } },
    }
    const adapter = createDeepSeekAdapter(sc, { waitSliceMs: 10 })
    const res = await adapter.callLocal({ sessionId: 'S', prompt: 'q', requestId: GROUP_REQ })
    assert.equal(res.text, '群聊答复')
    assert.equal(waitCalls, 1, 'must not keep waiting for the trailing private turn')
  }
})

test('DeepSeek attribution-aware cancel: removes only our queued item, cancels only our active turn, never cancels a foreign DM turn', async () => {
  const make = (state, records, cancelSpy) => {
    const calls = { cancel: 0, removed: [] }
    const sc = {
      async state() { return typeof state === 'function' ? state() : state },
      async events() { return { records } },
      cancel(arg) { calls.cancel += 1; cancelSpy.push(arg); return { accepted: true } },
      async updateQueue(arg) { calls.removed.push(arg); return { accepted: true } },
    }
    return { adapter: createDeepSeekAdapter(sc), calls }
  }
  // 1) our prompt still queued -> updateQueue remove that exact item, no sc.cancel
  {
    const cancelSpy = []
    const { adapter, calls } = make({ running: true, queue: [{ id: 'm-other', rpcId: 'dm-x' }, { id: 'm-ours', rpcId: GROUP_REQ }], pendingInput: [] }, [], cancelSpy)
    const r = await adapter.cancelLocal('S', { requestId: GROUP_REQ })
    assert.equal(r.accepted, true)
    assert.equal(r.target, 'queued')
    assert.equal(calls.cancel, 0)
    assert.deepEqual(calls.removed, [{ sessionId: 'S', itemId: 'm-ours', action: { kind: 'remove' } }])
  }
  // 2) our turn active -> sc.cancel(S)
  {
    const cancelSpy = []
    const records = [turnStart(1, 1), userMsg(2, GROUP_REQ)]
    const { adapter, calls } = make({ running: true, queue: [], pendingInput: [] }, records, cancelSpy)
    const r = await adapter.cancelLocal('S', { requestId: GROUP_REQ })
    assert.equal(r.accepted, true)
    assert.equal(r.target, 'turn')
    assert.equal(calls.cancel, 1)
    assert.deepEqual(cancelSpy, [{ sessionId: 'S' }])
  }
  // 3) foreign DM turn active, our prompt never started -> no sc.cancel, explain to the user
  {
    const cancelSpy = []
    const records = [turnStart(1, 1), userMsg(2, 'dm-private')]
    const { adapter, calls } = make({ running: true, queue: [], pendingInput: [] }, records, cancelSpy)
    const r = await adapter.cancelLocal('S', { requestId: GROUP_REQ })
    assert.equal(r.accepted, false)
    assert.equal(r.target, 'foreign')
    assert.equal(r.foreign, true)
    assert.equal(r.message, EMPLOYEE_BUSY_MESSAGES.cancelForeign)
    assert.equal(calls.cancel, 0, 'a private DM turn must never be cancelled by the group stop button')
  }
  // 4) no attribution key -> conservative: never cancel
  {
    const cancelSpy = []
    const { adapter, calls } = make({ running: true, queue: [], pendingInput: [] }, [], cancelSpy)
    const r = await adapter.cancelLocal('S')
    assert.equal(r.accepted, false)
    assert.equal(r.target, 'unknown')
    assert.equal(calls.cancel, 0)
  }
})

test('Gemini adapter v20: busy gate on same session S, attribution-aware cancel by sinceMs, call returns its turnId', async () => {
  const dir = makeTempDir()
  try {
    const turnsDir = path.join(dir, 'turns')
    const now = Date.now()
    const iso = (ms) => new Date(ms).toISOString()
    let active = null
    const bridgeStore = {
      root: dir,
      activeTurnInfo: () => active,
      snapshotSession: (key) => ({ turns: [{ turn_id: 'turn-grp-1', dsh_session_id: key, started_at: iso(now), status: 'completed' }] }),
    }
    const adapter = createGeminiAdapter({ relayPath: 'relay.py', bridgeStore, pythonCandidates: () => ['py'] })

    // Busy gate: a turn already running for S (private DM) blocks before spawning relay.
    active = { turn_id: 'turn-dm', dsh_session_id: 'S', started_at: iso(now - 5000), status: 'running' }
    await assert.rejects(
      () => adapter.call({ callerKey: 'S', cwd: dir, prompt: 'q' }),
      (e) => e.code === 'EMPLOYEE_BUSY_IN_DM' && e.message === EMPLOYEE_BUSY_MESSAGES.gemini,
    )
    // Attribution-aware cancel: DM turn started before this group call -> not flagged, foreign message.
    const rForeign = adapter.cancel('S', { sinceMs: now })
    assert.equal(rForeign.flagged, false)
    assert.equal(rForeign.foreign, true)
    assert.equal(rForeign.message, EMPLOYEE_BUSY_MESSAGES.cancelForeign)
    assert.equal(fs.existsSync(path.join(turnsDir, 'turn-dm', 'cancel.flag')), false)

    // Our own turn (started at/after sinceMs) is flagged.
    const oursDir = path.join(turnsDir, 'turn-grp-1')
    fs.mkdirSync(oursDir, { recursive: true })
    active = { turn_id: 'turn-grp-1', dsh_session_id: 'S', started_at: iso(Date.now()), status: 'running' }
    const rOurs = adapter.cancel('S', { sinceMs: now - 1000 })
    assert.equal(rOurs.flagged, true)
    assert.equal(rOurs.turnId, 'turn-grp-1')
    assert.equal(fs.existsSync(path.join(oursDir, 'cancel.flag')), true)

    // Successful call returns the turnId parsed from the bridge snapshot.
    active = null
    const fakeSpawn = () => {
      const child = new EventEmitter()
      child.stdout = new PassThrough()
      child.stderr = new PassThrough()
      child.stdin = new PassThrough()
      setImmediate(() => {
        child.stdout.write('Gemini 回答\n')
        child.stdout.end()
        child.emit('close', 0, null)
      })
      return child
    }
    const adapter2 = createGeminiAdapter({ relayPath: 'relay.py', bridgeStore, pythonCandidates: () => ['py'], spawn: fakeSpawn })
    const res = await adapter2.call({ callerKey: 'S', cwd: dir, prompt: 'q' })
    assert.equal(res.text, 'Gemini 回答')
    assert.equal(res.turnId, 'turn-grp-1')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('runner v20: DeepSeek/Gemini/intranet/synthesis all run on session S with ec-grp request ids; turnId/requestId recorded on members', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '统一会话群', anchorSessionId: 'anchor-S1', cwd: dir })
  store.updateGroup(g.id, { synthesis: true, synthesisExecutor: 'deepseek' })
  const calls = { ds: [], gem: [], relay: [] }
  const runner = createGroupRunner({
    store, autoSeed: false,
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal(args) {
          calls.ds.push(args)
          if (args.requestId.endsWith(':synthesis')) return { text: 'DeepSeek 整合结论：合并两位成员观点。' }
          return { text: 'DeepSeek 成员回复：实现方案。' }
        },
        cancelLocal() {},
      },
      gemini: {
        isAvailable: () => true,
        async call(args) { calls.gem.push(args); return { text: 'Gemini 成员回复：设计建议。', turnId: 'turn-gem-1' } },
        cancel() {},
      },
      relay: {
        isAvailable: () => true,
        async callIntranet(args) {
          calls.relay.push(args)
          args.onStatus?.('running', { requestId: 'r-remote-9' })
          return { text: '内网 DS 回复：内网检查完成。', channel: 'intranet', requestId: 'r-remote-9' }
        },
        cancelIntranet() {},
      },
    },
  })
  t.after(() => runner.stop())
  const { run } = await runner.enqueueMessage({ groupId: g.id, text: '请两位一起给方案', override: { members: ['deepseek', 'gemini'] } })
  await runner.waitIdle()
  const done = store.getRun(g.id, run.id)
  assert.equal(done.status, 'done')
  const dsMemberCall = calls.ds.find(c => !c.requestId.endsWith(':synthesis'))
  const dsSynthCall = calls.ds.find(c => c.requestId.endsWith(':synthesis'))
  assert.equal(dsMemberCall.sessionId, 'anchor-S1')
  assert.equal(dsMemberCall.requestId, `ec-grp:${run.id}:deepseek`)
  assert.equal(dsSynthCall.sessionId, 'anchor-S1')
  assert.equal(dsSynthCall.requestId, `ec-grp:${run.id}:synthesis`)
  assert.equal(calls.gem[0].callerKey, 'anchor-S1')
  const dsRec = done.members.find(m => m.memberId === 'deepseek')
  const gemRec = done.members.find(m => m.memberId === 'gemini')
  assert.equal(dsRec.requestId, `ec-grp:${run.id}:deepseek`)
  assert.equal(gemRec.turnId, 'turn-gem-1')
  assert.equal(done.synthesis.requestId, `ec-grp:${run.id}:synthesis`)
  assert.equal(done.synthesis.text, 'DeepSeek 整合结论：合并两位成员观点。')

  // Intranet DS also runs on S (caller_session_id = anchor), not ec-group-<groupId>.
  const r2 = await runner.enqueueMessage({ groupId: g.id, text: '只读出内网状态', override: { members: ['deepseek'], deepseekChannel: 'intranet' } })
  await runner.waitIdle()
  assert.equal(calls.relay.length, 1)
  assert.equal(calls.relay[0].callerKey, 'anchor-S1')
  assert.equal(store.getRun(g.id, r2.run.id).members[0].remoteRequestId, 'r-remote-9')
})

test('runner v20: busy error surfaces the standard prompt text; cancel of a foreign private turn keeps it alive and marks the notice', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '护栏群', anchorSessionId: 'anchor-G1', cwd: dir })

  // 1) Busy adapter error -> member failed with the exact standard message, run failed, no retry/second call.
  {
    let dsCalls = 0
    const runner = createGroupRunner({
      store, autoSeed: false,
      adapters: {
        deepseek: { isAvailable: () => true, async callLocal() { dsCalls += 1; throw Object.assign(new Error(EMPLOYEE_BUSY_MESSAGES.deepseek), { code: 'EMPLOYEE_BUSY_IN_DM' }) }, cancelLocal() {} },
        gemini: { isAvailable: () => false }, relay: { isAvailable: () => false },
      },
    })
    t.after(() => runner.stop())
    const { run } = await runner.enqueueMessage({ groupId: g.id, text: '请做任务', override: { members: ['deepseek'] } })
    await runner.waitIdle()
    const stored = store.getRun(g.id, run.id)
    assert.equal(dsCalls, 1)
    assert.equal(stored.members[0].status, 'failed')
    assert.equal(stored.members[0].error, EMPLOYEE_BUSY_MESSAGES.deepseek)
    await runner.stop()
  }

  // 2) Group stop while the session's active turn is private -> adapter.cancelLocal returns foreign; no cancel; member carries the notice.
  {
    const cancelCalls = []
    let startedResolve
    const started = new Promise(r => { startedResolve = r })
    const runner = createGroupRunner({
      store, autoSeed: false,
      adapters: {
        deepseek: {
          isAvailable: () => true,
          async callLocal({ sessionId, requestId, signal }) {
            startedResolve({ sessionId, requestId })
            return await new Promise((_, reject) => {
              signal.addEventListener('abort', () => reject(Object.assign(new Error('已取消。'), { name: 'AbortError' })), { once: true })
            })
          },
          async cancelLocal(sessionId, opts) { cancelCalls.push({ sessionId, opts }); return { accepted: false, target: 'foreign', foreign: true, message: EMPLOYEE_BUSY_MESSAGES.cancelForeign } },
        },
        gemini: { isAvailable: () => false }, relay: { isAvailable: () => false },
      },
    })
    t.after(() => runner.stop())
    const { run } = await runner.enqueueMessage({ groupId: g.id, text: '长任务', override: { members: ['deepseek'] } })
    const startedArgs = await started
    assert.equal(startedArgs.sessionId, 'anchor-G1')
    assert.equal(startedArgs.requestId, `ec-grp:${run.id}:deepseek`)
    const cancelled = await runner.cancelGroupRun(g.id)
    await runner.waitIdle()
    assert.equal(cancelCalls.length, 1)
    assert.equal(cancelCalls[0].sessionId, 'anchor-G1')
    assert.equal(cancelCalls[0].opts.requestId, `ec-grp:${run.id}:deepseek`)
    const m = cancelled.run.members.find(x => x.memberId === 'deepseek')
    assert.equal(m.status, 'cancelled')
    assert.equal(m.error, EMPLOYEE_BUSY_MESSAGES.cancelForeign, 'foreign private turn is left untouched and the user is told so')
  }
})

test('v20 slim prompt templates A/B/C/D and fingerprint-only-once injection', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '模板演示群', anchorSessionId: 'anchor-P1', cwd: dir })
  store.updateGroup(g.id, { synthesis: true, synthesisExecutor: 'deepseek' })
  store.saveManualMemory({ group_id: g.id, kind: 'rule', title: '交付规则', content: '交付文档默认中文', confidence: 'confirmed' })
  store.saveManualMemory({ group_id: g.id, scope: 'global', kind: 'fact', title: '技术栈', content: '项目使用 ESM 零依赖', pinned: true })
  const prompts = { ds: [], gem: [] }
  const runner = createGroupRunner({
    store, autoSeed: false,
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal({ prompt, requestId }) {
          prompts.ds.push(prompt)
          if (requestId.endsWith(':synthesis')) return { text: 'DeepSeek 整合结论：先实现再验证。' }
          return { text: 'DeepSeek 成员回复：先实现核心模块。' }
        },
        cancelLocal() {},
      },
      gemini: {
        isAvailable: () => true,
        async call({ prompt }) { prompts.gem.push(prompt); return { text: 'Gemini 成员回复：建议先补验收用例。' } },
        cancel() {},
      },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())

  // Run 1 — scene A for both members; template D for synthesis.
  const r1 = await runner.enqueueMessage({ groupId: g.id, text: '第一轮：请两位一起给方案', override: { members: ['deepseek', 'gemini'] } })
  await runner.waitIdle()
  for (const prompt of [prompts.ds[0], prompts.gem[0]]) {
    assert.ok(prompt.startsWith('[群聊设定 · 模板演示群] 分工：'), 'scene A config line')
    assert.ok(prompt.includes('；语气：'))
    assert.ok(prompt.includes('。规则：只答自己职责，不替他人发言，不泄密；长交付落盘 docs/reports/；需交接时末尾附单行 GROUP_HANDOFF。'))
    assert.ok(prompt.includes('[共享记忆]\n'))
    assert.ok(prompt.includes('交付规则') && prompt.includes('交付文档默认中文'))
    assert.ok(prompt.includes('技术栈') && prompt.includes('项目使用 ESM 零依赖'))
    assert.equal(prompt.includes('[群聊同步]'), false, 'first use has no delta yet')
    assert.ok(prompt.endsWith('\n\n第一轮：请两位一起给方案'))
  }
  const synth1 = prompts.ds[1]
  assert.ok(synth1.startsWith('[群聊整合] 汇总本轮各成员观点，给出简洁结论、分歧点与建议下一步（不替他人发言，不编造未核实事实）。'))
  assert.ok(synth1.includes('- DeepSeek：DeepSeek 成员回复：先实现核心模块。'))
  assert.ok(synth1.includes('- Gemini：Gemini 成员回复：建议先补验收用例。'))
  for (const forbidden of ['[群聊设定', '交付规则', '技术栈', 'DeepSeek · 工作模式']) assert.equal(synth1.includes(forbidden), false)
  const state1 = store.getGroupMeta(g.id).promptStates
  assert.match(state1.deepseek.fingerprint, /^[0-9a-f]{24}$/)
  assert.match(state1.gemini.fingerprint, /^[0-9a-f]{24}$/)

  // Run 2 — config unchanged, nobody else spoke since DeepSeek's own synthesis message: scene C (plain text) for DeepSeek.
  // Gemini spoke before DeepSeek's synthesis message → it receives a [群聊同步] delta (scene B).
  prompts.ds.length = 0
  prompts.gem.length = 0
  const r2 = await runner.enqueueMessage({ groupId: g.id, text: '第二轮：继续优化', override: { members: ['deepseek', 'gemini'] } })
  await runner.waitIdle()
  const dsMember2 = prompts.ds.find(p => !p.includes('[群聊整合]'))
  assert.equal(dsMember2, '第二轮：继续优化', 'scene C: config unchanged + no other member conclusion since own last participation → plain user text')
  assert.equal(prompts.gem[0], '[群聊同步]\n- DeepSeek：DeepSeek 整合结论：先实现再验证。\n\n第二轮：继续优化', 'scene B: delta carries the other member\'s latest one-line conclusion')
  const synth2 = prompts.ds.find(p => p.includes('[群聊整合]'))
  assert.ok(synth2.includes('- DeepSeek：DeepSeek 成员回复：先实现核心模块。'))
  assert.ok(synth2.includes('- Gemini：Gemini 成员回复：建议先补验收用例。'))

  // Run 3 — change only DeepSeek's role/prompt → its fingerprint changes → scene A re-injected for DeepSeek only.
  store.updateGroup(g.id, { members: store.getGroupMeta(g.id).members.map(m => m.id === 'deepseek' ? { ...m, roleName: '架构师', prompt: '负责架构设计与评审。' } : m) })
  prompts.ds.length = 0
  prompts.gem.length = 0
  await runner.enqueueMessage({ groupId: g.id, text: '第三轮：评审方案', override: { members: ['deepseek', 'gemini'] } })
  await runner.waitIdle()
  const dsMember3 = prompts.ds.find(p => !p.includes('[群聊整合]'))
  assert.ok(dsMember3.startsWith('[群聊设定 · 模板演示群] 分工：架构师（负责架构设计与评审。）；'))
  assert.ok(dsMember3.includes('[共享记忆]\n'))
  assert.equal(dsMember3.includes('[群聊同步]'), false, 'DeepSeek spoke last (its synthesis), so no other-member delta for it')
  assert.ok(dsMember3.endsWith('\n\n第三轮：评审方案'))
  assert.equal(prompts.gem[0].includes('[群聊设定'), false, 'Gemini fingerprint unchanged → no config re-injection')
  assert.ok(prompts.gem[0].includes('[群聊同步]\n- DeepSeek：DeepSeek 整合结论：先实现再验证。'))
  const state3 = store.getGroupMeta(g.id).promptStates
  assert.notEqual(state3.deepseek.fingerprint, state1.deepseek.fingerprint)
  assert.equal(state3.gemini.fingerprint, state1.gemini.fingerprint)

  // Run 4 — now change only Gemini's role/prompt → scene A for Gemini WITH a delta (config + sync coexist),
  // while DeepSeek (unchanged) gets scene B with Gemini's run-3 conclusion.
  store.updateGroup(g.id, { members: store.getGroupMeta(g.id).members.map(m => m.id === 'gemini' ? { ...m, roleName: '设计评审', prompt: '负责评审与验收建议。' } : m) })
  prompts.ds.length = 0
  prompts.gem.length = 0
  await runner.enqueueMessage({ groupId: g.id, text: '第四轮：按评审意见收敛', override: { members: ['deepseek', 'gemini'] } })
  await runner.waitIdle()
  const gem4 = prompts.gem[0]
  assert.ok(gem4.startsWith('[群聊设定 · 模板演示群] 分工：设计评审（负责评审与验收建议。）；'))
  assert.ok(gem4.includes('[共享记忆]\n'))
  assert.ok(gem4.includes('[群聊同步]\n- DeepSeek：DeepSeek 整合结论：先实现再验证。'), 'delta + config coexist in scene A')
  assert.ok(gem4.endsWith('\n\n第四轮：按评审意见收敛'))
  const ds4 = prompts.ds.find(p => !p.includes('[群聊整合]'))
  assert.equal(ds4, '第四轮：按评审意见收敛', 'unchanged DeepSeek gets scene C: its own synthesis was the last group message, so there is no other-member delta')
  const state4 = store.getGroupMeta(g.id).promptStates
  assert.equal(state4.deepseek.fingerprint, state3.deepseek.fingerprint)
  assert.notEqual(state4.gemini.fingerprint, state1.gemini.fingerprint)

  // Scene B for DeepSeek: turn synthesis off, let Gemini answer alone, then @DeepSeek.
  store.updateGroup(g.id, { synthesis: false })
  prompts.ds.length = 0
  prompts.gem.length = 0
  await runner.enqueueMessage({ groupId: g.id, text: '第五轮：Gemini 先给结论', override: { members: ['gemini'] } })
  await runner.waitIdle()
  prompts.ds.length = 0
  await runner.enqueueMessage({ groupId: g.id, text: '第六轮：DeepSeek 接力', override: { members: ['deepseek'] } })
  await runner.waitIdle()
  assert.equal(prompts.ds[0], '[群聊同步]\n- Gemini：Gemini 成员回复：建议先补验收用例。\n\n第六轮：DeepSeek 接力', 'scene B: unchanged config + one-line delta from the other member')

  // Fingerprints only are persisted — never the persona/prompt wall itself.
  await store.flushAll()
  const indexRaw = fs.readFileSync(path.join(dir, 'groups-index.json'), 'utf8')
  assert.ok(indexRaw.includes('"promptStates"'))
  for (const forbidden of ['你是员工中心的 DeepSeek 成员', '交付文档默认中文', '项目使用 ESM 零依赖', 'GROUP_HANDOFF']) {
    assert.equal(indexRaw.includes(forbidden), false, 'index must only hold fingerprints, not prompt text: ' + forbidden)
  }
  void r1; void r2
})

test('cancel uses fresh mandatory signals and interrupts only running descendants', async () => {
  for (const enabled of [true,false]) {
    const calls = []
    const sc = {
      state(req, signal) { signal.throwIfAborted(); return { running:true } },
      events(req, signal) { signal.throwIfAborted(); return {records:[{type:'user/message',seq:1,data:{source:{kind:'user',rpcId:'ours'}}}]} },
      cancel(req) { calls.push(req); return {accepted:true} },
    }
    const api = {
      listDescendants(id, signal) { signal.throwIfAborted(); assert.equal(id,'S'); return [{id:'child',kind:'child',activity:'running'},{id:'idle'}] },
      interrupt(id, reason) { calls.push([id,reason]) },
    }
    const adapter = createDeepSeekAdapter(sc,{getSubagents:()=>enabled ? api : null})
    const res = await adapter.cancelLocal('S',{requestId:'ours'})
    assert.equal(res.accepted,true)
    assert.deepEqual(calls,enabled ? [{sessionId:'S'},['child',{kind:'user'}]] : [{sessionId:'S'}])
  }
})
