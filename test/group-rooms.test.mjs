import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { createGroupStore, deriveRoomId, GROUP_ID_RE } from '../group-store.js'
import { createGroupRunner } from '../group-runner.js'
import { createGroupResource } from '../group-routes.js'

function makeTempDir(prefix = 'dsh-rooms-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function makeReq(method, urlPath, { headers = {}, body = null, port = 18080 } = {}) {
  const map = new Map()
  const merged = { host: `127.0.0.1:${port}`, ...headers }
  for (const [k, v] of Object.entries(merged)) if (v !== undefined && v !== null) map.set(k.toLowerCase(), String(v))
  const raw = body === null ? '' : (typeof body === 'string' ? body : JSON.stringify(body))
  return {
    method,
    url: `http://127.0.0.1:${port}${urlPath}`,
    headers: { get: (name) => { const v = map.get(String(name).toLowerCase()); return v === undefined ? null : v } },
    async text() { return raw },
  }
}

const POST_HEADERS = { 'content-type': 'application/json', 'x-dsh-employee-center': '1' }

async function waitUntil(fn, ms = 3000) {
  const deadline = Date.now() + ms
  while (Date.now() < deadline) {
    if (fn()) return
    await new Promise(r => setTimeout(r, 10))
  }
  throw new Error('waitUntil timed out')
}

test('deriveRoomId and GROUP_ID_RE accept both native r- and legacy g- ids', () => {
  const a = 'session-11111111-2222-3333-4444-555555555555'
  const b = 'session-aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'
  const ra = deriveRoomId(a)
  assert.equal(ra, deriveRoomId(a))
  assert.match(ra, /^r-[a-z0-9]{12}$/)
  assert.notEqual(ra, deriveRoomId(b))
  assert.equal(deriveRoomId(''), '')
  assert.equal(GROUP_ID_RE.test(ra), true)
  assert.equal(GROUP_ID_RE.test('g-feab3c8dcc93'), true)
  assert.equal(GROUP_ID_RE.test('session-uuid-like'), false)
  assert.equal(GROUP_ID_RE.test('../escape'), false)
})

test('rooms layout migrates legacy groups once, preserves data/bindings/memories, seals old files, and exposes hidden ids', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const ec = path.join(dir, 'ec')
  const wd = path.join(dir, 'ws')
  fs.mkdirSync(wd, { recursive: true })

  const legacy = createGroupStore(ec)
  const g = legacy.createGroup({ name: '员工协作群', hubSessionId: 'session-a390-old', cwd: wd })
  legacy.setClarifySessionId(g.id, 'session-e09-old')
  legacy.appendMessage(g.id, { role: 'user', text: '旧消息仍在', createdAt: 1000 })
  legacy.addRun(g.id, { id: 'run-old', status: 'done', text: '旧消息仍在' })
  legacy.saveManualMemory({ group_id: g.id, scope: `group:${g.id}`, kind: 'task', title: '旧记忆', content: '旧房间共享记忆' })
  await legacy.flushAll()
  // Simulate a genuine pre-v20 on-disk record: hidden hubSessionId, no anchorSessionId.
  {
    const p = path.join(ec, 'groups-index.json')
    const idx = JSON.parse(fs.readFileSync(p, 'utf8'))
    delete idx.groups[0].anchorSessionId
    idx.groups[0].hubSessionId = 'session-a390-old'
    fs.writeFileSync(p, JSON.stringify(idx, null, 2), 'utf8')
  }
  assert.equal(fs.existsSync(path.join(ec, 'groups-index.json')), true)

  const rooms = createGroupStore(ec, { layout: 'rooms' })
  assert.equal(rooms.roomLayout, true)
  assert.equal(fs.existsSync(path.join(ec, 'rooms-index.json')), true)
  assert.equal(fs.existsSync(path.join(ec, 'groups-index.json')), false)
  assert.equal(fs.existsSync(path.join(ec, 'groups-index.legacy-backup.json')), true)
  assert.equal(fs.existsSync(path.join(ec, 'groups.legacy-backup')), true)
  assert.equal(fs.existsSync(path.join(ec, 'rooms', `${g.id}.json`)), true)

  const list = rooms.listGroupSummaries()
  assert.equal(list.length, 1)
  assert.equal(list[0].id, g.id)
  assert.equal(list[0].name, '员工协作群')
  assert.equal(list[0].kind, 'legacy-group')
  assert.equal(list[0].anchorSessionId, null)
  assert.equal(list[0].lastMode, 'group')
  // v20: legacy hubSessionId is dropped on read; only the clarify session stays internal.
  assert.deepEqual(rooms.listInternalSessionIds().sort(), ['session-e09-old'])

  const detail = rooms.getGroupDetail(g.id)
  assert.equal(detail.hubSessionId, undefined)
  assert.equal(detail.anchorSessionId, null, 'legacy hub id is ignored; the old room has no anchor until lazily claimed')
  assert.equal(detail.clarifySessionId, 'session-e09-old')
  assert.equal(detail.messages[0].text, '旧消息仍在')
  assert.equal(detail.runs[0].id, 'run-old')
  assert.equal(rooms.listMemories(g.id)[0].title, '旧记忆')
  assert.equal(rooms.getGroupMeta(g.id).cwd, wd)

  // Idempotent reopen: no second migration, no copied second group.
  const again = createGroupStore(ec, { layout: 'rooms' })
  assert.equal(again.listGroupSummaries().length, 1)
  assert.equal(again.getGroupMeta(g.id).hubSessionId, undefined)
  await rooms.flushAll()
  await again.flushAll()
})

test('native rooms are lazy, idempotent, anchor-unique, and keep lastMode/hub/clarify internal bindings', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const wd = path.join(dir, 'ws')
  fs.mkdirSync(wd, { recursive: true })
  const store = createGroupStore(dir, { layout: 'rooms' })
  assert.equal(store.listGroupSummaries().length, 0, 'no records for plain native sessions')

  const anchorA = 'session-11111111-2222-3333-4444-555555555555'
  const anchorB = 'session-aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'
  const roomA = deriveRoomId(anchorA)
  const first = store.ensureNativeRoom({ roomId: roomA, anchorSessionId: anchorA, cwd: wd, title: '旧私聊升级房间' })
  assert.equal(first.id, roomA)
  assert.equal(first.kind, 'native')
  assert.equal(first.anchorSessionId, anchorA)
  assert.equal(first.hubSessionId, undefined, 'v20: no hidden hub field on native rooms')
  assert.equal(first.lastMode, 'group', 'new native rooms default to group chat')
  assert.equal(first.synthesisExecutor, 'gemini', 'v21: synthesis executor defaults to Gemini')
  const second = store.ensureNativeRoom({ roomId: roomA, anchorSessionId: anchorA, cwd: wd, title: '另一个标题不应覆盖' })
  assert.equal(second.id, roomA)
  assert.equal(second.name, '旧私聊升级房间')
  assert.equal(store.listGroupSummaries().length, 1)

  assert.throws(() => store.ensureNativeRoom({ roomId: roomA, anchorSessionId: anchorB, cwd: wd }), (e) => e.code === 'ROOM_ID_MISMATCH')
  const roomB = deriveRoomId(anchorB)
  store.ensureNativeRoom({ roomId: roomB, anchorSessionId: anchorB, cwd: wd, title: 'B' })
  assert.equal(store.listGroupSummaries().length, 2)

  store.setRoomLastMode(roomA, 'group')
  store.setClarifySessionId(roomA, 'session-clarify-new')
  await store.flushAll()
  assert.deepEqual(store.listInternalSessionIds().sort(), ['session-clarify-new'])
  assert.equal(store.getGroupMeta(roomA).lastMode, 'group')
  assert.equal(store.getGroupMeta(roomA).anchorSessionId, anchorA)
  assert.equal(store.getGroupMeta(roomB).hubSessionId, undefined)
  assert.throws(() => store.setRoomLastMode(roomA, 'dm:unknown'), (e) => e.code === 'INVALID_ROOM_MODE')
  assert.throws(() => store.claimAnchorSession(roomA, anchorB), (e) => e.code === 'ROOM_ANCHOR_CONFLICT')
})

test('v20 native room group sends run directly on the unified anchor session S: no hidden hub is created and caller keys equal S', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const wd = path.join(dir, 'ws')
  fs.mkdirSync(wd, { recursive: true })
  const store = createGroupStore(dir, { layout: 'rooms' })
  const anchorA = 'session-11111111-2222-3333-4444-555555555555'
  const anchorB = 'session-aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'
  const roomA = deriveRoomId(anchorA)
  const roomB = deriveRoomId(anchorB)
  store.ensureNativeRoom({ roomId: roomA, anchorSessionId: anchorA, cwd: wd, title: '房间A' })
  store.ensureNativeRoom({ roomId: roomB, anchorSessionId: anchorB, cwd: wd, title: '房间B' })

  let seq = 0
  const hubCalls = []
  const dsCalls = []
  const gemCalls = []
  const runner = createGroupRunner({
    store,
    autoSeed: false,
    createHub: async (cwd) => { seq += 1; hubCalls.push({ seq, cwd }); return { sessionId: `session-hub-${seq}`, cwd } },
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal(args) { dsCalls.push(args); return { text: 'DS OK' } },
        cancelLocal() {},
      },
      gemini: {
        isAvailable: () => true,
        async call(args) { gemCalls.push(args); return { text: 'Gemini OK' } },
        cancel() {},
      },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())

  await Promise.all([
    runner.enqueueMessage({ groupId: roomA, text: '@Gemini 只回复 A' }),
    runner.enqueueMessage({ groupId: roomA, text: '@Gemini 只回复 A2' }),
    runner.enqueueMessage({ groupId: roomB, text: '@Gemini 只回复 B' }),
  ])
  await runner.waitIdle()
  await waitUntil(() => gemCalls.length === 3)
  await runner.waitIdle()
  // v20: no hidden hub is ever minted; each room's Gemini runs on its own anchor S.
  assert.equal(hubCalls.length, 0, 'no hidden hub session is created')
  assert.equal(store.getGroupMeta(roomA).hubSessionId, undefined)
  assert.equal(store.getGroupMeta(roomB).hubSessionId, undefined)
  assert.equal(store.getGroupMeta(roomA).anchorSessionId, anchorA)
  assert.deepEqual(gemCalls.map(x => x.callerKey).sort(), [anchorA, anchorA, anchorB].sort())
  assert.equal(dsCalls.length, 0)

  // Later DeepSeek send in room A runs on the same anchor session S.
  await runner.enqueueMessage({ groupId: roomA, text: '@DeepSeek 只回复 A3' })
  await runner.waitIdle()
  assert.equal(hubCalls.length, 0)
  assert.equal(dsCalls.length, 1)
  assert.equal(dsCalls[0].sessionId, anchorA)
  assert.deepEqual(store.listInternalSessionIds(), [])
})

test('room routes: /api/rooms/snapshot + mode + lazy native group send + hidden clarify/hub + legacy anchor claim/data preserved', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const ec = path.join(dir, 'ec')
  const wd = path.join(dir, 'ws')
  fs.mkdirSync(wd, { recursive: true })

  // Seed one legacy group through the legacy layout then migrate by opening room layout.
  const legacy = createGroupStore(ec)
  const old = legacy.createGroup({ name: '员工协作群', hubSessionId: 'session-a390-route', cwd: wd })
  legacy.setClarifySessionId(old.id, 'session-e09-route')
  legacy.appendMessage(old.id, { role: 'user', text: '迁移前消息', createdAt: 1000 })
  await legacy.flushAll()
  // Simulate genuine pre-v20 on-disk record: hidden hubSessionId, no anchorSessionId.
  {
    const p = path.join(ec, 'groups-index.json')
    const idx = JSON.parse(fs.readFileSync(p, 'utf8'))
    delete idx.groups[0].anchorSessionId
    idx.groups[0].hubSessionId = 'session-a390-route'
    fs.writeFileSync(p, JSON.stringify(idx, null, 2), 'utf8')
  }

  const store = createGroupStore(ec, { layout: 'rooms' })
  let seq = 0
  const anchorCalls = []
  const runner = createGroupRunner({
    store,
    autoSeed: false,
    createHub: async (cwd) => { seq += 1; return { sessionId: seq <= 1 && false ? 'x' : `session-new-${seq}`, cwd } },
    adapters: {
      deepseek: { isAvailable: () => true, async callLocal() { return { text: 'DS OK' } }, cancelLocal() {} },
      gemini: { isAvailable: () => true, async call() { return { text: 'Gemini OK' } }, cancel() {} },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())
  const resource = createGroupResource({
    store, runner, now: () => 5000,
    resolveCwdForSession: async (sid) => { anchorCalls.push(sid); return sid === 'session-native-route' ? wd : null },
    getRelayBridge: () => null,
    server: { getPort: () => 18080, getProtocol: () => 'http:' },
  })

  // Rooms snapshot lists migrated room + hidden ids (v20: only clarify; legacy hubSessionId is ignored/dropped).
  const snap0 = await resource(makeReq('GET', '/agy-panel/api/rooms/snapshot'))
  assert.equal(snap0.status, 200)
  const s0 = await snap0.json()
  assert.equal(s0.rooms.length, 1)
  assert.equal(s0.rooms[0].id, old.id)
  assert.equal(s0.rooms[0].kind, 'legacy-group')
  assert.equal(s0.rooms[0].lastMode, 'group')
  assert.deepEqual(s0.hiddenSessionIds.sort(), ['session-e09-route'])
  assert.equal((await store.getGroupDetail(old.id)).messages[0].text, '迁移前消息')

  // Legacy room first private use claims a fresh anchor; never hides the anchor; idempotent.
  const a1 = await resource(makeReq('POST', '/agy-panel/api/rooms/anchor', { headers: POST_HEADERS, body: { room_id: old.id } }))
  assert.equal(a1.status, 200)
  const a1j = await a1.json()
  assert.equal(a1j.anchor_session_id, 'session-new-1')
  assert.equal(store.getGroupMeta(old.id).anchorSessionId, 'session-new-1')
  const a2 = await resource(makeReq('POST', '/agy-panel/api/rooms/anchor', { headers: POST_HEADERS, body: { room_id: old.id } }))
  assert.equal(a2.status, 200)
  assert.equal((await a2.json()).anchor_session_id, 'session-new-1')
  assert.equal(seq, 1, 'anchor is created once')
  const s1 = await (await resource(makeReq('GET', '/agy-panel/api/rooms/snapshot'))).json()
  assert.deepEqual(s1.hiddenSessionIds.sort(), ['session-e09-route'])
  assert.equal(s1.hiddenSessionIds.includes('session-new-1'), false)

  // Native room: mode update lazily materializes metadata only, no hub yet.
  const anchor = 'session-native-route'
  const roomId = deriveRoomId(anchor)
  const modeRes = await resource(makeReq('POST', '/agy-panel/api/rooms/mode', {
    headers: POST_HEADERS,
    body: { room_id: roomId, anchor_session_id: anchor, title: '原生房间', mode: 'group' },
  }))
  assert.equal(modeRes.status, 200)
  assert.equal((await modeRes.json()).room.kind, 'native')
  assert.equal(store.getGroupMeta(roomId).hubSessionId, undefined)
  assert.equal(store.getGroupMeta(roomId).lastMode, 'group')
  assert.equal(seq, 1, 'mode update must not create a hub')

  // Group snapshot lazily ensures the native room and returns hidden ids.
  const gsnap = await resource(makeReq('GET', `/agy-panel/api/group/snapshot?group_id=${roomId}&anchor_session_id=${anchor}`))
  assert.equal(gsnap.status, 200)
  const gsj = await gsnap.json()
  assert.equal(gsj.group.id, roomId)
  assert.equal(gsj.group.name, '原生房间')
  assert.equal(gsj.hiddenSessionIds.includes('session-new-1'), false)
  assert.equal(seq, 1, 'opening group mode does not create a hub/clarify')

  // v20 first send: runs directly on the room's anchor S; no hidden hub is minted and no internal id is added.
  const sendRes = await resource(makeReq('POST', '/agy-panel/api/group/send', {
    headers: POST_HEADERS,
    body: { group_id: roomId, anchor_session_id: anchor, text: '只回复 OK' },
  }))
  assert.equal(sendRes.status, 200)
  await runner.waitIdle()
  assert.equal(store.getGroupMeta(roomId).hubSessionId, undefined)
  assert.equal(seq, 1, 'no hidden hub creation on first send')
  const s2 = await (await resource(makeReq('GET', '/agy-panel/api/rooms/snapshot'))).json()
  assert.equal(s2.rooms.length, 2)
  assert.equal(s2.hiddenSessionIds.includes('session-new-2'), false)
  assert.equal(s2.hiddenSessionIds.includes(anchor), false, 'private anchor is a room row, not hidden')
  assert.equal(anchorCalls.includes('session-native-route'), true)

  // A mismatched r-id/anchor is rejected, not silently written under another room.
  const bad = await resource(makeReq('POST', '/agy-panel/api/rooms/mode', {
    headers: POST_HEADERS,
    body: { room_id: deriveRoomId('session-someone-else'), anchor_session_id: anchor, mode: 'dm:gemini' },
  }))
  assert.equal(bad.status, 400)
  assert.equal((await bad.json()).code, 'ROOM_ID_MISMATCH')
})

test('POST /api/rooms/new creates an embedded native room anchor using room/source/default cwd, creates no hub/clarify, and reports failures', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const wdRoom = path.join(dir, 'room-ws')
  const wdSource = path.join(dir, 'source-ws')
  const wdDefault = path.join(dir, 'default-ws')
  for (const d of [wdRoom, wdSource, wdDefault]) fs.mkdirSync(d, { recursive: true })
  const store = createGroupStore(path.join(dir, 'ec'), { layout: 'rooms' })
  const roomAnchor = 'session-room-anchor'
  const roomId = deriveRoomId(roomAnchor)
  store.ensureNativeRoom({ roomId, anchorSessionId: roomAnchor, cwd: wdRoom, title: '已有房间' })
  const calls = []
  let seq = 0
  let failNext = false
  const runner = createGroupRunner({
    store,
    autoSeed: false,
    resolveDefaultCwd: async () => wdDefault,
    createHub: async (cwd) => {
      calls.push(cwd)
      if (failNext) throw new Error('simulated create failure')
      seq += 1
      return { sessionId: `session-created-${seq}`, cwd }
    },
    adapters: {
      deepseek: { isAvailable: () => false },
      gemini: { isAvailable: () => false },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())
  const resource = createGroupResource({
    store, runner, now: () => 5000,
    resolveCwdForSession: async (sid) => (sid === 'session-source-anchor' ? wdSource : null),
    getRelayBridge: () => null,
    server: { getPort: () => 18080, getProtocol: () => 'http:' },
  })
  const postNew = (body) => resource(makeReq('POST', '/agy-panel/api/rooms/new', { headers: POST_HEADERS, body }))

  // Explicit source session decides the new room's workspace.
  const fromSource = await postNew({ source_session_id: 'session-source-anchor' })
  assert.equal(fromSource.status, 200)
  const js = await fromSource.json()
  assert.deepEqual(js, { ok: true, anchor_session_id: 'session-created-1', session_id: 'session-created-1', cwd: wdSource })
  assert.equal(calls[0], wdSource)

  // Existing room metadata (e.g., a migrated legacy room) wins over source.
  const fromRoom = await postNew({ room_id: roomId, source_session_id: 'session-source-anchor' })
  assert.equal(fromRoom.status, 200)
  assert.equal((await fromRoom.json()).anchor_session_id, 'session-created-2')
  assert.equal(calls[1], wdRoom)

  // No hint: validated default cwd is used.
  const fromDefault = await postNew({})
  assert.equal(fromDefault.status, 200)
  assert.equal((await fromDefault.json()).anchor_session_id, 'session-created-3')
  assert.equal(calls[2], wdDefault)

  // New rooms are plain native anchors: no room meta, hub, clarify or hidden id
  // is allocated until the room actually enters group mode or sends.
  assert.equal(store.listGroupSummaries().length, 1)
  assert.equal(store.getGroupMeta(roomId).hubSessionId, undefined)
  const hidden = store.listInternalSessionIds()
  assert.equal(hidden.includes('session-created-1'), false)
  assert.equal(hidden.includes('session-created-2'), false)
  assert.equal(hidden.includes('session-created-3'), false)

  // Host failure stays a controlled 503 with a stable code and no partial record.
  failNext = true
  const failed = await postNew({ source_session_id: 'session-source-anchor' })
  assert.equal(failed.status, 503)
  assert.equal((await failed.json()).code, 'ROOM_CREATE_FAILED')
  assert.equal(store.listGroupSummaries().length, 1)
})
