import { attachmentPrompt, withFiles } from './attachments.mjs'
import {isQuotaExhaustedError} from './cooldown.mjs'
import {meta,saveDm} from './db.mjs'
import {randomUUID} from 'node:crypto'
import {SESSION_ID_RE,MODEL_ID_RE} from './http.mjs'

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
  function finishGroupTurn(anchor,turnId,{status='completed',text='',model='',usage=null,sessionId='',error=null}={}){
    if(!anchor||!turnId)return
    const key='dm:'+anchor
    const turn=(Array.isArray(state.groupTurns[key])?state.groupTurns[key]:[]).find(x=>x&&x.turn_id===turnId)
    if(!turn)return
    turn.status=status
    if(text)turn.response=text
    if(sessionId){
      state.groupSessions[key]=sessionId
      state.bindings[key]={...(state.bindings[key]||{}),conversation_id:sessionId,...(model?{model}:{}),...(usage?{usage}:{}),updated_at:new Date().toISOString()}
    }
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
  async function route(req) {
    const url=new URL(req.url)
    if(url.pathname.includes('/avatar/') || url.pathname.endsWith('/health'))return assets(req)
    if(url.pathname.endsWith('/bindings_summary')){
      const bindings={}
      for(const [key,b] of Object.entries(state.bindings)){
        const last=state.turns[key]?.at(-1)
        bindings[key.slice(3)]={...b,bound:true,excerpt:last?.user_text?.slice(0,120),running:active.has(key)||groupActive.has(key)}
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
      const gList=mergedGroupTurns(sid,key)
      const failed=turns.at(-1)?.status==='failed'
      const busy=Boolean(running||gRunning)
      return Response.json({ok:true,version:1,generated_at:new Date().toISOString(),session:{...info,id:sid},binding:curBinding,
        status:{state:busy?'thinking':failed?'failed':'idle',label:running?'思考中':gRunning?'群聊执行中':failed?'失败':'空闲',model:curBinding?.model},
        group_conversation_id:unifiedId,
        active_turn:running || null,active_group_turn:gRunning,group_running:Boolean(gRunning),group_turns:gList,
        turns,jobs:[],jobs_total:0,jobs_truncated:false,turn_error:null})
    }
    if(!post)return fail(404,'NOT_FOUND','接口不存在')
    if(url.pathname.endsWith('/cancel')){
      const cancelled=active.has(key)
      if(cancelled)agy.cancel(callerKey)
      return Response.json({ok:true,cancelled})
    }
    if(active.has(key)||groupActive.has(key))return fail(409,'RELAY_BUSY','Gemini 正忙')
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
    if(active.has(key)||groupActive.has(key))return fail(409,'RELAY_BUSY','Gemini 正忙')
    syncAdoptedBinding(sid,'',false)
    const curBinding=state.bindings[key] || binding
    const t={...(media.publicList.length?{attachments:media.publicList}:{}),turn_id:randomUUID(),user_text:body.text,response:'',thinkingText:'',timeline:[],status:'running',started_at:new Date().toISOString(),source:'employee-center'}
    active.set(key,t)
    turns.push(t)
    state.turns[key]=turns
    persist()
    void agy.call({callerKey,cwd:info.cwd,model:body.model || curBinding?.model,images:media.imagePaths,prompt:withFiles(body.text.trim()?body.text:attachmentPrompt(media.publicList),media.filePaths),
      reloadPrefix:()=>prefix('gemini'),prefix:curBinding?.conversation_id?'':prefix('gemini'),onEvent:e=>applyEvent(t,e)}).then(result=>{
        Object.assign(t,{status:'completed',response:result.text,usage:result.usage})
        const nextId=result.sessionId || state.bindings[key]?.conversation_id || ''
        state.bindings[key]={...(state.bindings[key]||{}),...(nextId?{conversation_id:nextId}:{}),last_turn_id:t.turn_id,model:body.model || curBinding?.model,
          turn_ids:turns.map(x=>x.turn_id),...(result.usage?{usage:result.usage}:{}),updated_at:new Date().toISOString()}
        if(nextId)state.groupSessions[key]=nextId
        complete({memberId:'gemini',sourceKey:'dm:gemini:'+sid,turnId:t.turn_id,userText:t.user_text,assistantText:t.response})
      }).catch(err=>{
        if(isQuotaExhaustedError(err))void cooldown?.reportQuotaError({memberId:'gemini',provider:'gemini',err}).catch(()=>{})
        t.status=err.name==='AbortError'?'cancelled':'failed';t.error='Gemini 调用未完成'})
        .finally(()=>{active.delete(key);t.finished_at=new Date().toISOString();persist()})
    return Response.json({ok:true,accepted:true})
  }
  return {route,peek:anchor=>({running:active.has('dm:'+anchor)}),beginGroupTurn,pushGroupEvent,finishGroupTurn}
}
