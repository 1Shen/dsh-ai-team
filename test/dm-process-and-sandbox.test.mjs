import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { openDb, session } from '../gateway/db.mjs'
import { geminiDm } from '../gateway/gemini-dm.mjs'
import { adoptGeminiSession, groupGemini } from '../gateway/server.mjs'
import { createCodexPanelHost, createCodexPanelResource } from '../gateway/codex-panel.mjs'
import { buildExecArgs } from '../gateway/adapters/codex-adapter.mjs'
import { createGroupStore } from '../gateway/repo-rooms.mjs'
import { deriveRoomId } from '../gateway/routing.mjs'
import { createGroupResource } from '../gateway/routes-group.mjs'
import { normalize } from '../gateway/normalize.mjs'

function makeReq(method, urlPath, body = null) {
  const init = {
    method,
    headers: {
      host: '127.0.0.1:47820',
      'x-dsh-employee-center': '1',
      ...(method === 'POST' ? { 'content-type': 'application/json' } : {}),
    },
  }
  if (body !== null) init.body = JSON.stringify(body)
  return new Request('http://127.0.0.1:47820/agy-panel' + urlPath, init)
}

test('groupGemini streams live group tool/thought/text progress to Gemini DM snapshot without polluting private turns', async () => {
  const db = openDb(':memory:')
  try {
    let releaseCall
    const callGate = new Promise((r) => { releaseCall = r })
    const fakeAgy = {
      async call(opts) {
        opts.onEvent?.({ type: 'thought_delta', text: '先检查代码路径' })
        opts.onEvent?.({ type: 'tool_call', callId: 'c1', name: 'read_file' })
        await callGate
        opts.onEvent?.({ type: 'tool_result', callId: 'c1', name: 'read_file', ok: true, summary: 'ok' })
        opts.onEvent?.({ type: 'text_delta', text: '已完成排查。' })
        return { text: '已完成排查。', sessionId: 'gem-s1', usage: { total_tokens: 120 } }
      },
      cancel() {},
      reset() {},
    }
    const dm = geminiDm({
      db, agy: fakeAgy,
      resolve: async (id) => ({ id, cwd: process.cwd(), title: '测试房' }),
      prefix: () => '',
      cooldown: null,
      complete: () => {},
      assets: async () => new Response('ok'),
    })
    const wrapped = groupGemini(fakeAgy, dm)
    const pending = wrapped.call({ callerKey: 'sess-anchor-1', roomId: 'r-test1', cwd: process.cwd(), prompt: '排查问题', model: 'gemini-4-neon-high' })
    await new Promise((r) => setTimeout(r, 15))

    const midRes = await dm.route(makeReq('GET', '/api/gemini/snapshot?dsh_session_id=sess-anchor-1'))
    const mid = await midRes.json()
    assert.equal(mid.ok, true)
    assert.equal(mid.turns.length, 0, 'private DM turns stay isolated')
    assert.equal(mid.group_running, true)
    assert.equal(mid.status.state, 'thinking')
    assert.equal(mid.active_group_turn.status, 'running')
    assert.equal(mid.active_group_turn.thinkingText, '先检查代码路径')
    assert.equal(mid.active_group_turn.timeline.length, 1)
    assert.equal(mid.active_group_turn.timeline[0].state, 'running')
    assert.equal(mid.active_group_turn.timeline[0].display_name, 'read_file')

    releaseCall()
    await pending

    const endRes = await dm.route(makeReq('GET', '/api/gemini/snapshot?dsh_session_id=sess-anchor-1'))
    const end = await endRes.json()
    assert.equal(end.group_running, false)
    assert.equal(end.active_group_turn, null)
    assert.equal(end.group_conversation_id, 'gem-s1')
    assert.equal(end.binding?.conversation_id, 'gem-s1')
    assert.equal(end.group_turns[0].usage.total_tokens, 120)
    assert.equal(end.group_turns.length, 1)
    assert.equal(end.group_turns[0].status, 'completed')
    assert.equal(end.group_turns[0].response, '已完成排查。')
    assert.equal(end.group_turns[0].timeline[0].state, 'done')
  } finally {
    db.close()
  }
})

test('codexPanel streams live group events to snapshot and exposes /api/codex/prefs with stale-binding reset', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'codex-prefs-'))
  try {
    const startCalls = []
    const host = createCodexPanelHost({
      bridgeDir: dir,
      resolveCwdForSession: async () => dir,
      getCodexStatus: async () => ({ ok: true, available: true, logged_in: true }),
      startCodexJob: async (opts) => {
        startCalls.push(opts)
        opts.onEvent?.({ type: 'item.completed', item: { type: 'reasoning', text: '检查沙箱设置' } })
        opts.onEvent?.({ type: 'item.started', item: { id: 'cmd1', type: 'command_execution', command: 'git status' } })
        opts.onEvent?.({ type: 'item.completed', item: { id: 'cmd1', type: 'command_execution', command: 'git status', status: 'completed', aggregated_output: 'clean' } })
        return { job_id: 'job-' + startCalls.length, status: 'running' }
      },
      waitCodexJob: async () => ({ status: 'completed', final_text: '完成', session_id: 'thr-' + startCalls.length, usage: { input_tokens: 10, output_tokens: 5 } }),
      cancelCodexJob: async () => ({ cancelled: true }),
      pollSliceMs: 10,
    })
    const resource = createCodexPanelResource({ host, server: { getPort: () => 47820, getProtocol: () => 'http:' } })

    // 1. Live group turn process appears in snapshot.group_turns + active_group_turn
    const tid = host.beginGroupTurn('sess-codex-1', { group_id: 'r-1', run_id: 'run-1', user_text: '执行检查', sandbox: 'workspace-write' })
    host.pushGroupEvent('sess-codex-1', tid, { type: 'item.completed', item: { type: 'reasoning', text: '正在定位' } })
    host.pushGroupEvent('sess-codex-1', tid, { type: 'item.started', item: { id: 'k1', type: 'command_execution', command: 'npm run build' } })
    const snapMid = await host.snapshot('sess-codex-1')
    assert.equal(snapMid.running, true)
    assert.equal(snapMid.active_group_turn.id, tid)
    assert.equal(snapMid.group_turns.length, 1)
    assert.equal(snapMid.active_group_turn.thinkingText, '正在定位')
    assert.equal(snapMid.active_group_turn.timeline[0].display_name, 'npm run build')
    assert.equal(snapMid.active_group_turn.timeline[0].state, 'running')
    host.pushGroupEvent('sess-codex-1', tid, { type: 'item.completed', item: { id: 'k1', type: 'command_execution', command: 'npm run build', status: 'completed', aggregated_output: 'built' } })
    host.finishGroupTurn('sess-codex-1', tid, { status: 'completed', text: '构建成功', sessionId: 'thr-ro', sandbox: 'read-only' })

    // 2. Switching sandbox via POST /api/codex/prefs resets the mismatched read-only binding immediately
    const badRes = await resource(makeReq('POST', '/api/codex/prefs', { dsh_session_id: 'sess-codex-1', sandbox: 'invalid' }))
    assert.equal(badRes.status, 400)

    const okRes = await resource(makeReq('POST', '/api/codex/prefs', { dsh_session_id: 'sess-codex-1', sandbox: 'danger-full-access' }))
    assert.equal(okRes.status, 200)
    const okBody = await okRes.json()
    assert.equal(okBody.ok, true)
    assert.equal(okBody.sandbox, 'danger-full-access')
    assert.equal(okBody.reset_session, true)
    assert.equal(host.getBinding('sess-codex-1'), null)

    // 3. Subsequent DM send uses danger-full-access and captures live timeline
    await host.send({ dsh_session_id: 'sess-codex-1', text: '继续执行' })
    await new Promise((r) => setTimeout(r, 40))
    assert.equal(startCalls[0].sandbox, 'danger-full-access')
    assert.equal(startCalls[0].session_id, null)
    const snapEnd = await host.snapshot('sess-codex-1')
    const dmTurn = snapEnd.turns.find((x) => x.source !== 'group')
    assert.equal(dmTurn.status, 'completed')
    assert.equal(dmTurn.timeline[0].display_name, 'git status')
    assert.equal(dmTurn.timeline[0].state, 'done')
    assert.equal(dmTurn.thinkingText, '检查沙箱设置')
    await host.dispose()
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('buildExecArgs defaults new exec to danger-full-access and bypasses sandbox for both new and resume', () => {
  const fresh = buildExecArgs({ cwd: 'C:\\tmp' }, 'C:\\tmp\\out.txt')
  assert.ok(fresh.includes('--dangerously-bypass-approvals-and-sandbox'))

  const ws = buildExecArgs({ cwd: 'C:\\tmp', sandbox: 'workspace-write' }, 'C:\\tmp\\out.txt')
  assert.ok(ws.includes('-s'))
  assert.equal(ws[ws.indexOf('-s') + 1], 'workspace-write')

  const fullResume = buildExecArgs({ session_id: 'thr_1', sandbox: 'danger-full-access' }, 'C:\\tmp\\out.txt')
  assert.ok(fullResume.includes('--dangerously-bypass-approvals-and-sandbox'))
})

test('group update defaults codexSandbox to danger-full-access and triggers panel sandbox sync', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'group-sandbox-'))
  try {
    const store = createGroupStore(dir, { layout: 'rooms' })
    const roomId = deriveRoomId('anchor-sb1')
    const meta = store.ensureNativeRoom({ roomId, anchorSessionId: 'anchor-sb1', cwd: dir, title: '测试房' })
    assert.equal(meta.codexSandbox, 'danger-full-access')
    const synced = []
    const resource = createGroupResource({
      store,
      runner: {},
      server: { getPort: () => 47820, getProtocol: () => 'http:' },
      onCodexSandboxChange: async (anchor, sandbox) => { synced.push({ anchor, sandbox }) },
    })
    const res = await resource(makeReq('POST', '/api/group/update', { group_id: roomId, codexSandbox: 'workspace-write' }))
    assert.equal(res.status, 200)
    const json = await res.json()
    assert.equal(json.group.codexSandbox, 'workspace-write')
    assert.deepEqual(synced, [{ anchor: 'anchor-sb1', sandbox: 'workspace-write' }])
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('geminiDm persists groupTurns across restart, recovers running turns, backfills group history and normalizes thinking', async () => {
  const db = openDb(':memory:')
  try {
    assert.deepEqual(normalize({ type: 'thinking', text: '分析中' }, 'gemini'), [{ type: 'thought_delta', text: '分析中', memberId: 'gemini' }])
    const mk = (loadGroupHistory = null, loadGroupSessionId = null) => geminiDm({
      db,
      agy: { call: async () => ({ text: 'ok' }), cancel() {}, reset() {} },
      resolve: async (id) => ({ id, cwd: process.cwd(), title: '测试房' }),
      prefix: () => '',
      cooldown: null,
      complete: () => {},
      assets: async () => new Response('ok'),
      loadGroupHistory, loadGroupSessionId,
    })
    const dm1 = mk()
    const tid1 = dm1.beginGroupTurn('sess-persist-1', { roomId: 'r-p1', runId: 'run-1', userText: '第一问' })
    dm1.finishGroupTurn('sess-persist-1', tid1, { status: 'completed', text: '第一答', sessionId:'old' })
    dm1.beginGroupTurn('sess-persist-1', { roomId: 'r-p1', runId: 'run-2', userText: '中断问' })

    // Simulate restart with same SQLite db + historical group message backfill
    const dm2 = mk(() => [{run_id:'run-1',usage:{inputTokens:17}}, {
      turn_id: 'gh-old-1', source: 'group', group_id: 'r-p1', run_id: 'run-old',
      user_text: '历史问题', response: '历史回复', thinkingText: '历史思考',
      timeline: [], status: 'completed', started_at: '2026-12-28T01:00:00.000Z', finished_at: '2026-12-28T01:00:01.000Z',
    }], () => 'from-sql')
    const res = await dm2.route(makeReq('GET', '/api/snapshot?dsh_session_id=sess-persist-1'))
    const snap = await res.json()
    assert.equal(snap.ok, true)
    assert.equal(snap.turns.length, 0, 'private turns remain clean')
    assert.equal(snap.group_turns.length, 3)
    assert.equal(snap.group_turns[0].response, '历史回复')
    assert.equal(snap.group_conversation_id, 'from-sql')
    assert.equal(snap.binding?.conversation_id, 'from-sql')
    assert.equal(snap.group_turns[1].usage.inputTokens,17)
    assert.equal(snap.group_turns[1].response, '第一答')
    assert.equal(snap.group_turns[2].status, 'failed', 'interrupted running turn recovered on restart')
  } finally {
    db.close()
  }
})

test('Gemini group and DM share one unified callerKey, enforce mutual exclusion and seamlessly adopt legacy group sessions', async () => {
  const db = openDb(':memory:')
  try {
    // Seed a legacy pre-unification group session in SQLite
    session(db, 'group:r-unified:gemini', 'gemini', 'r-unified:group', 'conv-legacy-ops', { cwd: process.cwd(), model: 'gemini-4-neon-high' }, true)

    const calls = []
    let cancelledKeys = []
    let releaseGroup
    const groupGate = new Promise((r) => { releaseGroup = r })
    const fakeAgy = {
      async call(opts) {
        calls.push({ callerKey: opts.callerKey, prefix: opts.prefix, prompt: opts.prompt })
        if (calls.length === 1) await groupGate
        const row = db.prepare('SELECT external_session_id FROM sessions WHERE key=?').get(opts.callerKey)
        return { text: 'reply-' + calls.length, sessionId: row?.external_session_id || 'conv-new', usage: { total_tokens: 50 } }
      },
      cancel(key) { cancelledKeys.push(key) },
      reset(key) { db.prepare('DELETE FROM sessions WHERE key=?').run(key) },
    }
    const adopt = (anchor, roomId = '') => adoptGeminiSession(db, anchor, roomId || 'r-unified')
    const dm = geminiDm({
      db, agy: fakeAgy,
      resolve: async (id) => ({ id, cwd: process.cwd(), title: 'ops' }),
      prefix: () => '[个人人设]',
      cooldown: null,
      complete: () => {},
      adoptSession: adopt,
      loadGroupSessionId: (sid) => adopt(sid),
      assets: async () => new Response('ok'),
    })
    const wrapped = groupGemini(fakeAgy, dm, { adoptSession: adopt })

    // 1. Group turn adopts legacy session into dm:<anchor>:gemini and deletes legacy group key
    const groupPending = wrapped.call({ callerKey: 'anchor-ops', roomId: 'r-unified', cwd: process.cwd(), prompt: '群聊首问' })
    await new Promise((r) => setTimeout(r, 15))
    assert.equal(calls[0].callerKey, 'dm:anchor-ops:gemini')
    assert.equal(db.prepare('SELECT external_session_id FROM sessions WHERE key=?').get('dm:anchor-ops:gemini')?.external_session_id, 'conv-legacy-ops')
    assert.equal(db.prepare('SELECT key FROM sessions WHERE key=?').get('group:r-unified:gemini'), undefined)

    // 2. While group turn is running, DM send & new are blocked (409), and DM cancel never aborts the group turn
    const busySend = await dm.route(makeReq('POST', '/api/send', { dsh_session_id: 'anchor-ops', text: '私聊插队' }))
    assert.equal(busySend.status, 409)
    const busyNew = await dm.route(makeReq('POST', '/api/new', { dsh_session_id: 'anchor-ops' }))
    assert.equal(busyNew.status, 409)
    const dmCancel = await dm.route(makeReq('POST', '/api/cancel', { dsh_session_id: 'anchor-ops' }))
    assert.equal((await dmCancel.json()).cancelled, false)
    assert.deepEqual(cancelledKeys, [])

    releaseGroup()
    await groupPending

    // 3. Subsequent DM send reuses the exact same unified callerKey + conversation_id without re-injecting DM prefix
    const dmSend = await dm.route(makeReq('POST', '/api/send', { dsh_session_id: 'anchor-ops', text: '私聊续聊' }))
    assert.equal(dmSend.status, 200)
    await new Promise((r) => setTimeout(r, 20))
    assert.equal(calls[1].callerKey, 'dm:anchor-ops:gemini')
    assert.equal(calls[1].prefix, '')

    const snap = await (await dm.route(makeReq('GET', '/api/snapshot?dsh_session_id=anchor-ops'))).json()
    assert.equal(snap.binding?.conversation_id, 'conv-legacy-ops')
    assert.equal(snap.group_conversation_id, 'conv-legacy-ops')

    // 4. DM /new resets the unified session cleanly
    const resetRes = await dm.route(makeReq('POST', '/api/new', { dsh_session_id: 'anchor-ops' }))
    assert.equal(resetRes.status, 200)
    const afterReset = await (await dm.route(makeReq('GET', '/api/snapshot?dsh_session_id=anchor-ops'))).json()
    assert.equal(afterReset.binding, null)
    assert.equal(afterReset.group_conversation_id, null)
  } finally {
    db.close()
  }
})
