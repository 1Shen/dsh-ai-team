// Synthetic numeric strings for redaction tests only.
const sampleDigits1 = String(1).padStart(8, '0')
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { createGroupStore, deriveRoomId } from '../group-store.js'
import { createGroupRunner } from '../group-runner.js'
import { createGroupResource, GROUP_WRITE_PATHS } from '../group-routes.js'
import { createBridgeStore, createResource } from '../host.js'
import { getPersonaPrompt as personaPromptFor, INJECTION_SPEC as PERSONA_SPEC } from '../group-personas.js'

function makeTempDir(prefix = 'dsh-grp-routes-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function makeReq(method, urlPath, { headers = {}, body = null, port = 18080, host = null } = {}) {
  const map = new Map()
  const merged = { host: host ?? `127.0.0.1:${port}`, ...headers }
  for (const [k, v] of Object.entries(merged)) {
    if (v !== undefined && v !== null) map.set(k.toLowerCase(), String(v))
  }
  const raw = body === null ? '' : (typeof body === 'string' ? body : JSON.stringify(body))
  return {
    method,
    url: `http://${map.get('host') || `127.0.0.1:${port}`}${urlPath}`,
    headers: {
      get(name) {
        const v = map.get(String(name).toLowerCase())
        return v === undefined ? null : v
      },
    },
    async text() { return raw },
  }
}

test('group HTTP routes: snapshot auto-seed, create/update/send/claim-code/cancel/memory/security & legacy compat', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const workDir = path.join(dir, 'ws-default')
  fs.mkdirSync(workDir, { recursive: true })

  let hubSeq = 0
  let resolveRemote
  const CODE_SENTINEL = sampleDigits1
  const store = createGroupStore(path.join(dir, 'ec'))
  const runner = createGroupRunner({
    store,
    createHub: async (cwd) => { hubSeq += 1; return { sessionId: `hub-test-${hubSeq}`, cwd } },
    resolveDefaultCwd: async () => workDir,
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal() { return { text: 'DeepSeek 本地回复：结构清晰，可以实施。' } },
        cancelLocal() {},
      },
      gemini: {
        isAvailable: () => true,
        async call() { return { text: 'Gemini 回复：视觉与交互设计建议完成。' } },
        cancel() {},
      },
      relay: {
        isAvailable: () => true,
        async callIntranet({ onCode, onStatus }) {
          onCode(CODE_SENTINEL, new Date(Date.now() + 600_000).toISOString(), 'r-rem-1')
          onStatus('pending_approval', { requestId: 'r-rem-1' })
          return await new Promise(resolve => { resolveRemote = resolve })
        },
        cancelIntranet() { return { localCancelled: true, remoteMayContinue: true } },
      },
    },
  })
  t.after(() => runner.stop())

  const groupResource = createGroupResource({
    store,
    runner,
    server: { getPort: () => 18080, getProtocol: () => 'http:' },
  })
  const baseResource = createResource(createBridgeStore(path.join(dir, 'bridge')), {
    getPort: () => 18080,
    getProtocol: () => 'http:',
  })
  const combined = async (req) => {
    const sub = new URL(req.url).pathname.replace(/^\/agy-panel/, '')
    if (sub.startsWith('/api/group/')) return await groupResource(req)
    return await baseResource(req)
  }

  const postHeaders = { 'content-type': 'application/json', 'x-dsh-employee-center': '1' }

  // 1) Legacy route still works unchanged
  const legacyHealth = await combined(makeReq('GET', '/agy-panel/api/health'))
  assert.equal(legacyHealth.status, 200)
  assert.equal((await legacyHealth.json()).ok, true)

  // 2) Security checks: POST without Origin & without custom header -> 403; cross-origin -> 403; bad content-type -> 415
  const sec1 = await combined(makeReq('POST', '/agy-panel/api/group/create', { headers: { 'content-type': 'application/json' }, body: { name: 'A' } }))
  assert.equal(sec1.status, 403)
  const sec2 = await combined(makeReq('GET', '/agy-panel/api/group/snapshot', { headers: { origin: 'http://evil.example' } }))
  assert.equal(sec2.status, 403)
  const sec3 = await combined(makeReq('POST', '/agy-panel/api/group/create', { headers: { 'content-type': 'text/plain', 'x-dsh-employee-center': '1' }, body: '{}' }))
  assert.equal(sec3.status, 415)

  // 3) First GET snapshot auto-seeds default「员工协作群」once
  const s1Res = await combined(makeReq('GET', '/agy-panel/api/group/snapshot'))
  assert.equal(s1Res.status, 200)
  assert.equal(s1Res.headers.get('cache-control'), 'no-store')
  const s1 = await s1Res.json()
  assert.equal(s1.groups.length, 1)
  assert.equal(s1.groups[0].name, '员工协作群')
  assert.deepEqual(s1.capabilities, { relayBridge: true, deepseek: true, gemini: true, codex: false })
  const defId = s1.groups[0].id

  // Unknown group_id -> 404
  const notFound = await combined(makeReq('GET', '/agy-panel/api/group/snapshot?group_id=g-doesnotexist'))
  assert.equal(notFound.status, 404)

  // 4) POST /api/group/create ignores client-supplied cwd
  const cRes = await combined(makeReq('POST', '/agy-panel/api/group/create', {
    headers: postHeaders,
    body: { name: '专项群', cwd: 'C:\\Windows\\System32' },
  }))
  assert.equal(cRes.status, 200)
  const created = (await cRes.json()).group
  assert.equal(created.name, '专项群')
  assert.equal(created.cwd, workDir, 'must ignore client cwd and use Host default cwd')

  // 5) POST /api/group/update validates members & keeps hubSessionId/cwd immutable
  const badUpd = await combined(makeReq('POST', '/agy-panel/api/group/update', {
    headers: postHeaders,
    body: { group_id: created.id, members: [{ id: 'bad', provider: 'openai' }] },
  }))
  assert.equal(badUpd.status, 400)

  const okUpd = await combined(makeReq('POST', '/agy-panel/api/group/update', {
    headers: postHeaders,
    body: { group_id: created.id, approval: 'intranet', hubSessionId: 'hacked', cwd: 'C:\\evil' },
  }))
  assert.equal(okUpd.status, 200)
  const updJson = await okUpd.json()
  assert.equal(updJson.group.approval, 'intranet')
  assert.equal(updJson.group.hubSessionId, created.hubSessionId)
  assert.equal(updJson.group.cwd, workDir)

  // 6) POST /api/group/send -> immediate return with no verification_code; claim-code burn-on-read 200 then 410
  const sendRes = await combined(makeReq('POST', '/agy-panel/api/group/send', {
    headers: postHeaders,
    body: { group_id: created.id, text: '@出差DS 只读检查内网配置' },
  }))
  assert.equal(sendRes.status, 200)
  const sendRaw = await sendRes.text()
  assert.ok(!sendRaw.includes(CODE_SENTINEL), 'send response must never expose verification code')
  const sendJson = JSON.parse(sendRaw)
  await new Promise(r => setTimeout(r, 20))

  // Snapshot also must never contain verification code or memories body
  const snapDuring = await combined(makeReq('GET', `/agy-panel/api/group/snapshot?group_id=${created.id}`))
  const snapDuringRaw = await snapDuring.text()
  assert.ok(!snapDuringRaw.includes(CODE_SENTINEL))
  const snapDuringJson = JSON.parse(snapDuringRaw)
  assert.equal(snapDuringJson.group.memories, undefined)
  assert.equal(snapDuringJson.group.activeRun.members[0].status, 'pending_approval')

  const claim1 = await combined(makeReq('POST', '/agy-panel/api/group/claim-code', {
    headers: postHeaders,
    body: { group_id: created.id, run_id: sendJson.run.id, member_id: 'deepseek' },
  }))
  assert.equal(claim1.status, 200)
  assert.equal((await claim1.json()).code, CODE_SENTINEL)

  const claim2 = await combined(makeReq('POST', '/agy-panel/api/group/claim-code', {
    headers: postHeaders,
    body: { group_id: created.id, run_id: sendJson.run.id, member_id: 'deepseek' },
  }))
  assert.equal(claim2.status, 410)
  assert.equal((await claim2.json()).code, 'CODE_UNAVAILABLE')

  resolveRemote({ text: '内网只读检查通过，配置一切正常。', channel: 'intranet', requestId: 'r-rem-1' })
  await runner.waitIdle()

  // 7) Memory save (reject sensitive, accept safe, scope isolation) + list + delete
  const badMem = await combined(makeReq('POST', '/agy-panel/api/group/memory/save', {
    headers: postHeaders,
    body: { group_id: created.id, scope: `group:${created.id}`, kind: 'note', title: '密码', content: 'PASSWORD=abc12345' },
  }))
  assert.equal(badMem.status, 400)
  assert.equal((await badMem.json()).code, 'SENSITIVE_CONTENT')

  const badScope = await combined(makeReq('POST', '/agy-panel/api/group/memory/save', {
    headers: postHeaders,
    body: { group_id: created.id, scope: `group:${defId}`, kind: 'note', title: '跨群', content: '试图写到其他群' },
  }))
  assert.equal(badScope.status, 400)

  const okMem = await combined(makeReq('POST', '/agy-panel/api/group/memory/save', {
    headers: postHeaders,
    body: { group_id: created.id, scope: `group:${created.id}`, kind: 'decision', title: '接口约定', content: '所有日期用 20261219 格式', tags: ['约定'], pinned: true },
  }))
  assert.equal(okMem.status, 200)
  const memId = (await okMem.json()).memory.id

  // Default group memory list must NOT see created group's memory
  const defMems = await (await combined(makeReq('GET', `/agy-panel/api/group/memory/list?group_id=${defId}`))).json()
  assert.ok(!defMems.memories.some(m => m.id === memId))

  const createdMems = await (await combined(makeReq('GET', `/agy-panel/api/group/memory/list?group_id=${created.id}&q=约定`))).json()
  assert.equal(createdMems.memories.length, 1)
  assert.equal(createdMems.memories[0].id, memId)

  const delMem = await combined(makeReq('POST', '/agy-panel/api/group/memory/delete', {
    headers: postHeaders,
    body: { id: memId },
  }))
  assert.equal(delMem.status, 200)
  assert.equal((await delMem.json()).deleted, true)

  const delMissing = await combined(makeReq('POST', '/agy-panel/api/group/memory/delete', {
    headers: postHeaders,
    body: { id: memId },
  }))
  assert.equal(delMissing.status, 404)

  // 8) GET /api/group/messages pagination
  const msgPage = await combined(makeReq('GET', `/agy-panel/api/group/messages?group_id=${created.id}&limit=1`))
  assert.equal(msgPage.status, 200)
  const mp = await msgPage.json()
  assert.equal(mp.messages.length, 1)
  assert.equal(mp.hasMore, true)
})

test('v18: preflight routes are removed; new rooms omit legacy preflight/habit defaults; legacy request fields are ignored', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(path.join(dir, 'ec'))
  const prompts = []
  const runner = createGroupRunner({
    store,
    autoSeed: false,
    resolveDefaultCwd: async () => dir,
    createHub: async () => ({ sessionId: 'sess-v18-1' }),
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal({ prompt }) { prompts.push(prompt); return { text: 'DeepSeek 回复' } },
        cancelLocal() {},
      },
      gemini: { isAvailable: () => false },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())
  const groupResource = createGroupResource({ store, runner, server: { getPort: () => 18080, getProtocol: () => 'http:' } })
  const postHeaders = { 'content-type': 'application/json', 'x-dsh-employee-center': '1' }
  assert.equal(GROUP_WRITE_PATHS.includes('/agy-panel/api/group/preflight'), false)
  assert.equal(GROUP_WRITE_PATHS.includes('/agy-panel/api/group/preflight/dismiss'), false)
  const created = (await (await groupResource(makeReq('POST', '/agy-panel/api/group/create', { headers: postHeaders, body: { name: 'v18 路由群' } }))).json()).group
  const gid = created.id
  let snap = await (await groupResource(makeReq('GET', `/agy-panel/api/group/snapshot?group_id=${gid}`))).json()
  assert.equal(snap.group.clarifyBeforeStart, undefined)
  assert.equal(snap.group.preflightExecutor, undefined)
  assert.equal(snap.group.habitFeedback, undefined)
  assert.equal(snap.group.clarifySessionId, null)
  assert.equal('pendingPreflight' in snap, false)
  assert.equal((await groupResource(makeReq('GET', '/agy-panel/api/group/preflight'))).status, 404)
  const postPf = await groupResource(makeReq('POST', '/agy-panel/api/group/preflight', { headers: postHeaders, body: { group_id: gid, text: 'hi' } }))
  assert.equal(postPf.status, 404)
  const dismissPf = await groupResource(makeReq('POST', '/agy-panel/api/group/preflight/dismiss', { headers: postHeaders, body: { group_id: gid } }))
  assert.equal(dismissPf.status, 404)
  // update silently ignores legacy clarifyBeforeStart/preflightExecutor/habitFeedback fields.
  const upd = await groupResource(makeReq('POST', '/agy-panel/api/group/update', { headers: postHeaders, body: { group_id: gid, clarifyBeforeStart: 'bad', preflightExecutor: 'nope', habitFeedback: 'off', autoCall: false } }))
  assert.equal(upd.status, 200)
  const ug = (await upd.json()).group
  assert.equal(ug.autoCall, false)
  assert.equal(ug.clarifyBeforeStart, undefined)
  assert.equal(ug.preflightExecutor, undefined)
  assert.equal(ug.habitFeedback, undefined)
  // send with legacy clarification/preflightId is accepted silently and does not augment prompts.
  const sendRes = await groupResource(makeReq('POST', '/agy-panel/api/group/send', {
    headers: postHeaders,
    body: { group_id: gid, text: '旧客户端消息', override: { members: ['deepseek'] }, clarification: { answers: [{ id: 'q1', question: 'q', answer: 'a' }] }, preflightId: 'pf-old', request_id: 'legacy-send-1' },
  }))
  assert.equal(sendRes.status, 200)
  const sent = await sendRes.json()
  assert.equal('clarification' in sent.run, false)
  assert.equal('augmentedText' in sent.run, false)
  await runner.waitIdle()
  assert.equal(prompts.length, 1)
  assert.equal(prompts[0].includes('【开工前已确认】'), false)
  assert.equal(prompts[0].includes('旧客户端消息'), true)
})

test('group routes G4: legacy clarifyBeforeStart ignored, send clarification ignored, memory save new kinds & partial confirm', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  let hubSeq = 0
  const dsPrompts = []
  const gemPrompts = []
  const store = createGroupStore(path.join(dir, 'ec'))
  const runner = createGroupRunner({
    store,
    autoSeed: false,
    resolveDefaultCwd: async () => dir,
    createHub: async () => { hubSeq += 1; return { sessionId: `sess-${hubSeq}` } },
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal({ prompt, requestId }) {
          dsPrompts.push(prompt)
          return { text: requestId.endsWith(':synthesis') ? '整合结论：按确认结果完成。' : 'DeepSeek 回复：实现代码。' }
        },
        cancelLocal() {},
      },
      gemini: {
        isAvailable: () => true,
        async call({ prompt }) {
          gemPrompts.push(prompt)
          return { text: 'Gemini 回复：UI 设计。' }
        },
        cancel() {},
      },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())
  const groupResource = createGroupResource({ store, runner, server: { getPort: () => 18080, getProtocol: () => 'http:' } })
  const postHeaders = { 'content-type': 'application/json', 'x-dsh-employee-center': '1' }

  const created = (await (await groupResource(makeReq('POST', '/agy-panel/api/group/create', { headers: postHeaders, body: { name: '确认更新群' } }))).json()).group
  const gid = created.id

  // Legacy clarifyBeforeStart is silently ignored (no validation error, no new field).
  let upd = (await (await groupResource(makeReq('POST', '/agy-panel/api/group/update', { headers: postHeaders, body: { group_id: gid, clarifyBeforeStart: true } }))).json()).group
  assert.equal(upd.clarifyBeforeStart, undefined)
  let snap = await (await groupResource(makeReq('GET', `/agy-panel/api/group/snapshot?group_id=${gid}`))).json()
  assert.equal(snap.group.clarifyBeforeStart, undefined)
  assert.equal(snap.groups.find(g => g.id === gid).clarifyBeforeStart, undefined)
  for (const bad of ['false', 0, null, {}, []]) {
    const r = await groupResource(makeReq('POST', '/agy-panel/api/group/update', { headers: postHeaders, body: { group_id: gid, clarifyBeforeStart: bad } }))
    assert.equal(r.status, 200, 'legacy clarifyBeforeStart ignored: ' + JSON.stringify(bad))
  }
  assert.equal(store.getGroupMeta(gid).clarifyBeforeStart, undefined)
  upd = (await (await groupResource(makeReq('POST', '/agy-panel/api/group/update', { headers: postHeaders, body: { group_id: gid, resetDefaults: true } }))).json()).group
  assert.equal(upd.clarifyBeforeStart, undefined)
  // Client cannot tamper with hubSessionId / clarifySessionId / cwd via update.
  store.setClarifySessionId(gid, 'internal-clarify')
  upd = (await (await groupResource(makeReq('POST', '/agy-panel/api/group/update', { headers: postHeaders, body: { group_id: gid, hubSessionId: 'hacked', clarifySessionId: 'hacked', cwd: 'C:\\evil' } }))).json()).group
  assert.equal(upd.hubSessionId, created.hubSessionId)
  assert.equal(upd.clarifySessionId, 'internal-clarify')
  assert.equal(upd.cwd, created.cwd)

  // memory/save: new kind defaults (global / confirmed / manual).
  let r = await groupResource(makeReq('POST', '/agy-panel/api/group/memory/save', { headers: postHeaders, body: { group_id: gid, kind: 'profile', title: '用户身份', content: '桌面端开发者' } }))
  assert.equal(r.status, 200)
  let mem = (await r.json()).memory
  assert.equal(mem.kind, 'profile')
  assert.equal(mem.scope, 'global')
  assert.equal(mem.confidence, 'confirmed')
  assert.equal(mem.source.origin, 'manual')
  assert.equal(mem.auto, false)
  // explicit inferred + auto + origin preflight.
  r = await groupResource(makeReq('POST', '/agy-panel/api/group/memory/save', { headers: postHeaders, body: { group_id: gid, kind: 'habit', title: '待确认习惯', content: '喜欢先结论', confidence: 'inferred', auto: true, source: { origin: 'preflight' } } }))
  assert.equal(r.status, 200)
  const infer = (await r.json()).memory
  assert.equal(infer.confidence, 'inferred')
  assert.equal(infer.auto, true)
  assert.equal(infer.source.origin, 'preflight')
  // invalid confidence / origin enum → 400.
  r = await groupResource(makeReq('POST', '/agy-panel/api/group/memory/save', { headers: postHeaders, body: { group_id: gid, kind: 'rule', title: '非法置信度', content: 'x', confidence: 'maybe' } }))
  assert.equal(r.status, 400)
  assert.equal((await r.json()).code, 'INVALID_MEMORY_CONFIDENCE')
  r = await groupResource(makeReq('POST', '/agy-panel/api/group/memory/save', { headers: postHeaders, body: { group_id: gid, kind: 'rule', title: '非法来源', content: 'x', source: { origin: 'robot' } } }))
  assert.equal(r.status, 400)
  assert.equal((await r.json()).code, 'INVALID_MEMORY_ORIGIN')
  // sensitive content rejected for about-you kinds.
  r = await groupResource(makeReq('POST', '/agy-panel/api/group/memory/save', { headers: postHeaders, body: { group_id: gid, kind: 'rule', title: '密钥', content: 'PASSWORD=abc12345' } }))
  assert.equal(r.status, 400)
  assert.equal((await r.json()).code, 'SENSITIVE_CONTENT')
  // partial confirm {id, confidence:'confirmed'} preserves every other field.
  r = await groupResource(makeReq('POST', '/agy-panel/api/group/memory/save', { headers: postHeaders, body: { id: infer.id, confidence: 'confirmed' } }))
  assert.equal(r.status, 200)
  const confirmedMem = (await r.json()).memory
  assert.equal(confirmedMem.confidence, 'confirmed')
  assert.equal(confirmedMem.title, '待确认习惯')
  assert.equal(confirmedMem.content, '喜欢先结论')
  assert.equal(confirmedMem.kind, 'habit')
  assert.equal(confirmedMem.auto, true)
  assert.equal(confirmedMem.source.origin, 'preflight')
  // editing an inferred entry without confidence keeps it inferred.
  r = await groupResource(makeReq('POST', '/agy-panel/api/group/memory/save', { headers: postHeaders, body: { group_id: gid, kind: 'profile', title: '待确认事实', content: '内容一', confidence: 'inferred' } }))
  const inf2 = (await r.json()).memory
  r = await groupResource(makeReq('POST', '/agy-panel/api/group/memory/save', { headers: postHeaders, body: { id: inf2.id, title: '待确认事实改', content: '内容二' } }))
  const editedMem = (await r.json()).memory
  assert.equal(editedMem.confidence, 'inferred')
  assert.equal(editedMem.title, '待确认事实改')
  assert.equal(editedMem.content, '内容二')
  assert.equal(editedMem.kind, 'profile')
  // memory/list returns new kinds/confidence/origin; q filter still works.
  const listed = await (await groupResource(makeReq('GET', `/agy-panel/api/group/memory/list?group_id=${gid}`))).json()
  const got = listed.memories.find(m => m.id === mem.id)
  assert.equal(got.kind, 'profile')
  assert.equal(got.confidence, 'confirmed')
  assert.equal(got.source.origin, 'manual')
  assert.ok(listed.memories.some(m => m.id === inf2.id && m.confidence === 'inferred'))
  const searched = await (await groupResource(makeReq('GET', `/agy-panel/api/group/memory/list?group_id=${gid}&q=${encodeURIComponent('用户身份')}`))).json()
  assert.equal(searched.memories.length, 1)
  assert.equal(searched.memories[0].id, mem.id)

  // Legacy clarification is silently ignored: routing/prompts use the original
  // text; request_id idempotency still works.
  const original = '帮我处理一下这件事'
  const clarification = { answers: [{ id: 'q1', question: '范围？', answer: '请做 UI 设计并写实现代码' }], assumptions: ['交付中文文档'] }
  store.updateGroup(gid, { synthesis: true, synthesisExecutor: 'deepseek' }) // this test covers the optional legacy synthesis path
  const bothOverride = { members: ['deepseek', 'gemini'] }
  let res = await groupResource(makeReq('POST', '/agy-panel/api/group/send', { headers: postHeaders, body: { group_id: gid, text: original, clarification, override: bothOverride, request_id: 'route-clar-1' } }))
  assert.equal(res.status, 200)
  const run = (await res.json()).run
  assert.equal(run.text, original)
  assert.equal('clarification' in run, false)
  assert.equal('augmentedText' in run, false)
  assert.deepEqual(run.called.slice().sort(), ['deepseek', 'gemini'], 'manual override selects both members')
  await runner.waitIdle()
  const detail = await (await groupResource(makeReq('GET', `/agy-panel/api/group/snapshot?group_id=${gid}`))).json()
  const userMsgs = detail.group.messages.filter(m => m.role === 'user')
  assert.equal(userMsgs.length, 1)
  assert.equal(userMsgs[0].text, original)
  assert.equal(dsPrompts.length, 2, 'DeepSeek member + synthesis prompts')
  assert.equal(gemPrompts.length, 1)
  for (const prompt of [dsPrompts[0], gemPrompts[0]]) {
    assert.equal(prompt.includes('【开工前已确认】'), false)
    assert.ok(prompt.includes(original))
  }
  // v20 template D: synthesis gets only the compact header + member replies (no original task echoed).
  assert.ok(dsPrompts[1].startsWith('[群聊整合]'))
  assert.equal(dsPrompts[1].includes('【开工前已确认】'), false)
  const storedRun = store.getRun(gid, run.id)
  assert.equal(storedRun.text, original)
  assert.equal('clarification' in storedRun, false)
  // request_id retry returns the same run, no new user message.
  const beforeMsgs = store.getGroupDetail(gid).messages.length
  res = await groupResource(makeReq('POST', '/agy-panel/api/group/send', { headers: postHeaders, body: { group_id: gid, text: original, clarification, request_id: 'route-clar-1' } }))
  assert.equal(res.status, 200)
  assert.equal((await res.json()).run.id, run.id)
  assert.equal(store.getGroupDetail(gid).messages.length, beforeMsgs)
  // Old send without clarification unchanged: no clarification/augmentedText, route on original, no confirm block in prompt.
  dsPrompts.length = 0
  gemPrompts.length = 0
  res = await groupResource(makeReq('POST', '/agy-panel/api/group/send', { headers: postHeaders, body: { group_id: gid, text: '只回复一句好的', override: { members: ['deepseek'] } } }))
  assert.equal(res.status, 200)
  const oldRun = (await res.json()).run
  assert.deepEqual(oldRun.called, ['deepseek'])
  assert.equal('clarification' in oldRun, false)
  assert.equal('augmentedText' in oldRun, false)
  await runner.waitIdle()
  assert.equal(dsPrompts.length, 1)
  assert.equal(dsPrompts[0].includes('【开工前已确认】'), false)
})

test('group routes G4.1: toneMode partial update/validation/reset/snapshot; persona prompts never exposed via API or stored', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  let hubSeq = 0
  const store = createGroupStore(path.join(dir, 'ec'))
  const runner = createGroupRunner({
    store,
    autoSeed: false,
    resolveDefaultCwd: async () => dir,
    createHub: async () => { hubSeq += 1; return { sessionId: `sess-tone-${hubSeq}` } },
    adapters: {
      deepseek: { isAvailable: () => true, async callLocal() { return { text: 'DeepSeek 回复。' } }, cancelLocal() {} },
      gemini: { isAvailable: () => false },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())
  const groupResource = createGroupResource({ store, runner, server: { getPort: () => 18080, getProtocol: () => 'http:' } })
  const postHeaders = { 'content-type': 'application/json', 'x-dsh-employee-center': '1' }
  const snapshot = async (gid) => (await (await groupResource(makeReq('GET', `/agy-panel/api/group/snapshot?group_id=${gid}`))).json())
  const prompts = [personaPromptFor('deepseek', 'work'), personaPromptFor('deepseek', 'casual'), personaPromptFor('gemini', 'work'), personaPromptFor('gemini', 'casual')]
  const assertNoPersona = (raw, where) => {
    assert.equal(raw.includes('systemPrompt'), false, where + ' must not expose systemPrompt')
    assert.equal(raw.includes(PERSONA_SPEC.priorityNote), false, where + ' must not expose priorityNote')
    for (const p of prompts) assert.equal(raw.includes(p), false, where + ' must not expose persona prompt text')
  }

  // Create → default toneMode work in snapshot detail & groups summary.
  const created = (await (await groupResource(makeReq('POST', '/agy-panel/api/group/create', { headers: postHeaders, body: { name: '语气路由群' } }))).json()).group
  const gid = created.id
  let snap = await snapshot(gid)
  assert.equal(snap.group.toneMode, 'work')
  assert.equal(snap.groups.find(x => x.id === gid).toneMode, 'work')
  assertNoPersona(JSON.stringify(snap), 'snapshot')
  assert.equal(JSON.stringify(snap.group).includes('persona'), false)

  // Customize other settings; the toneMode-only update below must keep them.
  const preUpdate = (await (await groupResource(makeReq('POST', '/agy-panel/api/group/update', {
    headers: postHeaders,
    body: { group_id: gid, autoCall: false, synthesis: false, autoMemory: false, approval: 'intranet', memberTimeoutSec: 120, intranetKeywords: ['内网X'] },
  }))).json()).group
  assert.equal(preUpdate.clarifyBeforeStart, undefined)
  assert.equal(preUpdate.toneMode, 'work')

  // Partial update {group_id, toneMode:'casual'} → {ok:true, group}, everything else kept.
  const upRes = await groupResource(makeReq('POST', '/agy-panel/api/group/update', { headers: postHeaders, body: { group_id: gid, toneMode: 'casual' } }))
  assert.equal(upRes.status, 200)
  const upJson = await upRes.json()
  assert.equal(upJson.ok, true)
  assert.equal(upJson.group.toneMode, 'casual')
  for (const key of ['id', 'name', 'hubSessionId', 'cwd', 'clarifySessionId', 'autoCall', 'synthesis', 'autoMemory', 'approval', 'memberTimeoutSec', 'intranetKeywords']) {
    assert.deepEqual(upJson.group[key], preUpdate[key], 'toneMode-only update keeps ' + key)
  }
  assert.deepEqual(upJson.group.members, preUpdate.members)
  snap = await snapshot(gid)
  assert.equal(snap.group.toneMode, 'casual')
  assert.equal(snap.groups.find(x => x.id === gid).toneMode, 'casual')
  assertNoPersona(JSON.stringify(snap), 'snapshot after casual')

  // Invalid toneMode → controlled 400 INVALID_TONE_MODE; state unchanged; no leak.
  for (const bad of ['Work', 'auto', 0, 1, true, null, {}, []]) {
    const r = await groupResource(makeReq('POST', '/agy-panel/api/group/update', { headers: postHeaders, body: { group_id: gid, toneMode: bad } }))
    assert.equal(r.status, 400, 'invalid toneMode ' + JSON.stringify(bad))
    const body = await r.json()
    assert.equal(body.ok, false)
    assert.equal(body.code, 'INVALID_TONE_MODE')
    assert.equal(body.message, '语气模式只能是 work 或 casual。')
  }
  assert.equal(store.getGroupMeta(gid).toneMode, 'casual')
  assert.equal(store.getGroupMeta(gid).autoCall, false)

  // resetDefaults → work (clarifyBeforeStart back to true as before).
  const reset = (await (await groupResource(makeReq('POST', '/agy-panel/api/group/update', { headers: postHeaders, body: { group_id: gid, resetDefaults: true } }))).json()).group
  assert.equal(reset.toneMode, 'work')
  assert.equal(reset.clarifyBeforeStart, undefined)
  snap = await snapshot(gid)
  assert.equal(snap.group.toneMode, 'work')
  assert.equal(snap.groups.find(x => x.id === gid).toneMode, 'work')

  // Memory list API never contains persona text either.
  await groupResource(makeReq('POST', '/agy-panel/api/group/memory/save', { headers: postHeaders, body: { group_id: gid, kind: 'rule', title: '交付规则', content: '交付文档默认中文' } }))
  const memRaw = await (await groupResource(makeReq('GET', `/agy-panel/api/group/memory/list?group_id=${gid}`))).text()
  assertNoPersona(memRaw, 'memory/list')
  // On disk the group/memories/index files never persist persona prompts.
  await store.flushAll()
  for (const file of ['groups-index.json', 'memories.json', path.join('groups', `${gid}.json`)]) {
    const raw = fs.readFileSync(path.join(dir, 'ec', file), 'utf8')
    for (const p of prompts) assert.equal(raw.includes(p), false, file + ' must not contain persona prompt')
    assert.equal(raw.includes(PERSONA_SPEC.priorityNote), false, file + ' must not contain priorityNote')
  }
})

test('group routes G4.2: autoEffort partial update/validation/reset/snapshot; run effortPlan visible in snapshot', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  let hubSeq = 0
  const store = createGroupStore(path.join(dir, 'ec'))
  const runner = createGroupRunner({
    store,
    autoSeed: false,
    resolveDefaultCwd: async () => dir,
    createHub: async () => { hubSeq += 1; return { sessionId: `sess-effort-${hubSeq}` } },
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal({ effort }) {
          const eff = effort ?? null
          return { text: 'DeepSeek 回复。', effort: eff ? { requested: eff, applied: true, level: eff } : null }
        },
        cancelLocal() {},
      },
      gemini: { isAvailable: () => false },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())
  const groupResource = createGroupResource({ store, runner, server: { getPort: () => 18080, getProtocol: () => 'http:' } })
  const postHeaders = { 'content-type': 'application/json', 'x-dsh-employee-center': '1' }
  const snapshot = async (gid) => (await (await groupResource(makeReq('GET', `/agy-panel/api/group/snapshot?group_id=${gid}`))).json())

  // New group: autoEffort defaults to true in detail + summary + snapshot.
  const created = (await (await groupResource(makeReq('POST', '/agy-panel/api/group/create', { headers: postHeaders, body: { name: '档位路由群' } }))).json()).group
  const gid = created.id
  let snap = await snapshot(gid)
  assert.equal(snap.group.autoEffort, true)
  assert.equal(snap.groups.find(x => x.id === gid).autoEffort, true)

  // Customize other settings; the autoEffort-only partial update must keep them.
  const preUpdate = (await (await groupResource(makeReq('POST', '/agy-panel/api/group/update', {
    headers: postHeaders,
    body: { group_id: gid, toneMode: 'casual', autoCall: false, synthesis: false, autoMemory: false, approval: 'intranet', memberTimeoutSec: 120, intranetKeywords: ['内网X'] },
  }))).json()).group
  assert.equal(preUpdate.autoEffort, true)
  assert.equal(preUpdate.toneMode, 'casual')
  const upRes = await groupResource(makeReq('POST', '/agy-panel/api/group/update', { headers: postHeaders, body: { group_id: gid, autoEffort: false } }))
  assert.equal(upRes.status, 200)
  const upJson = await upRes.json()
  assert.equal(upJson.ok, true)
  assert.equal(upJson.group.autoEffort, false)
  for (const key of ['id', 'name', 'hubSessionId', 'cwd', 'toneMode', 'clarifySessionId', 'autoCall', 'synthesis', 'autoMemory', 'approval', 'memberTimeoutSec', 'intranetKeywords']) {
    assert.deepEqual(upJson.group[key], preUpdate[key], 'autoEffort-only update keeps ' + key)
  }
  assert.deepEqual(upJson.group.members, preUpdate.members)
  snap = await snapshot(gid)
  assert.equal(snap.group.autoEffort, false)
  assert.equal(snap.groups.find(x => x.id === gid).autoEffort, false)
  assert.equal(snap.group.toneMode, 'casual')

  // Invalid autoEffort values → controlled 400 INVALID_AUTO_EFFORT; state unchanged.
  for (const bad of ['false', 'true', 0, 1, null, {}, []]) {
    const r = await groupResource(makeReq('POST', '/agy-panel/api/group/update', { headers: postHeaders, body: { group_id: gid, autoEffort: bad } }))
    assert.equal(r.status, 400, 'invalid autoEffort ' + JSON.stringify(bad))
    const body = await r.json()
    assert.equal(body.ok, false)
    assert.equal(body.code, 'INVALID_AUTO_EFFORT')
    assert.equal(body.message, '自动档位只能是布尔值。')
  }
  assert.equal(store.getGroupMeta(gid).autoEffort, false)
  assert.equal(store.getGroupMeta(gid).toneMode, 'casual')
  assert.equal(store.getGroupMeta(gid).autoCall, false)

  // resetDefaults → autoEffort true (toneMode back to work).
  const reset = (await (await groupResource(makeReq('POST', '/agy-panel/api/group/update', { headers: postHeaders, body: { group_id: gid, resetDefaults: true } }))).json()).group
  assert.equal(reset.autoEffort, true)
  assert.equal(reset.toneMode, 'work')
  assert.equal(reset.clarifyBeforeStart, undefined)
  snap = await snapshot(gid)
  assert.equal(snap.group.autoEffort, true)

  // Turn autoEffort back on and send a normal task: snapshot exposes the run's effortPlan.
  await groupResource(makeReq('POST', '/agy-panel/api/group/update', { headers: postHeaders, body: { group_id: gid, autoEffort: true } }))
  const sendRes = await groupResource(makeReq('POST', '/agy-panel/api/group/send', { headers: postHeaders, body: { group_id: gid, text: '只回复「档位 low 测试 OK」，不要调用工具', override: { members: ['deepseek'] } } }))
  assert.equal(sendRes.status, 200)
  const sent = await sendRes.json()
  assert.deepEqual(Object.keys(sent.run.effortPlan.byMember), ['deepseek'])
  assert.deepEqual(sent.run.effortPlan, { effortMode: 'sticky', byMember: sent.run.effortPlan.byMember,
    autoEffort: true, level: 'low', reasons: [],
    deepseek: 'low', gemini: 'medium', codex: 'low', synthesis: 'high', intranet: 'uncontrolled',
  })
  await runner.waitIdle()
  snap = await snapshot(gid)
  const storedRun = snap.group.runs.find(r => r.id === sent.run.id)
  assert.ok(storedRun, 'sent run visible in snapshot')
  assert.deepEqual(storedRun.effortPlan, sent.run.effortPlan)
  assert.equal(storedRun.members[0].effort, 'low')
  assert.equal(snap.group.effortMode, 'sticky')
  assert.equal(snap.group.effortLocks.deepseek.source, 'auto')
  const lock = (memberId, level) => groupResource(makeReq('POST', '/agy-panel/api/group/effort-lock', {
    headers: postHeaders, body: { groupId: gid, memberId, level },
  }))
  assert.equal((await lock('gemini', 'low')).status, 400)
  assert.equal((await lock('deepseek', 'max')).status, 400)
  assert.equal((await lock('gemini', 'medium')).status, 200)
  assert.equal((await snapshot(gid)).group.effortLocks.gemini.source, 'manual')
  assert.equal((await lock('gemini', null)).status, 200)
  assert.deepEqual(Object.keys((await snapshot(gid)).group.effortLocks), ['deepseek'])
  assert.equal((await lock('*', null)).status, 200)
  assert.deepEqual((await snapshot(gid)).group.effortLocks, {})
  assert.equal(storedRun.members[0].effortApplied, true)
  const snapRaw = JSON.stringify(snap)
  assert.equal(snapRaw.includes('xhigh'), false)
  assert.equal(snapRaw.includes('"max"'), false)
})

test('group route POST /api/group/synthesize: on-demand only, CSRF-protected, returns saved synthesis, idempotent, validates', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(path.join(dir, 'ec'))
  const dsCalls = []
  const runner = createGroupRunner({
    store, autoSeed: false,
    createHub: async () => ({ sessionId: 'sess-synth-1' }),
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal(args) {
          dsCalls.push(args)
          return { text: args.requestId.includes('synthesis') ? '按需整合结果。' : 'DeepSeek 成员结果。', effort: args.effort ? { requested: args.effort, applied: true, level: args.effort } : null }
        },
        cancelLocal() {},
      },
      gemini: { isAvailable: () => true, async call() { return { text: 'Gemini 成员结果。' } }, cancel() {} },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())
  const groupResource = createGroupResource({ store, runner, server: { getPort: () => 18080, getProtocol: () => 'http:' } })
  const postHeaders = { 'content-type': 'application/json', 'x-dsh-employee-center': '1' }
  assert.ok(GROUP_WRITE_PATHS.includes('/agy-panel/api/group/synthesize'))
  const g = store.createGroup({ name: '按需整合路由群', hubSessionId: 'hub-synth-route', cwd: dir })
  store.updateGroup(g.id, { synthesisExecutor: 'deepseek' })
  const { run } = await runner.enqueueMessage({ groupId: g.id, text: '给我一些建议', override: { members: ['deepseek', 'gemini'] } })
  await runner.waitIdle()
  assert.equal(dsCalls.length, 1, 'no automatic synthesis call in slim default')

  const noHeader = await groupResource(makeReq('POST', '/agy-panel/api/group/synthesize', { headers: { 'content-type': 'application/json' }, body: { group_id: g.id, run_id: run.id } }))
  assert.equal(noHeader.status, 403)
  const bad = await groupResource(makeReq('POST', '/agy-panel/api/group/synthesize', { headers: postHeaders, body: { group_id: g.id } }))
  assert.equal(bad.status, 400)
  assert.equal((await bad.json()).code, 'INVALID_SYNTHESIS_REQUEST')

  const res = await groupResource(makeReq('POST', '/agy-panel/api/group/synthesize', { headers: postHeaders, body: { group_id: g.id, run_id: run.id } }))
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.equal(body.ok, true)
  assert.equal(body.deduplicated, false)
  assert.equal(body.run.synthesis.status, 'done')
  assert.equal(body.run.synthesis.text, '按需整合结果。')
  assert.equal(dsCalls.length, 2)
  const again = await groupResource(makeReq('POST', '/agy-panel/api/group/synthesize', { headers: postHeaders, body: { group_id: g.id, run_id: run.id } }))
  assert.equal(again.status, 200)
  assert.equal((await again.json()).deduplicated, true)
  assert.equal(dsCalls.length, 2)
  const notFound = await groupResource(makeReq('POST', '/agy-panel/api/group/synthesize', { headers: postHeaders, body: { group_id: g.id, run_id: 'r-nope' } }))
  assert.equal(notFound.status, 404)
  assert.equal((await notFound.json()).code, 'RUN_NOT_FOUND')
})

test('group route update: synthesisExecutor (deepseek/gemini) and memberTimeoutSec null pass through; invalid executor rejected', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(path.join(dir, 'ec'))
  const runner = { capabilities: () => ({}) }
  const groupResource = createGroupResource({ store, runner, server: { getPort: () => 18080, getProtocol: () => 'http:' } })
  const postHeaders = { 'content-type': 'application/json', 'x-dsh-employee-center': '1' }
  const g = store.createGroup({ name: '路由整合者设置群', hubSessionId: 'hub-exec-route', cwd: dir })
  assert.equal(g.synthesisExecutor, 'gemini')
  const res = await groupResource(makeReq('POST', '/agy-panel/api/group/update', { headers: postHeaders, body: { group_id: g.id, synthesis: true, synthesisExecutor: 'gemini', memberTimeoutSec: null, voiceCleanup: false } }))
  assert.equal(res.status, 200)
  const updated = (await res.json()).group
  assert.equal(updated.synthesisExecutor, 'gemini')
  assert.equal(updated.memberTimeoutSec, null)
  assert.equal(updated.synthesis, true)
  assert.equal(updated.voiceCleanup, false)
  const bad = await groupResource(makeReq('POST', '/agy-panel/api/group/update', { headers: postHeaders, body: { group_id: g.id, synthesisExecutor: 'openai' } }))
  assert.equal(bad.status, 400)
  assert.equal((await bad.json()).code, 'INVALID_SYNTHESIS_EXECUTOR')
  assert.equal(store.getGroupMeta(g.id).synthesisExecutor, 'gemini', 'invalid update leaves the stored executor unchanged')
  const reset = await groupResource(makeReq('POST', '/agy-panel/api/group/update', { headers: postHeaders, body: { group_id: g.id, resetDefaults: true } }))
  assert.equal(reset.status, 200)
  const resetGroup = (await reset.json()).group
  assert.equal(resetGroup.synthesisExecutor, 'gemini')
  assert.equal(resetGroup.synthesis, false)
  assert.equal(resetGroup.memberTimeoutSec, null)
  assert.equal(resetGroup.voiceCleanup, true)
})

test('v22 group routes: codex write paths registered; dm:codex room mode; ephemeral preview includes ChatGPT member and peakCodingRouting', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const workDir = path.join(dir, 'ws-codex')
  fs.mkdirSync(workDir, { recursive: true })
  const store = createGroupStore(path.join(dir, 'ec'), { layout: 'rooms' })
  const noAdapter = { isAvailable: () => false }
  const runner = createGroupRunner({
    store,
    adapters: { deepseek: noAdapter, gemini: noAdapter, relay: noAdapter, codex: noAdapter },
  })
  t.after(() => runner.stop())
  const groupResource = createGroupResource({
    store,
    runner,
    server: { getPort: () => 18080, getProtocol: () => 'http:' },
    resolveCwdForSession: async (sid) => (['S-codex-room', 'S-role-new'].includes(sid) ? workDir : null),
  })
  const postHeaders = { 'content-type': 'application/json', 'x-dsh-employee-center': '1' }

  // Write whitelist: Codex POSTs are registered; read-only Codex GETs are not.
  for (const p of ['/agy-panel/api/codex/send', '/agy-panel/api/codex/cancel', '/agy-panel/api/codex/reset']) {
    assert.ok(GROUP_WRITE_PATHS.includes(p), 'codex write path registered: ' + p)
  }
  for (const p of ['/agy-panel/api/codex/snapshot', '/agy-panel/api/codex/models', '/agy-panel/api/codex/quota']) {
    assert.equal(GROUP_WRITE_PATHS.includes(p), false, 'codex GET is not a write path: ' + p)
  }

  // GET preview of an unmaterialized native room is read-only: it now carries
  // the built-in ChatGPT member and the peak-routing default, never writes.
  const previewRes = await groupResource(makeReq('GET', '/agy-panel/api/group/snapshot?group_id=r-codex-preview&anchor_session_id=S-codex-room'))
  assert.equal(previewRes.status, 200)
  const preview = (await previewRes.json()).group
  assert.equal(preview.ephemeral, true)
  assert.equal(preview.peakCodingRouting, true)
  const codexMember = preview.members.find((m) => m.id === 'codex')
  assert.ok(codexMember, 'ephemeral preview includes the built-in codex member')
  assert.equal(codexMember.provider, 'codex')
  assert.equal(codexMember.displayName, 'ChatGPT')
  assert.equal(codexMember.defaultChannel, 'codex')
  assert.deepEqual(codexMember.supportedChannels, ['codex'])
  assert.equal(codexMember.defaultCall, false)
  assert.equal(store.getGroupMeta('r-codex-preview'), null, 'GET must not materialize the room on disk')

  const newId = deriveRoomId('S-role-new')
  const update = await groupResource(makeReq('POST', '/agy-panel/api/group/update', {
    headers: postHeaders,
    body: { group_id: newId, anchor_session_id: 'S-role-new', title: 'First save', autoEffort: false },
  }))
  assert.equal(update.status, 200)
  assert.equal(store.getGroupMeta(newId).autoEffort, false)

  // POST /api/rooms/mode accepts dm:codex (new) and still rejects unknown modes.
  const modeRoomId = deriveRoomId('S-codex-room')
  const modeRes = await groupResource(makeReq('POST', '/agy-panel/api/rooms/mode', {
    headers: postHeaders,
    body: { room_id: modeRoomId, anchor_session_id: 'S-codex-room', mode: 'dm:codex', title: 'ChatGPT 私聊' },
  }))
  assert.equal(modeRes.status, 200)
  const modeBody = await modeRes.json()
  assert.equal(modeBody.ok, true)
  assert.equal(modeBody.room.id, modeRoomId)
  assert.equal(modeBody.room.lastMode, 'dm:codex')
  assert.equal(modeBody.room.peakCodingRouting, true, 'native rooms default peakCodingRouting on')
  assert.equal(modeBody.room.members.some((m) => m.id === 'codex'), true)
  const badMode = await groupResource(makeReq('POST', '/agy-panel/api/rooms/mode', {
    headers: postHeaders,
    body: { room_id: modeRoomId, anchor_session_id: 'S-codex-room', mode: 'dm:gpt' },
  }))
  assert.equal(badMode.status, 400)
  assert.equal((await badMode.json()).code, 'INVALID_ROOM_MODE')
})
