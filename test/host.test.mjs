import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { checkRequest, createBridgeReader, createResource, normalizeTurn } from '../gateway/routes-dm.mjs'

const PORT = 52731

function req(method, url, headers = {}) {
  return { method, url, headers: new Headers(headers) }
}

test('checkRequest accepts authenticated-loopback same-origin GET only', () => {
  assert.equal(checkRequest(req('GET', 'http://x/agy-panel/api/snapshot', { host: `127.0.0.1:${PORT}` }), { port: PORT }), 0)
  assert.equal(checkRequest(req('GET', 'http://x/x', { host: `127.0.0.1:${PORT}`, origin: `http://127.0.0.1:${PORT}` }), { port: PORT }), 0)
  assert.equal(checkRequest(req('GET', 'http://x/x', { host: `localhost:${PORT}`, origin: `http://localhost:${PORT}`, 'sec-fetch-site': 'same-origin' }), { port: PORT }), 0)
  assert.equal(checkRequest(req('GET', 'http://x/x', { host: `[::1]:${PORT}` }), { port: PORT }), 0)
  assert.equal(checkRequest(req('GET', 'http://x/x', { host: `127.0.0.1:${PORT}`, origin: 'http://evil.example' }), { port: PORT }), 403)
  assert.equal(checkRequest(req('GET', 'http://x/x', { host: `127.0.0.1:${PORT}`, origin: 'null' }), { port: PORT }), 403)
  assert.equal(checkRequest(req('GET', 'http://x/x', { host: `127.0.0.1:${PORT}`, referer: 'http://evil.example/page' }), { port: PORT }), 403)
  assert.equal(checkRequest(req('GET', 'http://x/x', { host: `evil.example:${PORT}` }), { port: PORT }), 403)
  assert.equal(checkRequest(req('GET', 'http://x/x', { host: `127.0.0.1:${PORT + 1}` }), { port: PORT }), 403)
  assert.equal(checkRequest(req('GET', 'http://x/x', { host: `localhost:${PORT}`, origin: `http://127.0.0.1:${PORT}` }), { port: PORT }), 403)
  assert.equal(checkRequest(req('GET', 'http://x/x', { host: `127.0.0.1:${PORT}`, 'sec-fetch-site': 'cross-site' }), { port: PORT }), 403)
  // POST now requires an explicit same-origin Origin + JSON content type.
  assert.equal(checkRequest(req('POST', 'http://x/x', { host: `127.0.0.1:${PORT}` }), { port: PORT }), 403)
  assert.equal(checkRequest(req('POST', 'http://x/x', { host: `127.0.0.1:${PORT}`, origin: `http://127.0.0.1:${PORT}`, 'content-type': 'application/json' }), { port: PORT }), 0)
  assert.equal(checkRequest(req('POST', 'http://x/x', { host: `127.0.0.1:${PORT}`, origin: `http://evil.example`, 'content-type': 'application/json' }), { port: PORT }), 403)
  assert.equal(checkRequest(req('POST', 'http://x/x', { host: `127.0.0.1:${PORT}`, origin: 'null', 'content-type': 'application/json' }), { port: PORT }), 403)
  assert.equal(checkRequest(req('POST', 'http://x/x', { host: `127.0.0.1:${PORT}`, origin: `http://127.0.0.1:${PORT}`, 'content-type': 'text/plain' }), { port: PORT }), 415)
  assert.equal(checkRequest(req('POST', 'http://x/x', { host: `127.0.0.1:${PORT}`, origin: `http://127.0.0.1:${PORT}`, 'content-type': 'application/json; charset=utf-8', 'sec-fetch-site': 'cross-site' }), { port: PORT }), 403)
  // DSH Desktop forwards renderer fetch() without Origin: only the explicit
  // non-simple employee-center header is accepted as the desktop marker.
  assert.equal(checkRequest(req('POST', 'http://x/x', { host: `127.0.0.1:${PORT}`, 'content-type': 'application/json', 'x-dsh-employee-center': '1' }), { port: PORT }), 0)
  assert.equal(checkRequest(req('POST', 'http://x/x', { host: `127.0.0.1:${PORT}`, 'content-type': 'application/json' }), { port: PORT }), 403)
  assert.equal(checkRequest(req('POST', 'http://x/x', { host: `127.0.0.1:${PORT}`, origin: 'http://evil.example', 'content-type': 'application/json', 'x-dsh-employee-center': '1' }), { port: PORT }), 403)
  assert.equal(checkRequest(req('POST', 'http://x/x', { host: `127.0.0.1:${PORT}`, 'content-type': 'application/json', 'x-dsh-employee-center': '1', 'sec-fetch-site': 'cross-site' }), { port: PORT }), 403)
  assert.equal(checkRequest(req('GET', 'http://x/x', { host: `127.0.0.1:${PORT}` }), {}), 503)
})

const TOOL_EVENTS = [
  { event: 'init', conversation_id: 'conv-1', init: { cwd: 'C:\\work' } },
  { event: 'step_update', step_update: { conversation_id: 'conv-1', step_index: 0, state: 'DONE', step_type: 'user_input' } },
  { event: 'step_update', step_update: { conversation_id: 'conv-1', step_index: 1, state: 'DONE', step_type: 'error_message', duration_seconds: 0 } },
  { event: 'step_update', step_update: { conversation_id: 'conv-1', step_index: 2, state: 'ACTIVE', step_type: 'tool', tool_name: 'call_mcp_tool', tool_info: { name: 'call_mcp_tool', parameters: { ServerName: 'agy-dsh', ToolName: 'dsh_run', Arguments: { task: 'hi', cwd: 'C:\\work' } } } } },
  { event: 'step_update', step_update: { conversation_id: 'conv-1', step_index: 2, state: 'DONE', step_type: 'tool', tool_name: 'call_mcp_tool', duration_seconds: 0.5, tool_info: { name: 'call_mcp_tool', parameters: { ServerName: 'agy-dsh', ToolName: 'dsh_run', Arguments: { task: 'hi', cwd: 'C:\\work' } }, output: '{\n "job_id": "job-abc123-def456",\n "status": "completed",\n "answer": "OK"\n}' } } },
  { event: 'step_update', step_update: { conversation_id: 'conv-1', step_index: 3, state: 'ACTIVE', step_type: 'agent_response', text_delta: '部分' } },
  { event: 'step_update', step_update: { conversation_id: 'conv-1', step_index: 3, state: 'ACTIVE', step_type: 'agent_response', text_delta: '答案' } },
  { event: 'step_update', step_update: { conversation_id: 'conv-1', step_index: 3, state: 'DONE', step_type: 'agent_response', text_delta: '\n', duration_seconds: 1.2, usage: { input_tokens: 10, output_tokens: 5, total_tokens: 15 } } },
  { event: 'result', result: { conversation_id: 'conv-1', status: 'SUCCESS', response: '最终答案\n', duration_seconds: 2.0, num_turns: 1, usage: { input_tokens: 20, output_tokens: 8, thinking_tokens: 1, cache_read_tokens: 3, total_tokens: 31 } } },
  { event: 'unknown_event', foo: 1 },
  'not json',
].map(x => typeof x === 'string' ? x : JSON.stringify(x)).join('\n')

test('normalizeTurn maps observed stream-json shapes and uses canonical response', () => {
  const out = normalizeTurn(TOOL_EVENTS, { status: 'completed', response: '最终答案\n' })
  assert.equal(out.result_seen, true)
  assert.equal(out.final_status, 'SUCCESS')
  assert.equal(out.event_count, 10)
  assert.deepEqual(out.timeline.map(i => i.kind), ['tool', 'assistant'])
  const tool = out.timeline[0]
  assert.equal(tool.display_name, 'agy-dsh · dsh_run')
  assert.equal(tool.state, 'done')
  assert.equal(tool.related_job_id, 'job-abc123-def456')
  assert.deepEqual(tool.args, { task: 'hi', cwd: 'C:\\work' })
  assert.match(tool.output, /job-abc123-def456/)
  const assistant = out.timeline[1]
  assert.equal(assistant.text, '最终答案\n')
  assert.equal(assistant.final, true)
  assert.equal(assistant.streaming, false)
  assert.equal(out.last_step_usage.total_tokens, 15)
})

test('normalizeTurn while running shows partial text and live tool', () => {
  const allLines = TOOL_EVENTS.split('\n')
  const lines = allLines.slice(0, 4).concat(allLines.slice(5, 7)).join('\n')
  const out = normalizeTurn(lines, { status: 'running', response: '' })
  assert.equal(out.result_seen, false)
  const tool = out.timeline[0]
  assert.equal(tool.state, 'running')
  assert.equal(tool.streaming, true)
  assert.equal(out.timeline[1].kind, 'assistant')
  assert.equal(out.timeline[1].streaming, true)
  assert.equal(out.timeline[1].text, '部分答案')
})

test('normalizeTurn keeps a tool step error field for the timeline card', () => {
  const lines = [
    JSON.stringify({ event: 'step_update', step_update: { conversation_id: 'conv-1', step_index: 2, state: 'ACTIVE', step_type: 'tool', tool_name: 'run_command', tool_info: { name: 'run_command', parameters: { command: 'x' } } } }),
    JSON.stringify({ event: 'step_update', step_update: { conversation_id: 'conv-1', step_index: 2, state: 'DONE', step_type: 'tool', tool_name: 'run_command', tool_info: { name: 'run_command', parameters: { command: 'x' }, output: 'failed' }, error: 'permission denied' } }),
  ].join('\n')
  const out = normalizeTurn(lines, { status: 'running', response: '' })
  assert.equal(out.timeline.length, 1)
  assert.equal(out.timeline[0].kind, 'tool')
  assert.equal(out.timeline[0].state, 'done')
  assert.equal(out.timeline[0].error, 'permission denied')
})

test('snapshot aggregates relay turns and jobs from disk with whitelisted fields', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-panel-test-'))
  try {
    const t1 = path.join(dir, 'turns', 'turn-20261219-150000-aaaa')
    const t2 = path.join(dir, 'turns', 'turn-20261219-150100-bbbb')
    const j1 = path.join(dir, 'runs', 'job-abc123-def456')
    const j2 = path.join(dir, 'runs', 'job-older-000001')
    for (const d of [t1, t2, j1, j2]) fs.mkdirSync(d, { recursive: true })
    fs.writeFileSync(path.join(dir, 'relay-state.json'), JSON.stringify({
      version: 1, conversation_id: 'conv-1',
      active_turn: { turn_id: 'turn-20261219-150100-bbbb', status: 'running', pid: process.pid, started_at: new Date().toISOString() },
      turns: [
        { turn_id: 'turn-20261219-150100-bbbb', conversation_id: 'conv-1', status: 'running', pid: process.pid, started_at: new Date().toISOString(), finished_at: null },
        { turn_id: 'turn-20261219-150000-aaaa', conversation_id: 'conv-1', status: 'completed', started_at: '2026-12-19T07:00:00.000Z', finished_at: '2026-12-19T07:00:02.000Z' },
      ],
    }))
    fs.writeFileSync(path.join(t1, 'prompt.txt'), '第一轮原文')
    fs.writeFileSync(path.join(t1, 'events.jsonl'), TOOL_EVENTS)
    fs.writeFileSync(path.join(t1, 'meta.json'), JSON.stringify({ turn_id: 'turn-20261219-150000-aaaa', conversation_id: 'conv-1', user_text: '第一轮原文', status: 'completed', cwd: 'C:\\work', started_at: '2026-12-19T07:00:00.000Z', finished_at: '2026-12-19T07:00:02.000Z', usage: { input_tokens: 20, output_tokens: 8, thinking_tokens: 1, cache_read_tokens: 3, total_tokens: 31 }, duration_seconds: 2, num_turns: 1, response: '最终答案\n', error: null }))
    fs.writeFileSync(path.join(t2, 'prompt.txt'), '第二轮原文')
    fs.writeFileSync(path.join(t2, 'events.jsonl'), JSON.stringify({ event: 'init', conversation_id: 'conv-1' }) + '\n')
    fs.writeFileSync(path.join(t2, 'meta.json'), JSON.stringify({ turn_id: 'turn-20261219-150100-bbbb', conversation_id: 'conv-1', user_text: '第二轮原文', status: 'running', cwd: 'C:\\work', started_at: new Date().toISOString(), finished_at: null, relay_pid: process.pid, response: '', error: null }))
    fs.writeFileSync(path.join(j1, 'prompt.txt'), '给 DSH 的任务原文')
    fs.writeFileSync(path.join(j1, 'meta.json'), JSON.stringify({ job_id: 'job-abc123-def456', session_id: 'session-xyz', status: 'completed', created_at: '2026-12-19T07:00:03.000Z', updated_at: '2026-12-19T07:00:05.000Z', finished_at: '2026-12-19T07:00:05.000Z', cwd: 'C:\\work', permission_mode: 'workspace-write', exit_code: 0, reason: { kind: 'completed' }, final_text: '完整答复', error: null, stderr_tail: 'SECRET_SHOULD_NOT_APPEAR', task_preview: '给 DSH 的任务原文' }))
    fs.writeFileSync(path.join(j2, 'meta.json'), JSON.stringify({ job_id: 'job-older-000001', session_id: null, status: 'failed', created_at: '2026-12-19T06:00:00.000Z', updated_at: '2026-12-19T06:00:01.000Z', finished_at: null, cwd: 'C:\\work', permission_mode: 'read-only', exit_code: 1, error: 'boom', final_text: '', stderr_tail: 'SECRET_SHOULD_NOT_APPEAR', task_preview: '旧任务' }))

    const reader = createBridgeReader(dir)
    const snap = reader.snapshot()
    assert.equal(snap.relay.conversation_id, 'conv-1')
    assert.equal(snap.relay.active_turn.turn_id, 'turn-20261219-150100-bbbb')
    assert.equal(snap.relay.active_turn.status, 'running')
    assert.equal(snap.relay.turns.length, 2)
    assert.equal(snap.current_turn.turn_id, 'turn-20261219-150100-bbbb')
    assert.equal(snap.current_turn.prompt, '第二轮原文')
    assert.equal(snap.jobs.length, 2)
    assert.equal(snap.jobs[0].job_id, 'job-abc123-def456')
    assert.equal(snap.jobs[0].status, 'completed')
    assert.equal(snap.jobs[0].answer, '完整答复')
    assert.equal(snap.jobs[0].task, '给 DSH 的任务原文')
    assert.equal(snap.jobs[1].status, 'failed')
    assert.equal(snap.jobs[1].error, 'boom')
    const raw = JSON.stringify(snap)
    assert.equal(raw.includes('SECRET_SHOULD_NOT_APPEAR'), false)
    assert.equal(raw.includes('relay_pid'), false)

    const old = reader.snapshot('turn-20261219-150000-aaaa')
    assert.equal(old.current_turn.turn_id, 'turn-20261219-150000-aaaa')
    assert.equal(old.current_turn.meta.status, 'completed')
    assert.deepEqual(old.current_turn.timeline.map(i => i.kind), ['tool', 'assistant'])
    assert.equal(old.current_turn.meta.usage.total_tokens, 31)
    assert.equal(old.current_turn.meta.response, '最终答案\n')
    assert.equal(reader.snapshot('turn-does-not-exist').current_turn.turn_id, 'turn-20261219-150100-bbbb')
    assert.equal(reader.snapshot('turn-does-not-exist').turn_error, '找不到该轮次')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('snapshot derives failed for a running turn or job whose process is gone', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-panel-stale-'))
  try {
    const t = path.join(dir, 'turns', 'turn-20261219-140000-dead')
    const j = path.join(dir, 'runs', 'job-dead-000001')
    fs.mkdirSync(t, { recursive: true })
    fs.mkdirSync(j, { recursive: true })
    const old = '2026-12-19T06:00:00.000Z'
    fs.writeFileSync(path.join(dir, 'relay-state.json'), JSON.stringify({ version: 1, conversation_id: null, active_turn: { turn_id: 'turn-20261219-140000-dead', status: 'running', pid: 999999, started_at: old }, turns: [{ turn_id: 'turn-20261219-140000-dead', status: 'running', pid: 999999, started_at: old }] }))
    fs.writeFileSync(path.join(t, 'meta.json'), JSON.stringify({ turn_id: 'turn-20261219-140000-dead', status: 'running', started_at: old, finished_at: null, relay_pid: 999999, response: '', error: null }))
    fs.writeFileSync(path.join(t, 'events.jsonl'), '')
    fs.writeFileSync(path.join(j, 'meta.json'), JSON.stringify({ job_id: 'job-dead-000001', status: 'running', created_at: old, updated_at: old, pid: 999999, session_id: null, final_text: '', error: null }))
    const snap = createBridgeReader(dir).snapshot()
    assert.equal(snap.current_turn.meta.status, 'failed')
    assert.equal(snap.current_turn.meta.stale, true)
    assert.match(snap.current_turn.meta.error, /relay 进程已退出/)
    assert.equal(snap.relay.active_turn.status, 'failed')
    assert.equal(snap.jobs[0].status, 'failed')
    assert.equal(snap.jobs[0].stale, true)
    assert.match(snap.jobs[0].error, /DSH 任务进程已退出/)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('createResource enforces loopback/origin and serves health/snapshot/404', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-panel-route-'))
  try {
    fs.writeFileSync(path.join(dir, 'relay-state.json'), JSON.stringify({ version: 1, conversation_id: null, active_turn: null, turns: [] }))
    const reader = createBridgeReader(dir)
    const resource = createResource(reader, { getPort: () => PORT, getProtocol: () => 'http:' })
    const good = await resource(req('GET', 'http://x/agy-panel/api/health', { host: `127.0.0.1:${PORT}` }))
    assert.equal(good.status, 200)
    assert.equal((await good.json()).ok, true)
    const snap = await resource(req('GET', 'http://x/agy-panel/api/snapshot', { host: `127.0.0.1:${PORT}`, origin: `http://127.0.0.1:${PORT}` }))
    assert.equal(snap.status, 200)
    assert.equal((await snap.json()).jobs.length, 0)
    const badOrigin = await resource(req('GET', 'http://x/agy-panel/api/snapshot', { host: `127.0.0.1:${PORT}`, origin: 'http://evil.example' }))
    assert.equal(badOrigin.status, 403)
    const badHost = await resource(req('GET', 'http://x/agy-panel/api/snapshot', { host: `evil.example:${PORT}` }))
    assert.equal(badHost.status, 403)
    const post = await resource(req('POST', 'http://x/agy-panel/api/snapshot', { host: `127.0.0.1:${PORT}` }))
    assert.equal(post.status, 405)
    const missing = await resource(req('GET', 'http://x/agy-panel/api/nope', { host: `127.0.0.1:${PORT}` }))
    assert.equal(missing.status, 404)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
