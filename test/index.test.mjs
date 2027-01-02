import {hostAdapter} from '../gateway/adapters/dsh-adapter.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import { apply, isLoopbackAddress } from '../index.js'
import {startGateway} from '../gateway/server.mjs'
import { launchGateway } from '../gateway-proxy.js'
import {PassThrough} from 'node:stream'
import {EventEmitter} from 'node:events'

function isolated(root,log,fullAccess) {
  const spawn=(bin,argv,options)=>{
    const child=Object.assign(new EventEmitter(),{stdin:new PassThrough(),stdout:new PassThrough(),stderr:new PassThrough()})
    child.cwd=options?.cwd
    fs.appendFileSync(log,JSON.stringify({argv,cwd:child.cwd})+'\n')
    setImmediate(()=>{
      child.stdout.write(JSON.stringify({event:'result',result:{response:'ok'}})+'\n')
      setImmediate(()=>child.emit('close',0))
    })
    return child
  }
  return {gatewayDir:path.join(root,'gateway'),gatewayFactory:opts=>startGateway({
    ...opts,root,port:0,chrome:false,agyOptions:{transport:'stream-json',spawn,fullAccess}
  })}
}

const PORT = 52735
const HOST = `127.0.0.1:${PORT}`
const ORIGIN = `http://${HOST}`

function fakeReq(method, url, headers = {}, body = '') {
  return { method, url, headers: new Headers(headers), async text() { return body } }
}

test('apply(): cold session cwd/title via Host services, send spawns fake agy with resolved cwd', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-ec-index-'))
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-ec-cold-'))
  const log = path.join(root, 'fake-relay-log.jsonl')
  let cleanup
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
      effect(fn) { cleanup = fn(); return cleanup },
    }
    apply(ctx, { bridgeDir: root, groupDir: path.join(root, 'employee-center'), ...isolated(root,log,false) })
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

    // Wait for the fake agy to finish writing its record.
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
    assert.deepEqual(rec.argv.slice(0,4), ['--output-format','stream-json','--model','gemini-4-neon-high'])
    const dmPrefix='[身份] 你是 Gemini（当前接入渠道：Antigravity；工具路由ID：gemini）。\n\n[个人人设]\n'+fs.readFileSync(path.join(root,'employee-center/personas/gemini.md'),'utf8')+'\n\n'
    const promptOf = rec => rec.argv.find(a => a.startsWith('--print='))?.slice(8) ?? ''
    assert.ok(promptOf(rec).startsWith(dmPrefix))
    assert.equal(promptOf(rec).slice(dmPrefix.length), '  冷会话原文\n第二行  ')
    assert.ok(!rec.argv.includes('--dangerously-skip-permissions'))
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
    const uploadHandler = routes.find(r => r.path === '/agy-panel/api/attachments/upload').handler
    const upload = Readable.from([Buffer.from(JSON.stringify({
      roomKey:'session-cold', mime:'image/gif', dataBase64:Buffer.concat([Buffer.from('GIF89a'),Buffer.alloc(1024*1024)]).toString('base64'),
    }))])
    Object.assign(upload, { method:'POST', url:'/agy-panel/api/attachments/upload', headers:nodeReq.headers })
    const uploaded = makeRes()
    await uploadHandler(upload, uploaded)
    assert.equal(uploaded.status, 200)
    const { attachment } = JSON.parse(uploaded.body)
    const image = await route.resource(fakeReq('GET', 'http://x'+attachment.url, { host:HOST }))
    assert.equal(image.headers.get('content-type'), 'image/gif')
    assert.equal((await image.arrayBuffer()).byteLength, 1024*1024+6)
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
    assert.ok(promptOf(rec2).startsWith(dmPrefix))
    assert.equal(promptOf(rec2).slice(dmPrefix.length), '来自 Node handler 的原文')
    assert.deepEqual(rec2.argv.slice(0,4), ['--output-format','stream-json','--model','gemini-4-neon-high'])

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
    assert.ok(promptOf(rec3).startsWith(dmPrefix))
    assert.equal(promptOf(rec3).slice(dmPrefix.length), '桌面端桥接原文')
    assert.deepEqual(rec3.argv.slice(0,4), ['--output-format','stream-json','--model','gemini-4-neon-high'])
    // Let the three fake turns finish writing their SQLite sessions before cleanup closes the db.
    await new Promise(resolve => setTimeout(resolve, 100))
  } finally {
    await cleanup?.()
    fs.rmSync(root, { recursive: true, force: true })
    fs.rmSync(work, { recursive: true, force: true })
  }
})

test('apply(): cold session with missing/invalid cwd keeps title in snapshot; send stays 400 SESSION_UNAVAILABLE', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-ec-index2-'))
  const log = path.join(root, 'fake-relay-log.jsonl')
  let cleanup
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
      effect(fn) { cleanup = fn(); return cleanup },
    }
    apply(ctx, { bridgeDir: root, groupDir: path.join(root, 'employee-center'), ...isolated(root,log) })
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
    await cleanup?.()
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('apply(): top-level resource forwards /api/employees and employee write routes reach groupResource (not baseResource 404)', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-ec-index-employees-'))
  let cleanup
  try {
    const routes = []
    const ctx = {
      webServer: {
        port: PORT,
        protocol: 'http:',
        register(r) { routes.push(r); return () => {} },
      },
      get() { return undefined },
      effect(fn) { cleanup = fn(); return cleanup },
    }
    apply(ctx, { ...isolated(root), bridgeDir: root, groupDir: path.join(root, 'employee-center') })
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
    // Removed assignment generation route is no longer registered or forwarded.
    assert.equal(routes.find(r => r.path === '/agy-panel/api/group/assignment/generate'), undefined, 'removed assignment generation route must not be registered')
    const assignRes = await route.resource(fakeReq('POST', 'http://x/agy-panel/api/group/assignment/generate', headers, JSON.stringify({ group_id: 'g-x', prompt: 'x' })))
    assert.equal(assignRes.status, 404)
    const personasRes = await route.resource(fakeReq('GET', 'http://x/agy-panel/api/personas', { host: HOST, origin: ORIGIN }))
    assert.equal(personasRes.status, 200, 'top-level GET /api/personas must not fall through to baseResource 404')
    const personasBody = await personasRes.json()
    assert.ok(personasBody.personas.some(p => p.file === 'deepseek.md'))
    const missingRes = await route.resource(fakeReq('GET', 'http://x/agy-panel/api/employees/nope', { host: HOST, origin: ORIGIN }))
    assert.equal(missingRes.status, 404)
  } finally {
    await cleanup?.()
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
      ...isolated(root),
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
    for (const d of disposers.reverse()) { try { await d() } catch { /* ignore */ } }
    out = await post({ dsh_session_id: 'session-cold', text: 'cleanup 后' })
    assert.equal(out.status, 503)
    assert.equal(JSON.parse(out.body).code, 'CODEX_UNAVAILABLE')
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('gateway proxy: isolated callback auth, no token forwarding, body cap and SSE cancellation', async t => {
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'proxy-test-'))
  const routes=[]
  let cleanup, callback, app
  const config=isolated(root)
  const factory=config.gatewayFactory
  const ctx={webServer:{port:PORT,protocol:'http:',register:r=>{routes.push(r)}},
    effect(fn){cleanup=fn()}}
  apply(ctx,{...config,bridgeDir:root,groupDir:path.join(root,'employee-center'),
    gatewayFactory:async opts=>{
      callback=opts.callback
      app=await factory(opts)
      return app
    }})
  t.after(async()=>{await cleanup();fs.rmSync(root,{recursive:true,force:true})})
  const proxy=routes.find(r=>r.kind==='prefix').resource
  const headers={host:HOST,origin:ORIGIN,'content-type':'application/json'}
  const send=(method,sub,extra={},body)=>proxy(fakeReq(method,ORIGIN+'/agy-panel'+sub,{...headers,...extra},body))
  assert.equal((await send('GET','/api/employees',{host:'other.test'})).status,403)
  assert.equal((await send('POST','/api/group/update',{referer:'http://other.test'})).status,403)
  assert.equal((await send('POST','/api/group/update',{},'x'.repeat(1048577))).status,413)
  const employees=await send('GET','/api/employees')
  assert.equal(employees.status,200)
  const attach=data=>fetch('http://127.0.0.1:'+app.port+'/attach',{method:'POST',
    headers:{authorization:'Bearer '+app.token},body:JSON.stringify(data)})
  for(const data of [{...callback,url:'http://example.org'},{...callback,url:callback.url+'?bad'},{...callback,token:' '}])
    assert.equal((await attach(data)).status,400)
  assert.equal((await attach(callback)).status,200)
  const {deepseek,relay}=hostAdapter(callback)
  assert.equal((await deepseek.cancelLocal('sid',{requestId:'job'})).accepted,false)
  assert.equal((await relay.cancelIntranet('job')).localCancelled,true)
  const raw=await employees.text()
  assert.ok(!raw.includes(callback.token)&&!raw.includes(app.token))
  assert.equal((await fetch(callback.url+'/session/default-cwd',{method:'POST'})).status,403)
  assert.equal((await fetch('http://127.0.0.1:'+app.port+'/health')).status,403)
  assert.equal((await send('GET','/internal/host/inbox/remote')).status,404)
  const stream=await send('GET','/api/events/stream?roomId=a')
  assert.match(stream.headers.get('content-type'),/event-stream/)
  const reader=stream.body.getReader()
  assert.match(new TextDecoder().decode((await reader.read()).value),/ready/)
  await reader.cancel()
})

test('callback loopback accepts IPv4-mapped IPv6 and rejects non-loopback addresses', () => {
  for (const addr of ['127.0.0.1', '::1', '::ffff:127.0.0.1', '::FFFF:127.0.0.1']) assert.equal(isLoopbackAddress(addr), true, addr)
  for (const addr of ['192.168.1.2', '10.0.0.1', '::ffff:192.168.1.2', '127.0.0.2', '', null]) assert.equal(isLoopbackAddress(addr), false, String(addr))
})

test('launchGateway captures startup stderr into gateway-startup.log and error detail', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'gw-log-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  const dir = path.join(root, 'gw'); fs.mkdirSync(dir, { recursive: true })
  const entry = path.join(root, 'crash.mjs')
  fs.writeFileSync(entry, "console.error('boom-startup-detail'); process.exit(3)")
  let caught = null
  try {
    await launchGateway({ dir, groupDir: path.join(root, 'group'), entry, callback: { url: 'http://127.0.0.1:1/agy-panel/internal/host', token: 'x' } })
  } catch (err) { caught = err }
  assert.ok(caught)
  assert.match(caught.message, /gateway unavailable/)
  assert.match(caught.detail || '', /boom-startup-detail/)
  const log = fs.readFileSync(path.join(dir, 'gateway-startup.log'), 'utf8')
  assert.match(log, /boom-startup-detail/)
})

test('apply(): failed first gateway launch retries on a later request and clears diag error', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'gw-retry-'))
  const routes = []
  let cleanup = null, attempts = 0
  const config = isolated(root)
  const realFactory = config.gatewayFactory
  const ctx = { webServer: { port: PORT, protocol: 'http:', register(r) { routes.push(r); return () => {} } },
    effect(fn) { cleanup = fn(); return cleanup } }
  try {
    apply(ctx, { ...config, bridgeDir: root, groupDir: path.join(root, 'employee-center'), gatewayRetryMs: 20,
      gatewayFactory: async opts => {
        attempts += 1
        if (attempts === 1) { await new Promise(resolve => setTimeout(resolve, 10)); throw Object.assign(Error('simulated gateway crash'), { detail: 'simulated gateway crash' }) }
        return realFactory(opts)
      } })
    const proxy = routes.find(r => r.kind === 'prefix').resource
    const health = () => proxy(fakeReq('GET', ORIGIN + '/agy-panel/api/health', { host: HOST }))
    const first = await health()
    assert.equal(first.status, 503)
    assert.equal(attempts, 1)
    const diag = JSON.parse(fs.readFileSync(path.join(root, 'desktop-diag.json'), 'utf8'))
    assert.match(diag.host.gateway_error || '', /simulated gateway crash/)
    await new Promise(resolve => setTimeout(resolve, 50))
    const second = await health()
    assert.equal(second.status, 200)
    assert.equal(attempts, 2)
    const diagAfter = JSON.parse(fs.readFileSync(path.join(root, 'desktop-diag.json'), 'utf8'))
    assert.equal(diagAfter.host.gateway_error, null)
  } finally {
    if (cleanup) await cleanup().catch(() => {})
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('simulated DSH apply loads real gateway child and proxies health, rooms/list, avatar then exits cleanly', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'gw-load-'))
  const oldHome = process.env.DSH_HOME
  process.env.DSH_HOME = root
  const routes = []
  let cleanup = null
  const ctx = { webServer: { port: PORT, protocol: 'http:', register(r) { routes.push(r); return () => {} } },
    get() { return undefined }, effect(fn) { cleanup = fn(); return cleanup } }
  try {
    apply(ctx, { bridgeDir: root, groupDir: path.join(root, 'employee-center'), gatewayDir: path.join(root, 'team-gateway') })
    const proxy = routes.find(r => r.kind === 'prefix').resource
    const get = sub => proxy(fakeReq('GET', ORIGIN + '/agy-panel' + sub, { host: HOST }))
    const health = await get('/api/health')
    assert.equal(health.status, 200)
    assert.equal((await health.json()).ok, true)
    const list = await get('/api/rooms/list')
    assert.equal(list.status, 200)
    const listBody = await list.json()
    assert.equal(listBody.ok, true)
    assert.ok(Array.isArray(listBody.rooms))
    const avatar = await get('/avatar/gemini.png')
    assert.equal(avatar.status, 200)
    assert.match(avatar.headers.get('content-type') || '', /image\/png/)
    const png = Buffer.from(await avatar.arrayBuffer())
    const expectedPng = fs.readFileSync(new URL('../assets/gemini.png', import.meta.url))
    assert.equal(png.length, expectedPng.length)
    assert.ok(png.equals(expectedPng))
    assert.ok(png.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    const runtimeFile = path.join(root, 'team-gateway', 'runtime.json')
    const runtime = JSON.parse(fs.readFileSync(runtimeFile, 'utf8'))
    assert.ok(runtime.port > 0 && runtime.pid > 0)
    await cleanup(); cleanup = null
    assert.equal(fs.existsSync(runtimeFile), false)
  } finally {
    if (cleanup) await cleanup().catch(() => {})
    if (oldHome === undefined) delete process.env.DSH_HOME; else process.env.DSH_HOME = oldHome
    fs.rmSync(root, { recursive: true, force: true })
  }
})
