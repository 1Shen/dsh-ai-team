import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { openDb } from '../gateway/db.mjs'
import { createGroupStore } from '../gateway/repo-rooms.mjs'
import { createGroupRunner } from '../gateway/runner.mjs'
import { createResource } from '../gateway/routes-dm.mjs'
import { createCodexPanelHost } from '../gateway/codex-panel.mjs'
import { createGroupResource } from '../gateway/routes-group.mjs'
import { createUserMemoryDistiller } from '../gateway/memory-distiller.mjs'

const server = { getPort: () => 18080, getProtocol: () => 'http:' }
const origin = 'http://127.0.0.1:18080'
function req(route, body, foreign = false) {
  return new Request(origin + '/agy-panel/api/' + route, {
    method: body ? 'POST' : 'GET', body: JSON.stringify(body),
    headers: { host: '127.0.0.1:18080', origin: foreign ? 'https://invalid.test' : origin,
      'content-type': 'application/json', 'x-dsh-employee-center': '1' },
  })
}
function temp(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ec-phase2-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return dir
}

test('stable group prefix, isolated intranet, asynchronous SQLite distillation and guarded routes', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ec-phase2-'))
  const db = openDb(path.join(dir, 'gateway.db')), exportDir = path.join(dir, 'memory-export')
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: 'private', anchorSessionId: 'hub-a', cwd: dir })
  store.ensureLibraryFiles()
  const persona = '文'.repeat(2500)
  fs.writeFileSync(path.join(store.personasDir, 'deepseek.md'), persona)
  let release
  const gate = new Promise(resolve => { release = resolve })
  const distiller = createUserMemoryDistiller({ db, exportDir, batchThreshold: 2, callLlm: async () => {
    await gate
    return JSON.stringify({ summary: 'new', userCoreAppend: ['new preference'], journalEntries: [], bondAppend: [] })
  } })
  await distiller.ensureInit()
  db.prepare(`INSERT INTO user_memories (id,layer,member_id,category,summary,importance,status,superseded_by,source_channel,source_turn_id,event_date,created_at,updated_at)
    VALUES ('m-orig','core','','preference','original preference',3,'active','','','','','2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z')`).run()
  const core = path.join(exportDir, 'user_core.md')
  const prompts = [], collected = []
  const call = async ({ prompt }) => { prompts.push(prompt); return { text: '好的' } }
  const runner = createGroupRunner({ store, db, autoSeed: false,
    distiller: { recordTurn(turn) { collected.push(turn); distiller.recordTurn(turn) } },
    adapters: { deepseek: { isAvailable: () => true, callLocal: call },
      relay: { isAvailable: () => true, callIntranet: call } } })
  t.after(async () => { release(); runner.stop(); await distiller.dispose(); try { db.close() } catch {}; try { fs.rmSync(dir, { recursive: true, force: true }) } catch {} })
  const send = async text => {
    await runner.enqueueMessage({ groupId: g.id, text })
    await runner.waitIdle()
  }
  let fingerprint
  for (let i = 1; i <= 3; i++) {
    await send('@DeepSeek 继续' + i)
    const current = store.getGroupMeta(g.id).promptStates.deepseek.fingerprint
    if (i > 1) assert.equal(current, fingerprint)
    fingerprint = current
    if (i === 1) {
      assert.ok(prompts[0].includes(persona) && prompts[0].includes('original preference'))
      fs.writeFileSync(path.join(store.personasDir, 'deepseek.md'), 'edited')
    } else assert.doesNotMatch(prompts[i - 1], /人设|私下了解|群聊设定|edited|preference/)
  }
  const state = store.getGroupMeta(g.id).promptStates.deepseek
  assert.equal(state.injected, true)
  assert.equal(collected.length, 3)
  release()
  await distiller.flushNow()
  assert.match(fs.readFileSync(core, 'utf8'), /new preference/)
  assert.equal(db.prepare("SELECT COUNT(*) n FROM user_memories WHERE summary='new preference' AND status='active'").get().n, 1)
  const memoryQueries = []
  const prepare = db.prepare.bind(db)
  db.prepare = function (sql, ...args) {
    if (String(sql).includes('user_memories')) memoryQueries.push(sql)
    return prepare(sql, ...args)
  }
  try { await send('@出差DS 查询内网服务') } finally { db.prepare = prepare }
  assert.equal(prompts.length, 4)
  assert.doesNotMatch(prompts[3], /preference|私下了解/)
  assert.deepEqual(memoryQueries, [])
  assert.equal(collected.length, 3)
  const route = createGroupResource({ store, runner, server, distiller })
  const summary = 'memory-repo/summary', revert = 'memory-repo/revert'
  assert.equal((await route(req(summary, undefined, true))).status, 403)
  const data = await (await route(req(summary))).json()
  assert.equal(data.storage, 'sqlite')
  const hash = data.commits[0].hash
  assert.match(data.commits[0].message, /^distill\(deepseek\)/)
  const searched = await (await route(req('memory-repo/search?q=new&member_id=deepseek'))).json()
  assert.equal(searched.memories.length, 1)
  const blocked = await (await route(req('memory-repo/search?q=new&member_id=ds_intranet'))).json()
  assert.deepEqual(blocked.memories, [])
  db.prepare("UPDATE user_memories SET status='archived' WHERE id='m-orig'").run()
  const archived = await (await route(req('memory-repo/search?q=original&include_archived=1'))).json()
  assert.equal(archived.memories[0].status, 'archived')
  assert.equal((await (await route(req('memory-repo/search?q=original'))).json()).memories.length, 0)
  assert.equal((await route(req(revert, { hash }, true))).status, 403)
  assert.equal((await route(req(revert, { hash: '--help' }))).status, 400)
  assert.equal((await route(req(revert, { hash }))).status, 200)
  assert.doesNotMatch(fs.readFileSync(core, 'utf8'), /new preference/)
})

test('private Gemini and Codex prompts only prefix unbound conversations', async t => {
  const dir = temp(t), sent = [], turns = [], completed = []
  const hooks = { buildDmPrefix: id => '[个人人设]' + id, onDmTurnCompleted: turn => completed.push(turn) }
  const store = { activeTurnInfo: () => null, sessionSnapshot: () => ({
    turns: turns.slice(), binding: turns.length ? { conversation_id: 'conv', last_turn_id: turns.at(-1).turn_id } : null,
  }) }
  const gem = createResource(store, server, { ...hooks, resolveSession: () => ({ cwd: dir }),
    startRelay: async (_, prompt) => {
      sent.push(prompt)
      turns.push({ turn_id: String(sent.length), user_text: prompt, response: 'done' })
      return { child: {}, closed: Promise.resolve({ code: 0 }) }
    } })
  const codex = createCodexPanelHost({ ...hooks, bridgeDir: dir, resolveCwdForSession: () => dir,
    startCodexJob: async ({ prompt }) => { sent.push(prompt); return { job_id: 'id' + sent.length, status: 'running' } },
    waitCodexJob: async () => ({ status: 'completed', final_text: 'done', session_id: 'thread-1' }) })
  t.after(() => codex.dispose())
  for (const id of ['gemini','codex']) {
    for (const text of ['first','next']) {
      const body = { dsh_session_id: 'session-cold', text }
      if (id === 'gemini') assert.equal((await gem(req('gemini/send', body))).status, 200)
      else await codex.send(body)
      await new Promise(resolve => setImmediate(resolve))
      if (text === 'first') assert.ok(sent.at(-1).startsWith('[个人人设]' + id))
      else assert.equal(sent.at(-1), text)
      assert.equal(completed.at(-1).userText, text)
    }
  }
  assert.equal(completed.length, 4)
})
