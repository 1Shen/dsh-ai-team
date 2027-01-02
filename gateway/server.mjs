import { memberCanonicalName, channelDisplayName } from './route-policy.mjs'
import { createAttachments, MAX_ATTACHMENT_BODY_BYTES, UPLOAD_PATH } from './attachments.mjs'
import {normalize} from './normalize.mjs'
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {timingSafeEqual,randomBytes} from 'node:crypto'
import {openDb,session,transaction} from './db.mjs'
import {migrate} from './migrate.mjs'
import {createBus} from './event-bus.mjs'
import {hostAdapter} from './adapters/dsh-adapter.mjs'
import {createGeminiAdapter,createCodexAdapter,EMPLOYEE_BUSY_MESSAGES} from './adapters.mjs'
import {createGroupStore,resolveLegacyMemoriesPath} from './repo-rooms.mjs'
import {createGroupRunner} from './runner.mjs'
import {createGroupResource} from './routes-group.mjs'
import {createResource,createBridgeStore} from './routes-dm.mjs'
import {geminiDm} from './gemini-dm.mjs'
import {createCodexPanelHost,createCodexPanelResource} from './codex-panel.mjs'
import {createCodexQuotaProbe} from './adapters/codex-quota.mjs'
import {createGeminiWebBridge} from './ingest-report.mjs'
import {createUserMemoryDistiller,resolveMemoryRepoDir,buildPersonalMemoryPrefix} from './memory-distiller.mjs'
import {createMemberCooldown} from './cooldown.mjs'
import {redactSensitiveText} from './routing.mjs'
import {createMcp} from './mcp-server.mjs'
import {createDirectDm} from './direct-dm.mjs'

// The SQLite room document retains the original channelId, including legacy DM rows.
export function readGroupHistory(store, args, codes = []) {
  const fail = (code, message) => { throw Object.assign(Error(message), { code }) }
  const invalid = () => fail('INVALID_HISTORY_ARGS', '请检查房间、成员、分页游标和查询参数。')
  const { room_id: id, limit = 20, member_id: member, before_id: cursor, query = '', include_thinking: thinking = false } = args || {}
  if (typeof id !== 'string' || !id.trim() || !Number.isInteger(limit) || limit < 1 || limit > 50 ||
      typeof query !== 'string' || typeof thinking !== 'boolean' || (cursor !== undefined && (typeof cursor !== 'string' || !cursor)) ||
      (member !== undefined && !['user','deepseek','gemini','codex','ds_intranet'].includes(member))) invalid()
  if (!store.getGroupMeta(id)) fail('ROOM_NOT_FOUND', '未找到群聊房间。')
  const clean = value => redactSensitiveText(value, codes)
  const needle = query.trim().toLowerCase()
  const messages = []
  const pageCursors = new Set()
  let before, found = !cursor, total = 0, remaining = 40000, hasMore = false
  do {
    const page = store.getMessagesPage(id, { before, limit: 200, channelId: 'group' })
    if (!Array.isArray(page?.messages) || (page.hasMore && !page.nextBefore) ||
        (page.nextBefore && pageCursors.has(page.nextBefore))) {
      fail('HISTORY_UNAVAILABLE', '群聊历史不可用。')
    }
    before = page.nextBefore
    if (before) pageCursors.add(before)
    for (const m of page.messages.slice().reverse()) {
      if (m.meta?.kind === 'quota_notice' || (m.channelId || 'group') !== 'group') continue
      if (!found) { found = m.id === cursor; continue }
      const who = m.role === 'user' ? 'user' : m.memberId
      if (member && who !== member) continue
      const text = clean(m.text)
      if (needle && !text.toLowerCase().includes(needle)) continue
      total++
      if (hasMore || messages.length >= limit || !remaining || (messages.length && text.length > remaining)) { hasMore = true; continue }
      const item = { id: m.id, role: m.role, member_id: who || '', display_name: clean(m.displayName),
        text: text.slice(0, remaining), created_at: m.createdAt, run_id: m.runId || '' }
      remaining -= item.text.length
      if (thinking && m.thinkingText && remaining) {
        item.thinking = clean(m.thinkingText).slice(0, Math.min(2000, remaining))
        remaining -= item.thinking.length
      }
      if (m.handoff) item.handoff = Object.fromEntries(['to','task','report','effort'].filter(k => m.handoff[k]).map(k => [k, clean(m.handoff[k])]))
      messages.unshift(item)
    }
  } while (before)
  if (!found) invalid()
  return { room_id: id, messages, total_matched: total, has_more: hasMore, next_before_id: hasMore ? messages[0].id : null }
}

function publishRuntime(file,info){
  const tmp=file+'.'+randomBytes(12).toString('hex')
  fs.writeFileSync(tmp,'',{flag:'wx',mode:0o600})
  try {
    try {
      if(process.platform==='win32'){
        const sysRoot=process.env.SystemRoot||process.env.windir||'C:\\Windows'
        const run=(name,args)=>execFileSync(path.join(sysRoot,'System32',name+'.exe'),args,{windowsHide:true,encoding:'utf8'})
        const sid=run('whoami',['/user','/fo','csv','/nh']).match(/S-1-[\d-]+/)?.[0]
        if(!sid)throw Error('Missing user SID')
        run('icacls',[tmp,'/inheritance:r','/grant:r','*'+sid+':F'])
      }
    } catch(err) {
      try{console.warn('publishRuntime ACL warning: '+(err?.message||err))}catch{}
    }
    fs.writeFileSync(tmp,JSON.stringify(info))
    fs.renameSync(tmp,file)
  } finally {fs.rmSync(tmp,{force:true})}
}

function pidAlive(pid) {
  if(!Number.isInteger(pid)||pid<=0)return false
  try {process.kill(pid,0);return true} catch(err) {return err?.code==='EPERM'}
}

async function runtimeHealthy(file) {
  try {
    const info=JSON.parse(fs.readFileSync(file,'utf8'))
    if(!Number.isInteger(Number(info?.port))||!info?.token)return false
    const res=await fetch('http://127.0.0.1:'+Number(info.port)+'/health',{
      headers:{authorization:'Bearer '+info.token},signal:AbortSignal.timeout(800)})
    if(!res.ok)return false
    return (await res.json())?.ok===true
  } catch {return false}
}

export function adoptGeminiSession(db,anchor,roomId=''){
  if(!db||!anchor)return null
  const dmKey='dm:'+anchor+':gemini'
  const dmRow=db.prepare('SELECT * FROM sessions WHERE key=?').get(dmKey)
  const grpKey=roomId?'group:'+roomId+':gemini':''
  const grpRow=grpKey?db.prepare('SELECT * FROM sessions WHERE key=?').get(grpKey):null
  if(grpRow?.external_session_id){
    const adoptLegacy=!dmRow?.external_session_id || String(grpRow.updated_at||'')>String(dmRow.updated_at||'')
    transaction(db,()=>{
      if(adoptLegacy){
        let usage={}
        try{usage=JSON.parse(grpRow.usage_json||'{}')}catch{usage={}}
        session(db,dmKey,'gemini',dmKey,grpRow.external_session_id,{
          cwd:grpRow.cwd||dmRow?.cwd||'',
          model:grpRow.model||dmRow?.model||'',
          effort:grpRow.effort||dmRow?.effort||'',
          sandbox:grpRow.sandbox||dmRow?.sandbox||'',
          usage,
        },Boolean(grpRow.prefix_injected||grpRow.external_session_id))
      }
      db.prepare('DELETE FROM sessions WHERE key=?').run(grpKey)
    })
    return adoptLegacy?grpRow.external_session_id:dmRow.external_session_id
  }
  return dmRow?.external_session_id||null
}

export function groupGemini(agy,dm,{adoptSession=null}={}){
  const key=(anchor,id)=>anchor?'dm:'+anchor+':gemini':'group:'+id+':gemini'
  return {...agy,call(data){
    const anchor=typeof data.callerKey==='string'?data.callerKey:''
    if(anchor&&dm.peek(anchor).running)throw Object.assign(Error(EMPLOYEE_BUSY_MESSAGES.gemini),{code:'EMPLOYEE_BUSY_IN_DM'})
    if(anchor&&data.roomId)adoptSession?.(anchor,data.roomId)
    const gTurnId=dm.beginGroupTurn?.(anchor,{roomId:data.roomId,runId:data.runId||'',attachments:data.attachments,userText:data.displayPrompt??data.prompt,model:data.model})
    const prevOnEvent=data.onEvent
    const onEvent=e=>{
      if(gTurnId)dm.pushGroupEvent?.(anchor,gTurnId,e)
      prevOnEvent?.(e)
    }
    return Promise.resolve().then(()=>anchor&&typeof dm.maybeAutoCompact==='function'
      ?dm.maybeAutoCompact(anchor,data.cwd,{callerKey:key(anchor,data.roomId),signal:data.signal,onEvent})
      :null).then(()=>agy.call({...data,callerKey:key(anchor,data.roomId),reloadPrefix:undefined,onEvent})).then(res=>{
      if(gTurnId)dm.finishGroupTurn?.(anchor,gTurnId,{status:'completed',text:res?.text||'',sessionId:res?.sessionId,model:data.model,usage:res?.usage||null,contextTokens:res?.contextTokens??null})
      return res
    },err=>{
      if(gTurnId)dm.finishGroupTurn?.(anchor,gTurnId,{status:err?.name==='AbortError'?'cancelled':'failed',errorCode:err?.code||'',error:err?.userMessage||err?.message||'Gemini 调用未完成'})
      throw err
    })
  },cancel(anchor,opts){
    if(anchor&&dm.peek?.(anchor)?.running)return {flagged:false,foreign:true}
    return agy.cancel(key(anchor,opts?.groupId),opts)
  }}
}

export async function startGateway({root=process.env.DSH_HOME || path.join(os.homedir(),'.dsh'),dir=process.env.TEAM_GATEWAY_DIR || path.join(root,'team-gateway'),
  groupDir=process.env.TEAM_GROUP_DIR || path.join(root,'employee-center'),port=47820,chrome=true,agyOptions={},
  callback={url:process.env.TEAM_GATEWAY_HOST_CALLBACK_URL,token:process.env.TEAM_GATEWAY_HOST_TOKEN}}={}) {
  fs.mkdirSync(dir,{recursive:true,mode:0o700})
  const lock=path.join(dir,'gateway.lock'),runtime=path.join(dir,'runtime.json')
  if(fs.existsSync(lock)){
    let pid=0
    try{pid=Number(fs.readFileSync(lock,'utf8').trim())}catch{pid=0}
    const alive=pidAlive(pid)
    let sameHealthy=false
    if(alive){
      try{
        const rt=JSON.parse(fs.readFileSync(runtime,'utf8'))
        sameHealthy=rt?.pid===pid && await runtimeHealthy(runtime)
      }catch{}
    }
    if(alive&&sameHealthy)throw Error('gateway already running')
    try{fs.unlinkSync(lock)}catch(err){if(err?.code!=='ENOENT')throw err}
  }
  try{fs.writeFileSync(lock,String(process.pid),{flag:'wx'})}catch(err){if(err?.code==='EEXIST')throw Error('gateway lock busy');throw err}
  const token=randomBytes(32).toString('hex')
  const db=openDb(path.join(dir,'gateway.db'))
  try{migrate(db,root,groupDir)}catch(err){try{console.warn('gateway migration warning: '+(err?.message||err))}catch{}}
  const {subscribe,emit}=createBus()
  const store=createGroupStore(groupDir,{layout:'rooms',db})
  delete process.env.TEAM_GATEWAY_HOST_TOKEN
  const {host,deepseek,relay}=hostAdapter(callback,emit)
  const directDm=createDirectDm({db,groupDir,createSession:async cwd=>host('/session/create',{cwd})})
  const resolve=async sessionId=>{
    const direct=directDm.resolveAnchor(sessionId)
    if(direct)return direct
    return host('/session/resolve',{sessionId}).catch(()=>({cwd:store.listGroupSummaries().find(r=>r.anchorSessionId===sessionId)?.cwd}))
  }
  const server={getPort:()=>port,getProtocol:()=>'http:'}
  const exportDir=path.join(groupDir,'memory-export')
  function prefix(memberId){
    const persona=store.loadPersonaPrompt(memberId)
    const employee=store.getEmployee(memberId)
    const name=memberCanonicalName(employee || memberId)
    const channel=channelDisplayName(employee?.defaultChannel,memberId)
    const identity=`[身份] 你是 ${name}（当前接入渠道：${channel}；工具路由ID：${memberId}）。`
    return [identity,persona?'[个人人设]\n'+persona:'',buildPersonalMemoryPrefix({db,memberId})].filter(Boolean).join('\n\n')
  }
  const quota=createCodexQuotaProbe()
  const onEvent=(channelId,raw)=>{
    const roomId=channelId.startsWith('group:')?channelId.split(':')[1]:undefined
    for(const event of normalize(raw,'codex'))emit({...event,channelId,roomId})
  }
  const attachments=createAttachments(dir)
  const panel=createCodexPanelHost({attachments,db,onEvent,bridgeDir:path.join(root,'codex-bridge'),quotaProbe:quota,
    buildDmPrefix:prefix,onDmTurnCompleted:turn=>distiller.recordTurn(turn),resolveCwdForSession:async id=>(await resolve(id))?.cwd})
  const codexRoutes=createCodexPanelResource({host:panel,server})
  const agy=createGeminiAdapter({db,emit,...agyOptions})
  const codex=createCodexAdapter({onEvent})
  const cooldown=createMemberCooldown({db,probeCodexQuota:()=>quota.getQuota({force:true,forceRefresh:true}),
    onEmitNotice(event){
      emit({...event,roomId:event.groupId})
      if(!event.groupId)return
      const member=store.getGroupMeta(event.groupId)?.members.find(m=>m.id===event.memberId)
      if(member)store.appendMessage(event.groupId,{role:'member',memberId:event.memberId,displayName:member.displayName,
        text:event.messageText,channelId:'group',meta:{kind:'quota_notice',event:event.type,resetAt:event.resetAt}})
    }})
  const sharedDistill=async({system,input,signal})=>(await host('/llm/distill',{system,input,signal})).text
  const distiller=createUserMemoryDistiller({db,exportDir,legacyRepoDir:resolveMemoryRepoDir(groupDir),legacyMemoriesPath:resolveLegacyMemoriesPath(groupDir),
    callLlm:sharedDistill, memberCallers:{deepseek:sharedDistill,gemini:agy.distill,codex:codex.distill},
    canDistillMember:id=>!cooldown.isResting(id)})
  void distiller.ensureInit().catch(()=>{})
  const resolveGeminiSession=(anchor,roomId='')=>{
    const rid=roomId||store.listGroupSummaries().find(g=>g?.anchorSessionId===anchor)?.id||''
    return adoptGeminiSession(db,anchor,rid)
  }
  const loadGeminiGroupHistory=anchor=>{
    const room=store.listGroupSummaries().find(g=>g && g.anchorSessionId===anchor)
    if(!room?.id)return []
    const page=store.getMessagesPage(room.id,{limit:60,channelId:'group'})
    const msgs=Array.isArray(page?.messages)?page.messages:[]
    const userByRun=new Map()
    for(const m of msgs){
      if(m && m.role==='user' && m.runId)userByRun.set(m.runId,m)
    }
    return msgs.filter(m=>m && m.role==='member' && m.memberId==='gemini' && m.meta?.kind!=='quota_notice').slice(-10).map(m=>({
      turn_id:'gh-'+m.id,source:'group',group_id:room.id,run_id:m.runId||'',
      usage:store.getRun(room.id,m.runId)?.members?.find(member=>member.memberId==='gemini')?.usage,
      attachments:userByRun.get(m.runId)?.attachments,user_text:userByRun.get(m.runId)?.text||'',response:m.text||'',thinkingText:m.thinkingText||'',
      timeline:Array.isArray(m.toolEvents)?m.toolEvents:[],status:'completed',
      started_at:m.createdAt||null,finished_at:m.createdAt||null,
    }))
  }
  const dm=geminiDm({attachments,db,agy,resolve,prefix,cooldown,complete:distiller.recordTurn,loadGroupHistory:loadGeminiGroupHistory,
    adoptSession:resolveGeminiSession,loadGroupSessionId:anchor=>resolveGeminiSession(anchor),
    assets:createResource(createBridgeStore(path.join(root,'agy-bridge')),server,{assetsDir:fileURLToPath(new URL('../assets',import.meta.url))})})
  const runner=createGroupRunner({attachments,store,distiller,db,cooldown,codexPanel:panel,autoSeed:false,
    adapters:{deepseek,relay,codex,gemini:groupGemini(agy,dm,{adoptSession:resolveGeminiSession})},
    createHub:async cwd=>host('/session/create',{cwd:cwd?.cwd || cwd}),
    resolveDefaultCwd:async()=>(await host('/session/default-cwd',{})).cwd})
  const web=createGeminiWebBridge({store,dir:groupDir,pluginVersion:'0.32.6'})
  const group=createGroupResource({attachments,server,store,runner,distiller,memberCooldown:cooldown,geminiWebBridge:web,
    resolveCwdForSession:async id=>(await resolve(id))?.cwd,peekGemini:dm.peek,peekCodex:id=>panel.peekActivity(id),getRelayBridge:()=>relay,
    onCodexSandboxChange:(anchor,sandbox)=>panel.updatePrefs({dsh_session_id:anchor,sandbox}),groupDir,dataDir:dir,directDm})
  const invoke=createMcp(db,()=>store.listEmployees().filter(e=>e.builtin).map(e=>({...e,...cooldown.getState(e.id)})),
    async(id,args)=>{
      if(cooldown.isResting(id))throw Error('resting')
      const room=args.room_id && store.getGroupMeta(args.room_id)
      const cwd=args.cwd || room?.cwd || process.cwd()
      const callerKey='mcp:'+args.trace_id+':'+id
      const data={callerKey,cwd,prompt:args.task,timeoutMs:290000,signal:AbortSignal.timeout(290000)}
      if(id==='gemini')return agy.call(data)
      if(id==='codex')return codex.call(data)
      if(id==='ds_intranet')return relay.callIntranet({...data,roomId:args.room_id})
      const created=await host('/session/create',{cwd})
      return deepseek.callLocal({...data,sessionId:created.sessionId,requestId:callerKey})
    }, { stageHandoff: runner.stageHandoff, readGroupHistory: args => readGroupHistory(store, args, runner.getActiveCodes()) })
  const listener=http.createServer(async(req,res)=>{
    const reply=(status,data)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(data))}
    const auth=Buffer.from(req.headers.authorization || ''), expected=Buffer.from('Bearer '+token)
    if(auth.length!==expected.length || !timingSafeEqual(auth,expected))return reply(403,{error:'Forbidden'})
    try {
      const url=new URL(req.url,'http://127.0.0.1:'+port)
      if(url.pathname==='/health')return reply(200,{ok:true,rooms_count:store.listGroupSummaries().length,...panel.getDiagFlags({probe:false})})
      if(url.pathname==='/api/events/stream')return subscribe(res,url.searchParams)
      const limit=req.method==='POST' && url.pathname===UPLOAD_PATH?MAX_ATTACHMENT_BODY_BYTES:1048576
      let body='',size=0
      req.setEncoding('utf8')
      for await(const chunk of req){size+=Buffer.byteLength(chunk);if(size>limit)return reply(413,{error:'size'});body+=chunk}
      if(url.pathname==='/mcp'){
        const {name,arguments:args}=JSON.parse(body)
        try {
          return reply(200,await invoke(name,args,req.headers['x-team-memory-member']))
        } catch (err) {
          if (name === 'search_user_memory') return reply(400,{ok:false,code:'INVALID_MEMORY_ARGS',error:'记忆检索参数无效或当前成员无权访问。'})
          // Never forward system errors (paths, stack traces) to MCP clients.
          if (name === 'read_group_history' && ['ROOM_NOT_FOUND', 'INVALID_HISTORY_ARGS', 'HISTORY_UNAVAILABLE'].includes(err.code))
            return reply(400, { ok: false, code: err.code, error: err.message })
          if (name === 'group_handoff' && ['NO_ACTIVE_TURN', 'AMBIGUOUS_TURN', 'HANDOFF_UNAVAILABLE',
            'INVALID_HANDOFF_SELECTOR', 'INVALID_HANDOFF_TARGET', 'SELF_HANDOFF', 'SENSITIVE_CONTENT',
            'INVALID_HANDOFF_TASK', 'INVALID_HANDOFF_REPORT', 'INVALID_HANDOFF_EFFORT'].includes(err.code))
            return reply(400, { ok: false, code: err.code, error: err.message })
          throw err
        }
      }
      if(url.pathname==='/attach'){
        const next=JSON.parse(body)
        if(req.method!=='POST' || typeof next?.url!=='string' ||
          !/^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}\/agy-panel\/internal\/host$/.test(next.url) ||
          new URL(next.url).href!==next.url || typeof next.token!=='string' || !next.token.trim())
          return reply(400,{error:'Invalid callback'})
        callback.url=next.url
        callback.token=next.token
        return reply(200,{ok:true})
      }
      const request=new Request('http://127.0.0.1:'+port+'/agy-panel'+url.pathname+url.search,{method:req.method,
        headers:{host:'127.0.0.1:'+port,'x-dsh-employee-center':'1','content-type':'application/json'},body:body || undefined})
      const route=url.pathname.startsWith('/api/codex/')?codexRoutes:
        /^\/api\/(attachments|fs|group|rooms|direct-dm|employees|personas|memory-repo|gemini-web|inbox)(\/|$)/.test(url.pathname)?group:dm.route
      const result=await route(request)
      res.writeHead(result.status,Object.fromEntries(result.headers))
      res.end(Buffer.from(await result.arrayBuffer()))
    } catch(err){reply(err.status || 400,{ok:false,error:err.code==='HOST_BRIDGE_UNAVAILABLE'?err.code:'Gateway request failed'})}
  })
  async function close(){
    try{listener.close()}catch{}
    try{listener.closeAllConnections()}catch{}
    web.close()
    runner.stop()
    cooldown.dispose()
    agy.dispose()
    await Promise.allSettled([panel.dispose(),distiller.dispose()])
    db.close()
    fs.rmSync(runtime,{force:true})
    fs.rmSync(lock,{force:true})
  }
  const listen=p=>new Promise((resolve,reject)=>{
    const onError=err=>{listener.off('listening',onListening);reject(err)}
    const onListening=()=>{listener.off('error',onError);resolve()}
    listener.once('error',onError)
    listener.once('listening',onListening)
    listener.listen(p,'127.0.0.1')
  })
  try {await listen(port)} catch(err) {
    if(err?.code!=='EADDRINUSE'){await close();throw err}
    if(await runtimeHealthy(runtime)){await close();throw Object.assign(Error('gateway already running'),{code:'EADDRINUSE'})}
    port=0
    try {await listen(0)} catch(err2){await close();throw err2}
  }
  port=listener.address().port
  const info={pid:process.pid,port,token}
  try {publishRuntime(runtime,info)} catch(err){await close();throw err}
  if(chrome)void web.start().catch(()=>{})
  return {...info,close,db}
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const app=await startGateway()
  const stop=()=>app.close().finally(()=>process.exit())
  process.once('SIGTERM',stop)
  process.once('SIGINT',stop)
  process.once('disconnect',stop)
  process.once('message',m=>{if(m==='shutdown')stop()})
}
