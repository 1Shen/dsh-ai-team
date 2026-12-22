// v21 backend: effort enhancements (explicit override/handoff effort, report
// reference high), same-group parallel member-slot scheduling, activeRuns[],
// per-run cancel, and upgraded defaults (unlimited timeout, Gemini planner/
// synthesis executor).
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
  createGroupStore,
  defaultMembersTemplate,
  resolveRoute,
  DEFAULT_MEMBER_TIMEOUT_SEC,
  DEFAULT_SYNTHESIS_EXECUTOR,
} from '../group-store.js'
import { createGroupRunner, memberSlotsOfRun, parseGroupHandoffTail } from '../group-runner.js'
import { createGroupResource } from '../group-routes.js'
import { buildInboxItems } from '../group-inbox.js'
import { buildEffortPlan, classifyEffort, normalizeEffortChoice } from '../group-effort.js'

function makeTempDir(prefix = 'dsh-v21-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

async function waitUntil(fn, label = 'condition', ms = 3000) {
  const deadline = Date.now() + ms
  while (Date.now() < deadline) {
    try { if (fn()) return true } catch { /* retry */ }
    await new Promise(r => setTimeout(r, 5))
  }
  throw new Error('waitUntil timed out: ' + label)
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

function defaultDeepseekMember(overrides = {}) {
  return { id: 'deepseek', provider: 'deepseek', displayName: 'DeepSeek', defaultCall: true, defaultChannel: 'local', supportedChannels: ['local', 'intranet'], enabled: true, ...overrides }
}

// ---------------------------------------------------------------------------
// 1. Effort enhancements
// ---------------------------------------------------------------------------

test('v21 effort: explicit override/handoff locks level; report/design references auto-high; handoff effort validation & persistence', async (t) => {
  // normalizeEffortChoice
  assert.equal(normalizeEffortChoice('normal'), 'normal')
  assert.equal(normalizeEffortChoice(' HIGH '), 'high')
  assert.equal(normalizeEffortChoice('Normal'), 'normal')
  assert.equal(normalizeEffortChoice('max'), null)
  assert.equal(normalizeEffortChoice('xhigh'), null)
  assert.equal(normalizeEffortChoice(''), null)
  assert.equal(normalizeEffortChoice(null), null)
  assert.equal(normalizeEffortChoice(123), null)

  // Report/design references and hand-off phrases raise to high with the dedicated reason.
  const refTexts = [
    '按 docs/reports/2026-spec.md 实现功能',
    '看看 docs/reports/ 里的记录',
    '参考 README.md 完成',
    'docs\\reports\\a.md 里的约定',
    '按报告继续',
    '按方案执行',
    '参考报告',
    '接手实现',
  ]
  for (const text of refTexts) {
    const r = classifyEffort(text)
    assert.equal(r.level, 'high', 'should be high: ' + text)
    assert.ok(r.reasons.includes('引用设计/报告文件'), 'reason for: ' + text + ' -> ' + JSON.stringify(r.reasons))
  }
  // Quoted literal segments are stripped before the scan -> stay low.
  for (const text of ['只回复「docs/reports/a.md 参考报告」', '只回复 "README.md 按报告"', "只回复 '接手实现'"]) {
    const r = classifyEffort(text)
    assert.equal(r.level, 'low', 'quoted refs must not raise effort: ' + text)
    assert.deepEqual(r.reasons, [])
  }
  assert.equal(classifyEffort('随便聊聊今天的安排').level, 'low')

  // buildEffortPlan explicitEffort locks the level even for an otherwise normal task.
  const ph = buildEffortPlan({ autoEffort: true, taskText: '随便聊聊', called: ['deepseek'], explicitEffort: ' HIGH ' })
  assert.deepEqual(Object.keys(ph.byMember), ['deepseek'])
  assert.deepEqual(ph, { effortMode: 'sticky', byMember: ph.byMember,
    autoEffort: true, level: 'high', reasons: ['交接/显式指定高档位'],
    deepseek: 'high', gemini: 'high', codex: 'high', synthesis: 'high', intranet: 'uncontrolled',
  })
  const pn = buildEffortPlan({ autoEffort: true, taskText: '请做详细设计并迁移多文件架构', called: ['deepseek', 'gemini'], synthesisExpected: true, explicitEffort: 'Normal' })
  assert.deepEqual(Object.keys(pn.byMember), ['deepseek', 'gemini'])
  assert.deepEqual(pn, { effortMode: 'sticky', byMember: pn.byMember,
    autoEffort: true, level: 'low', reasons: ['交接/显式指定常规档位'],
    deepseek: 'low', gemini: 'medium', codex: 'low', synthesis: 'high', intranet: 'uncontrolled',
  })
  // Invalid explicit value is ignored -> normal classification.
  const pinvalid = buildEffortPlan({ autoEffort: true, taskText: '随便聊聊', called: ['deepseek'], explicitEffort: 'max' })
  assert.equal(pinvalid.level, 'low')
  assert.deepEqual(pinvalid.reasons, [])
  // autoEffort=false keeps every channel null even with explicit high.
  const poff = buildEffortPlan({ autoEffort: false, taskText: '随便聊聊', called: ['deepseek'], explicitEffort: 'high' })
  assert.equal(poff.autoEffort, false)
  assert.equal(poff.deepseek, null)
  assert.equal(poff.gemini, null)
  assert.equal(poff.synthesis, null)

  // resolveRoute override.effort validation/normalization.
  const group = { autoCall: true, members: defaultMembersTemplate(), intranetKeywords: [] }
  assert.equal(resolveRoute(group, 'x', { members: ['deepseek'], effort: 'high' }).explicitEffort, 'high')
  assert.equal(resolveRoute(group, 'x', { members: ['deepseek'], effort: ' Normal ' }).explicitEffort, 'normal')
  for (const ignored of ['', null, undefined]) {
    const r = resolveRoute(group, 'x', { members: ['deepseek'], effort: ignored })
    assert.equal(r.error, undefined)
    assert.equal('explicitEffort' in r, false)
  }
  for (const bad of ['max', 'xhigh', 'turbo', 123, {}, []]) {
    assert.equal(resolveRoute(group, 'x', { members: ['deepseek'], effort: bad }).error, 'INVALID_OVERRIDE', 'bad effort: ' + JSON.stringify(bad))
  }

  // parseGroupHandoffTail optional effort: case/whitespace tolerant, invalid ignored, never invalidates handoff.
  const hg = { members: [{ id: 'deepseek', enabled: true }, { id: 'gemini', enabled: true }] }
  const tail = (obj) => '\n<!-- GROUP_HANDOFF ' + JSON.stringify(obj) + ' -->'
  let r = parseGroupHandoffTail('正文' + tail({ to: 'gemini', task: '复核', report: 'docs/reports/r.md', effort: ' High ' }), { group: hg, memberId: 'deepseek' })
  assert.equal(r.text, '正文')
  assert.deepEqual(r.handoff, { to: 'gemini', task: '复核', report: 'docs/reports/r.md', effort: 'high' })
  r = parseGroupHandoffTail('正文' + tail({ to: 'gemini', task: '复核', effort: 'normal' }), { group: hg, memberId: 'deepseek' })
  assert.deepEqual(r.handoff, { to: 'gemini', task: '复核', effort: 'normal' })
  for (const bad of ['max', 'xhigh', 123, {}, 'turbo']) {
    r = parseGroupHandoffTail('正文' + tail({ to: 'gemini', task: '复核', effort: bad }), { group: hg, memberId: 'deepseek' })
    assert.equal(r.matched, true)
    assert.deepEqual(r.handoff, { to: 'gemini', task: '复核' }, 'invalid effort ignored: ' + JSON.stringify(bad))
  }
  r = parseGroupHandoffTail('正文' + tail({ to: 'gemini', task: '复核' }), { group: hg, memberId: 'deepseek' })
  assert.deepEqual(r.handoff, { to: 'gemini', task: '复核' })
  r = parseGroupHandoffTail('正文' + tail({ to: 'ghost', task: '复核', effort: 'high' }), { group: hg, memberId: 'deepseek' })
  assert.equal(r.handoff, null, 'invalid target still invalidates the whole handoff')
  assert.equal(r.text, '正文')

  // Persisted message.handoff keeps a valid effort and drops invalid ones.
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '交接档位群', anchorSessionId: 'S-eff', cwd: dir })
  const m1 = store.appendMessage(g.id, { role: 'member', memberId: 'deepseek', text: 'x', handoff: { to: 'gemini', task: '复核', report: 'docs/reports/r.md', effort: 'HIGH' } })
  assert.deepEqual(m1.handoff, { to: 'gemini', task: '复核', report: 'docs/reports/r.md', effort: 'high' })
  const m2 = store.appendMessage(g.id, { role: 'member', memberId: 'deepseek', text: 'y', handoff: { to: 'gemini', task: '复核', effort: 'max' } })
  assert.deepEqual(m2.handoff, { to: 'gemini', task: '复核' })
})

test('v21 effort: runner enqueue apply override.effort (high/normal/invalid), autoEffort=false keeps nulls, route passes override through', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '显式档位群', anchorSessionId: 'S-explicit', cwd: dir })
  const dsCalls = []
  const gemCalls = []
  const runner = createGroupRunner({
    store, autoSeed: false,
    adapters: {
      deepseek: { isAvailable: () => true, async callLocal(args) { dsCalls.push(args); return { text: 'DS 回复', effort: args.effort ? { requested: args.effort, applied: true, level: args.effort } : null } }, cancelLocal() {} },
      gemini: { isAvailable: () => true, async call(args) { gemCalls.push(args); return { text: 'Gemini 回复', effort: args.effort ? { requested: args.effort, applied: true, level: args.effort } : null } }, cancel() {} },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())

  const rHigh = (await runner.enqueueMessage({ groupId: g.id, text: '简单任务', override: { members: ['deepseek'], effort: 'high' } })).run
  assert.equal(rHigh.effortPlan.level, 'high')
  assert.deepEqual(rHigh.effortPlan.reasons, ['交接/显式指定高档位'])
  assert.equal(rHigh.effortPlan.deepseek, 'high')
  await runner.waitIdle()
  assert.equal(dsCalls[0].effort, 'high')

  // Complex task text is overridden down to normal via explicitEffort.
  const rNormal = (await runner.enqueueMessage({ groupId: g.id, text: '请做详细设计并迁移多文件架构', override: { members: ['deepseek', 'gemini'], effort: 'normal' } })).run
  assert.equal(rNormal.effortPlan.level, 'low')
  assert.deepEqual(rNormal.effortPlan.reasons, ['交接/显式指定常规档位'])
  await runner.waitIdle()
  assert.equal(dsCalls[dsCalls.length - 1].effort, 'high')
  assert.equal(rNormal.effortPlan.byMember.deepseek.sticky, true)
  assert.equal(gemCalls[gemCalls.length - 1].effort, 'medium')

  // Invalid override effort -> 400 INVALID_OVERRIDE.
  await assert.rejects(
    () => runner.enqueueMessage({ groupId: g.id, text: 'x', override: { members: ['deepseek'], effort: 'max' } }),
    e => e.status === 400 && e.code === 'INVALID_OVERRIDE',
  )

  // autoEffort=false: explicit high is ignored and every channel stays null.
  store.updateGroup(g.id, { autoEffort: false })
  const rOff = (await runner.enqueueMessage({ groupId: g.id, text: '简单任务', override: { members: ['deepseek'], effort: 'high' } })).run
  assert.equal(rOff.effortPlan.autoEffort, false)
  assert.equal(rOff.effortPlan.deepseek, null)
  assert.equal(rOff.effortPlan.gemini, null)
  assert.equal(rOff.effortPlan.synthesis, null)
  await runner.waitIdle()
  assert.equal(dsCalls[dsCalls.length - 1].effort, null)
  store.updateGroup(g.id, { autoEffort: true })

  // Route POST /api/group/send forwards override.effort and validates invalid values.
  const resource = createGroupResource({ store, runner, server: { getPort: () => 18080, getProtocol: () => 'http:' } })
  const headers = { origin: 'http://127.0.0.1:18080', 'x-dsh-employee-center': '1' }
  const res = await resource(makeReq('POST', '/agy-panel/api/group/send', { headers, body: { group_id: g.id, text: '路由显式档位', override: { members: ['deepseek'], effort: 'high' } } }))
  assert.equal(res.status, 200)
  const sent = (await res.json()).run
  assert.equal(sent.effortPlan.level, 'high')
  assert.deepEqual(sent.effortPlan.reasons, ['交接/显式指定高档位'])
  await runner.waitIdle()
  const bad = await resource(makeReq('POST', '/agy-panel/api/group/send', { headers, body: { group_id: g.id, text: 'x', override: { members: ['deepseek'], effort: 'xhigh' } } }))
  assert.equal(bad.status, 400)
  assert.equal((await bad.json()).code, 'INVALID_OVERRIDE')
})

// ---------------------------------------------------------------------------
// 2. Parallel scheduling by member slot
// ---------------------------------------------------------------------------

test('v21 memberSlotsOfRun: local/intranet DeepSeek, Gemini agy/gemini-app, called+channels fallback', () => {
  assert.deepEqual([...memberSlotsOfRun({ members: [{ memberId: 'deepseek', channel: 'local' }] })], ['deepseek:local'])
  assert.deepEqual([...memberSlotsOfRun({ members: [{ memberId: 'deepseek', channel: 'intranet' }] })], ['deepseek:intranet'])
  assert.deepEqual([...memberSlotsOfRun({ members: [{ memberId: 'gemini', channel: 'agy' }] })], ['gemini:agy'])
  assert.deepEqual([...memberSlotsOfRun({ members: [{ memberId: 'gemini', channel: 'gemini-app' }] })], ['gemini:agy'])
  assert.deepEqual([...memberSlotsOfRun({ members: [{ memberId: 'deepseek', channel: 'local' }, { memberId: 'gemini', channel: 'agy' }] })].sort(), ['deepseek:local', 'gemini:agy'])
  assert.deepEqual([...memberSlotsOfRun({ called: ['deepseek'], channels: { deepseek: 'intranet' } })], ['deepseek:intranet'])
  assert.deepEqual([...memberSlotsOfRun({ called: ['ds-2'], channels: { 'ds-2': 'local' } })], ['deepseek:local'])
  assert.deepEqual([...memberSlotsOfRun({ called: ['gem-2'], channels: { 'gem-2': 'agy' } })], ['gemini:agy'])
  assert.equal(memberSlotsOfRun({ members: [] }).size, 0)
})

test('v21 same-group parallel: disjoint slots run together, overlapping slots queue, pump starts newly free slots, activeRuns[] snapshot', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '并行群', anchorSessionId: 'S-par', cwd: dir })
  store.updateGroup(g.id, { synthesis: false })
  const startedDs = []
  const startedGem = []
  const gates = new Map()
  let live = 0
  let maxLive = 0
  const hold = (key, signal, text) => new Promise((resolve, reject) => {
    live += 1
    maxLive = Math.max(maxLive, live)
    gates.set(key, () => { live -= 1; resolve({ text }) })
    signal?.addEventListener('abort', () => { live -= 1; reject(Object.assign(new Error('aborted'), { name: 'AbortError' })) }, { once: true })
  })
  const runner = createGroupRunner({
    store, autoSeed: false,
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal({ requestId, signal }) { startedDs.push(requestId); return await hold(requestId, signal, 'DS DONE') },
        cancelLocal() {},
      },
      gemini: {
        isAvailable: () => true,
        async call({ prompt, signal }) {
          const key = ['TASK-GEM-B', 'TASK-GEM-D'].find(k => prompt.includes(k)) || 'GEM'
          startedGem.push(key)
          return await hold(key, signal, 'GEM DONE')
        },
        cancel() {},
      },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())

  // A (DeepSeek local) starts and holds deepseek:local.
  const A = (await runner.enqueueMessage({ groupId: g.id, text: 'TASK-DS-A', override: { members: ['deepseek'] } })).run
  await waitUntil(() => startedDs.length === 1, 'A started')
  assert.equal(store.getRun(g.id, A.id).status, 'running')
  // B (Gemini) has a disjoint slot -> starts immediately in parallel.
  const B = (await runner.enqueueMessage({ groupId: g.id, text: 'TASK-GEM-B', override: { members: ['gemini'] } })).run
  await waitUntil(() => startedGem.includes('TASK-GEM-B'), 'B started')
  assert.equal(store.getRun(g.id, B.id).status, 'running', 'disjoint Gemini run runs in parallel with DeepSeek')
  assert.deepEqual(store.getGroupQueueState(g.id).activeRunIds, [A.id, B.id])
  assert.equal(store.getGroupQueueState(g.id).activeRunId, A.id, 'legacy activeRunId = activeRunIds[0]')
  let detail = store.getGroupDetail(g.id)
  assert.deepEqual(detail.activeRuns.map(r => r.id), [A.id, B.id], 'activeRuns sorted by creation time')
  assert.deepEqual(detail.activeRunIds, [A.id, B.id], 'activeRunIds exposed on group detail for frontend triggers')
  assert.equal(detail.activeRun.id, A.id, 'legacy activeRun = activeRuns[0]')
  assert.equal(detail.activeRunStatus, 'running')
  assert.equal(store.getGroupMeta(g.id).activeRunStatus, 'running')
  // C (DeepSeek local) overlaps A -> queued. D (Gemini) overlaps B -> queued.
  const C = (await runner.enqueueMessage({ groupId: g.id, text: 'TASK-DS-C', override: { members: ['deepseek'] } })).run
  assert.equal(C.status, 'queued')
  const D = (await runner.enqueueMessage({ groupId: g.id, text: 'TASK-GEM-D', override: { members: ['gemini'] } })).run
  assert.equal(D.status, 'queued')
  assert.deepEqual(store.getGroupQueueState(g.id).pendingQueue, [C.id, D.id])
  assert.equal(startedDs.length, 1)
  assert.equal(startedGem.filter(k => k === 'TASK-GEM-D').length, 0)

  // Release A -> C starts; D stays queued behind B.
  gates.get(startedDs[0])()
  await waitUntil(() => startedDs.length === 2, 'C started after A')
  await waitUntil(() => store.getRun(g.id, A.id).status === 'done', 'A done')
  assert.equal(store.getRun(g.id, C.id).status, 'running')
  assert.equal(store.getRun(g.id, D.id).status, 'queued')
  assert.deepEqual(store.getGroupQueueState(g.id).activeRunIds, [B.id, C.id])

  // Release B -> D starts while C still runs; activeRunIds [C, D].
  gates.get('TASK-GEM-B')()
  await waitUntil(() => startedGem.includes('TASK-GEM-D'), 'D started after B')
  await waitUntil(() => store.getRun(g.id, B.id).status === 'done', 'B done')
  assert.equal(store.getRun(g.id, C.id).status, 'running')
  assert.equal(store.getRun(g.id, D.id).status, 'running')
  assert.deepEqual(store.getGroupQueueState(g.id).activeRunIds, [C.id, D.id])

  // Release C and D -> everything drains.
  gates.get(startedDs[1])()
  gates.get('TASK-GEM-D')()
  await runner.waitIdle()
  for (const id of [A.id, B.id, C.id, D.id]) assert.equal(store.getRun(g.id, id).status, 'done')
  assert.deepEqual(store.getGroupQueueState(g.id).activeRunIds, [])
  assert.equal(store.getGroupQueueState(g.id).activeRunId, null)
  assert.equal(store.getGroupMeta(g.id).activeRunStatus, null)
  detail = store.getGroupDetail(g.id)
  assert.deepEqual(detail.activeRuns, [])
  assert.equal(detail.activeRun, null)
  assert.equal(maxLive, 2, 'no more than two disjoint-slot runs executed at once in this scenario')
})

test('v21 global concurrency default is 4; explicit maxGlobalConcurrent still honored', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const gates = []
  let live = 0
  let maxLive = 0
  const runner = createGroupRunner({
    store, autoSeed: false,
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal({ signal }) {
          live += 1
          maxLive = Math.max(maxLive, live)
          return await new Promise((resolve, reject) => {
            gates.push(() => { live -= 1; resolve({ text: 'ok' }) })
            signal?.addEventListener('abort', () => { live -= 1; reject(Object.assign(new Error('aborted'), { name: 'AbortError' })) }, { once: true })
          })
        },
        cancelLocal() {},
      },
      gemini: { isAvailable: () => false },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())
  const groups = []
  const runs = []
  for (let i = 0; i < 5; i++) {
    const g = store.createGroup({ name: '并发组' + i, anchorSessionId: 'S-conc-' + i, cwd: dir })
    groups.push(g)
    runs.push((await runner.enqueueMessage({ groupId: g.id, text: '任务' + i, override: { members: ['deepseek'] } })).run)
  }
  await waitUntil(() => gates.length === 4, 'four runs started')
  assert.equal(maxLive, 4)
  assert.equal(store.getRun(groups[4].id, runs[4].id).status, 'queued', '5th run waits beyond the default cap of 4')
  assert.equal(store.getGroupMeta(groups[4].id).activeRunStatus, 'queued')
  gates.shift()()
  await waitUntil(() => gates.length === 4 && store.getRun(groups[4].id, runs[4].id).status === 'running', '5th run starts after release')
  while (gates.length) { const fn = gates.shift(); fn() }
  await waitUntil(() => store.getRun(groups[4].id, runs[4].id).status === 'done', 'all done')
  await waitUntil(() => store.getGroupMeta(groups[4].id).activeRunStatus === null, 'status cleared')
  await waitUntil(() => runner.activeGroupCount() === 0, 'active count zero')
})

test('v21 manual synthesis occupies only the executor slot: unrelated run stays parallel, pending scan skips blocked head, executor-slot conflict is 409 GROUP_BUSY', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '整合槽位群', anchorSessionId: 'S-synth-slot', cwd: dir })
  store.updateGroup(g.id, { synthesisExecutor: 'deepseek' })

  let releaseSynth = null
  const synthStarted = { value: false }
  const gemGates = new Map()
  const dsGates = new Map()
  let dsHold = false
  const dsCalls = []
  const gemCalls = []
  const runner = createGroupRunner({
    store, autoSeed: false,
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal(args) {
          dsCalls.push(args)
          if (args.requestId.endsWith(':synthesis:manual')) {
            synthStarted.value = true
            return await new Promise((resolve) => { releaseSynth = () => resolve({ text: '手动整合完成' }) })
          }
          if (dsHold) {
            return await new Promise((resolve) => { dsGates.set(args.requestId, () => resolve({ text: 'DS member' })) })
          }
          return { text: 'DS member' }
        },
        cancelLocal() {},
      },
      gemini: {
        isAvailable: () => true,
        async call(args) {
          gemCalls.push(args)
          if (args.prompt.startsWith('[群聊整合]')) return { text: 'GEMINI SYNTH' }
          const key = args.prompt.includes('TASK-GEM-G') ? 'G' : 'QUICK'
          if (key === 'G') return await new Promise((resolve) => { gemGates.set('G', () => resolve({ text: 'GEM member' })) })
          return { text: 'GEM member quick' }
        },
        cancel() {},
      },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())

  // Finished run F (both members quick).
  const F = (await runner.enqueueMessage({ groupId: g.id, text: '先做一轮', override: { members: ['deepseek', 'gemini'] } })).run
  await runner.waitIdle()
  assert.equal(store.getRun(g.id, F.id).status, 'done')

  // Start manual synthesis with DeepSeek executor -> occupies deepseek:local.
  const synthPromise = runner.synthesizeRun({ groupId: g.id, runId: F.id })
  await waitUntil(() => synthStarted.value && typeof releaseSynth === 'function', 'manual synthesis started')
  assert.equal(runner.activeGroupCount(), 1)

  // G (Gemini) is unrelated to the executor slot -> runs in parallel with synthesis.
  const G = (await runner.enqueueMessage({ groupId: g.id, text: 'TASK-GEM-G', override: { members: ['gemini'] } })).run
  await waitUntil(() => gemGates.has('G'), 'G started in parallel with synthesis')
  assert.equal(store.getRun(g.id, G.id).status, 'running')

  // B (DeepSeek) overlaps synthesis -> queued. D (Gemini) overlaps G -> queued.
  const B = (await runner.enqueueMessage({ groupId: g.id, text: 'TASK-DS-B', override: { members: ['deepseek'] } })).run
  assert.equal(B.status, 'queued')
  const D = (await runner.enqueueMessage({ groupId: g.id, text: 'TASK-GEM-D', override: { members: ['gemini'] } })).run
  assert.equal(D.status, 'queued')
  assert.deepEqual(store.getGroupQueueState(g.id).pendingQueue, [B.id, D.id])

  // Busy on the executor's slot -> 409 GROUP_BUSY. Switching to Gemini while G runs is also busy.
  await assert.rejects(() => runner.synthesizeRun({ groupId: g.id, runId: F.id }), e => e.status === 409 && e.code === 'GROUP_BUSY')
  store.updateGroup(g.id, { synthesisExecutor: 'gemini' })
  await assert.rejects(() => runner.synthesizeRun({ groupId: g.id, runId: F.id }), e => e.status === 409 && e.code === 'GROUP_BUSY', 'Gemini slot is held by G')
  store.updateGroup(g.id, { synthesisExecutor: 'deepseek' })

  // Release G: pump scans pending [B, D]; B is still blocked by synthesis, so D starts (no strict head blocking).
  gemGates.get('G')()
  await waitUntil(() => store.getRun(g.id, G.id).status === 'done', 'G done')
  await waitUntil(() => store.getRun(g.id, D.id).status === 'done', 'D skipped blocked head B and finished')
  assert.equal(store.getRun(g.id, B.id).status, 'queued', 'B remains queued while synthesis holds deepseek:local')
  assert.equal(store.getRun(g.id, F.id).synthesis.status, 'running', 'synthesis still running while D ran')

  // Release synthesis -> B starts and completes.
  releaseSynth()
  const synth = await synthPromise
  assert.equal(synth.run.synthesis.status, 'done')
  assert.equal(synth.run.synthesis.text, '手动整合完成')
  await waitUntil(() => store.getRun(g.id, B.id).status === 'done', 'B done after synthesis releases its slot')
  await runner.waitIdle()
  assert.deepEqual(store.getGroupQueueState(g.id).activeRunIds, [])
  assert.equal(store.getGroupMeta(g.id).activeRunStatus, null)

  // Symmetric: manual synthesis with Gemini executor runs while a DeepSeek-only run is executing.
  const g2 = store.createGroup({ name: '整合槽位群2', anchorSessionId: 'S-synth-slot-2', cwd: dir })
  store.updateGroup(g2.id, { synthesisExecutor: 'gemini' })
  dsHold = false
  const F2 = (await runner.enqueueMessage({ groupId: g2.id, text: '先做一轮2', override: { members: ['deepseek', 'gemini'] } })).run
  await runner.waitIdle()
  dsHold = true
  const H = (await runner.enqueueMessage({ groupId: g2.id, text: 'TASK-DS-H', override: { members: ['deepseek'] } })).run
  await waitUntil(() => dsGates.has(`ec-grp:${H.id}:deepseek`), 'H started')
  const gemSynth = await runner.synthesizeRun({ groupId: g2.id, runId: F2.id })
  assert.equal(gemSynth.run.synthesis.status, 'done')
  assert.equal(gemSynth.run.synthesis.executor, 'gemini')
  assert.equal(store.getRun(g2.id, H.id).status, 'running', 'unrelated DeepSeek run keeps running during Gemini synthesis')
  dsGates.get(`ec-grp:${H.id}:deepseek`)()
  await runner.waitIdle()
  assert.equal(store.getRun(g2.id, H.id).status, 'done')
})

// ---------------------------------------------------------------------------
// 3. Cancel (per-run / global), multi-active inbox, store compatibility
// ---------------------------------------------------------------------------

test('v21 cancel: run_id cancels only that run/queued run; no run_id cancels all active runs and clears pendingQueue; route passes run_id', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '取消群', anchorSessionId: 'S-cancel', cwd: dir })
  store.updateGroup(g.id, { synthesis: false })
  const dsGates = new Map()
  const gemGates = new Map()
  let abortedDs = 0
  let abortedGem = 0
  const runner = createGroupRunner({
    store, autoSeed: false,
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal({ requestId, signal }) {
          return await new Promise((resolve, reject) => {
            dsGates.set(requestId, () => resolve({ text: 'DS done' }))
            signal?.addEventListener('abort', () => { abortedDs += 1; reject(Object.assign(new Error('aborted'), { name: 'AbortError' })) }, { once: true })
          })
        },
        cancelLocal() {},
      },
      gemini: {
        isAvailable: () => true,
        async call({ prompt, signal }) {
          const key = prompt.includes('TASK-GEM-B') ? 'B' : 'G'
          return await new Promise((resolve, reject) => {
            gemGates.set(key, () => resolve({ text: 'GEM done' }))
            signal?.addEventListener('abort', () => { abortedGem += 1; reject(Object.assign(new Error('aborted'), { name: 'AbortError' })) }, { once: true })
          })
        },
        cancel() {},
      },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())

  // Two parallel active runs A (DeepSeek) and B (Gemini).
  const A = (await runner.enqueueMessage({ groupId: g.id, text: 'TASK-DS-A', override: { members: ['deepseek'] } })).run
  const B = (await runner.enqueueMessage({ groupId: g.id, text: 'TASK-GEM-B', override: { members: ['gemini'] } })).run
  await waitUntil(() => dsGates.size === 1 && gemGates.has('B'), 'A and B running')
  assert.deepEqual(store.getGroupQueueState(g.id).activeRunIds, [A.id, B.id])

  // Multi-active inbox projection sees both runs' waiting members.
  store.updateRun(g.id, A.id, (r) => { r.members[0].status = 'needs_user'; r.members[0].waitReason = '等待审批'; return r })
  store.updateRun(g.id, B.id, (r) => { r.members[0].status = 'needs_handoff'; r.members[0].waitReason = '等待 Gemini App 接续'; r.handoff = { state: 'waiting', memberId: 'gemini' }; return r })
  const inbox = buildInboxItems({ store, runner: { getActiveCodes: () => [], hasCode: () => false } })
  assert.ok(inbox.some(it => it.type === 'deepseek_needs_user' && it.runId === A.id), 'inbox projects first active run')
  assert.ok(inbox.some(it => it.type === 'gemini_handoff' && it.runId === B.id), 'inbox projects second active run in parallel')
  // Restore member statuses so cancel notice logic treats them as active.
  store.updateRun(g.id, A.id, (r) => { r.members[0].status = 'running'; return r })
  store.updateRun(g.id, B.id, (r) => { r.members[0].status = 'running'; return r })

  // Cancel only A by run_id: B must keep running, activeRunIds keeps B.
  const ca = await runner.cancelGroupRun(g.id, A.id)
  assert.equal(ca.run.status, 'cancelled')
  assert.equal(abortedDs, 1)
  await waitUntil(() => !store.getGroupQueueState(g.id).activeRunIds.includes(A.id), 'A removed from active ids')
  assert.equal(store.getRun(g.id, A.id).status, 'cancelled')
  assert.equal(store.getRun(g.id, B.id).status, 'running', 'B unaffected by cancelling A')
  assert.equal(abortedGem, 0)
  assert.deepEqual(store.getGroupQueueState(g.id).activeRunIds, [B.id])
  assert.equal(store.getGroupMeta(g.id).activeRunStatus, 'running')
  // Cancelling terminal A again is an idempotent no-op.
  const ca2 = await runner.cancelGroupRun(g.id, A.id)
  assert.equal(ca2.run.status, 'cancelled')
  assert.equal(abortedDs, 1)
  await assert.rejects(() => runner.cancelGroupRun(g.id, 'r-missing'), e => e.status === 404 && e.code === 'RUN_NOT_FOUND')

  // New DeepSeek run C starts now that A freed the slot; D queues behind C; cancel D by run_id only removes D.
  const C = (await runner.enqueueMessage({ groupId: g.id, text: 'TASK-DS-C', override: { members: ['deepseek'] } })).run
  await waitUntil(() => dsGates.has(`ec-grp:${C.id}:deepseek`), 'C started')
  const D = (await runner.enqueueMessage({ groupId: g.id, text: 'TASK-DS-D', override: { members: ['deepseek'] } })).run
  assert.equal(D.status, 'queued')
  const cd = await runner.cancelGroupRun(g.id, D.id)
  assert.equal(cd.run.status, 'cancelled')
  assert.equal(store.getRun(g.id, D.id).status, 'cancelled')
  assert.deepEqual(store.getGroupQueueState(g.id).pendingQueue, [])
  assert.equal(store.getRun(g.id, C.id).status, 'running')
  assert.equal(store.getRun(g.id, B.id).status, 'running')

  // Enqueue E (queued behind C) then global cancel (no run_id): all active runs cancelled AND pendingQueue cleared/cancelled.
  const E = (await runner.enqueueMessage({ groupId: g.id, text: 'TASK-DS-E', override: { members: ['deepseek'] } })).run
  assert.equal(E.status, 'queued')
  const all = await runner.cancelGroupRun(g.id)
  assert.equal(all.run.status, 'cancelled')
  for (const id of [B.id, C.id, E.id]) assert.equal(store.getRun(g.id, id).status, 'cancelled', 'cancelled run: ' + id)
  assert.ok(abortedGem >= 1)
  assert.ok(abortedDs >= 2)
  await waitUntil(() => store.getGroupQueueState(g.id).activeRunIds.length === 0, 'active ids cleared')
  assert.deepEqual(store.getGroupQueueState(g.id).pendingQueue, [])
  assert.equal(store.getGroupQueueState(g.id).activeRunId, null)
  await waitUntil(() => store.getGroupMeta(g.id).activeRunStatus === null, 'activeRunStatus cleared')
  await runner.waitIdle()
  assert.equal(runner.activeGroupCount(), 0)

  // Route POST /api/group/cancel forwards run_id: only target cancelled.
  const g2 = store.createGroup({ name: '取消路由群', anchorSessionId: 'S-cancel-route', cwd: dir })
  const resource = createGroupResource({ store, runner, server: { getPort: () => 18080, getProtocol: () => 'http:' } })
  const headers = { origin: 'http://127.0.0.1:18080', 'x-dsh-employee-center': '1' }
  const R1 = (await runner.enqueueMessage({ groupId: g2.id, text: 'TASK-DS-R1', override: { members: ['deepseek'] } })).run
  const R2 = (await runner.enqueueMessage({ groupId: g2.id, text: 'TASK-GEM-R2', override: { members: ['gemini'] } })).run
  await waitUntil(() => dsGates.has(`ec-grp:${R1.id}:deepseek`) && gemGates.has('G') && store.getRun(g2.id, R2.id).status === 'running', 'R1/R2 running')
  const rres = await resource(makeReq('POST', '/agy-panel/api/group/cancel', { headers, body: { group_id: g2.id, run_id: R1.id } }))
  assert.equal(rres.status, 200)
  const rbody = await rres.json()
  assert.equal(rbody.ok, true)
  assert.equal(rbody.run.id, R1.id)
  assert.equal(rbody.run.status, 'cancelled')
  assert.equal(store.getRun(g2.id, R2.id).status, 'running', 'other parallel run untouched by run_id cancel route')
  gemGates.get('G')()
  await waitUntil(() => store.getRun(g2.id, R2.id).status === 'done', 'R2 done')
  await runner.waitIdle()
})

test('v21 store compatibility: legacy activeRunId normalizes to activeRunIds[]; activeRunStatus summary; recoverInterruptedRuns with multiple active', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '队列兼容群', anchorSessionId: 'S-queue', cwd: dir })
  // Hand-write a legacy room data file with only activeRunId.
  const legacy = {
    version: 1,
    messages: [],
    runs: [{ id: 'r-old', status: 'waiting_handoff', createdAt: 100, members: [{ memberId: 'gemini', channel: 'agy', status: 'needs_handoff' }] }],
    activeRunId: 'r-old',
    pendingQueue: [],
  }
  await store.flushAll()
  fs.mkdirSync(path.join(dir, 'groups'), { recursive: true })
  fs.writeFileSync(path.join(dir, 'groups', `${g.id}.json`), JSON.stringify(legacy, null, 2), 'utf8')
  const store2 = createGroupStore(dir)
  const q = store2.getGroupQueueState(g.id)
  assert.equal(q.activeRunId, 'r-old')
  assert.deepEqual(q.activeRunIds, ['r-old'], 'legacy activeRunId normalizes to activeRunIds array')
  const d0 = store2.getGroupDetail(g.id)
  assert.equal(d0.activeRun.id, 'r-old')
  assert.deepEqual(d0.activeRuns.map(r => r.id), ['r-old'])
  assert.equal(d0.activeRunStatus, 'waiting_handoff')

  // setGroupQueueState accepts both forms and keeps activeRunId = activeRunIds[0] (or null).
  store2.setGroupQueueState(g.id, { activeRunIds: ['a', 'b'], pendingQueue: [] })
  assert.deepEqual(store2.getGroupQueueState(g.id), { activeRunId: 'a', activeRunIds: ['a', 'b'], pendingQueue: [] })
  store2.setGroupQueueState(g.id, { activeRunId: 'c', pendingQueue: ['p'] })
  assert.deepEqual(store2.getGroupQueueState(g.id), { activeRunId: 'c', activeRunIds: ['c'], pendingQueue: ['p'] })
  store2.setGroupQueueState(g.id, { activeRunId: null })
  assert.deepEqual(store2.getGroupQueueState(g.id), { activeRunId: null, activeRunIds: [], pendingQueue: ['p'] })
  store2.setGroupQueueState(g.id, { activeRunIds: ['e', 'f'] })
  assert.equal(store2.getGroupQueueState(g.id).activeRunId, 'e')
  // Legacy single-active input combined with explicit array: array wins.
  store2.setGroupQueueState(g.id, { activeRunId: 'ignored', activeRunIds: ['x'], pendingQueue: [] })
  assert.deepEqual(store2.getGroupQueueState(g.id).activeRunIds, ['x'])

  // activeRunStatus summary: running > waiting_handoff > queued > null; activeRuns sorted by createdAt.
  const gs = store2.createGroup({ name: '状态汇总群', anchorSessionId: 'S-status', cwd: dir })
  store2.addRun(gs.id, { id: 'r-wait', status: 'waiting_handoff', createdAt: 500, members: [] })
  store2.addRun(gs.id, { id: 'r-run', status: 'running', createdAt: 100, members: [] })
  store2.addRun(gs.id, { id: 'r-queued', status: 'queued', createdAt: 50, members: [] })
  store2.setGroupQueueState(gs.id, { activeRunIds: ['r-run', 'r-wait'], pendingQueue: ['r-queued'] })
  let d = store2.getGroupDetail(gs.id)
  assert.deepEqual(d.activeRuns.map(r => r.id), ['r-run', 'r-wait'], 'sorted by creation time ascending')
  assert.equal(d.activeRun.id, 'r-run')
  assert.equal(d.activeRunStatus, 'running')
  assert.equal(store2.getGroupMeta(gs.id).activeRunStatus, 'running')
  store2.updateRun(gs.id, 'r-run', (r) => { r.status = 'done'; return r })
  assert.equal(store2.refreshActiveRunStatus(gs.id), 'waiting_handoff')
  store2.updateRun(gs.id, 'r-wait', (r) => { r.status = 'cancelled'; r.finishedAt = 1000; return r })
  store2.setGroupQueueState(gs.id, { activeRunIds: [], pendingQueue: ['r-queued'] })
  assert.equal(store2.getGroupMeta(gs.id).activeRunStatus, 'queued', 'pending only -> queued')
  store2.updateRun(gs.id, 'r-queued', (r) => { r.status = 'cancelled'; return r })
  store2.setGroupQueueState(gs.id, { activeRunIds: [], pendingQueue: [] })
  assert.equal(store2.getGroupMeta(gs.id).activeRunStatus, null)

  // recoverInterruptedRuns: waiting_handoff run survives, sibling running run fails, pending queue kept.
  const gr = store2.createGroup({ name: '重启多活跃群', anchorSessionId: 'S-recover', cwd: dir })
  store2.addRun(gr.id, { id: 'r-wait', status: 'waiting_handoff', createdAt: 1, members: [{ memberId: 'gemini', channel: 'agy', status: 'needs_handoff' }] })
  store2.addRun(gr.id, { id: 'r-running', status: 'running', createdAt: 2, members: [{ memberId: 'deepseek', channel: 'local', status: 'running' }] })
  store2.addRun(gr.id, { id: 'r-q', status: 'queued', createdAt: 3, members: [{ memberId: 'deepseek', channel: 'local', status: 'queued' }] })
  store2.setGroupQueueState(gr.id, { activeRunIds: ['r-wait', 'r-running'], pendingQueue: ['r-q'] })
  assert.equal(store2.getGroupMeta(gr.id).activeRunStatus, 'running')
  assert.equal(store2.recoverInterruptedRuns(), 1)
  assert.equal(store2.getRun(gr.id, 'r-wait').status, 'waiting_handoff')
  assert.equal(store2.getRun(gr.id, 'r-running').status, 'failed')
  assert.equal(store2.getRun(gr.id, 'r-q').status, 'queued')
  assert.deepEqual(store2.getGroupQueueState(gr.id), { activeRunId: 'r-wait', activeRunIds: ['r-wait'], pendingQueue: ['r-q'] })
  assert.equal(store2.getGroupMeta(gr.id).activeRunStatus, 'waiting_handoff')

  // Group with only interrupted running/queued runs: all fail, active ids + pending queue cleared, status null.
  const gr2 = store2.createGroup({ name: '重启全中断群', anchorSessionId: 'S-recover-2', cwd: dir })
  store2.addRun(gr2.id, { id: 'r1', status: 'running', createdAt: 1, members: [] })
  store2.addRun(gr2.id, { id: 'r2', status: 'running', createdAt: 2, members: [] })
  store2.addRun(gr2.id, { id: 'r3', status: 'queued', createdAt: 3, members: [] })
  store2.setGroupQueueState(gr2.id, { activeRunIds: ['r1', 'r2'], pendingQueue: ['r3'] })
  store2.recoverInterruptedRuns()
  for (const id of ['r1', 'r2', 'r3']) assert.equal(store2.getRun(gr2.id, id).status, 'failed')
  assert.deepEqual(store2.getGroupQueueState(gr2.id).activeRunIds, [])
  assert.deepEqual(store2.getGroupQueueState(gr2.id).pendingQueue, [])
  assert.equal(store2.getGroupMeta(gr2.id).activeRunStatus, null)
})

// ---------------------------------------------------------------------------
// 4. Upgraded defaults: unlimited timeout, Gemini planner + synthesis executor
// ---------------------------------------------------------------------------

test('v21 defaults: new rooms are unlimited-timeout with Gemini planner/template/synthesis executor; legacy stored values are preserved; resetDefaults restores v21 defaults; ephemeral preview matches', async (t) => {
  assert.equal(DEFAULT_MEMBER_TIMEOUT_SEC, null)
  assert.equal(DEFAULT_SYNTHESIS_EXECUTOR, 'gemini')
  const tpl = defaultMembersTemplate()
  const dsTpl = tpl.find(m => m.id === 'deepseek')
  const gemTpl = tpl.find(m => m.id === 'gemini')
  assert.equal(dsTpl.defaultCall, false)
  assert.equal(dsTpl.roleName, '架构/编码/调试/评审')
  assert.equal(dsTpl.prompt, '负责系统架构设计、编码实现、调试排错、代码评审、测试验证与逻辑推理。')
  assert.deepEqual(dsTpl.keywords, ['架构', '代码', '实现', '调试', '报错', '评审', '测试', '数学', '推理'])
  assert.equal(gemTpl.defaultCall, true)
  assert.equal(gemTpl.roleName, '规划/调研/设计/整合')
  assert.equal(gemTpl.prompt, '负责任务拆解与规划、资料调研与检索、方案对比评估、UI/UX 与视觉设计、长文档理解、文案润色，以及多模型结果整合与总结。')
  assert.equal(gemTpl.keywords.length, 17)
  assert.ok(gemTpl.keywords.includes('规划') && gemTpl.keywords.includes('拆解') && gemTpl.keywords.includes('整合') && gemTpl.keywords.includes('总结'))

  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '默认值群', anchorSessionId: 'S-defaults', cwd: dir })
  assert.equal(g.memberTimeoutSec, null)
  assert.equal(g.synthesisExecutor, 'gemini')
  assert.equal(g.members.find(m => m.id === 'deepseek').defaultCall, false)
  assert.equal(g.members.find(m => m.id === 'gemini').defaultCall, true)
  assert.equal(g.members.find(m => m.id === 'deepseek').roleName, '架构/编码/调试/评审')
  assert.equal(g.members.find(m => m.id === 'gemini').roleName, '规划/调研/设计/整合')
  // resetDefaults restores the v21 defaults (Gemini executor, unlimited timeout, new template).
  store.updateGroup(g.id, { synthesisExecutor: 'deepseek', memberTimeoutSec: 600, members: tpl.map(m => ({ ...m, defaultCall: m.id === 'deepseek', roleName: '自定义' })) })
  const reset = store.updateGroup(g.id, { resetDefaults: true })
  assert.equal(reset.synthesisExecutor, 'gemini')
  assert.equal(reset.memberTimeoutSec, null)
  assert.equal(reset.members.find(m => m.id === 'gemini').defaultCall, true)
  assert.equal(reset.members.find(m => m.id === 'deepseek').roleName, '架构/编码/调试/评审')

  // Legacy room that explicitly stored deepseek + 600 keeps them across reload (no silent overwrite).
  store.updateGroup(g.id, { synthesisExecutor: 'deepseek', memberTimeoutSec: 600 })
  await store.flushAll()
  const store2 = createGroupStore(dir)
  assert.equal(store2.getGroupMeta(g.id).synthesisExecutor, 'deepseek')
  assert.equal(store2.getGroupMeta(g.id).memberTimeoutSec, 600)
  // Old room missing the fields normalizes to v21 defaults.
  await store2.flushAll()
  const idxPath = path.join(dir, 'groups-index.json')
  const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'))
  delete idx.groups.find(x => x.id === g.id).synthesisExecutor
  delete idx.groups.find(x => x.id === g.id).memberTimeoutSec
  fs.writeFileSync(idxPath, JSON.stringify(idx, null, 2), 'utf8')
  const store3 = createGroupStore(dir)
  assert.equal(store3.getGroupMeta(g.id).synthesisExecutor, 'gemini')
  assert.equal(store3.getGroupMeta(g.id).memberTimeoutSec, null)

  // Ephemeral r-* room preview reflects v21 defaults too.
  const resource = createGroupResource({
    store: store3,
    runner: { capabilities: () => ({}) },
    resolveCwdForSession: async () => dir,
    server: { getPort: () => 18080, getProtocol: () => 'http:' },
  })
  const snap = await (await resource(makeReq('GET', '/agy-panel/api/group/snapshot?group_id=r-ephemeral-v21&anchor_session_id=session-eph-v21'))).json()
  assert.equal(snap.group.ephemeral, true)
  assert.equal(snap.group.synthesisExecutor, 'gemini')
  assert.equal(snap.group.memberTimeoutSec, null)
  assert.deepEqual(snap.group.activeRunIds, [])
  assert.equal(snap.group.members.find(m => m.id === 'gemini').defaultCall, true)
  assert.equal(snap.group.members.find(m => m.id === 'deepseek').defaultCall, false)
  assert.equal(store3.getGroupMeta('r-ephemeral-v21'), null, 'GET preview never materializes the room')
})

test('v21 defaults in action: no-@ routes to Gemini; auto synthesis runs on Gemini by default; assignment draft uses Gemini default; unlimited timeout reaches adapters; configLine carries v21 GROUP_HANDOFF example', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const dsCalls = []
  const gemCalls = []
  let gemSynthGate = null
  const runner = createGroupRunner({
    store, autoSeed: false,
    createHub: async () => ({ sessionId: 'aux-gem-1' }),
    adapters: {
      deepseek: {
        isAvailable: () => true,
        async callLocal(args) { dsCalls.push(args); return { text: 'DS 成员回复', effort: args.effort ? { requested: args.effort, applied: true, level: args.effort } : null } },
        cancelLocal() {},
      },
      gemini: {
        isAvailable: () => true,
        async call(args) {
          gemCalls.push(args)
          if (args.prompt.startsWith('[群聊整合]')) {
            if (gemSynthGate) return await new Promise((resolve) => { gemSynthGate(() => resolve({ text: 'Gemini 默认整合结论' })) })
            return { text: 'Gemini 默认整合结论' }
          }
          if (args.prompt.includes('只返回 JSON object')) {
            return { text: JSON.stringify({ summary: 'Gemini 分工草案', assignments: [{ employeeId: 'deepseek', roleName: '实现', prompt: '负责实现。' }, { employeeId: 'gemini', roleName: '规划', prompt: '负责规划。' }] }) }
          }
          return { text: 'Gemini 成员回复', effort: args.effort ? { requested: args.effort, applied: true, level: args.effort, model: 'gemini-4-neon-' + args.effort } : null }
        },
        cancel() {},
      },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())

  // Auto synthesis ON (no synthesisExecutor update) -> default executor is Gemini.
  const g = store.createGroup({ name: '默认整合群', anchorSessionId: 'S-default-synth', cwd: dir })
  assert.equal(g.synthesisExecutor, 'gemini')
  // 1) No-@ plain message routes to the defaultCall member (Gemini) only.
  const r0 = (await runner.enqueueMessage({ groupId: g.id, text: '普通问题' })).run
  assert.deepEqual(r0.called, ['gemini'])
  await runner.waitIdle()
  assert.equal(gemCalls[0].timeoutMs, null, 'new room default timeout is unlimited (null) for Gemini adapter')
  assert.equal(dsCalls.length, 0)
  // Remaining calls in this test use explicit member lists.
  store.updateGroup(g.id, { synthesis: true })
  dsCalls.length = 0
  gemCalls.length = 0
  const F = (await runner.enqueueMessage({ groupId: g.id, text: '请一起给方案', override: { members: ['deepseek', 'gemini'] } })).run
  await runner.waitIdle()
  let stored = store.getRun(g.id, F.id)
  assert.equal(stored.status, 'done')
  assert.equal(stored.synthesis.status, 'done')
  assert.equal(stored.synthesis.executor, 'gemini')
  assert.equal(stored.synthesis.roleName, 'Gemini·整合')
  assert.equal(stored.synthesis.channel, 'agy')
  assert.equal(stored.synthesis.text, 'Gemini 默认整合结论')
  assert.equal(stored.finalAnswerText, 'Gemini 默认整合结论')
  assert.equal(dsCalls.length, 1, 'DeepSeek only answers as a member (no synthesis call)')
  assert.equal(dsCalls[0].timeoutMs, null, 'new room default timeout is unlimited (null) for DeepSeek adapter')
  assert.equal(gemCalls.filter(c => c.prompt.startsWith('[群聊整合]')).length, 1)
  assert.equal(gemCalls.find(c => c.prompt.startsWith('[群聊整合]')).callerKey, 'S-default-synth', 'synthesis runs on the unified room session S')
  // Config line prompt example updated to v21 (effort field + restriction text).
  const dsPrompt = dsCalls[0].prompt
  assert.ok(dsPrompt.includes('需交接时末尾附单行 GROUP_HANDOFF。'))
  assert.ok(dsPrompt.includes('格式示例：<!-- GROUP_HANDOFF {"to":"<memberId>","task":"<一句话交接任务>","report":"<可选工作区报告路径>","effort":"high"} -->（report 与 effort 可省略，effort 仅限 normal/high；不需要交接时不要输出该标记）。'))

  // 2) Assignment draft default member is Gemini; uses Gemini adapter with the independent assignment callerKey.
  const draft = await runner.generateAssignmentDraft({ groupId: g.id, prompt: '两个人配合做开发和评审' })
  assert.equal(draft.executor.id, 'gemini')
  assert.equal(draft.executor.provider, 'gemini')
  assert.equal(draft.draft.summary, 'Gemini 分工草案')
  const assignCall = gemCalls.find(c => c.prompt.includes('只返回 JSON object'))
  assert.ok(assignCall)
  assert.equal(assignCall.callerKey, `ec-group-${g.id}-assignment`, 'assignment generation uses its independent auxiliary caller, not S')
  assert.equal(assignCall.timeoutMs, null, 'assignment generation inherits the unlimited default timeout')
  assert.equal(dsCalls.some(c => c.prompt.includes('只返回 JSON object')), false, 'DeepSeek is not the default planner anymore')

  // 3) Explicitly switched executor still works (DeepSeek) and stays high effort on synthesis.
  store.updateGroup(g.id, { synthesisExecutor: 'deepseek' })
  const F2 = (await runner.enqueueMessage({ groupId: g.id, text: '第二轮一起给方案', override: { members: ['deepseek', 'gemini'] } })).run
  await runner.waitIdle()
  stored = store.getRun(g.id, F2.id)
  assert.equal(stored.synthesis.executor, 'deepseek')
  assert.equal(stored.synthesis.status, 'done')

  // 4) Legacy room explicitly stored with 600s timeout still receives 600000 ms.
  const g600 = store.createGroup({ name: '旧超时群', anchorSessionId: 'S-timeout-600', cwd: dir })
  store.updateGroup(g600.id, { memberTimeoutSec: 600 })
  dsCalls.length = 0
  await runner.enqueueMessage({ groupId: g600.id, text: '旧房间超时', override: { members: ['deepseek'] } })
  await runner.waitIdle()
  assert.equal(dsCalls[0].timeoutMs, 600000, 'explicit legacy 600 is preserved')
  // 5) Missing-field room (created then field removed) is unlimited.
  const gMiss = store.createGroup({ name: '缺字段群', anchorSessionId: 'S-timeout-missing', cwd: dir })
  await store.flushAll()
  const idxPath = path.join(dir, 'groups-index.json')
  const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'))
  delete idx.groups.find(x => x.id === gMiss.id).memberTimeoutSec
  fs.writeFileSync(idxPath, JSON.stringify(idx, null, 2), 'utf8')
  const store4 = createGroupStore(dir)
  const runner2 = createGroupRunner({
    store: store4, autoSeed: false,
    adapters: {
      deepseek: { isAvailable: () => true, async callLocal(args) { dsCalls.push(args); return { text: 'ok' } }, cancelLocal() {} },
      gemini: { isAvailable: () => false },
      relay: { isAvailable: false },
    },
  })
  t.after(() => runner2.stop())
  dsCalls.length = 0
  await runner2.enqueueMessage({ groupId: gMiss.id, text: '缺字段超时', override: { members: ['deepseek'] } })
  await runner2.waitIdle()
  assert.equal(dsCalls[0].timeoutMs, null, 'missing memberTimeoutSec normalizes to unlimited')
})
