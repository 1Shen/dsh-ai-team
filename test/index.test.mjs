import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import { apply } from '../index.js'

const PORT = 52735
const HOST = `127.0.0.1:${PORT}`
const ORIGIN = `http://${HOST}`

function fakeReq(method, url, headers = {}, body = '') {
  return { method, url, headers: new Headers(headers), async text() { return body } }
}

test('apply(): cold session cwd/title via Host services, send spawns fake relay with resolved cwd', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-ec-index-'))
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-ec-cold-'))
  const log = path.join(root, 'fake-relay-log.jsonl')
  const fakeRelay = path.join(root, 'fake-relay.py')
  fs.writeFileSync(fakeRelay, [
    'import json, os, sys',
    'rec = {"argv": sys.argv[1:], "stdin": sys.stdin.read(), "cwd": os.getcwd()}',
    'open(os.environ["FAKE_RELAY_LOG"], "a", encoding="utf-8").write(json.dumps(rec, ensure_ascii=False) + "\\n")',
    '',
  ].join('\n'), 'utf8')
  fs.writeFileSync(path.join(root, 'relay-state.json'), JSON.stringify({ version: 1, conversation_id: null, active_turn: null, turns: [], bindings: {} }))
  const oldLog = process.env.FAKE_RELAY_LOG
  process.env.FAKE_RELAY_LOG = log
  try {
    let disposed = 0
    const services = {
      sessions: { get: () => undefined },
      workingDirectory: { get: () => { throw new Error('no live session') } },
      sessionQuery: {
        observeSession: async (sid) => {
          if (sid !== 'session-cold') throw new Error('not found')
          return { header: { id: sid, cwd: work }, [Symbol.dispose]() { disposed += 1 } }
        },
        readTitle: async (sid) => sid === 'session-cold' ? { title: '冷会话标题' } : undefined,
      },
    }
    const routes = []
    const ctx = {
      webServer: {
        port: PORT,
        protocol: 'http:',
        register(r) { routes.push(r); return () => {} },
      },
      get(name) { return services[name] },
      effect(fn) { return fn() },
    }
    apply(ctx, { bridgeDir: root, relayPath: fakeRelay })
    const route = routes.find(r => r.path === '/agy-panel')
    assert.ok(route, 'route registered')
    assert.equal(route.kind, 'prefix')
    assert.equal(route.path, '/agy-panel')
    assert.equal(route.auth, 'required')
    assert.equal(typeof route.resource, 'function')
    // POST endpoints must be exact Node `handler` routes (webServer only sends GET/HEAD to `resource`).
    for (const p of ['/agy-panel/api/gemini/send', '/agy-panel/api/gemini/cancel', '/agy-panel/api/gemini/new']) {
      const wr = routes.find(r => r.path === p)
      assert.ok(wr, 'write route registered: ' + p)
      assert.equal(wr.kind, 'exact')
      assert.equal(wr.auth, 'required')
      assert.equal(typeof wr.handler, 'function')
      assert.equal('resource' in wr, false)
    }

    const snapRes = await route.resource(fakeReq('GET', `http://x/agy-panel/api/snapshot?dsh_session_id=session-cold`, { host: HOST }))
    assert.equal(snapRes.status, 200)
    const snap = await snapRes.json()
    assert.equal(snap.ok, true)
    assert.equal(snap.session.id, 'session-cold')
    assert.equal(snap.session.cwd, work)
    assert.equal(snap.session.title, '冷会话标题')
    assert.deepEqual(snap.turns, [])
    assert.equal(disposed, 1, 'cold observation is released')

    const sendRes = await route.resource(fakeReq('POST', 'http://x/agy-panel/api/gemini/send', {
      host: HOST, origin: ORIGIN, 'content-type': 'application/json',
    }, JSON.stringify({ dsh_session_id: 'session-cold', text: '  冷会话原文\n第二行  ' })))
    assert.equal(sendRes.status, 200)
    assert.deepEqual(await sendRes.json(), { ok: true, accepted: true })

    // Wait for the fake relay to finish writing its record.
    let lines = []
    for (let i = 0; i < 50; i++) {
      try {
        lines = fs.readFileSync(log, 'utf8').trim().split('\n').filter(Boolean)
        if (lines.length) break
      } catch { /* not written yet */ }
      await new Promise(resolve => setTimeout(resolve, 50))
    }
    assert.equal(lines.length, 1)
    const rec = JSON.parse(lines[0])
    assert.deepEqual(rec.argv, ['-', '--caller-session', 'session-cold', '--source', 'employee-center'])
    assert.equal(rec.stdin, '  冷会话原文\n第二行  ')
    assert.equal(path.resolve(rec.cwd).toLowerCase(), path.resolve(work).toLowerCase())

    const missing = await route.resource(fakeReq('POST', 'http://x/agy-panel/api/gemini/send', {
      host: HOST, origin: ORIGIN, 'content-type': 'application/json',
    }, JSON.stringify({ dsh_session_id: 'session-not-exist', text: 'hi' })))
    assert.equal(missing.status, 400)
    assert.equal((await missing.json()).code, 'SESSION_UNAVAILABLE')

    const bad = await route.resource(fakeReq('GET', `http://x/agy-panel/api/snapshot?dsh_session_id=${encodeURIComponent('../x')}`, { host: HOST }))
    assert.equal(bad.status, 400)

    // Node handler adapter: POST body forwarded, same-origin enforcement still applies.
    const sendHandler = routes.find(r => r.path === '/agy-panel/api/gemini/send').handler
    const nodeReq = Readable.from([Buffer.from(JSON.stringify({ dsh_session_id: 'session-cold', text: '来自 Node handler 的原文' }), 'utf8')])
    nodeReq.method = 'POST'
    nodeReq.url = '/agy-panel/api/gemini/send'
    nodeReq.headers = { host: HOST, origin: ORIGIN, 'content-type': 'application/json' }
    let nodeRes = null
    const makeRes = () => ({
      headersSent: false, status: 0, headers: {}, body: '',
      writeHead(status, headers) { this.status = status; this.headers = headers; this.headersSent = true },
      end(data) { if (data !== undefined) this.body += Buffer.isBuffer(data) ? data.toString('utf8') : String(data) },
    })
    nodeRes = makeRes()
    await sendHandler(nodeReq, nodeRes)
    assert.equal(nodeRes.status, 200)
    assert.deepEqual(JSON.parse(nodeRes.body), { ok: true, accepted: true })
    let lines2 = []
    for (let i = 0; i < 60; i++) {
      try {
        lines2 = fs.readFileSync(log, 'utf8').trim().split('\n').filter(Boolean)
        if (lines2.length >= 2) break
      } catch { /* not written yet */ }
      await new Promise(resolve => setTimeout(resolve, 50))
    }
    const rec2 = JSON.parse(lines2[lines2.length - 1])
    assert.equal(rec2.stdin, '来自 Node handler 的原文')
    assert.deepEqual(rec2.argv, ['-', '--caller-session', 'session-cold', '--source', 'employee-center'])

    // Cross-origin POST through the Node handler is rejected before spawning relay.
    const evilReq = Readable.from([Buffer.from('{"dsh_session_id":"session-cold","text":"x"}', 'utf8')])
    evilReq.method = 'POST'
    evilReq.url = '/agy-panel/api/gemini/send'
    evilReq.headers = { host: HOST, origin: 'http://evil.example', 'content-type': 'application/json' }
    const evilRes = makeRes()
    await sendHandler(evilReq, evilRes)
    assert.equal(evilRes.status, 403)
    assert.equal(JSON.parse(evilRes.body).ok, false)

    // DSH Desktop transport: no Origin header, but the renderer sends the
    // explicit non-simple marker header; the same-origin bridge request works.
    const desktopReq = Readable.from([Buffer.from(JSON.stringify({ dsh_session_id: 'session-cold', text: '桌面端桥接原文' }), 'utf8')])
    desktopReq.method = 'POST'
    desktopReq.url = '/agy-panel/api/gemini/send'
    desktopReq.headers = { host: HOST, 'content-type': 'application/json', accept: 'application/json', 'x-dsh-employee-center': '1', 'sec-fetch-mode': 'cors' }
    const desktopRes = makeRes()
    await sendHandler(desktopReq, desktopRes)
    assert.equal(desktopRes.status, 200)
    assert.deepEqual(JSON.parse(desktopRes.body), { ok: true, accepted: true })
    let lines3 = []
    for (let i = 0; i < 60; i++) {
      try {
        lines3 = fs.readFileSync(log, 'utf8').trim().split('\n').filter(Boolean)
        if (lines3.length >= 3) break
      } catch { /* not written yet */ }
      await new Promise(resolve => setTimeout(resolve, 50))
    }
    const rec3 = JSON.parse(lines3[lines3.length - 1])
    assert.equal(rec3.stdin, '桌面端桥接原文')
    assert.deepEqual(rec3.argv, ['-', '--caller-session', 'session-cold', '--source', 'employee-center'])
  } finally {
    if (oldLog === undefined) delete process.env.FAKE_RELAY_LOG
    else process.env.FAKE_RELAY_LOG = oldLog
    fs.rmSync(root, { recursive: true, force: true })
    fs.rmSync(work, { recursive: true, force: true })
  }
})

test('apply(): cold session with missing/invalid cwd keeps title in snapshot; send stays 400 SESSION_UNAVAILABLE', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-ec-index2-'))
  const log = path.join(root, 'fake-relay-log.jsonl')
  const fakeRelay = path.join(root, 'fake-relay.py')
  fs.writeFileSync(fakeRelay, [
    'import json, os, sys',
    'open(os.environ["FAKE_RELAY_LOG"], "a", encoding="utf-8").write(json.dumps({"argv": sys.argv[1:]}) + "\\n")',
    '',
  ].join('\n'), 'utf8')
  fs.writeFileSync(path.join(root, 'relay-state.json'), JSON.stringify({ version: 1, conversation_id: null, active_turn: null, turns: [], bindings: {} }))
  const oldLog = process.env.FAKE_RELAY_LOG
  process.env.FAKE_RELAY_LOG = log
  try {
    const missingDir = path.join(root, 'no-such-workdir')
    let disposed = 0
    const services = {
      sessions: { get: () => undefined },
      workingDirectory: { get: () => { throw new Error('no live session') } },
      sessionQuery: {
        observeSession: async (sid) => {
          if (sid === 'session-nocwd') return { header: { id: sid }, [Symbol.dispose]() { disposed += 1 } }
          if (sid === 'session-baddir') return { header: { id: sid, cwd: missingDir }, [Symbol.dispose]() { disposed += 1 } }
          if (sid === 'session-throws') throw new Error('observe failed')
          throw new Error('not found')
        },
        readTitle: async (sid) => ({ title: '标题-' + sid }),
      },
    }
    const routes = []
    const ctx = {
      webServer: { port: PORT, protocol: 'http:', register(r) { routes.push(r); return () => {} } },
      get(name) { return services[name] },
      effect(fn) { return fn() },
    }
    apply(ctx, { bridgeDir: root, relayPath: fakeRelay })
    const route = routes.find(r => r.path === '/agy-panel')
    assert.ok(route, 'route registered')
    for (const sid of ['session-nocwd', 'session-baddir', 'session-throws']) {
      const snapRes = await route.resource(fakeReq('GET', `http://x/agy-panel/api/snapshot?dsh_session_id=${sid}`, { host: HOST }))
      assert.equal(snapRes.status, 200)
      const snap = await snapRes.json()
      assert.equal(snap.ok, true)
      assert.equal(snap.session.id, sid)
      assert.equal(snap.session.title, '标题-' + sid, 'title survives missing/invalid cwd')
      assert.equal(snap.session.cwd, null)
      assert.deepEqual(snap.turns, [])
      const sendRes = await route.resource(fakeReq('POST', 'http://x/agy-panel/api/gemini/send', {
        host: HOST, origin: ORIGIN, 'content-type': 'application/json',
      }, JSON.stringify({ dsh_session_id: sid, text: 'hi' })))
      assert.equal(sendRes.status, 400)
      assert.equal((await sendRes.json()).code, 'SESSION_UNAVAILABLE')
    }
    // GET (cached describe) + POST (fresh resolve) each observe the two readable sessions.
    assert.equal(disposed, 4, 'observations are released for both the cached and the fresh resolve')
    await new Promise(resolve => setTimeout(resolve, 120))
    assert.equal(fs.existsSync(log), false, 'invalid cwd never spawns the relay')
  } finally {
    if (oldLog === undefined) delete process.env.FAKE_RELAY_LOG
    else process.env.FAKE_RELAY_LOG = oldLog
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('apply(): top-level resource forwards /api/employees and employee write routes reach groupResource (not baseResource 404)', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-ec-index-employees-'))
  try {
    const routes = []
    const ctx = {
      webServer: {
        port: PORT,
        protocol: 'http:',
        register(r) { routes.push(r); return () => {} },
      },
      get() { return undefined },
      effect(fn) { return fn() },
    }
    apply(ctx, { bridgeDir: root, groupDir: path.join(root, 'employee-center') })
    const route = routes.find(r => r.path === '/agy-panel' && r.kind === 'prefix')
    assert.ok(route && typeof route.resource === 'function')
    for (const p of ['/agy-panel/api/employees/save', '/agy-panel/api/employees/delete']) {
      const wr = routes.find(r => r.path === p)
      assert.ok(wr, 'write route must be registered: ' + p)
      assert.equal(wr.kind, 'exact')
      assert.equal(typeof wr.handler, 'function')
    }
    assert.equal(routes.find(r => r.path === '/agy-panel/api/employees/test'), undefined, 'removed HTTP connection-test route must not be registered')
    const headers = { host: HOST, origin: ORIGIN, 'x-dsh-employee-center': '1', 'content-type': 'application/json' }
    // GET goes through the top-level prefix resource.
    const listRes = await route.resource(fakeReq('GET', 'http://x/agy-panel/api/employees', { host: HOST, origin: ORIGIN }))
    assert.equal(listRes.status, 200, 'top-level GET /api/employees must not fall through to baseResource 404')
    const listed = await listRes.json()
    assert.equal(listed.ok, true)
    assert.ok(listed.employees.some(e => e.id === 'deepseek'))
    // POST save/delete use the same top-level resource backing the exact Node handlers.
    const saveRes = await route.resource(fakeReq('POST', 'http://x/agy-panel/api/employees/save', headers, JSON.stringify({ employee: { id: 'deepseek-index', displayName: 'DeepSeek Index', provider: 'deepseek', modelId: 'm-index' } })))
    assert.equal(saveRes.status, 200, 'top-level POST /api/employees/save must reach groupResource')
    const saved = (await saveRes.json()).employee
    assert.equal(saved.id, 'deepseek-index')
    assert.equal(saved.provider, 'deepseek')
    // Removed HTTP connection-test endpoint is a controlled 404.
    const testRes = await route.resource(fakeReq('POST', 'http://x/agy-panel/api/employees/test', headers, JSON.stringify({ employee: { ...saved, id: 'deepseek' } })))
    assert.equal(testRes.status, 404)
    const delRes = await route.resource(fakeReq('POST', 'http://x/agy-panel/api/employees/delete', headers, JSON.stringify({ id: 'deepseek-index' })))
    assert.equal(delRes.status, 200)
    assert.equal((await delRes.json()).id, 'deepseek-index')
    // Phase C top-level forwarding: persona/template GETs + writes + assignment generation.
    for (const p of ['/agy-panel/api/personas/save', '/agy-panel/api/personas/restore', '/agy-panel/api/personas/delete', '/agy-panel/api/role-templates/apply', '/agy-panel/api/group/assignment/generate']) {
      const wr = routes.find(r => r.path === p)
      assert.ok(wr, 'Phase C write route must be registered: ' + p)
      assert.equal(wr.kind, 'exact')
      assert.equal(typeof wr.handler, 'function')
    }
    const personasRes = await route.resource(fakeReq('GET', 'http://x/agy-panel/api/personas', { host: HOST, origin: ORIGIN }))
    assert.equal(personasRes.status, 200, 'top-level GET /api/personas must not fall through to baseResource 404')
    const personasBody = await personasRes.json()
    assert.ok(personasBody.personas.some(p => p.id === 'deepseek-work'))
    const templatesRes = await route.resource(fakeReq('GET', 'http://x/agy-panel/api/role-templates', { host: HOST, origin: ORIGIN }))
    assert.equal(templatesRes.status, 200, 'top-level GET /api/role-templates must not fall through to baseResource 404')
    const templatesBody = await templatesRes.json()
    assert.ok(templatesBody.templates.some(tpl => tpl.id === 'classic-pair'))
    const personaSaveRes = await route.resource(fakeReq('POST', 'http://x/agy-panel/api/personas/save', headers, JSON.stringify({ persona: { id: 'index-persona', name: '索引人设', toneMode: 'work', systemPrompt: 'INDEX_PERSONA_BODY' } })))
    assert.equal(personaSaveRes.status, 200, 'top-level POST /api/personas/save must reach groupResource')
    assert.equal((await personaSaveRes.json()).persona.id, 'index-persona')
    const personaDelRes = await route.resource(fakeReq('POST', 'http://x/agy-panel/api/personas/delete', headers, JSON.stringify({ id: 'index-persona' })))
    assert.equal(personaDelRes.status, 200)
    const missingRes = await route.resource(fakeReq('GET', 'http://x/agy-panel/api/employees/nope', { host: HOST, origin: ORIGIN }))
    assert.equal(missingRes.status, 404)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('apply(): Codex private-chat wiring: write routes registered once, /api/codex/* forwarded, diag booleans present, cleanup disposes host', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-ec-index-codex-'))
  try {
    const routes = []
    const disposers = []
    const ctx = {
      webServer: { port: PORT, protocol: 'http:', register(r) { routes.push(r); return () => {} } },
      get() { return undefined },
      effect(fn) { const d = fn(); if (typeof d === 'function') disposers.push(d); return d },
    }
    apply(ctx, {
      bridgeDir: path.join(root, 'agy-bridge'),
      groupDir: path.join(root, 'employee-center'),
      codexBridgeDir: path.join(root, 'codex-bridge'),
    })
    const prefix = routes.find(r => r.path === '/agy-panel' && r.kind === 'prefix')
    assert.ok(prefix && typeof prefix.resource === 'function')

    // Codex POST writes are exact handler routes (once each; GROUP_WRITE_PATHS
    // also lists them, so registration must de-duplicate).
    for (const p of ['/agy-panel/api/codex/send', '/agy-panel/api/codex/cancel', '/agy-panel/api/codex/reset']) {
      const matches = routes.filter(r => r.path === p)
      assert.equal(matches.length, 1, 'codex write route registered exactly once: ' + p)
      assert.equal(matches[0].kind, 'exact')
      assert.equal(matches[0].auth, 'required')
      assert.equal(typeof matches[0].handler, 'function')
      assert.equal('resource' in matches[0], false)
    }
    for (const p of ['/agy-panel/api/codex/snapshot', '/agy-panel/api/codex/models', '/agy-panel/api/codex/quota']) {
      assert.equal(routes.some(r => r.path === p), false, 'codex GET is served by the prefix resource, not an exact write handler: ' + p)
    }
    assert.equal(new Set(routes.map(r => r.path)).size, routes.length, 'no duplicate route registrations')
    for (const p of ['/agy-panel/api/codex/send', '/agy-panel/api/codex/cancel', '/agy-panel/api/codex/reset']) {
      assert.equal(routes.find(r => r.path === p).kind, 'exact')
    }

    // GET goes through the prefix resource into codexResource (not the base
    // Gemini resource): invalid/missing session is a controlled 400.
    let res = await prefix.resource(fakeReq('GET', 'http://x/agy-panel/api/codex/snapshot?dsh_session_id=..%2Fevil', { host: HOST }))
    assert.equal(res.status, 400)
    assert.equal((await res.json()).code, 'INVALID_SESSION')
    res = await prefix.resource(fakeReq('GET', 'http://x/agy-panel/api/codex/snapshot', { host: HOST }))
    assert.equal(res.status, 400)
    assert.equal((await res.json()).code, 'INVALID_SESSION')
    res = await prefix.resource(fakeReq('GET', 'http://x/agy-panel/api/codex/nope', { host: HOST }))
    assert.equal(res.status, 404)
    assert.equal((await res.json()).code, 'NOT_FOUND')

    // POST through the exact Node handler: invalid payloads are rejected
    // before any real Codex process would be started.
    const postHandler = routes.find(r => r.path === '/agy-panel/api/codex/send').handler
    const makeRes = () => ({
      headersSent: false, status: 0, headers: {}, body: '',
      writeHead(status, headers) { this.status = status; this.headers = headers; this.headersSent = true },
      end(data) { if (data !== undefined) this.body += Buffer.isBuffer(data) ? data.toString('utf8') : String(data) },
    })
    const post = async (body, headers = { host: HOST, origin: ORIGIN, 'content-type': 'application/json' }) => {
      const req = Readable.from([Buffer.from(JSON.stringify(body), 'utf8')])
      req.method = 'POST'
      req.url = '/agy-panel/api/codex/send'
      req.headers = headers
      const out = makeRes()
      await postHandler(req, out)
      return out
    }
    let out = await post({ dsh_session_id: '../evil', text: 'hi' })
    assert.equal(out.status, 400)
    assert.equal(JSON.parse(out.body).code, 'INVALID_SESSION')
    out = await post({ dsh_session_id: 'session-cold', text: '   ' })
    assert.equal(out.status, 400)
    assert.equal(JSON.parse(out.body).code, 'EMPTY_MESSAGE')
    out = await post({ dsh_session_id: 'session-cold', text: 'x' }, { host: HOST, origin: 'http://evil.example', 'content-type': 'application/json' })
    assert.equal(out.status, 403)
    assert.equal(JSON.parse(out.body).ok, false)

    // Diag carries the three redacted Codex booleans (cached only; the Host's
    // refreshHostDiag never launches a Codex probe).
    const diag = JSON.parse(fs.readFileSync(path.join(root, 'agy-bridge', 'desktop-diag.json'), 'utf8'))
    for (const k of ['codex_available', 'codex_logged_in', 'codex_quota_ok']) {
      assert.equal(k in diag.host, true, 'diag.host has ' + k)
      assert.ok(diag.host[k] === null || typeof diag.host[k] === 'boolean', k + ' is boolean or null')
    }
    res = await prefix.resource(fakeReq('GET', 'http://x/agy-panel/api/diag', { host: HOST }))
    assert.equal(res.status, 200)
    const diagBody = await res.json()
    for (const k of ['codex_available', 'codex_logged_in', 'codex_quota_ok']) {
      assert.equal(k in diagBody.diag.host, true)
    }
    // No real Codex state/binding file is created by apply() in the temp dir.
    assert.equal(fs.existsSync(path.join(root, 'codex-bridge', 'codex-panel-dm.json')), false)

    // Cleanup disposes the Codex host: a later valid send is refused with 503
    // CODEX_UNAVAILABLE before any Codex job could start.
    for (const d of disposers.reverse()) { try { d() } catch { /* ignore */ } }
    out = await post({ dsh_session_id: 'session-cold', text: 'cleanup 后' })
    assert.equal(out.status, 503)
    assert.equal(JSON.parse(out.body).code, 'CODEX_UNAVAILABLE')
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})
