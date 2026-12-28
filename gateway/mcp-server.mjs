import { randomUUID, createHash } from 'node:crypto'
import { createInterface } from 'node:readline'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

export function createMcp(db,list,ask,{ stageHandoff, readGroupHistory } = {}) {
  const busy=new Map()
  return async function invoke(name,args={}) {
    if (name === 'read_group_history') {
      if (!readGroupHistory) throw Object.assign(Error('群聊历史不可用。'), { code: 'HISTORY_UNAVAILABLE' })
      return readGroupHistory(args)
    }
    if (name === 'group_handoff') {
      if (typeof stageHandoff !== 'function') throw Object.assign(new Error('当前网关未启用群聊交接。'), { code: 'HANDOFF_UNAVAILABLE' })
      return await stageHandoff(args)
    }
    const agents=list().map(a=>({...a,active:busy.get(a.id)||null}))
    if(name==='list_agents')return agents
    if(name==='get_agent_status')return agents.find(a=>a.id===args.member_id) || null
    const {target_member_id:to,from_member_id:from='',trace_id:trace=randomUUID(),task}=args
    if(name!=='ask_agent'||!agents.some(a=>a.id===to)||!task?.trim()||from===to||!trace)throw Error('invalid delegation')
    const hash=createHash('sha256').update(task.trim()).digest('hex')
    const hops=db.prepare('SELECT * FROM hops WHERE trace_id=?').all(trace)
    if(hops.length>=2||hops.some(h=>h.to_member===to&&h.task_hash===hash))throw Error('handoff loop')
    if(busy.has(to))throw Error('busy')
    db.prepare('INSERT INTO hops(trace_id,from_member,to_member,task_hash,hop_index,created_at) VALUES(?,?,?,?,?,?)')
      .run(trace,from,to,hash,hops.length+1,new Date().toISOString())
    busy.set(to,trace)
    try {
      const result=await ask(to,{...args,trace_id:trace})
      return {trace_id:trace,text:result.text,usage:result.usage || {}}
    } finally {busy.delete(to)}
  }
}
const tools=['ask_agent','list_agents','get_agent_status'].map((name,i)=>({
  name,inputSchema:{type:'object',properties:Object.fromEntries((i===0?['target_member_id','task','cwd','room_id','trace_id','from_member_id']:i===2?['member_id']:[]).map(k=>[k,{type:'string'}])),
    required:i===0?['target_member_id','task']:i===2?['member_id']:[]}
}))
tools.push({
  name: 'group_handoff',
  description: '在当前群聊成员回复中暂存一张交接卡，同轮重调会覆盖。并行执行时请指定 from 和 room_id。仅在确需他人接手时调用。',
  inputSchema: {
    type: 'object',
    properties: {
      to: { type: 'string', enum: ['deepseek', 'gemini', 'codex', 'ds_intranet'] },
      task: { type: 'string', description: '下一步任务，超过 300 字符将截断。' },
      report: { type: 'string', maxLength: 260 },
      effort: { type: 'string', enum: ['normal', 'high'] },
      from: { type: 'string', enum: ['deepseek', 'gemini', 'codex'] },
      room_id: { type: 'string' },
    },
    required: ['to', 'task'],
  },
})
tools.push({
  name: 'read_group_history', description: '只读查阅本群历史，按时间顺序返回最近一页。用 next_before_id 向前翻页。',
  inputSchema: { type: 'object', required: ['room_id'], properties: {
    room_id: { type: 'string' }, limit: { type: 'integer', minimum: 1, maximum: 50, default: 20 },
    before_id: { type: 'string' }, query: { type: 'string' }, include_thinking: { type: 'boolean', default: false },
    member_id: { type: 'string', enum: ['user', 'deepseek', 'gemini', 'codex', 'ds_intranet'] },
  } },
})
async function rpc(msg){
  if(msg.method==='initialize')return {protocolVersion:msg.params.protocolVersion,capabilities:{tools:{}},serverInfo:{name:'team-gateway',version:'1.0'}}
  if(msg.method==='tools/list')return {tools}
  if(msg.method==='ping')return {}
  if(msg.method!=='tools/call')throw Error('unknown method')
  const root=process.env.TEAM_GATEWAY_DIR || path.join(os.homedir(),'.dsh','team-gateway')
  const runtime=JSON.parse(fs.readFileSync(path.join(root,'runtime.json'),'utf8'))
  const res=await fetch('http://127.0.0.1:'+Number(runtime.port)+'/mcp',{method:'POST',redirect:'error',
    headers:{authorization:'Bearer '+runtime.token},body:JSON.stringify(msg.params),signal:AbortSignal.timeout(300000)})
  return {isError:!res.ok,content:[{type:'text',text:await res.text()}]}
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  for await(const line of createInterface({input:process.stdin})){
    let msg
    try {
      msg=JSON.parse(line)
      if(msg.id==null)continue
      console.log(JSON.stringify({jsonrpc:'2.0',id:msg.id,result:await rpc(msg)}))
    } catch {console.log(JSON.stringify({jsonrpc:'2.0',id:msg?.id??null,error:{code:-32000,message:'gateway unavailable'}}))}
  }
}
