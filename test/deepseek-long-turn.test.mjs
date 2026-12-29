import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { once } from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { apply } from '../index.js'
import { hostAdapter } from '../gateway/adapters/dsh-adapter.mjs'
import { createDeepSeekAdapter } from '../gateway/dsh-host.mjs'
import { extractTurnInfo, createTurnProgressReader } from '../gateway/dsh-events.mjs'

const ev = (seq, type, data = {}) => ({ event: { seq, type, data } })
const user = (seq, rpcId) => ev(seq, 'user/message', { source: { kind: 'user', rpcId } })
const inject = seq => ev(seq, 'user/message', { source: { kind: 'workspace-baseline' } })
const assistant = (seq, turn, ...content) => ev(seq, 'assistant/message', { turn, message: { content } })
const answer = (seq, turn, text) => assistant(seq, turn, { type: 'text', text })
const thought = (seq, turn, text) => assistant(seq, turn, { type: 'reasoning', text })
const end = (seq, turn, kind = 'completed') => ev(seq, 'turn/end', { turn, reason: { kind } })
const opening = [ev(6, 'turn/start', { turn: 1 }), user(10, 'group'), ...Array.from({ length: 5 }, (_, i) => inject(11 + i))]

function play(windows) {
  let poll = -1
  const seen = []
  const adapter = createDeepSeekAdapter({
    state: async () => ({ cursor: 5 }),
    prompt: async () => ({ accepted: true }),
    wait: async () => {
      if (++poll >= windows.length) throw Error('unexpected poll')
      return { reason: poll === windows.length - 1 ? 'idle' : 'timeout' }
    },
    events: async ({ maxMessages }) => {
      assert.ok(maxMessages >= 1000)
      return { records: windows[poll] }
    },
  })
  const reply = adapter.callLocal({ sessionId: 'local', prompt: 'test', requestId: 'group', onEvent: e => seen.push(e) })
  return { seen, reply }
}

test('DSH context messages do not interrupt progress and a failed tool is not a failed turn', async () => {
  const messages = [
    ...opening,
    assistant(16, 1, { type: 'reasoning', text: '思考1' }, { type: 'tool-call', id: 'c1', name: 'read', arguments: 'SECRET_ARGS' }),
    ev(17, 'tool/call', { turn: 1, callId: 'c1', name: 'read', arguments: 'SECRET_ARGS' }),
    inject(18),
    ev(19, 'tool/result', { turn: 1, message: { role: 'tool', toolCallId: 'c1', isError: false, content: [{ type: 'text', text: 'SECRET_RAW' }] } }),
    ev(20, 'tool/result', { turn: 1, message: { source: { kind: 'tool', callId: 'c2' }, isError: true, toolName: 'write' } }),
    answer(21, 1, '本轮成功'), end(22, 1),
  ]
  const { reply, seen } = play([messages.slice(0, 9), messages])
  assert.equal((await reply).text, '本轮成功')
  assert.deepEqual(seen.filter(e => e.type === 'thought_delta').map(e => e.text), ['思考1'])
  assert.ok(seen.some(e => e.type === 'tool_call' && e.name === 'read' && e.callId === 'c1'))
  assert.deepEqual(seen.filter(e => e.type === 'tool_result').map(e => [e.callId, e.ok]), [['c1', true], ['c2', false]])
  assert.doesNotMatch(JSON.stringify(seen), /SECRET/)
})

test('sliding DSH window keeps the observed turn through seq 996 and excludes private traffic', async () => {
  const first = [...opening, thought(16, 1, '开始')]
  const tail = Array.from({ length: 496 }, (_, i) => ev(501 + i, 'step/update', { turn: 1 }))
  tail[23] = inject(524)
  tail[448] = inject(949)
  tail[449] = thought(950, 1, '继续')
  tail[450] = ev(951, 'tool/call', { turn: 1, callId: 'c3', name: 'read' })
  tail[494] = answer(995, 1, '最终答案')
  tail[495] = end(996, 1)
  const foreign = [ev(997, 'turn/start', { turn: 2 }), user(998, 'private'), thought(999, 2, 'private'), answer(1000, 2, 'private'), end(1001, 2)]
  const { reply, seen } = play([first, [...tail, ...foreign]])
  assert.equal((await reply).text, '最终答案')
  assert.deepEqual(seen.map(e => e.text ?? e.callId), ['开始', '继续', 'c3'])
  assert.equal(extractTurnInfo(tail, { requestId: 'group' }).started, false)
  const knownTurn = extractTurnInfo(first, { requestId: 'group' })
  assert.equal(knownTurn.turnNumber, 1)
  const last = extractTurnInfo(tail, { requestId: 'group', knownTurn })
  assert.deepEqual([last.userSeq, last.turnStartSeq, last.turnEndSeq, last.endReason], [10, 6, 996, 'completed'])
})

test('cached answer survives a terminal-only window and does not mask an external abort', async () => {
  const first = [...opening, answer(120, 1, '保留正文')]
  assert.equal((await play([first, [end(1400, 1)]]).reply).text, '保留正文')
  await assert.rejects(play([first, [end(1400, 1, 'aborted')]]).reply, { code: 'TURN_ABORTED_IN_DM' })
  const noNumbers = [[user(10, 'group')], [inject(550), thought(551, undefined, '继续'), answer(552, undefined, '文本'), end(553)]]
  const { reply, seen } = play(noNumbers)
  assert.equal((await reply).text, '文本')
  assert.deepEqual(seen.map(e => e.text), ['继续'])
})

test('progress and reply share strict boundaries even when the original user record is gone', () => {
  const knownTurn = extractTurnInfo(opening, { requestId: 'group' })
  for (const boundary of [user(600, 'private'), ev(600, 'turn/start', { turn: 2 }), thought(600, 2, 'private')]) {
    const suffix = [inject(597), thought(598, 1, 'ours'), answer(599, 1, 'ours'), boundary, thought(601, undefined, 'private'), answer(602, undefined, 'private'), end(603, 2)]
    for (const records of [suffix, [...opening, ...suffix]]) {
      const seen = []
      const report = createTurnProgressReader(e => seen.push(e))
      report(records, knownTurn)
      report(records, knownTurn)
      report([thought(700, undefined, 'private')], knownTurn)
      assert.deepEqual(seen.map(e => e.text), ['ours'])
      const info = extractTurnInfo(records, { requestId: 'group', knownTurn })
      assert.equal(info.text, 'ours')
      assert.equal(info.active, false)
      assert.equal(info.ended, false)
    }
  }
  for (const number of [2, undefined]) {
    const foreign = [thought(609, number, 'private'), answer(610, number, 'private'), end(611, 2)]
    assert.equal(extractTurnInfo(foreign, { requestId: 'group', knownTurn }).started, false)
    const seen = []
    createTurnProgressReader(e => seen.push(e))(foreign, knownTurn)
    assert.deepEqual(seen, [])
  }
})

async function localHost(t, handler) {
  const server = http.createServer(handler)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => { server.close(); server.closeAllConnections() })
  return hostAdapter({ url: 'http://127.0.0.1:' + server.address().port, token: 'fixture' })
}

test('abort closes the actual socket before headers and during a silent NDJSON body', { timeout: 4000 }, async t => {
  for (const headers of [false, true]) {
    const connected = Promise.withResolvers()
    const host = await localHost(t, (req, res) => {
      if (headers) {
        res.writeHead(200, { 'content-type': 'application/x-ndjson' })
        res.write('{"type":"ping"}\n')
      }
      connected.resolve({ closed: once(res, 'close') })
    })
    const ctrl = new AbortController()
    const request = host.deepseek.callLocal({ signal: ctrl.signal })
    const { closed } = await connected.promise
    await new Promise(resolve => setImmediate(resolve))
    ctrl.abort()
    await assert.rejects(request, { name: 'AbortError' })
    await closed
  }
})

test('non-success, redirects and incomplete turns cannot yield successful partial answers', async t => {
  const host = await localHost(t, (req, res) => {
    if (req.url === '/redirect') return res.writeHead(302, { location: '/other' }).end()
    if (req.url === '/deny') return res.writeHead(403).end()
    res.writeHead(200, { 'content-type': 'application/x-ndjson' })
    if (req.url === '/malformed') return res.end('{bad json')
    res.write('{"type":"text_delta","text":"partial"}\n')
    if (req.url === '/cut') return setImmediate(() => res.destroy())
    res.end()
  })
  for (const path of ['/redirect', '/deny', '/cut', '/malformed']) {
    await assert.rejects(host.host(path, {}), { code: 'HOST_BRIDGE_UNAVAILABLE' })
  }
  await assert.rejects(host.deepseek.callLocal({}), { code: 'HOST_BRIDGE_INCOMPLETE' })
  await assert.rejects(hostAdapter({ url: 'http://localhost', token: 'fixture' }).host('/other'), { code: 'HOST_BRIDGE_UNAVAILABLE' })
})

test('plugin flushes headers immediately and clears the 15s heartbeat on success, failure and disconnect', { timeout: 5000 }, async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'long-turn-'))
  const ready = Promise.withResolvers()
  let wait, dispose
  const ctx = {
    webServer: { port: 18080, protocol: 'http:', register() {} },
    effect(fn) { dispose = fn() },
    sessionController: {
      state: async () => ({ cursor: 5 }),
      prompt: async () => ({ accepted: true }),
      wait: () => wait.promise,
      events: async () => ({ records: [...opening, answer(17, 1, 'ok'), end(18, 1)] }),
    },
  }
  // Only the unrelated gateway health poll is stubbed. The callback is a real loopback server.
  t.mock.method(globalThis, 'fetch', async () => Response.json({ ok: true }))
  const servers = t.mock.method(http, 'createServer')
  const timers = new Map()
  t.mock.method(globalThis, 'setInterval', (fn, delay) => {
    const handle = { unref() { this.unreferenced = true } }
    timers.set(handle, { fn, delay })
    return handle
  })
  t.mock.method(globalThis, 'clearInterval', handle => timers.delete(handle))
  t.after(async () => {
    await dispose?.()
    fs.rmSync(root, { recursive: true, force: true })
  })
  apply(ctx, {
    bridgeDir: root, groupDir: root, gatewayDir: root,
    gatewayFactory: async ({ callback }) => { ready.resolve(callback); return { port: 18080 } },
  })
  const { url, token } = await ready.promise
  const server = servers.mock.calls[0].result
  assert.deepEqual([server.requestTimeout, server.headersTimeout, server.timeout], [0, 0, 0])
  const baseline = new Set(timers.keys())
  for (const mode of ['success', 'failure', 'disconnect']) {
    wait = Promise.withResolvers()
    const req = http.request(url + '/deepseek/turn', { method: 'POST', agent: false, headers: { 'x-gateway-host-token': token } })
    req.end(JSON.stringify({ sessionId: 'local', requestId: 'group', prompt: 'test' }))
    const [res] = await once(req, 'response')
    assert.equal(res.statusCode, 200)
    const handle = [...timers.keys()].find(timer => !baseline.has(timer))
    const heartbeat = timers.get(handle)
    assert.equal(handle.unreferenced, true)
    assert.equal(heartbeat.delay, 15000)
    if (mode === 'disconnect') {
      res.destroy()
      for (let i = 0; timers.has(handle) && i < 20; i++) await new Promise(resolve => setTimeout(resolve, 5))
      assert.equal(timers.has(handle), false)
      wait.resolve({ reason: 'idle' })
      continue
    }
    // Drive 330 seconds of heartbeat ticks while the host operation remains pending.
    for (let elapsed = 0; elapsed < 330000; elapsed += heartbeat.delay) heartbeat.fn()
    const chunks = []
    res.setEncoding('utf8')
    res.on('data', chunk => chunks.push(chunk))
    await once(res, 'data')
    if (mode === 'failure') wait.reject(Error('controlled failure'))
    else wait.resolve({ reason: 'idle' })
    await once(res, 'end')
    const events = chunks.join('').trim().split('\n').map(line => JSON.parse(line))
    assert.equal(events.filter(e => e.type === 'ping').length, 22)
    assert.equal(events.at(-1).type, 'done')
    if (mode === 'success') assert.equal(events.at(-1).result.text, 'ok')
    else assert.ok(events.at(-1).error)
    assert.equal(timers.has(handle), false)
  }
})

test('unlimited turn survives 11 simulated minutes with a rolling 1000-event history', async () => {
  let now = 0
  const records = [...opening]
  const seen = []
  const adapter = createDeepSeekAdapter({
    state: async () => ({ cursor: 5 }),
    prompt: async () => ({ accepted: true }),
    wait: async ({ timeoutMs }) => {
      now += timeoutMs
      const seq = records.at(-1).event.seq + 1
      records.push(inject(seq), ev(seq + 1, 'step/update', { turn: 1 }), thought(seq + 2, 1, String(now)))
      if (now < 660000) return { reason: 'timeout', state: { running: true } }
      records.push(answer(seq + 3, 1, 'finished'), end(seq + 4, 1))
      return { reason: 'idle' }
    },
    events: async ({ maxMessages }) => ({ records: records.slice(-maxMessages) }),
  }, { now: () => now })
  const result = await adapter.callLocal({
    sessionId: 's', requestId: 'group', prompt: 'test', timeoutMs: null, onEvent: e => seen.push(e.text),
  })
  assert.equal(now, 660000)
  assert.ok(records.length > 1300)
  assert.equal(result.text, 'finished')
  assert.deepEqual(seen, Array.from({ length: 440 }, (_, i) => String((i + 1) * 1500)))
})

test('cancellation ignores injected context but stops at an unrelated user turn', async () => {
  const records = [...opening]
  let calls = 0
  const adapter = createDeepSeekAdapter({
    state: async () => ({ running: true }),
    events: async () => ({ records }),
    cancel: async () => { calls++; return { accepted: true } },
  })
  assert.equal((await adapter.cancelLocal('s', { requestId: 'group' })).accepted, true)
  records.push(user(17, 'private'), inject(18))
  assert.equal((await adapter.cancelLocal('s', { requestId: 'group' })).accepted, false)
  assert.equal(calls, 1)
})
