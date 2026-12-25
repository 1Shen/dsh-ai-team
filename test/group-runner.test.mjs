// Synthetic numeric strings for redaction tests only.
const sampleDigits1 = String(1).padStart(8, '0')
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { createGroupStore } from '../group-store.js'
import { createDeepSeekAdapter, extractAssistantText } from '../group-adapters.js'
import { createGroupRunner } from '../group-runner.js'
import { getPersonaPrompt, INJECTION_SPEC } from '../group-personas.js'

function makeTempDir(prefix = 'dsh-grp-runner-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function extractSection(text, heading) {
  const idx = text.indexOf(heading)
  if (idx < 0) return null
  const start = idx + heading.length + 1
  const end = text.indexOf('\n\n【', start)
  return text.slice(start, end < 0 ? undefined : end)
}

function parseProfileLines(section) {
  if (section === null) return null
  const entries = []
  let total = 0
  for (const line of section.split('\n')) {
    const m = /^- \[[^\]]*\] (.+?)：([\s\S]*)$/.exec(line)
    if (!m) continue
    entries.push({ title: m[1], content: m[2] })
    total += m[1].length + m[2].length
  }
  return { entries, total }
}

const PERSONA_PROMPTS = {
  dsWork: getPersonaPrompt('deepseek', 'work'),
  dsCasual: getPersonaPrompt('deepseek', 'casual'),
  gemWork: getPersonaPrompt('gemini', 'work'),
  gemCasual: getPersonaPrompt('gemini', 'casual'),
}
const TONE_TITLE = '【语气模式】'

function toneSectionOf(prompt) {
  const idx = String(prompt).lastIndexOf(TONE_TITLE)
  return idx < 0 ? '' : String(prompt).slice(idx)
}

test('parallel multi-model run + DeepSeek local synthesis + auto memory + no auto loop', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '员工协作群', anchorSessionId: 'hub-1', cwd: dir })
  store.updateGroup(g.id, { synthesis: true, synthesisExecutor: 'deepseek' }) // explicit opt-in to auto synthesis with DeepSeek executor
  store.saveManualMemory({
    group_id: g.id,
    scope: 'global',
    kind: 'preference',
    title: '视觉风格',
    content: '设置页采用简洁卡片布局',
    pinned: true,
  })

  const dsPrompts = []
  const gemPrompts = []
  const runner = createGroupRunner({
    store,
    autoSeed: false,
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal({ prompt, requestId }) {
          dsPrompts.push({ prompt, requestId })
          if (requestId.endsWith(':synthesis')) {
            return { text: '最终整合方案：采用 Gemini 的简洁卡片布局与 DeepSeek 的模块化组件代码实现。' }
          }
          return { text: 'DeepSeek 编码方案：拆分为 SettingsPanel 与 FormField 组件，提供完整状态管理代码。' }
        },
        cancelLocal() {},
      },
      gemini: {
        isAvailable: () => true,
        async call({ prompt }) {
          gemPrompts.push(prompt)
          return { text: 'Gemini UI 设计：左侧分组导航 + 右侧简洁卡片表单，遵循主题 token。' }
        },
        cancel() {},
      },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())

  const { run } = await runner.enqueueMessage({
    groupId: g.id,
    text: '请设计一个设置页的 UI，并写出对应的实现代码',
    requestId: 'req-001',
    override: { members: ['deepseek', 'gemini'] },
  })
  assert.deepEqual(run.called.sort(), ['deepseek', 'gemini'])

  // Idempotent request_id returns same run without re-enqueuing
  const dup = await runner.enqueueMessage({
    groupId: g.id,
    text: '请设计一个设置页的 UI，并写出对应的实现代码',
    requestId: 'req-001',
  })
  assert.equal(dup.run.id, run.id)

  await runner.waitIdle()

  const done = store.getRun(g.id, run.id)
  assert.equal(done.status, 'done')
  assert.equal(done.synthesis.status, 'done')
  assert.ok(done.injectedMemoryIds.length === 1, 'pinned memory should be injected and recorded')
  assert.ok(dsPrompts[0].prompt.includes('简洁卡片布局'))
  assert.ok(gemPrompts[0].includes('简洁卡片布局'))
  // Exact call count: 1 DeepSeek round-1 + 1 DeepSeek synthesis = 2; 1 Gemini = 1 (NO auto loop!)
  assert.equal(dsPrompts.length, 2)
  assert.equal(gemPrompts.length, 1)

  const detail = store.getGroupDetail(g.id)
  const synthMsg = detail.messages.find(m => m.roleName === 'DeepSeek·整合')
  assert.ok(synthMsg && synthMsg.memberId === 'deepseek' && synthMsg.channel === 'local')
  assert.ok(done.memoryId, 'auto task memory should be saved')
  const mems = store.listMemories(g.id)
  assert.ok(mems.some(m => m.id === done.memoryId && m.auto === true && m.kind === 'task'))
})

test('pure intranet task calls ONLY DeepSeek(intranet), burn-on-read claimCode never persists code', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '员工协作群', anchorSessionId: 'hub-intra', cwd: dir })
  store.updateGroup(g.id, { approval: 'intranet' })

  const CODE_SENTINEL = sampleDigits1
  let resolveRemote
  let localDsCalls = 0
  let gemCalls = 0
  let receivedCallerKey = ''

  const runner = createGroupRunner({
    store,
    autoSeed: false,
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal() { localDsCalls += 1; return { text: 'unexpected' } },
      },
      gemini: {
        isAvailable: () => true,
        async call() { gemCalls += 1; return { text: 'unexpected' } },
      },
      relay: {
        isAvailable: () => true,
        async callIntranet({ callerKey, onCode, onStatus }) {
          receivedCallerKey = callerKey
          onCode(CODE_SENTINEL, new Date(Date.now() + 600_000).toISOString(), 'r-remote-1')
          onStatus('pending_approval', { requestId: 'r-remote-1' })
          return await new Promise(resolve => { resolveRemote = resolve })
        },
        cancelIntranet() { return { localCancelled: true, remoteMayContinue: true } },
      },
    },
  })
  t.after(() => runner.stop())

  const { run } = await runner.enqueueMessage({ groupId: g.id, text: '@出差DS 只读检查内网测试服的进程状态' })
  await new Promise(r => setTimeout(r, 20))

  assert.equal(receivedCallerKey, 'hub-intra', 'v20: intranet DS runs on the unified room session S (anchor), not a separate ec-group key')
  assert.equal(localDsCalls, 0)
  assert.equal(gemCalls, 0)

  // Verify active verification code is NEVER written to store/files/detail!
  await store.flushAll()
  const detailDuringPending = JSON.stringify(store.getGroupDetail(g.id))
  const diskGroup = fs.readFileSync(path.join(dir, 'groups', `${g.id}.json`), 'utf8')
  assert.ok(!detailDuringPending.includes(CODE_SENTINEL))
  assert.ok(!diskGroup.includes(CODE_SENTINEL))

  // Active code is also blocked from manual memory save!
  assert.throws(
    () => store.saveManualMemory({ group_id: g.id, scope: `group:${g.id}`, kind: 'note', title: 'x', content: `码 ${CODE_SENTINEL}` }, runner.getActiveCodes()),
    e => e.code === 'SENSITIVE_CONTENT',
  )

  // Burn-on-read claimCode: first succeeds, second returns 410 CODE_UNAVAILABLE!
  const first = runner.claimCode(g.id, run.id, 'ds_intranet')
  assert.equal(first.ok, true)
  assert.equal(first.code, CODE_SENTINEL)
  const second = runner.claimCode(g.id, run.id, 'ds_intranet')
  assert.equal(second.ok, false)
  assert.equal(second.status, 410)
  assert.equal(second.code, 'CODE_UNAVAILABLE')

  // Complete remote task
  resolveRemote({ text: '内网测试服 3 个服务全部健康运行中，无异常报错。', channel: 'intranet', requestId: 'r-remote-1' })
  await runner.waitIdle()

  const done = store.getRun(g.id, run.id)
  assert.equal(done.status, 'done')
  assert.equal(done.synthesis.status, 'none', 'single intranet DeepSeek run must not trigger extra local synthesis')
  assert.equal(localDsCalls, 0)
  const msg = store.getGroupDetail(g.id).messages.find(m => m.role === 'member')
  assert.equal(msg.memberId, 'ds_intranet')
  assert.equal(msg.channel, 'intranet')
})

test('Gemini busy retry + timeout, DeepSeek needs_user recovery, cancel & queue pumping + global concurrency <= 2', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g1 = store.createGroup({ name: '群1', anchorSessionId: 'hub-g1', cwd: dir })
  const g2 = store.createGroup({ name: '群2', anchorSessionId: 'hub-g2', cwd: dir })
  const g3 = store.createGroup({ name: '群3', anchorSessionId: 'hub-g3', cwd: dir })

  // 1) Gemini busy retries twice then succeeds
  let gemAttempt = 0
  let cancelIntranetCalled = 0
  let cancelLocalCalled = 0
  let maxObservedConcurrent = 0
  let curConcurrent = 0
  const releaseGates = []

  const runner = createGroupRunner({
    store,
    autoSeed: false,
    geminiBusyWaitMs: 500,
    geminiBusyRetryMs: 15,
    memberTimeoutMsOverride: 2000,
    maxGlobalConcurrent: 2,
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal({ sessionId, signal, onStatus }) {
          curConcurrent += 1
          maxObservedConcurrent = Math.max(maxObservedConcurrent, curConcurrent)
          try {
            if (sessionId === 'hub-g1') {
              onStatus?.('needs_user', { pendingInput: ['approval'] })
              await new Promise(r => setTimeout(r, 25))
              onStatus?.('running', {})
              return { text: 'DeepSeek 在用户批准后顺利完成了任务分析与实现说明。' }
            }
            // Hold g2/g3 to test global concurrency cap <= 2 and cancel
            await new Promise((resolve, reject) => {
              const onAbort = () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))
              signal.addEventListener('abort', onAbort, { once: true })
              releaseGates.push(() => { signal.removeEventListener('abort', onAbort); resolve() })
            })
            return { text: `完成 ${sessionId} 的并发测试任务说明。` }
          } finally {
            curConcurrent -= 1
          }
        },
        cancelLocal() { cancelLocalCalled += 1 },
      },
      gemini: {
        isAvailable: () => true,
        async call() {
          gemAttempt += 1
          if (gemAttempt <= 2) {
            const e = new Error('Gemini 正忙')
            e.code = 'RELAY_BUSY'
            e.retryable = true
            throw e
          }
          return { text: 'Gemini 排队重试后成功返回的调研对比结论。' }
        },
        cancel() {},
      },
      relay: {
        isAvailable: () => true,
        async callIntranet({ signal, onStatus }) {
          onStatus?.('running', { requestId: 'r-cancel-test' })
          await new Promise((_, reject) => {
            signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })), { once: true })
          })
          return { text: '' }
        },
        cancelIntranet() { cancelIntranetCalled += 1; return { localCancelled: true, remoteMayContinue: true } },
      },
    },
  })
  t.after(() => runner.stop())

  // Gemini busy retry test
  const rGem = await runner.enqueueMessage({ groupId: g1.id, text: '@Gemini 帮我做个调研评估' })
  await runner.waitIdle()
  assert.equal(store.getRun(g1.id, rGem.run.id).status, 'done')
  assert.equal(gemAttempt, 3)

  // DeepSeek needs_user -> running -> done
  const rNeeds = await runner.enqueueMessage({ groupId: g1.id, text: '@DeepSeek 帮我调试代码' })
  for (let i = 0; i < 100; i++) {
    const st = store.getRun(g1.id, rNeeds.run.id)
    if (st && st.members[0].status === 'needs_user') break
    await new Promise(r => setTimeout(r, 5))
  }
  assert.equal(store.getRun(g1.id, rNeeds.run.id).members[0].status, 'needs_user')
  await runner.waitIdle()
  assert.equal(store.getRun(g1.id, rNeeds.run.id).status, 'done')

  // Global concurrency <= 2 across 3 groups + cancel intranet stops waiting without changing remote
  const r2 = await runner.enqueueMessage({ groupId: g2.id, text: '@DeepSeek 任务2' })
  const rIntraCancel = await runner.enqueueMessage({ groupId: g1.id, text: '@出差DS 跑一个耗时内网检查' })
  const r3 = await runner.enqueueMessage({ groupId: g3.id, text: '@DeepSeek 任务3' })
  await new Promise(r => setTimeout(r, 20))
  assert.equal(store.getRun(g3.id, r3.run.id).status, 'queued', '3rd group must queue under global concurrency cap 2')

  // Cancel g1 intranet run -> releases slot so g3 starts, marks remoteMayContinue text
  await runner.cancelGroupRun(g1.id)
  assert.ok(cancelIntranetCalled >= 1)
  await new Promise(r => setTimeout(r, 20))
  assert.equal(store.getRun(g1.id, rIntraCancel.run.id).status, 'cancelled')
  assert.match(store.getRun(g1.id, rIntraCancel.run.id).members[0].error, /远端可能仍在执行/)
  assert.equal(store.getRun(g3.id, r3.run.id).status, 'running', 'cancelling g1 frees global slot for g3')

  // Cancel g2 local DeepSeek + release g3
  await runner.cancelGroupRun(g2.id)
  assert.ok(cancelLocalCalled >= 1)
  for (const fn of releaseGates) fn()
  await runner.waitIdle()
  assert.ok(maxObservedConcurrent <= 2)
  assert.equal(store.getRun(g3.id, r3.run.id).status, 'done')
})

test('createDeepSeekAdapter handles truncated wait fallback to events() + rpcId matching and restart recovery', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))

  // Unit test extractAssistantText with chronological events + rpcId
  const chrono = [
    { type: 'event', event: { type: 'assistant/message', seq: 5, data: { message: { content: [{ type: 'text', text: '旧轮次回答' }] } } } },
    { type: 'event', event: { type: 'user/message', seq: 9, data: { source: { kind: 'user', rpcId: 'req-xyz' } } } },
    { type: 'event', event: { type: 'user/message', seq: 10, data: { source: { kind: 'runtime-context' } } } },
    { type: 'event', event: { type: 'assistant/message', seq: 12, data: { message: { content: [{ type: 'text', text: '我先看看工具输出' }] } } } },
    { type: 'event', event: { type: 'assistant/message', seq: 15, data: { message: { content: [{ type: 'reasoning', text: '思考中' }, { type: 'text', text: '最终答案 OK' }] } } } },
  ]
  // A turn with a tool preamble assistant message must return the LAST non-empty assistant text.
  assert.equal(extractAssistantText(chrono, { afterSeq: 3, requestId: 'req-xyz', chronological: true }), '最终答案 OK')

  // Fake sessionController returning truncated wait -> adapter falls back to events()
  let eventsCalled = 0
  const fakeSc = {
    async state() { return { cursor: 3, active: true, running: false, queue: [], pendingInput: [] } },
    async prompt() { return { accepted: true } },
    async wait() { return { reason: 'idle', state: { cursor: 16, running: false }, output: { truncated: true, records: [] } } },
    async events() { eventsCalled += 1; return { cursor: 16, hasMore: false, records: chrono } },
    cancel() { return { accepted: true } },
  }
  const dsAdapter = createDeepSeekAdapter(fakeSc)
  const out = await dsAdapter.callLocal({ sessionId: 'hub-x', prompt: 'hello', requestId: 'req-xyz' })
  assert.equal(out.text, '最终答案 OK')
  assert.equal(eventsCalled, 1)

  // Restart recovery marks leftover running runs as failed
  const store1 = createGroupStore(dir)
  const g = store1.createGroup({ name: '重启恢复群', anchorSessionId: 'hub-rec', cwd: dir })
  store1.addRun(g.id, {
    id: 'r-leftover',
    text: '未完成任务',
    status: 'running',
    members: [{ memberId: 'deepseek', channel: 'local', status: 'running' }],
    synthesis: { status: 'none' },
  })
  store1.setGroupQueueState(g.id, { activeRunId: 'r-leftover', pendingQueue: [] })
  await store1.flushAll()

  const store2 = createGroupStore(dir)
  const runner2 = createGroupRunner({ store: store2, autoSeed: false })
  t.after(() => runner2.stop())
  const recovered = store2.getRun(g.id, 'r-leftover')
  assert.equal(recovered.status, 'failed')
  assert.match(recovered.error, /进程重启/)
  assert.equal(store2.getGroupQueueState(g.id).activeRunId, null)
})

test('v20 slim prompt: first-use [群聊设定]/[共享记忆] carries confirmed about-you only (pinned first, max 8, <=2500); inferred never injected; synthesis stays compact', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '画像注入群', anchorSessionId: 'hub-profile', cwd: dir })
  store.updateGroup(g.id, { synthesis: true, synthesisExecutor: 'deepseek' })
  store.saveManualMemory({ group_id: g.id, kind: 'rule', title: '置顶规则', content: '交付文档用中文且可直接对外', pinned: true, confidence: 'confirmed' })
  for (let i = 0; i < 8; i++) {
    store.saveManualMemory({ group_id: g.id, kind: i % 2 ? 'habit' : 'profile', title: `画像${i}`, content: `画像内容${i}`, confidence: 'confirmed' })
  }
  store.saveManualMemory({ group_id: g.id, kind: 'rule', title: '推断规则标题', content: 'INFERRED_RULE_SHOULD_NOT_BE_HARD', confidence: 'inferred', auto: true, source: { origin: 'auto' } })
  store.saveManualMemory({ group_id: g.id, kind: 'fact', title: '共享事实', content: '项目用 ESM 零依赖', pinned: true })

  const dsPrompts = []
  const gemPrompts = []
  const runner = createGroupRunner({
    store,
    autoSeed: false,
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal({ prompt, requestId }) {
          dsPrompts.push({ prompt, requestId })
          return { text: requestId.endsWith(':synthesis') ? '整合结果：采用中文交付文档，并保持 ESM 零依赖。' : 'DeepSeek 回复：方案如下。' }
        },
        cancelLocal() {},
      },
      gemini: {
        isAvailable: () => true,
        async call({ prompt }) {
          gemPrompts.push(prompt)
          return { text: 'Gemini 回复：设计建议。' }
        },
        cancel() {},
      },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())

  const { run } = await runner.enqueueMessage({ groupId: g.id, text: '请设计一个页面并写出实现代码', override: { members: ['deepseek', 'gemini'] } })
  await runner.waitIdle()
  assert.equal(store.getRun(g.id, run.id).status, 'done')
  assert.equal(dsPrompts.length, 2, 'DeepSeek member + synthesis')
  assert.equal(gemPrompts.length, 1)

  for (const prompt of [dsPrompts[0].prompt, gemPrompts[0]]) {
    assert.ok(prompt.startsWith('[群聊设定 · 画像注入群] 分工：'))
    const memStart = prompt.indexOf('[共享记忆]\n')
    assert.ok(memStart >= 0, 'first-use shared memory block must be present')
    const memBlock = prompt.slice(memStart + '[共享记忆]\n'.length, prompt.indexOf('\n\n', memStart))
    const parsed = parseProfileLines(memBlock)
    const profileEntries = parsed.entries.filter(e => e.title === '置顶规则' || /^画像\d+$/.test(e.title))
    assert.ok(profileEntries.length <= 8, 'at most 8 confirmed about-you entries')
    assert.equal(parsed.entries[0].title, '置顶规则', 'pinned entry comes first')
    const profileTotal = profileEntries.reduce((sum, e) => sum + e.title.length + e.content.length, 0)
    assert.ok(profileTotal <= 2500, 'about-you title+content budget <= 2500 chars, got ' + profileTotal)
    assert.equal(prompt.includes('INFERRED_RULE_SHOULD_NOT_BE_HARD'), false)
    assert.equal(prompt.includes('推断规则标题'), false)
    assert.equal(prompt.includes('【待确认的观察（推断，不可当硬规则）】'), false)
    // regular shared memories still injected (and do not duplicate about-you lines)
    assert.ok(memBlock.includes('共享事实') && memBlock.includes('项目用 ESM 零依赖'))
  }
  // v20 template D: synthesis prompt is compact header + member replies only.
  const synthPrompt = dsPrompts[1].prompt
  assert.ok(synthPrompt.startsWith('[群聊整合] 汇总本轮各成员观点'))
  assert.ok(synthPrompt.includes('- DeepSeek：DeepSeek 回复：方案如下。'))
  assert.ok(synthPrompt.includes('- Gemini：Gemini 回复：设计建议。'))
  for (const forbidden of ['置顶规则', '交付文档用中文', '画像0', '共享事实', '项目用 ESM 零依赖', 'INFERRED_RULE_SHOULD_NOT_BE_HARD', '推断规则标题']) {
    assert.equal(synthPrompt.includes(forbidden), false, 'compact synthesis prompt must not carry profile/memory text: ' + forbidden)
  }
})

test('关于你 prompt: members only get confirmed about-you, never inferred observations; injected once then plain text', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  let clock = 1_000_000
  const store = createGroupStore(dir, { now: () => (clock += 1000) })
  const g = store.createGroup({ name: '预算群', anchorSessionId: 'hub-budget', cwd: dir })
  store.saveManualMemory({ group_id: g.id, kind: 'profile', title: '超大画像', content: 'A'.repeat(2000), confidence: 'confirmed', pinned: true })
  store.saveManualMemory({ group_id: g.id, kind: 'rule', title: 'C规则', content: 'C'.repeat(700), confidence: 'confirmed' })
  for (let i = 9; i >= 0; i--) {
    store.saveManualMemory({ group_id: g.id, kind: 'rule', title: `推断${i}`, content: 'I'.repeat(800), confidence: 'inferred', auto: true, source: { origin: 'auto' } })
  }
  const g2 = store.createGroup({ name: '别群', anchorSessionId: 'hub-other', cwd: dir })
  store.saveManualMemory({ group_id: g2.id, kind: 'rule', title: '别群专属规则', content: 'OTHER_GROUP_SCOPED_ONLY', scope: `group:${g2.id}`, confidence: 'confirmed' })
  const memberPrompts = []
  const runner = createGroupRunner({
    store,
    autoSeed: false,
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal({ prompt: p }) { memberPrompts.push(p); return { text: '成员回复内容足够长以形成可用答复。' } },
        cancelLocal() {},
      },
      gemini: { isAvailable: () => false },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())
  await runner.enqueueMessage({ groupId: g.id, text: '随便一个明确任务', override: { members: ['deepseek'] } })
  await runner.waitIdle()
  assert.equal(memberPrompts.length, 1)
  assert.ok(memberPrompts[0].startsWith('[群聊设定 · 预算群] 分工：'))
  assert.ok(memberPrompts[0].includes('[共享记忆]\n'))
  assert.ok(memberPrompts[0].includes('超大画像'))
  assert.ok(memberPrompts[0].includes('C规则'))
  assert.equal(memberPrompts[0].includes('推断0'), false)
  assert.equal(memberPrompts[0].includes('I'.repeat(50)), false)
  assert.equal(memberPrompts[0].includes('【待确认的观察'), false)
  assert.equal(memberPrompts[0].includes('OTHER_GROUP_SCOPED_ONLY'), false)
  // Config/memory unchanged and nobody else spoke -> scene C: plain user text only (config block injected once).
  memberPrompts.length = 0
  await runner.enqueueMessage({ groupId: g.id, text: '第二轮继续', override: { members: ['deepseek'] } })
  await runner.waitIdle()
  assert.equal(memberPrompts.length, 1)
  assert.equal(memberPrompts[0], '第二轮继续')
  assert.equal(memberPrompts[0].includes('超大画像'), false, 'config/memory block is not re-injected on unchanged later turns')
})

test('toneMode work (default): first-use [群聊设定] carries the verbatim DeepSeek/Gemini work persona; synthesis uses compact [群聊整合] without persona text', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '工作模式群', anchorSessionId: 'hub-tone-work', cwd: dir })
  store.updateGroup(g.id, { synthesis: true, synthesisExecutor: 'deepseek' })
  store.saveManualMemory({ group_id: g.id, kind: 'rule', title: '交付规则', content: '交付文档默认中文', confidence: 'confirmed' })
  store.saveManualMemory({ group_id: g.id, kind: 'fact', title: '共享事实', content: '项目用 ESM 零依赖', pinned: true })
  store.saveManualMemory({ group_id: g.id, kind: 'habit', title: '推断习惯', content: 'INFERRED_NOT_HARD_RULE', confidence: 'inferred', auto: true, source: { origin: 'auto' } })
  const dsPrompts = []
  const gemPrompts = []
  const runner = createGroupRunner({
    store, autoSeed: false,
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal({ prompt, requestId }) {
          dsPrompts.push({ prompt, requestId })
          return { text: requestId.endsWith(':synthesis') ? '整合结论：按工作模式输出完整方案。' : 'DeepSeek 回复：实现代码与方案说明。' }
        },
        cancelLocal() {},
      },
      gemini: {
        isAvailable: () => true,
        async call({ prompt }) {
          gemPrompts.push(prompt)
          return { text: 'Gemini 回复：界面设计与调研建议。' }
        },
        cancel() {},
      },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())
  const { run } = await runner.enqueueMessage({ groupId: g.id, text: '请设计一个页面并写出实现代码', override: { members: ['deepseek', 'gemini'] } })
  assert.equal(run.toneMode, 'work')
  await runner.waitIdle()
  assert.equal(store.getRun(g.id, run.id).status, 'done')
  assert.equal(dsPrompts.length, 2)
  assert.equal(gemPrompts.length, 1)
  const dsMember = dsPrompts.find(x => !x.requestId.endsWith(':synthesis')).prompt
  const synth = dsPrompts.find(x => x.requestId.endsWith(':synthesis')).prompt
  // DeepSeek member: compact [群聊设定] line carries role + verbatim deepseek.work persona text.
  assert.ok(dsMember.startsWith('[群聊设定 · 工作模式群] 分工：架构/编码/调试/评审（'))
  assert.ok(dsMember.includes(`语气：DeepSeek · 工作模式：${PERSONA_PROMPTS.dsWork}。规则：只答自己职责，不替他人发言，不泄密；长交付落盘 docs/reports/；需交接时末尾附单行 GROUP_HANDOFF。`))
  for (const other of [PERSONA_PROMPTS.dsCasual, PERSONA_PROMPTS.gemWork, PERSONA_PROMPTS.gemCasual]) assert.equal(dsMember.includes(other), false)
  assert.equal(dsMember.split(PERSONA_PROMPTS.dsWork).length - 1, 1)
  assert.ok(dsMember.includes('[共享记忆]\n') && dsMember.includes('交付规则') && dsMember.includes('共享事实'))
  assert.ok(dsMember.endsWith('\n\n请设计一个页面并写出实现代码'))
  assert.equal(dsMember.includes('INFERRED_NOT_HARD_RULE'), false)
  // Gemini member: verbatim gemini.work persona text.
  assert.ok(gemPrompts[0].includes(`语气：Gemini · 工作模式：${PERSONA_PROMPTS.gemWork}。规则：`))
  for (const other of [PERSONA_PROMPTS.dsWork, PERSONA_PROMPTS.gemCasual, PERSONA_PROMPTS.dsCasual]) assert.equal(gemPrompts[0].includes(other), false)
  assert.equal(gemPrompts[0].split(PERSONA_PROMPTS.gemWork).length - 1, 1)
  assert.ok(gemPrompts[0].includes('交付规则') && gemPrompts[0].includes('共享事实'))
  // Synthesis (template D): compact header + replies only; never persona/profile text.
  assert.ok(synth.startsWith('[群聊整合] 汇总本轮各成员观点'))
  assert.ok(synth.includes('- DeepSeek：DeepSeek 回复：实现代码与方案说明。'))
  assert.ok(synth.includes('- Gemini：Gemini 回复：界面设计与调研建议。'))
  for (const forbidden of [PERSONA_PROMPTS.dsWork, PERSONA_PROMPTS.dsCasual, PERSONA_PROMPTS.gemWork, PERSONA_PROMPTS.gemCasual, INJECTION_SPEC.priorityNote, '交付规则', '共享事实']) {
    assert.equal(synth.includes(forbidden), false, 'synthesis prompt must not carry persona/profile text: ' + forbidden)
  }
})

test('toneMode casual: first-use [群聊设定] uses casual persona; forced-work keywords/intranet switch to work persona; synthesis stays compact [群聊整合]', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '闲聊模式群', anchorSessionId: 'hub-tone-casual', cwd: dir })
  store.updateGroup(g.id, { toneMode: 'casual', synthesis: true, synthesisExecutor: 'deepseek' })
  store.saveManualMemory({ group_id: g.id, kind: 'rule', title: '交付规则', content: '交付文档默认中文', confidence: 'confirmed' })
  store.saveManualMemory({ group_id: g.id, kind: 'fact', title: '共享事实', content: '项目用 ESM 零依赖', pinned: true })
  store.saveManualMemory({ group_id: g.id, kind: 'habit', title: '推断习惯', content: 'INFERRED_NOT_HARD_RULE', confidence: 'inferred', auto: true, source: { origin: 'auto' } })
  let dsPrompts = []
  let gemPrompts = []
  let relayPrompts = []
  const runner = createGroupRunner({
    store, autoSeed: false,
    createHub: async () => ({ sessionId: 'clarify-tone-1' }),
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal({ prompt, requestId }) {
          dsPrompts.push({ prompt, requestId })
          return { text: requestId.endsWith(':synthesis') ? '整合结论：采用工作模式汇总。' : 'DeepSeek 回复：方案与实现。' }
        },
        cancelLocal() {},
      },
      gemini: {
        isAvailable: () => true,
        async call({ prompt }) {
          gemPrompts.push(prompt)
          return { text: 'Gemini 回复：设计建议。' }
        },
        cancel() {},
      },
      relay: {
        isAvailable: () => true,
        async callIntranet({ prompt }) {
          relayPrompts.push(prompt)
          return { text: '内网检查完成：服务正常。', channel: 'intranet', requestId: 'r-in-1' }
        },
        cancelIntranet() {},
      },
    },
  })
  t.after(() => runner.stop())
  const CASUAL_SENTENCE = '今天有点累，想摸会儿鱼，有什么轻松点的建议？别列清单'

  // 1) Plain casual small talk (both members via override, so synthesis also runs).
  const r1 = await runner.enqueueMessage({ groupId: g.id, text: CASUAL_SENTENCE, override: { members: ['deepseek', 'gemini'] } })
  assert.equal(r1.run.toneMode, 'casual')
  await runner.waitIdle()
  assert.equal(dsPrompts.length, 2, 'deepseek member + synthesis')
  assert.equal(gemPrompts.length, 1)
  const dsMember = dsPrompts.find(x => !x.requestId.endsWith(':synthesis')).prompt
  const synth = dsPrompts.find(x => x.requestId.endsWith(':synthesis')).prompt
  assert.ok(dsMember.includes(`语气：DeepSeek · 闲聊模式：${PERSONA_PROMPTS.dsCasual}。规则：`), 'DeepSeek local in casual → deepseek.casual')
  for (const other of [PERSONA_PROMPTS.dsWork, PERSONA_PROMPTS.gemWork, PERSONA_PROMPTS.gemCasual]) assert.equal(dsMember.includes(other), false)
  assert.ok(dsMember.endsWith('\n\n' + CASUAL_SENTENCE))
  assert.ok(dsMember.includes('交付规则') && dsMember.includes('共享事实'))
  assert.equal(dsMember.includes('INFERRED_NOT_HARD_RULE'), false)
  assert.ok(gemPrompts[0].includes(`语气：Gemini · 闲聊模式：${PERSONA_PROMPTS.gemCasual}。规则：`), 'Gemini in casual → gemini.casual')
  for (const other of [PERSONA_PROMPTS.gemWork, PERSONA_PROMPTS.dsWork, PERSONA_PROMPTS.dsCasual]) assert.equal(gemPrompts[0].includes(other), false)
  // Synthesis (template D): compact header only, never any persona text.
  assert.ok(synth.startsWith('[群聊整合] 汇总本轮各成员观点'))
  assert.ok(synth.includes('- DeepSeek：DeepSeek 回复：方案与实现。'))
  assert.ok(synth.includes('- Gemini：Gemini 回复：设计建议。'))
  for (const other of [PERSONA_PROMPTS.dsWork, PERSONA_PROMPTS.dsCasual, PERSONA_PROMPTS.gemWork, PERSONA_PROMPTS.gemCasual]) assert.equal(synth.includes(other), false)

  // 2) DeepSeek intranet channel ALWAYS work in a casual group (fingerprint changes: channel + work persona).
  relayPrompts = []
  await runner.enqueueMessage({ groupId: g.id, text: '只读检查内网测试服状态', override: { members: ['deepseek'], deepseekChannel: 'intranet' } })
  await runner.waitIdle()
  assert.equal(relayPrompts.length, 1)
  assert.ok(relayPrompts[0].includes(`语气：DeepSeek · 工作模式：${PERSONA_PROMPTS.dsWork}。规则：`), 'intranet channel → deepseek.work even when group casual')
  for (const other of [PERSONA_PROMPTS.dsCasual, PERSONA_PROMPTS.gemWork, PERSONA_PROMPTS.gemCasual]) assert.equal(relayPrompts[0].includes(other), false)

  // 3) Casual + conservative force-work keywords → members switch to work persona.
  //    First forced-work run injects the work persona; later ones keep the same
  //    work fingerprint (no casual persona leaks into their slim prompts).
  let firstForcedDs = ''
  let firstForcedGem = ''
  let forcedIdx = 0
  for (const kw of ['写代码', '对外文档', '评审', '正式报告', '发出去']) {
    dsPrompts = []
    gemPrompts = []
    const rr = await runner.enqueueMessage({ groupId: g.id, text: '这轮帮我处理：' + kw, override: { members: ['deepseek', 'gemini'] } })
    assert.equal(rr.run.toneMode, 'casual')
    assert.deepEqual(rr.run.called, ['deepseek', 'gemini'])
    await runner.waitIdle()
    const dsMemberP = dsPrompts.find(x => !x.requestId.endsWith(':synthesis')).prompt
    const gemP = gemPrompts[0]
    if (forcedIdx === 0) { firstForcedDs = dsMemberP; firstForcedGem = gemP }
    forcedIdx += 1
    assert.equal(dsMemberP.includes(PERSONA_PROMPTS.dsCasual), false, kw + ' → never casual persona')
    assert.equal(gemP.includes(PERSONA_PROMPTS.gemCasual), false, kw + ' → never casual persona')
    assert.ok(dsMemberP.endsWith('这轮帮我处理：' + kw))
  }
  assert.ok(firstForcedDs.includes(`语气：DeepSeek · 工作模式：${PERSONA_PROMPTS.dsWork}。规则：`), 'first forced-work switch injects deepseek work persona')
  assert.ok(firstForcedGem.includes(`语气：Gemini · 工作模式：${PERSONA_PROMPTS.gemWork}。规则：`), 'first forced-work switch injects gemini work persona')
  for (const other of [PERSONA_PROMPTS.dsCasual, PERSONA_PROMPTS.gemWork, PERSONA_PROMPTS.gemCasual]) assert.equal(firstForcedDs.includes(other), false)
  for (const other of [PERSONA_PROMPTS.dsWork, PERSONA_PROMPTS.gemCasual, PERSONA_PROMPTS.dsCasual]) assert.equal(firstForcedGem.includes(other), false)

  // 4) Group is still casual: a plain chat line switches back to the casual persona (fingerprint changed).
  dsPrompts = []
  gemPrompts = []
  await runner.enqueueMessage({ groupId: g.id, text: CASUAL_SENTENCE, override: { members: ['deepseek'] } })
  await runner.waitIdle()
  assert.equal(dsPrompts.length, 1)
  assert.ok(dsPrompts[0].prompt.includes(`语气：DeepSeek · 闲聊模式：${PERSONA_PROMPTS.dsCasual}。规则：`))
})

test('toneMode run snapshot: enqueue-time mode survives mid-queue group switches; new runs use the new mode; history/store never contain persona prompts', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '快照群', anchorSessionId: 'hub-tone-snap', cwd: dir })
  const prompts = []
  const releases = []
  let blockNext = false
  const runner = createGroupRunner({
    store, autoSeed: false,
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal({ prompt, requestId }) {
          prompts.push({ prompt, requestId })
          if (blockNext) {
            blockNext = false
            return await new Promise(resolve => releases.push(() => resolve({ text: '阻断任务执行完成。' })))
          }
          return { text: requestId.endsWith(':synthesis') ? '整合完成。' : '普通回复内容。' }
        },
        cancelLocal() {},
      },
      gemini: { isAvailable: () => false },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())
  const findPrompt = async (needle) => {
    for (let i = 0; i < 300; i++) {
      const hit = prompts.find(x => x.prompt.includes(needle))
      if (hit) return hit
      await new Promise(r => setTimeout(r, 10))
    }
    throw new Error('prompt not captured: ' + needle)
  }

  // (a) run enqueued while group is work, group switched to casual before it executes → prompt stays work (no casual persona).
  blockNext = true
  await runner.enqueueMessage({ groupId: g.id, text: 'BLOCK-A 先占住这个群', override: { members: ['deepseek'] } })
  const blockerA = await findPrompt('BLOCK-A')
  assert.ok(blockerA.prompt.includes(`语气：DeepSeek · 工作模式：${PERSONA_PROMPTS.dsWork}。规则：`), 'first work run injects the work persona')
  const queuedWork = await runner.enqueueMessage({ groupId: g.id, text: '排队任务甲', override: { members: ['deepseek'] } })
  assert.equal(queuedWork.run.toneMode, 'work')
  store.updateGroup(g.id, { toneMode: 'casual' })
  releases.shift()()
  await runner.waitIdle()
  const promptA = await findPrompt('排队任务甲')
  assert.equal(promptA.prompt, '排队任务甲', 'same work fingerprint as before: slim prompt is plain user text')
  assert.equal(promptA.prompt.includes(PERSONA_PROMPTS.dsCasual), false, 'snapshotted work run must not pick up the casual persona after a group switch')
  assert.equal(store.getRun(g.id, queuedWork.run.id).toneMode, 'work')
  assert.equal(store.getGroupMeta(g.id).toneMode, 'casual')

  // (b) run enqueued while casual, group switched back to work before it executes → prompt stays casual.
  blockNext = true
  const blockerB = await runner.enqueueMessage({ groupId: g.id, text: 'BLOCK-B 占住闲聊', override: { members: ['deepseek'] } })
  assert.equal(blockerB.run.toneMode, 'casual')
  const blockerBPrompt = await findPrompt('BLOCK-B')
  assert.ok(blockerBPrompt.prompt.includes(`语气：DeepSeek · 闲聊模式：${PERSONA_PROMPTS.dsCasual}。规则：`), 'tone switch to casual injects the casual persona')
  const queuedCasual = await runner.enqueueMessage({ groupId: g.id, text: '今天有点累，想摸会儿鱼，有什么轻松点的建议？别列清单', override: { members: ['deepseek'] } })
  assert.equal(queuedCasual.run.toneMode, 'casual')
  store.updateGroup(g.id, { toneMode: 'work' })
  releases.shift()()
  await runner.waitIdle()
  const promptB = await findPrompt('有什么轻松点的建议？别列清单')
  assert.equal(promptB.prompt, '今天有点累，想摸会儿鱼，有什么轻松点的建议？别列清单')
  assert.equal(promptB.prompt.includes(PERSONA_PROMPTS.dsWork), false, 'snapshotted casual run must not pick up the work persona after a group switch')
  assert.equal(store.getRun(g.id, queuedCasual.run.id).toneMode, 'casual')

  // (c) the next new run uses the group's current mode (work): fingerprint changed back to work → persona injected again.
  const newRun = await runner.enqueueMessage({ groupId: g.id, text: '新任务丙', override: { members: ['deepseek'] } })
  assert.equal(newRun.run.toneMode, 'work')
  await runner.waitIdle()
  const promptC = await findPrompt('新任务丙')
  assert.ok(promptC.prompt.includes(`语气：DeepSeek · 工作模式：${PERSONA_PROMPTS.dsWork}。规则：`))
  assert.equal(promptC.prompt.includes(PERSONA_PROMPTS.dsCasual), false)

  // History runs/messages keep their snapshot + original text; no persona prompt is stored anywhere.
  const oldRun = store.getRun(g.id, queuedWork.run.id)
  assert.equal(oldRun.toneMode, 'work')
  assert.equal(oldRun.text, '排队任务甲')
  assert.equal(store.getRun(g.id, queuedCasual.run.id).toneMode, 'casual')
  const detail = store.getGroupDetail(g.id)
  const texts = detail.messages.map(m => m.text)
  for (const t of ['BLOCK-A 先占住这个群', '排队任务甲', 'BLOCK-B 占住闲聊', '今天有点累，想摸会儿鱼，有什么轻松点的建议？别列清单', '新任务丙']) {
    assert.ok(texts.includes(t), 'original message text preserved: ' + t)
  }
  const detailRaw = JSON.stringify(detail)
  const memRaw = JSON.stringify(store.listMemories(g.id))
  for (const forbidden of [PERSONA_PROMPTS.dsWork, PERSONA_PROMPTS.dsCasual, PERSONA_PROMPTS.gemWork, PERSONA_PROMPTS.gemCasual, INJECTION_SPEC.priorityNote, TONE_TITLE]) {
    assert.equal(detailRaw.includes(forbidden), false, 'group detail/messages must not store persona prompt/tone section')
    assert.equal(memRaw.includes(forbidden), false, 'memories must not store persona prompt/tone section')
  }
  await store.flushAll()
  for (const file of ['groups-index.json', 'memories.json', path.join('groups', `${g.id}.json`)]) {
    const raw = fs.readFileSync(path.join(dir, file), 'utf8')
    for (const forbidden of [PERSONA_PROMPTS.dsWork, PERSONA_PROMPTS.dsCasual, PERSONA_PROMPTS.gemWork, PERSONA_PROMPTS.gemCasual, INJECTION_SPEC.priorityNote]) {
      assert.equal(raw.includes(forbidden), false, file + ' must not persist persona prompt')
    }
  }
})

test('static effort, intranet uncontrolled, applied:false record never fakes success', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '档位边界群', anchorSessionId: 'hub-effort-2', cwd: dir })
  const dsCalls = []
  const gemCalls = []
  const relayCalls = []
  let dsForceAppliedFalse = false
  const runner = createGroupRunner({
    store, autoSeed: false,
    createHub: async () => ({ sessionId: 'clarify-effort-2' }),
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal(args) {
          dsCalls.push(args)
          const eff = args.effort ?? null
          const synthesis = args.requestId.endsWith(':synthesis')
          if (dsForceAppliedFalse && !synthesis && eff) {
            return { text: 'DeepSeek 回复：降级仍完成。', effort: { requested: eff, applied: false, level: null, warning: '档位未生效，已按当前档位继续。' } }
          }
          return {
            text: synthesis ? '整合结果：完成。' : 'DeepSeek 回复：完成。',
            effort: eff ? { requested: eff, applied: true, level: eff } : null,
          }
        },
        cancelLocal() {},
      },
      gemini: {
        isAvailable: () => true,
        async call(args) {
          gemCalls.push(args)
          const eff = args.effort ?? null
          return { text: 'Gemini 回复：完成。', effort: eff ? { requested: eff, applied: true, level: eff, model: 'gemini-4-neon-' + eff } : null }
        },
        cancel() {},
      },
      relay: {
        isAvailable: () => true,
        async callIntranet(args) {
          relayCalls.push(args)
          return { text: '内网完成。', channel: 'intranet', requestId: 'ri-effort-1' }
        },
        cancelIntranet() {},
      },
    },
  })
  t.after(() => runner.stop())

  // 1) DeepSeek intranet channel: no effort passed to relay; member record uncontrolled; plan.intranet uncontrolled.
  const complexIntranet = '内网测试服架构重构、多文件迁移、并发性能排查部署评审'
  let r = await runner.enqueueMessage({ groupId: g.id, text: complexIntranet, override: { members: ['deepseek'], deepseekChannel: 'intranet' } })
  assert.equal(r.run.intranetNeeded, true)
  assert.deepEqual(r.run.called, ['ds_intranet'])
  assert.equal(r.run.channels.ds_intranet, 'intranet')
  await runner.waitIdle()
  assert.equal(relayCalls.length, 1)
  assert.equal('effort' in relayCalls[0], false, 'intranet relay must not receive any effort parameter')
  let stored = store.getRun(g.id, r.run.id)
  assert.equal(stored.status, 'done')
  assert.equal(stored.members[0].effort, 'uncontrolled')
  assert.equal(stored.members[0].effortRequested, null)
  assert.equal(stored.members[0].effortApplied, null)

  // 2) Adapter applied:false → run still done, member effort null (not faked), requested kept, controlled warning stored.
  dsForceAppliedFalse = true
  r = await runner.enqueueMessage({ groupId: g.id, text: '只回复「OK」', override: { members: ['deepseek'], effort: 'normal' } })
  await runner.waitIdle()
  stored = store.getRun(g.id, r.run.id)
  assert.equal(stored.status, 'done')
  const degraded = stored.members[0]
  assert.equal(degraded.status, 'done')
  assert.equal(degraded.effort, null, 'applied:false must not claim the planned effort as applied')
  assert.equal(degraded.effortRequested, 'low')
  assert.equal(degraded.effortApplied, false)
  assert.equal(degraded.effortWarning, '档位未生效，已按当前档位继续。')
  dsForceAppliedFalse = false

  for (const effort of ['high', 'low']) {
    await runner.enqueueMessage({ groupId: g.id, text: 'test', override: { members: ['deepseek'], effortOverride: effort } })
    await runner.waitIdle()
    assert.equal(dsCalls.at(-1).effort, effort)
  }
  // No max/xhigh anywhere in captured args, plans or stored runs.
  const raw = JSON.stringify({ dsCalls, gemCalls, relayCalls, runs: store.getGroupDetail(g.id).runs })
  assert.equal(raw.includes('xhigh'), false)
  assert.equal(raw.includes('"max"'), false)
})

test('slim default flow: synthesis OFF keeps local finalAnswerText + auto memory; on-demand synthesizeRun spends one extra call, is idempotent and validates', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '按需整合群', anchorSessionId: 'hub-ondemand', cwd: dir })
  store.updateGroup(g.id, { synthesisExecutor: 'deepseek' })
  const dsCalls = []
  const gemCalls = []
  const runner = createGroupRunner({
    store, autoSeed: false,
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal(args) {
          dsCalls.push(args)
          return { text: args.requestId.includes('synthesis') ? '按需整合结论：两位成员的回答已合并。' : 'DeepSeek 成员回答：实现思路。', effort: args.effort ? { requested: args.effort, applied: true, level: args.effort } : null }
        },
        cancelLocal() {},
      },
      gemini: {
        isAvailable: () => true,
        async call(args) { gemCalls.push(args); return { text: 'Gemini 成员回答：交互建议。' } },
        cancel() {},
      },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())

  const { run } = await runner.enqueueMessage({ groupId: g.id, text: '你好，给点建议', override: { members: ['deepseek', 'gemini'] } })
  await runner.waitIdle()
  let stored = store.getRun(g.id, run.id)
  assert.equal(stored.status, 'done')
  assert.equal(dsCalls.length, 1, 'only DeepSeek member call; no auto synthesis')
  assert.equal(gemCalls.length, 1)
  assert.equal(stored.synthesis && stored.synthesis.status === 'done', false)
  assert.ok(stored.finalAnswerText.includes('[DeepSeek]') && stored.finalAnswerText.includes('[Gemini]'))
  assert.ok(stored.memoryId, 'auto task memory saved from local joined fallback without an extra model call')
  assert.ok(store.listMemories(g.id).some(m => m.id === stored.memoryId && m.auto === true))

  // On-demand synthesis: exactly one extra DeepSeek call + one message, reuse the DeepSeek lock.
  const res = await runner.synthesizeRun({ groupId: g.id, runId: run.id })
  assert.equal(res.deduplicated, false)
  assert.equal(dsCalls.length, 2)
  assert.ok(dsCalls[1].requestId.endsWith(':synthesis:manual'), 'manual synthesis requestId carries the reserved ec-grp: group prefix')
  assert.equal(dsCalls[1].effort, null)
  stored = store.getRun(g.id, run.id)
  assert.equal(stored.synthesis.status, 'done')
  assert.equal(stored.synthesis.text, '按需整合结论：两位成员的回答已合并。')
  assert.equal(stored.finalAnswerText, '按需整合结论：两位成员的回答已合并。')
  const synthMsgs = store.getGroupDetail(g.id).messages.filter(m => m.roleName === 'DeepSeek·整合')
  assert.equal(synthMsgs.length, 1)
  assert.equal(synthMsgs[0].runId, run.id)

  // Idempotent: a second click returns the saved synthesis without another model call/message.
  const again = await runner.synthesizeRun({ groupId: g.id, runId: run.id })
  assert.equal(again.deduplicated, true)
  assert.equal(dsCalls.length, 2)
  assert.equal(store.getGroupDetail(g.id).messages.filter(m => m.roleName === 'DeepSeek·整合').length, 1)

  // Validation: single successful member run cannot be integrated.
  const solo = await runner.enqueueMessage({ groupId: g.id, text: '@DeepSeek 只问你' })
  await runner.waitIdle()
  await assert.rejects(() => runner.synthesizeRun({ groupId: g.id, runId: solo.run.id }), e => e.status === 409 && e.code === 'NOT_ENOUGH_RESULTS')
  await assert.rejects(() => runner.synthesizeRun({ groupId: g.id, runId: 'r-missing' }), e => e.status === 404 && e.code === 'RUN_NOT_FOUND')
})

test('manual synthesis holds the per-group lock, rejects concurrent synthesis, can be cancelled without cancelling the finished run, and resumes queued messages', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '按需整合锁群', anchorSessionId: 'hub-synth-lock', cwd: dir })
  store.updateGroup(g.id, { synthesisExecutor: 'deepseek' })
  let blockSynthesis = true
  let synthStartedResolve
  const synthStarted = new Promise((resolve) => { synthStartedResolve = resolve })
  let synthAborted = false
  const dsCalls = []
  const gemCalls = []
  const runner = createGroupRunner({
    store, autoSeed: false,
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal(args) {
          dsCalls.push(args)
          if (args.requestId.includes('synthesis')) {
            if (!blockSynthesis) return { text: '重试后的整合结果。', effort: args.effort ? { requested: args.effort, applied: true, level: args.effort } : null }
            return await new Promise((resolve, reject) => {
              synthStartedResolve()
              args.signal.addEventListener('abort', () => { synthAborted = true; reject(Object.assign(new Error('已取消。'), { name: 'AbortError' })) }, { once: true })
            })
          }
          return { text: 'DeepSeek 成员回答。' }
        },
        cancelLocal() {},
      },
      gemini: { isAvailable: () => true, async call() { gemCalls.push(1); return { text: 'Gemini 成员回答。' } }, cancel() {} },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())
  const run1 = (await runner.enqueueMessage({ groupId: g.id, text: '第一条', override: { members: ['deepseek', 'gemini'] } })).run
  await runner.waitIdle()
  assert.equal(store.getRun(g.id, run1.id).status, 'done')

  const synthPromise = runner.synthesizeRun({ groupId: g.id, runId: run1.id })
  await synthStarted
  assert.equal(runner.activeGroupCount(), 1, 'manual synthesis occupies a running slot')
  await assert.rejects(() => runner.synthesizeRun({ groupId: g.id, runId: run1.id }), e => e.status === 409 && e.code === 'GROUP_BUSY')

  // A new message during synthesis is queued (same hub must not run concurrently).
  const dsCallsBeforeQueue = dsCalls.length
  const queued = await runner.enqueueMessage({ groupId: g.id, text: '第二条', override: { members: ['deepseek'] } })
  assert.equal(queued.run.status, 'queued')
  assert.equal(dsCalls.length, dsCallsBeforeQueue, 'queued run must not start while synthesis holds the slot')

  // Cancel aborts only synthesis; the original finished run and its replies stay done.
  await runner.cancelGroupRun(g.id)
  const synthRes = await synthPromise
  assert.equal(synthAborted, true, 'cancelGroupRun aborts the synthesis signal')
  assert.equal(synthRes.cancelled, true)
  const afterCancel = store.getRun(g.id, run1.id)
  assert.equal(afterCancel.status, 'done')
  assert.equal(afterCancel.synthesis.status, 'cancelled')
  assert.equal(store.getGroupDetail(g.id).messages.filter(m => m.roleName === 'DeepSeek·整合').length, 0)

  // The queued message resumes and completes after the slot is released.
  await runner.waitIdle()
  assert.equal(store.getRun(g.id, queued.run.id).status, 'done')
  assert.equal(gemCalls.length, 1, 'queued DeepSeek-only run did not call Gemini again')

  // Synthesis can be retried later and finishes normally.
  blockSynthesis = false
  const retried = await runner.synthesizeRun({ groupId: g.id, runId: run1.id })
  assert.equal(retried.run.synthesis.status, 'done')
  assert.equal(retried.run.synthesis.text, '重试后的整合结果。')
  assert.equal(runner.activeGroupCount(), 0)
})


test('DM channels are isolated from group messages', async t => {
  const { buildMemberDeltaSection } = await import('../group-runner.js')
  const messages = ['dm:gemini','dm:codex',undefined].map(channelId => ({channelId, role:'member', memberId:channelId || 'gemini', text:channelId || 'visible'}))
  assert.equal(await buildMemberDeltaSection({messages,memberId:'deepseek'}), '- gemini：visible')
})

test('adapter effort matrix and normal manual handoff to Codex', async t => {
  const { resolveAdapterEffort } = await import('../group-runner.js')
  for (const [raw,expected] of [[null,[null,null,null]],['',[null,null,null]],['auto',[null,null,null]],
    ['normal',['low','medium','medium']],['low',['low','medium','low']],['medium',[null,'medium','medium']],['high',['high','high','high']]]) {
    assert.deepEqual(['deepseek','gemini','codex'].map(p => resolveAdapterEffort(p,raw)), expected)
  }
  const dir = makeTempDir()
  const store = createGroupStore(dir)
  const {id} = store.createGroup({name:'effort',anchorSessionId:'adapter',cwd:dir})
  const seen = []
  const runner = createGroupRunner({store,autoSeed:false,adapters:{
    deepseek:{isAvailable:()=>true,callLocal:async ({effort})=>{
      seen.push(effort)
      return {text:'完成\n<!-- GROUP_HANDOFF {"to":"codex","task":"复核","effort":"normal"} -->'}
    }},
    codex:{isAvailable:()=>true,call:async ({effort})=>{seen.push(effort);return {text:'已复核'}}},
  }})
  t.after(async()=>{runner.stop();await store.flushAll();fs.rmSync(dir,{recursive:true,force:true})})
  await runner.enqueueMessage({groupId:id,text:'@DeepSeek 开始'})
  await runner.waitIdle()
  const card = store.getGroupDetail(id).messages.find(m=>m.handoff)
  const child = await runner.triggerHandoff(id,card.id)
  await runner.waitIdle()
  assert.deepEqual(seen,[null,'medium'])
  assert.equal(store.getRun(id,child.childRunId).status,'done')
})
