import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createMemberCooldown, parseAgyUsageReset, parseCodexQuotaReset, DEFAULT_COOLDOWN_MS } from '../gateway/cooldown.mjs'
import { createGroupStore } from '../gateway/repo-rooms.mjs'
import { createGroupRunner, buildMemberDeltaSection } from '../gateway/runner.mjs'

// The local probe lives outside tracked release files. Keep the two public bucket shapes for clean checkouts.
const path = new URL('../docs/refactor/probes/agy-usage.json', import.meta.url)
const raw = existsSync(path) ? readFileSync(path) : Buffer.from(JSON.stringify({
  status:'SUCCESS', command:{data:{groups:[{name:'Gemini Models', buckets:['weekly','5h'].map(window =>
    ({ id:'gemini-'+window, window, remaining_fraction:1, reset_time:null }))}]}}
}))
const fixture = JSON.parse(raw.toString(raw[0] === 255 ? 'utf16le' : 'utf8').replace(/^\uFEFF/,''))
const start = Date.UTC(2026,0,1)
const iso = ms => new Date(start + ms).toISOString()
function usage(weekly, short, reset = true) {
  const data = structuredClone(fixture)
  for (const b of data.command.data.groups.find(g => g.name === 'Gemini Models').buckets) {
    b.remaining_fraction = b.window === 'weekly' ? weekly : short
    b.reset_time = reset ? iso(b.window === 'weekly' ? 2000 : 1000) : null
  }
  return data
}
test('Gemini real fixture, single, combined and missing resets', () => {
  assert.deepEqual(parseAgyUsageReset(JSON.stringify(fixture)), {ok:true, exhausted:false, weeklyRemaining:1, fiveHourRemaining:1, resetAt:null})
  assert.equal(parseAgyUsageReset(usage(1,0)).resetAt,iso(1000))
  assert.equal(parseAgyUsageReset(usage(0,1)).resetAt,iso(2000))
  assert.equal(parseAgyUsageReset(usage(0,0)).resetAt,iso(2000))
  assert.equal(parseAgyUsageReset(usage(0,0,false)).resetAt,null)
  assert.equal(parseAgyUsageReset({...fixture,status:'ERROR'}).ok,false)
})
test('Codex resets and fallback for both providers', async () => {
  for (const key of ['fiveH','weekly']) assert.deepEqual(parseCodexQuotaReset({[key]:{remainingPct:0,resetsAt:iso(500)}}),{exhausted:true, resetAt:iso(500)})
  assert.equal(parseCodexQuotaReset(null,'429 until '+iso(1000)).resetAt,iso(1000))
  const c = createMemberCooldown({now:()=>start,probeGeminiUsage:()=>usage(0,0,false),probeCodexQuota:()=>({weekly:{remainingPct:0}})})
  for (const provider of ['codex','gemini']) assert.equal((await c.reportQuotaError({memberId:provider,provider,err:new Error('429')})).resetAt,iso(DEFAULT_COOLDOWN_MS))
  c.dispose()
})
test('real runner suppresses calls, renews once and recovers without polluting group context', async t => {
  let now = start, calls = 0, probes = 0, timer
  const dir = mkdtempSync(join(tmpdir(),'resting-'))
  const store = createGroupStore(dir)
  const { id } = store.createGroup({name:'quota',anchorSessionId:'quota-test',cwd:dir})
  const clock = {setTimeout(fn){timer=fn;return {}},clearTimeout(){timer=null}}
  const cooldown = createMemberCooldown({now:()=>now,clock,probeGeminiUsage:()=>[usage(1,0),usage(0,1),fixture][probes++],
    onEmitNotice:({type,memberId,groupId,messageText,resetAt})=>store.appendMessage(groupId,{
      channelId:'group',role:'member',memberId,text:messageText,meta:{kind:'quota_notice',event:type,resetAt}})})
  const runner = createGroupRunner({store,cooldown,autoSeed:false,adapters:{gemini:{isAvailable:()=>true,call:async()=>{calls++;throw new Error('429')}}}})
  t.after(async()=>{runner.stop();cooldown.dispose();await store.flushAll();rmSync(dir,{recursive:true,force:true})})
  const notices = () => store.getGroupDetail(id).messages.filter(m=>m.meta?.kind==='quota_notice')
  for (let n=0;n<2;n++) {
    await runner.enqueueMessage({groupId:id,text:'@Gemini ping'})
    await runner.waitIdle()
    assert.equal(calls,1)
    assert.equal(notices().length,1)
    assert.equal(cooldown.isResting('gemini'),true)
  }
  now += 1000
  await timer()
  assert.equal(cooldown.getState('gemini').resetAt,iso(2000))
  now += 1000
  await timer()
  assert.equal(cooldown.isResting('gemini'),false)
  assert.deepEqual(notices().map(m=>m.meta.event),['member_resting','member_back'])
  assert.equal(await buildMemberDeltaSection({messages:notices(),memberId:'codex'}),'')
  assert.equal(store.getContextData(id).turns.length,0)
  assert.equal(calls,1)
})

test('single Gemini bucket can exhaust and recover independently', async () => {
  for (const window of ['weekly','5h']) {
    let now = start
    const probeGeminiUsage = () => {
      const data = usage(now > start ? 1 : 0,now > start ? 1 : 0)
      const group = data.command.data.groups.find(g => g.name === 'Gemini Models')
      group.buckets = group.buckets.filter(b => b.window === window)
      return data
    }
    const c = createMemberCooldown({now:()=>now,probeGeminiUsage})
    const state = await c.reportQuotaError({memberId:'gemini',provider:'gemini'})
    assert.equal(state.resetAt,iso(window === 'weekly' ? 2000 : 1000))
    now += 2000
    assert.equal(await c.checkRecovery('gemini'),true)
    c.dispose()
  }
})
test('agy probe resolves binary per call and limits inherited environment', async () => {
  const {agyProbeOptions} = await import('../gateway/cooldown.mjs')
  const source = {DSH_AGY_BIN:'one',Path:'bin',AGY_HOME:'home',LC_ALL:'C',XDG_CONFIG_HOME:'cfg',OTHER:'omit',PATH_EXTRA:'omit'}
  assert.equal(agyProbeOptions(source).bin,'one')
  source.DSH_AGY_CLI = 'two'
  assert.deepEqual(agyProbeOptions(source),{bin:'two',env:{Path:'bin',AGY_HOME:'home',LC_ALL:'C',XDG_CONFIG_HOME:'cfg'}})
})
