import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { openDb } from '../gateway/db.mjs'
import { geminiDm } from '../gateway/gemini-dm.mjs'
import { groupGemini } from '../gateway/server.mjs'
import { createCodexPanelHost, createCodexPanelResource } from '../gateway/codex-panel.mjs'
import { buildExecArgs } from '../gateway/adapters/codex-adapter.mjs'
import { createGroupStore } from '../gateway/repo-rooms.mjs'
import { deriveRoomId } from '../gateway/routing.mjs'
import { createGroupResource } from '../gateway/routes-group.mjs'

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

test('buildExecArgs defaults new exec to workspace-write and bypasses sandbox for danger-full-access', () => {
  const fresh = buildExecArgs({ cwd: 'C:\\tmp' }, 'C:\\tmp\\out.txt')
  assert.ok(fresh.includes('-s'))
  assert.equal(fresh[fresh.indexOf('-s') + 1], 'workspace-write')

  const fullNew = buildExecArgs({ cwd: 'C:\\tmp', sandbox: 'danger-full-access' }, 'C:\\tmp\\out.txt')
  assert.ok(fullNew.includes('--dangerously-bypass-approvals-and-sandbox'))

  const fullResume = buildExecArgs({ session_id: 'thr_1', sandbox: 'danger-full-access' }, 'C:\\tmp\\out.txt')
  assert.ok(fullResume.includes('--dangerously-bypass-approvals-and-sandbox'))
})

test('group update persists codexSandbox and triggers panel sandbox sync', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'group-sandbox-'))
  try {
    const store = createGroupStore(dir, { layout: 'rooms' })
    const roomId = deriveRoomId('anchor-sb1')
    const meta = store.ensureNativeRoom({ roomId, anchorSessionId: 'anchor-sb1', cwd: dir, title: '测试房' })
    assert.equal(meta.codexSandbox, 'workspace-write')
    const synced = []
    const resource = createGroupResource({
      store,
      runner: {},
      server: { getPort: () => 47820, getProtocol: () => 'http:' },
      onCodexSandboxChange: async (anchor, sandbox) => { synced.push({ anchor, sandbox }) },
    })
    const res = await resource(makeReq('POST', '/api/group/update', { group_id: roomId, codexSandbox: 'danger-full-access' }))
    assert.equal(res.status, 200)
    const json = await res.json()
    assert.equal(json.group.codexSandbox, 'danger-full-access')
    assert.deepEqual(synced, [{ anchor: 'anchor-sb1', sandbox: 'danger-full-access' }])
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
