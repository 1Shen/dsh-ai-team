import {groupGemini} from '../gateway/server.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openDb} from '../gateway/db.mjs'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {createGroupRunner} from '../gateway/runner.mjs'
import {createGroupStore} from '../gateway/repo-rooms.mjs'
import {createMemberCooldown} from '../gateway/cooldown.mjs'
test('four members, stable SQLite prefixes, intranet isolation and cooldown recovery',async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'isolated-'))
  const db=openDb(':memory:')
  const store=createGroupStore(dir,{db,layout:'rooms'})
  const g=store.createGroup({name:'test',anchorSessionId:'hub-a',cwd:dir})
  assert.equal(new Set(g.members.map(m=>m.id)).size,4)
  db.prepare(`INSERT INTO user_memories (id,layer,member_id,category,summary,importance,status,superseded_by,source_channel,source_turn_id,event_date,created_at,updated_at)
    VALUES ('m1','core','','preference','private-marker',3,'active','','','','','2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z')`).run()
  const prompts=[]
  const call=async({prompt})=>{prompts.push(prompt);return {text:'ok'}}
  const runner=createGroupRunner({store,db,autoSeed:false,adapters:{
    deepseek:{isAvailable:()=>true,callLocal:call},relay:{isAvailable:()=>true,callIntranet:call}}})
  t.after(()=>{runner.stop();db.close();fs.rmSync(dir,{recursive:true,force:true})})
  for(const text of ['@DeepSeek hello','@DeepSeek again','@出差DS 内网查询']){
    await runner.enqueueMessage({groupId:g.id,text})
    await runner.waitIdle()
  }
  assert.match(prompts[0],/private-marker/)
  assert.doesNotMatch(prompts[1]+prompts[2],/private-marker/)
  assert.equal(db.prepare('select sum(prefix_injected) n from sessions').get().n,2)
  let now=Date.now()
  const opts={db,now:()=>now,probeGeminiUsage:async()=>({buckets:[{id:"gemini-5h",remainingFraction:1}]})}
  const first=createMemberCooldown(opts)
  await first.reportQuotaError({memberId:'gemini',provider:'gemini',groupId:g.id})
  first.dispose()
  const next=createMemberCooldown(opts)
  assert.ok(next.isResting('gemini'))
  now+=86400000
  assert.ok(await next.checkRecovery('gemini'))
  next.dispose()
  assert.equal(db.prepare('select count(*) n from cooldowns').get().n,0)
})

test('cancelGroupRun targets the running gateway Gemini key',{timeout:5000},async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cancel-'))
  const db=openDb(':memory:')
  const store=createGroupStore(dir,{db,layout:'rooms'})
  const g=store.createGroup({name:'test',anchorSessionId:'hub-a',cwd:dir})
  const started=Promise.withResolvers(), pending=Promise.withResolvers()
  let cancelled
  const gemini=groupGemini({isAvailable:()=>true,call(data){
    started.resolve(data.callerKey)
    return pending.promise
  },cancel(key){cancelled=key;pending.resolve({text:'cancelled'})}}, {peek:()=>({running:false})})
  const runner=createGroupRunner({store,autoSeed:false,adapters:{gemini}})
  t.after(()=>{runner.stop();db.close();fs.rmSync(dir,{recursive:true,force:true})})
  await runner.enqueueMessage({groupId:g.id,text:'@Gemini hello'})
  assert.equal(await started.promise,'dm:'+g.anchorSessionId+':gemini')
  await runner.cancelGroupRun(g.id)
  await runner.waitIdle()
  assert.equal(cancelled,await started.promise)
})
