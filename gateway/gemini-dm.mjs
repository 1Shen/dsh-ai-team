import { attachmentPrompt, withFiles } from './attachments.mjs'
import {isQuotaExhaustedError} from './cooldown.mjs'
import {meta,saveDm} from './db.mjs'
import {randomUUID} from 'node:crypto'
import {SESSION_ID_RE,MODEL_ID_RE} from './http.mjs'

const AUTO_COMPACT_TOKENS = 200000
const AUTO_COMPACT_TIMEOUT_TOKENS = 150000
const AUTO_COMPACT_COOLDOWN_MS = 60000

export function geminiDm({attachments,db,agy,resolve,prefix,cooldown,complete,assets,loadGroupHistory=null,loadGroupSessionId=null,adoptSession=null}) {
  const loaded=meta(db,'dm:gemini')
  const state={
    bindings:loaded?.bindings && typeof loaded.bindings==='object' ? loaded.bindings : {},
    turns:loaded?.turns && typeof loaded.turns==='object' ? loaded.turns : {},
    groupSessions:loaded?.groupSessions || {},
    groupTurns:loaded?.groupTurns && typeof loaded.groupTurns==='object' ? loaded.groupTurns : {},
  }
  const active=new Map()
  const groupActive=new Map()
  const compacting=new Set()
  const lastAutoCompactAt=new Map()
  const persist=()=>saveDm(db,'gemini',state)
  let recovered=false
  for(const list of Object.values(state.groupTurns)){
    if(!Array.isArray(list))continue
    for(const item of list){
      if(item && item.status==='running'){
        item.status='failed';item.error=item.error||'任务中断';item.finished_at=item.finished_at||new Date().toISOString();recovered=true
      }
    }
  }
  if(recovered){try{persist()}catch{}}
  const fail=(status,code,error)=>Response.json({ok:false,code,error},{status})
  function recordBindingSuccess(key,{sessionId='',model='',usage=null,contextTokens=null,lastTurnId='',turnIds=null,conversationId=''}={}){
    const prev=state.bindings[key]||null
    if(!prev&&!sessionId&&!conversationId)return null
    const next={...prev,updated_at:new Date().toISOString()}
    const nextId=sessionId||conversationId
    if(nextId){next.conversation_id=nextId;state.groupSessions[key]=nextId}
    if(model)next.model=model
    if(usage)next.usage=usage
    if(contextTokens!==null&&contextTokens!==undefined&&Number.isFinite(Number(contextTokens)))next.context_tokens=Number(contextTokens)
    if(lastTurnId)next.last_turn_id=lastTurnId
    if(Array.isArray(turnIds))next.turn_ids=turnIds
    delete next.last_error_code
    state.bindings[key]=next
    return next
  }
  function recordBindingFailure(key,errorCode){
    if(!errorCode)return
    state.bindings[key]={...(state.bindings[key]||{}),last_error_code:errorCode,updated_at:new Date().toISOString()}
  }
  function applyEvent(t,e){
    if(!t||!e||typeof e!=='object')return
    if(e.type==='text_delta'&&typeof e.text==='string'){t.response+=e.text;return}
    if(e.type==='thought_delta'&&typeof e.text==='string'){t.thinkingText=((t.thinkingText||'')+e.text).slice(-8000);return}
    if(e.type!=='tool_call'&&e.type!=='tool_result')return
    if(!Array.isArray(t.timeline))t.timeline=[]
    const cid=typeof e.callId==='string'&&e.callId?e.callId:''
    let item=cid?t.timeline.find(x=>x&&x.callId===cid):null
    if(!item){
      item={kind:'tool',callId:cid||('tool-'+t.timeline.length),name:e.name||'tool',display_name:e.name||'tool',state:'running',summary:''}
      t.timeline.push(item)
      if(t.timeline.length>60)t.timeline=t.timeline.slice(-60)
    }
    if(e.name){item.name=e.name;item.display_name=e.name}
    if(e.type==='tool_result'){item.state=e.ok===false?'error':'done';if(e.summary)item.summary=String(e.summary).slice(0,512)}
  }
  function syncAdoptedBinding(sid,roomId='',shouldPersist=false){
    const key='dm:'+sid
    const adopted=adoptSession?.(sid,roomId)||loadGroupSessionId?.(sid)||null
    if(!adopted)return state.bindings[key]?.conversation_id||state.groupSessions[key]||null
    let changed=false
    if(state.bindings[key]?.conversation_id!==adopted){
      state.bindings[key]={...(state.bindings[key]||{}),conversation_id:adopted,updated_at:new Date().toISOString()}
      changed=true
    }
    if(state.groupSessions[key]!==adopted){
      state.groupSessions[key]=adopted
      changed=true
    }
    if(changed&&shouldPersist){try{persist()}catch{}}
    return adopted
  }
  function beginGroupTurn(anchor,{roomId='',runId='',attachments:media,userText='',model=''}={}){
    if(!anchor||!SESSION_ID_RE.test(anchor))return null
    const key='dm:'+anchor
    syncAdoptedBinding(anchor,roomId,false)
    const turn={attachments:media,turn_id:'gt-'+randomUUID(),source:'group',group_id:roomId,run_id:runId||'',user_text:String(userText||'').slice(0,1200),
      response:'',thinkingText:'',timeline:[],status:'running',model:model||null,started_at:new Date().toISOString()}
    const prev=Array.isArray(state.groupTurns[key])?state.groupTurns[key]:[]
    state.groupTurns[key]=prev.concat(turn).slice(-10)
    groupActive.set(key,turn)
    try{persist()}catch{}
    return turn.turn_id
  }
  function pushGroupEvent(anchor,turnId,e){
    if(!anchor||!turnId)return
    const key='dm:'+anchor
    const turn=(Array.isArray(state.groupTurns[key])?state.groupTurns[key]:[]).find(x=>x&&x.turn_id===turnId)
    if(turn)applyEvent(turn,e)
  }
  function finishGroupTurn(anchor,turnId,{status='completed',text='',model='',usage=null,sessionId='',error=null,errorCode='',contextTokens=null}={}){
    if(!anchor||!turnId)return
    const key='dm:'+anchor
    const turn=(Array.isArray(state.groupTurns[key])?state.groupTurns[key]:[]).find(x=>x&&x.turn_id===turnId)
    if(!turn)return
    turn.status=status
    if(text)turn.response=text
    if(status==='completed')recordBindingSuccess(key,{sessionId,model,usage,contextTokens})
    else if(status==='failed')recordBindingFailure(key,errorCode)
    if(usage)turn.usage=usage
    if(error)turn.error=error
    turn.finished_at=new Date().toISOString()
    if(groupActive.get(key)?.turn_id===turnId)groupActive.delete(key)
    try{persist()}catch{}
  }
  function mergedGroupTurns(sid,key){
    const saved=Array.isArray(state.groupTurns[key])?state.groupTurns[key].filter(Boolean):[]
    if(typeof loadGroupHistory!=='function')return saved
    let history=[]
    try{const res=loadGroupHistory(sid);if(Array.isArray(res))history=res}catch{history=[]}
    if(!history.length)return saved
    const savedByRun=new Map(saved.filter(x=>x.run_id).map(x=>[x.run_id,x]))
    const seenTexts=new Set(saved.map(x=>String(x.response||'').trim().slice(0,120)).filter(Boolean))
    const extras=[]
    for(const item of history){
      if(!item||typeof item!=='object')continue
      const existing=savedByRun.get(item.run_id)
      if(existing){
        if(!existing.usage && item.usage)existing.usage=item.usage
        continue
      }
      const sig=String(item.response||'').trim().slice(0,120)
      if(!item.run_id && sig && seenTexts.has(sig))continue
      extras.push(item)
    }
    return extras.concat(saved).sort((a,b)=>(Date.parse(a.started_at||0)||0)-(Date.parse(b.started_at||0)||0)).slice(-10)
  }
  async function maybeAutoCompact(anchor,cwd,{callerKey='dm:'+anchor+':gemini',signal,onEvent}={}){
    if(!anchor||!cwd||typeof agy.compact!=='function')return null
    const key='dm:'+anchor
    if(compacting.has(key))return null
    const adopted=syncAdoptedBinding(anchor,'',false)
    const b=state.bindings[key]||null
    const conversationId=b?.conversation_id||state.groupSessions[key]||adopted||null
    if(!conversationId)return null
    if(Date.now()-(lastAutoCompactAt.get(key)||0)<AUTO_COMPACT_COOLDOWN_MS)return null
    const ctx=Number(b?.context_tokens||0)
    const triggered=ctx>=AUTO_COMPACT_TOKENS||(b?.last_error_code==='GEMINI_TIMEOUT'&&(!b?.context_tokens||ctx>=AUTO_COMPACT_TIMEOUT_TOKENS))
    if(!triggered)return null
    lastAutoCompactAt.set(key,Date.now())
    compacting.add(key)
    try{
      const result=await agy.compact({callerKey,cwd,conversationId,signal,onEvent})
      const cur=state.bindings[key]||b||{conversation_id:conversationId}
      const next={...cur,updated_at:new Date().toISOString(),compacted_at:result?.compactedAt||new Date().toISOString()}
      if(result?.afterTokens!==null&&result?.afterTokens!==undefined&&Number.isFinite(Number(result.afterTokens)))next.context_tokens=Number(result.afterTokens)
      delete next.last_error_code
      state.bindings[key]=next
      try{persist()}catch{}
      return result
    }catch(err){
      if(err?.name==='AbortError'||signal?.aborted)throw err
      return null
    }finally{compacting.delete(key)}
  }
  async function route(req) {
    const url=new URL(req.url)
    if(url.pathname.includes('/avatar/') || url.pathname.endsWith('/health'))return assets(req)
    if(url.pathname.endsWith('/bindings_summary')){
      const bindings={}
      for(const [key,b] of Object.entries(state.bindings)){
        const last=state.turns[key]?.at(-1)
        const isCompacting=compacting.has(key)
        bindings[key.slice(3)]={...b,bound:true,excerpt:last?.user_text?.slice(0,120),running:active.has(key)||groupActive.has(key)||isCompacting,compacting:isCompacting}
      }
      return Response.json({ok:true,bindings,generated_at:new Date().toISOString(),active_session_id:active.keys().next().value?.slice(3)||null})
    }
    const post=req.method==='POST'
    const body=post?await req.json().catch(()=>null):{}
    if(!body || typeof body!=='object' || Array.isArray(body))return fail(400,'BAD_REQUEST','请求格式错误')
    const sid=post?body.dsh_session_id:url.searchParams.get('dsh_session_id')
    if(!sid || !SESSION_ID_RE.test(sid))return fail(400,'INVALID_SESSION','会话标识不合法')
    const key='dm:'+sid,callerKey=key+':gemini'
    const turns=state.turns[key] || []
    const binding=state.bindings[key] || null
    if(!post && url.pathname.endsWith('/snapshot')){
      const info=await resolve(sid)
      const unifiedId=syncAdoptedBinding(sid,'',true)
      const curBinding=state.bindings[key] || (unifiedId ? {conversation_id:unifiedId} : null)
      const running=active.get(key)
      const gRunning=groupActive.get(key)||null
      const isCompacting=compacting.has(key)
      const gList=mergedGroupTurns(sid,key)
      const failed=turns.at(-1)?.status==='failed'
      const busy=Boolean(running||gRunning||isCompacting)
      return Response.json({ok:true,version:1,generated_at:new Date().toISOString(),session:{...info,id:sid},binding:curBinding,
        status:{state:busy?'thinking':failed?'failed':'idle',label:isCompacting?'压缩中':running?'思考中':gRunning?'群聊执行中':failed?'失败':'空闲',model:curBinding?.model},
        group_conversation_id:unifiedId,
        compacting:isCompacting,
        active_turn:running || null,active_group_turn:gRunning,group_running:Boolean(gRunning),group_turns:gList,
        turns,jobs:[],jobs_total:0,jobs_truncated:false,turn_error:null})
    }
    if(!post)return fail(404,'NOT_FOUND','接口不存在')
    if(url.pathname.endsWith('/compact')){
      if(active.has(key)||groupActive.has(key)||compacting.has(key))return fail(409,'RELAY_BUSY','Gemini 正忙，请等本轮完成后再压缩。')
      if(typeof agy.compact!=='function')return fail(503,'COMPACT_UNAVAILABLE','当前网关不支持压缩上下文。')
      const unifiedId=syncAdoptedBinding(sid,'',false)
      const curBinding=state.bindings[key]||binding||(unifiedId?{conversation_id:unifiedId}:null)
      if(!curBinding?.conversation_id)return fail(409,'NO_GEMINI_SESSION','当前还没有可压缩的 Gemini 会话。')
      const info=await resolve(sid)
      if(!info?.cwd)return fail(400,'SESSION_UNAVAILABLE','工作目录不可用')
      if(active.has(key)||groupActive.has(key)||compacting.has(key))return fail(409,'RELAY_BUSY','Gemini 正忙，请等本轮完成后再压缩。')
      const focus=typeof body.focus==='string'?body.focus:''
      compacting.add(key)
      try{
        const result=await agy.compact({callerKey,cwd:info.cwd,conversationId:curBinding.conversation_id,focus})
        const prev=state.bindings[key]||curBinding
        const next={...prev,updated_at:new Date().toISOString(),compacted_at:result?.compactedAt||new Date().toISOString()}
        if(result?.afterTokens!==null&&result?.afterTokens!==undefined&&Number.isFinite(Number(result.afterTokens)))next.context_tokens=Number(result.afterTokens)
        delete next.last_error_code
        state.bindings[key]=next
        persist()
        return Response.json({ok:true,conversation_id:result?.sessionId||curBinding.conversation_id,
          before_tokens:result?.beforeTokens??null,after_tokens:result?.afterTokens??null,compacted_at:next.compacted_at})
      }catch(err){
        const map={GEMINI_BUSY:409,NO_GEMINI_SESSION:409,GEMINI_TIMEOUT:504,GEMINI_NETWORK:502,GEMINI_COMPACT_THRESHOLD:400,TOO_LONG:413}
        const status=err?.status||map[err?.code]||500
        return fail(status,err?.code||'COMPACT_FAILED',err?.userMessage||'压缩上下文失败，请稍后重试。')
      }finally{compacting.delete(key)}
    }
    if(url.pathname.endsWith('/cancel')){
      const cancelled=active.has(key)
      if(cancelled)agy.cancel(callerKey)
      return Response.json({ok:true,cancelled})
    }
    if(active.has(key)||groupActive.has(key)||compacting.has(key))return fail(409,'RELAY_BUSY','Gemini 正忙')
    if(url.pathname.endsWith('/new')){
      adoptSession?.(sid)
      agy.reset(callerKey)
      delete state.bindings[key]
      delete state.groupSessions[key]
      state.turns[key]=[]
      persist()
      return Response.json({ok:true,reset:true})
    }
    if(!url.pathname.endsWith('/send'))return fail(404,'NOT_FOUND','接口不存在')
    let media
    try { media=attachments?.resolveAttachments(body.attachments) || {publicList:[]} }
    catch(err){ return fail(err.status || 400,err.code,err.message) }
    if(body.text===undefined && media.publicList.length)body.text=''
    if(typeof body.text!=='string'||(!body.text.trim()&&!media.publicList.length))return fail(400,'EMPTY_MESSAGE','消息不能为空')
    if(body.text.length>30000)return fail(413,'MESSAGE_TOO_LONG','消息过长')
    if(body.model && !MODEL_ID_RE.test(body.model))return fail(400,'INVALID_MODEL','模型无效')
    const info=await resolve(sid)
    if(!info?.cwd)return fail(400,'SESSION_UNAVAILABLE','工作目录不可用')
    if(active.has(key)||groupActive.has(key)||compacting.has(key))return fail(409,'RELAY_BUSY','Gemini 正忙')
    const unifiedId=syncAdoptedBinding(sid,'',false)
    const curBinding=state.bindings[key] || binding || (unifiedId?{conversation_id:unifiedId}:null)
    const t={...(media.publicList.length?{attachments:media.publicList}:{}),turn_id:randomUUID(),user_text:body.text,response:'',thinkingText:'',timeline:[],status:'running',started_at:new Date().toISOString(),source:'employee-center'}
    active.set(key,t)
    turns.push(t)
    state.turns[key]=turns
    persist()
    const onEvent=e=>applyEvent(t,e)
    void (async()=>{
      await maybeAutoCompact(sid,info.cwd,{callerKey,onEvent})
      return agy.call({callerKey,cwd:info.cwd,model:body.model || curBinding?.model,images:media.imagePaths,prompt:withFiles(body.text.trim()?body.text:attachmentPrompt(media.publicList),media.filePaths),
        reloadPrefix:()=>prefix('gemini'),prefix:curBinding?.conversation_id?'':prefix('gemini'),onEvent})
    })().then(result=>{
        Object.assign(t,{status:'completed',response:result.text,usage:result.usage})
        const nextId=result.sessionId || state.bindings[key]?.conversation_id || ''
        recordBindingSuccess(key,{sessionId:nextId,conversationId:curBinding?.conversation_id||'',lastTurnId:t.turn_id,
          model:body.model || curBinding?.model,usage:result.usage||null,contextTokens:result.contextTokens??null,
          turnIds:turns.map(x=>x.turn_id)})
        complete({memberId:'gemini',sourceKey:'dm:gemini:'+sid,turnId:t.turn_id,userText:t.user_text,assistantText:t.response})
      }).catch(err=>{
        const quota=isQuotaExhaustedError(err)
        if(quota)void cooldown?.reportQuotaError({memberId:'gemini',provider:'gemini',err}).catch(()=>{})
        t.status=err?.name==='AbortError'?'cancelled':'failed';t.error=err?.userMessage||'Gemini 调用未完成'
        if(t.status==='failed')recordBindingFailure(key,err?.code||(quota?'GEMINI_QUOTA':''))})
        .finally(()=>{active.delete(key);t.finished_at=new Date().toISOString();persist()})
    return Response.json({ok:true,accepted:true})
  }
  return {route,peek:anchor=>{
    const key='dm:'+anchor
    const b=state.bindings[key]||null
    const isCompacting=compacting.has(key)
    return {running:active.has(key)||isCompacting,compacting:isCompacting,
      bound:!!(b?.conversation_id||state.groupSessions[key]),contextTokens:b?.context_tokens??null,
      compactedAt:b?.compacted_at||'',lastErrorCode:b?.last_error_code||''}
  },maybeAutoCompact,beginGroupTurn,pushGroupEvent,finishGroupTurn}
}
