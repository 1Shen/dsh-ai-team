import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { EventEmitter } from 'node:events'

import {
  DEEPSEEK_EFFORTS,
  GEMINI_EFFORTS,
  CODEX_EFFORTS,
  SYNTHESIS_EFFORT,
  AUTO_EFFORT_DENYLIST,
  classifyEffort,
  buildEffortPlan, resolveStickyMemberEffort,
  stripQuotedLiterals,
} from '../group-effort.js'
import { applySessionEffort, createDeepSeekAdapter, createGeminiAdapter } from '../group-adapters.js'

const ALLOWED_AUTO_VALUES = new Set(['low', 'medium', 'high', null, undefined, 'uncontrolled'])

test('classifyEffort: normal short/plain sentences are low; quoted literal output does not trigger keywords', () => {
  const CASUAL_SENTENCE = '今天有点累，想摸会儿鱼，有什么轻松点的建议？别列清单'
  for (const text of [CASUAL_SENTENCE, '帮我整理一下思路', '这个设计怎么样', '列个清单', '只回复 OK，不要调用工具', '只回复「OK」，不要调用工具', '']) {
    const r = classifyEffort(text, { called: ['deepseek'], synthesisExpected: false })
    assert.equal(r.level, 'low', 'must stay low: ' + text)
    assert.deepEqual(r.reasons, [])
  }
  // The important conflict ruling: "测试" inside the quoted literal output is ignored.
  const quoted = classifyEffort('只回复「档位 low 测试 OK」，不要调用工具', { called: ['deepseek'], synthesisExpected: false })
  assert.equal(quoted.level, 'low')
  assert.deepEqual(quoted.reasons, [])
  assert.equal(stripQuotedLiterals('只回复「档位 low 测试 OK」，不要调用工具').includes('测试'), false)
  // Only quoted literal keywords never trigger; the same keyword outside quotes does.
  assert.equal(classifyEffort('只回复「详细设计 迁移 评审」', {}).level, 'low')
  assert.equal(classifyEffort('请做详细设计并迁移', {}).level, 'high')
  // 'latest' must not match the English 'test' stem.
  assert.equal(classifyEffort('give me the latest news', {}).level, 'low')
  assert.equal(classifyEffort('please test and review this', {}).level, 'high')
})

test('classifyEffort: long text (whitespace removed >= 180) is high with a length reason', () => {
  const exact179 = '甲'.repeat(179)
  const exact180 = '甲'.repeat(180)
  assert.equal(classifyEffort(exact179, { called: ['deepseek'] }).level, 'low')
  const r180 = classifyEffort(exact180, { called: ['deepseek'] })
  assert.equal(r180.level, 'high')
  assert.ok(r180.reasons.some(x => x.includes('长任务') && x.includes('180')), JSON.stringify(r180.reasons))
  // Whitespace does not count toward the 180 char threshold.
  const spaced = ('甲'.repeat(59) + ' \n\t').repeat(4) // 236 visible chars + whitespace
  assert.equal(classifyEffort(spaced, { called: ['deepseek'] }).level, 'high')
  const noWsShort = ('甲'.repeat(59) + ' \n\t'.repeat(20)).repeat(2) // 118 visible chars
  assert.equal(classifyEffort(noWsShort, { called: ['deepseek'] }).level, 'low')
})

test('classifyEffort: each complex keyword (Chinese list + English stems) triggers high; broad non-keywords do not', () => {
  const zh = ['架构', '重构', '调试', '排障', '根因', '疑难', '多步', '长程', '审计', '安全评估', '并发', '性能', '迁移', '跨文件', '多文件', '完整实现', '完整方案', '详细设计', '方案设计', '评审', '测试', '排查', '优化', '部署', '复杂', '深入', '详细', '全面']
  for (const kw of zh) {
    const r = classifyEffort(`请帮忙处理${kw}相关的事情`, { called: ['deepseek'], synthesisExpected: false })
    assert.equal(r.level, 'high', kw + ' should trigger high')
    assert.ok(r.reasons.some(x => x.startsWith('关键词：') && x.includes(kw)), kw + ' reason should include keyword: ' + JSON.stringify(r.reasons))
  }
  // English stems (case-insensitive, leading word boundary).
  for (const [text, term] of [['Please architect this', 'architect'], ['Refactor the module', 'refactor'], ['DEBUG the crash', 'debug'], ['troubleshoot it', 'troubleshoot'], ['find the ROOT CAUSE', 'root cause'], ['run a security audit', 'audit'], ['SECURITY review', 'security'], ['concurrency issue', 'concurren'], ['performance tuning', 'performance'], ['DB migration', 'migrat'], ['cross-file search', 'cross-file'], ['multi-file change', 'multi-file'], ['code review', 'review'], ['testing plan', 'test'], ['optimize it', 'optimi'], ['deploy to prod', 'deploy'], ['complex case', 'complex'], ['detailed steps', 'detailed'], ['comprehensive report', 'comprehensive']]) {
    const r = classifyEffort(text, { called: ['deepseek'] })
    assert.equal(r.level, 'high', text + ' should be high')
    assert.ok(r.reasons.some(x => x.startsWith('关键词：') && x.toLowerCase().includes(term.toLowerCase())), text + ' reason: ' + JSON.stringify(r.reasons))
  }
  // Broad words must not trigger.
  for (const text of ['帮我看一下这个方案', '有什么设计建议', '帮我整理一下', '列个清单', 'please help with code and design plan', 'scheme help']) {
    assert.equal(classifyEffort(text, { called: ['deepseek'] }).level, 'low', 'broad word must not trigger: ' + text)
  }
  // Key requested sentence: high due to 详细设计 / 多步 / 迁移 outside quotes.
  const r = classifyEffort('请分析并详细设计一个多步迁移方案：先给 3 条要点，不要调用工具、不改文件', { called: ['deepseek'], synthesisExpected: false })
  assert.equal(r.level, 'high')
  assert.ok(r.reasons.some(x => x.startsWith('关键词：') && x.includes('多步') && x.includes('迁移')))
})

test('classifyEffort: synthesisExpected is high, calling 2+ members alone is NOT; buildEffortPlan maps values, disables to null and never emits max/xhigh', () => {
  const r2 = classifyEffort('普通短句', { called: ['deepseek', 'gemini'] })
  assert.equal(r2.level, 'low')
  assert.deepEqual(r2.reasons, [])
  const rNum = classifyEffort('普通短句', { called: 2 })
  assert.equal(rNum.level, 'low')
  const rSynth = classifyEffort('普通短句', { called: ['deepseek'], synthesisExpected: true })
  assert.equal(rSynth.level, 'high')
  assert.ok(rSynth.reasons.some(x => x.includes('预计多模型整合')))
  const rSingle = classifyEffort('普通短句', { called: ['deepseek'], synthesisExpected: false })
  assert.equal(rSingle.level, 'low')

  assert.deepEqual(DEEPSEEK_EFFORTS, { normal: 'low', complex: 'high' })
  assert.deepEqual(GEMINI_EFFORTS, { normal: 'medium', complex: 'high' })
  assert.deepEqual(CODEX_EFFORTS, { normal: 'low', complex: 'high' })
  assert.equal(SYNTHESIS_EFFORT, 'high')
  assert.ok(AUTO_EFFORT_DENYLIST.includes('max') && AUTO_EFFORT_DENYLIST.includes('xhigh'))
  // New: Codex CLI-only tiers are denied for auto mode; all original deny entries remain.
  for (const denied of ['max', 'xhigh', 'off', 'minimal', 'none', 'Helium', 'ultra', 'persistent']) {
    assert.ok(AUTO_EFFORT_DENYLIST.includes(denied), 'AUTO_EFFORT_DENYLIST must keep/contain ' + denied)
  }

  // autoEffort=true, normal.
  const pn = buildEffortPlan({ autoEffort: true, taskText: '只回复「档位 low 测试 OK」，不要调用工具', called: ['deepseek'], synthesisExpected: false })
  assert.deepEqual(Object.keys(pn.byMember), ['deepseek'])
  assert.deepEqual(pn, { effortMode: 'sticky', byMember: pn.byMember, autoEffort: true, level: 'low', reasons: [], deepseek: 'low', gemini: 'medium', codex: 'low', synthesis: 'high', intranet: 'uncontrolled' })
  // autoEffort=true, complex via keywords (single member).
  const pc = buildEffortPlan({ autoEffort: true, taskText: '请分析并详细设计一个多步迁移方案：先给 3 条要点，不要调用工具、不改文件', called: ['deepseek'], synthesisExpected: false })
  assert.equal(pc.autoEffort, true)
  assert.equal(pc.level, 'high')
  assert.equal(pc.deepseek, 'high')
  assert.equal(pc.gemini, 'high')
  assert.equal(pc.codex, 'high')
  assert.equal(pc.synthesis, 'high')
  assert.equal(pc.intranet, 'uncontrolled')
  assert.ok(pc.reasons.length > 0)
  // autoEffort=true, two members with auto synthesis expected → complex due to synthesis.
  const pm = buildEffortPlan({ autoEffort: true, taskText: '短任务', called: ['deepseek', 'gemini'], synthesisExpected: true })
  assert.equal(pm.level, 'high')
  assert.equal(pm.deepseek, 'high')
  assert.equal(pm.gemini, 'high')
  assert.equal(pm.codex, 'high')
  // Two members WITHOUT synthesis expected stay normal (no high-effort bump just for 2 members).
  const pmPlain = buildEffortPlan({ autoEffort: true, taskText: '短任务', called: ['deepseek', 'gemini'], synthesisExpected: false })
  assert.equal(pmPlain.level, 'low')
  assert.equal(pmPlain.deepseek, 'low')
  assert.equal(pmPlain.gemini, 'medium')
  assert.equal(pmPlain.codex, 'low')
  // autoEffort=false: level/reasons still computed for display, all channels null.
  const poff = buildEffortPlan({ autoEffort: false, taskText: '请做详细设计并迁移', called: ['deepseek', 'gemini'], synthesisExpected: true })
  assert.equal(poff.autoEffort, false)
  assert.equal(poff.level, 'high')
  assert.ok(poff.reasons.length > 0)
  assert.equal(poff.deepseek, null)
  assert.equal(poff.gemini, null)
  assert.equal(poff.codex, null)
  assert.equal(poff.synthesis, null)
  assert.equal(poff.intranet, 'uncontrolled')
  const poffNormal = buildEffortPlan({ autoEffort: false, taskText: '普通短句', called: ['deepseek'] })
  assert.equal(poffNormal.level, 'low')
  assert.deepEqual(poffNormal.reasons, [])
  assert.equal(poffNormal.deepseek, null)
  assert.equal(poffNormal.codex, null)
  // Never max/xhigh/ultra/persistent anywhere in any plan output.
  for (const plan of [pn, pc, pm, poff, poffNormal, pmPlain]) {
    for (const v of [plan.deepseek, plan.gemini, plan.codex, plan.synthesis]) {
      assert.ok(ALLOWED_AUTO_VALUES.has(v), 'unexpected plan effort value: ' + String(v))
      assert.notEqual(v, 'max')
      assert.notEqual(v, 'xhigh')
      assert.notEqual(v, 'ultra')
      assert.notEqual(v, 'persistent')
    }
    assert.equal(JSON.stringify(plan).includes('max'), false)
    assert.equal(JSON.stringify(plan).includes('xhigh'), false)
    assert.equal(JSON.stringify(plan).includes('ultra'), false)
    assert.equal(JSON.stringify(plan).includes('persistent'), false)
    assert.equal(JSON.stringify(plan).includes('Helium'), false)
  }
})

// ---------------------------------------------------------------------------
// DeepSeek adapter: session-local effort via resolveAgent → agent.model.select
// (NEVER sessionController.selectModel / agentDefaultModel.saveSelection).
// ---------------------------------------------------------------------------

function createFakeDeepSeekScene(options = {}) {
  const scene = {
    sessions: {},
    calls: { resolveAgent: [], select: [], llm: [], selectModel: 0, saveSelection: 0, state: 0, prompt: 0, wait: 0 },
  }
  for (const [sid, selection] of Object.entries(options.sessions || {})) {
    scene.sessions[sid] = { selection: { ...selection }, agent: null }
  }
  function agentFor(sid) {
    if (!scene.sessions[sid]) scene.sessions[sid] = { selection: {}, agent: null }
    const entry = scene.sessions[sid]
    if (!entry.agent) {
      entry.agent = {
        model: {
          current: () => {
            if (options.currentError) throw options.currentError
            if (options.currentMissing) return {}
            return { ...entry.selection }
          },
          select: (sel) => {
            scene.calls.select.push({ sessionId: sid, selected: { ...sel } })
            if (options.selectError) throw options.selectError
            if (!options.ignoreSelect) entry.selection = { ...sel }
          },
        },
      }
    }
    return entry.agent
  }
  const sc = {
    async state() { scene.calls.state += 1; return { cursor: 1 } },
    async prompt() { scene.calls.prompt += 1; return { accepted: true } },
    async wait() {
      scene.calls.wait += 1
      return {
        reason: 'idle', state: {},
        output: { records: [{ type: 'event', event: { type: 'assistant/message', seq: 5, data: { message: { content: [{ type: 'text', text: 'effort ok answer' }] } } } }] },
      }
    },
    cancel() { return { accepted: true } },
    // Spies: the adapter must NEVER call these.
    selectModel() { scene.calls.selectModel += 1; throw new Error('selectModel must never be called (it persists the global default)') },
    agentDefaultModel: { saveSelection() { scene.calls.saveSelection += 1; throw new Error('saveSelection must never be called') } },
  }
  if (!options.noResolveAgent) {
    sc.resolveAgent = async (sid) => {
      scene.calls.resolveAgent.push(sid)
      if (options.resolveAgentError) throw options.resolveAgentError
      if (options.resolveReturnError) return { error: 'no such agent' }
      const agent = agentFor(sid)
      return options.resolveShape === 'direct' ? agent : { agent }
    }
  }
  const getLlm = () => ({
    async resolveCallConfig(sel) {
      scene.calls.llm.push({ ...sel })
      if (options.llmError) throw options.llmError
      return sel
    },
  })
  return { sc, scene, getLlm }
}

test('applySessionEffort/callLocal: session-local low/high keeps provider/model, never calls selectModel/saveSelection; no effort skips everything', async () => {
  const { sc, scene, getLlm } = createFakeDeepSeekScene({ sessions: { 'hub-1': { provider: 'deepseek-account', model: 'deepseek-flash', reasoningEffort: 'high' } } })
  const adapter = createDeepSeekAdapter(sc, { getLlm })

  // Direct helper: null effort does not touch resolveAgent.
  assert.equal(await applySessionEffort(sc, 'hub-1', null, { getLlm }), null)
  assert.equal(scene.calls.resolveAgent.length, 0)

  // callLocal low: select on the session's agent with provider/model preserved.
  const resLow = await adapter.callLocal({ hubSessionId: 'hub-1', prompt: 'p', requestId: 'r-low', effort: 'low' })
  assert.equal(resLow.text, 'effort ok answer')
  assert.equal(scene.calls.resolveAgent.length, 1)
  assert.deepEqual(scene.calls.select[0], { sessionId: 'hub-1', selected: { provider: 'deepseek-account', model: 'deepseek-flash', reasoningEffort: 'low' } })
  assert.deepEqual(scene.calls.llm[0], { provider: 'deepseek-account', model: 'deepseek-flash', reasoningEffort: 'low' })
  assert.equal(scene.calls.selectModel, 0, 'sessionController.selectModel must never be called')
  assert.equal(scene.calls.saveSelection, 0, 'agentDefaultModel.saveSelection must never be called')
  assert.deepEqual(resLow.effort, {
    requested: 'low', applied: true, level: 'low', provider: 'deepseek-account', model: 'deepseek-flash',
    previousEffort: 'high', method: 'session-local-agent-model-select',
  })
  assert.equal(scene.sessions['hub-1'].selection.reasoningEffort, 'low')

  // high again (current effort is now low → selects high).
  const resHigh = await adapter.callLocal({ hubSessionId: 'hub-1', prompt: 'p', requestId: 'r-high', effort: 'high' })
  assert.equal(resHigh.text, 'effort ok answer')
  assert.deepEqual(resHigh.effort, {
    requested: 'high', applied: true, level: 'high', provider: 'deepseek-account', model: 'deepseek-flash',
    previousEffort: 'low', method: 'session-local-agent-model-select',
  })
  assert.deepEqual(scene.calls.select[1].selected, { provider: 'deepseek-account', model: 'deepseek-flash', reasoningEffort: 'high' })

  // Already at the requested effort: no duplicate select call.
  const beforeSelects = scene.calls.select.length
  const again = await adapter.callLocal({ hubSessionId: 'hub-1', prompt: 'p', requestId: 'r-same', effort: 'high' })
  assert.equal(again.effort.applied, true)
  assert.equal(scene.calls.select.length, beforeSelects, 'already-at-effort sessions are not re-selected')

  // No effort → effort:null, no resolveAgent/select, task still runs (old behavior).
  const callsBefore = { resolve: scene.calls.resolveAgent.length, select: scene.calls.select.length }
  const noEffort = await adapter.callLocal({ hubSessionId: 'hub-1', prompt: 'p', requestId: 'r-none' })
  assert.equal(noEffort.text, 'effort ok answer')
  assert.equal(noEffort.effort, null)
  assert.equal(scene.calls.resolveAgent.length, callsBefore.resolve)
  assert.equal(scene.calls.select.length, callsBefore.select)
  assert.equal(scene.calls.selectModel, 0)
  assert.equal(scene.calls.saveSelection, 0)

  // Provider/model are taken from the session, never hard-coded.
  const other = createFakeDeepSeekScene({ sessions: { 'hub-2': { provider: 'custom-provider', model: 'custom-model-x', reasoningEffort: 'low' } } })
  const adapter2 = createDeepSeekAdapter(other.sc, { getLlm: other.getLlm })
  const res2 = await adapter2.callLocal({ hubSessionId: 'hub-2', prompt: 'p', requestId: 'r2', effort: 'high' })
  assert.equal(res2.effort.applied, true)
  assert.equal(res2.effort.provider, 'custom-provider')
  assert.equal(res2.effort.model, 'custom-model-x')
  assert.deepEqual(other.scene.calls.select[0], { sessionId: 'hub-2', selected: { provider: 'custom-provider', model: 'custom-model-x', reasoningEffort: 'high' } })

  // resolveAgent returning the Agent directly (no {agent} wrapper) is supported too.
  const direct = createFakeDeepSeekScene({ sessions: { 'hub-3': { provider: 'deepseek-account', model: 'deepseek-flash', reasoningEffort: 'high' } }, resolveShape: 'direct' })
  const adapter3 = createDeepSeekAdapter(direct.sc, { getLlm: direct.getLlm })
  const res3 = await adapter3.callLocal({ hubSessionId: 'hub-3', prompt: 'p', requestId: 'r3', effort: 'low' })
  assert.equal(res3.effort.applied, true)
  assert.equal(direct.scene.calls.select.length, 1)
})

test('applySessionEffort: invalid efforts never touch resolveAgent/select and return controlled warnings', async () => {
  const { sc, scene, getLlm } = createFakeDeepSeekScene({ sessions: { 'hub-1': { provider: 'p', model: 'm', reasoningEffort: 'high' } } })
  for (const bad of ['max', 'xhigh', 'medium', 'off', 5, {}, 'LOW']) {
    const r = await applySessionEffort(sc, 'hub-1', bad, { getLlm })
    assert.equal(r.applied, false, 'invalid effort must not apply: ' + JSON.stringify(bad))
    assert.equal(r.level, null)
    assert.equal(r.warning, '自动档位仅支持 low/high，已按当前档位继续。')
    assert.equal(r.requested, bad)
  }
  assert.equal(scene.calls.resolveAgent.length, 0, 'invalid efforts never resolve the agent')
  assert.equal(scene.calls.select.length, 0)
  assert.equal(scene.calls.llm.length, 0)
  // Through callLocal the task still succeeds with warned applied:false.
  const adapter = createDeepSeekAdapter(sc, { getLlm })
  const res = await adapter.callLocal({ hubSessionId: 'hub-1', prompt: 'p', requestId: 'r-max', effort: 'max' })
  assert.equal(res.text, 'effort ok answer')
  assert.equal(res.effort.applied, false)
  assert.equal(res.effort.warning, '自动档位仅支持 low/high，已按当前档位继续。')
  assert.equal(scene.calls.resolveAgent.length, 0, 'a rejected max effort must not even resolve the agent')
  assert.equal(scene.sessions['hub-1'].selection.reasoningEffort, 'high')
  assert.equal(scene.calls.selectModel, 0)
  assert.equal(scene.calls.saveSelection, 0)
})

test('applySessionEffort/callLocal degrade (applied:false + controlled warning, task still returns text) for every failure mode', async () => {
  const baseSession = { 'hub-1': { provider: 'deepseek-account', model: 'deepseek-flash', reasoningEffort: 'high' } }
  const cases = [
    [{ noResolveAgent: true }, '无法读取当前会话模型，已按当前档位继续。'],
    [{ resolveAgentError: new Error('boom C:\\secret\\stack') }, '无法读取当前会话模型，已按当前档位继续。'],
    [{ resolveReturnError: true }, '无法读取当前会话模型，已按当前档位继续。'],
    [{ currentError: new Error('current failed') }, '无法读取当前会话模型，已按原档位继续。'],
    [{ currentMissing: true }, '无法读取当前会话模型，已按原档位继续。'],
    [{ llmError: new Error('unsupported effort for provider') }, '当前通道不支持该推理档位，已按当前档位继续。'],
    [{ selectError: new Error('select failed C:\\secret\\token=abc') }, '设置会话档位失败，已按当前档位继续。'],
    [{ ignoreSelect: true }, '档位未生效，已按当前档位继续。'],
  ]
  for (const [opts, expectedWarning] of cases) {
    const { sc, scene, getLlm } = createFakeDeepSeekScene({ sessions: baseSession, ...opts })
    const adapter = createDeepSeekAdapter(sc, { getLlm })
    const res = await adapter.callLocal({ hubSessionId: 'hub-1', prompt: 'p', requestId: 'r', effort: 'low' })
    assert.equal(res.text, 'effort ok answer', 'task must still succeed: ' + expectedWarning)
    assert.equal(res.effort.applied, false)
    assert.equal(res.effort.level, null)
    assert.equal(res.effort.requested, 'low')
    assert.equal(res.effort.warning, expectedWarning)
    const serialized = JSON.stringify(res.effort)
    assert.equal(serialized.includes('secret'), false)
    assert.equal(serialized.includes('C:\\'), false)
    assert.equal(serialized.includes('stack'), false)
    assert.equal(serialized.includes('token'), false)
    assert.equal(scene.calls.selectModel, 0)
    assert.equal(scene.calls.saveSelection, 0)
  }
  // Without getLlm (no llm service) the adapter still tries select and verifies.
  const noLlm = createFakeDeepSeekScene({ sessions: baseSession })
  const adapterNoLlm = createDeepSeekAdapter(noLlm.sc) // no getLlm option
  const res = await adapterNoLlm.callLocal({ hubSessionId: 'hub-1', prompt: 'p', requestId: 'r', effort: 'low' })
  assert.equal(res.effort.applied, true)
  assert.deepEqual(noLlm.scene.calls.select[0].selected, { provider: 'deepseek-account', model: 'deepseek-flash', reasoningEffort: 'low' })
  // getLlm getter throwing is tolerated (treated as no llm).
  const throwing = createFakeDeepSeekScene({ sessions: baseSession })
  const adapterThrowLlm = createDeepSeekAdapter(throwing.sc, { getLlm: () => { throw new Error('llm missing') } })
  const res2 = await adapterThrowLlm.callLocal({ hubSessionId: 'hub-1', prompt: 'p', requestId: 'r', effort: 'high' })
  assert.equal(res2.effort.applied, true)
})

// ---------------------------------------------------------------------------
// Gemini adapter: auto effort → --model gemini-4-neon-medium/high
// ---------------------------------------------------------------------------

function makeFakeGeminiSpawn(closeCode = 0, stdoutText = 'gemini effort reply\n') {
  const { EventEmitter: EE } = { EventEmitter }
  const calls = []
  const spawn = (python, args, opts) => {
    calls.push({ python, args: [...args], opts })
    const child = new EE()
    child.pid = 4242
    child.stdout = new EE()
    child.stderr = new EE()
    child.stdin = {
      on() {},
      end(text) {
        child.stdinText = text
        setImmediate(() => {
          child.stdout.emit('data', Buffer.from(stdoutText))
          child.emit('close', closeCode, null)
        })
      },
    }
    return child
  }
  return { calls, spawn }
}

test('Gemini adapter: effort medium/high maps to --model gemini-4-neon-medium/high; custom model wins; invalid/empty effort never adds max/xhigh', async (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-grp-effort-cwd-'))
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }))
  const runOne = async (callArgs) => {
    const fake = makeFakeGeminiSpawn()
    const adapter = createGeminiAdapter({ relayPath: 'relay.py', pythonCandidates: () => ['fake-python'], spawn: fake.spawn })
    const res = await adapter.call({ callerKey: 'ec-group-g-1', cwd, prompt: 'hello', signal: new AbortController().signal, timeoutMs: 5000, ...callArgs })
    return { res, args: fake.calls[0].args }
  }
  const argAfter = (args, flag) => {
    const i = args.indexOf(flag)
    return i >= 0 ? args[i + 1] : null
  }
  // normal → medium.
  let { res, args } = await runOne({ effort: 'medium' })
  assert.equal(res.text, 'gemini effort reply')
  assert.equal(argAfter(args, '--model'), 'gemini-4-neon-medium')
  assert.deepEqual(res.effort, { requested: 'medium', applied: true, level: 'medium', model: 'gemini-4-neon-medium' })
  assert.equal(args.includes('xhigh'), false)
  assert.equal(args.includes('max'), false)
  // complex → high.
  ;({ res, args } = await runOne({ effort: 'high' }))
  assert.equal(argAfter(args, '--model'), 'gemini-4-neon-high')
  assert.deepEqual(res.effort, { requested: 'high', applied: true, level: 'high', model: 'gemini-4-neon-high' })
  assert.equal(args.includes('max'), false)
  // No effort + no custom model → old behavior: no --model at all.
  ;({ res, args } = await runOne({}))
  assert.equal(argAfter(args, '--model'), null)
  assert.equal(res.effort, null)
  // No effort + explicit custom model → custom model kept (old behavior).
  ;({ res, args } = await runOne({ model: 'custom-model' }))
  assert.equal(argAfter(args, '--model'), 'custom-model')
  assert.equal(res.effort, null)
  // Effort + explicit custom model → custom model wins, applied:false + warning.
  ;({ res, args } = await runOne({ model: 'custom-gemini-model', effort: 'high' }))
  assert.equal(argAfter(args, '--model'), 'custom-gemini-model')
  assert.deepEqual(res.effort, { requested: 'high', applied: false, level: null, model: 'custom-gemini-model', warning: '成员已自定义 Gemini 模型，自动档位未覆盖。' })
  assert.equal(args.includes('gemini-4-neon-high'), false)
  // Invalid automatic efforts → no automatic --model, warning, never xhigh/max.
  for (const bad of ['xhigh', 'max', 'low', 'off']) {
    ;({ res, args } = await runOne({ effort: bad }))
    assert.equal(argAfter(args, '--model'), null, 'invalid effort must not add --model: ' + bad)
    assert.equal(res.text, 'gemini effort reply')
    assert.equal(res.effort.applied, false)
    assert.equal(res.effort.warning, 'Gemini 自动档位仅支持 medium/high，已按原模型继续。')
    assert.equal(res.effort.model, null)
    assert.equal(args.join(' ').includes('xhigh'), false)
    assert.equal(args.join(' ').includes('--model max'), false)
  }
  // Always passes caller/source args as before.
  ;({ res, args } = await runOne({ effort: 'medium' }))
  assert.deepEqual(args.slice(1, 8), ['-', '--caller-session', 'ec-group-g-1', '--source', 'employee-center', '--model', 'gemini-4-neon-medium'])
})

test('sticky defaults per provider, never downgrades, synthesis preserves normal and intranet never locks', () => {
  for (const provider of ['codex', 'deepseek', 'gemini']) {
    const initial = buildEffortPlan({ called: [provider] }).byMember[provider]
    assert.equal(initial.effort, provider === 'gemini' ? 'medium' : 'low')
    assert.equal(initial.changed, false)
    const upgrade = { provider, existingLock: initial.lock, level: 'high' }
    assert.deepEqual(resolveStickyMemberEffort({ ...upgrade, synthesis: true }).lock, initial.lock)
    const high = resolveStickyMemberEffort(upgrade)
    assert.equal(high.changed, true)
    assert.equal(high.lock.upgrades, 1)
    assert.deepEqual(resolveStickyMemberEffort({ provider, existingLock: high.lock, level: 'low' }).lock, high.lock)
    const manual = resolveStickyMemberEffort({ provider, level: 'high', manualLock: initial.effort })
    assert.deepEqual(resolveStickyMemberEffort({ ...upgrade, existingLock: manual.lock }).lock, manual.lock)
  }
  const remote = buildEffortPlan({ called: ['deepseek'], channels: { deepseek: 'intranet' } }).byMember.deepseek
  assert.equal(remote.effort, 'uncontrolled')
  assert.equal(remote.lock, null)
})
