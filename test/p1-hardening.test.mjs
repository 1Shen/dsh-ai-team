// Regression tests for Batch 2 P1 hardening (P1-6, P1-7, P1-9, P1-11~P1-16).
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { EventEmitter } from 'node:events'
import { createBridgeReader, createBridgeStore, sanitizeTurnError } from '../host.js'
import { createGeminiAdapter } from '../group-adapters.js'
import { createGroupStore, deriveRoomId } from '../group-store.js'
import { createGroupRunner } from '../group-runner.js'
import { createGroupResource, GROUP_WRITE_PATHS } from '../group-routes.js'

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function makeFakeChild() {
  const child = new EventEmitter()
  child.pid = 424242
  child.stdin = new EventEmitter()
  child.stdin.end = () => {}
  child.stdout = new EventEmitter()
  child.stderr = new EventEmitter()
  return child
}

test('P1-6 & P1-9: Gemini adapter passes --timeout and decodes split UTF-8 Chinese cleanly', async (t) => {
  const cwd = makeTempDir('p1-gem-')
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }))
  const calls = []
  const adapter = createGeminiAdapter({
    relayPath: 'C:\\fake\\relay.py',
    pythonCandidates: () => ['python'],
    spawn: (_py, args) => {
      calls.push(args)
      const child = makeFakeChild()
      queueMicrotask(() => {
        const buf = Buffer.from('你好世界，这是跨块中文回复。\n', 'utf8')
        // Split right inside a 3-byte UTF-8 character
        child.stdout.emit('data', buf.subarray(0, 4))
        child.stdout.emit('data', buf.subarray(4))
        child.emit('close', 0, null)
      })
      return child
    },
  })
  const res = await adapter.call({ callerKey: 'ec-group-test', cwd, prompt: 'hi', timeoutMs: 45_000 })
  assert.equal(res.text, '你好世界，这是跨块中文回复。')
  const tIdx = calls[0].indexOf('--timeout')
  assert.ok(tIdx > 0 && calls[0][tIdx + 1] === '45', 'passes --timeout seconds to relay.py')
})

test('P1-7: host readJob recovers completed status & final answer from events.jsonl after detached exit', (t) => {
  const bridge = makeTempDir('p1-job-')
  t.after(() => fs.rmSync(bridge, { recursive: true, force: true }))
  const jobDir = path.join(bridge, 'runs', 'job-detached-1')
  fs.mkdirSync(jobDir, { recursive: true })
  fs.writeFileSync(path.join(jobDir, 'prompt.txt'), '查一下状态', 'utf8')
  fs.writeFileSync(path.join(jobDir, 'meta.json'), JSON.stringify({
    job_id: 'job-detached-1',
    status: 'running',
    pid: 999999999,
    created_at: new Date(Date.now() - 60_000).toISOString(),
    updated_at: new Date(Date.now() - 55_000).toISOString(),
    final_text: '',
  }), 'utf8')
  fs.writeFileSync(path.join(jobDir, 'events.jsonl'), [
    JSON.stringify({ type: 'init', session_id: 'sess-bg-1' }),
    JSON.stringify({ type: 'final', text: '后台任务已完成并产出结果。', reason: { kind: 'completed' }, timestamp: '2026-12-20T09:00:00.000Z' }),
  ].join('\n') + '\n', 'utf8')

  const reader = createBridgeReader(bridge)
  const snap = reader.snapshot()
  const job = snap.jobs.find(j => j.job_id === 'job-detached-1')
  assert.ok(job)
  assert.equal(job.status, 'completed')
  assert.equal(job.stale, false)
  assert.equal(job.error, null)
  assert.equal(job.answer, '后台任务已完成并产出结果。')
  assert.equal(job.session_id, 'sess-bg-1')

  // Quota error sanitization check (P2-10)
  assert.match(sanitizeTurnError('RESOURCE_EXHAUSTED: quota exceeded 429', 'failed'), /额度/)
})

test('P1-11 & P1-14: Gemini prompt stays under 26k budget and recent chat redacts active codes', async (t) => {
  const root = makeTempDir('p1-budget-')
  const wd = makeTempDir('p1-budget-wd-')
  t.after(() => {
    fs.rmSync(root, { recursive: true, force: true })
    fs.rmSync(wd, { recursive: true, force: true })
  })
  const store = createGroupStore(root)
  const g = store.createGroup({ name: '预算群', cwd: wd, hubSessionId: 'hub-1' })
  store.updateGroup(g.id, { clarifyBeforeStart: false })
  for (let i = 0; i < 6; i++) {
    store.appendMessage(g.id, { role: 'user', text: '近期消息_' + i + '_' + '甲'.repeat(280) })
  }
  for (let i = 0; i < 6; i++) {
    store.saveManualMemory({ group_id: g.id, scope: 'group:' + g.id, kind: 'decision', title: '记忆' + i, content: '乙'.repeat(600), tags: ['长任务'] })
  }
  let capturedPrompt = ''
  const runner = createGroupRunner({
    store,
    autoSeed: false,
    adapters: {
      deepseek: { isAvailable: () => true, callLocal: async () => ({ text: 'ok' }) },
      gemini: {
        call: async ({ prompt }) => {
          capturedPrompt = prompt
          return { text: 'Gemini 收到' }
        },
      },
    },
  })
  const bigTask = '@Gemini 请总结以下长任务：' + '丙'.repeat(19500)
  await runner.enqueueMessage({ groupId: g.id, text: bigTask, requestId: 'req-big-1', override: { members: ['gemini'] } })
  await runner.waitIdle()
  assert.ok(capturedPrompt.length > 0 && capturedPrompt.length <= 26_000, `expected <= 26000, got ${capturedPrompt.length}`)
  assert.ok(capturedPrompt.startsWith('[群聊设定 · 预算群]'), 'slim prompt keeps the compact config header')
  assert.ok(capturedPrompt.includes('请总结以下长任务：'), 'user task text is kept in the slim prompt')
  assert.equal(capturedPrompt.includes('近期消息_0_'), false, 'v20: no full recent-chat transcript is injected')
})

test('P1-12: multi local DeepSeek members sharing one hubSessionId run sequentially', async (t) => {
  const root = makeTempDir('p1-serial-')
  const wd = makeTempDir('p1-serial-wd-')
  t.after(() => {
    fs.rmSync(root, { recursive: true, force: true })
    fs.rmSync(wd, { recursive: true, force: true })
  })
  const store = createGroupStore(root)
  const g = store.createGroup({ name: '串行群', cwd: wd, hubSessionId: 'hub-shared' })
  const dualDsMembers = [
    { id: 'ds1', provider: 'deepseek', displayName: 'DS1', roleName: '主架构', defaultChannel: 'local', enabled: true },
    { id: 'ds2', provider: 'deepseek', displayName: 'DS2', roleName: '评审', defaultChannel: 'local', enabled: true },
  ]
  // These synthetic members exist only in getGroupMeta, outside persisted room membership.
  store.updateGroup(g.id, { effortMode: 'per-turn' })
  const origGetMeta = store.getGroupMeta.bind(store)
  store.getGroupMeta = (id) => {
    const meta = origGetMeta(id)
    return meta && id === g.id ? { ...meta, members: dualDsMembers } : meta
  }
  let activeLocal = 0
  let maxLocal = 0
  const runner = createGroupRunner({
    store,
    autoSeed: false,
    createHub: async () => ({ sessionId: 'clarify-1' }),
    adapters: {
      deepseek: {
        isAvailable: () => true,
        callLocal: async () => {
          activeLocal += 1
          maxLocal = Math.max(maxLocal, activeLocal)
          await new Promise(r => setTimeout(r, 25))
          activeLocal -= 1
          return { text: 'ds done' }
        },
      },
    },
  })
  await runner.enqueueMessage({ groupId: g.id, text: '双 DS 任务', requestId: 'req-dual-ds', override: { members: ['ds1', 'ds2'] } })
  await runner.waitIdle()
  assert.equal(maxLocal, 1, 'multiple local DeepSeek members sharing one hubSessionId must serialize')
})

test('P1-13: two Gemini members needing handoff stay waiting_handoff until both are resolved', async (t) => {
  const root = makeTempDir('p1-multi-ho-')
  const wd = makeTempDir('p1-multi-ho-wd-')
  t.after(() => {
    fs.rmSync(root, { recursive: true, force: true })
    fs.rmSync(wd, { recursive: true, force: true })
  })
  const store = createGroupStore(root)
  const g = store.createGroup({ name: '双G群', cwd: wd, hubSessionId: 'hub-g2' })
  store.updateGroup(g.id, { synthesis: false, clarifyBeforeStart: false, geminiAppFallback: true })
  const dualGeminiMembers = [
    { id: 'g1', provider: 'gemini', displayName: 'Gemini-1', roleName: '方案', defaultChannel: 'agy', enabled: true },
    { id: 'g2', provider: 'gemini', displayName: 'Gemini-2', roleName: '复核', defaultChannel: 'agy', enabled: true },
  ]
  // These synthetic members exist only in getGroupMeta, outside persisted room membership.
  store.updateGroup(g.id, { effortMode: 'per-turn' })
  const origGetMeta = store.getGroupMeta.bind(store)
  store.getGroupMeta = (id) => {
    const meta = origGetMeta(id)
    return meta && id === g.id ? { ...meta, members: dualGeminiMembers } : meta
  }
  const runner = createGroupRunner({
    store,
    autoSeed: false,
    geminiQuota: { getQuota: async () => ({ ok: true, available: true, weeklyRemaining: 0, fiveHourRemaining: 0, exhausted: true, cached: false }) },
    adapters: { gemini: { call: async () => { throw new Error('should not call agy') } } },
  })
  const enq = await runner.enqueueMessage({ groupId: g.id, text: '双G协作', requestId: 'req-g2', override: { members: ['g1', 'g2'] } })
  await runner.waitIdle()
  let run = store.getRun(g.id, enq.run.id)
  assert.equal(run.status, 'waiting_handoff')

  // Import first Gemini member -> run must STILL stay waiting_handoff for g2
  await runner.importGeminiAppReply({ groupId: g.id, runId: enq.run.id, memberId: 'g1', text: 'G1 的回复' })
  run = store.getRun(g.id, enq.run.id)
  assert.equal(run.status, 'waiting_handoff')
  assert.equal(run.handoff.memberId, 'g2')

  // Import second Gemini member -> now run finishes
  await runner.importGeminiAppReply({ groupId: g.id, runId: enq.run.id, memberId: 'g2', text: 'G2 的回复' })
  run = store.getRun(g.id, enq.run.id)
  assert.equal(run.status, 'done')
})

test('P1-16: GET /api/rooms/snapshot and GET /api/group/snapshot do not materialize native rooms on disk', async (t) => {
  const root = makeTempDir('p1-get-ro-')
  const wd = makeTempDir('p1-get-ro-wd-')
  t.after(() => {
    fs.rmSync(root, { recursive: true, force: true })
    fs.rmSync(wd, { recursive: true, force: true })
  })
  const store = createGroupStore(root)
  // Seed one legacy group so legacy default seed is already satisfied
  store.createGroup({ name: '现有群', cwd: wd, hubSessionId: 'hub-existing' })
  const runner = createGroupRunner({ store, autoSeed: false })
  const resource = createGroupResource({
    store,
    runner,
    resolveCwdForSession: async () => wd,
    server: { getPort: () => 18080, getProtocol: () => 'http:' },
  })
  const anchor = 'session-unmaterialized-ro'
  const rid = deriveRoomId(anchor)
  const req = (urlPath) => ({
    method: 'GET',
    url: 'http://127.0.0.1:18080' + urlPath,
    headers: new Headers({ host: '127.0.0.1:18080', origin: 'http://127.0.0.1:18080' }),
  })

  const r1 = await resource(req(`/agy-panel/api/rooms/snapshot?room_id=${rid}&anchor_session_id=${anchor}`))
  assert.equal(r1.status, 404)
  assert.equal(store.getGroupMeta(rid), null, 'GET /rooms/snapshot must not materialize a native room')

  const r2 = await resource(req(`/agy-panel/api/group/snapshot?group_id=${rid}&anchor_session_id=${anchor}`))
  assert.equal(r2.status, 200)
  const j2 = await r2.json()
  assert.equal(j2.group.id, rid)
  assert.equal(j2.group.ephemeral, true)
  assert.equal(store.getGroupMeta(rid), null, 'GET /group/snapshot returns ephemeral preview without writing to disk')
})

test('v13: POST /api/rooms/archive marks room archived and exposes archived flag in summaries', async (t) => {
  const root = makeTempDir('v13-archive-')
  const wd = makeTempDir('v13-archive-wd-')
  t.after(() => {
    fs.rmSync(root, { recursive: true, force: true })
    fs.rmSync(wd, { recursive: true, force: true })
  })
  const store = createGroupStore(root, { layout: 'rooms' })
  const g = store.createGroup({ name: '老群聊', cwd: wd, hubSessionId: 'hub-old-1' })
  const runner = createGroupRunner({ store, autoSeed: false })
  const resource = createGroupResource({
    store,
    runner,
    resolveCwdForSession: async () => wd,
    server: { getPort: () => 18080, getProtocol: () => 'http:' },
  })
  const postRes = await resource({
    method: 'POST',
    url: 'http://127.0.0.1:18080/agy-panel/api/rooms/archive',
    headers: new Headers({
      host: '127.0.0.1:18080',
      origin: 'http://127.0.0.1:18080',
      'content-type': 'application/json',
      'x-dsh-employee-center': '1',
    }),
    text: async () => JSON.stringify({ room_id: g.id, archived: true }),
  })
  assert.equal(postRes.status, 200)
  const pj = await postRes.json()
  assert.equal(pj.room.archived, true)
  const summary = store.listGroupSummaries().find(s => s.id === g.id)
  assert.equal(summary.archived, true)

  // Write paths must include both archive & delete so DSH webServer registers POST handlers
  assert.ok(GROUP_WRITE_PATHS.includes('/agy-panel/api/rooms/archive'))
  assert.ok(GROUP_WRITE_PATHS.includes('/agy-panel/api/rooms/delete'))

  // POST /api/rooms/delete removes the room while keeping its internal hubSessionId hidden
  const delRes = await resource({
    method: 'POST',
    url: 'http://127.0.0.1:18080/agy-panel/api/rooms/delete',
    headers: new Headers({
      host: '127.0.0.1:18080',
      origin: 'http://127.0.0.1:18080',
      'content-type': 'application/json',
      'x-dsh-employee-center': '1',
    }),
    text: async () => JSON.stringify({ room_id: g.id }),
  })
  assert.equal(delRes.status, 200)
  assert.equal(store.getGroupMeta(g.id), null)
  assert.equal(store.listInternalSessionIds().includes('hub-old-1'), false, 'hidden-hub concept removed: old hubSessionId is not tracked as an internal session')
})
