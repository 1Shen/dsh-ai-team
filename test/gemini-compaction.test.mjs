import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { createGeminiAdapter, DEFAULT_GEMINI_AUTO_COMPACT_TOKENS, DEFAULT_GEMINI_COMPACT_MODEL, classifyAgyError, resolveAutoCompactOverride } from '../gateway/adapters/agy-adapter.mjs'
import { groupGemini } from '../gateway/server.mjs'
import { geminiDm } from '../gateway/gemini-dm.mjs'
import { openDb, meta } from '../gateway/db.mjs'

function fakeProc() {
  return Object.assign(new EventEmitter(), {
    stdin: new PassThrough(),
    stdout: new PassThrough(),
    stderr: new PassThrough(),
    kill() { this.emit('close', 1) },
  })
}

function emitLines(p, lines, code = 0) {
  setImmediate(() => {
    for (const line of lines) p.stdout.write(JSON.stringify(line) + '\n')
    setImmediate(() => p.emit('close', code))
  })
}

function seedDm(db, sid, binding) {
  meta(db, 'dm:gemini', {
    version: 1,
    bindings: { ['dm:' + sid]: binding || { conversation_id: 'conv-1', updated_at: new Date().toISOString() } },
    turns: {}, groupSessions: {}, groupTurns: {},
  })
}

test('auto compact env: default 200000, explicit env wins, TEAM_ config second', async (t) => {
  assert.equal(DEFAULT_GEMINI_AUTO_COMPACT_TOKENS, 200000)
  assert.equal(DEFAULT_GEMINI_COMPACT_MODEL, 'gemini-4-neon-medium')
  assert.equal(resolveAutoCompactOverride({}), '200000')
  assert.equal(resolveAutoCompactOverride({ TEAM_GEMINI_AUTO_COMPACT_TOKENS: '300K' }), '300K')
  assert.equal(resolveAutoCompactOverride({ AGY_CLI_AUTO_COMPACT_OVERRIDE: '400K', TEAM_GEMINI_AUTO_COMPACT_TOKENS: '300K' }), '400K')
  const oldAuto = process.env.AGY_CLI_AUTO_COMPACT_OVERRIDE
  const oldTeam = process.env.TEAM_GEMINI_AUTO_COMPACT_TOKENS
  delete process.env.AGY_CLI_AUTO_COMPACT_OVERRIDE
  delete process.env.TEAM_GEMINI_AUTO_COMPACT_TOKENS
  t.after(() => {
    if (oldAuto === undefined) delete process.env.AGY_CLI_AUTO_COMPACT_OVERRIDE; else process.env.AGY_CLI_AUTO_COMPACT_OVERRIDE = oldAuto
    if (oldTeam === undefined) delete process.env.TEAM_GEMINI_AUTO_COMPACT_TOKENS; else process.env.TEAM_GEMINI_AUTO_COMPACT_TOKENS = oldTeam
  })
  const db = openDb(':memory:')
  const seen = []
  const agy = createGeminiAdapter({ db, spawn(bin, args, options) {
    seen.push(options)
    const p = fakeProc()
    emitLines(p, [
      { event: 'init', conversation_id: 'conv-env' },
      { event: 'result', result: { conversation_id: 'conv-env', status: 'SUCCESS', response: 'ok', usage: { input_tokens: 10 } } },
    ])
    return p
  } })
  t.after(() => { agy.dispose(); db.close() })
  await agy.call({ callerKey: 'env-default', cwd: process.cwd(), prompt: 'hi' })
  assert.equal(seen.at(-1).env.AGY_CLI_AUTO_COMPACT_OVERRIDE, '200000')
  process.env.AGY_CLI_AUTO_COMPACT_OVERRIDE = '350K'
  await agy.call({ callerKey: 'env-explicit', cwd: process.cwd(), prompt: 'hi' })
  assert.equal(seen.at(-1).env.AGY_CLI_AUTO_COMPACT_OVERRIDE, '350K')
})

test('call handles checkpoint progress and stores single-step contextTokens', async (t) => {
  const db = openDb(':memory:')
  const agy = createGeminiAdapter({ db, spawn() {
    const p = fakeProc()
    emitLines(p, [
      { event: 'init', conversation_id: 'conv-c' },
      { event: 'step_update', step_update: { conversation_id: 'conv-c', step_index: 3, state: 'DONE', step_type: 'checkpoint', usage: { input_tokens: 300, cache_read_tokens: 200, output_tokens: 50 } } },
      { event: 'step_update', step_update: { conversation_id: 'conv-c', step_index: 4, state: 'ACTIVE', step_type: 'agent_response', text_delta: 'OK' } },
      { event: 'step_update', step_update: { conversation_id: 'conv-c', step_index: 4, state: 'DONE', step_type: 'agent_response', usage: { input_tokens: 1000, cache_read_tokens: 500, output_tokens: 10 } } },
      { event: 'result', result: { conversation_id: 'conv-c', status: 'SUCCESS', response: 'OK', usage: { input_tokens: 1300, cache_read_tokens: 700 } } },
    ])
    return p
  } })
  t.after(() => { agy.dispose(); db.close() })
  const events = []
  const res = await agy.call({ callerKey: 'ckpt-call', cwd: process.cwd(), prompt: 'hi', onEvent: e => events.push(e) })
  assert.equal(res.text, 'OK')
  assert.equal(res.sessionId, 'conv-c')
  assert.equal(res.contextTokens, 1500)
  assert.equal(res.compacted, true)
  assert.ok(events.some(e => e.type === 'progress' && /压缩/.test(e.text)))
  const row = db.prepare('SELECT external_session_id, usage_json FROM sessions WHERE key=?').get('ckpt-call')
  assert.equal(row.external_session_id, 'conv-c')
  assert.equal(JSON.parse(row.usage_json).context_tokens, 1500)
})

test('compact uses light model, accepts checkpoint with stale result error, keeps conversation id and busy lock', async (t) => {
  const db = openDb(':memory:')
  const calls = []
  let releaseCompact = null
  const agy = createGeminiAdapter({ db, spawn(bin, args, options) {
    calls.push({ args, env: options.env })
    const p = fakeProc()
    if (args.some(a => a.startsWith('--print=/compact'))) {
      releaseCompact = () => {
        p.stdout.write(JSON.stringify({ event: 'init', conversation_id: 'conv-x' }) + '\n')
        p.stdout.write(JSON.stringify({ event: 'step_update', step_update: { conversation_id: 'conv-x', step_index: 851, state: 'DONE', step_type: 'checkpoint', usage: { input_tokens: 508799, output_tokens: 4330 } } }) + '\n')
        p.stdout.write(JSON.stringify({ event: 'result', result: { conversation_id: 'conv-x', status: 'ERROR', error: 'API error stream idle timeout', usage: { input_tokens: 9999999, cache_read_tokens: 8888888 } } }) + '\n')
        setImmediate(() => p.emit('close', 0))
      }
      return p
    }
    emitLines(p, [
      { event: 'init', conversation_id: 'conv-x' },
      { event: 'result', result: { conversation_id: 'conv-x', status: 'SUCCESS', response: 'ok', usage: { input_tokens: 10 } } },
    ])
    return p
  } })
  t.after(() => { agy.dispose(); db.close() })
  const pending = agy.compact({ callerKey: 'compact-test', cwd: process.cwd(), conversationId: 'conv-x', focus: '只保留待办\n和结论' })
  await new Promise(r => setImmediate(r))
  const callArgs = calls.at(-1).args
  assert.ok(callArgs.includes('gemini-4-neon-medium'))
  assert.ok(callArgs.includes('--conversation') && callArgs.includes('conv-x'))
  assert.ok(callArgs.includes('--print=/compact 只保留待办 和结论'))
  assert.equal(calls.at(-1).env.AGY_CLI_AUTO_COMPACT_OVERRIDE, '200000')
  await assert.rejects(agy.call({ callerKey: 'compact-test', cwd: process.cwd(), prompt: 'busy' }), err => err.code === 'GEMINI_BUSY' && err.status === 409)
  await assert.rejects(agy.compact({ callerKey: 'compact-test', cwd: process.cwd() }), err => err.code === 'GEMINI_BUSY' && err.status === 409)
  releaseCompact()
  const res = await pending
  assert.equal(res.ok, true)
  assert.equal(res.sessionId, 'conv-x')
  assert.equal(res.beforeTokens, 508799)
  assert.equal(res.afterTokens, 19330)
  assert.equal(res.compacted, true)
  const row = db.prepare('SELECT external_session_id, usage_json FROM sessions WHERE key=?').get('compact-test')
  assert.equal(row.external_session_id, 'conv-x')
  const usage = JSON.parse(row.usage_json)
  assert.equal(usage.context_tokens, 19330)
  assert.ok(usage.compacted_at)
})

test('compact accepts SUCCESS with empty response and rejects missing session', async (t) => {
  const db = openDb(':memory:')
  const agy = createGeminiAdapter({ db, spawn() {
    const p = fakeProc()
    emitLines(p, [
      { event: 'init', conversation_id: 'conv-empty' },
      { event: 'result', result: { conversation_id: 'conv-empty', status: 'SUCCESS', response: '', usage: { input_tokens: 10 } } },
    ])
    return p
  } })
  t.after(() => { agy.dispose(); db.close() })
  await assert.rejects(agy.compact({ callerKey: 'none', cwd: process.cwd() }), err => err.code === 'NO_GEMINI_SESSION' && err.status === 409)
  const res = await agy.compact({ callerKey: 'empty-ok', cwd: process.cwd(), conversationId: 'conv-empty' })
  assert.equal(res.ok, true)
  assert.equal(res.sessionId, 'conv-empty')
  assert.equal(res.compacted, false)
})

test('classifyAgyError maps timeout, network, threshold and generic exits to safe messages', () => {
  assert.deepEqual(classifyAgyError('request failed: stream idle timeout (5m0s)'), {
    code: 'GEMINI_TIMEOUT', userMessage: 'Gemini 响应超时（上下文可能过长），建议先压缩上下文后重试。',
  })
  assert.equal(classifyAgyError('write tcp: wsasend: forcibly closed').code, 'GEMINI_NETWORK')
  assert.equal(classifyAgyError('Post https://x: TLS handshake timeout').code, 'GEMINI_NETWORK')
  assert.equal(classifyAgyError('maxMessageTokens must be positive, got 0').code, 'GEMINI_COMPACT_THRESHOLD')
  const generic = classifyAgyError('boom', 7)
  assert.equal(generic.code, 'AGY_FAILED')
  assert.equal(generic.userMessage, 'Gemini 调用失败（退出码 7），请稍后重试。')
  assert.ok(!/C:[\\/]/.test(generic.userMessage))
})

test('adapter surfaces classified timeout/network errors from non-zero agy exits', async (t) => {
  const db = openDb(':memory:')
  let mode = 'timeout'
  const agy = createGeminiAdapter({ db, spawn() {
    const p = fakeProc()
    setImmediate(() => {
      p.stderr.write(mode === 'timeout' ? 'error: stream idle timeout (5m0s): context deadline exceeded\n' : 'write tcp: wsasend: An existing connection was forcibly closed\n')
      p.emit('close', 3)
    })
    return p
  } })
  t.after(() => { agy.dispose(); db.close() })
  await assert.rejects(agy.call({ callerKey: 'timeout', cwd: process.cwd(), prompt: 'hi' }), err => err.code === 'GEMINI_TIMEOUT' && err.userMessage.includes('响应超时') && !/wsasend|C:[\\/]/.test(err.message))
  mode = 'network'
  await assert.rejects(agy.call({ callerKey: 'network', cwd: process.cwd(), prompt: 'hi' }), err => err.code === 'GEMINI_NETWORK' && err.userMessage.includes('网络或代理'))
})

test('gemini compact route: busy/no session/success updates binding', async (t) => {
  const db = openDb(':memory:')
  const sid = 'session-compact'
  seedDm(db, sid, { conversation_id: 'conv-1', context_tokens: 508799 })
  let rejectCompact = null
  let compactResult = { ok: true, sessionId: 'conv-1', beforeTokens: 508799, afterTokens: 19330, compactedAt: '2026-12-30T09:00:00.000Z' }
  const agy = {
    compact() { return new Promise((resolve, reject) => { rejectCompact = reject; void resolve }) },
    call() { return Promise.resolve({ text: 'ok', sessionId: 'conv-1', contextTokens: 25000 }) },
    cancel() {}, reset() {},
  }
  let pendingResolve = null
  agy.compact = () => new Promise((resolve, reject) => { pendingResolve = resolve; rejectCompact = reject })
  const dm = geminiDm({ db, agy, resolve: async () => ({ cwd: process.cwd() }), prefix: () => '', complete: () => {} })
  t.after(() => db.close())
  const post = (path, body) => dm.route(new Request('http://localhost' + path, { method: 'POST', body: JSON.stringify(body) }))
  const first = post('/agy-panel/api/gemini/compact', { dsh_session_id: sid })
  await new Promise(r => setImmediate(r))
  const busy = await post('/agy-panel/api/gemini/compact', { dsh_session_id: sid })
  assert.equal(busy.status, 409)
  assert.equal((await busy.json()).code, 'RELAY_BUSY')
  pendingResolve(compactResult)
  const okRes = await first
  assert.equal(okRes.status, 200)
  const ok = await okRes.json()
  assert.equal(ok.ok, true)
  assert.equal(ok.conversation_id, 'conv-1')
  assert.equal(ok.before_tokens, 508799)
  assert.equal(ok.after_tokens, 19330)
  assert.equal(ok.compacted_at, '2026-12-30T09:00:00.000Z')
  const saved = meta(db, 'dm:gemini')
  assert.equal(saved.bindings['dm:' + sid].conversation_id, 'conv-1')
  assert.equal(saved.bindings['dm:' + sid].context_tokens, 19330)
  assert.equal(saved.bindings['dm:' + sid].compacted_at, '2026-12-30T09:00:00.000Z')
  assert.equal(saved.bindings['dm:' + sid].last_error_code, undefined)

  const db2 = openDb(':memory:')
  t.after(() => db2.close())
  const dm2 = geminiDm({ db: db2, agy: { ...agy, compact: async () => { throw new Error('unused') } }, resolve: async () => ({ cwd: process.cwd() }), prefix: () => '', complete: () => {} })
  const none = await dm2.route(new Request('http://localhost/agy-panel/api/gemini/compact', { method: 'POST', body: JSON.stringify({ dsh_session_id: 'missing' }) }))
  assert.equal(none.status, 409)
  assert.equal((await none.json()).code, 'NO_GEMINI_SESSION')
})

test('auto fallback compact triggers by threshold/timeout, respects cooldown, ignores network errors', async (t) => {
  const db = openDb(':memory:')
  let compactCalls = 0
  const agy = {
    async compact() {
      compactCalls += 1
      return { ok: true, sessionId: 'conv-1', beforeTokens: 200000, afterTokens: 250000, compactedAt: new Date().toISOString() }
    },
    async call() { return { text: 'ok', sessionId: 'conv-1', contextTokens: 16000 } },
    cancel() {}, reset() {},
  }
  const dm = geminiDm({ db, agy, resolve: async () => ({ cwd: process.cwd() }), prefix: () => '', complete: () => {} })
  t.after(() => db.close())
  // threshold >= 200K triggers once; afterTokens keeps it high, cooldown blocks a second immediate try
  meta(db, 'dm:gemini', { version: 1, bindings: { 'dm:s1': { conversation_id: 'conv-1', context_tokens: 200000 } }, turns: {}, groupSessions: {}, groupTurns: {} })
  let dm2 = geminiDm({ db, agy, resolve: async () => ({ cwd: process.cwd() }), prefix: () => '', complete: () => {} })
  const r1 = await dm2.maybeAutoCompact('s1', process.cwd(), { callerKey: 'dm:s1:gemini' })
  assert.ok(r1 && r1.ok)
  assert.equal(compactCalls, 1)
  const r2 = await dm2.maybeAutoCompact('s1', process.cwd(), { callerKey: 'dm:s1:gemini' })
  assert.equal(r2, null)
  assert.equal(compactCalls, 1)

  // timeout + >=150K triggers; timeout + below 150K does not; network never triggers
  const db2 = openDb(':memory:')
  t.after(() => db2.close())
  let calls2 = 0
  const agy2 = { ...agy, async compact() { calls2 += 1; return { ok: true, sessionId: 'conv-1', beforeTokens: 150000, afterTokens: 16000, compactedAt: new Date().toISOString() } } }
  meta(db2, 'dm:gemini', {
    version: 1,
    bindings: {
      'dm:s2': { conversation_id: 'conv-1', context_tokens: 150000, last_error_code: 'GEMINI_TIMEOUT' },
      'dm:s3': { conversation_id: 'conv-1', context_tokens: 150000, last_error_code: 'GEMINI_NETWORK' },
    },
    turns: {}, groupSessions: {}, groupTurns: {},
  })
  const dm3 = geminiDm({ db: db2, agy: agy2, resolve: async () => ({ cwd: process.cwd() }), prefix: () => '', complete: () => {} })
  const t1 = await dm3.maybeAutoCompact('s2', process.cwd(), { callerKey: 'dm:s2:gemini' })
  assert.ok(t1)
  assert.equal(calls2, 1)
  const n1 = await dm3.maybeAutoCompact('s3', process.cwd(), { callerKey: 'dm:s3:gemini' })
  assert.equal(n1, null)
  assert.equal(calls2, 1)
})

test('DM send runs auto compact before call, exposes real error and does not replace with generic message', async (t) => {
  const db = openDb(':memory:')
  const sid = 'session-send'
  seedDm(db, sid, { conversation_id: 'conv-1', context_tokens: 200000 })
  const order = []
  let callError = null
  const agy = {
    async compact() { order.push('compact'); return { ok: true, sessionId: 'conv-1', beforeTokens: 200000, afterTokens: 16000, compactedAt: new Date().toISOString() } },
    async call() {
      order.push('call')
      if (callError) throw callError
      return { text: 'hello', sessionId: 'conv-1', usage: {}, contextTokens: 17000 }
    },
    cancel() {}, reset() {},
  }
  const dm = geminiDm({ db, agy, resolve: async () => ({ cwd: process.cwd() }), prefix: () => '', complete: () => {} })
  t.after(() => db.close())
  const res = await dm.route(new Request('http://localhost/agy-panel/api/gemini/send', { method: 'POST', body: JSON.stringify({ dsh_session_id: sid, text: 'hi' }) }))
  assert.equal(res.status, 200)
  for (let i = 0; i < 8; i++) await new Promise(r => setImmediate(r))
  assert.deepEqual(order, ['compact', 'call'])
  let snap = await dm.route(new Request('http://localhost/agy-panel/api/snapshot?dsh_session_id=' + sid))
  let json = await snap.json()
  assert.equal(json.binding.context_tokens, 17000)
  assert.equal(json.turns.at(-1).status, 'completed')

  // failure path: auto compact skipped (cooldown), call rejects with classified error
  const db2 = openDb(':memory:')
  t.after(() => db2.close())
  seedDm(db2, sid, { conversation_id: 'conv-1', context_tokens: 5000 })
  callError = Object.assign(Error('timeout detail'), { code: 'GEMINI_TIMEOUT', userMessage: 'Gemini 响应超时（上下文可能过长），建议先压缩上下文后重试。' })
  const dm2 = geminiDm({ db: db2, agy: { ...agy, async compact() { throw Error('should not compact') } }, resolve: async () => ({ cwd: process.cwd() }), prefix: () => '', complete: () => {} })
  const res2 = await dm2.route(new Request('http://localhost/agy-panel/api/gemini/send', { method: 'POST', body: JSON.stringify({ dsh_session_id: sid, text: 'hi' }) }))
  assert.equal(res2.status, 200)
  for (let i = 0; i < 8; i++) await new Promise(r => setImmediate(r))
  snap = await dm2.route(new Request('http://localhost/agy-panel/api/snapshot?dsh_session_id=' + sid))
  json = await snap.json()
  assert.equal(json.turns.at(-1).status, 'failed')
  assert.equal(json.turns.at(-1).error, 'Gemini 响应超时（上下文可能过长），建议先压缩上下文后重试。')
  const saved = meta(db2, 'dm:gemini')
  assert.equal(saved.bindings['dm:' + sid].last_error_code, 'GEMINI_TIMEOUT')
})

test('groupGemini runs shared auto compact and forwards contextTokens/error to finishGroupTurn', async () => {
  const events = { compacted: 0, finished: [] }
  const dm = {
    peek: () => ({ running: false, compacting: false }),
    beginGroupTurn: () => 'gt-1',
    pushGroupEvent: () => {},
    finishGroupTurn: (anchor, turnId, payload) => events.finished.push(payload),
    maybeAutoCompact: async () => { events.compacted += 1; return { afterTokens: 16000 } },
  }
  const agy = {
    async call() { return { text: 'done', sessionId: 'conv-1', usage: { input_tokens: 1 }, contextTokens: 17000 } },
  }
  const group = groupGemini(agy, dm)
  const res = await group.call({ callerKey: 'session-1', roomId: 'r-1', cwd: process.cwd(), prompt: 'hi' })
  assert.equal(res.text, 'done')
  assert.equal(events.compacted, 1)
  assert.equal(events.finished[0].status, 'completed')
  assert.equal(events.finished[0].contextTokens, 17000)
  const failing = groupGemini({ async call() { throw Object.assign(Error('raw'), { code: 'GEMINI_TIMEOUT', userMessage: 'Gemini 响应超时（上下文可能过长），建议先压缩上下文后重试。' }) } }, dm)
  await assert.rejects(failing.call({ callerKey: 'session-1', roomId: 'r-1', cwd: process.cwd(), prompt: 'hi' }))
  const last = events.finished.at(-1)
  assert.equal(last.status, 'failed')
  assert.equal(last.errorCode, 'GEMINI_TIMEOUT')
  assert.equal(last.error, 'Gemini 响应超时（上下文可能过长），建议先压缩上下文后重试。')
})

test('maybeAutoCompact tolerates missing binding when groupSessions/adopted conversation exists', async (t) => {
  const db = openDb(':memory:')
  t.after(() => db.close())
  let compactCalls = 0
  let callCalls = 0
  const agy = {
    async compact() { compactCalls += 1; return { ok: true, sessionId: 'conv-1', beforeTokens: 0, afterTokens: 16000, compactedAt: new Date().toISOString() } },
    async call() { callCalls += 1; return { text: 'ok', sessionId: 'conv-1', usage: {}, contextTokens: 1234 } },
    cancel() {}, reset() {},
  }
  meta(db, 'dm:gemini', { version: 1, bindings: {}, turns: {}, groupSessions: { 'dm:s-null': 'conv-1' }, groupTurns: {} })
  const dm = geminiDm({ db, agy, resolve: async () => ({ cwd: process.cwd() }), prefix: () => '', complete: () => {} })
  const auto = await dm.maybeAutoCompact('s-null', process.cwd(), { callerKey: 'dm:s-null:gemini' })
  assert.equal(auto, null)
  assert.equal(compactCalls, 0)
  const res = await dm.route(new Request('http://localhost/agy-panel/api/gemini/send', { method: 'POST', body: JSON.stringify({ dsh_session_id: 's-null', text: 'hi' }) }))
  assert.equal(res.status, 200)
  for (let i = 0; i < 8; i++) await new Promise(r => setImmediate(r))
  assert.equal(callCalls, 1)
  assert.equal(compactCalls, 0)
  const snap = await dm.route(new Request('http://localhost/agy-panel/api/snapshot?dsh_session_id=s-null'))
  const json = await snap.json()
  assert.equal(json.turns.at(-1).status, 'completed')
  assert.equal(json.binding.conversation_id, 'conv-1')
})

test('call() checkpoint DONE drops contextTokens to estimate when later steps carry no usage', async (t) => {
  const db = openDb(':memory:')
  const agy = createGeminiAdapter({ db, spawn() {
    const p = fakeProc()
    emitLines(p, [
      { event: 'init', conversation_id: 'conv-ck' },
      { event: 'step_update', step_update: { conversation_id: 'conv-ck', step_index: 10, state: 'DONE', step_type: 'checkpoint', usage: { input_tokens: 200000, cache_read_tokens: 50000, output_tokens: 4000 } } },
      { event: 'step_update', step_update: { conversation_id: 'conv-ck', step_index: 11, state: 'ACTIVE', step_type: 'agent_response', text_delta: 'OK' } },
      { event: 'step_update', step_update: { conversation_id: 'conv-ck', step_index: 11, state: 'DONE', step_type: 'agent_response' } },
      { event: 'result', result: { conversation_id: 'conv-ck', status: 'SUCCESS', response: 'OK' } },
    ])
    return p
  } })
  t.after(() => { agy.dispose(); db.close() })
  const res = await agy.call({ callerKey: 'ckpt-fallback', cwd: process.cwd(), prompt: 'hi' })
  assert.equal(res.text, 'OK')
  assert.equal(res.compacted, true)
  assert.equal(res.contextTokens, 19000)
  const row = db.prepare('SELECT usage_json FROM sessions WHERE key=?').get('ckpt-fallback')
  assert.equal(JSON.parse(row.usage_json).context_tokens, 19000)
})

test('POST gemini/compact rechecks busy state after awaiting resolve', async (t) => {
  const db = openDb(':memory:')
  const sid = 'session-race'
  seedDm(db, sid, { conversation_id: 'conv-1', context_tokens: 5000 })
  let compactCalls = 0
  let releaseCall = null
  let resolveCalls = 0
  let releaseResolve = null
  const resolveGate = new Promise(r => { releaseResolve = r })
  const agy = {
    async compact() { compactCalls += 1; return { ok: true, sessionId: 'conv-1', beforeTokens: 5000, afterTokens: 16000, compactedAt: new Date().toISOString() } },
    call() { return new Promise(resolve => { releaseCall = resolve }) },
    cancel() {}, reset() {},
  }
  const dm = geminiDm({ db, agy, prefix: () => '', complete: () => {}, resolve: async () => {
    resolveCalls += 1
    if (resolveCalls === 1) await resolveGate
    return { cwd: process.cwd() }
  } })
  t.after(() => db.close())
  const compactReq = dm.route(new Request('http://localhost/agy-panel/api/gemini/compact', { method: 'POST', body: JSON.stringify({ dsh_session_id: sid }) }))
  await new Promise(r => setImmediate(r))
  const sendRes = await dm.route(new Request('http://localhost/agy-panel/api/gemini/send', { method: 'POST', body: JSON.stringify({ dsh_session_id: sid, text: 'hi' }) }))
  assert.equal(sendRes.status, 200)
  releaseResolve()
  const compactRes = await compactReq
  assert.equal(compactRes.status, 409)
  assert.equal((await compactRes.json()).code, 'RELAY_BUSY')
  assert.equal(compactCalls, 0)
  if (releaseCall) releaseCall({ text: 'ok', sessionId: 'conv-1', usage: {}, contextTokens: 6000 })
  for (let i = 0; i < 4; i++) await new Promise(r => setImmediate(r))
})
