import test from 'node:test'
import assert from 'node:assert/strict'
import {openDb} from '../gateway/db.mjs'
import {createMcp} from '../gateway/mcp-server.mjs'
test('MCP delegation, duplicate and hop guard',async t=>{
  const db=openDb(':memory:')
  t.after(()=>db.close())
  const ids=['deepseek','gemini','ds_intranet','codex']
  const invoke=createMcp(db,()=>ids.map(id=>({id})),async id=>({text:id}))
  const ask=(from,to)=>invoke('ask_agent',{from_member_id:from,target_member_id:to,task:'test',trace_id:'trace'})
  assert.equal((await invoke('list_agents')).length,4)
  await assert.rejects(ask(ids[0],ids[0]))
  assert.equal((await ask(ids[0],ids[2])).text,ids[2])
  await assert.rejects(ask(ids[0],ids[2]))
  await ask(ids[2],ids[0])
  await assert.rejects(ask(ids[0],ids[1]))
})
