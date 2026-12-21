import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { createGroupStore } from '../group-store.js'
import { createGroupRunner } from '../group-runner.js'
import { createGroupResource, GROUP_WRITE_PATHS } from '../group-routes.js'
import { formatTurnCard, buildLayeredRecentContext } from '../group-context.js'
import { createHandoffQuotaCheck, widgetQuotaStatus } from '../index.js'

const reply = to => ({ text: '已完成当前步骤，结论已记录。' + (to ? '\n<!-- GROUP_HANDOFF ' +
  JSON.stringify({to, task:'继续完成交接任务', report:'docs/reports/check.md', effort:'high'}) + ' -->' : '') })
async function until(check) {
  for (let i = 0; i < 300; i++) {
    if (check()) return
    await delay(5)
  }
  assert.fail('condition not reached: ' + check)
}

function setup(t, options = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-auto-'))
  const store = createGroupStore(dir)
  const { id } = store.createGroup({ name:'test', anchorSessionId:'test-anchor', cwd:dir })
  assert.equal(store.getGroupMeta(id).autoHandoff, false)
  assert.equal(store.getGroupMeta(id).autoHandoffMaxHops, 5)
  store.updateGroup(id, {autoHandoff:true, ...options.settings})
  const calls = []
  const timers = new Map()
  let tick = 1000
  const clock = {
    setTimeout(fn, ms) { timers.set(fn, tick + ms); return fn },
    clearTimeout(fn) { timers.delete(fn) },
    advance(ms) {
      tick += ms
      for (const [fn, due] of timers) if (due <= tick) { timers.delete(fn); fn() }
    },
  }
  const call = provider => async args => {
    calls.push({provider, ...args})
    return options[provider] ? options[provider](args) : reply(provider === 'gemini' ? 'deepseek' : 'gemini')
  }
  const runner = createGroupRunner({
    store, autoSeed:false, now:() => tick, handoffClock:clock, dmProgress:options.dmProgress,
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
  const start = async () => {
    await send()
    await until(() => cards()[0]?.autoHandoff.state === 'countdown')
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

test('Host clock survives refresh, expiry competes with immediate clicks, receipt and context are unique', async t => {
  const f = setup(t)
  const source = await f.start()
  assert.deepEqual(f.detail().activeRunIds, [])
  f.clock.advance(4999)
  assert.equal(f.cards()[0].autoHandoff.dueAt, 6000)
  assert.equal(f.calls.length, 1)
  f.clock.advance(1)
  await Promise.allSettled([f.runner.triggerHandoff(f.id,source,true), f.runner.triggerHandoff(f.id,source)])
  await until(() => f.cards()[1]?.autoHandoff.state === 'countdown')
  const {runs,messages,turns} = f.detail()
  assert.equal(runs.length,2)
  assert.equal(f.calls.length,2)
  assert.match(f.calls[1].prompt,/成员交接 · 来自 deepseek/)
  assert.match(f.calls[1].prompt,/docs\/reports\/check.md/)
  assert.equal(messages.filter(m => m.role === 'user').length,1)
  assert.equal(messages.filter(m => m.handoffRecord?.auto).length,1)
  assert.equal(runs[1].origin,'auto-handoff')
  assert.ok(runs[0].memoryId)
  assert.equal(runs[1].memoryId,undefined)
  assert.equal(runs[1].handoffChain.hop,1)
  assert.equal(runs[0].autoHandoff.childRunId,runs[1].id)
  assert.equal((await f.runner.triggerHandoff(f.id,source)).childRunId,runs[1].id)
  assert.doesNotMatch(formatTurnCard(turns[1]),/用户：/)
  assert.match(formatTurnCard(turns[1]),/成员交接/)
  assert.match(JSON.stringify(buildLayeredRecentContext({messages,runs})), /成员交接/)
  const back = f.cards()[1].id
  f.runner.cancelAutoHandoff(f.id,back)
  await Promise.allSettled([f.runner.triggerHandoff(f.id,back), f.runner.triggerHandoff(f.id,back)])
  await until(() => f.cards()[2]?.autoHandoff.state === 'countdown')
  const last = f.detail().runs.at(-1)
  assert.equal(last.origin,'manual-handoff')
  assert.equal(last.handoffChain.chainId,runs[0].id)
  assert.deepEqual(last.handoffChain.visited,['deepseek','gemini'])
  assert.equal(last.handoffChain.hop,2)
  assert.equal(f.calls.length,3)
})

test('three members and two simultaneous rooms keep independent timers and budgets', async t => {
  const f = setup(t,{settings:{autoHandoffMaxHops:2},gemini:()=>reply('codex'),codex:()=>reply('deepseek')})
  const second = f.store.createGroup({name:'second',anchorSessionId:'other',cwd:f.dir})
  f.store.updateGroup(second.id,{autoHandoff:true})
  await f.start()
  await f.send(['deepseek'],{groupId:second.id})
  await until(()=>f.timers.size===2)
  await f.runner.cancelGroupRun(second.id)
  assert.equal(f.timers.size,1)
  f.clock.advance(5000)
  await until(()=>f.cards()[1]?.autoHandoff.state==='countdown')
  f.clock.advance(5000)
  await until(()=>f.cards()[2]?.autoHandoff.reason==='limit')
  assert.deepEqual(f.detail().runs[2].handoffChain.visited,['deepseek','gemini','codex'])
  assert.equal(f.store.getGroupDetail(second.id).runs.length,1)
  assert.equal(f.calls[3].effort,'high')
  assert.equal(f.timers.size,0)
})

test('routes enforce source ownership, cancel countdown, allow explicit manual retry with original target', async t => {
  const f = setup(t)
  const sourceMessageId = await f.start()
  assert.equal((await f.post('handoff/cancel-auto',{sourceMessageId})).status,200)
  f.clock.advance(6000)
  assert.equal(f.calls.length,1)
  assert.equal(f.detail().runs[0].status,'done')
  assert.equal((await f.post('handoff/trigger',{sourceMessageId,immediate:true})).status,409)
  assert.equal((await f.post('handoff/trigger',{sourceMessageId:'no-such-card'})).status,409)
  const action = await f.post('handoff/trigger',{sourceMessageId,to:'deepseek',hop:0,chainId:'fake'})
  assert.equal(action.status,200)
  const child = f.store.getRun(f.id,action.childRunId)
  assert.equal(child.handoffChain.hop,1)
  assert.equal(child.handoffChain.chainId,f.detail().runs[0].id)
  assert.deepEqual(child.called,['gemini'])
  assert.equal((await f.post('update',{autoHandoff:false,autoHandoffMaxHops:10})).group.autoHandoffMaxHops,6)
  assert.equal(f.timers.size,0)
})

for (const mode of ['card','room','single','input','disable']) {
  test('cancel pending quota check: ' + mode, async t => {
    const gate = Promise.withResolvers()
    let signal
    const f = setup(t,{check: args => {signal=args.signal;return gate.promise}})
    const id = await f.start()
    f.clock.advance(5000)
    assert.equal(f.cards()[0].autoHandoff.state,'checking_quota')
    if (mode === 'card') f.runner.cancelAutoHandoff(f.id,id)
    if (mode === 'room') await f.runner.cancelGroupRun(f.id)
    if (mode === 'single') await f.runner.cancelGroupRun(f.id,f.cards()[0].runId)
    if (mode === 'input') await f.send()
    if (mode === 'disable') f.store.updateGroup(f.id,{autoHandoff:false})
    assert.ok(signal.aborted)
    gate.resolve('available')
    await delay(10)
    assert.equal(f.calls.filter(c=>c.provider==='gemini').length,0)
    assert.equal(f.detail().runs[0].status,'done')
    assert.equal(f.cards()[0].autoHandoff.state,'cancelled')
  })
}

test('late response cannot revive a previous epoch after disable/re-enable or new input', async t => {
  for (const toggle of [true,false]) {
    const gate = Promise.withResolvers()
    const f = setup(t,{deepseek:()=>gate.promise,gemini:()=>reply()})
    await f.send()
    if (toggle) {
      f.store.updateGroup(f.id,{autoHandoff:false})
      f.store.updateGroup(f.id,{autoHandoff:true})
    } else await f.send(['gemini'])
    gate.resolve(reply('gemini'))
    await until(()=>f.cards()[0]?.autoHandoff.reason==='obsolete')
    assert.equal(f.timers.size,0)
    assert.equal(f.detail().runs[0].status,'done')
  }
})

test('fresh input cancels auto work during context assembly before adapter invocation', async t => {
  const gate = Promise.withResolvers()
  let projections = 0
  const f = setup(t,{dmProgress:{project:()=>++projections === 2 ? gate.promise : null}})
  const source = await f.start()
  const {childRunId} = await f.runner.triggerHandoff(f.id,source,true)
  await until(()=>projections === 2)
  await f.send(['codex'])
  gate.resolve(null)
  await until(()=>f.store.getRun(f.id,childRunId).status==='cancelled')
  assert.equal(f.calls.filter(c=>c.provider==='gemini').length,0)
  assert.equal(f.store.getMessage(f.id,source).autoHandoff.state,'cancelled')
  assert.equal(f.store.getGroupQueueState(f.id).activeRunIds.includes(childRunId),false)
})

test('duplicate user send does not invalidate countdown, explicit cancellation does', async t => {
  const f = setup(t)
  const first = await f.send(['deepseek'],{requestId:'same'})
  await until(()=>f.timers.size===1)
  const again = await f.send(['deepseek'],{requestId:'same'})
  assert.equal(first.run.id,again.run.id)
  assert.equal(f.timers.size,1)
  await f.runner.cancelGroupRun(f.id,first.run.id)
  assert.equal(f.timers.size,0)
  assert.equal(f.cards()[0].autoHandoff.state,'cancelled')
  assert.equal(f.calls.length,1)
})

test('cancel while waiting for enqueue lock commits neither message nor run', async t => {
  const f = setup(t)
  const source = await f.start()
  // A separate manual card holds the same room lock at its final flush.
  f.store.addRun(f.id, {id:'earlier',status:'done',called:['gemini'],members:[]})
  const old = f.store.appendMessage(f.id, {role:'member',memberId:'gemini',runId:'earlier',
    status:'done',text:'earlier',handoff:{to:'codex',task:'manual'}})
  const saving = Promise.withResolvers()
  const flush = f.store.flushAll
  f.store.flushAll = () => saving.promise
  const manual = f.runner.triggerHandoff(f.id,old.id)
  await until(()=>f.store.getMessage(f.id,old.id).autoHandoff.state==='dispatched')
  const pending = f.runner.triggerHandoff(f.id,source,true)
  await delay(5)
  assert.equal(f.cards()[0].autoHandoff.state,'checking_quota')
  f.runner.cancelAutoHandoff(f.id,source)
  f.store.flushAll = flush
  saving.resolve()
  await assert.rejects(pending)
  await manual
  assert.equal(f.detail().runs.filter(r=>r.origin==='auto-handoff').length,0)
  assert.equal(f.detail().messages.filter(m=>m.handoffRecord?.auto).length,0)
  assert.deepEqual(f.calls.map(c=>c.provider),['deepseek','codex'])
})

for (const restart of [true,false]) {
  test('busy target with waiting_handoff sibling: '+(restart?'restart':'preemption'), async t => {
    const f = setup(t)
    const source = await f.start()
    const held = {id:'held',status:'waiting_handoff',called:['gemini'],channels:{gemini:'agy'},members:[{memberId:'gemini',channel:'agy',status:'needs_handoff'}]}
    f.store.addRun(f.id,held)
    f.store.setGroupQueueState(f.id,{activeRunIds:['held'],pendingQueue:[]})
    const {childRunId} = await f.runner.triggerHandoff(f.id,source,true)
    assert.equal(f.store.getRun(f.id,childRunId).status,'queued')
    let store = f.store
    if (restart) {
      await store.flushAll()
      store = createGroupStore(f.dir)
      store.recoverInterruptedRuns()
    } else await f.send()
    assert.equal(store.getRun(f.id,childRunId).status,'cancelled')
    assert.deepEqual(store.getGroupQueueState(f.id).pendingQueue,[])
    assert.equal(store.getRun(f.id,'held').status,'waiting_handoff')
    assert.equal(f.calls.filter(c=>c.provider==='gemini').length,0)
  })
}

test('restart restores countdown as manual only and stop clears timer', async t => {
  const f = setup(t)
  const id = await f.start()
  await f.store.flushAll()
  const snapshot = createGroupStore(f.dir)
  snapshot.recoverInterruptedRuns()
  assert.equal(snapshot.getMessage(f.id,id).autoHandoff.reason,'restart')
  f.runner.stop()
  assert.equal(f.timers.size,0)
  f.clock.advance(6000)
  assert.equal(f.calls.length,1)
})

test('multiple members, partial failure, intranet and exhausted quotas never auto dispatch', async t => {
  for (const reason of ['single','partial','intranet','exhausted']) {
    const f = setup(t,{check:async()=>reason, gemini:()=>{if(reason==='partial')throw Error('test');return reply()}})
    if (reason==='single'||reason==='partial') await f.send(['deepseek','gemini'])
    else if (reason==='intranet') await f.send([], {override:{members:['deepseek'],deepseekChannel:'intranet'}})
    else { await f.start(); f.clock.advance(5000) }
    await until(()=>f.cards()[0]?.autoHandoff.state==='fallback_manual')
    assert.equal(f.cards()[0].autoHandoff.reason,reason==='partial'?'single':reason)
    assert.equal(f.timers.size,0)
    assert.equal(f.detail().runs.length,1)
  }
})

test('read-only widget fetch, no refresh or redirects, stale/malformed/zero/failed checks close safely', async () => {
  const good = {ok:true,fiveH:{remainingPct:3},weekly:null}
  assert.equal(widgetQuotaStatus(good),'available')
  for (const data of [null,{ok:true},{...good,stale:true},{...good,weekly:{}},{...good,ok:false}]) {
    assert.equal(widgetQuotaStatus(data),'unknown')
  }
  assert.equal(widgetQuotaStatus({...good,weekly:{remainingPct:0}}),'exhausted')
  const origin = ()=>'http://127.0.0.1:18080'
  const probe = createHandoffQuotaCheck(origin,{getQuota:async()=>good},async (url,opts)=>{
    assert.equal(url,origin()+'/dsh-gemini/quota.json')
    assert.equal(opts.redirect,'error')
    assert.equal(opts.method,'GET')
    assert.ok(opts.signal)
    return Response.json(good)
  })
  for (const provider of ['gemini','codex','deepseek']) assert.equal(await probe({member:{provider}}),'available')
  const timeout = t => t.signal.aborted ? Promise.reject(t.signal.reason) : new Promise((_,reject) =>
    t.signal.addEventListener('abort',()=>reject(t.signal.reason),{once:true}))
  const waiting = createHandoffQuotaCheck(origin,null,(_,opts)=>timeout(opts))
  const ctrl = new AbortController()
  const pending = waiting({member:{provider:'gemini'}, signal:ctrl.signal})
  ctrl.abort()
  assert.equal(await pending,'unknown')
  const failed = createHandoffQuotaCheck(origin,null,async()=>{throw Error('offline')})
  assert.equal(await failed({member:{provider:'gemini'}}),'unknown')
})

test('unknown quota permits automatic return until configured cap', async t => {
  const f = setup(t,{check:async()=> 'unknown',settings:{autoHandoffMaxHops:2}})
  await f.start()
  f.clock.advance(5000)
  await until(()=>f.cards()[1]?.autoHandoff.state==='countdown')
  f.clock.advance(5000)
  await until(()=>f.cards()[2]?.autoHandoff.reason==='limit')
  assert.deepEqual(f.calls.map(c=>c.provider), ['deepseek','gemini','deepseek'])
})

test('room status projects cached activity without invoking providers', async t => {
  const f = setup(t)
  await f.start()
  const api = createGroupResource({store:f.store, runner:f.runner, server:{getPort:()=>18080,getProtocol:()=>'http:'},
    peekCodex:()=>({available:null,loggedIn:null,running:true})})
  const res = await api(new Request('http://127.0.0.1:18080/agy-panel/api/rooms/status-summary?anchor=test-anchor&room_id='+f.id,{headers:{host:'127.0.0.1:18080'}}))
  const data = await res.json()
  assert.equal(data.group.pendingAutoHandoff,true)
  assert.equal(data.codex.running,true)
  assert.equal(data.codex.available,null)
  assert.equal(f.calls.length,1)
})
