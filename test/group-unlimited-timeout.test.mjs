import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { EventEmitter } from 'node:events'

import { createGroupStore } from '../group-store.js'
import { createGroupRunner } from '../group-runner.js'
import { createDeepSeekAdapter, createGeminiAdapter, createRelayAdapter } from '../group-adapters.js'

function makeTempDir(prefix = 'dsh-grp-timeout-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

test('memberTimeoutSec accepts null (unlimited) or 30–1800, rejects invalid, persists and resets to unlimited default (v21)', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '超时设置群', anchorSessionId: 'hub-timeout', cwd: dir })
  assert.equal(g.memberTimeoutSec, null, 'v21: new rooms default to unlimited')
  const unlimited = store.updateGroup(g.id, { memberTimeoutSec: null })
  assert.equal(unlimited.memberTimeoutSec, null)
  await store.flushAll()
  const store2 = createGroupStore(dir)
  assert.equal(store2.getGroupMeta(g.id).memberTimeoutSec, null, 'null unlimited survives reload')
  for (const ok of [30, 1800, '120', 90.6]) {
    const upd = store2.updateGroup(g.id, { memberTimeoutSec: ok })
    assert.equal(Number.isInteger(upd.memberTimeoutSec), true)
    assert.equal(upd.memberTimeoutSec, Math.round(Number(ok)))
  }
  store2.updateGroup(g.id, { memberTimeoutSec: null })
  for (const bad of [-1, 0, 29, 1801, 'abc', '', true, false, {}, []]) {
    assert.throws(() => store2.updateGroup(g.id, { memberTimeoutSec: bad }),
      e => e.status === 400 && e.code === 'INVALID_TIMEOUT', 'invalid timeout: ' + JSON.stringify(bad))
  }
  assert.equal(store2.getGroupMeta(g.id).memberTimeoutSec, null, 'invalid values do not change state')
  const reset = store2.updateGroup(g.id, { resetDefaults: true })
  assert.equal(reset.memberTimeoutSec, null, 'resetDefaults restores the unlimited default')
})

test('runner forwards null timeout to DeepSeek local, Gemini relay and intranet adapters; finite rooms still get ms; manual synthesis also unlimited', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '不限时执行群', anchorSessionId: 'hub-unlim', cwd: dir })
  store.updateGroup(g.id, { memberTimeoutSec: null, synthesisExecutor: 'deepseek' })
  const dsCalls = []
  const gemCalls = []
  const relayCalls = []
  const runner = createGroupRunner({
    store, autoSeed: false,
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal(args) {
          dsCalls.push(args)
          return { text: args.requestId.includes('synthesis') ? '手动整合结果' : 'DeepSeek 回答' }
        },
        cancelLocal() {},
      },
      gemini: { isAvailable: () => true, async call(args) { gemCalls.push(args); return { text: 'Gemini 回答' } }, cancel() {} },
      relay: { isAvailable: () => true, async callIntranet(args) { relayCalls.push(args); return { text: '内网回答', channel: 'intranet', requestId: 'ri-1' } }, cancelIntranet() {} },
    },
  })
  t.after(() => runner.stop())
  const r1 = (await runner.enqueueMessage({ groupId: g.id, text: '两位一起', override: { members: ['deepseek', 'gemini'] } })).run
  await runner.waitIdle()
  assert.equal(dsCalls.length, 1)
  assert.equal(dsCalls[0].timeoutMs, null, 'DeepSeek local receives null deadline')
  assert.equal(gemCalls.length, 1)
  assert.equal(gemCalls[0].timeoutMs, null, 'Gemini adapter receives null deadline')
  await runner.enqueueMessage({ groupId: g.id, text: '内网检查', override: { members: ['deepseek'], deepseekChannel: 'intranet' } })
  await runner.waitIdle()
  assert.equal(relayCalls.length, 1)
  assert.equal(relayCalls[0].timeoutMs, null, 'intranet adapter receives null deadline')

  const synth = await runner.synthesizeRun({ groupId: g.id, runId: r1.id })
  assert.equal(synth.run.synthesis.status, 'done')
  const synthCall = dsCalls.find(a => a.requestId.includes('synthesis'))
  assert.ok(synthCall)
  assert.equal(synthCall.timeoutMs, null, 'on-demand synthesis also has no deadline in an unlimited room')

  const gFinite = store.createGroup({ name: '有限超时群', anchorSessionId: 'hub-finite', cwd: dir })
  store.updateGroup(gFinite.id, { memberTimeoutSec: 120 })
  dsCalls.length = 0
  await runner.enqueueMessage({ groupId: gFinite.id, text: '@DeepSeek 有限超时' })
  await runner.waitIdle()
  assert.equal(dsCalls[0].timeoutMs, 120000, 'finite timeout still converts seconds to ms')
})

test('DeepSeek adapter unlimited vs finite deadline (deterministic fake clock)', async () => {
  const makeSc = () => {
    let waits = 0
    const slices = []
    let cancels = 0
    const records = [{ type: 'event', event: { type: 'assistant/message', seq: 5, data: { message: { content: [{ type: 'text', text: 'unlimited ok' }] } } } }]
    return {
      slices, get cancels() { return cancels }, get waits() { return waits },
      sc: {
        async state() { return { cursor: 1 } },
        async prompt() { return { accepted: true } },
        async wait(args) {
          waits += 1
          slices.push(args.timeoutMs)
          clock.now += 5000
          if (waits <= 3) return { reason: 'timeout', state: { running: true, queue: [] } }
          return { reason: 'idle', state: {}, output: { records } }
        },
        cancel() { cancels += 1; return { accepted: true } },
      },
    }
  }
  const clock = { now: 0 }
  const unlim = makeSc()
  const adapter = createDeepSeekAdapter(unlim.sc, { now: () => clock.now, waitSliceMs: 5000 })
  const res = await adapter.callLocal({ sessionId: 'hub-1', prompt: 'p', requestId: 'r-unlim', timeoutMs: null })
  assert.equal(res.text, 'unlimited ok')
  assert.equal(unlim.waits, 4, 'kept polling after many 5000ms slices without a deadline')
  assert.deepEqual(unlim.slices, [5000, 5000, 5000, 5000])
  assert.equal(unlim.cancels, 0)

  clock.now = 0
  const fin = makeSc()
  const adapterFin = createDeepSeekAdapter(fin.sc, { now: () => clock.now, waitSliceMs: 5000 })
  await assert.rejects(() => adapterFin.callLocal({ sessionId: 'hub-1', prompt: 'p', requestId: 'r-fin', timeoutMs: 2000 }),
    e => e.name === 'TimeoutError')
  assert.equal(fin.waits, 1)
  assert.equal(fin.slices[0], 2000)
})

test('Gemini adapter passes --timeout 0 for null and keeps finite seconds otherwise', async (t) => {
  const cwd = makeTempDir()
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }))
  const calls = []
  const spawn = (python, args) => {
    calls.push({ python, args })
    const child = new EventEmitter()
    child.stdout = new EventEmitter()
    child.stderr = new EventEmitter()
    child.stdin = {
      on() {},
      end() {
        setImmediate(() => {
          child.stdout.emit('data', Buffer.from('gemini ok'))
          child.emit('close', 0, null)
        })
      },
    }
    return child
  }
  const adapter = createGeminiAdapter({ relayPath: 'relay.py', pythonCandidates: () => ['fake-python'], spawn })
  const argAfter = (args, flag) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : null }
  const rUnlim = await adapter.call({ callerKey: 'ec-group-g-1', cwd, prompt: 'hi', signal: new AbortController().signal, timeoutMs: null })
  assert.equal(rUnlim.text, 'gemini ok')
  assert.equal(argAfter(calls[0].args, '--timeout'), '0')
  const rFin = await adapter.call({ callerKey: 'ec-group-g-1', cwd, prompt: 'hi', signal: new AbortController().signal, timeoutMs: 60000 })
  assert.equal(rFin.text, 'gemini ok')
  assert.equal(argAfter(calls[1].args, '--timeout'), '60')
})

test('intranet relay adapter with timeoutMs=null re-attaches waitTerminal after each chunk timeout; manual abort still cancels', async () => {
  let waits = 0
  let cancelled = 0
  const seen = []
  const bridge = {
    async sendHostTask() { return { request: { id: 'ri-chunk', state: 'running' } } },
    async waitTerminal(id, opts) {
      seen.push(opts.timeoutMs)
      if (opts.signal?.aborted) throw Object.assign(new Error('stopped'), { name: 'AbortError' })
      waits += 1
      if (waits <= 2) throw Object.assign(new Error('wait chunk timeout'), { name: 'TimeoutError' })
      return { state: 'completed', request: { id, state: 'completed', result: '内网长任务完成' } }
    },
    cancelLocalWaiting() { cancelled += 1; return { localCancelled: true, remoteMayContinue: true } },
  }
  const adapter = createRelayAdapter(bridge)
  const res = await adapter.callIntranet({ callerKey: 'ec-group-g-1', cwd: 'C:\\w', prompt: 'p', signal: new AbortController().signal, timeoutMs: null })
  assert.equal(res.text, '内网长任务完成')
  assert.equal(waits, 3, 're-attached twice after chunk timeouts')
  assert.equal(seen.every(v => Number.isFinite(v) && v > 0), true, 'each bridge call uses a finite chunk timeout')
  assert.equal(cancelled, 0)

  // A real abort during an unlimited wait cancels the intranet request and surfaces ABORTED.
  const ac = new AbortController()
  const bridgeAbort = {
    async sendHostTask() { return { request: { id: 'ri-abort', state: 'running' } } },
    waitTerminal(id, opts) {
      return new Promise((resolve, reject) => {
        opts.signal.addEventListener('abort', () => reject(Object.assign(new Error('stopped'), { name: 'AbortError' })), { once: true })
        setTimeout(() => ac.abort(), 5)
      })
    },
    cancelLocalWaiting() { cancelled += 1; return { localCancelled: true, remoteMayContinue: true } },
  }
  const adapterAbort = createRelayAdapter(bridgeAbort)
  await assert.rejects(() => adapterAbort.callIntranet({ callerKey: 'ec-group-g-1', cwd: 'C:\\w', prompt: 'p', signal: ac.signal, timeoutMs: null }),
    e => e.name === 'AbortError')
  assert.equal(cancelled, 1, 'abort cancels the intranet wait')
})
