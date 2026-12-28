export const types = ['text_delta','thought_delta','tool_call','tool_result','member_resting','member_back','done']
export function normalize(raw,memberId) {
  if(raw.item){
    const item=raw.item
    if(item.type==='agent_message')return raw.type==='item.completed'?[{type:'text_delta',memberId,text:item.text}]:[]
    if(item.type==='reasoning')return [{type:'thought_delta',memberId,text:item.text}]
    if(item.type==='command_execution'||item.type==='mcp_tool_call'||item.type==='file_change'){
      const label = item.command || item.tool || item.file_path || item.path || item.type
      return [raw.type==='item.started'
        ? {type:'tool_call',memberId,callId:item.id,name:label}
        : {type:'tool_result',memberId,callId:item.id,name:label,ok:item.status==='completed',summary:(item.aggregated_output || item.output || '')?.slice(0,512)}]
    }
  }
  const u = raw.params?.update || raw.update || raw
  const type = u.sessionUpdate || u.type
  if (types.includes(type) && type !== 'tool_call') return [{...u,memberId}]
  const events = []
  const add = (type,text) => { if (typeof text === 'string' && text) events.push({type,text,memberId}) }
  const text = u.content?.text ?? u.text ?? u.delta ?? u.content
  if (/thought|thinking|reasoning/.test(type)) add('thought_delta',text ?? u.thought ?? u.reasoning)
  else {
    add('thought_delta',u.thought ?? u.reasoning)
    if (['agent_message_chunk','text','message','assistant','content','delta'].includes(type) && u.role !== 'user') add('text_delta',text)
  }
  const callId = u.toolCallId || u.callId || u.tool_id || u.id
  if (type === 'tool_call' || type === 'tool_use') events.push({type:'tool_call',memberId,callId,name:u.title || u.name || u.tool_name,input:u.rawInput || u.input})
  if (type === 'tool_call_update' && ['completed','failed'].includes(u.status)) events.push({type:'tool_result',memberId,callId,ok:u.status==='completed',summary:u.title})
  if (type === 'result') events.push({type:'done',memberId,usage:u.usage,error:u.error})
  return events
}
