// End-to-end (no real agy): Host routes -> real relay.py -> fake agy CLI.
// Uses a temporary bridge dir + fake agy wrapper; consumes no Gemini quota and
// never touches the real bridge state.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createBridgeStore, createResource, DEFAULT_RELAY_PATH } from '../host.js'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const FAKE_AGY = path.join(HERE, 'fake-agy.py')
const PYTHON = process.env.DSH_GEMINI_PYTHON || 'python'
const PORT = 52737
const HOST = `127.0.0.1:${PORT}`
const ORIGIN = `http://${HOST}`
const SERVER = { getPort: () => PORT, getProtocol: () => 'http:' }

function post(sub, body) {
  const text = JSON.stringify(body)
  return { method: 'POST', url: 'http://x' + sub, headers: new Headers({ host: HOST, origin: ORIGIN, 'content-type': 'application/json' }), async text() { return text } }
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

test('E2E: employee-center send -> thread -> tool status -> cancel -> resend -> new -> isolation -> sanitized failure', { timeout: 60000 }, async () => {
  assert.ok(fs.existsSync(FAKE_AGY), 'fake agy fixture exists')
  const rootBridge = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-ec-e2e-bridge-'))
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-ec-e2e-work-'))
  const tempHome = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-ec-e2e-home-'))
  // cmd.exe cannot carry the workspace's non-ASCII path in a batch wrapper;
  // copy the fixture + wrapper into the ASCII temp directory.
  const fakeCopy = path.join(rootBridge, 'fake_agy.py')
  fs.copyFileSync(FAKE_AGY, fakeCopy)
  const fakeCmd = path.join(rootBridge, 'fake_agy.cmd')
  fs.writeFileSync(fakeCmd, '@echo off\r\n"' + PYTHON + '" "' + fakeCopy + '" %*\r\n', 'ascii')
  fs.writeFileSync(path.join(rootBridge, 'relay-state.json'), JSON.stringify({
    version: 1, conversation_id: 'legacy-sentinel', active_turn: null, turns: [], bindings: {},
  }), 'utf8')
  const legacyConv = path.join(HERE, '..', 'bridge', 'agy-conversation.json')
  const legacyLast = path.join(HERE, '..', 'bridge', 'last-agy.json')
  const legacyBefore = [legacyConv, legacyLast].map(p => fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null)
  const saved = {}
  for (const k of ['DSH_AGY_CLI', 'DSH_AGY_BRIDGE_DIR', 'DSH_GEMINI_PYTHON']) saved[k] = process.env[k]
  process.env.DSH_AGY_CLI = fakeCmd
  process.env.DSH_AGY_BRIDGE_DIR = rootBridge
  process.env.DSH_GEMINI_PYTHON = PYTHON
  const store = createBridgeStore(rootBridge)
  const resource = createResource(store, SERVER, {
    relayPath: DEFAULT_RELAY_PATH,
    resolveSession: async (sid) => ({ id: sid, cwd: workDir }),
    describeSession: async (sid) => ({ title: '会话 ' + sid, cwd: workDir }),
  })
  const snap = async (sid) => {
    const res = await resource({ method: 'GET', url: 'http://x/agy-panel/api/snapshot?dsh_session_id=' + encodeURIComponent(sid), headers: new Headers({ host: HOST }) })
    assert.equal(res.status, 200)
    const j = await res.json()
    assert.equal(j.ok, true)
    return j
  }
  const waitFor = async (sid, pred, what, timeoutMs = 15000) => {
    const start = Date.now()
    let last = null
    while (Date.now() - start < timeoutMs) {
      last = await snap(sid)
      if (pred(last)) return last
      await sleep(100)
    }
    throw new Error('timeout waiting for ' + what + ': ' + JSON.stringify({ status: last && last.status, turns: last && last.turns.map(t => ({ status: t.status, resp: t.response.slice(0, 30), err: t.error })) }))
  }
  try {
    // 1) first send
    const s1 = await resource(post('/agy-panel/api/gemini/send', { dsh_session_id: 'session-e2e-a', text: '你好一' }))
    assert.equal(s1.status, 200)
    assert.deepEqual(await s1.json(), { ok: true, accepted: true })
    let a = await waitFor('session-e2e-a', j => j.turns.length === 1 && j.turns[0].status === 'completed', 'first reply')
    const conv1 = a.binding.conversation_id
    assert.match(conv1, /^agy-fake-/)
    assert.equal(a.turns[0].source, 'employee-center')
    assert.equal(a.turns[0].user_text, '你好一')
    assert.match(a.turns[0].response, /^FAKE\[/)
    assert.equal(a.turns[0].conversation_id, conv1)
    assert.equal(a.status.state, 'idle')
    assert.equal(a.status.model, 'gemini-4-neon-high')
    assert.equal(a.session.cwd, workDir)
    assert.equal(a.session.title, '会话 session-e2e-a')
    assert.equal(a.active_turn, null)
    assert.equal(a.binding.turn_ids.length, 1)

    // 2) second turn continues the same agy conversation
    const s2 = await resource(post('/agy-panel/api/gemini/send', { dsh_session_id: 'session-e2e-a', text: '第二轮', model: 'gemini-4-neon-medium' }))
    assert.equal(s2.status, 200)
    a = await waitFor('session-e2e-a', j => j.turns.length === 2 && j.turns[1].status === 'completed', 'second reply')
    assert.equal(a.turns[1].conversation_id, conv1)
    assert.equal(a.binding.conversation_id, conv1)
    assert.equal(a.binding.model, 'gemini-4-neon-medium')
    assert.equal(a.turns[1].user_text, '第二轮')
    assert.deepEqual(a.binding.turn_ids, [a.turns[0].turn_id, a.turns[1].turn_id])

    // 3) slow tool turn: snapshot shows running + tool status; another session is rejected as busy
    const s3 = await resource(post('/agy-panel/api/gemini/send', { dsh_session_id: 'session-e2e-a', text: 'SLOW 慢任务' }))
    assert.equal(s3.status, 200)
    a = await waitFor('session-e2e-a', j => j.turns.length === 3 && j.turns[2].status === 'running' && j.status.state === 'tool', 'tool running')
    assert.equal(a.status.detail, 'agy-dsh · dsh_run')
    assert.equal(a.active_turn.dsh_session_id, 'session-e2e-a')
    assert.ok(a.turns[2].timeline.some(it => it.kind === 'tool' && it.state === 'running'))
    const busyB = await resource(post('/agy-panel/api/gemini/send', { dsh_session_id: 'session-e2e-b', text: 'B 插队' }))
    assert.equal(busyB.status, 409)
    assert.equal((await busyB.json()).code, 'RELAY_BUSY')
    await sleep(900) // let fake agy finish its tool step and start streaming text
    a = await snap('session-e2e-a')
    assert.ok(['thinking', 'tool'].includes(a.status.state))
    // B snapshot stays clean (no A output leak), B has no binding/turns.
    const bEmpty = await snap('session-e2e-b')
    assert.deepEqual(bEmpty.turns, [])
    assert.equal(bEmpty.binding, null)
    assert.equal(JSON.stringify(bEmpty).includes('慢任务'), false)

    // 4) cooperative cancel via Host -> cancel.flag -> relay kills agy -> cancelled + lock released
    const t0 = Date.now()
    const cancelRes = await resource(post('/agy-panel/api/gemini/cancel', { dsh_session_id: 'session-e2e-b' }))
    assert.equal(cancelRes.status, 409)
    assert.equal((await cancelRes.json()).code, 'NOT_OWNER')
    const c1 = await resource(post('/agy-panel/api/gemini/cancel', { dsh_session_id: 'session-e2e-a' }))
    assert.equal(c1.status, 200)
    const cj = await c1.json()
    assert.equal(cj.ok, true)
    assert.equal(cj.cancelled, true)
    const cancelMs = Date.now() - t0
    assert.ok(cancelMs < 5000, 'cancel should complete promptly, took ' + cancelMs + 'ms')
    a = await snap('session-e2e-a')
    const cancelledTurn = a.turns.find(t => t.turn_id === a.turns[2].turn_id)
    assert.equal(cancelledTurn.status, 'cancelled')
    assert.equal(cancelledTurn.error, '已停止')
    assert.equal(a.active_turn, null)
    assert.equal(fs.existsSync(path.join(rootBridge, 'relay.lock')), false, 'lock removed after cancel')
    const cmeta = JSON.parse(fs.readFileSync(path.join(rootBridge, 'turns', cancelledTurn.turn_id, 'meta.json'), 'utf8'))
    assert.equal(cmeta.status, 'cancelled')
    assert.equal(cmeta.error, 'cancelled by caller')

    // 5) immediate resend after cancel: no stale lock
    const s4 = await resource(post('/agy-panel/api/gemini/send', { dsh_session_id: 'session-e2e-a', text: '取消后重发' }))
    assert.equal(s4.status, 200)
    a = await waitFor('session-e2e-a', j => j.turns.length === 4 && j.turns[3].status === 'completed', 'resend after cancel')
    assert.equal(a.turns[3].conversation_id, conv1)
    assert.match(a.turns[3].response, /^FAKE\[/)

    // 6) new conversation resets binding/turn_ids; next send creates a new agy conversation
    const nres = await resource(post('/agy-panel/api/gemini/new', { dsh_session_id: 'session-e2e-a' }))
    assert.equal(nres.status, 200)
    assert.deepEqual(await nres.json(), { ok: true, reset: true })
    a = await snap('session-e2e-a')
    assert.deepEqual(a.turns, [])
    assert.equal(a.binding.conversation_id, null)
    assert.ok(a.binding.reset_at)
    assert.ok(a.binding.previous_conversation_ids.includes(conv1))
    assert.equal(a.status.state, 'idle')
    const s5 = await resource(post('/agy-panel/api/gemini/send', { dsh_session_id: 'session-e2e-a', text: '新对话第一问' }))
    assert.equal(s5.status, 200)
    a = await waitFor('session-e2e-a', j => j.turns.length === 1 && j.turns[0].status === 'completed', 'new conversation reply')
    const conv2 = a.binding.conversation_id
    assert.notEqual(conv2, conv1)
    assert.equal(a.binding.turn_ids.length, 1)
    assert.deepEqual(a.binding.previous_conversation_ids, [conv1])
    assert.equal(a.turns[0].conversation_id, conv2)
    assert.equal(a.turns[0].user_text, '新对话第一问')

    // 7) session B gets its own binding; A thread does not contain B
    const sb = await resource(post('/agy-panel/api/gemini/send', { dsh_session_id: 'session-e2e-b', text: 'B 的独立问题' }))
    assert.equal(sb.status, 200)
    const b = await waitFor('session-e2e-b', j => j.turns.length === 1 && j.turns[0].status === 'completed', 'B reply')
    assert.notEqual(b.binding.conversation_id, conv2)
    assert.notEqual(b.binding.conversation_id, conv1)
    assert.equal(b.turns[0].user_text, 'B 的独立问题')
    const aAgain = await snap('session-e2e-a')
    assert.equal(aAgain.turns.length, 1)
    assert.equal(JSON.stringify(aAgain).includes('B 的独立问题'), false)

    // 8) failed turn: raw fake error (path/token) is sanitized end to end
    const sf = await resource(post('/agy-panel/api/gemini/send', { dsh_session_id: 'session-e2e-b', text: 'FAIL 触发失败' }))
    // A fast agy-side failure may exit inside the Host grace window: the Host
    // then answers a controlled RELAY_FAILED while the failed turn is still
    // recorded in the thread (and sanitized).
    if (sf.status !== 200) {
      assert.equal(sf.status, 500)
      assert.equal((await sf.json()).code, 'RELAY_FAILED')
    }
    const bf = await waitFor('session-e2e-b', j => j.turns.length === 2 && j.turns[1].status !== 'running', 'failed reply')
    assert.equal(bf.turns[1].status, 'failed')
    assert.equal(bf.turns[1].error, 'Gemini 调用失败，请稍后重试')
    assert.equal(bf.status.state, 'failed')
    assert.equal(bf.status.detail, 'Gemini 调用失败，请稍后重试')
    assert.equal(JSON.stringify(bf).includes('secret'), false)
    assert.equal(JSON.stringify(bf).includes('token=abc'), false)
    // next turn still works after a failure (lock released)
    const sb2 = await resource(post('/agy-panel/api/gemini/send', { dsh_session_id: 'session-e2e-b', text: '失败后重试' }))
    assert.equal(sb2.status, 200)
    const b2 = await waitFor('session-e2e-b', j => j.turns.length === 3 && j.turns[2].status === 'completed', 'retry after failure')
    assert.equal(b2.turns[2].conversation_id, b.binding.conversation_id)

    // 9) legacy files untouched and caller path never wrote global conversation_id
    const state = JSON.parse(fs.readFileSync(path.join(rootBridge, 'relay-state.json'), 'utf8'))
    assert.equal(state.conversation_id, 'legacy-sentinel')
    assert.ok(state.bindings['session-e2e-a'])
    assert.ok(state.bindings['session-e2e-b'])
    const legacyAfter = [legacyConv, legacyLast].map(p => fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null)
    assert.deepEqual(legacyAfter, legacyBefore, 'legacy conversation files untouched by caller turns')
  } finally {
    try { await resource(post('/agy-panel/api/gemini/cancel', {})) } catch { /* no active turn */ }
    await sleep(300)
    for (const k of Object.keys(saved)) {
      if (saved[k] === undefined) delete process.env[k]
      else process.env[k] = saved[k]
    }
    for (const dir of [rootBridge, workDir, tempHome]) {
      try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }) } catch { /* temp cleanup is best effort */ }
    }
  }
})
