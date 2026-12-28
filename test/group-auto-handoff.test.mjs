import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { createGroupStore } from '../gateway/repo-rooms.mjs'
import { createGroupRunner } from '../gateway/runner.mjs'
import { createGroupResource, GROUP_WRITE_PATHS } from '../gateway/routes-group.mjs'

const reply = to => ({ text: '已完成当前步骤，结论已记录。' + (to ? '\n<!-- GROUP_HANDOFF ' +
  JSON.stringify({to, task:'继续完成交接任务', report:'docs/reports/check.md', effort:'high'}) + ' -->' : '') })
async function until(check) {
  for (let i = 0; i < 400; i++) {
    if (check()) return
    await delay(5)
  }
  assert.fail('condition not reached: ' + check)
}
const defaultTargetFor = provider => provider === 'relay' ? 'deepseek' : 'ds_intranet'

function setup(t, options = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-auto-'))
  const store = createGroupStore(dir)
  const { id } = store.createGroup({ name:'test', anchorSessionId:'test-anchor', cwd:dir })
  assert.equal(store.getGroupMeta(id).autoHandoff, true)
  assert.equal(store.getGroupMeta(id).autoHandoffMaxHops, 10)
  assert.equal(store.getGroupMeta(id).voiceCleanup, true)
  store.updateGroup(id, {autoHandoff: options.auto !== false, ...options.settings})
  const calls = []
  const timers = new Map()
  let tick = 1000
  const clock = {
    setTimeout(fn, ms) { timers.set(fn, tick + ms); return fn },
    clearTimeout(fn) { timers.delete(fn) },
    advance(ms) {
      tick += ms
      for (const [fn, due] of [...timers]) if (due <= tick) { timers.delete(fn); fn() }
    },
  }
  const call = provider => async args => {
    calls.push({provider, ...args})
    if (options[provider]) return options[provider](args)
    return calls.length === 1 ? reply(defaultTargetFor(provider)) : { text: '已接手完成。' }
  }
  const cooldown = options.cooldown || null
  const runner = createGroupRunner({
    store, autoSeed:false, now:() => tick, handoffClock:clock, cooldown,
    autoHandoffQuotaCheck: options.check || (async () => 'available'),
    adapters: {
      deepseek:{isAvailable:()=>true, callLocal:call('deepseek')},
      gemini:{isAvailable:()=>true, call:call('gemini')},
      codex:{isAvailable:()=>true, call:call('codex')},
      relay:{isAvailable:()=>true, callIntranet:call('relay')},
    },
  })
  t.after(async () => {
    runner.stop()
    await runner.waitIdle()
    await store.flushAll()
    rmSync(dir, { recursive:true, force:true })
  })
  const detail = () => store.getGroupDetail(id)
  const cards = () => detail().messages.filter(m => m.handoff)
  const send = (members=['deepseek'], extra={}) => runner.enqueueMessage({ groupId:id, text:'核对任务和设计方案', override:{members}, ...extra })
  const start = async (members=['deepseek']) => {
    await send(members)
    await until(() => cards()[0] && cards()[0].autoHandoff?.state === 'countdown')
    return cards()[0].id
  }
  const api = createGroupResource({store,runner,server:{getPort:()=>18080,getProtocol:()=>'http:'}})
  const post = async (path, body) => {
    const url = '/agy-panel/api/group/' + path
    assert.ok(GROUP_WRITE_PATHS.includes(url))
    const res = await api(new Request('http://127.0.0.1:18080' + url, {
      method:'POST', headers:{host:'127.0.0.1:18080','content-type':'application/json','x-dsh-employee-center':'1'},
      body:JSON.stringify({group_id:id,...body}),
    }))
    return { status:res.status, ...await res.json() }
  }
  return {dir,store,id,runner,timers,clock,calls,detail,cards,start,send,post}
}

for (const from of ['deepseek','gemini','codex','ds_intranet']) {
  const to = from === 'ds_intranet' ? 'deepseek' : 'ds_intranet'
  test('auto countdown 5s then handoff: ' + from + ' → ' + to, async t => {
    const f = setup(t)
    await f.start([from])
    const card = f.cards()[0]
    assert.equal(card.autoHandoff.state, 'countdown')
    assert.equal(card.autoHandoff.hop, 1)
    assert.equal(f.timers.size, 1)
    f.clock.advance(4999)
    assert.equal(f.calls.length, 1)
    f.clock.advance(1)
    await until(() => f.cards()[0].autoHandoff.state === 'dispatched')
    await f.runner.waitIdle()
    assert.equal(f.calls.length, 2)
    assert.equal(f.detail().runs.at(-1).origin, 'auto-handoff')
    assert.deepEqual(f.detail().runs.at(-1).called, [to])
    assert.equal(f.cards()[0].autoHandoff.auto, true)
  })
}

for (const from of ['deepseek','ds_intranet']) {
  const to = from === 'ds_intranet' ? 'deepseek' : 'ds_intranet'
  test('manual handoff works when autoHandoff is off: ' + from + ' → ' + to, async t => {
    const f = setup(t, { auto: false })
    await f.send([from])
    await until(() => f.cards().length === 1 && f.cards()[0].autoHandoff?.state === 'fallback_manual')
    const card = f.cards()[0]
    assert.equal(card.autoHandoff.reason, 'disabled')
    assert.equal(f.timers.size, 0)
    f.clock.advance(6000)
    assert.equal(f.calls.length, 1)
    const [a,b] = await Promise.all([1,2].map(() => f.post('handoff/trigger', {sourceMessageId:card.id})))
    assert.equal(a.status, 200)
    assert.equal(a.childRunId,b.childRunId)
    await f.runner.waitIdle()
    assert.equal(f.calls.length,2)
    assert.deepEqual(f.detail().runs.at(-1).called,[to])
  })
}

test('cancel-auto stops a countdown and manual handoff remains available', async t => {
  const f = setup(t)
  const id = await f.start(['deepseek'])
  const res = await f.post('handoff/cancel-auto', {sourceMessageId:id})
  assert.equal(res.status, 200)
  assert.equal(res.state, 'cancelled')
  assert.equal(f.cards()[0].autoHandoff.state, 'cancelled')
  assert.equal(f.timers.size, 0)
  f.clock.advance(6000)
  await delay(20)
  assert.equal(f.calls.length, 1)
  const manual = await f.post('handoff/trigger', {sourceMessageId:id})
  assert.equal(manual.status, 200)
  await until(() => f.cards()[0].autoHandoff.state === 'dispatched')
  await f.runner.waitIdle()
  assert.equal(f.calls.length, 2)
})

test('immediate trigger during countdown dispatches once', async t => {
  const f = setup(t)
  const id = await f.start(['gemini'])
  const res = await f.post('handoff/trigger', {sourceMessageId:id, immediate:true})
  assert.equal(res.status, 200)
  assert.ok(res.childRunId)
  assert.equal(f.cards()[0].autoHandoff.state, 'dispatched')
  assert.equal(f.timers.size, 0)
  f.clock.advance(6000)
  await f.runner.waitIdle()
  assert.equal(f.calls.length, 2)
  const again = await f.post('handoff/trigger', {sourceMessageId:id})
  assert.equal(again.status, 200)
  assert.equal(again.childRunId, res.childRunId)
  assert.equal(f.calls.length, 2)
})

test('resting target falls back to manual and never auto-dispatches', async t => {
  const resting = new Set(['ds_intranet'])
  const cooldown = { isResting: id => resting.has(id), getState: id => ({ state: resting.has(id) ? 'resting' : 'online' }) }
  const f = setup(t, { cooldown })
  await f.send(['deepseek'])
  await until(() => f.cards()[0]?.autoHandoff?.state === 'fallback_manual')
  const id = f.cards()[0].id
  const card = f.cards()[0]
  assert.equal(card.autoHandoff.state, 'fallback_manual')
  assert.equal(card.autoHandoff.reason, 'resting')
  assert.equal(f.timers.size, 0)
  f.clock.advance(6000)
  await delay(20)
  assert.equal(f.calls.length, 1)
  assert.equal(id, card.id)
})

test('self target is ignored and hop overflow rejects manual trigger', async t => {
  const f = setup(t, {auto:false, relay: () => reply('ds_intranet'), deepseek: () => reply('ds_intranet')})
  await f.send(['ds_intranet'])
  await f.runner.waitIdle()
  assert.equal(f.cards().length,0)
  await f.send(['deepseek'])
  await until(() => f.cards().length === 1)
  const card = f.cards()[0]
  f.store.updateRun(f.id,card.runId,{handoffChain:{hop:5,maxHops:5}})
  await assert.rejects(f.runner.triggerHandoff(f.id,card.id),{status:409})
})

test('default 10-hop chain allows the 10th hop and rejects the 11th', async t => {
  const f = setup(t, { auto: false, relay: () => reply('deepseek'), deepseek: () => reply('ds_intranet') })
  await f.send(['ds_intranet'])
  await until(() => f.cards().length === 1)
  const card = f.cards()[0]
  f.store.updateRun(f.id, card.runId, { handoffChain: { chainId: 'c10', hop: 9, maxHops: 10, visited: ['ds_intranet'] } })
  const ok = await f.post('handoff/trigger', { sourceMessageId: card.id })
  assert.equal(ok.status, 200)
  await f.runner.waitIdle()
  assert.equal(f.calls.length, 2)
  const child = f.cards().at(-1)
  assert.equal(child.handoff.to, 'ds_intranet')
  assert.equal(f.detail().runs.at(-1).handoffChain.hop, 10)
  assert.equal(f.detail().runs.at(-1).handoffChain.maxHops, 10)
  const blocked = await f.post('handoff/trigger', { sourceMessageId: child.id })
  assert.equal(blocked.status, 409)
  assert.equal(f.calls.length, 2)
})

test('autoHandoffMaxHops default, clamp, normalize and resetDefaults use 10 as the cap', async t => {
  const f = setup(t, { auto: false })
  assert.equal(f.store.updateGroup(f.id, { autoHandoffMaxHops: 10 }).autoHandoffMaxHops, 10)
  assert.equal(f.store.updateGroup(f.id, { autoHandoffMaxHops: 99 }).autoHandoffMaxHops, 10)
  assert.equal(f.store.updateGroup(f.id, { autoHandoffMaxHops: 1 }).autoHandoffMaxHops, 2)
  const reset = f.store.updateGroup(f.id, { resetDefaults: true })
  assert.equal(reset.autoHandoff, true)
  assert.equal(reset.autoHandoffMaxHops, 10)
  const dir2 = mkdtempSync(join(tmpdir(), 'dsh-auto-norm-'))
  writeFileSync(join(dir2, 'groups-index.json'), JSON.stringify({ version: 2, groups: [{ id: 'g-norm', name: 'norm', autoHandoffMaxHops: 99 }] }), 'utf8')
  const store2 = createGroupStore(dir2)
  try {
    store2.listGroupSummaries()
    const meta = store2.getGroupMeta('g-norm')
    assert.equal(meta.autoHandoff, true)
    assert.equal(meta.autoHandoffMaxHops, 10)
  } finally {
    rmSync(dir2, { recursive: true, force: true })
  }
})

test('room status projects cached activity without invoking providers', async t => {
  const f = setup(t)
  const id = await f.start()
  assert.ok(id)
  const api = createGroupResource({store:f.store, runner:f.runner, server:{getPort:()=>18080,getProtocol:()=>'http:'},
    peekCodex:()=>({available:null,loggedIn:null,running:true})})
  const res = await api(new Request('http://127.0.0.1:18080/agy-panel/api/rooms/status-summary?anchor=test-anchor&room_id='+f.id,{headers:{host:'127.0.0.1:18080'}}))
  const data = await res.json()
  assert.equal('pendingAutoHandoff' in data.group,false)
  assert.equal(data.codex.running,true)
  assert.equal(data.codex.available,null)
  assert.equal(f.calls.length,1)
})

test('intranet activity and approval use independent employee id', async t => {
  const f = setup(t)
  const api = createGroupResource({store:f.store,runner:f.runner,server:{getPort:()=>18080,getProtocol:()=>'http:'}})
  for (const status of ['running','pending_approval','failed']) {
    const run = {id:'r-internal',status:'running',members:[{memberId:'deepseek',channel:'intranet',status}]}
    if (status === 'running') f.store.addRun(f.id,run)
    else f.store.updateRun(f.id,run.id,run)
    const res = await api(new Request('http://127.0.0.1:18080/agy-panel/api/rooms/status-summary?anchor=test-anchor&room_id='+f.id,{headers:{host:'127.0.0.1:18080'}}))
    const data = await res.json()
    assert.deepEqual(data.group.activeMembers,status === 'failed' ? [] : ['ds_intranet'])
    assert.equal(data.ds_intranet.running,status !== 'failed')
    assert.equal(data.ds_intranet.lastError,status === 'failed')
    assert.equal(data.ds_intranet.pendingApproval,status === 'pending_approval')
  }
})

test('staged MCP card without a text marker is saved and dispatched through the existing countdown', async t => {
  const f = setup(t, { deepseek: async () => {
    f.runner.stageHandoff({ to: 'ChatGPT', task: '复核代码', report: 'docs/check.md', effort: 'high' })
    return { text: '代码已完成。' }
  } })
  await f.start()
  const card = f.cards()[0]
  assert.equal(card.text, '代码已完成。')
  assert.deepEqual(card.handoff, { to: 'codex', task: '复核代码', report: 'docs/check.md', effort: 'high' })
  f.clock.advance(5000)
  await until(() => f.cards()[0].autoHandoff.state === 'dispatched')
  await f.runner.waitIdle()
  assert.deepEqual(f.calls.map(c => c.provider), ['deepseek', 'codex'])
  assert.ok(f.calls[1].prompt.includes('复核代码') && f.calls[1].prompt.includes('docs/check.md'))
  assert.equal(f.detail().runs.at(-1).origin, 'auto-handoff')
})

test('cancelling during quota check wins over a late available verdict', async t => {
  const pending = Promise.withResolvers()
  const f = setup(t, { deepseek: () => reply('gemini'), check: () => pending.promise })
  const id = await f.start()
  f.clock.advance(5000)
  await until(() => f.cards()[0].autoHandoff.state === 'checking_quota')
  assert.equal(f.runner.cancelAutoHandoff(f.id,id).state, 'cancelled')
  pending.resolve('available')
  await delay(10)
  await f.runner.waitIdle()
  assert.equal(f.timers.size,0)
  assert.equal(f.calls.length,1)
  assert.equal(f.cards()[0].autoHandoff.state,'cancelled')
})
