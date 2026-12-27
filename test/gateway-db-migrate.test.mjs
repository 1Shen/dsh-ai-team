import test from 'node:test'
import assert from 'node:assert/strict'
import {openDb} from '../gateway/db.mjs'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {migrate} from '../gateway/migrate.mjs'
import {startGateway} from '../gateway/server.mjs'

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

test('migrate tolerates malformed employees, empty/duplicate message ids and bad room structures', t => {
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'gateway-bad-'))
  const db=openDb(path.join(root,'state.db'))
  t.after(()=>{try{db.close()}catch{};fs.rmSync(root,{recursive:true,force:true})})
  const write=(file,obj)=>{
    const full=path.join(root,file)
    fs.mkdirSync(path.dirname(full),{recursive:true})
    fs.writeFileSync(full,typeof obj==='string'?obj:JSON.stringify(obj))
  }
  write('employee-center/employees.json',{employees:[{id:'ds_intranet',allowPersonalMemory:true},{id:123},{},{id:'custom',displayName:'C'},null]})
  write('employee-center/rooms-index.json',{groups:[{id:'good'},{id:'bad'},{id:'bad2'},{id:null},{id:'bad id!'},{id:'good'}]})
  write('employee-center/rooms/good.json',{messages:[
    {id:'m1',text:'one'},{id:'m1',text:'duplicate'},{text:'no-id'},null,'string',{id:'',text:'empty'},{id:'m2',text:'two'}
  ],runs:[{id:'r1'}]})
  write('employee-center/rooms/bad.json','{')
  write('employee-center/rooms/bad2.json',{messages:'not-an-array',runs:{bad:null,ok:{id:'r2'}}})
  const warnings=[]
  assert.equal(migrate(db,root,undefined,msg=>warnings.push(msg)),true)
  assert.ok(warnings.some(w=>/Invalid legacy JSON/.test(w)), 'corrupt room JSON warned')
  const emp=db.prepare('SELECT id FROM employees ORDER BY id').all().map(r=>r.id)
  assert.ok(emp.includes('custom')&&emp.includes('ds_intranet'))
  assert.equal(emp.filter(id=>id==='123').length,0)
  const roomIds=db.prepare('SELECT id FROM rooms ORDER BY id').all().map(r=>r.id)
  assert.deepEqual(roomIds,['bad','bad2','good'])
  const good=db.prepare("SELECT id,text FROM messages WHERE room_id='good' ORDER BY id").all()
  assert.equal(good.length,4) // m1 + m2 + two deterministic fallback ids; duplicate/null/string skipped
  assert.equal(new Set(good.map(r=>r.id)).size,4)
  assert.ok(good.every(r=>typeof r.id==='string'&&r.id.trim()))
  assert.equal(good.some(r=>r.text==='duplicate'),false)
  assert.ok(good.some(r=>r.text==='no-id')&&good.some(r=>r.text==='empty'))
  assert.equal(db.prepare("SELECT COUNT(*) n FROM runs WHERE room_id='bad2'").get().n,1)
  assert.equal(migrate(db,root,undefined,msg=>warnings.push(msg)),false)
})

test('startGateway falls back to a free port when preferred port is occupied and cleans a stale lock', async t => {
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'gateway-port-'))
  let g1=null,g2=null
  const agyOptions={transport:'stream-json',spawn(){throw Error('unused')}}
  t.after(async()=>{try{await g1?.close()}catch{};try{await g2?.close()}catch{};fs.rmSync(root,{recursive:true,force:true})})
  const base=name=>({root:path.join(root,name),dir:path.join(root,name+'-gw'),groupDir:path.join(root,name+'-group'),port:0,chrome:false,agyOptions})
  g1=await startGateway(base('one'))
  assert.ok(g1.port>0)
  const dir2=path.join(root,'two-gw')
  fs.mkdirSync(dir2,{recursive:true})
  fs.writeFileSync(path.join(dir2,'gateway.lock'),String(process.pid))
  fs.writeFileSync(path.join(dir2,'runtime.json'),'{bad')
  g2=await startGateway({...base('two'),dir:dir2,port:g1.port})
  assert.notEqual(g2.port,g1.port)
  assert.ok(g2.port>0)
  const runtime=JSON.parse(fs.readFileSync(path.join(dir2,'runtime.json'),'utf8'))
  assert.equal(runtime.port,g2.port)
  assert.equal(runtime.pid,process.pid)
})
