import { spawn as start } from 'node:child_process'
import { createInterface } from 'node:readline'
import { normalize } from '../normalize.mjs'
import { session } from '../db.mjs'

import {agyProbeOptions,isQuotaExhaustedError} from '../cooldown.mjs'
export function createGeminiAdapter({ db, spawn=start, bin=agyProbeOptions().bin, transport=process.env.TEAM_GATEWAY_AGY_TRANSPORT, emit=()=>{}, handshakeMs=5000 }={}) {
  const pool = new Map(), active = new Map()
  let fallback = transport === 'stream-json'
  function launch(args,cwd) {
    const child = spawn(bin,args,{cwd,windowsHide:true,stdio:['pipe','pipe','pipe']})
    child.stderr?.resume()
    child.stdin.on('error',()=>{})
    return child
  }
  function connect(key,cwd) {
    const proc = launch(['acp','--stdio','--dangerously-skip-permissions'],cwd)
    const pending = new Map()
    let seq=0
    const send = obj => proc.stdin.write(JSON.stringify({jsonrpc:'2.0',...obj})+'\n')
    const client = {proc,send,rpc(method,params,timeout=handshakeMs) {
      return new Promise((resolve,reject)=>{
        const id=++seq
        const timer=timeout && setTimeout(()=>{pending.delete(id);reject(Error('ACP timeout'))},timeout)
        pending.set(id, msg=>{
          clearTimeout(timer)
          if (msg.error) reject(Object.assign(Error('ACP request failed'),{code:msg.error.code,quotaExhausted:isQuotaExhaustedError(msg.error)}))
          else resolve(msg.result)
        })
        send({id,method,params})
      })
    }}
    pool.set(key,client)
    const close=()=>{
      if(pool.get(key)===client) pool.delete(key)
      clearTimeout(client.idle)
      for(const cb of pending.values()) cb({error:{}})
      pending.clear()
    }
    proc.once('error',close)
    proc.once('close',close)
    createInterface({input:proc.stdout}).on('line',line=>{
      let msg
      try {msg=JSON.parse(line)} catch {return}
      if(msg.method==='session/update') client.update?.(msg)
      else if(msg.method && msg.id!=null) send({id:msg.id,error:{code:-32601,message:'Unsupported'}})
      else {pending.get(msg.id)?.(msg);pending.delete(msg.id)}
    })
    return client
  }
  async function call({callerKey,cwd,prompt,model,effort,signal,timeoutMs,prefix='',reloadPrefix,onEvent,roomId}) {
    if(active.has(callerKey)) throw Object.assign(Error('Gemini busy'),{code:'GEMINI_BUSY'})
    const key=cwd+'\0'+callerKey
    const row=db?.prepare('SELECT * FROM sessions WHERE key=?').get(callerKey)
    const tools=[]
    let thinkingText=''
    let id=row?.external_session_id, injected=row?.prefix_injected, text='',usage,client,proc
    const abort=new AbortController()
    abort.started=Date.now()
    active.set(callerKey,abort)
    const cancel=()=>abort.abort()
    signal?.addEventListener('abort',cancel)
    const timer=timeoutMs>0 && setTimeout(cancel,timeoutMs)
    const input=()=> !injected && prefix ? prefix+'\n\n'+prompt : prompt
    const update=raw=>{
      id=raw.init?.conversation_id || raw.result?.conversation_id || raw.conversation_id || raw.conversationId || id
      usage=raw.result?.usage || raw.usage || usage
      if(raw.result?.response && !text) raw={type:'text',text:raw.result.response}
      if(raw.step_update) {
        const s=raw.step_update
        if(s.step_type==='tool') raw={type:s.state==='ACTIVE'?'tool_call':'tool_result',
          callId:String(s.step_index),name:s.tool_info?.name,ok:s.state==='DONE',summary:s.tool_info?.output}
        else raw={...s,type:s.step_type==='agent_response'?'text':s.step_type,text:s.text_delta}
      }
      for(const event of normalize(raw,'gemini')){
        if(event.type==='thought_delta') thinkingText+=event.text
        if(event.type.startsWith('tool_')) tools.push(event)
        if(event.type==='text_delta') text+=event.text
        if(event.type!=='done'){ emit({...event,channelId:callerKey,roomId});onEvent?.(event) }
      }
    }
    abort.signal.onabort=()=>{
      if(proc) proc.kill()
      else if(client) {
        client.send({method:'session/cancel',params:{sessionId:id}})
        setTimeout(()=>{if(active.get(callerKey)===abort)client.proc.kill()},2000).unref()
      }
    }
    try {
      signal?.throwIfAborted()
      if(!fallback){
        try {
          client=pool.get(key) || connect(key,cwd)
          clearTimeout(client.idle)
          client.update=update
          if(!client.id){
            await client.rpc('initialize',{protocolVersion:1,clientCapabilities:{}})
            const options={cwd,model,effort,mcpServers:[]}
            if(id) try {await client.rpc('session/load',{...options,sessionId:id})}
            catch(err){if(err.quotaExhausted)throw err;id=null;if(injected && reloadPrefix)prefix=reloadPrefix();injected=false;db?.prepare('UPDATE sessions SET prefix_injected=0,external_session_id=? WHERE key=?').run('',callerKey)}
            if(!id) id=(await client.rpc('session/new',options)).sessionId
            if(!id) throw Error('missing ACP session')
            client.id=id
          }
          id=client.id
        } catch(err) {
          client?.proc.kill()
          if(err.quotaExhausted)throw err
          fallback=true
          console.warn('ACP unavailable; using stream-json')
        }
        if(!fallback){
          abort.signal.throwIfAborted()
          try {
            const result=await client.rpc('session/prompt',{sessionId:id,prompt:[{type:'text',text:input()}]},0)
            usage=result?.usage
            client.idle=setTimeout(()=>client.proc.kill(),900000)
            client.idle.unref()
          } catch(err) {
            if(err.quotaExhausted || text || ![-32601,-32602].includes(err.code)) throw err
            client.proc.kill()
            fallback=true
            console.warn('ACP incompatible; using stream-json')
          }
        }
      }
      if(fallback && !text){
        abort.signal.throwIfAborted()
        proc=launch(['-p','--output-format','stream-json','--dangerously-skip-permissions',...(id?['--conversation',id]:[]),...(model?['--model',model]:[])],cwd)
        await new Promise((resolve,reject)=>{
          proc.once('error',reject)
          let exhausted=false
          proc.stderr?.on('data',chunk=>{exhausted ||= isQuotaExhaustedError(String(chunk))})
          proc.once('close',code=>{
            if(exhausted && (code!==0 || !text))reject(Object.assign(Error('Gemini quota'),{status:429}))
            else if(code===0)resolve()
            else reject(Error('agy exit '+code))
          })
          createInterface({input:proc.stdout}).on('line',line=>{
            try {const msg=JSON.parse(line);exhausted ||= isQuotaExhaustedError(msg.error || msg.result?.error);update(msg)} catch {}
          })
          proc.stdin.end(input())
        })
      }
      abort.signal.throwIfAborted()
      if(!text.trim()) throw Error('Gemini returned no text')
      if(db) session(db,callerKey,'gemini',callerKey,id,{model,effort,usage,cwd},Boolean(id))
      emit({type:'done',memberId:'gemini',roomId,channelId:callerKey,usage})
      return {text,sessionId:id,usage,thinkingText,toolEvents:tools}
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort',cancel)
      active.delete(callerKey)
    }
  }
  return {call,reset(key){
    for(const [id,c] of pool) if(id.endsWith('\0'+key)){c.proc.kill();pool.delete(id)}
    db?.prepare('DELETE FROM sessions WHERE key=?').run(key)
  },isAvailable:()=>true,cancel(key,{sinceMs=0}={}){
    const task=active.get(key)
    if(!task || task.started<sinceMs)return {flagged:false,foreign:true}
    task.abort()
    return {flagged:true}
  },dispose(){
    for(const a of active.values()) a.abort()
    for(const c of pool.values()) c.proc.kill()
  }}
}
