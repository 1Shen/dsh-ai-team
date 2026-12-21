// Synthetic numeric strings for redaction tests only.
const sampleDigits1 = String(1).padStart(8, '0')
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { createGroupStore } from '../group-store.js'
import { createGroupRunner, parseGroupHandoffTail } from '../group-runner.js'
import { createGroupResource } from '../group-routes.js'
import { roomMemberFromEmployee } from '../group-employees.js'

function makeTempDir(prefix = 'dsh-v18-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function makeReq(method, pathname, { body, headers } = {}) {
  const hdrs = { host: '127.0.0.1:18080', ...(headers || {}) }
  if (body !== undefined) hdrs['content-type'] = 'application/json'
  return {
    method,
    url: 'http://127.0.0.1:18080' + pathname,
    headers: new Headers(hdrs),
    async text() { return body === undefined ? '' : JSON.stringify(body) },
  }
}

function makeRunner(store, dir, handlers = {}) {
  const calls = { ds: [], gemini: [], hub: 0 }
  const adapters = {
    deepseek: {
      isAvailable: () => true,
      async callLocal(args) { calls.ds.push(args); return typeof handlers.deepseek === 'function' ? await handlers.deepseek(args) : { text: 'DeepSeek 回复' } },
      cancelLocal() {},
    },
    gemini: {
      isAvailable: () => true,
      async call(args) { calls.gemini.push(args); return typeof handlers.gemini === 'function' ? await handlers.gemini(args) : { text: 'Gemini 回复' } },
      cancel() {},
    },
    relay: { isAvailable: () => false },
  }
  const runner = createGroupRunner({
    store, autoSeed: false,
    resolveDefaultCwd: async () => dir,
    createHub: async () => { calls.hub += 1; return { sessionId: 'aux-created-' + calls.hub } },
    adapters,
  })
  return { runner, calls }
}

test('v18 old room compatibility: legacy fields ignored, clarifySessionId hidden from sidebar, historical inferred memory confirm/delete', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '旧房间', hubSessionId: 'hub-old-room', cwd: dir })
  store.setClarifySessionId(g.id, 'aux-old-session')
  store.saveManualMemory({ group_id: g.id, scope: 'global', kind: 'habit', title: '旧推断习惯', content: '回答先给结论', confidence: 'inferred', auto: true, source: { origin: 'preflight' } })
  await store.flushAll()
  const idxPath = path.join(dir, 'groups-index.json')
  const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'))
  Object.assign(idx.groups[0], { clarifyBeforeStart: true, preflightExecutor: 'deepseek', habitFeedback: false })
  fs.writeFileSync(idxPath, JSON.stringify(idx, null, 2), 'utf8')
  // Also inject a raw historical inferred memory (old persisted source/origin).
  const memPath = path.join(dir, 'memories.json')
  const memRaw = JSON.parse(fs.readFileSync(memPath, 'utf8'))
  memRaw.memories.push({
    id: 'm-old-inferred-raw', scope: 'global', kind: 'rule', title: '历史推断规则', content: '旧房间推断内容',
    confidence: 'inferred', auto: true, source: { origin: 'preflight', groupId: g.id }, createdAt: 1, updatedAt: 2,
  })
  fs.writeFileSync(memPath, JSON.stringify(memRaw, null, 2), 'utf8')
  const store2 = createGroupStore(dir)
  const meta = store2.getGroupMeta(g.id)
  assert.equal(meta.clarifySessionId, 'aux-old-session')
  // v20: legacy hubSessionId is silently dropped on read; the id is just the room anchor now.
  assert.equal(meta.hubSessionId, undefined)
  assert.equal(meta.anchorSessionId, 'hub-old-room')
  // Legacy fields are tolerated on load and never exposed in summaries.
  const sum = store2.listGroupSummaries().find(x => x.id === g.id)
  assert.equal(sum.clarifyBeforeStart, undefined)
  assert.equal(sum.preflightExecutor, undefined)
  assert.equal(sum.habitFeedback, undefined)
  const hidden = store2.listInternalSessionIds()
  assert.equal(hidden.includes('hub-old-room'), false, 'removed hidden-hub concept: old hubSessionId is no longer tracked')
  assert.ok(hidden.includes('aux-old-session'), 'historical clarify session must stay hidden from native sidebar')

  const runner = {
    capabilities: () => ({}),
    getActiveCodes: () => [],
    enqueueMessage: async () => { throw new Error('not used') },
  }
  const resource = createGroupResource({ store: store2, runner, server: { getPort: () => 18080, getProtocol: () => 'http:' } })
  const headers = { origin: 'http://127.0.0.1:18080', 'x-dsh-employee-center': '1' }
  const snapRes = await resource(makeReq('GET', `/agy-panel/api/rooms/snapshot?room_id=${encodeURIComponent(g.id)}`, { headers: { origin: 'http://127.0.0.1:18080' } }))
  assert.equal(snapRes.status, 200)
  const snap = await snapRes.json()
  assert.equal('pendingPreflight' in snap, false)
  assert.ok(snap.hiddenSessionIds.includes('aux-old-session'))
  assert.equal(snap.hiddenSessionIds.includes('hub-old-room'), false)

  // Historical inferred memories stay visible and can be confirmed / deleted.
  const listRes = await resource(makeReq('GET', `/agy-panel/api/group/memory/list?group_id=${encodeURIComponent(g.id)}`, { headers: { origin: 'http://127.0.0.1:18080' } }))
  const listBody = await listRes.json()
  const hist = listBody.memories.find(m => m.id === 'm-old-inferred-raw')
  assert.ok(hist)
  assert.equal(hist.confidence, 'inferred')
  const confirmRes = await resource(makeReq('POST', '/agy-panel/api/group/memory/save', { headers, body: { id: 'm-old-inferred-raw', confidence: 'confirmed' } }))
  assert.equal(confirmRes.status, 200)
  const confirmed = (await confirmRes.json()).memory
  assert.equal(confirmed.confidence, 'confirmed')
  assert.equal(confirmed.title, '历史推断规则')
  assert.equal(confirmed.source.origin, 'preflight')
  const delRes = await resource(makeReq('POST', '/agy-panel/api/group/memory/delete', { headers, body: { id: 'm-old-inferred-raw' } }))
  assert.equal(delRes.status, 200)
  assert.equal(store2.listMemories(g.id).some(m => m.id === 'm-old-inferred-raw'), false)
})

test('v18 generateAssignmentDraft still uses independent auxiliary session and never touches hubSessionId', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '分工辅助会话群', hubSessionId: 'hub-real', cwd: dir })
  // DeepSeek is the explicit default-member path under test (v21 default is Gemini).
  store.updateGroup(g.id, { members: g.members.map(m => m.id === 'gemini' ? { ...m, defaultCall: false } : { ...m, defaultCall: true }) })
  const { runner, calls } = makeRunner(store, dir, {
    deepseek: async () => ({ text: JSON.stringify({ summary: '两人配合', assignments: [{ employeeId: 'deepseek', roleName: '实现', prompt: '负责实现' }] }) }),
  })
  t.after(() => runner.stop())
  const result = await runner.generateAssignmentDraft({ groupId: g.id, prompt: '做开发和评审' })
  assert.equal(result.draft.assignments[0].employeeId, 'deepseek')
  assert.equal(calls.hub, 1)
  assert.equal(calls.ds[0].sessionId, 'aux-created-1')
  assert.notEqual(calls.ds[0].sessionId, 'hub-real')
  assert.equal(store.getGroupMeta(g.id).clarifySessionId, 'aux-created-1')
  assert.equal(store.getGroupMeta(g.id).anchorSessionId, 'hub-real')
  assert.equal(store.getGroupMeta(g.id).hubSessionId, undefined)
})

test('v18 explicit multi-member request still runs members in parallel', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '显式并行群', hubSessionId: 'hub-parallel', cwd: dir })
  let resolveGeminiStarted
  const geminiStarted = new Promise(resolve => { resolveGeminiStarted = resolve })
  const { runner, calls } = makeRunner(store, dir, {
    deepseek: async () => {
      await Promise.race([
        geminiStarted,
        new Promise((_, reject) => setTimeout(() => reject(new Error('members did not run in parallel')), 1500)),
      ])
      return { text: 'DeepSeek 并行完成' }
    },
    gemini: async () => {
      resolveGeminiStarted()
      return { text: 'Gemini 并行完成' }
    },
  })
  t.after(() => runner.stop())
  const enq = await runner.enqueueMessage({ groupId: g.id, text: '请两位一起看这个任务', override: { members: ['deepseek', 'gemini'] }, requestId: 'v18-parallel' })
  assert.deepEqual(enq.run.called.slice().sort(), ['deepseek', 'gemini'])
  await runner.waitIdle()
  assert.equal(calls.ds.length, 1)
  assert.equal(calls.gemini.length, 1)
  const detail = store.getGroupDetail(g.id)
  assert.equal(detail.messages.filter(m => m.role === 'member').length, 2)
})

test('v18 work-mode member prompt includes clarification, long-report and handoff agreements', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '工作态约定群', hubSessionId: 'hub-work-rules', cwd: dir })
  const { runner, calls } = makeRunner(store, dir)
  t.after(() => runner.stop())
  await runner.enqueueMessage({ groupId: g.id, text: '请整理一份完整设计', override: { members: ['deepseek'] } })
  await runner.waitIdle()
  const prompt = calls.ds[0].prompt
  // v20 slim prompt template A: compact [群聊设定] carries role, tone and the short rules.
  assert.ok(prompt.startsWith('[群聊设定 · 工作态约定群] 分工：'))
  assert.ok(prompt.includes('只答自己职责，不替他人发言，不泄密'))
  assert.ok(prompt.includes('长交付落盘 docs/reports/'))
  assert.ok(prompt.includes('需交接时末尾附单行 GROUP_HANDOFF。'))
  assert.ok(prompt.includes('请整理一份完整设计'))
  assert.equal(prompt.includes('【角色】'), false)
  assert.equal(prompt.includes('【工作约定】'), false)
})

test('v18 parseGroupHandoffTail: strict whitelist/sensitive validation, marker stripping, ordinary HTML comments untouched', () => {
  const group = {
    members: [
      { id: 'deepseek', enabled: true },
      { id: 'gemini', enabled: true },
      { id: 'http-a', enabled: true },
      { id: 'off', enabled: false },
    ],
  }
  const marker = (obj) => '\n<!-- GROUP_HANDOFF ' + JSON.stringify(obj) + ' -->'
  let r = parseGroupHandoffTail('正文内容' + marker({ to: 'gemini', task: '请复核实现', report: 'docs/reports/r.md' }), { group, memberId: 'deepseek' })
  assert.equal(r.matched, true)
  assert.equal(r.text, '正文内容')
  assert.deepEqual(r.handoff, { to: 'gemini', task: '请复核实现', report: 'docs/reports/r.md' })

  // Ordinary HTML comment at the tail is never touched.
  r = parseGroupHandoffTail('正文\n<!-- note -->', { group, memberId: 'deepseek' })
  assert.equal(r.text, '正文\n<!-- note -->')
  assert.equal(r.handoff, null)
  assert.equal(r.matched, false)

  // Marker not at tail is untouched.
  const inline = '前 <!-- GROUP_HANDOFF {"to":"gemini","task":"t"} --> 后'
  r = parseGroupHandoffTail(inline, { group, memberId: 'deepseek' })
  assert.equal(r.text, inline)
  assert.equal(r.handoff, null)

  // Invalid JSON / bad targets / over-limit / sensitive: no handoff, tail marker stripped.
  const invalidCases = [
    '<!-- GROUP_HANDOFF {broken} -->',
    marker({ to: 'ghost', task: '交接' }),
    marker({ to: 'off', task: '交接' }),
    marker({ to: 'deepseek', task: '给自己交接' }),
    marker({ to: 'gemini', task: '   ' }),
    marker({ to: 'gemini', task: 'x'.repeat(301) }),
    marker({ to: 'gemini', task: '交接', report: 'x'.repeat(261) }),
    marker({ to: 'gemini', task: 'API_KEY=secret1234' }),
    marker({ to: 'gemini', task: '交接', report: '/relay ' + sampleDigits1 }),
  ]
  for (const tail of invalidCases) {
    r = parseGroupHandoffTail('正文' + tail, { group, memberId: 'deepseek' })
    assert.equal(r.handoff, null, 'must reject: ' + tail.slice(0, 80))
    assert.equal(r.text, '正文', 'tail marker must be stripped: ' + tail.slice(0, 80))
  }
})

test('v18 GROUP_HANDOFF host parsing is applied to DeepSeek and Gemini outputs before storage', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '交接双适配器群', hubSessionId: 'hub-handoff-adapters', cwd: dir })
  const marker = (obj) => '\n<!-- GROUP_HANDOFF ' + JSON.stringify(obj) + ' -->'
  const { runner, calls } = makeRunner(store, dir, {
    deepseek: async () => ({ text: 'DeepSeek 结论' + marker({ to: 'gemini', task: '请做独立评审', report: 'docs/reports/ds.md' }) }),
    gemini: async () => ({ text: 'Gemini 结论' + marker({ to: 'deepseek', task: '请实现改动' }) }),
  })
  t.after(() => runner.stop())

  await runner.enqueueMessage({ groupId: g.id, text: 'DeepSeek 先做', override: { members: ['deepseek'] } })
  await runner.waitIdle()
  await runner.enqueueMessage({ groupId: g.id, text: 'Gemini 接力', override: { members: ['gemini'] } })
  await runner.waitIdle()

  // Both adapters received the work rules; both outputs were parsed.
  assert.ok(calls.ds[0].prompt.includes('GROUP_HANDOFF'))
  assert.ok(calls.gemini[0].prompt.includes('GROUP_HANDOFF'))
  const memberMsgs = store.getGroupDetail(g.id).messages.filter(m => m.role === 'member')
  const dsMsg = memberMsgs.find(m => m.memberId === 'deepseek' && m.text === 'DeepSeek 结论')
  const gemMsg = memberMsgs.find(m => m.memberId === 'gemini' && m.text === 'Gemini 结论')
  assert.ok(dsMsg && dsMsg.handoff && dsMsg.handoff.to === 'gemini' && dsMsg.handoff.report === 'docs/reports/ds.md')
  assert.ok(gemMsg && gemMsg.handoff && gemMsg.handoff.to === 'deepseek' && gemMsg.handoff.task === '请实现改动')
  for (const m of [dsMsg, gemMsg]) {
    assert.equal(m.text.includes('GROUP_HANDOFF'), false, 'protocol marker must be stripped from stored text')
    assert.equal(m.text.includes('<!--'), false)
  }

  // Invalid target / sensitive marker from an adapter never creates handoff but is stripped.
  const { runner: runner2 } = makeRunner(store, dir, {
    deepseek: async () => ({ text: '带非法目标' + marker({ to: 'ghost', task: '不存在的人' }) }),
    gemini: async () => ({ text: '带敏感信息' + marker({ to: 'deepseek', task: 'API_KEY=secret1234' }) }),
  })
  t.after(() => runner2.stop())
  await runner2.enqueueMessage({ groupId: g.id, text: '非法交接目标', override: { members: ['deepseek'] } })
  await runner2.waitIdle()
  await runner2.enqueueMessage({ groupId: g.id, text: '敏感交接任务', override: { members: ['gemini'] } })
  await runner2.waitIdle()
  const all = store.getGroupDetail(g.id).messages.filter(m => m.role === 'member')
  const badTarget = all.find(m => m.text === '带非法目标')
  const badSensitive = all.find(m => m.text === '带敏感信息')
  assert.ok(badTarget && !badTarget.handoff)
  assert.ok(badSensitive && !badSensitive.handoff)
  assert.equal(all.some(m => m.text.includes('GROUP_HANDOFF')), false)
})

test('v18 GROUP_HANDOFF is parsed before redaction: sk- key and /relay code in marker are rejected, marker stripped from clean body', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '交接脱敏顺序群', hubSessionId: 'hub-handoff-redact', cwd: dir })
  const marker = (obj) => '\n<!-- GROUP_HANDOFF ' + JSON.stringify(obj) + ' -->'
  const { runner } = makeRunner(store, dir, {
    deepseek: async () => ({ text: '正文一' + marker({ to: 'gemini', task: 'sk-1234567890abcdef1234' }) }),
    gemini: async () => ({ text: '正文二' + marker({ to: 'deepseek', task: '请复核', report: '/relay ' + sampleDigits1 }) }),
  })
  t.after(() => runner.stop())
  await runner.enqueueMessage({ groupId: g.id, text: '密钥标记测试', override: { members: ['deepseek'] } })
  await runner.waitIdle()
  await runner.enqueueMessage({ groupId: g.id, text: '验证码标记测试', override: { members: ['gemini'] } })
  await runner.waitIdle()
  const msgs = store.getGroupDetail(g.id).messages.filter(m => m.role === 'member')
  const keyMsg = msgs.find(m => m.text === '正文一')
  const codeMsg = msgs.find(m => m.text === '正文二')
  assert.ok(keyMsg, 'secret-marker body is kept as redacted/clean text')
  assert.ok(codeMsg, 'relay-marker body is kept as clean text')
  assert.equal(keyMsg.handoff, undefined)
  assert.equal(codeMsg.handoff, undefined)
  for (const m of [keyMsg, codeMsg]) {
    assert.equal(m.text.includes('GROUP_HANDOFF'), false)
    assert.equal(m.text.includes('<!--'), false)
    assert.equal(m.text.includes('sk-1234567890abcdef1234'), false)
    assert.equal(m.text.includes('/relay'), false)
    assert.equal(m.text.includes(sampleDigits1), false)
  }
})
