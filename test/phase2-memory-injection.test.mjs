import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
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

test('stable group prefix, isolated intranet, asynchronous distillation and guarded routes', async t => {
  const dir = temp(t), repoDir = path.join(dir, 'repo')
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: 'private', anchorSessionId: 'hub-a', cwd: dir })
  store.ensureLibraryFiles()
  const persona = '文'.repeat(2500)
  fs.writeFileSync(path.join(store.personasDir, 'deepseek.md'), persona)
  let release
  const gate = new Promise(resolve => { release = resolve })
  const distiller = createUserMemoryDistiller({ repoDir, batchThreshold: 2, callLlm: async () => {
    await gate
    return JSON.stringify({ summary: 'new', userCoreAppend: ['new preference'], journalEntries: [], bondAppend: [] })
  } })
  await distiller.ensureInit()
  const core = path.join(repoDir, 'user_core.md')
  fs.writeFileSync(core, 'original preference')
  const prompts = [], collected = []
  const call = async ({ prompt }) => { prompts.push(prompt); return { text: '好的' } }
  const runner = createGroupRunner({ store, memoryRepoDir: repoDir, autoSeed: false,
    distiller: { recordTurn(turn) { collected.push(turn); distiller.recordTurn(turn) } },
    adapters: { deepseek: { isAvailable: () => true, callLocal: call },
      relay: { isAvailable: () => true, callIntranet: call } } })
  t.after(async () => { release(); runner.stop(); await distiller.dispose() })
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
  const reads = []
  const read = fs.readFileSync
  fs.readFileSync = function (f, ...args) {
    if (String(f).startsWith(repoDir)) reads.push(f)
    return read(f, ...args)
  }
  try { await send('@出差DS 查询内网服务') } finally { fs.readFileSync = read }
  assert.equal(prompts.length, 4)
  assert.doesNotMatch(prompts[3], /preference|私下了解/)
  assert.deepEqual(reads, [])
  assert.equal(collected.length, 3)
  const route = createGroupResource({ store, runner, server, distiller })
  const summary = 'memory-repo/summary', revert = 'memory-repo/revert'
  assert.equal((await route(req(summary, undefined, true))).status, 403)
  const data = await (await route(req(summary))).json()
  const hash = data.commits[0].hash
  assert.match(data.commits[0].message, /^distill\(deepseek\)/)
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
