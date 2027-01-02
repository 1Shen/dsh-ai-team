import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { openDb } from '../gateway/db.mjs'
import { CHANNEL_CATALOG, MEMBER_DEFAULT_NAMES, channelDisplayName, memberCanonicalName,
  memberDefaultDisplayName } from '../gateway/route-policy.mjs'
import { publicEmployee, defaultEmployeeSeed, roomMemberFromEmployee } from '../gateway/employees.mjs'
import { createDirectDm } from '../gateway/direct-dm.mjs'
import { createPersonaStore, defaultPersonaTemplate } from '../gateway/personas.mjs'
import { createMcp } from '../gateway/mcp-server.mjs'
import { buildMemberDeltaEntries, buildSlimMemberPrompt, buildSynthesisPrompt,
  computeMemberPromptFingerprint, resolveHandoffMemberId } from '../gateway/runner-prompt.mjs'

const members = [
  ['deepseek', 'DeepSeek', 'local', 'API'],
  ['gemini', 'Gemini', 'agy', 'Antigravity'],
  ['codex', 'ChatGPT', 'codex', 'Codex'],
  ['ds_intranet', '出差 DS', 'intranet', 'API · 内网'],
]

function temp(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'team-identity-'))
  t.after(() => fs.rmSync(dir, { recursive:true, force:true }))
  return dir
}

test('catalog keeps fixed names separate from channel codes and respects explicit choices', () => {
  assert.ok(Object.isFrozen(CHANNEL_CATALOG) && Object.isFrozen(MEMBER_DEFAULT_NAMES))
  for (const [id, name, channel, label] of members) {
    assert.ok(Object.isFrozen(CHANNEL_CATALOG[channel]))
    assert.equal(channelDisplayName(' ' + channel.toUpperCase() + ' '), label)
    assert.equal(channelDisplayName(undefined, id), label)
    assert.equal(channelDisplayName('unknown', id), label)
    assert.equal(memberDefaultDisplayName(id), name)
    assert.equal(memberCanonicalName(id), name)
    assert.equal(memberCanonicalName({ id, displayName:'  ' }), name)
    assert.equal(memberCanonicalName({ id, displayName:'  小助手  ' }), '小助手')
  }
  assert.equal(channelDisplayName('api', 'codex'), 'API')
  assert.equal(channelDisplayName('intranet', 'deepseek'), 'API · 内网')
  assert.equal(channelDisplayName('unknown'), 'API')
})

test('persona template uses display name without replacing existing files or keys', t => {
  const store = createPersonaStore({ baseDir:temp(t) })
  assert.match(defaultPersonaTemplate('codex'), /^# ChatGPT\n/)
  store.ensureFiles()
  for (const [id, name] of members) {
    const file = path.join(store.dir, id + '.md')
    assert.equal(fs.readFileSync(file,'utf8').split('\n')[0], '# ' + name)
  }
  const file = path.join(store.dir,'codex.md')
  fs.writeFileSync(file, '# codex\noriginal')
  store.ensureFiles()
  assert.equal(fs.readFileSync(file,'utf8'), '# codex\noriginal')
})

test('employee, room, direct chat and MCP views agree on identity, including legacy rows', async t => {
  const db = openDb(':memory:')
  t.after(() => db.close())
  const direct = createDirectDm({ db, groupDir:temp(t) }).list().items
  const seed = defaultEmployeeSeed()
  const invoke = createMcp(db, () => members.map(([id]) => ({ id })))
  const agents = await invoke('list_agents')
  for (const [id, name, channel, label] of members) {
    const employee = seed.find(e => e.id === id)
    const dm = direct.find(d => d.employee_id === id)
    assert.deepEqual([dm.display_name, dm.channel, dm.channel_label], [name, channel, label])
    assert.equal(publicEmployee(employee).channelLabel, label)
    assert.equal(roomMemberFromEmployee(employee).channelLabel, label)
    const agent = agents.find(a => a.id === id)
    assert.deepEqual([agent.displayName, agent.channelLabel], [name, label])
    assert.deepEqual(await invoke('get_agent_status', { member_id:id }), agent)
  }
  assert.equal(roomMemberFromEmployee(seed[0], { defaultChannel:'intranet', channelLabel:'stale' }).channelLabel,'API · 内网')
  for (const alias of ['codex','gpt','ChatGPT']) assert.equal(resolveHandoffMemberId(alias,{ members:seed }), 'codex')
})

test('group identity and channel are explicit, only config rounds carry them', () => {
  const group = { id:'room', name:'测试' }
  for (const [id, name, channel, label] of members) {
    const member = { id, defaultChannel:channel }
    const args = { group, member, userText:'hello' }
    const prompt = buildSlimMemberPrompt({ ...args, includeConfig:true })
    assert.ok(prompt.startsWith('[群聊设定 · 测试 | room=room | 你是 ' + name + '（渠道=' + label + '，路由ID=' + id + '）]'))
    assert.ok(!prompt.includes(' | me='))
    assert.equal(prompt.includes('search_user_memory'), id !== 'ds_intranet')
    assert.equal(buildSlimMemberPrompt(args),'hello')
    assert.notEqual(computeMemberPromptFingerprint(args), computeMemberPromptFingerprint({
      ...args, member:{ ...member, defaultChannel:channel === 'agy' ? 'api' : 'agy' }
    }))
  }
  assert.match(buildSlimMemberPrompt({group,member:{id:'codex',displayName:'小助手'},includeConfig:true}),
    /你是 小助手（渠道=Codex，路由ID=codex）/)
})

test('sync and synthesis use names when message IDs differ from member IDs', () => {
  const messages = members.map(([memberId]) => ({ id:'message-'+memberId, role:'member', memberId, status:'done', text:'ok' }))
  const expected = members.map(([,name]) => '- ' + name + '：ok')
  assert.deepEqual(buildMemberDeltaEntries(messages,'other').map(e => e.line), expected)
  assert.deepEqual(buildSynthesisPrompt({memberResults:messages}).split('\n').slice(1), expected)
})
