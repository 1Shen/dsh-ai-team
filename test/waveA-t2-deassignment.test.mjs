import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createGroupStore } from '../gateway/repo-rooms.mjs'
import { createGroupRunner } from '../gateway/runner.mjs'
import { createGroupResource, GROUP_WRITE_PATHS } from '../gateway/routes-group.mjs'
import { defaultMembersTemplate, resolveRoute, validateAndNormalizeMembers } from '../gateway/routing.mjs'
import { buildSlimMemberPrompt, computeMemberPromptFingerprint } from '../gateway/runner-prompt.mjs'
import * as runnerPrompt from '../gateway/runner-prompt.mjs'

test('waveA T2: unmentioned route calls all enabled local members; keywords never add intranet; @ and override stay explicit', () => {
  const group = { autoCall: true, members: defaultMembersTemplate(), intranetKeywords: ['内网', '测试服'] }
  const plain = resolveRoute(group, '帮我看看这个方案')
  assert.equal(plain.callMode, 'all_unmentioned')
  assert.deepEqual(plain.called, ['deepseek', 'gemini', 'codex'])
  assert.deepEqual(plain.routeReason, ['未指定成员，全员参与'])
  assert.equal(plain.intranetNeeded, false)
  assert.equal(plain.channels.deepseek, 'local')
  assert.equal(plain.channels.gemini, 'agy')
  assert.equal(plain.channels.codex, 'codex')

  const keyword = resolveRoute(group, '只读检查测试服状态')
  assert.equal(keyword.callMode, 'all_unmentioned')
  assert.deepEqual(keyword.called, ['deepseek', 'gemini', 'codex'])
  assert.equal(keyword.channels.ds_intranet, undefined)
  assert.equal(keyword.channels.deepseek, 'local')
  assert.equal(keyword.intranetNeeded, false)

  assert.deepEqual(resolveRoute(group, '出差DS 请检查测试服').called, plain.called)
  assert.deepEqual(resolveRoute(group, '@内网 检查').called, ['ds_intranet'])
  assert.deepEqual(resolveRoute(group, '检查', { members: ['ds_intranet'] }).called, ['ds_intranet'])
  assert.ok(resolveRoute(group, '@all 检查').called.includes('ds_intranet'))

  const disabled = { ...group, members: defaultMembersTemplate().map(m => m.id === 'gemini' ? { ...m, enabled: false } : m) }
  assert.deepEqual(resolveRoute(disabled, '普通消息').called, ['deepseek', 'codex'])

  const onlyIntranet = { autoCall: true, members: defaultMembersTemplate().map(m => ({ ...m, enabled: m.id === 'ds_intranet' })) }
  const only = resolveRoute(onlyIntranet, '普通消息')
  assert.equal(only.callMode, 'all_unmentioned')
  assert.deepEqual(only.called, ['ds_intranet'])
  assert.equal(only.intranetNeeded, true)

  assert.equal(resolveRoute(group, '@Gemini 看下设计').callMode, 'mention')
  assert.deepEqual(resolveRoute(group, '@Gemini 看下设计').called, ['gemini'])
  assert.equal(resolveRoute(group, '@all 一起看').callMode, 'all')
  const overridden = resolveRoute(group, '普通消息', { members: ['codex'] })
  assert.equal(overridden.callMode, 'mention')
  assert.deepEqual(overridden.called, ['codex'])
})

test('waveA T2: defaultCall no longer narrows the route; legacy roleName/prompt/defaultCall stored members stay tolerated', () => {
  const checked = validateAndNormalizeMembers([{
    id: 'deepseek', provider: 'deepseek', displayName: 'DeepSeek',
    roleName: '旧角色', prompt: '旧职责说明', defaultCall: true, enabled: true,
    defaultChannel: 'local', supportedChannels: ['local'],
  }])
  assert.equal(checked.ok, true)
  assert.equal(checked.members[0].roleName, '旧角色')
  assert.equal(checked.members[0].prompt, '旧职责说明')
  assert.equal(checked.members[0].defaultCall, true)
  const group = {
    autoCall: true,
    members: defaultMembersTemplate().map(m => ({ ...m, defaultCall: m.id === 'deepseek' })),
  }
  const r = resolveRoute(group, '随便问点什么')
  assert.equal(r.callMode, 'all_unmentioned')
  assert.deepEqual(r.called, ['deepseek', 'gemini', 'codex'])
})

test('waveA T2: slim prompt drops 分工/role/duty and keeps handoff + intranet rules; persona still injected', () => {
  const group = { name: '去分工群', members: defaultMembersTemplate() }
  const member = { ...defaultMembersTemplate()[0], roleName: '架构/编码/调试/评审', prompt: '负责系统架构设计、编码实现。' }
  const prompt = buildSlimMemberPrompt({ group, member, includeConfig: true, persona: '你是测试人设。', userText: '第一轮任务' })
  assert.ok(prompt.startsWith('[群聊设定 · 去分工群] 规则：不替他人发言，不泄密；长交付落盘 docs/reports/；需交接时末尾附单行 GROUP_HANDOFF。'))
  assert.ok(prompt.includes('ds_intranet 唯一具备内网代码库与内网环境访问权'))
  assert.ok(prompt.includes('严禁交给 "deepseek"'))
  assert.ok(prompt.includes('格式示例：<!-- GROUP_HANDOFF {"to":"<memberId>","task":"<一句话交接任务>","report":"<可选工作区报告路径>","effort":"high"} -->'))
  assert.ok(prompt.includes('[人设]\n你是测试人设。'))
  assert.ok(prompt.endsWith('\n\n第一轮任务'))
  for (const removed of ['分工：', '架构/编码/调试/评审', '负责系统架构设计', '只答自己职责', 'deepseek 负责公网本地', 'gemini 负责规划调研', 'codex 负责编码调试']) {
    assert.equal(prompt.includes(removed), false, 'slim prompt must not carry removed duty text: ' + removed)
  }
  const noConfig = buildSlimMemberPrompt({ group, member, includeConfig: false, userText: '继续' })
  assert.equal(noConfig.includes('[群聊设定'), false)
})

test('waveA T2: prompt fingerprint ignores roleName/prompt and changes only with identity fields', () => {
  const group = { name: '指纹群' }
  const base = { id: 'deepseek', displayName: 'DeepSeek', provider: 'deepseek', roleName: '旧角色', prompt: '旧职责' }
  const fp1 = computeMemberPromptFingerprint({ group, member: base, channel: 'local' })
  const fp2 = computeMemberPromptFingerprint({ group, member: { ...base, roleName: '新角色', prompt: '新职责' }, channel: 'local' })
  assert.equal(fp2, fp1)
  assert.notEqual(computeMemberPromptFingerprint({ group, member: { ...base, displayName: 'DeepSeek 2' }, channel: 'local' }), fp1)
  assert.notEqual(computeMemberPromptFingerprint({ group, member: base, channel: 'intranet' }), fp1)
  assert.notEqual(computeMemberPromptFingerprint({ group: { name: '别的群名' }, member: base, channel: 'local' }), fp1)
})

test('waveA T2: assignment generation prompt/parser/API/route are fully removed', async (t) => {
  for (const name of ['ASSIGNMENT_PROMPT_MAX_CHARS', 'ASSIGNMENT_SUMMARY_MAX_CHARS', 'buildAssignmentGenerationPrompt', 'parseAssignmentDraft']) {
    assert.equal(runnerPrompt[name], undefined, name + ' must be removed from runner-prompt')
  }
  assert.equal(GROUP_WRITE_PATHS.includes('/agy-panel/api/group/assignment/generate'), false)
  const dir = mkdtempSync(join(tmpdir(), 'dsh-waveA-t2-'))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '接口下线群', anchorSessionId: 'anchor-waveA-t2', cwd: dir })
  const runner = createGroupRunner({
    store, autoSeed: false,
    adapters: {
      deepseek: { isAvailable: () => false },
      gemini: { isAvailable: () => false },
      codex: { isAvailable: () => false },
      relay: { isAvailable: () => false },
    },
  })
  t.after(async () => {
    runner.stop()
    await store.flushAll()
    rmSync(dir, { recursive: true, force: true })
  })
  assert.equal(typeof runner.generateAssignmentDraft, 'undefined')
  const api = createGroupResource({ store, runner, server: { getPort: () => 18080, getProtocol: () => 'http:' } })
  const res = await api(new Request('http://127.0.0.1:18080/agy-panel/api/group/assignment/generate', {
    method: 'POST',
    headers: { host: '127.0.0.1:18080', 'content-type': 'application/json', 'x-dsh-employee-center': '1' },
    body: JSON.stringify({ group_id: g.id, prompt: '做开发和评审' }),
  }))
  assert.equal(res.status, 404)
  const body = await res.json()
  assert.equal(body.ok, false)
})
