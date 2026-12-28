import test from 'node:test'
import assert from 'node:assert/strict'
import {groupGemini} from '../gateway/server.mjs'
import {geminiDm} from '../gateway/gemini-dm.mjs'
import {openDb,session,saveDocument} from '../gateway/db.mjs'
import {EventEmitter} from 'node:events'
import {PassThrough} from 'node:stream'
import {normalize,types} from '../gateway/normalize.mjs'
import {createGeminiAdapter,createCodexAdapter} from '../gateway/adapters.mjs'
import {hostAdapter} from '../gateway/adapters/dsh-adapter.mjs'

test('normalized events and host unavailable',async()=>{
  for(const type of types)assert.equal(normalize({type},'gemini')[0].type,type)
  assert.equal(normalize({sessionUpdate:'agent_thought_chunk',content:{text:'sample'}},'gemini')[0].text,'sample')
  await assert.rejects(hostAdapter({}).deepseek.callLocal({}),{status:503})
})
test('ACP reuse and cancel, handshake fallback and codex binding',async t=>{
  const db=openDb(':memory:')
  const inputs=[],calls=[]
  let fail=false,waiting
  function spawn(bin,args){
    calls.push(args)
    const p=Object.assign(new EventEmitter(),{stdin:new PassThrough(),stdout:new PassThrough(),kill(){p.emit('close',1)}})
    const send=obj=>p.stdout.write(JSON.stringify(obj)+'\n')
    if(args[0]!=='acp'){
      setImmediate(()=>{
        send({event:'result',result:{response:'fallback',conversation_id:'resumed'}})
        setImmediate(()=>p.emit('close',0))
      })
      return p
    }
    p.stdin.on('data',buf=>{
      const {method,id,params}=JSON.parse(buf)
      if(method==='session/load')return send({id,error:{code:-1}})
      if(fail)return send({id,error:{code:-32601}})
      if(method==='session/prompt'){
        inputs.push(params.prompt[0].text)
        if(inputs.length===3){waiting=id;return}
        send({method:'session/update',params:{update:{sessionUpdate:'agent_message_chunk',content:{text:'answer'}}}})
      }
      if(method==='session/cancel')return send({id:waiting,result:{}})
      send({id,result:{sessionId:'conversation'}})
    })
    return p
  }
  const agy=createGeminiAdapter({db,spawn,transport:'acp'})
  t.after(()=>{agy.dispose();db.close()})
  const data={cwd:process.cwd(),callerKey:'test',prompt:'question',prefix:'profile'}
  for(let i=0;i<2;i++) assert.equal((await agy.call(data)).text,'answer')
  assert.equal(calls.length,1)
  assert.deepEqual(inputs,['profile\n\nquestion','question'])
  const pending=agy.call(data)
  agy.cancel('test')
  await assert.rejects(pending,{name:'AbortError'})
  session(db,'dm:test:gemini','gemini','dm:test:gemini','expired')
  const group=groupGemini(agy,{peek:()=>({running:false})})
  await group.call({...data,roomId:'r',prefix:'',reloadPrefix:()=>'[个人人设]'})
  assert.equal(inputs.at(-1),'question')
  fail=true
  assert.equal((await agy.call({...data,callerKey:'fallback'})).text,'fallback')
  assert.ok(calls.at(-1).includes('stream-json'))
  assert.ok(calls.at(-1).some(a => a.startsWith('--print=')))
  assert.ok(calls.at(-1).includes('--dangerously-skip-permissions'))
  const codex=createCodexAdapter({startCodexJob:async args=>({status:'completed',final_text:'ok',session_id:args.session_id})})
  assert.equal((await codex.call({...data,sessionId:'resume'})).sessionId,'resume')
})

test('default transport is stream-json with --print=, safe model default and full permission flag', async t => {
  const db=openDb(':memory:')
  const calls=[]
  const agy=createGeminiAdapter({db,spawn(bin,args,options){
    calls.push({args,options})
    const p=Object.assign(new EventEmitter(),{stdin:new PassThrough(),stdout:new PassThrough(),stderr:new PassThrough()})
    setImmediate(()=>{
      p.stdout.write(JSON.stringify({event:'init',conversation_id:'conv-1'})+'\n')
      p.stdout.write(JSON.stringify({event:'step_update',step_update:{conversation_id:'conv-1',step_index:3,state:'ACTIVE',step_type:'agent_response',text_delta:'你好'}})+'\n')
      p.stdout.write(JSON.stringify({event:'result',result:{conversation_id:'conv-1',status:'SUCCESS',response:'你好',usage:{input_tokens:1}}})+'\n')
      p.emit('close',0)
    })
    return p
  }})
  t.after(()=>{agy.dispose();db.close()})
  const res=await agy.call({callerKey:'default-test',cwd:process.cwd(),prompt:'hello',prefix:'[人设]'})
  assert.equal(res.text,'你好')
  assert.equal(res.sessionId,'conv-1')
  assert.deepEqual(calls[0].args,['--output-format','stream-json','--dangerously-skip-permissions','--model','gemini-4-neon-high','--print=[人设]\n\nhello'])
  assert.equal(calls[0].options.stdio[0],'ignore')
  assert.ok(calls[0].args.includes('--dangerously-skip-permissions'))
  await agy.call({callerKey:'group-low',cwd:process.cwd(),prompt:'test',effort:'low'})
  assert.ok(calls.at(-1).args.includes('gemini-4-neon-low'))
  assert.equal(db.prepare('SELECT model FROM sessions WHERE key=?').get('group-low').model,'gemini-4-neon-low')
  await agy.call({callerKey:'group-custom',cwd:process.cwd(),prompt:'test',model:'gemini-4-neon-xhigh',effort:'low'})
  assert.ok(calls.at(-1).args.includes('gemini-4-neon-xhigh'))
})

test('stream-json rejects over 30000 chars with controlled TOO_LONG and never spawns', async t => {
  const db=openDb(':memory:')
  let spawned=0
  const agy=createGeminiAdapter({db,spawn(){spawned++;throw Error('must not spawn')}})
  t.after(()=>{agy.dispose();db.close()})
  await assert.rejects(agy.call({callerKey:'long',cwd:process.cwd(),prompt:'x'.repeat(30001)}),
    err=>err.code==='TOO_LONG'&&err.status===413)
  assert.equal(spawned,0)
})

test('stream-json recognizes JSONL quota errors and returns quotaExhausted', async t => {
  const db=openDb(':memory:')
  const agy=createGeminiAdapter({db,spawn(){
    const p=Object.assign(new EventEmitter(),{stdin:new PassThrough(),stdout:new PassThrough(),stderr:new PassThrough()})
    setImmediate(()=>{
      p.stdout.write(JSON.stringify({event:'result',result:{status:'ERROR',error:{code:'RESOURCE_EXHAUSTED',message:'quota exceeded'}}})+'\n')
      p.emit('close',0)
    })
    return p
  }})
  t.after(()=>{agy.dispose();db.close()})
  await assert.rejects(agy.call({callerKey:'quota-jsonl',cwd:process.cwd(),prompt:'hi'}),
    err=>err.status===429&&err.quotaExhausted===true)
})

test('CLI override and missing conversation id keep prefix pending',async t=>{
  const db=openDb(':memory:')
  const old=process.env.DSH_AGY_CLI
  process.env.DSH_AGY_CLI='custom.exe'
  t.after(()=>{db.close();if(old===undefined)delete process.env.DSH_AGY_CLI;else process.env.DSH_AGY_CLI=old})
  const agy=createGeminiAdapter({db,transport:'stream-json',spawn(bin){
    assert.equal(bin,'custom.exe')
    const p=Object.assign(new EventEmitter(),{stdin:new PassThrough(),stdout:new PassThrough()})
    setImmediate(()=>{
      p.stdout.end(JSON.stringify({event:'result',result:{response:'ok'}})+'\n')
      p.emit('close',0)
    })
    return p
  }})
  await agy.call({callerKey:'test',cwd:process.cwd(),prompt:'hello'})
  assert.equal(db.prepare('select prefix_injected from sessions').get().prefix_injected,0)
})

test('rooms projection preserves adapter session metadata',t=>{
  const db=openDb(':memory:')
  t.after(()=>db.close())
  session(db,'group:r:gemini','gemini','r','external',{model:'m',effort:'high',sandbox:'s',usage:{n:2}})
  const row=()=>db.prepare('select model,effort,sandbox,usage_json,prefix_injected,external_session_id from sessions').get()
  const before=row()
  saveDocument(db,'rooms-index',{groups:[{id:'r',promptStates:{gemini:{injected:false}}}]})
  assert.deepEqual(row(),before)
})

test('Gemini DM rejects malformed JSON and reports quota',async t=>{
  const db=openDb(':memory:')
  t.after(()=>db.close())
  let notice
  const agy=createGeminiAdapter({db,transport:'stream-json',spawn(){
    const p=Object.assign(new EventEmitter(),{stdin:new PassThrough(),stdout:new PassThrough(),stderr:new PassThrough()})
    setImmediate(()=>{p.stderr.end('429');p.emit('close',1)})
    return p
  }})
  const dm=geminiDm({db,resolve:async()=>({cwd:process.cwd()}),prefix:()=>'',
    agy,cooldown:{async reportQuotaError(data){notice=data}}})
  const post=body=>dm.route(new Request('http://localhost/send',{method:'POST',body}))
  const bad=await post('{')
  assert.equal(bad.status,400)
  assert.equal((await bad.json()).code,'BAD_REQUEST')
  assert.equal((await post(JSON.stringify({text:'test',dsh_session_id:'sid'}))).status,200)
  await new Promise(setImmediate)
  assert.equal(notice.memberId,'gemini')
})
