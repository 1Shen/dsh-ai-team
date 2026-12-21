import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { createGroupStore } from '../group-store.js'
import { createGroupRunner, parseAssignmentDraft, buildAssignmentGenerationPrompt } from '../group-runner.js'
import { createGroupResource } from '../group-routes.js'
import { roomMemberFromEmployee } from '../group-employees.js'
import { getBuiltinPersonaSeeds, defaultPersonaIdsForProvider, resolveToneMode } from '../group-personas.js'
import { defaultRoleTemplatesSeed } from '../group-role-templates.js'

function makeTempDir(prefix = 'dsh-phasec-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function makeReq(method, pathname, { body, headers } = {}) {
  const hdrs = { host: '127.0.0.1:18080', ...(headers || {}) }
  if (body !== undefined) hdrs['content-type'] = 'application/json'
  return { method, url: 'http://127.0.0.1:18080' + pathname, headers: new Headers(hdrs), async text() { return body === undefined ? '' : JSON.stringify(body) } }
}

function makeRunner(store, dir, handlers = {}) {
  const calls = { ds: [], gemini: [], preflight: [], hub: 0 }
  const adapter = (key) => {
    if (handlers[`disable_${key}`]) return null
    if (key === 'deepseek') return {
      isAvailable: () => true,
      async callLocal(args) { calls.ds.push(args); if (typeof handlers.deepseek === 'function') return handlers.deepseek(args); return { text: 'DeepSeek 成员回答' } },
      cancelLocal() {},
    }
    if (key === 'gemini') return {
      isAvailable: () => true,
      async call(args) { calls.gemini.push(args); if (typeof handlers.gemini === 'function') return handlers.gemini(args); return { text: 'Gemini 成员回答' } },
      cancel() {},
    }
    return null
  }
  const adapters = {
    preflight: async (args) => {
      calls.preflight.push(args)
      if (typeof handlers.preflight === 'function') return handlers.preflight(args)
      return { text: JSON.stringify({ needsClarification: false, questions: [], assumptions: [], profileHints: [] }) }
    },
    deepseek: adapter('deepseek'),
    gemini: adapter('gemini'),
    relay: { isAvailable: () => false },
  }
  calls.adapters = adapters
  const runner = createGroupRunner({
    store, autoSeed: false,
    resolveDefaultCwd: async () => dir,
    createHub: async () => { calls.hub += 1; return { sessionId: 'hub-created-' + calls.hub } },
    adapters,
  })
  return { runner, calls }
}

test('persona library: builtin seeds, CRUD/copy/edit/restore/disable/delete, validation and persistence; employee personaIds defaults', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const seeds = getBuiltinPersonaSeeds()
  assert.deepEqual(seeds.map(p => p.id), ['deepseek-work', 'deepseek-casual', 'gemini-work', 'gemini-casual', 'codex-work', 'codex-casual', 'generic-work', 'generic-casual'])
  let list = store.listPersonas()
  assert.equal(list.length, 8)
  assert.equal(list.find(p => p.id === 'deepseek-work').builtin, true)
  assert.equal(list.find(p => p.id === 'generic-work').systemPrompt.includes('协作成员'), true)
  // Save new custom persona with generated id; copy from a seed-ish payload.
  const base = list.find(p => p.id === 'deepseek-work')
  const created = store.savePersona({ name: '自定义工作卡', nickname: '测试称呼', toneMode: 'work', systemPrompt: '自定义工作提示词。', description: '自定义说明' })
  assert.match(created.id, /^custom-[0-9a-f]{6}$/)
  assert.equal(created.builtin, false)
  assert.equal(created.enabled, true)
  // Explicit id custom work/casual allowed.
  const customCasual = store.savePersona({ id: 'my-casual', name: '自定义闲聊卡', toneMode: 'casual', systemPrompt: '自定义闲聊提示词。' })
  assert.equal(customCasual.toneMode, 'casual')
  // Edit builtin name/prompt allowed; tone mode immutable; cannot disable or delete builtin.
  const edited = store.savePersona({ id: 'deepseek-work', name: 'DS 工作卡改名', systemPrompt: '编辑后的工作提示词。' })
  assert.equal(edited.builtin, true)
  assert.equal(edited.systemPrompt, '编辑后的工作提示词。')
  assert.throws(() => store.savePersona({ id: 'deepseek-work', toneMode: 'casual' }), e => e.status === 400 && e.code === 'PERSONA_TONE_IMMUTABLE')
  assert.throws(() => store.savePersona({ id: 'deepseek-work', enabled: false }), e => e.status === 400 && e.code === 'PERSONA_BUILTIN_REQUIRED')
  assert.throws(() => store.deletePersona('deepseek-work'), e => e.status === 400 && e.code === 'PERSONA_BUILTIN_PROTECTED')
  assert.throws(() => store.restorePersonaDefault(created.id), e => e.status === 400 && e.code === 'PERSONA_NOT_BUILTIN')
  // Custom can be disabled and deleted.
  const disabled = store.savePersona({ id: created.id, enabled: false })
  assert.equal(disabled.enabled, false)
  assert.equal(store.deletePersona(customCasual.id).ok, true)
  // Validation failures.
  for (const [raw, code] of [
    [{ id: 'Bad ID', name: 'X', systemPrompt: 'x' }, 'INVALID_PERSONA_ID'],
    [{ name: '', toneMode: 'work', systemPrompt: 'x' }, 'INVALID_PERSONA_NAME'],
    [{ name: 'X', toneMode: 'other', systemPrompt: 'x' }, 'INVALID_PERSONA_TONE'],
    [{ name: 'X', toneMode: 'work', systemPrompt: '' }, 'INVALID_PERSONA_PROMPT'],
    [{ name: 'X', toneMode: 'work', systemPrompt: 'x'.repeat(8001) }, 'INVALID_PERSONA_PROMPT'],
    [{ name: 'X', toneMode: 'work', systemPrompt: 'x', enabled: 'yes' }, 'INVALID_PERSONA_ENABLED'],
  ]) {
    assert.throws(() => store.savePersona(raw), e => e.status === 400 && e.code === code, code)
  }
  // Restore builtin default returns verbatim seed.
  const restored = store.restorePersonaDefault('deepseek-work')
  assert.equal(restored.systemPrompt, base.systemPrompt)
  assert.equal(restored.name, base.name)
  assert.equal(restored.builtin, true)
  await store.flushAll()
  const file = JSON.parse(fs.readFileSync(path.join(dir, 'personas.json'), 'utf8'))
  assert.equal(file.version, 1)
  assert.ok(file.personas.some(p => p.id === created.id && p.enabled === false))
  // Reopen persists edits/custom; builtin seeds are added when missing.
  const store2 = createGroupStore(dir)
  const reopened = store2.listPersonas()
  assert.ok(reopened.some(p => p.id === created.id && p.enabled === false))
  assert.equal(reopened.some(p => p.id === customCasual.id), false)
  // files without BOM? JSON text starts with {
  assert.equal(fs.readFileSync(path.join(dir, 'personas.json'), 'utf8').charCodeAt(0), 0x7b)
  // Employee personaIds defaults by provider; explicit binding saved and immutable shape validated.
  const emps = store2.listEmployees()
  assert.deepEqual(emps.find(e => e.id === 'deepseek').personaIds, { work: 'deepseek-work', casual: 'deepseek-casual' })
  assert.deepEqual(emps.find(e => e.id === 'gemini').personaIds, { work: 'gemini-work', casual: 'gemini-casual' })
  store2.saveEmployee({ id: 'deepseek-extra', displayName: 'DeepSeek Extra', provider: 'deepseek', modelId: 'm' })
  assert.deepEqual(store2.getEmployee('deepseek-extra').personaIds, { work: 'deepseek-work', casual: 'deepseek-casual' })
  const bound = store2.saveEmployee({ id: 'deepseek-extra', personaIds: { work: created.id, casual: '' } })
  assert.deepEqual(bound.personaIds, { work: created.id, casual: '' })
  assert.throws(() => store2.saveEmployee({ id: 'deepseek-extra', personaIds: { work: 'BAD ID' } }), e => e.status === 400 && e.code === 'INVALID_PERSONA_IDS')
  await store2.flushAll()
})

test('persona runtime injection: employee-level custom work/casual cards, forced work priority, generic fallback, intranet work; disabled custom falls back', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir, { env: {} })
  const { runner, calls } = makeRunner(store, dir)
  t.after(() => runner.stop())
  const customWork = store.savePersona({ id: 'custom-work', name: '自定义工作', toneMode: 'work', systemPrompt: 'CUSTOM_WORK_PROMPT_XYZ' })
  const customCasual = store.savePersona({ id: 'custom-casual', name: '自定义闲聊', toneMode: 'casual', systemPrompt: 'CUSTOM_CASUAL_PROMPT_XYZ' })
  void customWork
  // Bind both cards to DeepSeek globally.
  store.saveEmployee({ id: 'deepseek', personaIds: { work: 'custom-work', casual: 'custom-casual' } })
  const g = store.createGroup({ name: '人设注入群', hubSessionId: 'hub-persona', cwd: dir })
  // Only deepseek is default-called.
  const members = g.members.map(m => m.id === 'gemini' ? { ...m, enabled: false } : m)
  store.updateGroup(g.id, { members, toneMode: 'casual' })
  // Casual small talk -> custom casual card.
  const r1 = (await runner.enqueueMessage({ groupId: g.id, text: '今天有点累，随便聊聊吧' })).run
  await runner.waitIdle()
  assert.equal(store.getRun(g.id, r1.id).status, 'done')
  let prompt = calls.ds.slice(-1)[0].prompt
  assert.ok(prompt.includes('CUSTOM_CASUAL_PROMPT_XYZ'))
  assert.equal(prompt.includes('CUSTOM_WORK_PROMPT_XYZ'), false, 'only the hit card is injected')
  assert.equal(prompt.includes('大肥鱼（闲聊模式）'), false)
  // Forced work keyword -> work card even in casual group.
  const r2 = (await runner.enqueueMessage({ groupId: g.id, text: '帮我写代码实现这个需求' })).run
  await runner.waitIdle()
  prompt = calls.ds.slice(-1)[0].prompt
  assert.ok(prompt.includes('CUSTOM_WORK_PROMPT_XYZ'))
  assert.equal(prompt.includes('CUSTOM_CASUAL_PROMPT_XYZ'), false)
  // Disabled custom work card -> fallback to provider default builtin work card (not the disabled prompt).
  store.savePersona({ id: 'custom-work', enabled: false })
  await runner.enqueueMessage({ groupId: g.id, text: '帮我写代码再检查一次' })
  await runner.waitIdle()
  prompt = calls.ds.slice(-1)[0].prompt
  assert.equal(prompt.includes('CUSTOM_WORK_PROMPT_XYZ'), false)
  assert.ok(prompt.includes('你是员工中心的 DeepSeek 成员（工作模式'))
  // Intranet channel always selects work mode (resolveToneMode), even in casual groups.
  const intraTone = resolveToneMode({ group: { toneMode: 'casual' }, member: { provider: 'deepseek', defaultChannel: 'local' }, channel: 'intranet', context: 'member', taskText: '随便聊聊' })
  assert.equal(intraTone.mode, 'work')
  assert.equal(intraTone.forcedReason, 'intranet_channel')
  store.savePersona({ id: 'custom-work', enabled: true })
  // v20: removed HTTP provider is rejected as unsupported (always work tone, no persona identity injected).
  const removedTone = resolveToneMode({ group: { toneMode: 'casual' }, member: { provider: 'openai-compatible', defaultChannel: 'http' }, channel: 'http', context: 'member', taskText: '随便聊聊' })
  assert.equal(removedTone.mode, 'work')
  assert.equal(removedTone.forcedReason, 'unsupported_provider')
  // Gemini keeps its casual/work tone mapping.
  const geminiTone = resolveToneMode({ group: { toneMode: 'casual' }, member: { provider: 'gemini', defaultChannel: 'agy' }, channel: 'agy', context: 'member', taskText: '随便聊聊' })
  assert.equal(geminiTone.mode, 'casual')
  assert.equal(geminiTone.provider, 'gemini')
})

test('assignment inheritance/override/restore: global defaults propagate to inherited rooms, custom overrides stay, restore re-inherits; old rooms inferred', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '分工继承群', hubSessionId: 'hub-assign-inherit', cwd: dir })
  assert.equal(g.members.find(m => m.id === 'deepseek').assignmentCustom, false)
  // Global default edit propagates to inherited member.
  store.saveEmployee({ id: 'deepseek', defaultRoleName: '全局新角色', defaultPrompt: '全局新职责' })
  let meta = store.getGroupMeta(g.id)
  assert.equal(meta.members.find(m => m.id === 'deepseek').roleName, '全局新角色')
  assert.equal(meta.members.find(m => m.id === 'deepseek').prompt, '全局新职责')
  // Room manual override becomes custom and survives later global edits.
  const customMembers = meta.members.map(m => m.id === 'deepseek' ? { ...m, roleName: '本房角色', prompt: '本房职责' } : m)
  store.updateGroup(g.id, { members: customMembers })
  meta = store.getGroupMeta(g.id)
  assert.equal(meta.members.find(m => m.id === 'deepseek').assignmentCustom, true)
  store.saveEmployee({ id: 'deepseek', defaultRoleName: '全局再改角色', defaultPrompt: '全局再改职责' })
  meta = store.getGroupMeta(g.id)
  assert.equal(meta.members.find(m => m.id === 'deepseek').roleName, '本房角色')
  assert.equal(meta.members.find(m => m.id === 'deepseek').prompt, '本房职责')
  // Restore to global default clears override and re-inherits.
  const restoredMembers = meta.members.map(m => m.id === 'deepseek' ? { ...m, assignmentCustom: false, roleName: '全局再改角色', prompt: '全局再改职责' } : m)
  store.updateGroup(g.id, { members: restoredMembers })
  meta = store.getGroupMeta(g.id)
  assert.equal(meta.members.find(m => m.id === 'deepseek').assignmentCustom, false)
  assert.equal(meta.members.find(m => m.id === 'deepseek').roleName, '全局再改角色')
  assert.equal(meta.members.find(m => m.id === 'deepseek').prompt, '全局再改职责')
  store.saveEmployee({ id: 'deepseek', defaultRoleName: '全局第三次角色', defaultPrompt: '全局第三次职责' })
  meta = store.getGroupMeta(g.id)
  assert.equal(meta.members.find(m => m.id === 'deepseek').roleName, '全局第三次角色')
  // New room inherits current global defaults with inherited flag.
  const g2 = store.createGroup({ name: '新房间继承', hubSessionId: 'hub-assign-inherit-2', cwd: dir })
  assert.equal(g2.members.find(m => m.id === 'deepseek').roleName, '全局第三次角色')
  assert.equal(g2.members.find(m => m.id === 'deepseek').assignmentCustom, false)
  // Old stored members without assignmentCustom: equal-to-global inferred inherited, different inferred custom.
  const old = store.createGroup({ name: '旧房迁移', hubSessionId: 'hub-assign-old', cwd: dir })
  await store.flushAll()
  const idxPath = path.join(dir, 'groups-index.json')
  const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'))
  const raw = idx.groups.find(x => x.id === old.id)
  const dsRaw = raw.members.find(m => m.id === 'deepseek')
  dsRaw.roleName = '全局第三次角色'; dsRaw.prompt = '全局第三次职责'; delete dsRaw.assignmentCustom
  const gmRaw = raw.members.find(m => m.id === 'gemini')
  gmRaw.roleName = '旧房各自定义'; gmRaw.prompt = '旧房自定义职责'; delete gmRaw.assignmentCustom
  fs.writeFileSync(idxPath, JSON.stringify(idx, null, 2), 'utf8')
  const store2 = createGroupStore(dir)
  const migrated = store2.getGroupMeta(old.id)
  assert.equal(migrated.members.find(m => m.id === 'deepseek').assignmentCustom, false)
  assert.equal(migrated.members.find(m => m.id === 'gemini').assignmentCustom, true)
  assert.equal(migrated.members.find(m => m.id === 'gemini').roleName, '旧房各自定义')
  await store2.flushAll()
})

test('role templates: builtin seeds, room/global apply matching by employeeId/provider, preview metadata, no member/defaultCall changes, persistence and missing target handling', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  let templates = store.listRoleTemplates()
  assert.deepEqual(templates.map(x => x.id), defaultRoleTemplatesSeed().map(x => x.id))
  assert.deepEqual(templates.map(x => x.id), ['classic-pair', 'pair-review', 'research-write', 'peak-coding-trio'])
  assert.equal(templates.some(x => x.id === 'http-review'), false)
  const g = store.createGroup({ name: '模板群', hubSessionId: 'hub-tpl', cwd: dir })
  const before = store.getGroupMeta(g.id)
  // Apply pair-review to room: both builtin members become custom with roles; defaultCall/enabled unchanged.
  const resRoom = store.applyRoleTemplateToGroup(g.id, 'pair-review')
  assert.equal(resRoom.applied.length, 2)
  assert.deepEqual(resRoom.applied.map(x => x.targetId), ['deepseek', 'gemini'])
  assert.equal(resRoom.skipped.length, 0)
  const after = store.getGroupMeta(g.id)
  assert.equal(after.members.find(m => m.id === 'deepseek').roleName, '实现 / 调试')
  assert.equal(after.members.find(m => m.id === 'gemini').roleName, '独立评审 / 风险检查')
  assert.equal(after.members.find(m => m.id === 'deepseek').assignmentCustom, true)
  assert.equal(after.members.find(m => m.id === 'gemini').assignmentCustom, true)
  assert.deepEqual(after.members.map(m => [m.id, m.defaultCall, m.enabled]), before.members.map(m => [m.id, m.defaultCall, m.enabled]))
  assert.equal(after.members.length, before.members.length, 'template never adds/removes members')
  // Classic pair on a room missing Gemini: applies DeepSeek, skips Gemini with reason.
  const g2 = store.createGroup({ name: '缺员工模板群', hubSessionId: 'hub-tpl-2', cwd: dir })
  store.updateGroup(g2.id, { members: g2.members.filter(m => m.id === 'deepseek') })
  const res2 = store.applyRoleTemplateToGroup(g2.id, 'classic-pair')
  assert.equal(res2.applied.length, 1)
  assert.equal(res2.applied[0].targetId, 'deepseek')
  assert.equal(res2.skipped.length, 1)
  assert.equal(res2.skipped[0].employeeId, 'gemini')
  assert.equal(res2.skipped[0].reason, 'no_matching_member')
  assert.equal(store.getGroupMeta(g2.id).members[0].roleName, '规划/架构/编码/整合')
  // Apply as global default: updates matching global employees; inherited rooms reflect, custom overrides stay.
  const customG = store.getGroupMeta(g.id)
  const dsGlobalDefaults = store.getEmployee('deepseek')
  store.updateGroup(g.id, { members: customG.members.map(m => m.id === 'gemini' ? { ...m, roleName: '本房Gemini自定义', prompt: '本房Gemini职责', assignmentCustom: true } : { ...m, roleName: dsGlobalDefaults.defaultRoleName, prompt: dsGlobalDefaults.defaultPrompt, assignmentCustom: false }) })
  const resGlobal = store.applyRoleTemplateToGlobal('pair-review')
  assert.equal(resGlobal.applied.length, 2)
  const emps = store.listEmployees()
  assert.equal(emps.find(e => e.id === 'deepseek').defaultRoleName, '实现 / 调试')
  assert.equal(emps.find(e => e.id === 'gemini').defaultRoleName, '独立评审 / 风险检查')
  const gAfterGlobal = store.getGroupMeta(g.id)
  assert.equal(gAfterGlobal.members.find(m => m.id === 'deepseek').roleName, '实现 / 调试')
  assert.equal(gAfterGlobal.members.find(m => m.id === 'deepseek').assignmentCustom, false)
  assert.equal(gAfterGlobal.members.find(m => m.id === 'gemini').roleName, '本房Gemini自定义', 'room override not overwritten by global template')
  // Custom template file edit preserved + included; missing target handling.
  await store.flushAll()
  const tplFile = JSON.parse(fs.readFileSync(path.join(dir, 'role-templates.json'), 'utf8'))
  tplFile.templates.push({ id: 'custom-template', name: '自定义模板', description: '手工编辑', builtin: false, roles: [{ employeeId: 'deepseek', roleName: '自定义角色', prompt: '自定义职责' }, { provider: 'openai-compatible', roleName: 'HTTP 外部角色', prompt: '外部职责' }] })
  tplFile.templates.push({ id: 'ghost-template', name: '无匹配模板', description: '缺失员工', builtin: false, roles: [{ employeeId: 'ghost', roleName: '幽灵', prompt: '不存在' }] })
  tplFile.templates.push({ id: 'http-review', name: '旧 HTTP 模板', description: '旧版残留', builtin: true, roles: [{ provider: 'openai-compatible', roleName: '独立评审', prompt: '旧职责' }] })
  fs.writeFileSync(path.join(dir, 'role-templates.json'), JSON.stringify(tplFile, null, 2), 'utf8')
  const store3 = createGroupStore(dir)
  templates = store3.listRoleTemplates()
  assert.ok(templates.some(x => x.id === 'custom-template'))
  assert.equal(templates.some(x => x.id === 'http-review'), false, 'legacy HTTP template ignored on load')
  assert.deepEqual(templates.find(x => x.id === 'custom-template').roles.map(r => r.roleName), ['自定义角色'], 'legacy HTTP role filtered out')
  assert.equal(templates.length, defaultRoleTemplatesSeed().length + 2)
  const custRes = store3.applyRoleTemplateToGroup(g2.id, 'custom-template')
  assert.equal(custRes.applied.length, 1)
  assert.equal(custRes.skipped.length, 0)
  assert.throws(() => store3.applyRoleTemplateToGroup(g.id, 'nope'), e => e.status === 404 && e.code === 'ROLE_TEMPLATE_NOT_FOUND')
  assert.throws(() => store3.applyRoleTemplateToGlobal('ghost-template'), e => e.status === 400 && e.code === 'ROLE_TEMPLATE_NO_MATCH')
  await store3.flushAll()
})

test('assignment draft generation: one default-member call, controlled JSON, auto/explicit matching, no writes until user applies; validation/timeouts/errors; Gemini default works', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '分工生成群', hubSessionId: 'hub-gen', cwd: dir })
  // This part of the test covers the DeepSeek default-member path explicitly;
  // v21 makes Gemini the default (covered by the Gemini section below).
  store.updateGroup(g.id, { members: g.members.map(m => ({ ...m, defaultCall: m.id === 'deepseek' })) })
  let dsCalls = 0
  const { runner, calls } = makeRunner(store, dir, {
    deepseek: async () => {
      dsCalls += 1
      return {
        text: JSON.stringify({
          summary: '两人配合开发与评审。',
          assignments: [
            { employeeId: 'gemini', roleName: '独立评审', prompt: '负责评审与风险检查。' },
            { roleName: '实现', prompt: '负责实现与调试。' },
          ],
        }),
      }
    },
  })
  t.after(() => runner.stop())
  const before = store.getGroupMeta(g.id)
  const draftRes = await runner.generateAssignmentDraft({ groupId: g.id, prompt: '两个人配合做开发和代码审查' })
  assert.equal(dsCalls, 1, 'generation calls default member adapter exactly once')
  assert.equal(calls.gemini.length, 0)
  assert.equal(calls.hub, 1, 'generation lazily creates the independent clarify session')
  assert.equal(calls.ds[0].sessionId, 'hub-created-1')
  assert.notEqual(calls.ds[0].sessionId, 'hub-gen', 'generation never uses the normal group session S')
  assert.equal(store.getGroupMeta(g.id).clarifySessionId, 'hub-created-1')
  assert.equal(store.getGroupMeta(g.id).anchorSessionId, 'hub-gen')
  assert.equal(store.getGroupMeta(g.id).hubSessionId, undefined)
  assert.ok(typeof draftRes.draft.summary === 'string' && draftRes.draft.summary.includes('配合'))
  assert.equal(draftRes.draft.assignments.length, 2)
  assert.equal(draftRes.draft.assignments[0].employeeId, 'gemini')
  assert.equal(draftRes.draft.assignments[0].matchStatus, 'explicit')
  assert.equal(draftRes.draft.assignments[1].employeeId, 'deepseek', 'omitted employeeId auto-matches remaining enabled member in room order')
  assert.equal(draftRes.draft.assignments[1].matchStatus, 'auto')
  assert.equal(draftRes.executor.id, 'deepseek')
  assert.ok(calls.ds[0].prompt.includes('id=deepseek') && calls.ds[0].prompt.includes('id=gemini') && calls.ds[0].prompt.includes('"assignments"'))
  assert.ok(calls.ds[0].prompt.includes('两个人配合做开发和代码审查'))
  // No config/memory writes from generation.
  assert.deepEqual(store.getGroupMeta(g.id).members.map(m => [m.id, m.roleName, m.prompt, m.assignmentCustom]), before.members.map(m => [m.id, m.roleName, m.prompt, m.assignmentCustom]))
  assert.equal(store.allMemoriesRaw().length, 0)
  // Unknown employeeId is reported, not auto-installed; duplicate is flagged.
  const parsedUnknown = parseAssignmentDraft(JSON.stringify({ summary: 's', assignments: [{ employeeId: 'new-hire', roleName: '新岗位', prompt: '需要先添加员工。' }, { employeeId: 'deepseek', roleName: 'A', prompt: 'p' }, { employeeId: 'deepseek', roleName: 'B', prompt: 'p' }] }), before)
  assert.equal(parsedUnknown.ok, true)
  assert.equal(parsedUnknown.draft.assignments[0].matchStatus, 'unmatched')
  assert.equal(parsedUnknown.draft.assignments[0].employeeId, '')
  assert.ok(parsedUnknown.draft.assignments[0].matchNote.includes('员工管理'))
  assert.equal(parsedUnknown.draft.assignments[1].matchStatus, 'explicit')
  assert.equal(parsedUnknown.draft.assignments[2].matchStatus, 'duplicate')
  // Invalid JSON / bad fields -> controlled 422, never writes.
  const badRunner = makeRunner(store, dir, { deepseek: async () => ({ text: 'not json' }) })
  t.after(() => badRunner.runner.stop())
  await assert.rejects(() => badRunner.runner.generateAssignmentDraft({ groupId: g.id, prompt: '生成分工' }), e => e.status === 422 && e.code === 'ASSIGNMENT_GENERATE_INVALID')
  const badFields = makeRunner(store, dir, { deepseek: async () => ({ text: JSON.stringify({ summary: 'x', assignments: [{ roleName: '超长'.repeat(40), prompt: 'ok' }] }) }) })
  t.after(() => badFields.runner.stop())
  await assert.rejects(() => badFields.runner.generateAssignmentDraft({ groupId: g.id, prompt: '生成分工' }), e => e.status === 422 && e.code === 'ASSIGNMENT_GENERATE_INVALID')
  // Empty prompt -> 400; failure -> 503; timeout -> 504; exactly one adapter call per attempt.
  await assert.rejects(() => runner.generateAssignmentDraft({ groupId: g.id, prompt: '   ' }), e => e.status === 400 && e.code === 'EMPTY_ASSIGNMENT_PROMPT')
  const failRunner = makeRunner(store, dir, { deepseek: async () => { throw new Error('boom') } })
  t.after(() => failRunner.runner.stop())
  await assert.rejects(() => failRunner.runner.generateAssignmentDraft({ groupId: g.id, prompt: '生成分工' }), e => e.status === 503 && e.code === 'ASSIGNMENT_GENERATE_FAILED')
  const timeoutRunner = makeRunner(store, dir, { deepseek: async () => { throw Object.assign(new Error('timeout'), { name: 'TimeoutError' }) } })
  t.after(() => timeoutRunner.runner.stop())
  await assert.rejects(() => timeoutRunner.runner.generateAssignmentDraft({ groupId: g.id, prompt: '生成分工' }), e => e.status === 504 && e.code === 'ASSIGNMENT_GENERATE_TIMEOUT')
  // Default member is Gemini: uses Gemini adapter (independent assignment caller); DeepSeek not called.
  const gm = store.getGroupMeta(g.id)
  store.updateGroup(g.id, { members: gm.members.map(m => ({ ...m, defaultCall: m.id === 'gemini' })) })
  const geminiRunner = makeRunner(store, dir, { gemini: async () => ({ text: JSON.stringify({ summary: 'Gemini 草案', assignments: [{ employeeId: 'gemini', roleName: 'Gemini 独立评审', prompt: '给出第二意见。' }] }) }) })
  t.after(() => geminiRunner.runner.stop())
  const geminiDraft = await geminiRunner.runner.generateAssignmentDraft({ groupId: g.id, prompt: '让 Gemini 员工做独立评审' })
  assert.equal(geminiRunner.calls.gemini.length, 1)
  assert.equal(geminiRunner.calls.ds.length, 0)
  assert.equal(geminiDraft.draft.assignments[0].employeeId, 'gemini')
  assert.equal(geminiDraft.executor.provider, 'gemini')
  assert.equal(geminiDraft.executor.id, 'gemini')
  // Prompt builder itself is pure and bounded.
  const built = buildAssignmentGenerationPrompt({ group: store.getGroupMeta(g.id), prompt: '目标' })
  assert.ok(built.includes('只返回 JSON object') && built.includes('Gemini'))
})

test('Phase C routes: personas GET/save/restore/delete, role templates GET/apply (room/global), assignment generate, CSRF guard', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: 'Phase C 路由群', hubSessionId: 'hub-phase-c-routes', cwd: dir })
  let genCalls = 0
  const runner = {
    capabilities: () => ({}),
    testEmployeeConnection: async () => ({ ok: true }),
    generateAssignmentDraft: async ({ groupId, prompt }) => {
      genCalls += 1
      assert.equal(groupId, g.id)
      assert.equal(prompt, '做开发与审查')
      return { draft: { summary: '草案', assignments: [{ employeeId: 'deepseek', displayName: 'DeepSeek', roleName: '实现', prompt: '负责实现', matchStatus: 'explicit', matchNote: '' }] }, executor: { id: 'deepseek', displayName: 'DeepSeek', provider: 'deepseek', channel: 'local' } }
    },
  }
  const resource = createGroupResource({ store, runner, server: { getPort: () => 18080, getProtocol: () => 'http:' } })
  const headers = { origin: 'http://127.0.0.1:18080', 'x-dsh-employee-center': '1' }
  let r = await resource(makeReq('GET', '/agy-panel/api/personas', { headers: { origin: 'http://127.0.0.1:18080' } }))
  assert.equal(r.status, 200)
  let body = await r.json()
  assert.equal(body.ok, true)
  assert.equal(body.personas.length, 8)
  assert.ok(fs.existsSync(path.join(dir, 'personas.json')), 'opening persona library materializes editable personas.json seed file')
  // save custom persona
  r = await resource(makeReq('POST', '/agy-panel/api/personas/save', { headers, body: { persona: { id: 'route-persona', name: '路由人设', toneMode: 'casual', systemPrompt: 'ROUTE_PERSONA_PROMPT' } } }))
  assert.equal(r.status, 200)
  assert.equal((await r.json()).persona.id, 'route-persona')
  // invalid persona -> 400 controlled
  r = await resource(makeReq('POST', '/agy-panel/api/personas/save', { headers, body: { persona: { id: 'route-persona', name: '路由人设', toneMode: 'casual', systemPrompt: '' } } }))
  assert.equal(r.status, 400)
  assert.equal((await r.json()).code, 'INVALID_PERSONA_PROMPT')
  // builtin restore
  r = await resource(makeReq('POST', '/agy-panel/api/personas/restore', { headers, body: { id: 'deepseek-work' } }))
  assert.equal(r.status, 200)
  // delete custom; builtin protected
  r = await resource(makeReq('POST', '/agy-panel/api/personas/delete', { headers, body: { id: 'route-persona' } }))
  assert.equal(r.status, 200)
  r = await resource(makeReq('POST', '/agy-panel/api/personas/delete', { headers, body: { id: 'deepseek-work' } }))
  assert.equal(r.status, 400)
  // templates list + apply room + apply global
  r = await resource(makeReq('GET', '/agy-panel/api/role-templates', { headers: { origin: 'http://127.0.0.1:18080' } }))
  assert.equal(r.status, 200)
  assert.ok((await r.json()).templates.some(x => x.id === 'classic-pair'))
  assert.ok(fs.existsSync(path.join(dir, 'role-templates.json')), 'opening template library materializes editable role-templates.json seed file')
  r = await resource(makeReq('POST', '/agy-panel/api/role-templates/apply', { headers, body: { templateId: 'pair-review', scope: 'room', group_id: g.id } }))
  assert.equal(r.status, 200)
  body = await r.json()
  assert.equal(body.ok, true)
  assert.equal(body.scope, 'room')
  assert.equal(body.applied.length, 2)
  assert.equal(body.group.members.find(m => m.id === 'deepseek').roleName, '实现 / 调试')
  assert.equal(body.group.members.find(m => m.id === 'deepseek').assignmentCustom, true)
  r = await resource(makeReq('POST', '/agy-panel/api/role-templates/apply', { headers, body: { templateId: 'research-write', scope: 'global' } }))
  assert.equal(r.status, 200)
  assert.equal((await r.json()).scope, 'global')
  assert.equal(store.listEmployees().find(e => e.id === 'deepseek').defaultRoleName, '成稿 / 整合')
  // unknown template controlled 404
  r = await resource(makeReq('POST', '/agy-panel/api/role-templates/apply', { headers, body: { templateId: 'missing-tpl', scope: 'global' } }))
  assert.equal(r.status, 404)
  assert.equal((await r.json()).code, 'ROLE_TEMPLATE_NOT_FOUND')
  // assignment generate route
  r = await resource(makeReq('POST', '/agy-panel/api/group/assignment/generate', { headers, body: { group_id: g.id, prompt: '做开发与审查' } }))
  assert.equal(r.status, 200)
  body = await r.json()
  assert.equal(body.ok, true)
  assert.equal(body.draft.assignments[0].roleName, '实现')
  assert.equal(genCalls, 1)
  // Memory list stays memory-only (no habit feedback fields after v18 slimming).
  store.appendMessage(g.id, { role: 'user', text: '嗯，这个这个方案先看看' })
  r = await resource(makeReq('GET', `/agy-panel/api/group/memory/list?group_id=${encodeURIComponent(g.id)}`, { headers: { origin: 'http://127.0.0.1:18080' } }))
  assert.equal(r.status, 200)
  body = await r.json()
  assert.equal(body.habitFeedback, undefined)
  assert.equal(body.habitStats, undefined)
  // CSRF / cross-origin guard on Phase C writes.
  r = await resource(makeReq('POST', '/agy-panel/api/personas/save', { headers: { origin: 'http://evil.test' }, body: { id: 'x' } }))
  assert.equal(r.status, 403)
  r = await resource(makeReq('POST', '/agy-panel/api/group/assignment/generate', { headers: { origin: 'http://evil.test' }, body: { group_id: g.id, prompt: 'x' } }))
  assert.equal(r.status, 403)
  await store.flushAll()
})

test('GET /api/group/memory/list is strictly read-only: never getContextData/syncTurnCards/getMessagesPage, and does not dirty room data file', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '只读记忆列表群', hubSessionId: 'hub-ro-list', cwd: dir })
  store.appendMessage(g.id, { role: 'user', text: '嗯，这个这个方案先看看，记录一条用户消息' })
  await store.flushAll()
  const dataPath = path.join(dir, 'groups', `${g.id}.json`)
  const beforeBytes = fs.readFileSync(dataPath)
  let contextDataCalls = 0
  let syncCalls = 0
  let pageCall
  const origGetContextData = store.getContextData
  const origSyncTurnCards = store.syncTurnCards
  const origGetMessagesPage = store.getMessagesPage
  store.getContextData = function (...args) { contextDataCalls += 1; return origGetContextData.apply(store, args) }
  if (typeof origSyncTurnCards === 'function') store.syncTurnCards = function (...args) { syncCalls += 1; return origSyncTurnCards.apply(store, args) }
  store.getMessagesPage = function (...args) { pageCall = true; return origGetMessagesPage.apply(store, args) }
  const runner = { capabilities: () => ({}), testEmployeeConnection: async () => ({ ok: true }) }
  const resource = createGroupResource({ store, runner, server: { getPort: () => 18080, getProtocol: () => 'http:' } })
  const res = await resource(makeReq('GET', `/agy-panel/api/group/memory/list?group_id=${encodeURIComponent(g.id)}`, { headers: { origin: 'http://127.0.0.1:18080' } }))
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.equal(body.ok, true)
  assert.equal(contextDataCalls, 0, 'GET must not call getContextData (it can sync/write turn cards)')
  assert.equal(syncCalls, 0, 'GET must not call syncTurnCards')
  assert.equal(typeof pageCall, 'undefined', 'GET no longer reads messages for habit stats')
  assert.equal(body.habitStats, undefined)
  await new Promise(resolve => setTimeout(resolve, 30))
  const afterBytes = fs.readFileSync(dataPath)
  assert.equal(Buffer.compare(beforeBytes, afterBytes), 0, 'room data file bytes must be unchanged after read-only GET')
  store.getContextData = origGetContextData
  if (typeof origSyncTurnCards === 'function') store.syncTurnCards = origSyncTurnCards
  store.getMessagesPage = origGetMessagesPage
  await store.flushAll()
})

test('assignment generation returns 409 GROUP_BUSY while the room is running (no adapter call) and uses the independent clarify session afterwards', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  let releaseMember
  let startedResolve
  const started = new Promise(resolve => { startedResolve = resolve })
  let callCount = 0
  const { runner, calls } = makeRunner(store, dir, {
    deepseek: async () => {
      callCount += 1
      if (callCount === 1) {
        startedResolve()
        return await new Promise(resolve => { releaseMember = () => resolve({ text: '运行中的成员回答' }) })
      }
      return { text: JSON.stringify({ summary: '空闲后生成的草案', assignments: [{ employeeId: 'deepseek', roleName: '实现', prompt: '负责实现与调试。' }] }) }
    },
  })
  t.after(() => runner.stop())
  const g = store.createGroup({ name: '生成避让运行群', hubSessionId: 'hub-generation-busy', cwd: dir })
  // DeepSeek is the explicit default-member path under test here (v21 default is Gemini).
  store.updateGroup(g.id, { members: g.members.map(m => ({ ...m, defaultCall: m.id === 'deepseek' })) })
  const run = (await runner.enqueueMessage({ groupId: g.id, text: '先执行一个正在运行的任务' })).run
  await started
  assert.equal(calls.ds.length, 1)
  await assert.rejects(() => runner.generateAssignmentDraft({ groupId: g.id, prompt: '两个人配合做开发与评审' }), e => e.status === 409 && e.code === 'GROUP_BUSY' && e.message.includes('本群正在运行中'))
  assert.equal(calls.ds.length, 1, 'busy rejection must not call any model adapter')
  assert.equal(calls.hub, 0, 'busy rejection must not create a clarify hub')
  releaseMember()
  await runner.waitIdle()
  assert.equal(store.getRun(g.id, run.id).status, 'done')
  // After the run finishes, generation uses the independent clarify session, never hubSessionId.
  const draft = await runner.generateAssignmentDraft({ groupId: g.id, prompt: '两个人配合做开发与评审' })
  assert.equal(draft.draft.summary, '空闲后生成的草案')
  assert.equal(calls.ds.length, 2)
  assert.equal(calls.hub, 1, 'a separate clarify session is lazily created')
  assert.equal(calls.ds[1].sessionId, 'hub-created-1')
  assert.notEqual(calls.ds[1].sessionId, 'hub-generation-busy')
  assert.equal(store.getGroupMeta(g.id).clarifySessionId, 'hub-created-1')
  assert.equal(store.getGroupMeta(g.id).anchorSessionId, 'hub-generation-busy', 'the normal group session S is untouched')
  await store.flushAll()
})
