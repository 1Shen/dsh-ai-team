import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createGroupStore } from '../gateway/repo-rooms.mjs'
import { createGroupRunner } from '../gateway/runner.mjs'
import { createGroupResource, GROUP_WRITE_PATHS } from '../gateway/routes-group.mjs'
import { EventEmitter } from 'node:events'
import { defaultReveal, createFsReveal, normalizeRevealPath } from '../gateway/fs-reveal.mjs'
import { deriveRoomId } from '../gateway/routing.mjs'

function makeEnv(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-fs-reveal-'))
  const workspace = path.join(root, 'workspace')
  const outside = path.join(root, 'outside')
  fs.mkdirSync(workspace, { recursive: true })
  fs.mkdirSync(outside, { recursive: true })
  const store = createGroupStore(path.join(root, 'employee-center'))
  const g = store.createGroup({ name: '定位群', anchorSessionId: 'anchor-reveal', cwd: workspace })
  const spawns = []
  const fsReveal = createFsReveal({
    store, groupDir: path.join(root, 'employee-center'), dataDir: path.join(root, 'team-gateway'), platform: 'win32',
    spawnExplorer: async call => { spawns.push(call) },
  })
  t.after(async () => {
    await store.flushAll()
    fs.rmSync(root, { recursive: true, force: true })
  })
  return { root, workspace, outside, store, g, spawns, fsReveal }
}

test('fs-reveal normalizeRevealPath: file:// decoding, anchors, unicode/spaces, relative cwd and unsafe inputs', () => {
  for (const value of ['file:///C:/work/a%00.txt', 'file:///C:/work/a%0a.txt', '/\\server/share/a']) {
    assert.throws(() => normalizeRevealPath(value), {code:'INVALID_PATH'})
  }
  assert.throws(() => normalizeRevealPath('a.md', '\\\\server\\share'), {code:'INVALID_PATH'})
  const fileUrl = 'file:///C:/work/%E6%8A%A5%E5%91%8A%20a.md#L10-L20'
  assert.equal(normalizeRevealPath(fileUrl), 'C:\\work\\报告 a.md')
  assert.equal(normalizeRevealPath('file:///C:/work/plain.md'), 'C:\\work\\plain.md')
  assert.equal(normalizeRevealPath('docs/reports/a.md', 'C:\\work\\proj'), path.resolve('C:\\work\\proj', 'docs/reports/a.md'))
  assert.throws(() => normalizeRevealPath('docs/a.md', ''), e => e.status === 400 && e.code === 'CWD_UNAVAILABLE')
  assert.throws(() => normalizeRevealPath(''), e => e.status === 400 && e.code === 'INVALID_PATH')
  assert.throws(() => normalizeRevealPath('   '), e => e.status === 400 && e.code === 'INVALID_PATH')
  assert.throws(() => normalizeRevealPath('C:\\work\\a\0.md'), e => e.status === 400 && e.code === 'INVALID_PATH')
  assert.throws(() => normalizeRevealPath('C:\\' + 'a'.repeat(1025)), e => e.status === 400 && e.code === 'INVALID_PATH')
  assert.throws(() => normalizeRevealPath('\\\\server\\share\\a.md'), e => e.status === 400 && e.code === 'INVALID_PATH')
  assert.throws(() => normalizeRevealPath('//server/share/a.md'), e => e.status === 400 && e.code === 'INVALID_PATH')
  assert.throws(() => normalizeRevealPath('https://example.com/a.md'), e => e.status === 400 && e.code === 'INVALID_PATH')
})

test('fs-reveal: file inside room cwd reveals via explorer /select, directories open directly; result shape exact', async (t) => {
  const env = makeEnv(t)
  const file = path.join(env.workspace, 'docs', '报告 a.md')
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, '# hi', 'utf8')
  const fileUrl = 'file:///' + encodeURI(file.replace(/\\/g, '/')) + '#L10-L20'
  const res = await env.fsReveal.reveal({ path: fileUrl, group_id: env.g.id })
  assert.equal(res.ok, true)
  assert.equal(res.revealed, true)
  assert.equal(res.isDirectory, false)
  assert.equal(res.path, fs.realpathSync(file))
  assert.equal(env.spawns.length, 1)
  assert.deepEqual(env.spawns[0], { target: fs.realpathSync(file), isDirectory: false, platform: 'win32' })

  const dirRes = await env.fsReveal.reveal({ path: env.workspace, group_id: env.g.id })
  assert.equal(dirRes.isDirectory, true)
  assert.equal(env.spawns.length, 2)
  assert.equal(env.spawns[1].isDirectory, true)
  assert.equal(env.spawns[1].target, fs.realpathSync(env.workspace))

  const rel = await env.fsReveal.reveal({ path: 'docs/报告 a.md', group_id: env.g.id })
  assert.equal(rel.path, fs.realpathSync(file))
  assert.equal(env.spawns.length, 3)
})

test('fs-reveal: any existing local path reveals, missing is 404, UNC is 400, spawn failure is REVEAL_FAILED, no target execution', async (t) => {
  const env = makeEnv(t)
  const external = path.join(env.outside, 'external.txt')
  fs.writeFileSync(external, 'ok', 'utf8')
  const extRes = await env.fsReveal.reveal({ path: external, group_id: env.g.id })
  assert.equal(extRes.ok, true)
  assert.equal(extRes.path, fs.realpathSync(external))
  const relExtRes = await env.fsReveal.reveal({ path: '../outside/external.txt', group_id: env.g.id })
  assert.equal(relExtRes.path, fs.realpathSync(external))
  assert.equal(env.spawns.length, 2)
  await assert.rejects(() => env.fsReveal.reveal({ path: '\\\\server\\share\\a.md', group_id: env.g.id }), e => e.status === 400 && e.code === 'INVALID_PATH')
  await assert.rejects(() => env.fsReveal.reveal({ path: path.join(env.workspace, 'missing.md'), group_id: env.g.id }), e => e.status === 404 && e.code === 'FILE_NOT_FOUND')
  assert.equal(env.spawns.length, 2)
  const failing = createFsReveal({ store: env.store, platform: 'win32', spawnExplorer: async () => { throw new Error('spawn failed') } })
  const inside = path.join(env.workspace, 'ok.md')
  fs.writeFileSync(inside, 'x', 'utf8')
  await assert.rejects(() => failing.reveal({ path: inside, group_id: env.g.id }), e => e.status === 500 && e.code === 'REVEAL_FAILED')
})

test('fs-reveal: allowed roots include groupDir/dataDir and other rooms cwd; relative paths resolve against the requesting room', async (t) => {
  const env = makeEnv(t)
  const groupDirFile = path.join(env.root, 'employee-center', 'personas', 'deepseek.md')
  fs.mkdirSync(path.dirname(groupDirFile), { recursive: true })
  fs.writeFileSync(groupDirFile, 'persona', 'utf8')
  const res = await env.fsReveal.reveal({ path: groupDirFile, group_id: env.g.id })
  assert.equal(res.path, fs.realpathSync(groupDirFile))
  const dataDirFile = path.join(env.root, 'team-gateway', 'note.json')
  fs.mkdirSync(path.dirname(dataDirFile), { recursive: true })
  fs.writeFileSync(dataDirFile, '{}', 'utf8')
  const res2 = await env.fsReveal.reveal({ path: dataDirFile, group_id: env.g.id })
  assert.equal(res2.path, fs.realpathSync(dataDirFile))
  // A second room's cwd is also allowed even when the request names another room.
  const workspace2 = path.join(env.root, 'workspace-2')
  fs.mkdirSync(workspace2, { recursive: true })
  const g2 = env.store.createGroup({ name: '第二群', anchorSessionId: 'anchor-reveal-2', cwd: workspace2 })
  const otherRoomFile = path.join(workspace2, 'a.ts')
  fs.writeFileSync(otherRoomFile, 'x', 'utf8')
  const res3 = await env.fsReveal.reveal({ path: otherRoomFile, group_id: env.g.id })
  assert.equal(res3.path, fs.realpathSync(otherRoomFile))
  // Relative path uses the requesting room's cwd.
  const own1 = path.join(env.workspace, 'own.md')
  const own2 = path.join(workspace2, 'own.md')
  fs.writeFileSync(own1, 'own-1', 'utf8')
  fs.writeFileSync(own2, 'own-2', 'utf8')
  const res4 = await env.fsReveal.reveal({ path: 'own.md', group_id: env.g.id })
  assert.equal(res4.path, fs.realpathSync(own1))
  const res5 = await env.fsReveal.reveal({ path: 'own.md', group_id: g2.id })
  assert.equal(res5.path, fs.realpathSync(own2))
})

test('fs-reveal: anchor_session_id resolves a native rooms-layout room cwd for relative paths', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-fs-reveal-anchor-'))
  const workspace = path.join(root, 'ws')
  fs.mkdirSync(workspace, { recursive: true })
  fs.writeFileSync(path.join(workspace, 'note.md'), 'n', 'utf8')
  const store = createGroupStore(path.join(root, 'ec'), { layout: 'rooms' })
  const anchor = 'anchor-reveal-native'
  const roomId = deriveRoomId(anchor)
  store.ensureNativeRoom({ roomId, anchorSessionId: anchor, cwd: workspace, title: '原生房间' })
  t.after(async () => {
    await store.flushAll()
    fs.rmSync(root, { recursive: true, force: true })
  })
  const spawns = []
  const api = createFsReveal({ store, groupDir: path.join(root, 'ec'), dataDir: path.join(root, 'gw'), platform: 'win32', spawnExplorer: async c => { spawns.push(c) } })
  const res = await api.reveal({ path: 'note.md', anchor_session_id: anchor })
  assert.equal(res.path, fs.realpathSync(path.join(workspace, 'note.md')))
  assert.equal(spawns.length, 1)
})

test('fs-reveal route: POST /agy-panel/api/fs/reveal is a registered write path and returns reveal result; failures map to controlled status/code', async (t) => {
  const env = makeEnv(t)
  assert.ok(GROUP_WRITE_PATHS.includes('/agy-panel/api/fs/reveal'))
  const runner = createGroupRunner({
    store: env.store, autoSeed: false,
    adapters: {
      deepseek: { isAvailable: () => false },
      gemini: { isAvailable: () => false },
      codex: { isAvailable: () => false },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())
  const resource = createGroupResource({ store: env.store, runner, server: { getPort: () => 18080, getProtocol: () => 'http:' }, fsReveal: env.fsReveal })
  const req = (pathname, body) => new Request('http://127.0.0.1:18080' + pathname, {
    method: 'POST',
    headers: { host: '127.0.0.1:18080', 'content-type': 'application/json', 'x-dsh-employee-center': '1' },
    body: JSON.stringify(body),
  })
  const inside = path.join(env.workspace, 'docs', 'a.md')
  fs.mkdirSync(path.dirname(inside), { recursive: true })
  fs.writeFileSync(inside, 'a', 'utf8')
  const okRes = await resource(req('/agy-panel/api/fs/reveal', { path: 'docs/a.md', group_id: env.g.id }))
  assert.equal(okRes.status, 200)
  const okBody = await okRes.json()
  assert.equal(okBody.ok, true)
  assert.equal(okBody.revealed, true)
  assert.equal(okBody.isDirectory, false)
  assert.equal(okBody.path, fs.realpathSync(inside))
  assert.equal(env.spawns.length, 1)

  const external = path.join(env.outside, 'external.md')
  fs.writeFileSync(external, 's', 'utf8')
  const extRes = await resource(req('/agy-panel/api/fs/reveal', { path: external, group_id: env.g.id }))
  assert.equal(extRes.status, 200)
  assert.equal((await extRes.json()).path, fs.realpathSync(external))
  const uncRes = await resource(req('/agy-panel/api/fs/reveal', { path: '\\\\server\\share\\a.md', group_id: env.g.id }))
  assert.equal(uncRes.status, 400)
  assert.equal((await uncRes.json()).code, 'INVALID_PATH')
  const missRes = await resource(req('/agy-panel/api/fs/reveal', { path: 'nope.md', group_id: env.g.id }))
  assert.equal(missRes.status, 404)
  assert.equal((await missRes.json()).code, 'FILE_NOT_FOUND')
})

test('Explorer receives verbatim quoted paths with spaces, without a shell', async () => {
  const target = 'C:\\My Program File\\docs\\report.md'
  let unrefs = 0
  for (const dir of [true,false]) {
    const p = dir ? path.win32.dirname(target) : target
    await defaultReveal(p, dir, 'win32', (bin, args, opts) => {
      assert.equal(bin, 'explorer.exe')
      assert.deepEqual(args, [(dir ? '' : '/select,') + '"' + p + '"'])
      assert.deepEqual(opts, {windowsVerbatimArguments:true, windowsHide:false, stdio:'ignore'})
      const child = Object.assign(new EventEmitter(), {unref(){ unrefs++ }})
      queueMicrotask(() => child.emit('spawn'))
      return child
    })
  }
  assert.equal(unrefs, 2)
  for (const c of ['"', '\0']) await assert.rejects(defaultReveal(target+c, false, 'win32', assert.fail), {code:'INVALID_PATH'})
})
