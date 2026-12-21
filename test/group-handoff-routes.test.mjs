import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { createGroupStore } from '../group-store.js'
import { createGroupRunner } from '../group-runner.js'
import { createGroupResource, GROUP_WRITE_PATHS } from '../group-routes.js'

const EXHAUSTED = Object.freeze({
  ok: true, available: true, weeklyRemaining: 0, fiveHourRemaining: 0.42,
  weeklyResetAt: '2026-12-26T07:02:00.000Z', fiveHourResetAt: '2026-12-19T12:02:00.000Z', exhausted: true, cached: false,
})
const HEALTHY = Object.freeze({
  ok: true, available: true, weeklyRemaining: 0.8, fiveHourRemaining: 0.7,
  weeklyResetAt: '2026-12-26T07:02:00.000Z', fiveHourResetAt: '2026-12-19T12:02:00.000Z', exhausted: false, cached: false,
})

function makeTempDir(prefix = 'dsh-grp-handoff-routes-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function makeReq(method, urlPath, { headers = {}, body = null, port = 18080 } = {}) {
  const map = new Map()
  const merged = { host: `127.0.0.1:${port}`, ...headers }
  for (const [k, v] of Object.entries(merged)) {
    if (v !== undefined && v !== null) map.set(k.toLowerCase(), String(v))
  }
  const raw = body === null ? '' : (typeof body === 'string' ? body : JSON.stringify(body))
  return {
    method,
    url: `http://127.0.0.1:${port}${urlPath}`,
    headers: { get(name) { const v = map.get(String(name).toLowerCase()); return v === undefined ? null : v } },
    async text() { return raw },
  }
}

const postHeaders = { 'content-type': 'application/json', 'x-dsh-employee-center': '1' }

async function makeFixture(t, { withQuota = true } = {}) {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const workDir = path.join(dir, 'ws')
  fs.mkdirSync(workDir, { recursive: true })
  const quotaState = { reply: EXHAUSTED, calls: [] }
  const geminiQuota = {
    async getQuota(args) {
      quotaState.calls.push(args || {})
      return quotaState.reply
    },
  }
  let geminiAttempts = 0
  const adapters = {
    deepseek: {
      isAvailable: () => true,
      async callLocal({ requestId }) {
        if (typeof requestId === 'string' && requestId.endsWith(':synthesis')) return { text: 'DeepSeek 整合：合并已有结果。' }
        return { text: 'DeepSeek 结果：已有分析。' }
      },
      cancelLocal() {},
    },
    gemini: {
      isAvailable: () => true,
      async call() { geminiAttempts += 1; return { text: 'Antigravity 重试成功回复。' } },
      cancel() {},
    },
    relay: { isAvailable: () => false },
  }
  const runner = createGroupRunner({
    store, autoSeed: false, adapters, geminiQuota: withQuota ? geminiQuota : null,
    memberTimeoutMsOverride: 2000, geminiBusyWaitMs: 30, geminiBusyRetryMs: 5,
  })
  t.after(() => runner.stop())
  const resource = createGroupResource({
    store, runner, geminiQuota: withQuota ? geminiQuota : null,
    server: { getPort: () => 18080, getProtocol: () => 'http:' },
  })
  const g = store.createGroup({ name: '路由群', hubSessionId: 'hub-r', cwd: workDir })
  const post = async (urlPath, body, extraHeaders = {}) => {
    const res = await resource(makeReq('POST', urlPath, { headers: { ...postHeaders, ...extraHeaders }, body }))
    let json = null
    try { json = await res.json() } catch { json = null }
    return { res, json }
  }
  const get = async (urlPath, extraHeaders = {}) => {
    const res = await resource(makeReq('GET', urlPath, { headers: extraHeaders }))
    let json = null
    try { json = await res.json() } catch { json = null }
    return { res, json }
  }
  return { dir, store, runner, g, quotaState, resource, post, get, geminiAttempts: () => geminiAttempts }
}

test('GET /api/gemini/quota: read-only whitelisted response, cached/force flag, degradation without leaking raw errors, not a write path', async (t) => {
  const f = await makeFixture(t)
  assert.equal(GROUP_WRITE_PATHS.includes('/agy-panel/api/gemini/quota'), false, 'quota GET is not a write path')
  for (const p of ['/agy-panel/api/group/handoff/import', '/agy-panel/api/group/handoff/skip', '/agy-panel/api/group/handoff/retry']) {
    assert.ok(GROUP_WRITE_PATHS.includes(p), 'write path registered: ' + p)
  }
  let r = await f.get('/agy-panel/api/gemini/quota')
  assert.equal(r.res.status, 200)
  assert.equal(r.res.headers.get('cache-control'), 'no-store')
  assert.deepEqual(r.json, {
    ok: true, available: true, weeklyRemaining: 0, fiveHourRemaining: 0.42,
    weeklyResetAt: '2026-12-26T07:02:00.000Z', fiveHourResetAt: '2026-12-19T12:02:00.000Z',
    exhausted: true, fetchedAt: r.json.fetchedAt, cached: false,
  })
  assert.ok(!Number.isNaN(Date.parse(r.json.fetchedAt)))
  assert.equal(f.quotaState.calls[0].force, undefined, 'plain GET uses the cache (no force)')
  await f.get('/agy-panel/api/gemini/quota?refresh=1')
  assert.equal(f.quotaState.calls[1].force, true, 'manual refresh asks the probe to bypass its TTL')
  // malformed/hostile probe result: only whitelisted, validated fields leave the route.
  f.quotaState.reply = { available: true, weeklyRemaining: 9.9, fiveHourRemaining: 'x', weeklyResetAt: 'not-a-date', fiveHourResetAt: null, extra: 'SHOULD_NOT_LEAK', error: 'Bearer SECRET_SHOULD_NOT_LEAK', cached: 'yes' }
  r = await f.get('/agy-panel/api/gemini/quota')
  assert.equal(r.res.status, 200)
  assert.equal(r.json.available, true)
  assert.equal(r.json.weeklyRemaining, null)
  assert.equal(r.json.fiveHourRemaining, null)
  assert.equal(r.json.weeklyResetAt, null)
  assert.equal(r.json.exhausted, false)
  assert.equal(r.json.cached, false)
  assert.equal(JSON.stringify(r.json).includes('SHOULD_NOT_LEAK'), false)
  // failure shape (probe reported an error): 200 available:false + fixed error code.
  f.quotaState.reply = { ok: true, available: false, error: 'timeout', stderr: 'SECRET_STDERR', weeklyRemaining: 0, exhausted: true }
  r = await f.get('/agy-panel/api/gemini/quota')
  assert.equal(r.res.status, 200)
  assert.equal(r.json.ok, true)
  assert.equal(r.json.available, false)
  assert.equal(r.json.error, 'timeout')
  assert.equal(r.json.weeklyRemaining, null)
  assert.equal(r.json.exhausted, false)
  assert.equal(JSON.stringify(r.json).includes('SECRET_STDERR'), false)
  // arbitrary error text is not echoed.
  f.quotaState.reply = { ok: true, available: false, error: 'Bearer SUPERSECRET', stderr: 'Bearer SUPERSECRET' }
  r = await f.get('/agy-panel/api/gemini/quota')
  assert.equal(r.res.status, 200)
  assert.equal(r.json.error, 'quota_unavailable')
  assert.equal(JSON.stringify(r.json).includes('SUPERSECRET'), false)
  // null probe result → still 200 available:false without throwing.
  f.quotaState.reply = null
  const origGet = f.quotaState.calls.length
  r = await f.get('/agy-panel/api/gemini/quota')
  assert.equal(r.res.status, 200)
  assert.equal(r.json.available, false)
  assert.equal(f.quotaState.calls.length, origGet + 1)
  // Cross-origin GET is rejected by the same Host guard.
  const evil = await f.get('/agy-panel/api/gemini/quota', { origin: 'http://evil.example' })
  assert.equal(evil.res.status, 403)
  // No probe injected at all → controlled available:false without spawning anything.
  const noProbe = await makeFixture(t, { withQuota: false })
  const np = await noProbe.get('/agy-panel/api/gemini/quota')
  assert.equal(np.res.status, 200)
  assert.equal(np.json.ok, true)
  assert.equal(np.json.available, false)
  assert.equal(np.json.error, 'quota_unavailable')
  assert.equal(np.json.exhausted, false)
})

test('quota route: a throwing probe degrades to available:false (no raw exception text)', async (t) => {
  const f = await makeFixture(t)
  // Replace the runner/route probe with one that rejects; the route must catch it.
  const dir = f.dir
  const store = createGroupStore(dir)
  const throwingProbe = { async getQuota() { throw new Error('boom C:\\secret\\agy.exe Bearer VERY_SECRET_TOKEN') } }
  const runner = createGroupRunner({ store, autoSeed: false, adapters: { deepseek: { isAvailable: () => false }, gemini: { isAvailable: () => false }, relay: { isAvailable: () => false } }, geminiQuota: throwingProbe, memberTimeoutMsOverride: 1000 })
  t.after(() => runner.stop())
  const resource = createGroupResource({ store, runner, geminiQuota: throwingProbe, server: { getPort: () => 18080, getProtocol: () => 'http:' } })
  const res = await resource(makeReq('GET', '/agy-panel/api/gemini/quota'))
  assert.equal(res.status, 200)
  const txt = await res.text()
  assert.equal(txt.includes('VERY_SECRET_TOKEN'), false)
  assert.equal(txt.includes('secret'), false)
  const json = JSON.parse(txt)
  assert.equal(json.available, false)
  assert.equal(json.ok, true)
  assert.equal(json.error, 'quota_unavailable')
})

test('handoff POST routes: auth/CSRF/1MiB/validation/state errors are controlled; import/skip/retry success shapes; no prompt/secret echo in errors', async (t) => {
  const f = await makeFixture(t)
  // A waiting multi-member run.
  const first = await f.runner.enqueueMessage({ groupId: f.g.id, text: '路由测试：请一起处理', override: { members: ['deepseek', 'gemini'] } })
  await f.runner.waitIdle()
  const runId = first.run.id
  const base = { group_id: f.g.id, run_id: runId, member_id: 'gemini' }

  // auth / CSRF / content-type
  let res = await f.resource(makeReq('POST', '/agy-panel/api/group/handoff/import', { headers: { 'content-type': 'application/json' }, body: { ...base, text: 'x' } }))
  assert.equal(res.status, 403)
  res = await f.resource(makeReq('POST', '/agy-panel/api/group/handoff/import', { headers: { origin: 'http://evil.example', ...postHeaders }, body: { ...base, text: 'x' } }))
  assert.equal(res.status, 403)
  res = await f.resource(makeReq('POST', '/agy-panel/api/group/handoff/import', { headers: { 'content-type': 'text/plain', 'x-dsh-employee-center': '1' }, body: JSON.stringify({ ...base, text: 'x' }) }))
  assert.equal(res.status, 415)
  res = await f.resource(makeReq('POST', '/agy-panel/api/group/handoff/import', { headers: { ...postHeaders, 'content-length': String(1024 * 1024 + 1) }, body: { ...base, text: 'x' } }))
  assert.equal(res.status, 413)

  // parameter validation (all three routes)
  for (const p of ['/import', '/skip', '/retry']) {
    let r = await f.post('/agy-panel/api/group/handoff' + p, {})
    assert.equal(r.res.status, 400); assert.equal(r.json.code, 'INVALID_HANDOFF_REQUEST'); assert.equal(r.json.ok, false)
    r = await f.post('/agy-panel/api/group/handoff' + p, { group_id: f.g.id, run_id: runId })
    assert.equal(r.res.status, 400); assert.equal(r.json.code, 'INVALID_HANDOFF_REQUEST')
    r = await f.post('/agy-panel/api/group/handoff' + p, { ...base, group_id: 'g-nope' })
    assert.equal(r.res.status, 404); assert.equal(r.json.code, 'GROUP_NOT_FOUND')
    r = await f.post('/agy-panel/api/group/handoff' + p, { ...base, run_id: 'r-nope' })
    assert.equal(r.res.status, 404); assert.equal(r.json.code, 'RUN_NOT_FOUND')
    r = await f.post('/agy-panel/api/group/handoff' + p, { ...base, member_id: 'ghost' })
    assert.equal(r.res.status, 404); assert.equal(r.json.code, 'HANDOFF_MEMBER_NOT_FOUND')
    r = await f.post('/agy-panel/api/group/handoff' + p, { ...base, member_id: 'deepseek' })
    assert.equal(r.res.status, 409); assert.equal(r.json.code, 'HANDOFF_NOT_WAITING')
  }

  // import content validation
  let r = await f.post('/agy-panel/api/group/handoff/import', { ...base, text: '   ' })
  assert.equal(r.res.status, 400); assert.equal(r.json.code, 'EMPTY_HANDOFF_TEXT')
  r = await f.post('/agy-panel/api/group/handoff/import', { ...base, text: 'x'.repeat(20001) })
  assert.equal(r.res.status, 400); assert.equal(r.json.code, 'HANDOFF_TEXT_TOO_LONG')
  const secret = 'sk-abcdefghijklmnopqrstuvwx'
  const sensitive = await f.post('/agy-panel/api/group/handoff/import', { ...base, text: '密钥：' + secret })
  assert.equal(sensitive.res.status, 400); assert.equal(sensitive.json.code, 'HANDOFF_TEXT_SENSITIVE')
  assert.equal(JSON.stringify(sensitive.json).includes(secret), false)
  // nothing changed yet: still waiting & inbox still shows the handoff
  let inbox = await f.get('/agy-panel/api/inbox')
  assert.equal(inbox.res.status, 200)
  assert.equal(inbox.json.items.filter(it => it.type === 'gemini_handoff').length, 1)
  const handoffItem = inbox.json.items.find(it => it.type === 'gemini_handoff')
  assert.equal(JSON.stringify(handoffItem).includes('[群聊设定'), false, 'inbox never carries the full prompt')
  // snapshot carries the run + member handoff prompt (same-origin authenticated read).
  let snap = await f.get('/agy-panel/api/group/snapshot?group_id=' + f.g.id)
  assert.equal(snap.res.status, 200)
  assert.equal(snap.json.group.activeRun.status, 'waiting_handoff')
  assert.equal(snap.json.group.activeRun.members.find(m => m.memberId === 'gemini').status, 'needs_handoff')
  assert.ok(snap.json.group.activeRun.members.find(m => m.memberId === 'gemini').handoff.prompt.includes('[群聊设定'))
  assert.equal('handoff' in handoffItem, false)

  // retry while quota still exhausted → 409 controlled; no agy call.
  let retry = await f.post('/agy-panel/api/group/handoff/retry', base)
  assert.equal(retry.res.status, 409); assert.equal(retry.json.code, 'HANDOFF_STILL_EXHAUSTED'); assert.equal(retry.json.ok, false)
  assert.equal(f.geminiAttempts(), 0)
  // retry success after quota recovers → 200 {ok,outcome:'retried',run}
  f.quotaState.reply = HEALTHY
  retry = await f.post('/agy-panel/api/group/handoff/retry', base)
  assert.equal(retry.res.status, 200)
  assert.equal(retry.json.ok, true)
  assert.equal(retry.json.outcome, 'retried')
  assert.equal(retry.json.run.status, 'done')
  assert.equal(f.geminiAttempts(), 1)
  // retry again after resolution → conflict, no extra call.
  retry = await f.post('/agy-panel/api/group/handoff/retry', base)
  assert.equal(retry.res.status, 409)
  assert.equal(f.geminiAttempts(), 1)
  inbox = await f.get('/agy-panel/api/inbox')
  assert.equal(inbox.json.items.some(it => it.type === 'gemini_handoff'), false)

  // second waiting run → import success then duplicate conflict.
  f.quotaState.reply = EXHAUSTED
  const second = await f.runner.enqueueMessage({ groupId: f.g.id, text: '路由测试：导入', override: { members: ['deepseek', 'gemini'] } })
  await f.runner.waitIdle()
  const base2 = { group_id: f.g.id, run_id: second.run.id, member_id: 'gemini' }
  let imp = await f.post('/agy-panel/api/group/handoff/import', { ...base2, text: '  Gemini App 的网页回复内容  ' })
  assert.equal(imp.res.status, 200)
  assert.equal(imp.json.ok, true)
  assert.equal(imp.json.outcome, 'imported')
  assert.equal(imp.json.run.status, 'done')
  const raw = JSON.stringify(imp.json)
  assert.ok(raw.includes('Gemini App 的网页回复内容'), 'the imported reply is stored on the member message/run')
  await f.runner.waitIdle()
  imp = await f.post('/agy-panel/api/group/handoff/import', { ...base2, text: '重复导入' })
  assert.equal(imp.res.status, 409)
  assert.equal(imp.json.code, 'HANDOFF_ALREADY_IMPORTED')
  assert.equal(imp.json.ok, false)
  // importing into the older (finished) run is refused.
  const old = await f.post('/agy-panel/api/group/handoff/import', { ...base, text: '旧任务' })
  assert.equal(old.res.status, 409)

  // third waiting run → skip success + repeat conflict.
  const third = await f.runner.enqueueMessage({ groupId: f.g.id, text: '路由测试：跳过', override: { members: ['deepseek', 'gemini'] } })
  await f.runner.waitIdle()
  const base3 = { group_id: f.g.id, run_id: third.run.id, member_id: 'gemini' }
  const skip1 = await f.post('/agy-panel/api/group/handoff/skip', base3)
  assert.equal(skip1.res.status, 200)
  assert.equal(skip1.json.ok, true)
  assert.equal(skip1.json.outcome, 'skipped')
  assert.ok(['partial', 'failed'].includes(skip1.json.run.status))
  const skipAgain = await f.post('/agy-panel/api/group/handoff/skip', base3)
  assert.equal(skipAgain.res.status, 409)
  assert.equal(skipAgain.json.code, 'HANDOFF_ALREADY_SKIPPED')
})

test('POST /api/group/update accepts geminiAppFallback (validated, partial, reset) without clobbering toneMode/autoEffort; snapshot exposes it', async (t) => {
  const f = await makeFixture(t)
  let r = await f.post('/agy-panel/api/group/update', { group_id: f.g.id, geminiAppFallback: false })
  assert.equal(r.res.status, 200)
  assert.equal(r.json.group.geminiAppFallback, false)
  assert.equal(r.json.group.toneMode, 'work')
  assert.equal(r.json.group.autoEffort, true)
  r = await f.post('/agy-panel/api/group/update', { group_id: f.g.id, toneMode: 'casual' })
  assert.equal(r.res.status, 200)
  assert.equal(r.json.group.toneMode, 'casual')
  assert.equal(r.json.group.geminiAppFallback, false, 'toneMode-only update keeps geminiAppFallback')
  r = await f.post('/agy-panel/api/group/update', { group_id: f.g.id, autoEffort: false })
  assert.equal(r.json.group.autoEffort, false)
  assert.equal(r.json.group.geminiAppFallback, false, 'autoEffort-only update keeps geminiAppFallback')
  r = await f.post('/agy-panel/api/group/update', { group_id: f.g.id, geminiAppFallback: 'nope' })
  assert.equal(r.res.status, 400)
  assert.equal(r.json.code, 'INVALID_GEMINI_APP_FALLBACK')
  let snap = await f.get('/agy-panel/api/group/snapshot?group_id=' + f.g.id)
  assert.equal(snap.json.group.geminiAppFallback, false)
  r = await f.post('/agy-panel/api/group/update', { group_id: f.g.id, resetDefaults: true })
  assert.equal(r.res.status, 200)
  assert.equal(r.json.group.geminiAppFallback, true, 'resetDefaults restores the default true')
  assert.equal(r.json.group.toneMode, 'work')
  assert.equal(r.json.group.autoEffort, true)
  snap = await f.get('/agy-panel/api/group/snapshot?group_id=' + f.g.id)
  assert.equal(snap.json.group.geminiAppFallback, true)
  // fallback=false is honored by the runner end-to-end: an exhausted quota does not precheck/handoff.
  f.quotaState.reply = EXHAUSTED
  await f.post('/agy-panel/api/group/update', { group_id: f.g.id, geminiAppFallback: false })
  const before = f.quotaState.calls.length
  const sent = await f.post('/agy-panel/api/group/send', { group_id: f.g.id, text: '@Gemini 关闭兜底后照常调用', override: { members: ['gemini'] } })
  assert.equal(sent.res.status, 200)
  await f.runner.waitIdle()
  const doneRun = await f.get('/agy-panel/api/group/snapshot?group_id=' + f.g.id)
  assert.equal(f.quotaState.calls.length, before, 'no quota precheck when geminiAppFallback=false')
  const runs = doneRun.json.group.runs
  const last = runs[runs.length - 1]
  assert.equal(last.status, 'done')
  assert.equal(last.members.find(m => m.memberId === 'gemini').status, 'done')
  // an invalid route still has the old cross-origin check
  const evil = await f.post('/agy-panel/api/group/update', { group_id: f.g.id, geminiAppFallback: false }, { origin: 'http://evil.example' })
  assert.equal(evil.res.status, 403)
})
