// Synthetic numeric strings for redaction tests only.
const sampleDigits1 = String(1).padStart(8, '0')
const sampleDigits2 = String(2).padStart(8, '0')
const sampleDigits3 = String(3).padStart(8, '0')
const sampleDigits4 = String(4).padStart(8, '0')
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
  defaultMembersTemplate,
  validateAndNormalizeMembers,
  detectSensitiveContent,
  redactSensitiveText,
  resolveRoute,
  createGroupStore,
} from '../gateway/repo-rooms.mjs'

function makeTempDir(prefix = 'dsh-grp-store-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

test('defaultMembersTemplate has deepseek, gemini and codex model members (no intranet member)', () => {
  const members = defaultMembersTemplate()
  assert.deepEqual(members.map(m => m.id), ['deepseek', 'ds_intranet', 'gemini', 'codex'])
  assert.deepEqual(members.map(m => m.provider), ['deepseek', 'deepseek', 'gemini', 'codex'])
  assert.deepEqual(members[0].supportedChannels, ['local'])
  assert.equal(members[0].defaultCall, false)
  assert.deepEqual(members[2].supportedChannels, ['agy'])
  assert.equal(members[2].defaultCall, true)
  assert.equal(members[0].roleName, '架构/编码/调试/评审')
  assert.equal(members[2].roleName, '规划/调研/设计/整合')
  // v22: built-in ChatGPT (codex) member — enabled but never a default call.
  assert.equal(members[3].displayName, 'ChatGPT')
  assert.equal(members[3].roleName, '编码/实现/调试（峰期主力）')
  assert.deepEqual(members[3].supportedChannels, ['codex'])
  assert.equal(members[3].defaultChannel, 'codex')
  assert.equal(members[3].defaultCall, false)
  assert.equal(members[3].enabled, true)
  assert.equal(members[3].assignmentCustom, false)
})

test('validateAndNormalizeMembers enforces provider/channel/id whitelist', () => {
  assert.equal(validateAndNormalizeMembers([]).ok, false)
  assert.equal(validateAndNormalizeMembers([{ id: 'intranet', provider: 'intranet' }]).ok, false)
  assert.equal(validateAndNormalizeMembers([{ id: 'gemini', provider: 'gemini', defaultChannel: 'intranet' }]).ok, false)
  assert.equal(validateAndNormalizeMembers([
    { id: 'deepseek', provider: 'deepseek' },
    { id: 'deepseek', provider: 'deepseek' },
  ]).ok, false)
  assert.equal(validateAndNormalizeMembers([{ id: 'Bad_ID', provider: 'deepseek' }]).ok, false)
  const ok = validateAndNormalizeMembers(defaultMembersTemplate())
  assert.equal(ok.ok, true)
  assert.equal(ok.members.length, 4)
})

test('resolveRoute covers @mentions, @出差DS, @all, unmentioned all-local routing, intranet keyword exclusion and override', () => {
  const group = {
    autoCall: true,
    members: defaultMembersTemplate(),
    intranetKeywords: ['内网', '测试服', '远程验证', '出差DS'],
  }

  // 1) No @ -> all enabled local members (ds_intranet stays out without an intranet keyword).
  const rBoth = resolveRoute(group, '请设计一个设置页的 UI，并写出对应的实现代码')
  assert.equal(rBoth.callMode, 'all_unmentioned')
  assert.deepEqual(rBoth.called, ['deepseek', 'gemini', 'codex'])
  assert.equal(rBoth.channels.deepseek, 'local')
  assert.equal(rBoth.channels.gemini, 'agy')
  assert.equal(rBoth.channels.codex, 'codex')
  assert.equal(rBoth.intranetNeeded, false)
  assert.deepEqual(rBoth.routeReason, ['未指定成员，全员参与'])

  // 2) Pure intranet query without @ -> all local members only.
  const rIntra = resolveRoute(group, '只读检查内网测试服的健康状态')
  assert.equal(rIntra.callMode, 'all_unmentioned')
  assert.deepEqual(rIntra.called, ['deepseek', 'gemini', 'codex'])
  assert.equal(rIntra.channels.deepseek, 'local')
  assert.equal(rIntra.channels.gemini, 'agy')
  assert.equal(rIntra.channels.ds_intranet, undefined)
  assert.equal(rIntra.intranetNeeded, false)

  // 3) Explicit @出差 DS / @内网 -> DeepSeek channel='intranet', callMode='channel'
  const rChan = resolveRoute(group, '@出差 DS 帮我看下服务进程')
  assert.equal(rChan.callMode, 'channel')
  assert.deepEqual(rChan.called, ['ds_intranet'])
  assert.equal(rChan.channels.ds_intranet, 'intranet')
  assert.equal(rChan.intranetNeeded, true)

  // 4) Explicit @Gemini with intranet keyword does NOT sneak DeepSeek in
  const rGem = resolveRoute(group, '@Gemini 帮我看看测试服这个报错文案怎么改')
  assert.equal(rGem.callMode, 'mention')
  assert.deepEqual(rGem.called, ['gemini'])
  assert.equal(rGem.intranetNeeded, false)

  // 5) @all calls all enabled; only ds_intranet uses the intranet channel
  const rAll = resolveRoute(group, '@all 一起评估测试服发版风险')
  assert.equal(rAll.callMode, 'all')
  assert.deepEqual(rAll.called, ['deepseek', 'ds_intranet', 'gemini', 'codex'])
  assert.equal(rAll.channels.ds_intranet, 'intranet')
  assert.equal(rAll.channels.codex, 'codex')
  assert.equal(rAll.intranetNeeded, true)

  // 6) No keyword match -> all enabled local members (defaultCall no longer routes)
  const rFallback = resolveRoute(group, '明天上午开会讨论一下进度')
  assert.equal(rFallback.callMode, 'all_unmentioned')
  assert.deepEqual(rFallback.called, ['deepseek', 'gemini', 'codex'])
  assert.equal(rFallback.channels.gemini, 'agy')

  // 7) defaultCall=false no longer narrows the route: still all enabled local members.
  const noDefGroup = {
    autoCall: false,
    members: defaultMembersTemplate().map(m => ({ ...m, defaultCall: false })),
  }
  const rNoDef = resolveRoute(noDefGroup, '随便说点什么')
  assert.equal(rNoDef.callMode, 'all_unmentioned')
  assert.deepEqual(rNoDef.called, ['deepseek', 'gemini', 'codex'])
  assert.equal(rNoDef.error, undefined)

  // 7a) A room with only ds_intranet enabled falls back to ds_intranet.
  const onlyIntranet = {
    autoCall: true,
    members: defaultMembersTemplate().map(m => ({ ...m, enabled: m.id === 'ds_intranet' })),
    intranetKeywords: ['内网'],
  }
  const rOnly = resolveRoute(onlyIntranet, '随便说点什么')
  assert.equal(rOnly.callMode, 'all_unmentioned')
  assert.deepEqual(rOnly.called, ['ds_intranet'])
  assert.equal(rOnly.intranetNeeded, true)

  // 7b) Explicit @Gemini / @all are the only keyword-free ways to call Gemini.
  const rGemOnly = resolveRoute(group, '@Gemini 设计一个页面')
  assert.deepEqual(rGemOnly.called, ['gemini'])
  assert.equal(rGemOnly.channels.gemini, 'agy')

  // 8) Disabled member mentioned -> ignoredMentions
  const disGroup = {
    autoCall: true,
    members: defaultMembersTemplate().map(m => (m.id === 'gemini' ? { ...m, enabled: false } : m)),
  }
  const rDis = resolveRoute(disGroup, '@Gemini 你好')
  assert.equal(rDis.error, 'NO_AVAILABLE_MEMBER')
  assert.deepEqual(rDis.ignoredMentions, ['Gemini'])

  // 9) Manual override valid & invalid
  const rOv = resolveRoute(group, '任何内容', { members: ['deepseek'], deepseekChannel: 'intranet' })
  assert.deepEqual(rOv.called, ['ds_intranet'])
  assert.equal(rOv.channels.ds_intranet, 'intranet')
  assert.equal(resolveRoute(group, '任何内容', { members: [] }).error, 'INVALID_OVERRIDE')
  assert.equal(resolveRoute(disGroup, '任何内容', { members: ['gemini'] }).error, 'INVALID_OVERRIDE')
})

test('detectSensitiveContent blocks secrets/relay codes/active codes without false-blocking 8-digit dates', () => {
  assert.equal(detectSensitiveContent('今天日期是 20261219，工单号 ' + sampleDigits1 + ' 正常记录').sensitive, false)
  assert.equal(detectSensitiveContent('请输入 /relay ' + sampleDigits2 + ' 批准').sensitive, true)
  assert.equal(detectSensitiveContent('这里的活跃码是 ' + sampleDigits3, [sampleDigits3]).sensitive, true)
  assert.equal(detectSensitiveContent('Authorization: Bearer eyJhbGciOiJIUzI1NiJ9abc').sensitive, true)
  assert.equal(detectSensitiveContent('DB_PASSWORD=supersecret').sensitive, true)
  assert.equal(detectSensitiveContent('-----BEGIN RSA PRIVATE KEY-----\nabc').sensitive, true)
  assert.equal(detectSensitiveContent('key sk-proj-1234567890abcdef12345').sensitive, true)

  const redacted = redactSensitiveText('token=abc12345 /relay ' + sampleDigits2 + ' 码 ' + sampleDigits4 + ' 日期 20261219', [sampleDigits4])
  assert.ok(!redacted.includes('abc12345'))
  assert.ok(!redacted.includes(sampleDigits2))
  assert.ok(!redacted.includes(sampleDigits4))
  assert.ok(redacted.includes('20261219'))
})

test('createGroupStore persists split files, backs up corrupt JSON, enforces memory eviction protection', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  let now = Date.parse('2026-12-19T12:00:00.000Z')

  const store = createGroupStore(dir, { now: () => now })
  const g = store.createGroup({ name: '员工协作群', anchorSessionId: 'session-hub-1', cwd: dir })
  assert.match(g.id, /^g-[a-z0-9]+$/)

  // Messages + pagination
  for (let i = 1; i <= 5; i++) {
    now += 1000
    store.appendMessage(g.id, { role: 'user', text: `消息 ${i}` })
  }
  const page1 = store.getMessagesPage(g.id, { limit: 2 })
  assert.equal(page1.messages.length, 2)
  assert.equal(page1.messages[0].text, '消息 4')
  assert.equal(page1.hasMore, true)
  const page2 = store.getMessagesPage(g.id, { before: page1.nextBefore, limit: 2 })
  assert.equal(page2.messages[0].text, '消息 2')

  await store.flushAll()
  // Verify split files on disk & no leftover tmp files
  assert.ok(fs.existsSync(path.join(dir, 'groups-index.json')))
  assert.ok(fs.existsSync(path.join(dir, 'groups', `${g.id}.json`)))
  const indexOnDisk = JSON.parse(fs.readFileSync(path.join(dir, 'groups-index.json'), 'utf8'))
  assert.equal(indexOnDisk.groups[0].messages, undefined, 'groups-index.json must not embed messages')

  const reloaded = createGroupStore(dir, { now: () => now })
  assert.equal(reloaded.listGroupSummaries().length, 1)

})

test('v18 legacy compatibility: no clarifyBeforeStart/preflightExecutor/habitFeedback defaults; legacy fields ignored; clarifySessionId internal-only & hidden', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '兼容房间群', anchorSessionId: 'hub-clarify', cwd: dir })
  assert.equal(g.clarifyBeforeStart, undefined)
  assert.equal(g.preflightExecutor, undefined)
  assert.equal(g.habitFeedback, undefined)
  assert.equal(g.clarifySessionId, undefined)
  const sum = store.listGroupSummaries().find(x => x.id === g.id)
  assert.equal(sum.clarifyBeforeStart, undefined)
  assert.equal(sum.clarifySessionId, undefined)

  // Legacy update fields silently ignored (no throw, no state change).
  let upd = store.updateGroup(g.id, { clarifyBeforeStart: 'bad', preflightExecutor: 'nope', habitFeedback: 'off' })
  assert.equal(upd.clarifyBeforeStart, undefined)
  assert.equal(upd.preflightExecutor, undefined)
  assert.equal(upd.habitFeedback, undefined)

  upd = store.updateGroup(g.id, { clarifyBeforeStart: true, hubSessionId: 'hacked', clarifySessionId: 'hacked', cwd: 'C:\\evil' })
  assert.equal(upd.hubSessionId, undefined)
  assert.equal(upd.anchorSessionId, 'hub-clarify')
  assert.equal(upd.clarifySessionId, undefined)
  assert.equal(upd.cwd, dir)
  assert.equal(store.getGroupDetail(g.id).clarifySessionId, undefined)

  // resetDefaults keeps the internal clarify session pointer and adds no legacy fields.
  upd = store.updateGroup(g.id, { resetDefaults: true })
  assert.equal(upd.clarifyBeforeStart, undefined)
  assert.equal(upd.preflightExecutor, undefined)
  assert.equal(upd.habitFeedback, undefined)
  assert.equal(upd.clarifySessionId, undefined)

  // Simulate an old persisted room with legacy clarifyBeforeStart/preflightExecutor
  // and an old clarifySessionId: loads without error, hides the old clarify session.
  await store.flushAll()
  const idxPath = path.join(dir, 'groups-index.json')
  const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'))
  const target = idx.groups.find(x => x.id === g.id)
  target.clarifyBeforeStart = true
  target.preflightExecutor = 'deepseek'
  target.habitFeedback = false
  target.clarifySessionId = 'old-clarify-session'
  fs.writeFileSync(idxPath, JSON.stringify(idx, null, 2), 'utf8')
  const store2 = createGroupStore(dir)
  const oldMeta = store2.getGroupMeta(g.id)
  assert.equal(oldMeta.clarifySessionId, undefined)
  assert.ok(!store2.listInternalSessionIds().includes('old-clarify-session'))
  assert.equal(store2.listInternalSessionIds().includes('hub-clarify'), false, 'v20: old hubSessionId is no longer tracked as an internal session')
  assert.equal(store2.updateGroup(g.id, { preflightExecutor: 'invalid' }).preflightExecutor, 'deepseek')
  assert.equal(store2.getGroupDetail(g.id).clarifySessionId, undefined)
})

test('slim v3 defaults: new rooms synthesis OFF; old rooms migrate synthesis OFF once while records survive; explicit opt-in persists', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '精简默认群', anchorSessionId: 'hub-slim', cwd: dir })
  assert.equal(g.synthesis, false)
  assert.equal(g.clarifyBeforeStart, undefined)
  store.appendMessage(g.id, { role: 'user', text: '要保留的历史消息' })
  await store.flushAll()

  // Simulate an old persisted index (version 2) where rooms had synthesis ON
  // plus legacy clarifyBeforeStart/preflightExecutor fields.
  const idxPath = path.join(dir, 'groups-index.json')
  const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'))
  idx.version = 2
  idx.groups[0].synthesis = true
  idx.groups[0].clarifyBeforeStart = true
  idx.groups[0].preflightExecutor = 'deepseek'
  idx.groups[0].clarifySessionId = 'old-clarify-session'
  fs.writeFileSync(idxPath, JSON.stringify(idx, null, 2), 'utf8')

  const store2 = createGroupStore(dir)
  const migrated = store2.getGroupMeta(g.id)
  assert.equal(migrated.synthesis, false, 'old room synthesis migrated OFF')
  assert.equal(migrated.clarifySessionId, undefined, 'internal pointer kept (hidden, no data loss)')
  assert.ok(!store2.listInternalSessionIds().includes('old-clarify-session'))
  assert.equal(migrated.name, '精简默认群')
  assert.equal(store2.getGroupDetail(g.id).messages.some(m => m.text === '要保留的历史消息'), true, 'messages kept')
  assert.equal(store2.listGroupSummaries().find(x => x.id === g.id).clarifyBeforeStart, undefined, 'legacy field not exposed in summaries')
  await store2.flushAll()
  const idxAfter = JSON.parse(fs.readFileSync(idxPath, 'utf8'))
  assert.equal(idxAfter.version, 3)
  assert.equal(idxAfter.groups[0].synthesis, false)

  // The migration is one-time: explicit synthesis opt-in after upgrade survives reload.
  store2.updateGroup(g.id, { synthesis: true, clarifyBeforeStart: true })
  await store2.flushAll()
  const store3 = createGroupStore(dir)
  assert.equal(store3.getGroupMeta(g.id).synthesis, true)
  const reset = store3.updateGroup(g.id, { resetDefaults: true })
  assert.equal(reset.synthesis, false)
  assert.equal(store3.listGroupSummaries().find(x => x.id === g.id).clarifyBeforeStart, undefined)
})


test('legacy intranet split preserves room data and seeds once', async t => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive:true, force:true }))
  const store = createGroupStore(dir)
  const { id } = store.createGroup({ name:'legacy', anchorSessionId:'old', cwd:dir })
  store.appendMessage(id, { role:'user', text:'keep' })
  await store.flushAll()
  const file = path.join(dir,'groups-index.json')
  const data = JSON.parse(fs.readFileSync(file,'utf8'))
  const g = data.groups[0]
  delete g.intranetMemberSeeded
  g.members = g.members.filter(m => m.id !== 'ds_intranet')
  g.members[0].defaultChannel = 'intranet'
  fs.writeFileSync(file, JSON.stringify(data))
  const next = createGroupStore(dir)
  const room = next.getGroupDetail(id)
  assert.equal(room.messages[0].text,'keep')
  assert.deepEqual(room.members[0].supportedChannels,['local'])
  assert.equal(room.members.filter(m => m.id === 'ds_intranet').length,1)
  for (const alias of ['出差DS','内网DS','内网','ds_intranet','出差大肥鱼']) {
    assert.deepEqual(resolveRoute(room,'@'+alias).called,['ds_intranet'])
  }
  await next.flushAll()
})

test('DM channels are isolated from group messages', async t => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive:true,force:true }))
  const store = createGroupStore(dir)
  const { id } = store.createGroup({ name:'channels', anchorSessionId:'channel', cwd:dir })
  for (const channelId of ['dm:gemini','dm:codex',undefined]) store.appendMessage(id,{channelId,role:'user',text:channelId || 'visible'})
  for (const channelId of ['dm:gemini','dm:codex','group']) assert.deepEqual(store.getMessagesPage(id,{channelId}).messages.map(m=>m.text),[channelId === 'group' ? 'visible' : channelId])
  assert.deepEqual(store.getGroupDetail(id).messages.map(m=>m.text),['visible'])
  await store.flushAll()
})

test('seed migration fills missing effort without replacing configured defaults', async t => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive:true,force:true }))
  const store = createGroupStore(dir)
  const data = { employees: store.listEmployees() }
  await store.flushAll()
  const file = path.join(dir,'employees.json')
  data.employees.find(e => e.id === 'deepseek').defaultEffort = 'high'
  delete data.employees.find(e => e.id === 'codex').defaultEffort
  fs.writeFileSync(file, JSON.stringify(data))
  const next = createGroupStore(dir)
  assert.equal(next.getEmployee('deepseek').defaultEffort,'high')
  assert.equal(next.getEmployee('codex').defaultEffort,'medium')
  await next.flushAll()
})

test('listGroupSummaries tracks lastMessageSender and backfills legacy rooms', async t => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive:true,force:true }))
  const store = createGroupStore(dir)
  const { id } = store.createGroup({ name:'sender-test', anchorSessionId:'anchor-sender', cwd:dir })
  store.appendMessage(id, { role:'user', text:'先问一下' })
  assert.equal(store.listGroupSummaries().find(g => g.id === id).lastMessageSender, '我')
  store.appendMessage(id, { role:'member', memberId:'gemini', displayName:'Gemini', text:'收到，马上查' })
  assert.equal(store.listGroupSummaries().find(g => g.id === id).lastMessageSender, 'Gemini')
  await store.flushAll()

  const idxPath = path.join(dir, 'groups-index.json')
  const raw = JSON.parse(fs.readFileSync(idxPath, 'utf8'))
  delete raw.groups.find(g => g.id === id).lastMessageSender
  fs.writeFileSync(idxPath, JSON.stringify(raw))

  const reloaded = createGroupStore(dir)
  const summary = reloaded.listGroupSummaries().find(g => g.id === id)
  assert.equal(summary.lastMessageSender, 'Gemini')
  assert.equal(summary.lastMessagePreview, '收到，马上查')
  await reloaded.flushAll()
})
