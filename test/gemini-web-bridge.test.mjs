import vm from 'node:vm'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createGroupStore, deriveRoomId } from '../gateway/repo-rooms.mjs'
import { createGeminiWebBridge, findChrome } from '../gateway/ingest-report.mjs'
import { createGroupResource } from '../gateway/routes-group.mjs'

test('Chrome path priority', () => {
  assert.equal(findChrome({ DSH_CHROME_PATH: 'custom' }, () => true), 'custom')
  assert.equal(findChrome({}, file => file.includes('(x86)')), 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe')
  assert.equal(findChrome({}, () => false), undefined)
})

test('Gemini Web loopback integration', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-web-'))
  const store = createGroupStore(dir, { layout: 'rooms' })
  const { id } = store.createGroup({ name: 'Research', cwd: dir })
  let time = 1, launched = 0
  const bridge = createGeminiWebBridge({ store, dir, port: 0, now: () => time, launch: () => launched++ })
  t.after(async () => {
    bridge.close()
    await store.flushAll()
    fs.rmSync(dir, { recursive: true, force: true })
  })
  assert.ok(await bridge.start())
  const { port } = bridge.status()
  const base = 'http://127.0.0.1:' + port
  const origin = 'chrome-extension://' + 'a'.repeat(32)
  const headers = { origin }
  const get = name => fetch(base + '/bridge/' + name, { headers })
  const post = body => fetch(base + '/bridge/import', { headers, method: 'POST', body: JSON.stringify(body) })
  const resource = createGroupResource({ store, resolveCwdForSession: async sid => sid === 'fresh-session' ? dir : null, geminiWebBridge: bridge, server: { getPort: () => port, getProtocol: () => 'http:' } })
  const internal = (route, body) => resource(new Request(base + '/agy-panel/api/gemini-web/' + route, {
    headers: { host: '127.0.0.1:' + port, 'content-type': 'application/json', 'x-dsh-employee-center': '1' },
    method: body ? 'POST' : 'GET', body: JSON.stringify(body),
  }))
  await t.test('guarded pairing and CORS', async () => {
    assert.equal((await get('health')).status, 401)
    const status = await (await internal('status')).json()
    assert.ok(status.running && !('token' in status))
    const res = await internal('token', {})
    assert.equal(res.headers.get('cache-control'), 'no-store')
    headers['x-dsh-bridge-token'] = (await res.json()).token
    headers.origin = 'https://example.org'
    assert.equal((await get('health')).status, 403)
    headers.origin = origin
    assert.equal((await get('health')).headers.get('access-control-allow-origin'), origin)
    assert.equal((await get('health')).status, 200)
  })
  await t.test('queue is consumed once and expires in five minutes', async () => {
    assert.equal((await internal('active', { roomId: id })).status, 200)
    assert.equal((await (await get('health')).json()).activeRoomId, id)
    const send = () => internal('send-prompt', { prompt: 'topic', roomId: id, openWindow: true })
    const pull = async () => (await (await get('pending-prompt')).json()).item
    assert.equal((await send()).status, 200)
    assert.equal(launched, 1)
    assert.equal((await pull()).prompt, 'topic')
    assert.equal(await pull(), null)
    await send()
    time += 300000
    assert.equal(await pull(), null)
    assert.equal((await (await get('rooms')).json()).activeRoomId, id)
  })
  await t.test('import preserves Markdown and adds only a compact card', async () => {
    const markdown = '# Hello\n' + '中文'.repeat(500)
    const result = await (await post({ title: '../outside', markdown })).json()
    assert.match(result.reportRelPath, /^docs\/reports\/gemini-web-\d{8}-\d{6}-[a-f0-9]{4}\.md$/)
    const content = fs.readFileSync(path.join(dir, result.reportRelPath), 'utf8')
    assert.ok(content.startsWith('---') && content.endsWith(markdown))
    const { messages, runs } = store.getGroupDetail(id)
    assert.equal(runs.length, 0)
    assert.equal(messages.length, 1)
    assert.equal(messages[0].role, 'system')
    assert.equal(messages[0].meta.externalReport.charCount, markdown.length)
    assert.ok(messages[0].text.length < 400)
  })
  await t.test('rejects unknown rooms, empty, oversized and redirected destinations', async () => {
    assert.equal((await post({ roomId: '../', markdown: 'x' })).status, 400)
    assert.equal((await post({ markdown: '' })).status, 400)
    assert.equal((await post({ markdown: 'x'.repeat(2097152) })).status, 413)
    const cwd = fs.mkdtempSync(path.join(dir, 'nested-'))
    fs.symlinkSync(dir, path.join(cwd, 'docs'), 'junction')
    const other = store.createGroup({ name: 'other', cwd })
    assert.equal((await post({ roomId: other.id, markdown: 'x' })).status, 400)
  })
  await t.test('first prompt registers a new native room using the host workspace', async () => {
    const anchor_session_id = 'fresh-session'
    const roomId = deriveRoomId(anchor_session_id)
    const body = { roomId, anchor_session_id, prompt: 'edited', title: 'Fresh' }
    assert.equal((await internal('send-prompt', { ...body, anchor_session_id: 'missing' })).status, 400)
    assert.equal((await internal('send-prompt', body)).status, 200)
    assert.equal(store.getGroupMeta(roomId).cwd, dir)
    assert.equal((await (await get('pending-prompt')).json()).item.prompt, 'edited')
    assert.equal((await post({ roomId, markdown: 'report' })).status, 200)
    assert.equal(store.getGroupDetail(roomId).messages.length, 1)
  })
  await t.test('occupied port degrades and rotation revokes old pairing', async () => {
    const conflict = createGeminiWebBridge({ store, dir, port })
    assert.equal(await conflict.start(), false)
    assert.equal((await internal('token', { rotate: true })).status, 200)
    assert.equal((await get('health')).status, 401)
  })
})

test('extension worker uses only local routes and rejects redirects', async () => {
  const read = file => fs.readFileSync(new URL('../gemini-web-bridge/' + file, import.meta.url), 'utf8')
  const manifest = JSON.parse(read('manifest.json'))
  assert.deepEqual(manifest.permissions, ['storage', 'clipboardRead'])
  let listener, request, address = 'https://example.org'
  const chrome = {
    runtime: { id: 'test', onMessage: { addListener: fn => { listener = fn } } },
    storage: { local: { setAccessLevel() {}, get: async () => ({ address, token: crypto.randomUUID() }) } },
  }
  vm.runInNewContext(read('background.js'), {
    chrome, AbortSignal,
    fetch: async (url, options) => {
      request = { url, method: options.method, redirect: options.redirect }
      return { ok: true, json: async () => ({ ok: true }) }
    },
  })
  const send = route => new Promise(resolve => listener({ route }, { id: 'test' }, resolve))
  assert.equal((await send('health')).ok, false)
  assert.equal(request, undefined)
  address = 'http://127.0.0.1:47821'
  assert.ok((await send('import')).ok)
  assert.deepEqual(request, { url: address + '/bridge/import', method: 'POST', redirect: 'error' })
  assert.equal(listener({ route: '../private' }, { id: 'test' }, () => {}), undefined)
})

test('extension copies live edits and previews clipboard before importing', async () => {
  const elements = new Map()
  const get = key => {
    if (!elements.has(key)) elements.set(key, { hidden: true, id: key.slice(1) })
    return elements.get(key)
  }
  Object.assign(get('select'), { value: 'room', selectedOptions: [{ textContent: 'Room' }] })
  const editor = { innerText: 'draft', getClientRects: () => [1] }
  const imports = []
  let clipboard = ''
  const document = {
    createElement: () => ({ attachShadow: () => ({ querySelector: get }) }),
    body: { append() {} }, addEventListener() {}, hasFocus: () => true, querySelectorAll: () => [editor],
  }
  vm.runInNewContext(fs.readFileSync(new URL('../gemini-web-bridge/content.js', import.meta.url), 'utf8'), {
    document, window: { addEventListener() {} }, location: { origin: 'https://gemini.google.com', pathname: '/app' },
    navigator: { clipboard: { readText: async () => clipboard, writeText: async text => { clipboard = text } } },
    chrome: { runtime: { sendMessage: async ({ route, body }) => {
      if (route === 'import') imports.push(body)
      return { ok: true, item: { prompt: 'original' } }
    } } },
  })
  await new Promise(resolve => setImmediate(resolve))
  const click = id => get('#' + id).onclick({ isTrusted: true, currentTarget: get('#' + id) })
  editor.innerText = 'edited'
  await click('current')
  assert.equal(clipboard, 'edited')
  await click('paste')
  assert.equal(get('textarea').value, 'edited')
  await click('cancel')
  clipboard = 'new'
  await click('paste')
  assert.equal(get('textarea').value, 'new')
  assert.equal(imports.length, 0)
  get('textarea').value = 'confirmed'
  await click('confirm')
  assert.equal(imports.length, 1)
  assert.equal(imports[0].markdown, 'confirmed')
  assert.equal(get('textarea').value, '')
})
