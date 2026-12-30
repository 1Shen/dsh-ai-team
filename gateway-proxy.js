import { MAX_ATTACHMENT_BODY_BYTES, UPLOAD_PATH } from './gateway/attachments.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {setTimeout as sleep} from 'node:timers/promises'
import {checkRequest,ROUTE_PREFIX,MAX_BODY_BYTES} from './gateway/http.mjs'
import {GROUP_WRITE_PATHS} from './gateway/routes-group.mjs'
export {checkRequest,ROUTE_PREFIX}
export const PROXY_WRITE_PATHS=[...new Set([...GROUP_WRITE_PATHS,...[
  'gemini/send','gemini/cancel','gemini/new','gemini/compact','codex/send','codex/cancel','codex/reset','diag/report'
].map(p=>ROUTE_PREFIX+'/api/'+p)])]

export async function launchGateway({dir,groupDir,callback,entry,factory}) {
  if(factory)return factory({dir,groupDir,callback})
  async function detect(){
    try {
      const {token,port}=JSON.parse(fs.readFileSync(path.join(dir,'runtime.json'),'utf8'))
      const res=await upstream({token,port},'/health',{signal:AbortSignal.timeout(800)})
      if(res.ok && (await res.json()).ok)return {token,port}
    } catch {}
  }
  const existing=await detect()
  if(existing){
    const result=await upstream(existing,'/attach',{method:'POST',body:JSON.stringify(callback)})
    if(!result.ok)throw Error('cannot attach gateway')
    return existing
  }
  const logFile=path.join(dir,'gateway-startup.log')
  let stderrTail=''
  const capture=chunk=>{
    const text=String(chunk)
    if(!text)return
    stderrTail=(stderrTail+text).slice(-2048)
    try{fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(logFile,stderrTail,'utf8')}catch{/* best-effort log */}
  }
  const child=spawn(process.execPath,[entry],{windowsHide:true,stdio:['ignore','ignore','pipe','ipc'],
    env:{...process.env,ELECTRON_RUN_AS_NODE:'1',TEAM_GATEWAY_DIR:dir,TEAM_GROUP_DIR:groupDir,
      TEAM_GATEWAY_HOST_CALLBACK_URL:callback.url,TEAM_GATEWAY_HOST_TOKEN:callback.token}})
  child.stderr?.setEncoding?.('utf8')
  child.stderr?.on?.('data',capture)
  let error
  child.on('error',err=>{error=err;capture(err?.message||String(err))})
  async function close(){
    if(!child.connected)return
    const exited=once(child,'exit')
    child.send('shutdown')
    await Promise.race([exited,sleep(5000,null,{ref:false})])
    if(child.connected)child.disconnect()
  }
  for(let i=0;i<150;i++){
    await sleep(100)
    const ready=await detect()
    if(ready)return {...ready,close}
    if(error || child.exitCode!==null)break
  }
  await close()
  const detail=[error?.message,stderrTail.trim()].filter(Boolean).join('\n').slice(-2048)
  const failure=Error('gateway unavailable'+(detail?': '+detail.slice(-600):''))
  failure.detail=detail
  throw failure
}
export function upstream({port,token},route,options={}) {
  return fetch('http://127.0.0.1:'+Number(port)+route,{...options,redirect:'error',
    headers:{authorization:'Bearer '+token,'content-type':'application/json'}})
}
export function createGatewayProxy({server,gateway,diag}) {
  return async function resource(req){
    const fail=(status,code)=>Response.json({ok:false,code},{status})
    const rejected=checkRequest(req,{port:server.port,protocol:server.protocol})
    if(rejected)return fail(rejected,'REQUEST_REJECTED')
    const url=new URL(req.url)
    if(!url.pathname.startsWith('/agy-panel/api/')&&!url.pathname.startsWith('/agy-panel/avatar/'))return fail(404,'NOT_FOUND')
    const sub=url.pathname.slice(ROUTE_PREFIX.length)
    const limit=req.method==='POST' && sub===UPLOAD_PATH?MAX_ATTACHMENT_BODY_BYTES:MAX_BODY_BYTES
    if(Number(req.headers.get('content-length'))>limit)return fail(413,'PAYLOAD_TOO_LARGE')
    const body=req.method==='POST'?await req.text():undefined
    if(body && Buffer.byteLength(body)>limit)return fail(413,'PAYLOAD_TOO_LARGE')
    if(diag && ['/api/diag','/api/diag/report'].includes(sub))
      return diag({url:req.url,headers:req.headers,method:req.method,text:async()=>body})
    try {
      const app=await gateway()
      const result=await upstream(app,sub+url.search,{method:req.method,body,signal:req.signal})
      return result
    } catch {return fail(503,sub.startsWith('/api/codex/')?'CODEX_UNAVAILABLE':'GATEWAY_UNAVAILABLE')}
  }
}
export function createNodeHandler(resource) {
  function sendJson(res, status, body) {
    const text = JSON.stringify(body)
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'content-length': String(Buffer.byteLength(text, 'utf8')),
    })
    res.end(text)
  }
  return async function nodeHandler(req, res) {
    try {
      const method = String(req && req.method || 'GET').toUpperCase()
      const rawHeaders = (req && req.headers) || {}
      const host = rawHeaders.host ? String(rawHeaders.host) : ''
      const url = 'http://' + (host || '127.0.0.1') + (req && req.url ? String(req.url) : '/')
      const headers = {
        get(name) {
          const key = String(name).toLowerCase()
          const value = rawHeaders[key]
          if (value === undefined) return null
          return Array.isArray(value) ? value.join(', ') : String(value)
        },
      }
      let body = Buffer.alloc(0)
      if (method !== 'GET' && method !== 'HEAD') {
        const limit=method==='POST' && new URL(url).pathname===ROUTE_PREFIX+UPLOAD_PATH?MAX_ATTACHMENT_BODY_BYTES:MAX_BODY_BYTES
        const declared = Number(rawHeaders['content-length'])
        if (Number.isFinite(declared) && declared > limit) {
          sendJson(res, 413, { ok: false, code: 'PAYLOAD_TOO_LARGE', message: '请求内容过大' })
          try { req.resume() } catch { /* ignore */ }
          return
        }
        const chunks = []
        let total = 0
        let tooBig = false
        for await (const chunk of req) {
          const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
          total += buf.length
          if (total > limit) { tooBig = true; break }
          chunks.push(buf)
        }
        if (tooBig) {
          sendJson(res, 413, { ok: false, code: 'PAYLOAD_TOO_LARGE', message: '请求内容过大' })
          try { req.resume() } catch { /* ignore */ }
          return
        }
        body = Buffer.concat(chunks)
      }
      const abort=new AbortController()
      res.once?.('close',()=>abort.abort())
      const request = {
        signal:abort.signal,
        method,
        url,
        headers,
        async text() { return body.toString('utf8') },
      }
      const response = await resource(request)
      const outHeaders = {}
      if (response.headers && typeof response.headers.forEach === 'function') {
        response.headers.forEach((value, key) => { outHeaders[key] = value })
      }
      res.writeHead(response.status, outHeaders)
      if(outHeaders['content-type']?.includes('text/event-stream')){
        for await(const chunk of response.body) {
          if(!res.write(chunk))await once(res,'drain',{signal:abort.signal})
        }
        return res.end()
      }
      const bytes = Buffer.from(await response.arrayBuffer())
      res.end(bytes)
    } catch {
      try {
        if (!res.headersSent) sendJson(res, 500, { ok: false, code: 'INTERNAL_ERROR', message: '操作失败，请稍后重试' })
        else res.end()
      } catch { /* socket already gone */ }
    }
  }
}
