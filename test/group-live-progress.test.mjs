import http from 'node:http'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { openDb } from '../gateway/db.mjs'
import { createGroupStore } from '../gateway/repo-rooms.mjs'
import { createGroupRunner } from '../gateway/runner.mjs'
import { createGroupResource } from '../gateway/routes-group.mjs'
import { createLiveProgress } from '../gateway/live-progress.mjs'
import { createDeepSeekAdapter, createRelayAdapter } from '../gateway/dsh-host.mjs'
import { hostAdapter } from '../gateway/adapters/dsh-adapter.mjs'

test('both snapshot routes project live member and manual synthesis events without SQLite writes', { timeout: 5000 }, async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'group-live-'))
  const db = openDb(':memory:')
  const store = createGroupStore(dir, { db })
  const group = store.createGroup({ name: 'live', anchorSessionId: 'test-live', cwd: dir })
  const groupId = group.id
  store.updateGroup(groupId, { synthesisExecutor: 'gemini', synthesis: false })
  const gates = []
  function gate() {
    const start = Promise.withResolvers()
    const finish = Promise.withResolvers()
    gates.push(finish)
    return { started: start.promise, release: finish.resolve, async call(args) {
      start.resolve(args.onEvent)
      await finish.promise
      return { text: 'final' }
    } }
  }
  const gem = gate(), codex = gate(), synth = gate()
  let integrating = false
  const runner = createGroupRunner({ store, autoSeed: false, adapters: {
    gemini: { isAvailable: () => true, call: args => (integrating ? synth : gem).call(args) },
    codex: { isAvailable: () => true, call: args => codex.call(args) },
  } })
  t.after(async () => {
    for (const g of gates) g.resolve()
    runner.stop()
    await runner.waitIdle()
    db.close()
    fs.rmSync(dir, { recursive: true, force: true })
  })
  const route = createGroupResource({ store, runner, server: { getPort: () => 18080, getProtocol: () => 'http:' } })
  async function snapshot(type = 'group') {
    const host = '127.0.0.1:18080'
    const res = await route(new Request('http://' + host + '/agy-panel/api/' + type + '/snapshot?group_id=' + groupId, { headers: { host } }))
    assert.equal(res.status, 200)
    const data = await res.json()
    if (type === 'rooms') assert.deepEqual(data.room, data.group)
    return data.group
  }
  const { run } = await runner.enqueueMessage({ groupId, text: '测试', override: { members: ['gemini', 'codex'] } })
  const [g, c] = await Promise.all([gem.started, codex.started])
  const writes = () => db.prepare('SELECT total_changes() AS n').get().n
  const before = writes()
  g({ type: 'thought_delta', text: 'live-gem' })
  g({ type: 'tool_call', callId: 'a', name: 'read' })
  c({ type: 'item.completed', item: { id: 'b', type: 'reasoning', text: 'live-codex' } })
  c({ type: 'item.started', item: { id: 'c', type: 'command_execution', command: 'list' } })
  assert.equal(writes(), before)
  const mid = await snapshot()
  for (const r of [mid.activeRun, mid.activeRuns[0], mid.runs.at(-1)]) {
    assert.equal(r.members.find(m => m.memberId === 'gemini').live.thinkingText, 'live-gem')
    assert.equal(r.members.find(m => m.memberId === 'codex').live.thinkingText, 'live-codex')
    assert.ok(r.members.every(m => m.live.timeline[0].state === 'running'))
  }
  g({ type: 'tool_result', callId: 'a', ok: true, summary: 'done' })
  c({ type: 'item.completed', item: { id: 'c', type: 'command_execution', status: 'completed' } })
  const updated = await snapshot('rooms')
  assert.ok(updated.activeRun.members.every(m => m.live.timeline.length === 1 && m.live.timeline[0].state === 'done'))
  assert.doesNotMatch(JSON.stringify(store.getGroupDetail(groupId)), /live-gem|live-codex|"live":/)
  gem.release()
  codex.release()
  await runner.waitIdle()
  g({ type: 'thought_delta', text: 'late' })
  assert.equal(runner.attachLiveProgress(mid), mid)
  assert.doesNotMatch(JSON.stringify(await snapshot()), /"live":/)
  integrating = true
  const result = runner.synthesizeRun({ groupId, runId: run.id })
  const emit = await synth.started
  emit({ type: 'thought_delta', text: 'live-synth' })
  assert.equal((await snapshot()).runs.at(-1).synthesis.live.thinkingText, 'live-synth')
  synth.release()
  await result
  assert.doesNotMatch(JSON.stringify(await snapshot()), /"live":/)
  for (const table of ['kv_meta', 'runs', 'messages']) {
    assert.doesNotMatch(JSON.stringify(db.prepare('SELECT * FROM ' + table).all()), /live-gem|live-codex|live-synth|"live":/)
  }
})

test('bounded redacted progress, snapshot isolation, abort and late events', () => {
  const code = '7'.repeat(8)
  const progress = createLiveProgress(() => 123, () => [code])
  const ctrl = new AbortController()
  const { onEvent } = progress.begin('r', 'g', ctrl.signal)
  const group = { activeRun: { id: 'r', members: [{ memberId: 'g', status: 'running' }] } }
  const snapshot = () => progress.attachLiveProgress(group).activeRun.members[0].live
  onEvent({ type: 'thought_delta', text: 'x'.repeat(4500) + code.slice(0, 3) })
  onEvent({ type: 'thought_delta', text: code.slice(3) })
  onEvent({ type: 'progress', text: code + 'p'.repeat(500) })
  for (let i = 0; i < 35; i++) onEvent({ type: 'tool_call', callId: 't' + i, name: code, input: 'hidden' })
  const first = snapshot()
  onEvent({ type: 'tool_result', callId: 't34', ok: false, summary: code + 'a'.repeat(300) })
  const last = snapshot()
  assert.equal(first.timeline.at(-1).state, 'running')
  assert.equal(last.timeline.at(-1).state, 'error')
  assert.equal(last.timeline.at(-1).summary.length, 240)
  assert.equal(last.timeline.length, 30)
  assert.equal(last.thinkingText.length, 4000)
  assert.equal(last.progressText.length, 400)
  assert.equal(last.updatedAt, 123)
  assert.ok(!JSON.stringify(last).includes(code) && !JSON.stringify(last).includes('hidden'))
  assert.equal(group.activeRun.members[0].live, undefined)
  ctrl.abort()
  onEvent({ type: 'progress', text: 'late' })
  assert.equal(snapshot(), undefined)
  const next = progress.begin('r', 'g')
  progress.clear()
  next.onEvent({ type: 'thought_delta', text: 'late' })
  assert.equal(snapshot(), undefined)
})

test('DeepSeek reads only new records within this request, skips private turns and tool arguments', async () => {
  const seen = []
  let waits = 0
  const records = [
    { seq: 1, type: 'assistant/thinking', data: { text: 'private' } },
    { seq: 2, type: 'user/message', data: { source: { kind: 'user', rpcId: 'ours' } } },
    { seq: 3, type: 'assistant/message', data: { message: { content: [
      { type: 'thinking', thinking: 'planning' }, { type: 'tool_use', id: 'a', name: 'read', input: 'hidden' },
    ] } } },
    { seq: 4, type: 'tool/result', data: { callId: 'a', ok: true } },
    { seq: 5, type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'answer' }] } } },
    { seq: 6, type: 'turn/end' },
    { seq: 7, type: 'thought_delta', data: { text: 'private' } },
  ]
  const adapter = createDeepSeekAdapter({
    state: async () => ({ cursor: 1 }), prompt: async () => ({ accepted: true }),
    wait: async ({ timeoutMs }) => {
      assert.ok(timeoutMs <= 1500)
      return { reason: ++waits === 1 ? 'timeout' : 'idle' }
    },
    events: async () => ({ records: waits === 1 ? records.slice(0, 3) : records }),
  })
  const out = await adapter.callLocal({ sessionId: 's', requestId: 'ours', prompt: 'hello', onEvent: e => seen.push(e) })
  assert.equal(out.text, 'answer')
  assert.deepEqual(seen.map(e => e.type), ['thought_delta', 'tool_call', 'tool_result'])
  assert.doesNotMatch(JSON.stringify(seen), /hidden|private/)
})

test('host NDJSON routes progress to caller and keeps final answer separate', async t => {
  const events = [{ type: 'thought_delta', text: 'a' }, { type: 'tool_call', callId: 'a' },
    { type: 'tool_result', callId: 'a' }, { type: 'progress', text: 'working' }]
  const payload = [{ type: 'ping' }, ...events, { type: 'ping' }, { type: 'done', result: { text: '最终答案' } }]
    .map(e => JSON.stringify(e)).join('\n')
  const server = http.createServer((req, res) => {
    if (req.headers['x-gateway-host-token'] !== 'fixture') return res.writeHead(403).end()
    res.writeHead(200, { 'content-type': 'application/x-ndjson' })
    const bytes = Buffer.from(payload)
    res.write(bytes.subarray(0, -4))
    setImmediate(() => res.end(bytes.subarray(-4)))
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => { server.close(); server.closeAllConnections() })
  const seen = [], emitted = []
  const adapter = hostAdapter({ url: 'http://127.0.0.1:' + server.address().port, token: 'fixture' }, e => emitted.push(e))
  const res = await adapter.deepseek.callLocal({ onEvent: e => seen.push(e) })
  assert.deepEqual(seen, events)
  assert.deepEqual(emitted.map(e => e.type), ['done'])
  assert.equal(res.text, '最终答案')
})

test('relay uses local bridge progress and transitions out of approval without additional waiters', async () => {
  const states = [], events = []
  const adapter = createRelayAdapter({
    sendHostTask: async () => ({ request: { id: 'r', state: 'pending' } }),
    getRequest: () => ({ state: 'running', progress: 'phase 2' }),
    waitTerminal: async () => ({ state: 'completed', result: 'ok' }),
  })
  const result = await adapter.callIntranet({ onEvent: e => events.push(e), onStatus: status => states.push(status) })
  assert.deepEqual(states, ['pending_approval', 'running'])
  assert.deepEqual(events, [{ type: 'progress', text: 'phase 2' }])
  assert.equal(result.text, 'ok')
})
