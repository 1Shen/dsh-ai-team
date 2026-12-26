import test from 'node:test'
import assert from 'node:assert/strict'
import {openDb} from '../gateway/db.mjs'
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
    p.stdin.on('data',buf=>{
      if(args[0]!=='acp'){
        send({event:'result',result:{response:'fallback',conversation_id:'resumed'}})
        setImmediate(()=>p.emit('close',0))
        return
      }
      const {method,id,params}=JSON.parse(buf)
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
  fail=true
  assert.equal((await agy.call({...data,callerKey:'fallback'})).text,'fallback')
  assert.ok(calls.at(-1).includes('stream-json'))
  const codex=createCodexAdapter({startCodexJob:async args=>({status:'completed',final_text:'ok',session_id:args.session_id})})
  assert.equal((await codex.call({...data,sessionId:'resume'})).sessionId,'resume')
})
