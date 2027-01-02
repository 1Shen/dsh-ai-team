import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { startGateway, readGroupHistory } from '../gateway/server.mjs'
import { createGroupStore } from '../gateway/repo-rooms.mjs'
import { buildMemberDeltaSection, createGroupRunner, parseGroupHandoffTail, buildSlimMemberPrompt } from '../gateway/runner.mjs'
import {openDb} from '../gateway/db.mjs'
import {createMcp} from '../gateway/mcp-server.mjs'
test('MCP delegation, duplicate and hop guard',async t=>{
  const db=openDb(':memory:')
  t.after(()=>db.close())
  const ids=['deepseek','gemini','ds_intranet','codex']
  const invoke=createMcp(db,()=>ids.map(id=>({id})),async id=>({text:id}))
  const ask=(from,to)=>invoke('ask_agent',{from_member_id:from,target_member_id:to,task:'test',trace_id:'trace'})
  assert.equal((await invoke('list_agents')).length,4)
  await assert.rejects(ask(ids[0],ids[0]))
  assert.equal((await ask(ids[0],ids[2])).text,ids[2])
  await assert.rejects(ask(ids[0],ids[2]))
  await ask(ids[2],ids[0])
  await assert.rejects(ask(ids[0],ids[1]))
})

function tempDir(t) {
  const dir = mkdtempSync(join(tmpdir(), 'group-mcp-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}

async function stdio(dir, requests, identity = '') {
  const entry = fileURLToPath(new URL('../gateway/mcp-server.mjs', import.meta.url))
  const child = spawn(process.execPath, [entry], {
    env: { ...process.env, TEAM_GATEWAY_DIR: dir, TEAM_MEMORY_MEMBER: identity || undefined }, windowsHide: true, timeout: 10000,
  })
  let output = ''
  child.stdout.setEncoding('utf8').on('data', chunk => { output += chunk })
  const closed = new Promise((resolve, reject) => {
    child.once('error', reject)
    child.once('close', resolve)
  })
  child.stdin.end(requests.map((request, i) => JSON.stringify({ jsonrpc: '2.0', id: i + 1, ...request })).join('\n') + '\n')
  assert.equal(await closed, 0)
  return output.trim().split('\n').map(line => JSON.parse(line).result)
}

test('stdio tools/list schema and /mcp controlled business errors reach tools/call as isError', async t => {
  const root = tempDir(t)
  const dir = join(root, 'gateway')
  const gateway = await startGateway({ root, dir, groupDir: join(root, 'rooms'), port: 0, chrome: false,
    callback: {}, agyOptions: { transport: 'stream-json', spawn() { throw Error('unexpected CLI') } } })
  try {
    const params = { name: 'group_handoff', arguments: { to: 'codex', task: 'test' } }
    const [list, call] = await stdio(dir, [{ method: 'tools/list' }, { method: 'tools/call', params }])
    for (const name of ['group_handoff', 'read_group_history', 'search_user_memory']) {
      const tool = list.tools.find(t => t.name === name)
      assert.match(tool.description, /路由 ID.*codex=ChatGPT/)
    }
    const memory = list.tools.find(tool => tool.name === 'search_user_memory').inputSchema
    assert.deepEqual(memory.required, ['query'])
    assert.deepEqual(memory.properties.member_id.enum, ['deepseek','gemini','codex'])
    const search = async (caller, args) => fetch('http://127.0.0.1:' + gateway.port + '/mcp', { method: 'POST',
      headers: { authorization: 'Bearer ' + gateway.token, 'x-team-memory-member': caller },
      body: JSON.stringify({ name: 'search_user_memory', arguments: { query: '偏好', ...args } }) })
    assert.equal((await search('codex', { member_id: 'codex' })).status, 200)
    for (const [caller, args] of [['codex',{member_id:'ds_intranet'}], ['ds_intranet',{}], ['',{}],
      ['gemini',{member_id:'codex'}], ['codex',{limit:21}], ['codex',{include_archived:1}]]) {
      const failed = await search(caller, args)
      assert.equal(failed.status, 400)
      assert.equal((await failed.json()).code, 'INVALID_MEMORY_ARGS')
    }
    const init = { method: 'initialize', params: { protocolVersion: '2025-03-26', clientInfo: { name: 'dsh' } } }
    const recall = member_id => ({ method:'tools/call', params:{ name:'search_user_memory', arguments:{query:'偏好',member_id} } })
    const [,own,other] = await stdio(dir,[init,recall('deepseek'),recall('gemini')])
    assert.equal(own.isError,false)
    assert.equal(other.isError,true)
    for (const [name, member] of [
      ['antigravity-client','gemini'], ['antigravity-cli','gemini'], ['Google Antigravity','gemini'],
      ['codex-mcp-client','codex'], ['dsh-mcp-client','deepseek'],
    ]) {
      const hello = { method:'initialize', params:{ ...init.params, clientInfo:{ name } } }
      const [,listed,self,cross,intranet] = await stdio(dir, [hello, {method:'tools/list'},
        recall(member), recall(member === 'codex' ? 'gemini' : 'codex'), recall('ds_intranet')])
      assert.ok(listed.tools.some(tool => tool.name === 'search_user_memory'), name)
      assert.equal(self.isError, false, name)
      assert.equal(cross.isError, true, name)
      assert.equal(intranet.isError, true, name)
    }
    const [,restricted,denied] = await stdio(dir,[init,{method:'tools/list'},recall('deepseek')],'ds_intranet')
    assert.equal(restricted.tools.some(tool => tool.name==='search_user_memory'),false)
    assert.equal(denied.isError,true)
    const history = list.tools.find(tool => tool.name === 'read_group_history').inputSchema
    assert.deepEqual(history.required, ['room_id'])
    assert.equal(history.properties.limit.maximum, 50)
    const [missing, invalid] = await stdio(dir, [{room_id:'missing'}, {room_id:'missing',limit:51}].map(args =>
      ({method:'tools/call',params:{name:'read_group_history',arguments:args}})))
    assert.ok(missing.isError && invalid.isError)
    assert.equal(JSON.parse(missing.content[0].text).code, 'ROOM_NOT_FOUND')
    assert.equal(JSON.parse(invalid.content[0].text).code, 'INVALID_HISTORY_ARGS')
    const schema = list.tools.find(tool => tool.name === params.name).inputSchema
    assert.deepEqual(schema.required, ['to', 'task'])
    assert.deepEqual(schema.properties.to.enum, ['deepseek', 'gemini', 'codex', 'ds_intranet'])
    assert.deepEqual(schema.properties.from.enum, ['deepseek', 'gemini', 'codex'])
    assert.deepEqual(schema.properties.effort.enum, ['normal', 'high'])
    for (const key of ['to', 'task', 'report', 'effort', 'from', 'room_id']) assert.equal(schema.properties[key].type, 'string')
    const res = await fetch('http://127.0.0.1:' + gateway.port + '/mcp', { method: 'POST',
      headers: { authorization: 'Bearer ' + gateway.token }, body: JSON.stringify(params) })
    assert.equal(res.status, 400)
    assert.equal(call.isError, true)
    const error = JSON.parse(call.content[0].text)
    assert.deepEqual(error, { ok: false, code: 'NO_ACTIVE_TURN', error: '当前没有进行中的群聊成员轮次，无法创建交接卡。' })
    assert.deepEqual(await res.json(), error)
    const badSel = await fetch('http://127.0.0.1:' + gateway.port + '/mcp', { method: 'POST',
      headers: { authorization: 'Bearer ' + gateway.token },
      body: JSON.stringify({ name: 'group_handoff', arguments: { to: 'codex', task: 'test', from: '   ' } }) })
    assert.equal(badSel.status, 400)
    assert.equal((await badSel.json()).code, 'INVALID_HANDOFF_SELECTOR')
    await assert.rejects(createMcp()('group_handoff', {}), { code: 'HANDOFF_UNAVAILABLE' })
  } finally { await gateway.close() }
})

function fixture(t, count, respond) {
  const dir = mkdtempSync(join(tmpdir(), 'mcp-turns-'))
  const store = createGroupStore(dir)
  const room = name => {
    const { id } = store.createGroup({ name, anchorSessionId: 'anchor-' + name, cwd: dir })
    store.updateGroup(id, { autoHandoff: false, autoSynthesis: false })
    return id
  }
  const ready = Promise.withResolvers()
  const gate = Promise.withResolvers()
  let entered = 0
  const call = id => async () => {
    if (++entered === count) ready.resolve()
    await gate.promise
    return respond(id, entered)
  }
  const runner = createGroupRunner({ store, autoSeed: false, adapters: {
    deepseek: { isAvailable: () => true, callLocal: call('deepseek') },
    gemini: { isAvailable: () => true, call: call('gemini') },
    codex: { isAvailable: () => true, call: call('codex') },
  } })
  t.after(async () => {
    gate.resolve()
    runner.stop()
    await runner.waitIdle()
    await store.flushAll()
    rmSync(dir, { recursive: true, force: true })
  })
  const invoke = createMcp(null, null, null, { stageHandoff: runner.stageHandoff })
  return { room, runner, start: (groupId, ...members) => runner.enqueueMessage({ groupId, text: '交接测试', override: { members } }),
    messages: id => store.getGroupDetail(id).messages.filter(m => m.role === 'member'),
    ready: ready.promise, finish: async () => { gate.resolve(); await runner.waitIdle() },
    stage: args => invoke('group_handoff', { to: 'gemini', task: '复核', ...args }) }
}

test('staging validates before replacing, wins over legacy marker and expires with the turn', {timeout: 5000}, async t => {
  const f = fixture(t, 1, () => ({ text: '正文\n<!-- GROUP_HANDOFF {"to":"codex","task":"旧任务"} -->' }))
  const id = f.room('one')
  await assert.rejects(f.stage(), { code: 'NO_ACTIVE_TURN' })
  const {run} = await f.start(id, 'deepseek')
  await f.ready
  assert.deepEqual(await f.stage(), { ok: true, room_id: id, run_id: run.id, from: 'deepseek',
    handoff: { to: 'gemini', task: '复核' }, replaced: false })
  const next = await f.stage({ to: '出差 DS', task: ' 验证\n  环境 ', report: ' docs/r.md ', effort: 'high' })
  assert.equal(next.replaced, true)
  assert.deepEqual(next.handoff, { to: 'ds_intranet', task: '验证 环境', report: 'docs/r.md', effort: 'high' })
  const sensitive = 'API_KEY=' + 'x'.repeat(20)
  for (const [args, code] of [
    [{ from: '' }, 'INVALID_HANDOFF_SELECTOR'], [{ room_id: false }, 'INVALID_HANDOFF_SELECTOR'],
    [{ room_id: id, roomId: 'another' }, 'INVALID_HANDOFF_SELECTOR'],
    [{ from: 0 }, 'INVALID_HANDOFF_SELECTOR'], [{ from: null }, 'INVALID_HANDOFF_SELECTOR'],
    [{ room_id: 'other' }, 'NO_ACTIVE_TURN'], [{ from: 'ghost' }, 'NO_ACTIVE_TURN'],
    [{ to: 'ghost' }, 'INVALID_HANDOFF_TARGET'], [{ to: ' DeepSeek ' }, 'SELF_HANDOFF'],
    [{ task: '  ' }, 'INVALID_HANDOFF_TASK'], [{ report: 42 }, 'INVALID_HANDOFF_REPORT'],
    [{ report: 'x'.repeat(261) }, 'INVALID_HANDOFF_REPORT'], [{ effort: 'invalid' }, 'INVALID_HANDOFF_EFFORT'],
    [{ task: 'x'.repeat(310) + ' ' + sensitive }, 'SENSITIVE_CONTENT'], [{ report: sensitive }, 'SENSITIVE_CONTENT'],
  ]) await assert.rejects(f.stage(args), err => err.code === code && !err.message.includes(sensitive))
  await f.finish()
  assert.equal(f.messages(id)[0].text, '正文')
  assert.deepEqual(f.messages(id)[0].handoff, next.handoff)
  await assert.rejects(f.stage(), { code: 'NO_ACTIVE_TURN' })
})

test('parallel turns require selectors, including same member across rooms', {timeout: 5000}, async t => {
  const f = fixture(t, 3, id => ({ text: id }))
  const a = f.room('one'), b = f.room('two')
  await f.start(a, 'deepseek', 'gemini')
  await f.start(b, 'deepseek')
  await f.ready
  for (const args of [{}, { room_id: a }, { from: 'DeepSeek' }])
    await assert.rejects(f.stage(args), { code: 'AMBIGUOUS_TURN' })
  await f.stage({ from: 'Gemini', room_id: a, to: 'GPT', task: 'first' })
  await f.stage({ from_member_id: 'DeepSeek', roomId: b, task: 'second' })
  await f.finish()
  assert.equal(f.messages(a).find(m => m.memberId === 'deepseek').handoff, undefined)
  assert.deepEqual(f.messages(a).find(m => m.memberId === 'gemini').handoff, { to: 'codex', task: 'first' })
  assert.deepEqual(f.messages(b)[0].handoff, { to: 'gemini', task: 'second' })
  await assert.rejects(f.stage(), { code: 'NO_ACTIVE_TURN' })
})

for (const mode of ['cancel', 'failure']) test(mode + ' discards pending handoff without affecting the next turn', {timeout: 5000}, async t => {
  const f = fixture(t, 1, (id, n) => {
    if (n === 1 && mode === 'failure') throw Error('simulated')
    return { text: '完成' }
  })
  const id = f.room('discard')
  await f.start(id, 'deepseek')
  await f.ready
  await f.stage()
  if (mode === 'cancel') await f.runner.cancelGroupRun(id)
  await f.finish()
  await assert.rejects(f.stage(), { code: 'NO_ACTIVE_TURN' })
  await f.start(id, 'deepseek')
  await f.runner.waitIdle()
  assert.equal(f.messages(id).at(-1).text, '完成')
  assert.ok(f.messages(id).every(m => !m.handoff))
})

test('legacy tails normalize aliases, truncate safely and reject sensitive content without echoing it', () => {
  const group = { members: [{ id: 'deepseek' }, { id: 'gemini' }, { id: 'ds_intranet' }, { id: 'codex', displayName: '工程师' }] }
  const parse = args => parseGroupHandoffTail('正文\n<!-- GROUP_HANDOFF ' + JSON.stringify({ task: '交接', ...args }) + ' -->',
    { group, memberId: 'deepseek', activeCodes: ['sample-code'] })
  for (const [to, target] of [['Gemini', 'gemini'], ['ChatGPT', 'codex'], ['工程师', 'codex'], [' gPt ', 'codex'],
    ['出差 DS', 'ds_intranet'], ['出差DS', 'ds_intranet'], ['内网', 'ds_intranet'], ['内网DS', 'ds_intranet']]) {
    assert.deepEqual(parse({to, task: '长'.repeat(301), report: 'a'.repeat(261), effort: 'medium'}).handoff,
      { to: target, task: '长'.repeat(299) + '…', effort: 'medium' })
  }
  assert.equal(parse({to:'codex', task: 'a'.repeat(298) + '😀a'}).handoff.task, 'a'.repeat(298) + '…')
  assert.deepEqual(parse({to:'codex', report: 1, effort: 'low'}).handoff, {to:'codex', task:'交接', effort:'low'})
  for (const args of [{task:'sample-code'}, {report:'x'.repeat(261) + 'sample-code'}])
    assert.deepEqual(parse({to:'codex', ...args}), {text:'正文', handoff:null, matched:true, error:'SENSITIVE_CONTENT'})
  assert.deepEqual(parseGroupHandoffTail('正文<!-- GROUP_HANDOFF {broken} -->'),
    {text:'正文', handoff:null, matched:true, error:'INVALID_HANDOFF_JSON'})
  group.members[3].enabled = false
  assert.equal(parse({to:'ChatGPT'}).error, 'INVALID_HANDOFF_TARGET')
})

test('only intranet prompts retain the handoff marker', () => {
  const prompt = (id, channel) => buildSlimMemberPrompt({group:{id:'test', name:'群'}, member:{id}, channel, includeConfig:true})
  for (const id of ['deepseek','gemini','codex']) {
    const text = prompt(id)
    assert.ok(text.includes('room=test | 你是 ') && text.includes('路由ID=' + id + '）') && text.includes('MCP 工具 group_handoff'))
    assert.ok(!text.includes('GROUP_HANDOFF') && text.includes('严禁交给 deepseek'))
  }
  for (const text of [prompt('ds_intranet'), prompt('deepseek','intranet')]) {
    assert.ok(text.includes('<!-- GROUP_HANDOFF') && text.includes('deepseek（DeepSeek）/ gemini（Gemini）/ codex（ChatGPT）'))
    assert.ok(!text.includes('group_handoff'))
  }
})

test('read_group_history uses SQLite room documents and excludes private rows, quotas and sensitive text', async t => {
  const dir = tempDir(t)
  const db = openDb(':memory:')
  t.after(() => db.close())
  const store = createGroupStore(dir, {db, layout:'rooms'})
  const {id} = store.createGroup({name:'历史',cwd:dir,anchorSessionId:'history'})
  const add = msg => store.appendMessage(id, {role:'member', memberId:'gemini', text:'secret-sample', ...msg})
  const first = add({role:'user',text:'First'})
  const privateMessage = add({channelId:'dm:gemini'})
  const channel = db.prepare('SELECT channel_id FROM messages WHERE id=?').get(privateMessage.id)
  assert.equal(channel.channel_id, id + ':dm:gemini')
  add({meta:{kind:'quota_notice',event:'member_back'}})
  add({thinkingText:'secret-sample'+'x'.repeat(3000),handoff:{to:'codex',task:'secret-sample'}})
  const invoke = createMcp(null,null,null,{readGroupHistory:args=>readGroupHistory(store,args,['secret-sample'])})
  const read = args => invoke('read_group_history',{room_id:id,...args})
  await assert.rejects(read({before_id:privateMessage.id}), {code:'INVALID_HISTORY_ARGS'})
  const page = await read({limit:1})
  assert.equal(page.total_matched,2)
  assert.ok(page.has_more && !page.messages[0].thinking)
  assert.deepEqual((await read({before_id:page.next_before_id})).messages.map(m=>m.id),[first.id])
  const result = await read({member_id:'gemini',include_thinking:true})
  assert.equal(result.messages[0].thinking.length,2000)
  assert.ok(!JSON.stringify(result).includes('secret-sample'))
  assert.equal((await read({query:'first',member_id:'user'})).messages.length,1)
  await assert.rejects(read({room_id:'unknown'}),{code:'ROOM_NOT_FOUND'})
  for (const args of [{limit:51},{limit:0},{before_id:'bad'},{include_thinking:'yes'},{member_id:'other'}])
    await assert.rejects(read(args),{code:'INVALID_HISTORY_ARGS'})
  for (let i=0;i<4;i++) add({text:'a'.repeat(15000)})
  const capped = await read()
  assert.ok(capped.has_more && capped.messages.reduce((n,m)=>n+m.text.length,0)<=40000)
  await store.flushAll()
})

test('delta preserves every step after self, excludes current input and bounds history', async () => {
  const member = (memberId,text) => ({role:'member',memberId,text})
  const messages = [member('gemini','old'),member('codex','self'),member('gemini','one'),
    {role:'user',text:'two'},member('gemini','three'),{role:'user',text:'now',runId:'now'}]
  const delta = () => buildMemberDeltaSection({messages,memberId:'codex',currentRunId:'now'})
  assert.equal(await delta(), '- Gemini：one\n- 用户：two\n- Gemini：three')
  for(let i=0;i<21;i++) messages.push(member('gemini','a'.repeat(401)))
  const lines = (await delta()).split('\n')
  assert.equal(lines.length,21)
  assert.match(lines[0],/read_group_history/)
  assert.equal(lines[1],'- Gemini：'+'a'.repeat(399)+'…')
})

test('history fails closed on a repeating cursor and never mutates the store page', () => {
  const messages = Object.freeze([{id:'a',role:'user',text:'one'},{id:'b',role:'user',text:'two'}])
  const store = {getGroupMeta:()=>({}),getMessagesPage:()=>({messages,hasMore:true,nextBefore:'a'})}
  assert.throws(() => readGroupHistory(store,{room_id:'test'}), {code:'HISTORY_UNAVAILABLE'})
})
