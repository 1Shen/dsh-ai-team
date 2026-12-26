import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createBridgeReader, createBridgeStore, createResource, MAX_MESSAGE_CHARS, freezeTimeline } from '../gateway/routes-dm.mjs'

const PORT = 52733
const HOST = `127.0.0.1:${PORT}`
const ORIGIN = `http://${HOST}`
const SERVER = { getPort: () => PORT, getProtocol: () => 'http:' }

function fakeReq(method, url, headers = {}, body = '') {
  return { method, url, headers: new Headers(headers), async text() { return body } }
}
function get(sub, headers = {}) {
  return fakeReq('GET', 'http://x' + sub, { host: HOST, ...headers })
}
function post(sub, body, headers = {}) {
  return fakeReq('POST', 'http://x' + sub, {
    host: HOST, origin: ORIGIN, 'content-type': 'application/json', ...headers,
  }, typeof body === 'string' ? body : JSON.stringify(body))
}
function tmpRoot(prefix = 'agy-ec-test-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}
function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify(value, null, 2), 'utf8')
}
function writeTurn(root, meta, events = []) {
  const dir = path.join(root, 'turns', meta.turn_id)
  fs.mkdirSync(dir, { recursive: true })
  writeJson(path.join(dir, 'meta.json'), meta)
  fs.writeFileSync(path.join(dir, 'events.jsonl'), events.map(e => JSON.stringify(e)).join('\n') + (events.length ? '\n' : ''), 'utf8')
  if (typeof meta.user_text === 'string') fs.writeFileSync(path.join(dir, 'prompt.txt'), meta.user_text, 'utf8')
  return dir
}
function setMeta(root, turnId, meta) {
  writeJson(path.join(root, 'turns', turnId, 'meta.json'), meta)
}
function writeState(root, state) {
  writeJson(path.join(root, 'relay-state.json'), state)
}
function iso(offsetMs) { return new Date(Date.UTC(2026, 11, 19, 8, 0, 0) + offsetMs).toISOString() }

const TOOL_ACTIVE = {
  event: 'step_update',
  step_update: {
    conversation_id: 'conv-a', step_index: 2, state: 'ACTIVE', step_type: 'tool', tool_name: 'call_mcp_tool',
    tool_info: { name: 'call_mcp_tool', parameters: { ServerName: 'agy-dsh', ToolName: 'dsh_run', Arguments: { task: 'hi' } } },
  },
}
const TOOL_DONE = {
  event: 'step_update',
  step_update: {
    conversation_id: 'conv-a', step_index: 2, state: 'DONE', step_type: 'tool', tool_name: 'call_mcp_tool', duration_seconds: 0.5,
    tool_info: { name: 'call_mcp_tool', parameters: { ServerName: 'agy-dsh', ToolName: 'dsh_run', Arguments: { task: 'hi' } }, output: JSON.stringify({ job_id: 'job-old-000001', status: 'completed' }) },
  },
}
const ASSIST_ACTIVE = { event: 'step_update', step_update: { conversation_id: 'conv-a', step_index: 3, state: 'ACTIVE', step_type: 'agent_response', text_delta: '半' } }
const ASSIST_DONE = { event: 'step_update', step_update: { conversation_id: 'conv-a', step_index: 3, state: 'DONE', step_type: 'agent_response', text_delta: '完成', duration_seconds: 1.2 } }
const RESULT_OK = { event: 'result', result: { conversation_id: 'conv-a', status: 'SUCCESS', response: '半完成', duration_seconds: 2, num_turns: 1, usage: { total_tokens: 42 } } }

test('session snapshot: binding turn_ids survive >50 global turns, sessions isolate, reset shows empty', () => {
  const root = tmpRoot()
  try {
    const turnIds = []
    for (let i = 0; i < 55; i++) {
      const id = 'turn-20261219-080000-' + String(i).padStart(4, '0')
      turnIds.push(id)
      writeTurn(root, {
        turn_id: id, conversation_id: 'conv-a', dsh_session_id: 'session-a', source: 'employee-center', status: 'completed',
        user_text: 'A问' + i, response: 'A答' + i, model: 'gemini-4-neon-high', started_at: iso(i * 1000), finished_at: iso(i * 1000 + 500),
        usage: { total_tokens: i }, duration_seconds: 0.5, error: null,
      }, [{ event: 'step_update', step_update: { conversation_id: 'conv-a', step_index: 1, state: 'DONE', step_type: 'agent_response', text_delta: 'A答' + i } }])
    }
    writeTurn(root, {
      turn_id: 'turn-20261219-090000-b001', conversation_id: 'conv-b', dsh_session_id: 'session-b', source: 'command', status: 'completed',
      user_text: 'B独有提问', response: 'B独有回答', model: 'gemini-4-neon-low', started_at: iso(100000), finished_at: iso(101000), error: null,
    }, [])
    writeTurn(root, {
      turn_id: 'turn-20261219-070000-c001', conversation_id: 'conv-c-old', dsh_session_id: 'session-c', source: 'command', status: 'completed',
      user_text: 'C重置前的问题', response: 'C重置前的回答', started_at: iso(-5000), finished_at: iso(-4000), error: null,
    }, [])
    writeState(root, {
      version: 1, conversation_id: 'legacy-conv', active_turn: null,
      turns: turnIds.slice(5).reverse().map(id => ({ turn_id: id, conversation_id: 'conv-a', status: 'completed', started_at: null })),
      bindings: {
        'session-a': {
          conversation_id: 'conv-a', created_at: iso(0), updated_at: iso(54000), reset_at: null, model: 'gemini-4-neon-high',
          last_turn_id: turnIds[54], turn_ids: turnIds, previous_conversation_ids: [],
        },
        'session-b': {
          conversation_id: 'conv-b', created_at: iso(100000), updated_at: iso(101000), reset_at: null, model: 'gemini-4-neon-low',
          last_turn_id: 'turn-20261219-090000-b001', turn_ids: ['turn-20261219-090000-b001'], previous_conversation_ids: ['conv-b0'],
        },
        'session-c': {
          conversation_id: null, created_at: iso(-6000), updated_at: iso(-3000), reset_at: iso(-3000), model: 'gemini-4-neon-high',
          last_turn_id: null, turn_ids: [], previous_conversation_ids: ['conv-c-old'],
        },
      },
    })
    const store = createBridgeStore(root)
    const a1 = store.snapshotSession('session-a', { title: 'A 的会话', cwd: 'C:\\work\\a' })
    assert.equal(a1.session.id, 'session-a')
    assert.equal(a1.session.title, 'A 的会话')
    assert.equal(a1.session.cwd, 'C:\\work\\a')
    assert.equal(a1.turns.length, 55)
    assert.equal(a1.turns[0].user_text, 'A问0')
    assert.equal(a1.turns[54].response, 'A答54')
    assert.equal(a1.status.state, 'idle')
    assert.equal(a1.status.model, 'gemini-4-neon-high')
    assert.equal(a1.active_turn, null)
    assert.equal(JSON.stringify(a1).includes('B独有'), false)
    assert.equal(JSON.stringify(a1).includes('legacy-conv'), false)

    const b = store.snapshotSession('session-b')
    assert.equal(b.turns.length, 1)
    assert.equal(b.turns[0].user_text, 'B独有提问')
    assert.equal(b.binding.previous_conversation_ids[0], 'conv-b0')
    assert.equal(JSON.stringify(b).includes('A问'), false)

    const c = store.snapshotSession('session-c')
    assert.equal(c.turns.length, 0)
    assert.equal(c.binding.conversation_id, null)
    assert.equal(c.binding.reset_at, iso(-3000))
    assert.equal(JSON.stringify(c).includes('C重置前'), false)

    const s1 = store.stats()
    store.snapshotSession('session-a')
    store.snapshotSession('session-b')
    store.snapshotSession('session-a')
    const s2 = store.stats()
    assert.equal(s2.eventsParses, s1.eventsParses, 'completed turns must not be re-parsed')
    assert.equal(s2.metaReads, s1.metaReads, 'unchanged meta must not be re-read')
    assert.equal(s2.stateReads, s1.stateReads, 'unchanged state must not be re-read')
    assert.ok(s2.snapshotCalls > s1.snapshotCalls)
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
})

test('running turn: tool/thinking status, incremental events, sanitized failures, stale pid', () => {
  const root = tmpRoot()
  try {
    const started = new Date(Date.now() - 5000).toISOString()
    writeTurn(root, {
      turn_id: 'turn-run-0001', conversation_id: 'conv-r', dsh_session_id: 'session-r', source: 'employee-center', status: 'running',
      user_text: '跑工具', model: 'gemini-4-neon-high', started_at: started, finished_at: null, relay_pid: process.pid, response: '', error: null,
    }, [TOOL_ACTIVE, ASSIST_ACTIVE])
    writeState(root, {
      version: 1, conversation_id: null,
      active_turn: { turn_id: 'turn-run-0001', conversation_id: 'conv-r', dsh_session_id: 'session-r', status: 'running', pid: process.pid, started_at: started, model: 'gemini-4-neon-high' },
      turns: [{ turn_id: 'turn-run-0001', conversation_id: 'conv-r', dsh_session_id: 'session-r', status: 'running', pid: process.pid, started_at: started }],
      bindings: { 'session-r': { conversation_id: 'conv-r', created_at: started, updated_at: started, reset_at: null, model: 'gemini-4-neon-high', last_turn_id: 'turn-run-0001', turn_ids: ['turn-run-0001'], previous_conversation_ids: [] } },
    })
    const store = createBridgeStore(root)
    const r1 = store.snapshotSession('session-r')
    assert.equal(r1.status.state, 'tool')
    assert.equal(r1.status.label, '调用工具')
    assert.equal(r1.status.detail, 'agy-dsh · dsh_run')
    assert.equal(r1.turns[0].status, 'running')
    assert.equal(r1.turns[0].timeline[1].text, '半')
    assert.equal(r1.turns[0].timeline[1].streaming, true)
    assert.equal(r1.active_turn.turn_id, 'turn-run-0001')
    assert.equal(r1.active_turn.status, 'running')
    assert.equal('relay_pid' in r1.active_turn, false)
    const p1 = store.stats().eventsParses
    store.snapshotSession('session-r')
    assert.equal(store.stats().eventsParses, p1, 'unchanged running events reuse cached parse')

    // Append more events + finish meta.
    const evPath = path.join(root, 'turns', 'turn-run-0001', 'events.jsonl')
    fs.appendFileSync(evPath, [TOOL_DONE, ASSIST_DONE, RESULT_OK].map(e => JSON.stringify(e)).join('\n') + '\n', 'utf8')
    setMeta(root, 'turn-run-0001', {
      turn_id: 'turn-run-0001', conversation_id: 'conv-r', dsh_session_id: 'session-r', source: 'employee-center', status: 'completed',
      user_text: '跑工具', model: 'gemini-4-neon-high', started_at: started, finished_at: new Date().toISOString(), relay_pid: process.pid,
      response: '半完成', duration_seconds: 2, num_turns: 1, usage: { total_tokens: 42 }, error: null,
    })
    writeState(root, {
      version: 1, conversation_id: null,
      active_turn: { turn_id: 'turn-run-0001', conversation_id: 'conv-r', dsh_session_id: 'session-r', status: 'completed', pid: process.pid, started_at: started },
      turns: [{ turn_id: 'turn-run-0001', conversation_id: 'conv-r', dsh_session_id: 'session-r', status: 'completed', pid: process.pid, started_at: started }],
      bindings: { 'session-r': { conversation_id: 'conv-r', created_at: started, updated_at: started, reset_at: null, model: 'gemini-4-neon-high', last_turn_id: 'turn-run-0001', turn_ids: ['turn-run-0001'], previous_conversation_ids: [] } },
    })
    const r2 = store.snapshotSession('session-r')
    assert.equal(r2.status.state, 'idle')
    assert.equal(r2.active_turn, null)
    assert.equal(r2.turns[0].status, 'completed')
    assert.equal(r2.turns[0].response, '半完成')
    assert.equal(r2.turns[0].timeline[1].text, '半完成')
    assert.deepEqual(r2.turns[0].related_job_ids, ['job-old-000001'])
    assert.equal(store.stats().eventsParses, p1 + 1)

    // Failed turn raw error must never leak paths/stderr.
    writeTurn(root, {
      turn_id: 'turn-fail-0001', conversation_id: 'conv-f', dsh_session_id: 'session-f', source: 'command', status: 'failed',
      user_text: '会失败', response: '', model: 'gemini-4-neon-high', started_at: iso(0), finished_at: iso(1),
      relay_pid: 999999, error: 'C:\\Users\\secret\\stderr.log token=abc agy timed out after 10s', stderr: 'SECRET', exit_code: 1,
    }, [])
    writeState(root, {
      version: 1, conversation_id: null, active_turn: { turn_id: 'turn-fail-0001', status: 'failed' },
      turns: [{ turn_id: 'turn-fail-0001', status: 'failed' }],
      bindings: { 'session-f': { conversation_id: 'conv-f', created_at: iso(0), updated_at: iso(1), reset_at: null, model: 'gemini-4-neon-high', last_turn_id: 'turn-fail-0001', turn_ids: ['turn-fail-0001'], previous_conversation_ids: [] } },
    })
    const f = store.snapshotSession('session-f')
    assert.equal(f.status.state, 'failed')
    assert.equal(f.status.label, '失败')
    assert.equal(f.status.detail, 'Gemini 响应超时，请稍后重试')
    assert.equal(f.turns[0].error, 'Gemini 响应超时，请稍后重试')
    const rawF = JSON.stringify(f)
    assert.equal(rawF.includes('secret'), false)
    assert.equal(rawF.includes('token=abc'), false)
    assert.equal(rawF.includes('SECRET'), false)

    // Running turn whose relay pid is gone is stale -> failed, not active.
    const old = new Date(Date.now() - 60000).toISOString()
    writeTurn(root, {
      turn_id: 'turn-stale-0001', conversation_id: 'conv-s', dsh_session_id: 'session-s', source: 'skill', status: 'running',
      user_text: '卡死了', response: '', model: null, started_at: old, finished_at: null, relay_pid: 999999, error: null,
    }, [])
    writeState(root, {
      version: 1, conversation_id: null,
      active_turn: { turn_id: 'turn-stale-0001', status: 'running', pid: 999999, started_at: old },
      turns: [{ turn_id: 'turn-stale-0001', status: 'running', pid: 999999, started_at: old }],
      bindings: { 'session-s': { conversation_id: 'conv-s', created_at: old, updated_at: old, reset_at: null, model: null, last_turn_id: 'turn-stale-0001', turn_ids: ['turn-stale-0001'], previous_conversation_ids: [] } },
    })
    const s = store.snapshotSession('session-s')
    assert.equal(s.status.state, 'failed')
    assert.equal(s.status.detail, 'Gemini 调用失败，请稍后重试')
    assert.equal(s.active_turn, null)
    assert.equal(s.turns[0].status, 'failed')
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
})

test('jobs cache and related-job ordering; no stderr leak', () => {
  const root = tmpRoot()
  try {
    writeTurn(root, {
      turn_id: 'turn-job-0001', conversation_id: 'conv-j', dsh_session_id: 'session-j', source: 'employee-center', status: 'completed',
      user_text: '查任务', response: '好了', started_at: iso(0), finished_at: iso(2000), error: null,
    }, [TOOL_DONE])
    writeState(root, {
      version: 1, conversation_id: null, active_turn: { turn_id: 'turn-job-0001', status: 'completed' },
      turns: [{ turn_id: 'turn-job-0001', status: 'completed' }],
      bindings: { 'session-j': { conversation_id: 'conv-j', created_at: iso(0), updated_at: iso(2000), reset_at: null, model: null, last_turn_id: 'turn-job-0001', turn_ids: ['turn-job-0001'], previous_conversation_ids: [] } },
    })
    writeJson(path.join(root, 'runs', 'job-old-000001', 'meta.json'), {
      job_id: 'job-old-000001', session_id: 'session-x', status: 'completed', created_at: iso(500), updated_at: iso(900), finished_at: iso(900),
      final_text: '旧任务答复', stderr_tail: 'SECRET_STDERR', task_preview: '旧任务',
    })
    writeJson(path.join(root, 'runs', 'job-new-000002', 'meta.json'), {
      job_id: 'job-new-000002', session_id: null, status: 'failed', created_at: iso(1500), updated_at: iso(1600), error: 'boom', stderr_tail: 'SECRET_STDERR2', task_preview: '新任务',
    })
    const store = createBridgeStore(root)
    const snap = store.snapshotSession('session-j')
    assert.equal(snap.jobs_total, 2)
    assert.equal(snap.jobs[0].job_id, 'job-old-000001', 'related job is pinned first')
    assert.equal(snap.jobs[1].job_id, 'job-new-000002')
    const raw = JSON.stringify(snap)
    assert.equal(raw.includes('SECRET_STDERR'), false)
    const scans = store.stats().jobScans
    store.snapshotSession('session-j')
    assert.equal(store.stats().jobScans, scans, 'jobs listing is cached briefly when nothing runs')
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
})

test('routes: GET compatibility, session snapshot, avatars, and strict POST checks', async () => {
  const root = tmpRoot()
  try {
    writeState(root, { version: 1, conversation_id: null, active_turn: null, turns: [], bindings: {} })
    const store = createBridgeStore(root)
    const resource = createResource(store, SERVER, { assetsDir:path.resolve('assets'), describeSession: async () => ({ title: '描述标题', cwd: 'C:\\work' }) })
    const health = await resource(get('/agy-panel/api/health'))
    assert.equal(health.status, 200)
    assert.equal((await health.json()).ok, true)

    const legacy = await resource(get('/agy-panel/api/snapshot'))
    const lj = await legacy.json()
    assert.equal(lj.ok, true)
    assert.ok(Array.isArray(lj.relay.turns))

    const sess = await resource(get('/agy-panel/api/snapshot?dsh_session_id=session-x'))
    const sj = await sess.json()
    assert.equal(sj.ok, true)
    assert.equal(sj.session.id, 'session-x')
    assert.equal(sj.session.title, '描述标题')
    assert.deepEqual(sj.turns, [])
    assert.equal(sj.binding, null)
    assert.equal(sj.status.state, 'idle')

    const badSid = await resource(get('/agy-panel/api/snapshot?dsh_session_id=..%2Fevil'))
    assert.equal(badSid.status, 400)
    assert.equal((await badSid.json()).code, 'INVALID_SESSION')

    const av = await resource(get('/agy-panel/avatar/deepseek.png'))
    assert.equal(av.status, 200)
    assert.equal(av.headers.get('content-type'), 'image/png')
    assert.ok((await av.arrayBuffer()).byteLength > 10000)
    const gv = await resource(get('/agy-panel/avatar/gemini.png'))
    assert.equal(gv.status, 200)
    assert.ok((await gv.arrayBuffer()).byteLength > 10000)
    const iv = await resource(get('/agy-panel/avatar/intranet.png'))
    assert.equal(iv.status, 200)
    assert.equal(iv.headers.get('content-type'), 'image/png')
    assert.ok((await iv.arrayBuffer()).byteLength > 10000)
    const cv = await resource(get('/agy-panel/avatar/codex.png'))
    assert.equal(cv.status, 200)
    assert.equal(cv.headers.get('content-type'), 'image/png')
    assert.ok((await cv.arrayBuffer()).byteLength > 10000)
    assert.equal((await resource(get('/agy-panel/avatar/nope.png'))).status, 404)
    assert.equal((await resource(get('/agy-panel/api/nope'))).status, 404)

    // POST checks: Origin required + same-origin, JSON content type, loopback Host, Sec-Fetch-Site.
    assert.equal((await resource(post('/agy-panel/api/gemini/send', { dsh_session_id: 'session-x', text: 'hi' }, { origin: '' }))).status, 403)
    assert.equal((await resource(post('/agy-panel/api/gemini/send', { dsh_session_id: 'session-x', text: 'hi' }, { origin: 'null' }))).status, 403)
    assert.equal((await resource(post('/agy-panel/api/gemini/send', { dsh_session_id: 'session-x', text: 'hi' }, { origin: 'http://evil.example' }))).status, 403)
    assert.equal((await resource(post('/agy-panel/api/gemini/send', { dsh_session_id: 'session-x', text: 'hi' }, { 'sec-fetch-site': 'cross-site' }))).status, 403)
    assert.equal((await resource(post('/agy-panel/api/gemini/send', { dsh_session_id: 'session-x', text: 'hi' }, { host: 'evil.example:52733' }))).status, 403)
    assert.equal((await resource(post('/agy-panel/api/gemini/send', { dsh_session_id: 'session-x', text: 'hi' }, { 'content-type': 'text/plain' }))).status, 415)
    assert.equal((await resource(post('/agy-panel/api/gemini/send', { dsh_session_id: 'session-x', text: 'hi' }, { 'content-type': '' }))).status, 415)
    const badJson = await resource(post('/agy-panel/api/gemini/send', '{not json'))
    assert.equal(badJson.status, 400)
    assert.equal((await badJson.json()).code, 'BAD_REQUEST')
    const huge = await resource(post('/agy-panel/api/gemini/send', { dsh_session_id: 'session-x', text: 'a'.repeat(1024 * 1024 + 10) }))
    assert.equal(huge.status, 413)
    assert.equal((await huge.json()).code, 'PAYLOAD_TOO_LARGE')
    assert.equal((await resource(post('/agy-panel/api/nope', {}))).status, 404)
    const getPostOnly = await resource(fakeReq('POST', 'http://x/agy-panel/api/snapshot', { host: HOST, origin: ORIGIN, 'content-type': 'application/json' }, '{}'))
    assert.equal(getPostOnly.status, 404)
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
})

test('POST send: validation, cwd resolution, argv/stdin fidelity, busy and early failures', async () => {
  const root = tmpRoot()
  const work = tmpRoot('agy-ec-work-')
  try {
    writeState(root, { version: 1, conversation_id: null, active_turn: null, turns: [], bindings: {} })
    const store = createBridgeStore(root)
    const calls = []
    let nextClose = { code: 0 }
    let nextSpawnError = null
    const startRelay = async (args, text, cwd) => {
      calls.push({ args, text, cwd })
      if (nextSpawnError) return { spawnError: nextSpawnError }
      const closed = new Promise(resolve => { const t = setTimeout(() => resolve(nextClose), 5); t.unref() })
      return { child: { pid: 1 }, collected: { stdout: (nextClose && nextClose.stdout) || '', stderr: (nextClose && nextClose.stderr) || '' }, closed, spawnError: null }
    }
    const resource = createResource(store, SERVER, {
      resolveSession: async (sid) => sid === 'session-ok' ? { id: sid, cwd: work } : null,
      startRelay, execRelay: async () => ({ code: 0, stdout: '{}' }), startGraceMs: 40,
    })
    const send = (body) => resource(post('/agy-panel/api/gemini/send', body))

    assert.equal((await send({ dsh_session_id: 'bad id!', text: 'hi' })).status, 400)
    const noText = await send({ dsh_session_id: 'session-ok' })
    assert.equal(noText.status, 400)
    const empty = await send({ dsh_session_id: 'session-ok', text: '   \n ' })
    assert.equal(empty.status, 400)
    assert.equal((await empty.json()).code, 'EMPTY_MESSAGE')
    const tooLong = await send({ dsh_session_id: 'session-ok', text: 'x'.repeat(MAX_MESSAGE_CHARS + 1) })
    assert.equal(tooLong.status, 413)
    const tl = await tooLong.json()
    assert.equal(tl.code, 'MESSAGE_TOO_LONG')
    assert.match(tl.message, /消息过长/)
    assert.equal(JSON.stringify(tl).includes('WinError'), false)
    assert.equal((await send({ dsh_session_id: 'session-ok', text: 'hi', model: 'bad model!' })).status, 400)
    const noCwd = await send({ dsh_session_id: 'session-cold-nope', text: 'hi' })
    assert.equal(noCwd.status, 400)
    assert.equal((await noCwd.json()).code, 'SESSION_UNAVAILABLE')
    assert.equal(calls.length, 0, 'validation failures must not spawn relay')

    // success: verbatim text, caller/source/model args, resolved cwd.
    const text = '  原文保留\n第二行  '
    const ok = await send({ dsh_session_id: 'session-ok', text, model: 'gemini-4-neon-xhigh' })
    assert.equal(ok.status, 200)
    assert.deepEqual(await ok.json(), { ok: true, accepted: true })
    assert.equal(calls.length, 1)
    assert.equal(calls[0].text, text)
    assert.equal(calls[0].cwd, work)
    assert.deepEqual(calls[0].args, ['--caller-session', 'session-ok', '--source', 'employee-center', '--model', 'gemini-4-neon-xhigh'])

    // early busy exit from relay
    nextClose = { code: 2, stdout: JSON.stringify({ status: 'ERROR', code: 'busy', error: 'another agy turn is running (turn-x)' }) }
    const busy = await send({ dsh_session_id: 'session-ok', text: '第二条' })
    assert.equal(busy.status, 409)
    assert.equal((await busy.json()).code, 'RELAY_BUSY')
    // early crash: raw stderr/stdout must not leak
    nextClose = { code: 1, stdout: '{"status":"ERROR","error":"C:\\\\secret\\\\path token=abc"}\nboom', stderr: 'SECRET_STDERR' }
    const crash = await send({ dsh_session_id: 'session-ok', text: '第三条' })
    assert.equal(crash.status, 500)
    const crashJson = await crash.json()
    assert.equal(crashJson.code, 'RELAY_FAILED')
    assert.equal(JSON.stringify(crashJson).includes('secret'), false)
    assert.equal(JSON.stringify(crashJson).includes('SECRET'), false)
    // still running past the grace window -> accepted
    nextClose = null
    const callsBefore = calls.length
    const running = await send({ dsh_session_id: 'session-ok', text: '长任务' })
    assert.equal(running.status, 200)
    assert.equal(calls.length, callsBefore + 1)
    // spawn error -> 503
    nextClose = { code: 0 }
    nextSpawnError = new Error('ENOENT')
    const unavail = await send({ dsh_session_id: 'session-ok', text: '没 python' })
    assert.equal(unavail.status, 503)
    assert.equal((await unavail.json()).code, 'RELAY_UNAVAILABLE')
    nextSpawnError = null

    // busy pre-check from a genuinely running turn
    const started = new Date(Date.now() - 3000).toISOString()
    writeTurn(root, {
      turn_id: 'turn-busy-0001', conversation_id: 'conv-a', dsh_session_id: 'session-a', status: 'running',
      user_text: '占锁中', model: 'gemini-4-neon-high', started_at: started, finished_at: null, relay_pid: process.pid, response: '',
    }, [])
    writeState(root, {
      version: 1, conversation_id: null,
      active_turn: { turn_id: 'turn-busy-0001', status: 'running', pid: process.pid, dsh_session_id: 'session-a', started_at: started },
      turns: [{ turn_id: 'turn-busy-0001', status: 'running', pid: process.pid, started_at: started }],
      bindings: {},
    })
    const before = calls.length
    const preBusy = await send({ dsh_session_id: 'session-ok', text: '插队' })
    assert.equal(preBusy.status, 409)
    assert.equal((await preBusy.json()).code, 'RELAY_BUSY')
    assert.equal(calls.length, before, 'pre-check must not spawn relay while busy')
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
    fs.rmSync(work, { recursive: true, force: true })
  }
})

test('POST new delegates to relay --reset-session and maps controlled results', async () => {
  const root = tmpRoot()
  try {
    writeState(root, { version: 1, conversation_id: null, active_turn: null, turns: [], bindings: {} })
    const store = createBridgeStore(root)
    const execCalls = []
    let reply = { code: 0, stdout: JSON.stringify({ status: 'OK', reset: true, dsh_session_id: 'session-n', previous_conversation_id: 'conv-old' }) }
    const resource = createResource(store, SERVER, {
      execRelay: async (args) => { execCalls.push(args); return reply },
    })
    const call = (body) => resource(post('/agy-panel/api/gemini/new', body))
    const ok = await call({ dsh_session_id: 'session-n' })
    assert.equal(ok.status, 200)
    assert.deepEqual(await ok.json(), { ok: true, reset: true })
    assert.deepEqual(execCalls[0], ['--reset-session', 'session-n'])
    reply = { code: 2, stdout: JSON.stringify({ status: 'ERROR', code: 'busy', error: 'another agy turn is running' }) }
    const busy = await call({ dsh_session_id: 'session-n' })
    assert.equal(busy.status, 409)
    assert.equal((await busy.json()).code, 'RELAY_BUSY')
    reply = { code: 1, stdout: JSON.stringify({ status: 'ERROR', code: 'failed', error: 'C:\\secret\\stderr' }) }
    const failed = await call({ dsh_session_id: 'session-n' })
    assert.equal(failed.status, 500)
    assert.equal((await failed.json()).code, 'RESET_FAILED')
    assert.equal((await call({ dsh_session_id: '../x' })).status, 400)
    // Host itself never rewrites relay-state.json.
    const state = JSON.parse(fs.readFileSync(path.join(root, 'relay-state.json'), 'utf8'))
    assert.deepEqual(state.bindings, {})
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
})

test('POST cancel: ownership checks, cooperative cancel.flag, forced kill fallback', async () => {
  const root = tmpRoot()
  const started = new Date(Date.now() - 3000).toISOString()
  try {
    const turnDir = writeTurn(root, {
      turn_id: 'turn-cancel-0001', conversation_id: 'conv-a', dsh_session_id: 'session-a', status: 'running',
      user_text: '停我', model: 'gemini-4-neon-high', started_at: started, finished_at: null, relay_pid: process.pid, response: '', error: null,
    }, [{ event: 'init', conversation_id: 'conv-a' }])
    const baseState = {
      version: 1, conversation_id: null,
      active_turn: { turn_id: 'turn-cancel-0001', dsh_session_id: 'session-a', status: 'running', pid: process.pid, started_at: started },
      turns: [{ turn_id: 'turn-cancel-0001', dsh_session_id: 'session-a', status: 'running', pid: process.pid, started_at: started }],
      bindings: {},
    }
    writeState(root, baseState)
    const store = createBridgeStore(root)
    const execCalls = []
    const resource = createResource(store, SERVER, {
      pollMs: 20, cancelWaitMs: 600, cancelGraceMs: 400,
      execRelay: async (args) => { execCalls.push(args); return { code: 0, stdout: JSON.stringify({ status: 'OK', already_final: true }) } },
    })
    const cancel = (body) => resource(post('/agy-panel/api/gemini/cancel', body))

    // Not the owner.
    const notOwner = await cancel({ dsh_session_id: 'session-b' })
    assert.equal(notOwner.status, 409)
    assert.equal((await notOwner.json()).code, 'NOT_OWNER')
    assert.equal(fs.existsSync(path.join(turnDir, 'cancel.flag')), false)

    // Cooperative: a simulated relay observes cancel.flag, writes cancelled meta, updates state, releases lock.
    const relaySim = setInterval(() => {
      if (!fs.existsSync(path.join(turnDir, 'cancel.flag'))) return
      setMeta(root, 'turn-cancel-0001', {
        turn_id: 'turn-cancel-0001', conversation_id: 'conv-a', dsh_session_id: 'session-a', status: 'cancelled',
        user_text: '停我', model: 'gemini-4-neon-high', started_at: started, finished_at: new Date().toISOString(), relay_pid: process.pid,
        response: '', error: 'cancelled by caller', exit_code: 1,
      })
      const s = JSON.parse(fs.readFileSync(path.join(root, 'relay-state.json'), 'utf8'))
      s.active_turn = { ...s.active_turn, status: 'cancelled' }
      s.turns[0] = { ...s.turns[0], status: 'cancelled' }
      writeState(root, s)
    }, 25)
    let res
    try {
      res = await cancel({ dsh_session_id: 'session-a' })
    } finally { clearInterval(relaySim) }
    assert.equal(res.status, 200)
    assert.deepEqual(await res.json(), { ok: true, cancelled: true, forced: false })
    assert.equal(fs.existsSync(path.join(turnDir, 'cancel.flag')), true)
    const metaAfter = JSON.parse(fs.readFileSync(path.join(turnDir, 'meta.json'), 'utf8'))
    assert.equal(metaAfter.status, 'cancelled')
    assert.equal(execCalls[0][0], '--finalize-cancel')
    assert.equal(execCalls[0][1], 'turn-cancel-0001')
    const snap = store.snapshotSession('session-a')
    assert.equal(snap.turns[0].status, 'cancelled')
    assert.equal(snap.turns[0].error, '已停止')
    assert.equal(snap.active_turn, null)

    // No active turn now.
    const none = await cancel({ dsh_session_id: 'session-a' })
    assert.equal(none.status, 409)
    assert.equal((await none.json()).code, 'NO_ACTIVE_TURN')

    // Forced fallback: real long-running child as relay pid; flag is ignored until Host kills it.
    const child = spawn(process.execPath, ['-e', 'setInterval(()=>{},1000)'], { stdio: 'ignore', windowsHide: true })
    try {
      writeTurn(root, {
        turn_id: 'turn-force-0001', conversation_id: 'conv-a', dsh_session_id: 'session-a', status: 'running',
        user_text: '强杀', model: 'gemini-4-neon-high', started_at: started, finished_at: null, relay_pid: child.pid, response: '', error: null,
      }, [])
      writeState(root, {
        version: 1, conversation_id: null,
        active_turn: { turn_id: 'turn-force-0001', dsh_session_id: 'session-a', status: 'running', pid: child.pid, started_at: started },
        turns: [{ turn_id: 'turn-force-0001', dsh_session_id: 'session-a', status: 'running', pid: child.pid, started_at: started }],
        bindings: {},
      })
      const store2 = createBridgeStore(root)
      const killed = []
      const resource2 = createResource(store2, SERVER, {
        pollMs: 20, cancelWaitMs: 80, cancelGraceMs: 300,
        killPid: async (pid) => {
          killed.push(pid)
          try { child.kill() } catch { /* ignore */ }
          const m = JSON.parse(fs.readFileSync(path.join(root, 'turns', 'turn-force-0001', 'meta.json'), 'utf8'))
          m.status = 'cancelled'; m.error = 'cancelled by caller'; m.finished_at = new Date().toISOString()
          setMeta(root, 'turn-force-0001', m)
          const s = JSON.parse(fs.readFileSync(path.join(root, 'relay-state.json'), 'utf8'))
          s.active_turn = { ...s.active_turn, status: 'cancelled' }
          s.turns[0] = { ...s.turns[0], status: 'cancelled' }
          writeState(root, s)
          return true
        },
        execRelay: async (args) => ({ code: 0, stdout: JSON.stringify({ status: 'OK', cancelled: true, turn_id: 'turn-force-0001' }) }),
      })
      const forcedRes = await resource2(post('/agy-panel/api/gemini/cancel', { dsh_session_id: 'session-a' }))
      assert.equal(forcedRes.status, 200)
      assert.deepEqual(await forcedRes.json(), { ok: true, cancelled: true, forced: true })
      assert.deepEqual(killed, [child.pid])
      assert.equal(store2.snapshotSession('session-a').status.state, 'idle')
    } finally {
      try { child.kill() } catch { /* ignore */ }
    }
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
})

test('non-running turns freeze leftover running tools / streaming assistant in session AND legacy snapshots', () => {
  const root = tmpRoot()
  try {
    const started = new Date(Date.now() - 4000).toISOString()
    const finished = new Date().toISOString()
    writeTurn(root, {
      turn_id: 'turn-frozen-cancelled', conversation_id: 'conv-c', dsh_session_id: 'session-c', status: 'cancelled',
      user_text: '取消轮', model: 'gemini-4-neon-high', started_at: started, finished_at: finished,
      relay_pid: 999999, response: '', error: 'cancelled by caller',
    }, [TOOL_ACTIVE, ASSIST_ACTIVE])
    writeTurn(root, {
      turn_id: 'turn-frozen-failed', conversation_id: 'conv-f', dsh_session_id: 'session-f', status: 'failed',
      user_text: '失败轮', model: 'gemini-4-neon-high', started_at: iso(1000), finished_at: iso(2000),
      relay_pid: 999999, response: '', error: 'C:\\secret\\agy timed out',
    }, [TOOL_ACTIVE, ASSIST_ACTIVE])
    writeTurn(root, {
      turn_id: 'turn-frozen-running', conversation_id: 'conv-r', dsh_session_id: 'session-r', status: 'running',
      user_text: '运行轮', model: 'gemini-4-neon-high', started_at: started, finished_at: null,
      relay_pid: process.pid, response: '', error: null,
    }, [TOOL_ACTIVE, ASSIST_ACTIVE])
    const binding = (conv, turn) => ({ conversation_id: conv, created_at: started, updated_at: started, reset_at: null, model: 'gemini-4-neon-high', last_turn_id: turn, turn_ids: [turn], previous_conversation_ids: [] })
    writeState(root, {
      version: 1, conversation_id: null,
      active_turn: { turn_id: 'turn-frozen-running', conversation_id: 'conv-r', dsh_session_id: 'session-r', status: 'running', pid: process.pid, started_at: started },
      turns: [
        { turn_id: 'turn-frozen-running', conversation_id: 'conv-r', dsh_session_id: 'session-r', status: 'running', pid: process.pid, started_at: started },
        { turn_id: 'turn-frozen-cancelled', conversation_id: 'conv-c', dsh_session_id: 'session-c', status: 'cancelled', started_at: started },
        { turn_id: 'turn-frozen-failed', conversation_id: 'conv-f', dsh_session_id: 'session-f', status: 'failed', started_at: iso(1000) },
      ],
      bindings: {
        'session-c': binding('conv-c', 'turn-frozen-cancelled'),
        'session-f': binding('conv-f', 'turn-frozen-failed'),
        'session-r': binding('conv-r', 'turn-frozen-running'),
      },
    })
    const store = createBridgeStore(root)

    const cancelled = store.snapshotSession('session-c').turns[0]
    assert.equal(cancelled.status, 'cancelled')
    const cTool = cancelled.timeline.find(i => i.kind === 'tool')
    const cAssist = cancelled.timeline.find(i => i.kind === 'assistant')
    assert.equal(cTool.state, 'cancelled')
    assert.equal(cTool.streaming, false)
    assert.equal(cAssist.streaming, false)
    assert.equal(cAssist.text, '半')
    assert.equal(cTool.args.task, 'hi')

    const failed = store.snapshotSession('session-f').turns[0]
    const fTool = failed.timeline.find(i => i.kind === 'tool')
    const fAssist = failed.timeline.find(i => i.kind === 'assistant')
    assert.equal(fTool.state, 'error')
    assert.equal(fTool.streaming, false)
    assert.equal(fAssist.streaming, false)

    const running = store.snapshotSession('session-r').turns[0]
    const rTool = running.timeline.find(i => i.kind === 'tool')
    const rAssist = running.timeline.find(i => i.kind === 'assistant')
    assert.equal(rTool.state, 'running')
    assert.equal(rTool.streaming, true)
    assert.equal(rAssist.streaming, true)
    assert.equal(store.snapshotSession('session-r').status.state, 'tool')
    // Repeated snapshots stay frozen without re-parsing (cache keeps raw norm; snapshot shape is cloned).
    assert.equal(store.snapshotSession('session-c').turns[0].timeline.find(i => i.kind === 'tool').state, 'cancelled')
    // Raw events on disk are untouched.
    const rawEvents = fs.readFileSync(path.join(root, 'turns', 'turn-frozen-cancelled', 'events.jsonl'), 'utf8')
    assert.match(rawEvents, /"state":"ACTIVE"/)

    // Legacy global snapshot (old right-pane reader) freezes the selected turn too.
    const legacy = createBridgeReader(root)
    const legacyCancelled = legacy.snapshot('turn-frozen-cancelled')
    assert.equal(legacyCancelled.current_turn.meta.status, 'cancelled')
    assert.equal(legacyCancelled.current_turn.timeline.find(i => i.kind === 'tool').state, 'cancelled')
    assert.equal(legacyCancelled.current_turn.timeline.find(i => i.kind === 'assistant').streaming, false)
    const legacyFailed = legacy.snapshot('turn-frozen-failed')
    assert.equal(legacyFailed.current_turn.timeline.find(i => i.kind === 'tool').state, 'error')
    const legacyRunning = legacy.snapshot('turn-frozen-running')
    assert.equal(legacyRunning.current_turn.timeline.find(i => i.kind === 'tool').state, 'running')
    assert.equal(legacyRunning.current_turn.timeline.find(i => i.kind === 'assistant').streaming, true)

    // Helper direct checks.
    const frozen = freezeTimeline([{ kind: 'tool', state: 'running', streaming: true }, { kind: 'assistant', streaming: true, state: 'ACTIVE', text: 'x' }], 'completed')
    assert.equal(frozen[0].state, 'error')
    assert.equal(frozen[0].streaming, false)
    assert.equal(frozen[1].streaming, false)
    const live = [{ kind: 'tool', state: 'running', streaming: true }]
    assert.equal(freezeTimeline(live, 'running'), live)
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
})

test('jobs cache: TTL covers the 2500ms idle poll and new runsDir entries are visible immediately', () => {
  const root = tmpRoot()
  try {
    writeJson(path.join(root, 'runs', 'job-a', 'meta.json'), {
      job_id: 'job-a', session_id: null, status: 'completed', created_at: iso(0), updated_at: iso(10), final_text: 'A',
    })
    let clock = 1000000
    const store = createBridgeStore(root, { now: () => clock })
    const r1 = store.snapshotSession('session-t')
    assert.equal(r1.jobs_total, 1)
    const scans1 = store.stats().jobScans
    assert.equal(scans1, 1)

    // 2600ms later the old 1500ms TTL would already have expired; the cache
    // must still serve the listing so the 2500ms idle poll does not rescan.
    clock += 2600
    const r2 = store.snapshotSession('session-t')
    assert.equal(r2.jobs_total, 1)
    assert.equal(store.stats().jobScans, scans1, 'no rescan at +2600ms when nothing changed')

    // Once the 5000ms TTL really elapses, the next call rescans.
    clock += 2401 // total elapsed 5001ms
    store.snapshotSession('session-t')
    assert.equal(store.stats().jobScans, scans1 + 1, 'rescan after the 5000ms TTL')

    // A brand new job directory changes runsDir's signature: visible on the
    // very next snapshot even though the clock is frozen.
    writeJson(path.join(root, 'runs', 'job-b', 'meta.json'), {
      job_id: 'job-b', session_id: null, status: 'completed', created_at: iso(20), updated_at: iso(30), final_text: 'B',
    })
    const scans2 = store.stats().jobScans
    const r3 = store.snapshotSession('session-t')
    assert.equal(r3.jobs_total, 2)
    assert.ok(r3.jobs.some(j => j.job_id === 'job-b'), 'new job visible on the next snapshot')
    assert.equal(store.stats().jobScans, scans2 + 1, 'runsDir signature change forces a rescan')
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
})

test('bridge store cache caps: turnCache <= 300 keeping active turn, jobCache <= 500 dropping vanished runs', () => {
  const root = tmpRoot()
  try {
    const turnIds = []
    const runningStarted = new Date(Date.now() - 5000).toISOString()
    for (let i = 0; i < 320; i++) {
      const id = 'turn-cache-' + String(i).padStart(4, '0')
      turnIds.push(id)
      const running = i === 0
      writeTurn(root, {
        turn_id: id, conversation_id: 'conv-m', dsh_session_id: 'session-m', status: running ? 'running' : 'completed',
        user_text: '问' + i, response: running ? '' : '答' + i,
        started_at: running ? runningStarted : iso(i * 1000),
        finished_at: running ? null : iso(i * 1000 + 500),
        relay_pid: running ? process.pid : 999999, error: null,
      }, [])
    }
    writeState(root, {
      version: 1, conversation_id: null,
      active_turn: { turn_id: turnIds[0], conversation_id: 'conv-m', dsh_session_id: 'session-m', status: 'running', pid: process.pid, started_at: runningStarted },
      turns: [],
      bindings: {
        'session-m': {
          conversation_id: 'conv-m', created_at: iso(0), updated_at: iso(1000), reset_at: null, model: 'gemini-4-neon-high',
          last_turn_id: turnIds[319], turn_ids: turnIds, previous_conversation_ids: [],
        },
      },
    })
    const store = createBridgeStore(root)
    const snap = store.snapshotSession('session-m')
    assert.equal(snap.turns.length, 320)
    const st = store.stats()
    assert.ok(st.turnCacheSize <= 300, 'turnCache capped at 300, got ' + st.turnCacheSize)
    assert.equal(st.turnCacheSize, 300)
    assert.ok(st.turnCacheEvictions >= 20)
    const keys = store.cacheInfo().turnKeys
    assert.equal(keys.length, 300)
    assert.ok(keys.includes(turnIds[0]), 'the active turn is never evicted')
    assert.ok(keys.includes(turnIds[319]), 'the newest turn remains cached')
    assert.equal(keys.includes(turnIds[1]), false, 'the oldest evictable entry is dropped first')

    // jobCache: 505 runs -> capped at 500; vanished runs are pruned on the next scan.
    for (let i = 0; i < 505; i++) {
      const name = 'job-cache-' + String(i).padStart(4, '0')
      writeJson(path.join(root, 'runs', name, 'meta.json'), {
        job_id: name, session_id: null, status: 'completed', created_at: iso(i * 1000), updated_at: iso(i * 1000 + 10), final_text: 'done',
      })
    }
    store.snapshotSession('session-m')
    const st2 = store.stats()
    assert.ok(st2.jobCacheSize <= 500, 'jobCache capped at 500, got ' + st2.jobCacheSize)
    assert.equal(st2.jobCacheSize, 500)
    assert.ok(st2.jobCacheEvictions >= 5)
    assert.equal(store.snapshotSession('session-m').jobs_total, 505)

    const cachedBefore = store.cacheInfo().jobKeys.slice(0, 2)
    assert.equal(cachedBefore.length, 2)
    for (const name of cachedBefore) fs.rmSync(path.join(root, 'runs', name), { recursive: true, force: true })
    const scansBefore = store.stats().jobScans
    const snapAfter = store.snapshotSession('session-m')
    assert.equal(store.stats().jobScans, scansBefore + 1, 'runsDir change forces a rescan')
    assert.equal(snapAfter.jobs_total, 503)
    const keysAfter = store.cacheInfo().jobKeys
    assert.ok(keysAfter.length <= 500)
    for (const name of cachedBefore) assert.equal(keysAfter.includes(name), false, 'vanished job key pruned: ' + name)
    for (const name of keysAfter) assert.ok(fs.existsSync(path.join(root, 'runs', name)), 'only existing runs stay cached')
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
})

test('POST cancel: missing turn directory -> 500 CANCEL_FAILED; still running after kill/finalize busy -> 503 CANCEL_PENDING', async () => {
  const root = tmpRoot()
  const started = new Date(Date.now() - 3000).toISOString()
  try {
    // (a) active_turn points at a running turn whose directory/meta does not exist.
    writeState(root, {
      version: 1, conversation_id: null,
      active_turn: { turn_id: 'turn-ghost-0001', dsh_session_id: 'session-ghost', status: 'running', pid: process.pid, started_at: started },
      turns: [{ turn_id: 'turn-ghost-0001', status: 'running', pid: process.pid, started_at: started }],
      bindings: {},
    })
    const store = createBridgeStore(root)
    const execCalls = []
    const resource = createResource(store, SERVER, {
      pollMs: 15, cancelWaitMs: 60, cancelGraceMs: 60,
      killPid: async () => true,
      execRelay: async (args) => { execCalls.push(args); return { code: 2, stdout: JSON.stringify({ status: 'ERROR', code: 'busy', error: 'another agy turn is running' }) } },
    })
    const missing = await resource(post('/agy-panel/api/gemini/cancel', { dsh_session_id: 'session-ghost' }))
    assert.equal(missing.status, 500)
    assert.equal((await missing.json()).code, 'CANCEL_FAILED')
    assert.equal(fs.existsSync(path.join(root, 'turns', 'turn-ghost-0001')), false, 'Host must not create a missing turn directory')
    assert.equal(execCalls.length, 0)

    // (b) genuinely running turn with a live relay pid; killPid has no effect
    // and --finalize-cancel stays busy, so the turn is still running afterwards.
    const turnDir = writeTurn(root, {
      turn_id: 'turn-pending-0001', conversation_id: 'conv-p', dsh_session_id: 'session-a', status: 'running',
      user_text: '停不下来', model: 'gemini-4-neon-high', started_at: started, finished_at: null, relay_pid: process.pid, response: '', error: null,
    }, [])
    writeState(root, {
      version: 1, conversation_id: null,
      active_turn: { turn_id: 'turn-pending-0001', dsh_session_id: 'session-a', status: 'running', pid: process.pid, started_at: started },
      turns: [{ turn_id: 'turn-pending-0001', dsh_session_id: 'session-a', status: 'running', pid: process.pid, started_at: started }],
      bindings: {},
    })
    const killed = []
    const store2 = createBridgeStore(root)
    const resource2 = createResource(store2, SERVER, {
      pollMs: 15, cancelWaitMs: 60, cancelGraceMs: 60,
      killPid: async (pid) => { killed.push(pid); return true },
      execRelay: async (args) => { execCalls.push(args); return { code: 2, stdout: JSON.stringify({ status: 'ERROR', code: 'busy', error: 'another agy turn is running' }) } },
    })
    const pending = await resource2(post('/agy-panel/api/gemini/cancel', { dsh_session_id: 'session-a' }))
    assert.equal(pending.status, 503)
    assert.deepEqual(await pending.json(), { ok: false, code: 'CANCEL_PENDING', message: '停止请求已发送，但 Gemini 尚未结束，请稍后再试。' })
    assert.deepEqual(killed, [process.pid])
    assert.equal(fs.existsSync(path.join(turnDir, 'cancel.flag')), true, 'cancel.flag was still written into the existing turn dir')
    assert.deepEqual(execCalls, [['--finalize-cancel', 'turn-pending-0001']])
    const metaAfter = JSON.parse(fs.readFileSync(path.join(turnDir, 'meta.json'), 'utf8'))
    assert.equal(metaAfter.status, 'running')
    assert.equal(store2.turnStatus('turn-pending-0001').status, 'running')
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
})

test('bindings_summary: only bound sessions, excerpt rules, running/active session, no stderr/path leak', async () => {
  const root = tmpRoot()
  try {
    const started = new Date(Date.now() - 5000).toISOString()
    const longText = 'a'.repeat(120)
    writeTurn(root, { turn_id: 'turn-a-1', conversation_id: 'conv-a', dsh_session_id: 'session-a', status: 'completed', user_text: 'A 旧问题', response: '旧回答', started_at: iso(0), finished_at: iso(1000) }, [])
    writeTurn(root, { turn_id: 'turn-a-2', conversation_id: 'conv-a', dsh_session_id: 'session-a', status: 'completed', user_text: 'A 最后提问', response: '第一行\n  第二行\t第三行', started_at: iso(2000), finished_at: iso(3000) }, [])
    writeTurn(root, { turn_id: 'turn-e-1', conversation_id: null, dsh_session_id: 'session-e', status: 'completed', user_text: '只有用户原文\n要有空格  压缩', response: '', error: 'C:\\secret\\stderr.log SECRET_STDERR', stderr: 'SECRET_STDERR', started_at: iso(4000), finished_at: iso(5000) }, [])
    writeTurn(root, { turn_id: 'turn-long-1', conversation_id: 'conv-long', dsh_session_id: 'session-long', status: 'completed', user_text: '长回答', response: longText, started_at: iso(6000), finished_at: iso(7000) }, [])
    writeTurn(root, { turn_id: 'turn-r-old', conversation_id: 'conv-r', dsh_session_id: 'session-r', status: 'completed', user_text: 'R 旧问题', response: 'R 旧回答', started_at: iso(8000), finished_at: iso(9000) }, [])
    writeTurn(root, { turn_id: 'turn-r-run', conversation_id: 'conv-r', dsh_session_id: 'session-r', status: 'running', user_text: 'R 正在跑', response: '', started_at: started, finished_at: null, relay_pid: process.pid, model: 'gemini-4-neon-xhigh' }, [])
    writeState(root, {
      version: 1, conversation_id: null,
      active_turn: { turn_id: 'turn-r-run', conversation_id: 'conv-r', dsh_session_id: 'session-r', status: 'running', pid: process.pid, started_at: started, model: 'gemini-4-neon-xhigh' },
      turns: [],
      bindings: {
        'session-a': { conversation_id: 'conv-a', created_at: iso(0), updated_at: iso(3000), reset_at: null, model: 'gemini-4-neon-high', last_turn_id: 'turn-a-2', turn_ids: ['turn-a-1', 'turn-a-2'], previous_conversation_ids: [] },
        'session-c': { conversation_id: 'conv-c', created_at: iso(0), updated_at: iso(10), reset_at: null, model: 'gemini-4-neon-low', last_turn_id: null, turn_ids: [], previous_conversation_ids: [] },
        'session-b-reset': { conversation_id: null, created_at: iso(0), updated_at: iso(20), reset_at: iso(20), model: 'gemini-4-neon-high', last_turn_id: null, turn_ids: [], previous_conversation_ids: ['conv-b-old'] },
        'session-e': { conversation_id: null, created_at: iso(0), updated_at: iso(5000), reset_at: null, model: null, last_turn_id: 'turn-e-1', turn_ids: ['turn-e-1'], previous_conversation_ids: [] },
        'session-long': { conversation_id: 'conv-long', created_at: iso(0), updated_at: iso(7000), reset_at: null, model: 'gemini-4-neon-high', last_turn_id: 'turn-missing-not-in-turn-ids', turn_ids: ['turn-long-1'], previous_conversation_ids: [] },
        'session-r': { conversation_id: 'conv-r', created_at: iso(0), updated_at: iso(9000), reset_at: null, model: 'gemini-4-neon-high', last_turn_id: 'turn-r-run', turn_ids: ['turn-r-old', 'turn-r-run'], previous_conversation_ids: [] },
      },
    })
    const store = createBridgeStore(root)
    const summary = store.bindingsSummary()
    assert.ok(!Number.isNaN(Date.parse(summary.generated_at)), 'generated_at is an ISO timestamp')
    assert.equal(summary.active_session_id, 'session-r')
    assert.deepEqual(Object.keys(summary.bindings).sort(), ['session-a', 'session-c', 'session-e', 'session-long', 'session-r'])
    assert.equal('session-b-reset' in summary.bindings, false, 'reset binding (conv null + turn_ids []) is not listed')
    assert.equal('session-unknown' in summary.bindings, false)

    const a = summary.bindings['session-a']
    assert.equal(a.bound, true)
    assert.equal(a.conversation_id, 'conv-a')
    assert.equal(a.model, 'gemini-4-neon-high')
    assert.equal(a.updated_at, iso(3000))
    assert.equal(a.last_turn_id, 'turn-a-2')
    assert.equal(a.excerpt, '第一行 第二行 第三行')
    assert.equal(a.running, false)
    assert.equal(a.active_turn_id, null)

    const c = summary.bindings['session-c']
    assert.equal(c.bound, true)
    assert.equal(c.conversation_id, 'conv-c')
    assert.equal(c.last_turn_id, null)
    assert.equal(c.excerpt, '', 'conversation_id without any turn => empty excerpt')
    assert.equal(c.running, false)

    const e = summary.bindings['session-e']
    assert.equal(e.conversation_id, null)
    assert.equal(e.excerpt, '只有用户原文 要有空格 压缩', 'user_text fallback collapses whitespace')
    assert.equal(e.bound, true)

    const long = summary.bindings['session-long']
    assert.equal(long.excerpt.length, 80)
    assert.equal(long.excerpt, 'a'.repeat(80))
    // last_turn_id not in turn_ids -> excerpt falls back to the last turn_ids entry.
    assert.equal(long.last_turn_id, 'turn-missing-not-in-turn-ids')

    const r = summary.bindings['session-r']
    assert.equal(r.running, true)
    assert.equal(r.active_turn_id, 'turn-r-run')
    assert.equal(r.excerpt, 'R 正在跑', 'empty response falls back to user_text')
    for (const other of ['session-a', 'session-c', 'session-e', 'session-long']) {
      assert.equal(summary.bindings[other].running, false)
      assert.equal(summary.bindings[other].active_turn_id, null)
    }

    const raw = JSON.stringify(summary)
    assert.equal(raw.includes('SECRET'), false)
    assert.equal(raw.includes('stderr'), false)
    assert.equal(raw.includes(root), false)
    assert.equal(raw.includes('C:\\\\secret'), false)

    // Route: GET only (same checkRequest guard as snapshot).
    const resource = createResource(store, SERVER, {})
    const res = await resource(get('/agy-panel/api/bindings_summary'))
    assert.equal(res.status, 200)
    const body = await res.json()
    assert.equal(body.ok, true)
    assert.ok(!Number.isNaN(Date.parse(body.generated_at)))
    assert.equal(body.active_session_id, 'session-r')
    assert.deepEqual(body.bindings, summary.bindings)
    assert.equal((await resource(get('/agy-panel/api/bindings_summary', { host: 'evil.example:52733' }))).status, 403)
    assert.equal((await resource(get('/agy-panel/api/bindings_summary', { origin: 'http://evil.example' }))).status, 403)
    assert.equal((await resource(get('/agy-panel/api/bindings_summary', { 'sec-fetch-site': 'cross-site' }))).status, 403)
    assert.equal((await resource(post('/agy-panel/api/bindings_summary', {}))).status, 404)
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
})
