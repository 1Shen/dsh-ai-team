import test from 'node:test'
import assert from 'node:assert/strict'
import {openDb} from '../gateway/db.mjs'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {migrate} from '../gateway/migrate.mjs'

test('WAL, read-only legacy import and replay', t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'gateway-'))
  const db=openDb(path.join(root,'state.db'))
  t.after(()=>{db.close();fs.rmSync(root,{recursive:true,force:true})})
  const files=new Map()
  function write(f,obj) {
    const file=path.join(root,f),text=typeof obj==='string'?obj:JSON.stringify(obj)
    files.set(file,text)
    fs.mkdirSync(path.dirname(file),{recursive:true})
    fs.writeFileSync(file,text)
  }
  write('employee-center/employees.json',{employees:[{id:'ds_intranet',allowPersonalMemory:true}]})
  write('employee-center/rooms-index.json',{groups:[{id:'g-test',memberSessions:{deepseek:'s'},promptStates:{deepseek:{injected:true}}},{id:'g-bad1'}]})
  write('employee-center/rooms/g-test.json',{messages:[{id:'a',text:'hello'}],runs:[{id:'r'}]})
  write('employee-center/rooms/g-bad1.json','{')
  write('codex-bridge/codex-panel-dm.json',{bindings:{'dm:a':{codex_session_id:'thread'}},turns:{'dm:a':[{id:'c',user_text:'q',reply_text:'a'}]}})
  write('agy-bridge/relay-state.json',{bindings:{b:{conversation_id:'conv',turn_ids:['t']}},turns:[{turn_id:'t',user_text:'hi',response:'yes'}]})
  let warnings=0
  assert.equal(migrate(db,root,undefined,()=>warnings++),true)
  assert.equal(warnings,1)
  assert.equal(migrate(db,root),false)
  assert.equal(db.prepare('PRAGMA journal_mode').get().journal_mode,'wal')
  for(const [table,count] of Object.entries({employees:4,rooms:2,messages:5,sessions:3,runs:1}))
    assert.equal(db.prepare('select count(*) n from '+table).get().n,count,table)
  assert.equal(db.prepare("select allow_personal_memory n from employees where id='ds_intranet'").get().n,0)
  assert.equal(db.prepare("select external_session_id s from sessions where member_id='gemini'").get().s,'conv')
  for(const [file,text] of files)assert.equal(fs.readFileSync(file,'utf8'),text)
})
