import {normalize} from './normalize.mjs'
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {timingSafeEqual,randomBytes} from 'node:crypto'
import {openDb} from './db.mjs'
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
import {createMcp} from './mcp-server.mjs'

function publishRuntime(file,info){
  const tmp=file+'.'+randomBytes(12).toString('hex')
  fs.writeFileSync(tmp,'',{flag:'wx',mode:0o600})
  try {
    if(process.platform==='win32'){
      const run=(name,args)=>execFileSync(path.join(process.env.SystemRoot,'System32',name+'.exe'),args,{windowsHide:true,encoding:'utf8'})
      const sid=run('whoami',['/user','/fo','csv','/nh']).match(/S-1-[\d-]+/)?.[0]
      if(!sid)throw Error('Missing user SID')
      run('icacls',[tmp,'/inheritance:r','/grant:r','*'+sid+':F'])
    }
    fs.writeFileSync(tmp,JSON.stringify(info))
    fs.renameSync(tmp,file)
  } finally {fs.rmSync(tmp,{force:true})}
}

export function groupGemini(agy,dm){
  const key=id=>'group:'+id+':gemini'
  return {...agy,call(data){
    if(dm.peek(data.callerKey).running)throw Object.assign(Error(EMPLOYEE_BUSY_MESSAGES.gemini),{code:'EMPLOYEE_BUSY_IN_DM'})
    return agy.call({...data,callerKey:key(data.roomId),reloadPrefix:undefined})
  },cancel(anchor,opts){
    return agy.cancel(key(opts.groupId),opts)
  }}
}

export async function startGateway({root=path.join(os.homedir(),'.dsh'),dir=process.env.TEAM_GATEWAY_DIR || path.join(root,'team-gateway'),
  groupDir=process.env.TEAM_GROUP_DIR || path.join(root,'employee-center'),port=47820,chrome=true,agyOptions={},
  callback={url:process.env.TEAM_GATEWAY_HOST_CALLBACK_URL,token:process.env.TEAM_GATEWAY_HOST_TOKEN}}={}) {
  fs.mkdirSync(dir,{recursive:true,mode:0o700})
  const lock=path.join(dir,'gateway.lock'),runtime=path.join(dir,'runtime.json')
  if(fs.existsSync(lock)){
    const pid=Number(fs.readFileSync(lock,'utf8'))
    try {process.kill(pid,0)} catch(err){if(err.code==='ESRCH')fs.unlinkSync(lock)}
  }
  fs.writeFileSync(lock,String(process.pid),{flag:'wx'})
  const token=randomBytes(32).toString('hex')
  const db=openDb(path.join(dir,'gateway.db'))
  migrate(db,root,groupDir)
  const {subscribe,emit}=createBus()
  const store=createGroupStore(groupDir,{layout:'rooms',db})
  delete process.env.TEAM_GATEWAY_HOST_TOKEN
  const {host,deepseek,relay}=hostAdapter(callback,emit)
  const resolve=async sessionId=>host('/session/resolve',{sessionId}).catch(()=>({cwd:store.listGroupSummaries().find(r=>r.anchorSessionId===sessionId)?.cwd}))
  const server={getPort:()=>port,getProtocol:()=>'http:'}
  const exportDir=path.join(groupDir,'memory-export')
  const distiller=createUserMemoryDistiller({db,exportDir,legacyRepoDir:resolveMemoryRepoDir(groupDir),legacyMemoriesPath:resolveLegacyMemoriesPath(groupDir),
    callLlm:async({system,input,signal})=>(await host('/llm/distill',{system,input,signal})).text})
  void distiller.ensureInit().catch(()=>{})
  function prefix(memberId){
    const persona=store.loadPersonaPrompt(memberId)
    return ['[个人人设]\n'+persona,buildPersonalMemoryPrefix({db,memberId})].filter(Boolean).join('\n\n')
  }
  const quota=createCodexQuotaProbe()
  const onEvent=(channelId,raw)=>{
    const roomId=channelId.startsWith('group:')?channelId.split(':')[1]:undefined
    for(const event of normalize(raw,'codex'))emit({...event,channelId,roomId})
  }
  const panel=createCodexPanelHost({db,onEvent,bridgeDir:path.join(root,'codex-bridge'),quotaProbe:quota,
    buildDmPrefix:prefix,onDmTurnCompleted:distiller.recordTurn,resolveCwdForSession:async id=>(await resolve(id))?.cwd})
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
  const dm=geminiDm({db,agy,resolve,prefix,cooldown,complete:distiller.recordTurn,
    assets:createResource(createBridgeStore(path.join(root,'agy-bridge')),server,{assetsDir:fileURLToPath(new URL('../assets',import.meta.url))})})
  const runner=createGroupRunner({store,distiller,db,cooldown,codexPanel:panel,autoSeed:false,
    adapters:{deepseek,relay,codex,gemini:groupGemini(agy,dm)},
    createHub:async cwd=>host('/session/create',{cwd:cwd?.cwd || cwd}),
    resolveDefaultCwd:async()=>(await host('/session/default-cwd',{})).cwd})
  const web=createGeminiWebBridge({store,dir:groupDir,pluginVersion:'0.26.0'})
  const group=createGroupResource({server,store,runner,distiller,memberCooldown:cooldown,geminiWebBridge:web,
    resolveCwdForSession:async id=>(await resolve(id))?.cwd,peekGemini:dm.peek,peekCodex:id=>panel.peekActivity(id),getRelayBridge:()=>relay})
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
    })
  const listener=http.createServer(async(req,res)=>{
    const reply=(status,data)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(data))}
    const auth=Buffer.from(req.headers.authorization || ''), expected=Buffer.from('Bearer '+token)
    if(auth.length!==expected.length || !timingSafeEqual(auth,expected))return reply(403,{error:'Forbidden'})
    try {
      const url=new URL(req.url,'http://127.0.0.1:'+port)
      if(url.pathname==='/health')return reply(200,{ok:true,rooms_count:store.listGroupSummaries().length,...panel.getDiagFlags({probe:false})})
      if(url.pathname==='/api/events/stream')return subscribe(res,url.searchParams)
      let body=''
      req.setEncoding('utf8')
      for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>1048576)return reply(413,{error:'size'})}
      if(url.pathname==='/mcp'){
        const {name,arguments:args}=JSON.parse(body)
        return reply(200,await invoke(name,args))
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
        /^\/api\/(group|rooms|employees|personas|memory-repo|gemini-web|inbox)(\/|$)/.test(url.pathname)?group:dm.route
      const result=await route(request)
      res.writeHead(result.status,Object.fromEntries(result.headers))
      res.end(Buffer.from(await result.arrayBuffer()))
    } catch(err){reply(err.status || 400,{ok:false,error:err.code==='HOST_BRIDGE_UNAVAILABLE'?err.code:'Gateway request failed'})}
  })
  async function close(){
    listener.close()
    listener.closeAllConnections()
    web.close()
    runner.stop()
    cooldown.dispose()
    agy.dispose()
    await Promise.allSettled([panel.dispose(),distiller.dispose()])
    db.close()
    fs.rmSync(runtime,{force:true})
    fs.rmSync(lock,{force:true})
  }
  await new Promise((resolve,reject)=>listener.once('error',reject).listen(port,'127.0.0.1',resolve)).catch(async err=>{await close();throw err})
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
