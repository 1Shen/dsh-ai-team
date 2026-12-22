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
  MAX_MEMORIES,
  defaultMembersTemplate,
  validateAndNormalizeMembers,
  detectSensitiveContent,
  redactSensitiveText,
  resolveRoute,
  selectMemories,
  selectUserProfile,
  ALLOWED_MEMORY_KINDS,
  buildAutoTaskMemoryPayload,
  createGroupStore,
} from '../group-store.js'

function makeTempDir(prefix = 'dsh-grp-store-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

test('defaultMembersTemplate has deepseek, gemini and codex model members (no intranet member)', () => {
  const members = defaultMembersTemplate()
  assert.deepEqual(members.map(m => m.id), ['deepseek', 'gemini', 'codex'])
  assert.deepEqual(members.map(m => m.provider), ['deepseek', 'gemini', 'codex'])
  assert.deepEqual(members[0].supportedChannels, ['local', 'intranet'])
  assert.equal(members[0].defaultCall, false)
  assert.deepEqual(members[1].supportedChannels, ['agy'])
  assert.equal(members[1].defaultCall, true)
  assert.equal(members[0].roleName, '架构/编码/调试/评审')
  assert.equal(members[1].roleName, '规划/调研/设计/整合')
  // v22: built-in ChatGPT (codex) member — enabled but never a default call.
  assert.equal(members[2].displayName, 'ChatGPT')
  assert.equal(members[2].roleName, '编码/实现/调试（峰期主力）')
  assert.deepEqual(members[2].supportedChannels, ['codex'])
  assert.equal(members[2].defaultChannel, 'codex')
  assert.equal(members[2].defaultCall, false)
  assert.equal(members[2].enabled, true)
  assert.equal(members[2].assignmentCustom, false)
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
  assert.equal(ok.members.length, 3)
})

test('resolveRoute covers @mentions, @出差DS, @all, no keyword auto-call, intranet channel, default Gemini (v21) and override', () => {
  const group = {
    autoCall: true,
    members: defaultMembersTemplate(),
    intranetKeywords: ['内网', '测试服', '远程验证', '出差DS'],
  }

  // 1) Keywords NEVER auto-call other models: no @ -> default Gemini only (v21).
  const rBoth = resolveRoute(group, '请设计一个设置页的 UI，并写出对应的实现代码')
  assert.equal(rBoth.callMode, 'fallback')
  assert.deepEqual(rBoth.called, ['gemini'])
  assert.equal(rBoth.channels.gemini, 'agy')
  assert.equal(rBoth.intranetNeeded, false)

  // 2) Pure intranet query without @ -> still the default Gemini only; DeepSeek is not auto-added.
  const rIntra = resolveRoute(group, '只读检查内网测试服的健康状态')
  assert.equal(rIntra.callMode, 'fallback')
  assert.deepEqual(rIntra.called, ['gemini'])
  assert.equal(rIntra.channels.gemini, 'agy')
  assert.equal(rIntra.intranetNeeded, false)

  // 3) Explicit @出差 DS / @内网 -> DeepSeek channel='intranet', callMode='channel'
  const rChan = resolveRoute(group, '@出差 DS 帮我看下服务进程')
  assert.equal(rChan.callMode, 'channel')
  assert.deepEqual(rChan.called, ['deepseek'])
  assert.equal(rChan.channels.deepseek, 'intranet')
  assert.equal(rChan.intranetNeeded, true)

  // 4) Explicit @Gemini with intranet keyword does NOT sneak DeepSeek in
  const rGem = resolveRoute(group, '@Gemini 帮我看看测试服这个报错文案怎么改')
  assert.equal(rGem.callMode, 'mention')
  assert.deepEqual(rGem.called, ['gemini'])
  assert.equal(rGem.intranetNeeded, false)

  // 5) @all calls all enabled; intranet keyword sets DeepSeek channel to intranet
  const rAll = resolveRoute(group, '@all 一起评估测试服发版风险')
  assert.equal(rAll.callMode, 'all')
  assert.deepEqual(rAll.called, ['deepseek', 'gemini', 'codex'])
  assert.equal(rAll.channels.deepseek, 'intranet')
  assert.equal(rAll.channels.codex, 'codex')
  assert.equal(rAll.intranetNeeded, true)

  // 6) No keyword match -> fallback to defaultCall (Gemini, v21)
  const rFallback = resolveRoute(group, '明天上午开会讨论一下进度')
  assert.equal(rFallback.callMode, 'fallback')
  assert.deepEqual(rFallback.called, ['gemini'])
  assert.equal(rFallback.channels.gemini, 'agy')

  // 7) Even with autoCall=false and no defaultCall, default is the first enabled member (DeepSeek)
  const noDefGroup = {
    autoCall: false,
    members: defaultMembersTemplate().map(m => ({ ...m, defaultCall: false })),
  }
  const rNoDef = resolveRoute(noDefGroup, '随便说点什么')
  assert.equal(rNoDef.callMode, 'fallback')
  assert.deepEqual(rNoDef.called, ['deepseek'])
  assert.equal(rNoDef.error, undefined)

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
  assert.deepEqual(rOv.called, ['deepseek'])
  assert.equal(rOv.channels.deepseek, 'intranet')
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

test('selectMemories respects scope isolation, pinned budget, stopword/tag weighting and total limits', () => {
  const now = Date.parse('2026-12-19T12:00:00.000Z')
  const memories = [
    { id: 'm-other', scope: 'group:g-other', kind: 'fact', title: '订单架构', content: '订单服务使用 MySQL', tags: ['订单'], pinned: true, auto: false, updatedAt: now },
    { id: 'm-pin', scope: 'global', kind: 'preference', title: '代码规范', content: '统一使用 ESM 零依赖', tags: ['规范'], pinned: true, auto: false, updatedAt: now - 1000 },
    { id: 'm-auto-noise', scope: 'group:g-1', kind: 'task', title: '帮我处理一下这个问题', content: '已经处理了一个问题', tags: [], pinned: false, auto: true, updatedAt: now },
    { id: 'm-manual-hit', scope: 'group:g-1', kind: 'decision', title: '支付缓存选型', content: '支付服务使用 Redis 集群保存会话', tags: ['支付', 'Redis'], pinned: false, auto: false, updatedAt: now - 5000 },
  ]
  const sel = selectMemories(memories, 'g-1', '请问支付服务怎么接入 Redis 缓存？帮我处理一下这个问题')
  assert.ok(!sel.ids.includes('m-other'), 'must exclude other group memories')
  assert.equal(sel.ids[0], 'm-pin', 'pinned memory comes first')
  assert.ok(sel.ids.includes('m-manual-hit'), 'relevant manual decision memory selected')
  assert.ok(!sel.ids.includes('m-auto-noise'), 'stopword bigrams must not match noise memory')
  assert.ok(sel.text.includes('代码规范') && sel.text.includes('支付缓存选型'))
})

test('createGroupStore persists split files, backs up corrupt JSON, enforces memory eviction protection', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  let now = Date.parse('2026-12-19T12:00:00.000Z')

  const store = createGroupStore(dir, { now: () => now })
  const g = store.createGroup({ name: '员工协作群', hubSessionId: 'session-hub-1', cwd: dir })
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

  // Manual memory rejects sensitive content, accepts safe dates
  assert.throws(
    () => store.saveManualMemory({ group_id: g.id, scope: `group:${g.id}`, kind: 'note', title: 't', content: 'API_KEY=secret1234' }),
    e => e.code === 'SENSITIVE_CONTENT',
  )
  const manualMem = store.saveManualMemory({
    group_id: g.id,
    scope: `group:${g.id}`,
    kind: 'decision',
    title: '发版日期',
    content: '20261219 确认只读验证方案',
    pinned: false,
  })
  const pinnedMem = store.saveManualMemory({
    group_id: g.id,
    scope: 'global',
    kind: 'preference',
    title: '全局规则',
    content: '默认简洁中文回答',
    pinned: true,
  })

  // Fill > MAX_MEMORIES auto memories: manual and pinned must NEVER be evicted!
  for (let i = 0; i < MAX_MEMORIES + 10; i++) {
    now += 10
    store.upsertAutoTaskMemory({
      scope: `group:${g.id}`,
      title: `自动任务 ${i}`,
      content: `自动沉淀的任务记录内容编号 ${i}，包含足够长度的文本`,
      tags: ['deepseek'],
      source: { groupId: g.id, runId: `r-auto-${i}`, createdAt: now },
    })
  }
  await store.flushAll()

  const remaining = store.listMemories(g.id)
  assert.equal(remaining.length, MAX_MEMORIES)
  assert.ok(remaining.some(m => m.id === manualMem.id), 'manual auto:false memory must never be evicted')
  assert.ok(remaining.some(m => m.id === pinnedMem.id), 'pinned memory must never be evicted')

  // Verify split files on disk & no leftover tmp files
  assert.ok(fs.existsSync(path.join(dir, 'groups-index.json')))
  assert.ok(fs.existsSync(path.join(dir, 'memories.json')))
  assert.ok(fs.existsSync(path.join(dir, 'groups', `${g.id}.json`)))
  const indexOnDisk = JSON.parse(fs.readFileSync(path.join(dir, 'groups-index.json'), 'utf8'))
  assert.equal(indexOnDisk.groups[0].messages, undefined, 'groups-index.json must not embed messages')

  // Corrupt JSON recovery backs up original file
  fs.writeFileSync(path.join(dir, 'memories.json'), '{broken json', 'utf8')
  const reloaded = createGroupStore(dir, { now: () => now })
  assert.ok(reloaded.debugFiles().memoriesBackup?.includes('.corrupt-'))
  assert.equal(reloaded.listGroupSummaries().length, 1)

  // Auto task memory trivial skip check
  assert.equal(buildAutoTaskMemoryPayload({ groupId: g.id, run: { id: 'r1', text: 'hi', members: [] }, finalText: '收到' }), null)
})

test('关于你 kinds: scope global default, confidence default/enum, partial confirm keeps fields, source origin/botId, sensitive gate, old-data compat', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '关于你群', hubSessionId: 'hub-about', cwd: dir })
  const g2 = store.createGroup({ name: '另一个群', hubSessionId: 'hub-about-2', cwd: dir })

  // New kinds default to scope global, confidence confirmed, origin manual, auto false.
  for (const kind of ['profile', 'habit', 'rule']) {
    assert.ok(ALLOWED_MEMORY_KINDS.has(kind))
    const m = store.saveManualMemory({ group_id: g.id, kind, title: kind + '标题', content: kind + '内容' })
    assert.equal(m.kind, kind)
    assert.equal(m.scope, 'global')
    assert.equal(m.confidence, 'confirmed')
    assert.equal(m.source.origin, 'manual')
    assert.equal(m.source.groupId, g.id)
    assert.equal(m.auto, false)
  }
  // Old kinds keep the old default scope (group:<current id>).
  const oldKind = store.saveManualMemory({ group_id: g.id, kind: 'note', title: '旧类型', content: '旧默认群范围' })
  assert.equal(oldKind.scope, `group:${g.id}`)
  assert.equal(oldKind.confidence, 'confirmed')
  assert.equal(oldKind.source.origin, 'manual')

  // Explicit global or group:<current> allowed for about-you; another group rejected.
  const groupScoped = store.saveManualMemory({ group_id: g.id, kind: 'rule', scope: `group:${g.id}`, title: '群级规则', content: '只在这个群用' })
  assert.equal(groupScoped.scope, `group:${g.id}`)
  assert.throws(
    () => store.saveManualMemory({ group_id: g.id, kind: 'rule', scope: `group:${g2.id}`, title: '跨群', content: '不允许' }),
    e => e.status === 400 && e.code === 'INVALID_SCOPE')
  assert.throws(
    () => store.saveManualMemory({ group_id: g.id, kind: 'rule', scope: 'everywhere', title: 'x', content: 'y' }),
    e => e.status === 400 && e.code === 'INVALID_SCOPE')

  // confidence enum on create / update.
  assert.throws(
    () => store.saveManualMemory({ group_id: g.id, kind: 'rule', title: '非法置信度', content: 'x', confidence: 'sure' }),
    e => e.status === 400 && e.code === 'INVALID_MEMORY_CONFIDENCE')

  // Explicit inferred + auto + preflight origin + reserved botId.
  const inferred = store.saveManualMemory({
    group_id: g.id, kind: 'habit', title: '推断习惯', content: '可能喜欢简短回答',
    confidence: 'inferred', auto: true, source: { origin: 'preflight', botId: 'bot-x' },
  })
  assert.equal(inferred.confidence, 'inferred')
  assert.equal(inferred.auto, true)
  assert.equal(inferred.source.origin, 'preflight')
  assert.equal(inferred.source.botId, 'bot-x')

  // Partial confirm {id, confidence:'confirmed'} keeps EVERY other field (incl. auto & source).
  const confirmed = store.saveManualMemory({ id: inferred.id, confidence: 'confirmed' })
  assert.equal(confirmed.confidence, 'confirmed')
  assert.equal(confirmed.title, '推断习惯')
  assert.equal(confirmed.content, '可能喜欢简短回答')
  assert.equal(confirmed.kind, 'habit')
  assert.equal(confirmed.scope, 'global')
  assert.equal(confirmed.auto, true)
  assert.equal(confirmed.source.origin, 'preflight')
  assert.equal(confirmed.source.botId, 'bot-x')
  assert.equal(confirmed.source.groupId, g.id)

  // Editing an inferred entry without confidence keeps it inferred (still pending).
  const inf2 = store.saveManualMemory({ group_id: g.id, kind: 'profile', title: '推断事实', content: '内容一', confidence: 'inferred', auto: true, source: { origin: 'preflight' } })
  const edited = store.saveManualMemory({ id: inf2.id, title: '推断事实改', content: '内容改' })
  assert.equal(edited.confidence, 'inferred')
  assert.equal(edited.title, '推断事实改')
  assert.equal(edited.content, '内容改')
  assert.equal(edited.kind, 'profile')
  assert.equal(edited.source.origin, 'preflight')

  // Full-field save (old UI pin/edit) keeps existing origin when not sent; pin takes effect.
  const base = store.saveManualMemory({ group_id: g.id, kind: 'rule', title: '置顶规则', content: '内容', pinned: false })
  const pinned = store.saveManualMemory({ id: base.id, title: '置顶规则', content: '内容', kind: 'rule', tags: ['规范'], pinned: true })
  assert.equal(pinned.pinned, true)
  assert.deepEqual(pinned.tags, ['规范'])
  assert.equal(pinned.source.origin, 'manual')
  assert.equal(pinned.source.runId, null)
  assert.equal(pinned.createdAt, base.createdAt)

  // Invalid confidence / origin / botId on update or create → controlled 400.
  assert.throws(() => store.saveManualMemory({ id: base.id, confidence: 'guess' }),
    e => e.status === 400 && e.code === 'INVALID_MEMORY_CONFIDENCE')
  assert.throws(() => store.saveManualMemory({ group_id: g.id, kind: 'rule', title: 'x', content: 'y', source: { origin: 'robot' } }),
    e => e.status === 400 && e.code === 'INVALID_MEMORY_ORIGIN')
  assert.throws(() => store.saveManualMemory({ group_id: g.id, kind: 'fact', title: 'x', content: 'y', source: { origin: 'manual', botId: 'b'.repeat(81) } }),
    e => e.status === 400 && e.code === 'INVALID_MEMORY_SOURCE')
  // bot origin reserved for future import; explicit valid botId ≤80 accepted.
  const botMem = store.saveManualMemory({ group_id: g.id, kind: 'fact', title: 'bot记录', content: '预留来源', source: { origin: 'bot', botId: 'bot-01' } })
  assert.equal(botMem.source.origin, 'bot')
  assert.equal(botMem.source.botId, 'bot-01')

  // Sensitive content is rejected for the new kinds too.
  for (const kind of ['profile', 'habit', 'rule']) {
    assert.throws(
      () => store.saveManualMemory({ group_id: g.id, kind, title: '密钥', content: 'API_KEY=secret1234' }),
      e => e.code === 'SENSITIVE_CONTENT')
  }

  // Old data without confidence / source.origin loads as confirmed & keeps old source fields.
  await store.flushAll()
  const memFile = path.join(dir, 'memories.json')
  const data = JSON.parse(fs.readFileSync(memFile, 'utf8'))
  data.memories.push({
    id: 'm-old-rule', scope: 'global', kind: 'rule', title: '旧规则', content: '旧数据内容', auto: false, pinned: false,
    source: { groupId: g.id, runId: null, channel: 'legacy-channel', createdAt: 1 }, createdAt: 1, updatedAt: 2,
  })
  data.memories.push({
    id: 'm-old-pref', scope: 'global', kind: 'preference', title: '旧偏好', content: '旧偏好内容', auto: false, pinned: false,
    createdAt: 1, updatedAt: 2,
  })
  fs.writeFileSync(memFile, JSON.stringify(data, null, 2), 'utf8')
  const store2 = createGroupStore(dir)
  const list = store2.listMemories(g.id)
  const oldRule = list.find(m => m.id === 'm-old-rule')
  assert.equal(oldRule.confidence, 'confirmed')
  assert.equal(oldRule.source.groupId, g.id)
  assert.equal(oldRule.source.channel, 'legacy-channel')
  assert.equal(oldRule.source.origin, undefined)
  const oldPref = list.find(m => m.id === 'm-old-pref')
  assert.equal(oldPref.confidence, 'confirmed')
  // Updating an old entry without confidence/origin keeps both as before.
  const updOld = store2.saveManualMemory({ id: 'm-old-rule', pinned: true })
  assert.equal(updOld.confidence, 'confirmed')
  assert.equal(updOld.source.groupId, g.id)
  assert.equal(updOld.source.channel, 'legacy-channel')
  assert.equal(updOld.source.origin, undefined)
  assert.equal(updOld.pinned, true)
  // Explicit origin on update only overwrites origin, keeps other old source fields.
  const updOrigin = store2.saveManualMemory({ id: 'm-old-rule', source: { origin: 'auto' } })
  assert.equal(updOrigin.source.origin, 'auto')
  assert.equal(updOrigin.source.channel, 'legacy-channel')
  assert.equal(updOrigin.source.groupId, g.id)
})

test('v18 legacy compatibility: no clarifyBeforeStart/preflightExecutor/habitFeedback defaults; legacy fields ignored; clarifySessionId internal-only & hidden', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '兼容房间群', hubSessionId: 'hub-clarify', cwd: dir })
  assert.equal(g.clarifyBeforeStart, undefined)
  assert.equal(g.preflightExecutor, undefined)
  assert.equal(g.habitFeedback, undefined)
  assert.equal(g.clarifySessionId, null)
  const sum = store.listGroupSummaries().find(x => x.id === g.id)
  assert.equal(sum.clarifyBeforeStart, undefined)
  assert.equal(sum.clarifySessionId, null)

  // Legacy update fields silently ignored (no throw, no state change).
  let upd = store.updateGroup(g.id, { clarifyBeforeStart: 'bad', preflightExecutor: 'nope', habitFeedback: 'off' })
  assert.equal(upd.clarifyBeforeStart, undefined)
  assert.equal(upd.preflightExecutor, undefined)
  assert.equal(upd.habitFeedback, undefined)

  // Internal clarifySessionId: set via setClarifySessionId; updateGroup ignores
  // client attempts to tamper with clarifySessionId / anchorSessionId / cwd,
  // and the removed legacy hubSessionId is neither stored nor updatable.
  store.setClarifySessionId(g.id, 'clarify-session-1')
  upd = store.updateGroup(g.id, { clarifyBeforeStart: true, hubSessionId: 'hacked', clarifySessionId: 'hacked', cwd: 'C:\\evil' })
  assert.equal(upd.hubSessionId, undefined)
  assert.equal(upd.anchorSessionId, 'hub-clarify')
  assert.equal(upd.clarifySessionId, 'clarify-session-1')
  assert.equal(upd.cwd, dir)
  assert.equal(store.getGroupDetail(g.id).clarifySessionId, 'clarify-session-1')
  assert.ok(store.listInternalSessionIds().includes('clarify-session-1'))
  assert.equal(store.listGroupSummaries().find(x => x.id === g.id).clarifySessionId, 'clarify-session-1')
  assert.throws(() => store.setClarifySessionId('g-doesnotexist', 'x'),
    e => e.status === 404 && e.code === 'GROUP_NOT_FOUND')

  // resetDefaults keeps the internal clarify session pointer and adds no legacy fields.
  upd = store.updateGroup(g.id, { resetDefaults: true })
  assert.equal(upd.clarifyBeforeStart, undefined)
  assert.equal(upd.preflightExecutor, undefined)
  assert.equal(upd.habitFeedback, undefined)
  assert.equal(upd.clarifySessionId, 'clarify-session-1')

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
  assert.equal(oldMeta.clarifySessionId, 'old-clarify-session')
  assert.ok(store2.listInternalSessionIds().includes('old-clarify-session'))
  assert.equal(store2.listInternalSessionIds().includes('hub-clarify'), false, 'v20: old hubSessionId is no longer tracked as an internal session')
  assert.equal(store2.updateGroup(g.id, { preflightExecutor: 'invalid' }).preflightExecutor, 'deepseek')
  assert.equal(store2.getGroupDetail(g.id).clarifySessionId, 'old-clarify-session')
})

test('selectUserProfile filters/sorts/copies; selectMemories excludes about-you kinds', () => {
  const now = 1000000
  const memories = [
    { id: 'p1', scope: 'global', kind: 'profile', title: '身份', content: '开发者', pinned: false, confidence: 'confirmed', updatedAt: now - 5000 },
    { id: 'p2', scope: 'global', kind: 'rule', title: '置顶规则', content: '交付用中文', pinned: true, confidence: 'confirmed', updatedAt: now - 10000 },
    { id: 'h1', scope: 'global', kind: 'habit', title: '推断习惯', content: '喜欢直接', pinned: false, confidence: 'inferred', updatedAt: now },
    { id: 'p-old', scope: 'global', kind: 'preference', title: '旧偏好', content: '旧内容', pinned: false, updatedAt: now },
    { id: 'g1', scope: 'group:g-1', kind: 'rule', title: '本群规则', content: '本群', pinned: false, confidence: 'confirmed', updatedAt: now - 100 },
    { id: 'g2', scope: 'group:g-2', kind: 'rule', title: '他群规则', content: '他群', pinned: false, confidence: 'confirmed', updatedAt: now },
    { id: 't1', scope: 'global', kind: 'fact', title: '共享事实', content: '项目用 ESM 零依赖', pinned: false, updatedAt: now },
  ]
  // Default: confirmedOnly=true, no groupId -> only global confirmed about-you entries.
  let list = selectUserProfile(memories)
  assert.deepEqual(list.map(m => m.id), ['p2', 'p1'])
  // groupId includes global + that group's about-you entries.
  list = selectUserProfile(memories, { groupId: 'g-1' })
  assert.deepEqual(list.map(m => m.id), ['p2', 'g1', 'p1'])
  // confirmedOnly=false includes inferred, still pinned -> updatedAt desc.
  list = selectUserProfile(memories, { confirmedOnly: false, groupId: 'g-1' })
  assert.deepEqual(list.map(m => m.id), ['p2', 'h1', 'g1', 'p1'])
  // No groupId never returns group-scoped entries.
  assert.equal(selectUserProfile(memories, { confirmedOnly: false }).some(m => ['g1', 'g2'].includes(m.id)), false)
  // Old entries without confidence count as confirmed; output is a copy.
  const old = { id: 'x', scope: 'global', kind: 'rule', title: '旧', content: '旧规则', updatedAt: 1 }
  const sel = selectUserProfile([old])
  assert.equal(sel.length, 1)
  assert.equal(sel[0].confidence, 'confirmed')
  assert.notEqual(sel[0], old)
  sel[0].title = 'changed'
  assert.equal(old.title, '旧')
  // Regular shared-memory retrieval excludes about-you kinds entirely.
  const sm = selectMemories(memories, 'g-1', '交付 中文 直接 旧偏好 项目 ESM 零依赖 身份 开发者 置顶规则 本群规则')
  for (const id of ['p1', 'p2', 'h1', 'g1']) assert.equal(sm.ids.includes(id), false, 'about-you excluded from selectMemories: ' + id)
  assert.ok(sm.ids.includes('t1'))
  assert.ok(sm.text.includes('共享事实'))
  assert.ok(!sm.text.includes('置顶规则'))
})

test('toneMode: new group default work, partial update keeps other fields, invalid 400, resetDefaults→work, old data normalized/written back', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '语气群', hubSessionId: 'hub-tone', cwd: dir })
  assert.equal(g.toneMode, 'work', 'new group defaults to work tone')
  assert.equal(store.getGroupMeta(g.id).toneMode, 'work')
  assert.equal(store.getGroupDetail(g.id).toneMode, 'work')
  assert.equal(store.listGroupSummaries().find(x => x.id === g.id).toneMode, 'work')

  // Customize other settings, then do a partial toneMode-only update.
  store.updateGroup(g.id, {
    autoCall: false, synthesis: false, autoMemory: false, clarifyBeforeStart: false,
    approval: 'intranet', memberTimeoutSec: 120, intranetKeywords: ['内网X'],
    members: [{
      id: 'deepseek', provider: 'deepseek', displayName: 'DS 自定义', roleName: '自定义', prompt: '只做一件事',
      keywords: ['代码'], defaultCall: true, enabled: true, defaultChannel: 'local', supportedChannels: ['local', 'intranet'],
    }],
  })
  store.appendMessage(g.id, { role: 'user', text: '历史消息不要丢' })
  store.saveManualMemory({ group_id: g.id, scope: 'global', kind: 'rule', title: '旧规则', content: '历史记忆不要丢' })
  const before = store.getGroupMeta(g.id)
  const updated = store.updateGroup(g.id, { toneMode: 'casual' })
  assert.equal(updated.toneMode, 'casual')
  const after = store.getGroupMeta(g.id)
  for (const key of ['id', 'name', 'hubSessionId', 'cwd', 'autoCall', 'synthesis', 'autoMemory', 'clarifyBeforeStart', 'clarifySessionId', 'approval', 'memberTimeoutSec', 'intranetKeywords', 'members']) {
    assert.deepEqual(after[key], before[key], 'partial toneMode update must keep ' + key)
  }
  assert.equal(store.getGroupDetail(g.id).toneMode, 'casual')
  assert.equal(store.listGroupSummaries().find(x => x.id === g.id).toneMode, 'casual')

  // Invalid toneMode values → controlled 400 INVALID_TONE_MODE, state unchanged.
  for (const bad of ['Work', 'CASUAL', 'auto', 0, 1, true, null, {}, []]) {
    assert.throws(
      () => store.updateGroup(g.id, { toneMode: bad }),
      e => e.status === 400 && e.code === 'INVALID_TONE_MODE' && e.message === '语气模式只能是 work 或 casual。',
      'invalid toneMode: ' + JSON.stringify(bad))
  }
  assert.equal(store.getGroupMeta(g.id).toneMode, 'casual')
  assert.equal(store.getGroupMeta(g.id).autoCall, false)

  // resetDefaults restores work (and existing defaults), keeps clarify session pointer.
  store.setClarifySessionId(g.id, 'clarify-tone-1')
  const reset = store.updateGroup(g.id, { resetDefaults: true })
  assert.equal(reset.toneMode, 'work')
  assert.equal(reset.clarifyBeforeStart, undefined)
  assert.equal(reset.clarifySessionId, 'clarify-tone-1')

  // Explicit casual survives reload.
  store.updateGroup(g.id, { toneMode: 'casual' })
  await store.flushAll()
  const store2 = createGroupStore(dir)
  assert.equal(store2.getGroupMeta(g.id).toneMode, 'casual')

  // Simulate an old persisted group missing toneMode (G4.0 data): normalized to
  // work on read, written back on flush, other fields + messages/memories intact.
  const idxPath = path.join(dir, 'groups-index.json')
  const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'))
  const target = idx.groups.find(x => x.id === g.id)
  delete target.toneMode
  const oldMembers = JSON.parse(JSON.stringify(target.members))
  fs.writeFileSync(idxPath, JSON.stringify(idx, null, 2), 'utf8')
  const store3 = createGroupStore(dir)
  const meta3 = store3.getGroupMeta(g.id)
  assert.equal(meta3.toneMode, 'work', 'old group without toneMode defaults to work')
  assert.equal(store3.getGroupDetail(g.id).toneMode, 'work')
  assert.equal(store3.listGroupSummaries().find(x => x.id === g.id).toneMode, 'work')
  assert.deepEqual(meta3.members, oldMembers)
  assert.equal(meta3.approval, 'local')
  assert.equal(meta3.clarifySessionId, 'clarify-tone-1')
  assert.equal(store3.getGroupDetail(g.id).messages.some(m => m.text === '历史消息不要丢'), true)
  assert.equal(store3.listMemories(g.id).some(m => m.title === '旧规则'), true)
  await store3.flushAll()
  const idxAfter = JSON.parse(fs.readFileSync(idxPath, 'utf8'))
  assert.equal(idxAfter.groups.find(x => x.id === g.id).toneMode, 'work', 'default written back on read/flush')
})

test('autoEffort: new group true, partial update keeps all other fields, invalid 400, resetDefaults→true, old data normalized/written back', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '档位群', hubSessionId: 'hub-effort', cwd: dir })
  assert.equal(g.autoEffort, true, 'new group autoEffort defaults to true')
  assert.equal(store.getGroupMeta(g.id).autoEffort, true)
  assert.equal(store.getGroupDetail(g.id).autoEffort, true)
  assert.equal(store.listGroupSummaries().find(x => x.id === g.id).autoEffort, true)

  // Customize other settings and add history/memory, then partial-update only autoEffort.
  store.updateGroup(g.id, {
    toneMode: 'casual', clarifyBeforeStart: false, autoCall: false, synthesis: false, autoMemory: false,
    approval: 'intranet', memberTimeoutSec: 120, intranetKeywords: ['内网X'],
    members: [{
      id: 'deepseek', provider: 'deepseek', displayName: 'DS 自定义', roleName: '自定义', prompt: '只做一件事',
      keywords: ['代码'], defaultCall: true, enabled: true, defaultChannel: 'local', supportedChannels: ['local', 'intranet'],
    }],
  })
  store.appendMessage(g.id, { role: 'user', text: '档位历史消息' })
  store.saveManualMemory({ group_id: g.id, scope: 'global', kind: 'rule', title: '档位旧规则', content: '不要丢' })
  const before = store.getGroupMeta(g.id)
  const updated = store.updateGroup(g.id, { autoEffort: false })
  assert.equal(updated.autoEffort, false)
  const after = store.getGroupMeta(g.id)
  for (const key of ['id', 'name', 'hubSessionId', 'cwd', 'autoCall', 'synthesis', 'autoMemory', 'clarifyBeforeStart', 'clarifySessionId', 'toneMode', 'approval', 'memberTimeoutSec', 'intranetKeywords', 'members']) {
    assert.deepEqual(after[key], before[key], 'autoEffort-only update must keep ' + key)
  }
  assert.equal(after.toneMode, 'casual')
  assert.equal(store.getGroupDetail(g.id).autoEffort, false)
  assert.equal(store.listGroupSummaries().find(x => x.id === g.id).autoEffort, false)
  // toneMode-only update must keep autoEffort.
  const afterTone = store.updateGroup(g.id, { toneMode: 'work' })
  assert.equal(afterTone.toneMode, 'work')
  assert.equal(afterTone.autoEffort, false)

  // Invalid autoEffort values → controlled 400 INVALID_AUTO_EFFORT, state unchanged.
  for (const bad of ['false', 'true', 0, 1, null, {}, []]) {
    assert.throws(
      () => store.updateGroup(g.id, { autoEffort: bad }),
      e => e.status === 400 && e.code === 'INVALID_AUTO_EFFORT' && e.message === '自动档位只能是布尔值。',
      'invalid autoEffort: ' + JSON.stringify(bad))
  }
  assert.equal(store.getGroupMeta(g.id).autoEffort, false)
  assert.equal(store.getGroupMeta(g.id).autoCall, false)

  // resetDefaults restores autoEffort=true (and toneMode work etc.), keeps clarify session pointer.
  store.setClarifySessionId(g.id, 'clarify-effort-1')
  const reset = store.updateGroup(g.id, { resetDefaults: true })
  assert.equal(reset.autoEffort, true)
  assert.equal(reset.toneMode, 'work')
  assert.equal(reset.clarifyBeforeStart, undefined)
  assert.equal(reset.clarifySessionId, 'clarify-effort-1')

  // Explicit false survives reload.
  store.updateGroup(g.id, { autoEffort: false })
  await store.flushAll()
  const store2 = createGroupStore(dir)
  assert.equal(store2.getGroupMeta(g.id).autoEffort, false)

  // Old persisted group missing autoEffort (pre-G4.2 data) → normalized true on read + writeback,
  // other fields (toneMode/clarify/members), messages and memories preserved.
  const idxPath = path.join(dir, 'groups-index.json')
  const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'))
  const target = idx.groups.find(x => x.id === g.id)
  delete target.effortMode
  delete target.effortLocks
  delete target.autoEffort
  const oldTone = target.toneMode
  const oldMembers = JSON.parse(JSON.stringify(target.members))
  fs.writeFileSync(idxPath, JSON.stringify(idx, null, 2), 'utf8')
  const store3 = createGroupStore(dir)
  const meta3 = store3.getGroupMeta(g.id)
  assert.equal(meta3.autoEffort, true, 'old group without autoEffort defaults to true')
  assert.equal(meta3.toneMode, oldTone)
  assert.deepEqual(meta3.members, oldMembers)
  assert.equal(store3.getGroupDetail(g.id).autoEffort, true)
  assert.equal(store3.listGroupSummaries().find(x => x.id === g.id).autoEffort, true)
  assert.equal(store3.getGroupDetail(g.id).messages.some(m => m.text === '档位历史消息'), true)
  assert.equal(store3.listMemories(g.id).some(m => m.title === '档位旧规则'), true)
  await store3.flushAll()
  const idxAfter = JSON.parse(fs.readFileSync(idxPath, 'utf8'))
  assert.equal(idxAfter.groups.find(x => x.id === g.id).autoEffort, true, 'default written back on read/flush')
  // Non-boolean persisted autoEffort is also normalized to true and written back.
  idxAfter.groups.find(x => x.id === g.id).autoEffort = 'yes'
  fs.writeFileSync(idxPath, JSON.stringify(idxAfter, null, 2), 'utf8')
  const store4 = createGroupStore(dir)
  assert.equal(store4.getGroupMeta(g.id).autoEffort, true)
})

test('slim v3 defaults: new rooms synthesis OFF; old rooms migrate synthesis OFF once while records survive; explicit opt-in persists', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '精简默认群', hubSessionId: 'hub-slim', cwd: dir })
  assert.equal(g.synthesis, false)
  assert.equal(g.clarifyBeforeStart, undefined)
  assert.equal(g.autoMemory, true)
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
  assert.equal(migrated.clarifySessionId, 'old-clarify-session', 'internal pointer kept (hidden, no data loss)')
  assert.ok(store2.listInternalSessionIds().includes('old-clarify-session'))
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

test('effort modes migrate both ways and provider locks persist only within one room', async t => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const { id } = store.createGroup({ name: '甲', hubSessionId: 'hub-a', cwd: dir })
  const other = store.createGroup({ name: '乙', hubSessionId: 'hub-b', cwd: dir })
  assert.equal(store.updateGroup(id, { effortMode: 'per-turn' }).autoEffort, true)
  assert.equal(store.updateGroup(id, { autoEffort: true }).effortMode, 'per-turn')
  assert.equal(store.updateGroup(id, { autoEffort: false }).effortMode, 'off')
  assert.equal(store.updateGroup(id, { autoEffort: true }).effortMode, 'sticky')
  assert.throws(() => store.updateGroup(id, { effortMode: 'unknown' }), { status: 400 })
  const lock = { level: 'medium', source: 'manual', updatedAt: 1, upgrades: 0 }
  assert.throws(() => store.setMemberEffortLock(id, 'deepseek', lock), { status: 400 })
  store.setMemberEffortLock(id, 'gemini', lock)
  await store.flushAll()
  const again = createGroupStore(dir)
  assert.deepEqual(again.getGroupMeta(id).effortLocks, { gemini: lock })
  assert.deepEqual(again.getGroupMeta(other.id).effortLocks, {})
  assert.deepEqual(again.clearEffortLocks(id).effortLocks, {})
  await again.flushAll()
})
