import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createGroupStore, validateAndNormalizeMembers } from '../gateway/repo-rooms.mjs'
import { createGroupResource } from '../gateway/routes-group.mjs'
import {
  roomMemberFromEmployee,
  publicEmployee,
  validateAndNormalizeEmployee,
  defaultEmployeeSeed,
  providerDefaultChannel,
  providerAllowedChannels,
  providerDefaultDisplayName,
  EMPLOYEE_PROVIDERS,
  BUILTIN_EMPLOYEE_IDS,
} from '../gateway/employees.mjs'

function makeTempDir(prefix = 'dsh-employees-phaseb-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function makeReq(method, pathname, { body, headers } = {}) {
  const hdrs = { host: '127.0.0.1:18080', ...(headers || {}) }
  if (body !== undefined) hdrs['content-type'] = 'application/json'
  return { method, url: 'http://127.0.0.1:18080' + pathname, headers: new Headers(hdrs), async text() { return body === undefined ? '' : JSON.stringify(body) } }
}

test('global employees: builtin seeds, builtin save/persist/public shape; removed HTTP provider rejected and legacy records ignored on read', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const initial = store.listEmployees()
  assert.deepEqual(initial.map(e => e.id), ['deepseek', 'ds_intranet', 'gemini', 'codex'])
  assert.equal(initial[0].builtin, true)
  assert.equal(initial[0].defaultRoleName, '架构/编码/调试/评审')
  assert.equal(initial[2].defaultRoleName, '规划/调研/设计/整合')
  // New built-in ChatGPT (codex) employee seed.
  const codexSeed = initial[3]
  assert.equal(codexSeed.displayName, 'ChatGPT')
  assert.equal(codexSeed.provider, 'codex')
  assert.equal(codexSeed.modelId, 'gpt-6.3-astra')
  assert.equal(codexSeed.defaultChannel, 'codex')
  assert.deepEqual(codexSeed.supportedChannels, ['codex'])
  assert.equal(codexSeed.enabled, true)
  assert.equal(codexSeed.builtin, true)
  assert.equal(codexSeed.defaultRoleName, '编码/实现/调试（峰期主力）')
  assert.equal(codexSeed.defaultPrompt, '负责编码实现、调试排错与工程交付；在 DeepSeek 峰期且配额充足时作为优先编码主力单人承接，仅在明确要求时参与交叉评审。')
  assert.equal(codexSeed.personaFile, 'codex.md')
  // v20: HTTP employees are removed; saving one is rejected with a controlled error.
  assert.throws(() => store.saveEmployee({
    id: 'http-a', displayName: 'HTTP A', provider: 'openai-compatible', modelId: 'model-a',
    http: { baseUrl: 'http://127.0.0.1:11434/v1/', apiKeyEnv: 'MY_HTTP_KEY' },
  }), e => e.status === 400 && e.code === 'INVALID_PROVIDER')
  // Builtin edits allowed for displayName/defaultRoleName/modelId; provider/channels immutable.
  const ds = store.getEmployee('deepseek')
  assert.throws(() => store.saveEmployee({ id: 'deepseek', provider: 'gemini' }), e => e.status === 400 && e.code === 'EMPLOYEE_PROVIDER_IMMUTABLE')
  const dsUpdated = store.saveEmployee({ id: 'deepseek', displayName: 'DeepSeek 自定义名', supportedChannels: ['http'], defaultChannel: 'http', modelId: 'ds-model' })
  assert.equal(dsUpdated.displayName, 'DeepSeek 自定义名')
  assert.equal(dsUpdated.provider, 'deepseek', 'builtin provider immutable')
  assert.deepEqual(dsUpdated.supportedChannels, ds.supportedChannels)
  assert.equal(dsUpdated.defaultChannel, ds.defaultChannel)
  assert.equal(dsUpdated.modelId, 'ds-model')
  assert.equal(dsUpdated.defaultRoleName, ds.defaultRoleName, 'unspecified defaultRoleName kept')
  // Additional custom preset of a supported provider is allowed and can be deleted.
  const extra = store.saveEmployee({ id: 'deepseek-2', displayName: 'DeepSeek 2', provider: 'deepseek' })
  assert.equal(extra.builtin, false)
  await store.flushAll()
  const raw = JSON.parse(fs.readFileSync(path.join(dir, 'employees.json'), 'utf8'))
  assert.ok(raw.employees.some(e => e.id === 'deepseek-2'))
  // Reopen from disk.
  const store2 = createGroupStore(dir)
  assert.equal(store2.getEmployee('deepseek').displayName, 'DeepSeek 自定义名')
  assert.equal(store2.deleteEmployee('deepseek-2').ok, true)
  assert.equal(store2.getEmployee('deepseek-2'), null)
  // Builtin cannot be deleted.
  assert.throws(() => store2.deleteEmployee('deepseek'), e => e.status === 400 && e.code === 'EMPLOYEE_BUILTIN_PROTECTED')
  // Legacy on-disk HTTP employee entries are silently ignored on read (no migration, no crash).
  await store2.flushAll()
  const raw2 = JSON.parse(fs.readFileSync(path.join(dir, 'employees.json'), 'utf8'))
  raw2.employees.push({ id: 'http-legacy', displayName: 'HTTP Legacy', provider: 'openai-compatible', modelId: 'm', http: { baseUrl: 'http://127.0.0.1:11434/v1', apiKeyEnv: 'MY_HTTP_KEY' } })
  fs.writeFileSync(path.join(dir, 'employees.json'), JSON.stringify(raw2, null, 2), 'utf8')
  const store3 = createGroupStore(dir)
  assert.deepEqual(store3.listEmployees().map(e => e.id).sort(), ['codex', 'deepseek', 'ds_intranet', 'gemini'])
  assert.equal(store3.getEmployee('http-legacy'), null)
  await store3.flushAll()
})

test('global employees validation: invalid ids/provider, model, name/role/prompt limits, enabled', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const base = { id: 'custom-deepseek', displayName: 'Custom', provider: 'deepseek', modelId: 'm' }
  const cases = [
    [{ ...base, id: 'Bad ID' }, 'INVALID_EMPLOYEE_ID'],
    [{ ...base, id: 'x' }, 'INVALID_EMPLOYEE_ID'],
    [{ ...base, provider: 'openai-compatible' }, 'INVALID_PROVIDER'],
    [{ ...base, provider: 'openai' }, 'INVALID_PROVIDER'],
    [{ ...base, displayName: '' }, 'INVALID_EMPLOYEE_NAME'],
    [{ ...base, displayName: '长'.repeat(41) }, 'INVALID_EMPLOYEE_NAME'],
    [{ ...base, defaultRoleName: '长'.repeat(61) }, 'INVALID_EMPLOYEE_ROLE'],
    [{ ...base, defaultPrompt: '长'.repeat(4001) }, 'INVALID_EMPLOYEE_PROMPT'],
    [{ ...base, modelId: 'm'.repeat(81) }, 'INVALID_EMPLOYEE_MODEL'],
    [{ ...base, enabled: 'yes' }, 'INVALID_EMPLOYEE_ENABLED'],
  ]
  for (const [input, code] of cases) {
    assert.throws(() => store.saveEmployee(input), e => e.status === 400 && e.code === code, JSON.stringify({ id: input.id, code }))
  }
  store.saveEmployee(base)
  assert.throws(() => store.saveEmployee({ id: 'custom-deepseek', provider: 'gemini' }), e => e.code === 'EMPLOYEE_PROVIDER_IMMUTABLE')
  // DeepSeek channel defaults.
  const extra = store.saveEmployee({ id: 'deepseek-2', displayName: 'DeepSeek 2', provider: 'deepseek' })
  assert.equal(extra.defaultChannel, 'local')
  assert.deepEqual(extra.supportedChannels, ['local'])
  assert.equal(extra.builtin, false)
  // roomMemberFromEmployee returns null for removed providers (callers skip them).
  assert.equal(roomMemberFromEmployee({ id: 'http-x', provider: 'openai-compatible', displayName: 'HTTP X' }), null)
})

test('employee routes: GET list, save/delete; removed /api/employees/test returns 404; group update sets synthesisExecutor and ignores legacy preflightExecutor', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const runner = { capabilities: () => ({}) }
  const resource = createGroupResource({ store, runner, server: { getPort: () => 18080, getProtocol: () => 'http:' } })
  const headers = { origin: 'http://127.0.0.1:18080', 'x-dsh-employee-center': '1' }
  const saveRes = await resource(makeReq('POST', '/agy-panel/api/employees/save', { headers, body: { employee: { id: 'deepseek-route', displayName: 'DeepSeek Route', provider: 'deepseek', modelId: 'm' } } }))
  assert.equal(saveRes.status, 200)
  const saved = (await saveRes.json()).employee
  assert.equal(saved.id, 'deepseek-route')
  assert.equal(saved.provider, 'deepseek')
  const listRes = await resource(makeReq('GET', '/agy-panel/api/employees', { headers: { origin: 'http://127.0.0.1:18080' } }))
  assert.equal(listRes.status, 200)
  const list = (await listRes.json()).employees
  assert.ok(list.some(e => e.id === 'deepseek-route'))
  // v20: HTTP connection test endpoint removed.
  const testRes = await resource(makeReq('POST', '/agy-panel/api/employees/test', { headers, body: { employee: saved } }))
  assert.equal(testRes.status, 404)
  // Saving an HTTP employee via route is rejected as a controlled 400.
  const httpSave = await resource(makeReq('POST', '/agy-panel/api/employees/save', { headers, body: { employee: { id: 'http-route', displayName: 'HTTP Route', provider: 'openai-compatible', modelId: 'm' } } }))
  assert.equal(httpSave.status, 400)
  // Cross-origin / missing CSRF rejected on employee writes.
  const bad = await resource(makeReq('POST', '/agy-panel/api/employees/save', { headers: { origin: 'http://evil.test' }, body: { id: 'x' } }))
  assert.equal(bad.status, 403)
  // Add the custom deepseek preset as a member and set synthesisExecutor to it; legacy preflightExecutor is silently ignored.
  const g = store.createGroup({ name: '执行者动态群', anchorSessionId: 'hub-exec', cwd: dir })
  const member = roomMemberFromEmployee(saved)
  const members = g.members.map(m => m.id === 'deepseek' ? { ...m, enabled: false, defaultCall: false } : m).concat([member])
  const upd = await resource(makeReq('POST', '/agy-panel/api/group/update', { headers, body: { group_id: g.id, members, synthesisExecutor: 'deepseek-route', preflightExecutor: 'deepseek-route' } }))
  assert.equal(upd.status, 200)
  const ug = (await upd.json()).group
  assert.equal(ug.synthesisExecutor, 'deepseek-route')
  assert.equal(ug.preflightExecutor, undefined)
  const badExec = await resource(makeReq('POST', '/agy-panel/api/group/update', { headers, body: { group_id: g.id, preflightExecutor: 'nope' } }))
  assert.equal(badExec.status, 200)
  assert.equal(store.getGroupMeta(g.id).preflightExecutor, undefined)
  const delRes = await resource(makeReq('POST', '/agy-panel/api/employees/delete', { headers, body: { id: 'deepseek-route' } }))
  assert.equal(delRes.status, 200)
  // After global deletion, room history stays but runtime member is unavailable with employeeMissing flag.
  const detail = store.getGroupDetail(g.id)
  const lost = detail.members.find(m => m.id === 'deepseek-route')
  assert.ok(lost)
  assert.equal(lost.enabled, false)
  assert.equal(lost.employeeMissing, true)
  const delBuiltin = await resource(makeReq('POST', '/agy-panel/api/employees/delete', { headers, body: { id: 'deepseek' } }))
  assert.equal(delBuiltin.status, 400)
})

test('global employee disabled state overlays room availability without deleting history; old rooms normalize synthesisExecutor and ignore legacy preflightExecutor', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '旧房执行者迁移', anchorSessionId: 'hub-old-exec', cwd: dir })
  store.saveEmployee({ id: 'gemini', enabled: false })
  const meta = store.getGroupMeta(g.id)
  const gm = meta.members.find(m => m.id === 'gemini')
  assert.equal(gm.enabled, false)
  assert.equal(gm.employeeDisabled, true)
  assert.ok(store.getGroupDetail(g.id).messages.length >= 0)
  // Re-enable clears overlay flag; original room member record still exists.
  store.saveEmployee({ id: 'gemini', enabled: true })
  assert.equal(store.getGroupMeta(g.id).members.find(m => m.id === 'gemini').enabled, true)
  // Simulate old stored meta missing executors: normalization chooses valid text members.
  await store.flushAll()
  const idxPath = path.join(dir, 'groups-index.json')
  const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'))
  delete idx.groups[0].synthesisExecutor
  delete idx.groups[0].preflightExecutor
  fs.writeFileSync(idxPath, JSON.stringify(idx, null, 2), 'utf8')
  const store2 = createGroupStore(dir)
  const normalized = store2.getGroupMeta(g.id)
  assert.equal(normalized.synthesisExecutor, 'gemini')
  assert.equal(normalized.preflightExecutor, undefined)
  await store2.flushAll()
})

test('new rooms and resetDefaults inherit edited global employee displayName/defaultRoleName/defaultPrompt/modelId', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  store.saveEmployee({ id: 'deepseek', displayName: 'DS 全局名', defaultRoleName: '全局规划架构', defaultPrompt: '全局规划职责说明', modelId: 'ds-global-model' })
  store.saveEmployee({ id: 'gemini', displayName: 'Gemini 全局名', defaultRoleName: '全局调研设计', defaultPrompt: '全局调研职责说明', modelId: 'gm-global-model' })
  const g = store.createGroup({ name: '继承全局默认分工的新房', anchorSessionId: 'hub-inherit-global', cwd: dir })
  const ds = g.members.find(m => m.id === 'deepseek')
  const gm = g.members.find(m => m.id === 'gemini')
  assert.equal(ds.displayName, 'DS 全局名')
  assert.equal(ds.roleName, '全局规划架构')
  assert.equal(ds.prompt, '全局规划职责说明')
  assert.equal(ds.modelId, 'ds-global-model')
  assert.equal(gm.displayName, 'Gemini 全局名')
  assert.equal(gm.roleName, '全局调研设计')
  assert.equal(gm.prompt, '全局调研职责说明')
  assert.equal(gm.modelId, 'gm-global-model')
  // Editing global defaults again is picked up by resetDefaults on an existing room.
  store.saveEmployee({ id: 'deepseek', defaultRoleName: '重置后的全局规划', defaultPrompt: '重置后的规划职责' })
  const reset = store.updateGroup(g.id, { resetDefaults: true })
  const dsReset = reset.members.find(m => m.id === 'deepseek')
  assert.equal(dsReset.displayName, 'DS 全局名')
  assert.equal(dsReset.roleName, '重置后的全局规划')
  assert.equal(dsReset.prompt, '重置后的规划职责')
  // The room can still override role/prompt locally without touching global config.
  const over = store.updateGroup(g.id, { members: reset.members.map(m => m.id === 'deepseek' ? { ...m, roleName: '本房覆盖角色', prompt: '本房覆盖职责' } : m) })
  assert.equal(over.members.find(m => m.id === 'deepseek').roleName, '本房覆盖角色')
  assert.equal(store.getEmployee('deepseek').defaultRoleName, '重置后的全局规划')
  await store.flushAll()
})

test('v20 legacy fallback: unsupported HTTP members are rejected on room update; unsupported provider still rejected otherwise', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  const g = store.createGroup({ name: '旧成员兜底群', anchorSessionId: 'hub-legacy-members', cwd: dir })
  const legacyMember = { id: 'http-live', provider: 'openai-compatible', displayName: 'HTTP 旧成员', roleName: '评审', prompt: '旧职责', enabled: true, defaultChannel: 'http', supportedChannels: ['http'] }
  assert.throws(() => store.updateGroup(g.id, { members: [...g.members, legacyMember] }), { code: 'INVALID_PROVIDER' })
  assert.deepEqual(store.getGroupMeta(g.id).members, g.members)
  assert.equal(validateAndNormalizeMembers([...g.members, legacyMember]).code, 'INVALID_PROVIDER')
  const unknown = validateAndNormalizeMembers([...g.members, { ...legacyMember, id: 'mystery', provider: 'mystery-provider' }])
  assert.equal(unknown.ok, false)
  assert.equal(unknown.code, 'INVALID_PROVIDER')
  const allLegacy = validateAndNormalizeMembers([legacyMember])
  assert.equal(allLegacy.ok, false)
  await store.flushAll()
})

test('codex employee: provider topology helpers, exact seed, validation/public/room snapshot, builtin protection and persistence', async (t) => {
  // Provider topology helpers.
  assert.ok(EMPLOYEE_PROVIDERS.has('codex'))
  assert.deepEqual([...BUILTIN_EMPLOYEE_IDS], ['deepseek', 'ds_intranet', 'gemini', 'codex'])
  assert.equal(providerDefaultChannel('codex'), 'codex')
  assert.deepEqual(providerAllowedChannels('codex'), ['codex'])
  assert.equal(providerDefaultDisplayName('codex'), 'ChatGPT')
  // Legacy provider helpers unchanged.
  assert.equal(providerDefaultChannel('deepseek'), 'local')
  assert.deepEqual(providerAllowedChannels('deepseek'), ['local', 'intranet'])
  assert.equal(providerDefaultChannel('gemini'), 'agy')
  assert.deepEqual(providerAllowedChannels('gemini'), ['agy'])
  assert.equal(providerDefaultDisplayName('deepseek'), 'DeepSeek')
  assert.equal(providerDefaultDisplayName('gemini'), 'Gemini')

  // Exact built-in seed object.
  const seed = defaultEmployeeSeed().find(e => e.id === 'codex')
  assert.deepEqual(seed, {
    id: 'codex', capabilities: ['chat','coding','debugging','refactor'], allowPersonalMemory: true, allowHandoffAuto: false, defaultEffort: 'medium',
    displayName: 'ChatGPT',
    provider: 'codex',
    modelId: 'gpt-6.3-astra',
    defaultChannel: 'codex',
    supportedChannels: ['codex'],
    enabled: true,
    builtin: true,
    defaultRoleName: '编码/实现/调试（峰期主力）',
    defaultPrompt: '负责编码实现、调试排错与工程交付；在 DeepSeek 峰期且配额充足时作为优先编码主力单人承接，仅在明确要求时参与交叉评审。',
    personaFile: 'codex.md',
  })

  // New custom employee of provider codex: defaults and requested-but-invalid channels.
  const ok = validateAndNormalizeEmployee({ id: 'codex-2', provider: 'codex' })
  assert.equal(ok.ok, true)
  assert.equal(ok.employee.displayName, 'ChatGPT')
  assert.equal(ok.employee.defaultChannel, 'codex')
  assert.deepEqual(ok.employee.supportedChannels, ['codex'])
  assert.equal(ok.employee.personaFile, 'codex.md')
  assert.equal(ok.employee.builtin, false)
  const okChannels = validateAndNormalizeEmployee({ id: 'codex-3', provider: 'codex', supportedChannels: ['local', 'agy', 'codex'], defaultChannel: 'local' })
  assert.equal(okChannels.ok, true)
  assert.deepEqual(okChannels.employee.supportedChannels, ['codex'])
  assert.equal(okChannels.employee.defaultChannel, 'codex')
  // Unknown provider is still rejected.
  assert.equal(validateAndNormalizeEmployee({ id: 'openai-x', provider: 'openai' }).code, 'INVALID_PROVIDER')

  // publicEmployee / roomMemberFromEmployee work for codex.
  const pub = publicEmployee(seed)
  assert.equal(pub.id, 'codex')
  assert.equal(pub.provider, 'codex')
  assert.equal(pub.displayName, 'ChatGPT')
  const member = roomMemberFromEmployee(seed)
  assert.equal(member.id, 'codex')
  assert.equal(member.provider, 'codex')
  assert.equal(member.displayName, 'ChatGPT')
  assert.equal(member.roleName, '编码/实现/调试（峰期主力）')
  assert.equal(member.prompt, seed.defaultPrompt)
  assert.equal(member.defaultChannel, 'codex')
  assert.deepEqual(member.supportedChannels, ['codex'])
  assert.deepEqual(member.keywords, [])
  assert.equal(member.defaultCall, false)
  assert.equal(member.enabled, true)
  assert.equal(member.modelId, 'gpt-6.3-astra')

  // Store: builtin codex protected; custom codex preset persists; builtin edit keeps immutable topology.
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const store = createGroupStore(dir)
  assert.throws(() => store.deleteEmployee('codex'), e => e.status === 400 && e.code === 'EMPLOYEE_BUILTIN_PROTECTED')
  const custom = store.saveEmployee({ id: 'codex-custom', displayName: 'ChatGPT 自定义', provider: 'codex', modelId: 'gpt-5-codex' })
  assert.equal(custom.provider, 'codex')
  assert.equal(custom.defaultChannel, 'codex')
  assert.deepEqual(custom.supportedChannels, ['codex'])
  assert.equal(custom.personaFile, 'codex.md')
  const edited = store.saveEmployee({ id: 'codex', defaultRoleName: '峰期编码主力', modelId: 'gpt-5-codex', supportedChannels: ['local'], defaultChannel: 'local' })
  assert.equal(edited.builtin, true)
  assert.equal(edited.defaultRoleName, '峰期编码主力')
  assert.equal(edited.modelId, 'gpt-5-codex')
  assert.equal(edited.defaultChannel, 'codex', 'builtin channel topology is immutable')
  assert.deepEqual(edited.supportedChannels, ['codex'])
  assert.throws(() => store.saveEmployee({ id: 'codex', provider: 'gemini' }), e => e.code === 'EMPLOYEE_PROVIDER_IMMUTABLE')
  await store.flushAll()

  // Reopen from disk: codex builtin kept, custom preset persisted and deletable.
  const store2 = createGroupStore(dir)
  assert.equal(store2.getEmployee('codex').displayName, 'ChatGPT')
  assert.equal(store2.getEmployee('codex').defaultRoleName, '峰期编码主力')
  assert.equal(store2.getEmployee('codex-custom').provider, 'codex')
  assert.equal(store2.deleteEmployee('codex-custom').ok, true)
  assert.equal(store2.getEmployee('codex-custom'), null)

  // Legacy on-disk employees.json without codex gets the new builtin seeded automatically.
  await store2.flushAll()
  const rawPath = path.join(dir, 'employees.json')
  const raw = JSON.parse(fs.readFileSync(rawPath, 'utf8'))
  raw.employees = raw.employees.filter(e => e.id !== 'codex')
  fs.writeFileSync(rawPath, JSON.stringify(raw, null, 2), 'utf8')
  const store3 = createGroupStore(dir)
  assert.deepEqual(store3.listEmployees().map(e => e.id), ['deepseek', 'ds_intranet', 'gemini', 'codex'])
  assert.equal(store3.getEmployee('codex').provider, 'codex')
  await store3.flushAll()
})

test('wave C validates effort and preserves built-in persona and channel identities', async () => {
  const { resolveAdapterEffort } = await import('../gateway/runner-prompt.mjs')
  for (const member of defaultEmployeeSeed()) {
    for (const level of ['auto','normal','low','medium','high','xhigh','max','ultra','persistent']) {
      const { employee } = validateAndNormalizeEmployee({ ...member, defaultEffort: level })
      assert.equal(employee.defaultEffort, level)
      assert.equal(employee.personaFile, member.id + '.md')
      assert.equal(employee.defaultChannel, member.defaultChannel)
      if (['xhigh','max','ultra','persistent'].includes(level)) assert.equal(resolveAdapterEffort('codex', level), level)
    }
    for (const bad of ['unknown', '', null, 5, {}, ['high']]) {
      assert.equal(validateAndNormalizeEmployee({ ...member, defaultEffort: bad }).code, 'INVALID_EMPLOYEE_EFFORT')
    }
  }
})

test('wave C employee endpoint synchronizes defaults without changing per-room activation', async t => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}))
  const store = createGroupStore(dir)
  const route = createGroupResource({store, server:{getPort:()=>18080}})
  const rooms = ['first','second'].map(name => store.createGroup({name, cwd:dir, anchorSessionId:name}))
  store.updateGroup(rooms[0].id, {members:rooms[0].members.map(m => ({...m,enabled:m.id !== 'codex'}))})
  const save = defaultEffort => route(makeReq('POST','/agy-panel/api/employees/save', {
    headers:{origin:'http://127.0.0.1:18080'},
    body:{group_id:rooms[0].id,employee:{id:'codex',displayName:'助手',modelId:'test-model',defaultEffort}},
  }))
  const invalid = await save('invalid')
  assert.equal(invalid.status,400)
  assert.equal((await invalid.json()).code,'INVALID_EMPLOYEE_EFFORT')
  assert.equal((await save(' xHigh ')).status,200)
  const restored = createGroupStore(dir)
  assert.equal(restored.getEmployee('codex').defaultEffort,'xhigh')
  for (const [i,room] of rooms.entries()) {
    const members = restored.getGroupMeta(room.id).members
    const member = members.find(m => m.id === 'codex')
    assert.deepEqual([member.displayName, member.modelId, member.defaultEffort, member.enabled], ['助手','test-model','xhigh',i===1])
    assert.equal(validateAndNormalizeMembers(members.map(m => ({...m,defaultEffort:'?'}))).code, 'INVALID_EMPLOYEE_EFFORT')
  }
  await restored.flushAll()
})
