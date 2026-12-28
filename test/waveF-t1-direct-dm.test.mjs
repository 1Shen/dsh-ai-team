import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { openDb } from '../gateway/db.mjs'
import { createGroupStore } from '../gateway/repo-rooms.mjs'
import { createGroupRunner } from '../gateway/runner.mjs'
import { createGroupResource, GROUP_WRITE_PATHS } from '../gateway/routes-group.mjs'
import { createDirectDm, DIRECT_DM_EMPLOYEES, dmWorkspaceDir } from '../gateway/direct-dm.mjs'
import { createFsReveal } from '../gateway/fs-reveal.mjs'

function makeReq(method, urlPath, body = null) {
  const raw = body === null ? '' : (typeof body === 'string' ? body : JSON.stringify(body))
  return {
    method,
    url: 'http://127.0.0.1:18080' + urlPath,
    headers: new Headers({ host: '127.0.0.1:18080', 'content-type': 'application/json', 'x-dsh-employee-center': '1' }),
    async text() { return raw },
  }
}

test('waveF T1 directDm: fixed 4 employees, virtual anchors, DeepSeek real anchor create/reset/retire, list shape', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-direct-dm-'))
  const groupDir = path.join(root, 'employee-center')
  const db = openDb(path.join(root, 'gateway.db'))
  let seq = 0
  const created = []
  const direct = createDirectDm({ db, groupDir, createSession: async cwd => { created.push(cwd); seq += 1; return { sessionId: 'ds-direct-' + seq, cwd } } })
  t.after(() => { db.close(); fs.rmSync(root, { recursive: true, force: true }) })
  assert.deepEqual(DIRECT_DM_EMPLOYEES, ['deepseek', 'gemini', 'codex', 'ds_intranet'])
  assert.equal(dmWorkspaceDir(groupDir, 'gemini'), path.join(groupDir, 'dm-workspaces', 'gemini'))

  const listed0 = direct.list()
  assert.equal(listed0.ok, true)
  assert.equal(listed0.items.length, 4)
  for (const item of listed0.items) {
    assert.equal(fs.statSync(item.cwd).isDirectory(), true)
    assert.equal(item.cwd, dmWorkspaceDir(groupDir, item.employee_id))
  }
  assert.deepEqual(listed0.items.map(x => x.employee_id), ['deepseek', 'gemini', 'codex', 'ds_intranet'])
  assert.equal(listed0.items[0].anchor_session_id, '')
  assert.equal(listed0.items[1].anchor_session_id, 'direct-gemini')
  assert.equal(listed0.items[2].anchor_session_id, 'direct-codex')
  assert.equal(listed0.items[3].anchor_session_id, 'direct-intranet')

  await assert.rejects(() => direct.ensure({ employee_id: 'nobody' }), e => e.status === 400 && e.code === 'INVALID_EMPLOYEE')
  for (const [emp, anchor] of [['gemini', 'direct-gemini'], ['codex', 'direct-codex'], ['ds_intranet', 'direct-intranet']]) {
    const res = await direct.ensure({ employee_id: emp, reset: true })
    assert.equal(res.ok, true)
    assert.equal(res.employee_id, emp)
    assert.equal(res.anchor_session_id, anchor)
    assert.equal(res.cwd, dmWorkspaceDir(groupDir, emp))
    assert.equal(fs.statSync(res.cwd).isDirectory(), true)
    assert.equal(created.length, 0, 'virtual employees never create a DSH session')
  }

  const first = await direct.ensure({ employee_id: 'deepseek' })
  assert.equal(first.anchor_session_id, 'ds-direct-1')
  assert.equal(first.cwd, dmWorkspaceDir(groupDir, 'deepseek'))
  assert.equal(first.reset, false)
  assert.equal(created.length, 1)
  const second = await direct.ensure({ employee_id: 'deepseek' })
  assert.equal(second.anchor_session_id, 'ds-direct-1', 'reuses the stored anchor without reset')
  assert.equal(created.length, 1)
  const listed1 = direct.list()
  assert.equal(listed1.items[0].anchor_session_id, 'ds-direct-1')
  assert.ok(listed1.items[0].updated_at)
  assert.deepEqual(direct.hiddenSessionIds(), ['ds-direct-1'])

  const reset = await direct.ensure({ employee_id: 'deepseek', reset: true })
  assert.equal(reset.anchor_session_id, 'ds-direct-2')
  assert.equal(reset.reset, true)
  assert.equal(created.length, 2)
  assert.deepEqual(direct.hiddenSessionIds(), ['ds-direct-2', 'ds-direct-1'])
  const third = await direct.ensure({ employee_id: 'deepseek' })
  assert.equal(third.anchor_session_id, 'ds-direct-2')

  const resolved = direct.resolveAnchor('direct-gemini')
  assert.equal(resolved.cwd, dmWorkspaceDir(groupDir, 'gemini'))
  assert.equal(resolved.employeeId, 'gemini')
  assert.equal(direct.resolveAnchor('ds-direct-2').cwd, dmWorkspaceDir(groupDir, 'deepseek'))
  assert.equal(direct.resolveAnchor('unknown-anchor'), null)
  assert.equal(direct.resolveAnchor(''), null)
  const listed2 = direct.list({ isRunning: (emp, id) => emp === 'gemini' && id === 'direct-gemini' })
  assert.equal(listed2.items.find(x => x.employee_id === 'gemini').running, true)
  assert.equal(listed2.items.find(x => x.employee_id === 'codex').running, false)
})

function makeRouteEnv(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-waveF-routes-'))
  const groupDir = path.join(root, 'employee-center')
  const workspace = path.join(root, 'ws-explicit')
  fs.mkdirSync(workspace, { recursive: true })
  const store = createGroupStore(groupDir)
  const db = openDb(path.join(root, 'gateway.db'))
  let seq = 0
  const directDm = createDirectDm({ db, groupDir, createSession: async cwd => ({ sessionId: 'ds-route-' + (++seq), cwd }) })
  const runner = createGroupRunner({
    store, autoSeed: false,
    createHub: async cwd => { seq += 1; return { sessionId: 'anchor-free-' + seq, cwd } },
    resolveDefaultCwd: async () => workspace,
    adapters: {
      deepseek: { isAvailable: () => false }, gemini: { isAvailable: () => false },
      codex: { isAvailable: () => false }, relay: { isAvailable: () => false },
    },
  })
  const spawns = []
  const fsReveal = createFsReveal({
    store, platform: 'win32', spawnExplorer: async c => { spawns.push(c) },
    resolveCwdForAnchor: async id => (id === 'direct-gemini' ? workspace : null),
  })
  const resource = createGroupResource({
    store, runner, server: { getPort: () => 18080, getProtocol: () => 'http:' },
    directDm, fsReveal, resolveCwdForSession: async id => (id === 'direct-gemini' ? workspace : null),
  })
  t.after(async () => {
    runner.stop()
    await store.flushAll()
    db.close()
    fs.rmSync(root, { recursive: true, force: true })
  })
  return { root, groupDir, workspace, store, directDm, runner, resource, spawns }
}

test('waveF T1 routes: /api/direct-dm/list|ensure wired, invalid employee rejected, list includes hidden direct anchors', async (t) => {
  const env = makeRouteEnv(t)
  assert.ok(GROUP_WRITE_PATHS.includes('/agy-panel/api/direct-dm/ensure'))
  const listRes = await env.resource(makeReq('GET', '/agy-panel/api/direct-dm/list'))
  assert.equal(listRes.status, 200)
  const list = await listRes.json()
  assert.equal(list.ok, true)
  assert.equal(list.items.length, 4)
  assert.equal(list.items[1].anchor_session_id, 'direct-gemini')
  const ensureRes = await env.resource(makeReq('POST', '/agy-panel/api/direct-dm/ensure', { employee_id: 'deepseek' }))
  assert.equal(ensureRes.status, 200)
  const ensured = await ensureRes.json()
  assert.equal(ensured.anchor_session_id.startsWith('ds-route-'), true)
  assert.equal(ensured.cwd, path.join(env.groupDir, 'dm-workspaces', 'deepseek'))
  const bad = await env.resource(makeReq('POST', '/agy-panel/api/direct-dm/ensure', { employee_id: 'ghost' }))
  assert.equal(bad.status, 400)
  assert.equal((await bad.json()).code, 'INVALID_EMPLOYEE')
  // Hidden ids include the DeepSeek direct anchors (current + retired).
  const resetRes = await env.resource(makeReq('POST', '/agy-panel/api/direct-dm/ensure', { employee_id: 'deepseek', reset: true }))
  const reset = await resetRes.json()
  assert.notEqual(reset.anchor_session_id, ensured.anchor_session_id)
  const snap = await (await env.resource(makeReq('GET', '/agy-panel/api/rooms/snapshot'))).json()
  assert.ok(snap.hiddenSessionIds.includes(ensured.anchor_session_id))
  assert.ok(snap.hiddenSessionIds.includes(reset.anchor_session_id))
  // fs-reveal relative path under a direct anchor resolves via resolveCwdForAnchor.
  fs.writeFileSync(path.join(env.workspace, 'note.md'), 'n', 'utf8')
  const reveal = await env.resource(makeReq('POST', '/agy-panel/api/fs/reveal', { path: 'note.md', anchor_session_id: 'direct-gemini' }))
  assert.equal(reveal.status, 200)
  const revealed = await reveal.json()
  assert.equal(revealed.path, fs.realpathSync(path.join(env.workspace, 'note.md')))
  assert.equal(env.spawns.length, 1)
})

test('waveF T1 group create: explicit cwd accepted, invalid cwd (UNC/relative/missing/file/ADS) returns 400 INVALID_CWD, name 1–80', async (t) => {
  const env = makeRouteEnv(t)
  const okRes = await env.resource(makeReq('POST', '/agy-panel/api/group/create', { name: '显式目录群', cwd: env.workspace }))
  assert.equal(okRes.status, 200)
  const ok = await okRes.json()
  assert.equal(ok.ok, true)
  assert.equal(ok.group.cwd, path.join(env.workspace))
  assert.equal(ok.group.name, '显式目录群')
  assert.equal(env.store.getGroupMeta(ok.group.id).cwd, env.workspace)

  const notDir = path.join(env.root, 'plain.txt')
  fs.writeFileSync(notDir, 'x', 'utf8')
  const invalidCases = [
    { name: '坏目录', cwd: '\\\\server\\share\\dir' },
    { name: '坏目录', cwd: 'relative\\dir' },
    { name: '坏目录', cwd: path.join(env.root, 'missing-dir') },
    { name: '坏目录', cwd: notDir },
    { name: '坏目录', cwd: env.workspace + ':ads' },
    { name: '坏目录', cwd: '' },
    { name: '坏目录', cwd: 123 },
  ]
  for (const body of invalidCases) {
    const res = await env.resource(makeReq('POST', '/agy-panel/api/group/create', body))
    assert.equal(res.status, 400, JSON.stringify(body))
    assert.equal((await res.json()).code, 'INVALID_CWD', JSON.stringify(body))
  }
  const emptyName = await env.resource(makeReq('POST', '/agy-panel/api/group/create', { name: '   ', cwd: env.workspace }))
  assert.equal(emptyName.status, 400)
  assert.equal((await emptyName.json()).code, 'INVALID_NAME')
  const longName = await env.resource(makeReq('POST', '/agy-panel/api/group/create', { name: '群'.repeat(81), cwd: env.workspace }))
  assert.equal(longName.status, 400)
  assert.equal((await longName.json()).code, 'INVALID_NAME')
  const name80 = '群'.repeat(80)
  const maxRes = await env.resource(makeReq('POST', '/agy-panel/api/group/create', { name: name80, cwd: env.workspace }))
  assert.equal(maxRes.status, 200)
  const maxBody = await maxRes.json()
  assert.equal(maxBody.group.name.length, 80)
  // Omitted name keeps the legacy fallback and omitted cwd still uses source/default resolution.
  const fallback = await env.resource(makeReq('POST', '/agy-panel/api/group/create', {}))
  const fallbackBody = await fallback.json()
  assert.equal(fallback.status, 200, JSON.stringify(fallbackBody))
  assert.equal(fallbackBody.group.cwd, env.workspace)
})

test('waveF T1 archive: pure plugin archive/unarchive roundtrip keeps fields, list/snapshot always carry archived boolean', async (t) => {
  const env = makeRouteEnv(t)
  const created = await (await env.resource(makeReq('POST', '/agy-panel/api/group/create', { name: '归档群', cwd: env.workspace }))).json()
  const id = created.group.id
  const before = env.store.getGroupMeta(id)
  assert.equal(before.archived, undefined)
  const arch = await env.resource(makeReq('POST', '/agy-panel/api/rooms/archive', { room_id: id, archived: true }))
  assert.equal(arch.status, 200)
  const archBody = await arch.json()
  assert.equal(archBody.room.archived, true)
  const afterArch = env.store.getGroupMeta(id)
  for (const key of ['id', 'name', 'cwd', 'anchorSessionId', 'members', 'createdAt', 'synthesis', 'autoHandoff', 'autoHandoffMaxHops', 'codexSandbox']) {
    assert.deepEqual(afterArch[key], before[key], 'archive must not change ' + key)
  }
  const list = await (await env.resource(makeReq('GET', '/agy-panel/api/rooms/list'))).json()
  assert.equal(list.rooms.find(r => r.id === id).archived, true)
  const snap = await (await env.resource(makeReq('GET', '/agy-panel/api/rooms/snapshot'))).json()
  assert.equal(snap.rooms.find(r => r.id === id).archived, true, 'archived rooms stay in snapshot; frontend toggles visibility')
  const unarch = await env.resource(makeReq('POST', '/agy-panel/api/rooms/archive', { room_id: id, archived: false }))
  assert.equal(unarch.status, 200)
  assert.equal((await unarch.json()).room.archived, false)
  const afterUn = env.store.getGroupMeta(id)
  assert.equal(afterUn.archived, false)
  for (const key of ['id', 'name', 'cwd', 'anchorSessionId', 'members', 'createdAt']) {
    assert.deepEqual(afterUn[key], before[key], 'unarchive must not change ' + key)
  }
  const list2 = await (await env.resource(makeReq('GET', '/agy-panel/api/rooms/list'))).json()
  assert.equal(list2.rooms.find(r => r.id === id).archived, false)
})
