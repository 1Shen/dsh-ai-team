import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import http from 'node:http'
import os from 'node:os'
import {randomBytes,timingSafeEqual} from 'node:crypto'
import {resolveBridgeDir} from './gateway/http.mjs'
import {createDeepSeekAdapter,createRelayAdapter,hostErrorEvent} from './gateway/dsh-host.mjs'
import {createGatewayProxy,launchGateway,upstream,createNodeHandler,PROXY_WRITE_PATHS,ROUTE_PREFIX} from './gateway-proxy.js'
import {createDiagResource,createDiagStore} from './diag-store.js'
export const inject = ['webServer']

const PLUGIN_DIR = path.dirname(fileURLToPath(import.meta.url))
const SESSION_CACHE_MS = 3000

export function isLoopbackAddress(address) {
  const value = String(address || '').toLowerCase()
  return value === '127.0.0.1' || value === '::1' || value === '::ffff:127.0.0.1'
}

function readPluginVersion() {
  try {
    const raw = fs.readFileSync(path.join(PLUGIN_DIR, 'package.json'), 'utf8')
    const parsed = JSON.parse(raw)
    return typeof parsed?.version === 'string' ? parsed.version : null
  } catch {
    return null
  }
}

function serviceOf(ctx, name) {
  try {
    if (typeof ctx.get === 'function') return ctx.get(name)
    return ctx[name]
  } catch {
    return undefined
  }
}

function disposeObservation(obs) {
  if (!obs) return
  try {
    if (typeof obs[Symbol.dispose] === 'function') obs[Symbol.dispose]()
    else if (typeof obs.dispose === 'function') obs.dispose()
  } catch { /* releasing an observation is best effort */ }
}

export function createDshDistillCaller(ctx, config = {}) {
  return async ({ system, input, signal }) => {
    const llm = serviceOf(ctx, 'llm')
    if (!llm) return null
    const timeout = AbortSignal.timeout(30000)
    const abort = signal ? AbortSignal.any([timeout, signal]) : timeout
    const route = config.distillRoute || {}
    const provider = route.provider || llm.listProviders()[0]?.id
    if (!provider) return null
    const model = route.model || (await llm.listModels(provider))[0]?.id
    if (!model) return null
    const call = await llm.prepareCall({ provider, model, maxTokens: 900 }, abort,
      (controls, info) => info?.reasoning?.efforts?.some(e => e.id === 'low')
        ? { ...controls, reasoningEffort: 'low' } : controls)
    const messages = [{ role: 'user', content: [{ type: 'text', text: input }] }]
    let text = ''
    for await (const chunk of call.stream({ ...call.config, messages, system, signal: abort,
      sessionId: 'employee-memory', purpose: 'session-title' })) {
      abort.throwIfAborted()
      if (chunk.type === 'text-delta') text += chunk.text
    }
    abort.throwIfAborted()
    return text
  }
}

export function apply(ctx, config = {}) {
  const bridgeDir = resolveBridgeDir(config)
  const cache = new Map()

  // Resolve a Session's legal working directory from Host state only; client
  // supplied paths are never trusted, and the Host process cwd is never used.
  async function resolveSessionInfo(sessionId, allowCache = false) {
    const now = Date.now()
    const cached = cache.get(sessionId)
    if (allowCache && cached && now - cached.at < SESSION_CACHE_MS) return cached.value
    let cwd = null
    let title = null
    try {
      const sessions = serviceOf(ctx, 'sessions')
      const workingDirectory = serviceOf(ctx, 'workingDirectory')
      const query = serviceOf(ctx, 'sessionQuery')
      let live = null
      try { live = sessions && typeof sessions.get === 'function' ? sessions.get(sessionId) : null } catch { live = null }
      if (live) {
        try {
          if (workingDirectory && typeof workingDirectory.get === 'function') cwd = workingDirectory.get(live)
        } catch { cwd = null }
        if (!cwd && live.header && typeof live.header.cwd === 'string') cwd = live.header.cwd
      }
      if ((!cwd || typeof cwd !== 'string') && query && typeof query.observeSession === 'function') {
        let obs = null
        try {
          obs = await query.observeSession(sessionId, { projectionMode: 'none' })
          if (obs && obs.header && typeof obs.header.cwd === 'string') cwd = obs.header.cwd
        } catch { cwd = null } finally { disposeObservation(obs) }
      }
      if (query && typeof query.readTitle === 'function') {
        try {
          const snap = await query.readTitle(sessionId)
          if (snap && typeof snap.title === 'string') title = snap.title
        } catch { title = null }
      }
    } catch { /* best effort: keep whatever title/cwd was already resolved */ }
    // cwd must be an existing directory; a missing/invalid cwd only nulls cwd
    // (title still flows to the snapshot). send keeps rejecting null cwd.
    let validCwd = null
    if (typeof cwd === 'string' && cwd) {
      try { if (fs.statSync(cwd).isDirectory()) validCwd = cwd } catch { validCwd = null }
    }
    const result = {
      id: sessionId,
      cwd: validCwd,
      title: typeof title === 'string' && title ? title : null,
    }
    cache.set(sessionId, { at: now, value: result })
    if (cache.size > 200) {
      for (const [key, entry] of cache) {
        if (now - entry.at > 60000) cache.delete(key)
      }
    }
    return result
  }
  let currentRelayBridge = serviceOf(ctx, 'dshRelayGroupBridge') || null
  async function resolveDefaultGroupCwd() {
    try {
      const wd = serviceOf(ctx, 'workingDirectory')
      const def = wd && typeof wd.defaultDirectory === 'string' ? wd.defaultDirectory : null
      if (def && path.isAbsolute(def) && fs.statSync(def).isDirectory()) return def
    } catch { /* fall through */ }
    try {
      const wr = serviceOf(ctx, 'workspaceRegistry')
      if (wr && typeof wr.list === 'function') {
        const listed = await wr.list()
        const items = Array.isArray(listed) ? listed : (Array.isArray(listed?.items) ? listed.items : [])
        for (const item of items) {
          const p = typeof item?.path === 'string' ? item.path : ''
          if (p && path.isAbsolute(p)) {
            try { if (fs.statSync(p).isDirectory()) return p } catch { /* skip */ }
          }
        }
      }
    } catch { /* fall through */ }
    try {
      const p = process.cwd()
      if (p && path.isAbsolute(p) && fs.statSync(p).isDirectory()) return p
    } catch { /* ignore */ }
    return null
  }

  async function createGroupHub(cwd) {
    const sc = serviceOf(ctx, 'sessionController')
    if (!sc || typeof sc.create !== 'function') {
      throw new Error('sessionController unavailable')
    }
    return await sc.create({ cwd })
  }
  try {
    if (typeof ctx.inject === 'function') {
      ctx.inject(['dshRelayGroupBridge'], (subCtx) => {
        const bridge = subCtx?.dshRelayGroupBridge ?? serviceOf(subCtx, 'dshRelayGroupBridge')
        currentRelayBridge = bridge || null
        if (typeof subCtx.effect === 'function') {
          subCtx.effect(() => () => {
            if (currentRelayBridge === bridge) currentRelayBridge = null
          })
        }
      })
    }
  } catch { /* optional bridge */ }

  const local=createDeepSeekAdapter(()=>serviceOf(ctx,'sessionController'),{
    getSubagents:()=>serviceOf(ctx,'subagents'),getLlm:()=>serviceOf(ctx,'llm'),
    listSessions:()=>serviceOf(ctx,'sessionController')?.list?.() || serviceOf(ctx,'sessions')?.list?.() || []
  })
  const relay=createRelayAdapter(()=>currentRelayBridge)
  const distill=createDshDistillCaller(ctx,config)
  const root=process.env.DSH_HOME || path.join(os.homedir(),'.dsh')
  const dir=config.gatewayDir || path.join(root,'team-gateway')
  const groupDir=config.groupDir || path.join(root,'employee-center')
  const token=randomBytes(32).toString('hex')
  const prefix='/agy-panel/internal/host'
  const callback=http.createServer(async(req,res)=>{
    const key=Buffer.from(req.headers['x-gateway-host-token'] || '')
    const reply=(data,status=200)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(data))}
    if(!isLoopbackAddress(req.socket.remoteAddress)||key.length!==token.length||!timingSafeEqual(key,Buffer.from(token)))return reply({},403)
    if(!req.url.startsWith(prefix+'/'))return reply({},404)
    const abort=new AbortController()
    let heartbeat
    res.once('close',()=>{clearInterval(heartbeat);abort.abort()})
    const send=event=>!res.destroyed && !res.writableEnded && res.write(JSON.stringify(event)+ '\n')
    try {
      let raw=''
      req.setEncoding('utf8')
      for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>1048576)return reply({},413)}
      const data=JSON.parse(raw || '{}')
      const route=req.url.slice(prefix.length)
      if(route==='/inbox/remote')return reply(await currentRelayBridge?.listPending?.() || [])
      if(req.method!=='POST')return reply({},405)
      if(route==='/session/resolve')return reply(await resolveSessionInfo(data.sessionId))
      if(route==='/session/default-cwd')return reply({cwd:await resolveDefaultGroupCwd()})
      if(route==='/session/create'){
        const session=await createGroupHub(data.cwd)
        return reply({sessionId:session?.sessionId || session?.id || session,cwd:data.cwd})
      }
      if(route==='/deepseek/cancel')return reply(await local.cancelLocal(data.sessionId,{requestId:data.requestId}))
      if(route==='/intranet/cancel')return reply(await relay.cancelIntranet(data.requestId))
      if(route==='/llm/distill')return reply({text:await distill({...data,signal:abort.signal})})
      if(!['/deepseek/turn','/intranet/turn','/intranet/push'].includes(route))return reply({},404)
      const push=route==='/intranet/push', intranet=push || route==='/intranet/turn'
      if(intranet && (!currentRelayBridge || (!push && data.prompt.includes('[关于你的私下了解]'))))return reply({},503)
      const memberId=intranet?'ds_intranet':'deepseek'
      res.writeHead(200,{'content-type':'application/x-ndjson'})
      res.flushHeaders()
      heartbeat=setInterval(()=>send({type:'ping'}),15000)
      heartbeat.unref()
      const options={...data,signal:abort.signal,onEvent:send,onCode:(...verification)=>send({verification}),onStatus:(status,info)=>send({status,info})}
      const result=await (push?relay.pushIntranet(options):intranet?relay.callIntranet(options):local.callLocal(options))
      if(!push)send({type:'text_delta',memberId,text:result.text})
      send({type:'done',memberId,result})
      res.end()
    } catch (err) {
      if(res.destroyed)return
      if(!res.headersSent)return reply({},503)
      send(hostErrorEvent(err))
      res.end()
    } finally { clearInterval(heartbeat) }
  })
  callback.requestTimeout=0
  callback.headersTimeout=0
  callback.timeout=0
  const diagStore=createDiagStore(bridgeDir,{pluginVersion:readPluginVersion()})
  let health={},closed=false,gatewayPromise=null,gatewayError='',lastGatewayFailureAt=0,callbackListening=null
  function refreshHostDiag(){
    const roomsCount=health.rooms_count || 0
    const codexFlags=health
    diagStore.updateHost({
      web_protocol: typeof ctx.webServer?.protocol === 'string' ? ctx.webServer.protocol : 'http:',
      web_port: Number.isInteger(ctx.webServer?.port) ? ctx.webServer.port : null,
      rooms_count: roomsCount,
      // Redacted ChatGPT readiness booleans only; never accountId/token/path.
      codex_available: codexFlags ? codexFlags.codex_available : null,
      codex_logged_in: codexFlags ? codexFlags.codex_logged_in : null,
      codex_quota_ok: codexFlags ? codexFlags.codex_quota_ok : null,
      gateway_error: gatewayError || null,
      services: {
        webServer: !!serviceOf(ctx, 'webServer'),
        sessions: !!serviceOf(ctx, 'sessions'),
        sessionController: !!serviceOf(ctx, 'sessionController'),
        workingDirectory: !!serviceOf(ctx, 'workingDirectory'),
        workspaceRegistry: !!serviceOf(ctx, 'workspaceRegistry'),
        llm: !!serviceOf(ctx, 'llm'),
        dshRelayGroupBridge: !!currentRelayBridge,
      },
    })
  }
  const diagResource = createDiagResource({
    diagStore,
    refreshHost: refreshHostDiag,
    server: {
      getPort: () => ctx.webServer.port,
      getProtocol: () => ctx.webServer.protocol,
    },
  })

  const retryMs = Number.isFinite(Number(config.gatewayRetryMs)) ? Math.max(0, Number(config.gatewayRetryMs)) : 2000
  function noteGatewayError(err) {
    lastGatewayFailureAt = Date.now()
    const detail = String(err?.detail || err?.message || 'gateway unavailable').slice(-320)
    gatewayError = detail
    try { diagStore.updateHost({ gateway_error: detail }) } catch { /* telemetry is best effort */ }
  }
  async function ensureGateway() {
    if (closed) throw Error('disposed')
    if (gatewayPromise) return gatewayPromise
    if (lastGatewayFailureAt && Date.now() - lastGatewayFailureAt < retryMs) throw Error('gateway unavailable: retry cooldown')
    const attempt = (async () => {
      try {
        if (callbackListening) await callbackListening
        const app = await launchGateway({ dir, groupDir, entry: path.join(PLUGIN_DIR, 'gateway', 'server.mjs'),
          factory: config.gatewayFactory, callback: { url: 'http://127.0.0.1:' + callback.address().port + prefix, token } })
        gatewayError = ''
        lastGatewayFailureAt = 0
        try { diagStore.updateHost({ gateway_error: null }) } catch { /* best effort */ }
        return app
      } catch (err) {
        noteGatewayError(err)
        throw err
      }
    })()
    gatewayPromise = attempt
    attempt.catch(() => { if (gatewayPromise === attempt) gatewayPromise = null })
    return attempt
  }

  const resource=createGatewayProxy({server:ctx.webServer,diag:diagResource,gateway:()=>{
    if(closed)throw Error('disposed')
    return ensureGateway()
  }})
  const nodeHandler=createNodeHandler(resource)
  ctx.effect(()=>{
    callbackListening=new Promise((resolve,reject)=>callback.once('error',reject).listen(0,'127.0.0.1',resolve))
    callbackListening.catch(()=>{})
    void ensureGateway().catch(()=>{})
    const poll=async()=>{
      try {
        const app=await ensureGateway()
        const res=await upstream(app,'/health',{signal:AbortSignal.timeout(2000)})
        if(!res.ok)throw Error('health '+res.status)
        health=await res.json()
      } catch {
        health={}
        if(!closed&&gatewayPromise){
          const stale=gatewayPromise
          gatewayPromise=null
          gatewayError='gateway unavailable: health check failed'
          lastGatewayFailureAt=Date.now()
          stale.then(app=>{try{return app?.close?.()}catch{return null}}).catch(()=>{})
        }
      }
      if(!closed)refreshHostDiag()
    }
    refreshHostDiag()
    void poll()
    const timer=setInterval(poll,15000)
    timer.unref()
    const disposers = []
    disposers.push(ctx.webServer.register({
      kind: 'prefix',
      path: ROUTE_PREFIX,
      auth: 'required',
      resource,
    }))
    for (const routePath of PROXY_WRITE_PATHS) {
      disposers.push(ctx.webServer.register({
        kind: 'exact',
        path: routePath,
        auth: 'required',
        handler: nodeHandler,
      }))
    }

    return async ()=>{
      closed=true
      clearInterval(timer)
      for(const dispose of disposers.reverse())try{dispose?.()}catch{}
      const pending=gatewayPromise
      gatewayPromise=null
      if(pending){try{const app=await pending;await app?.close?.()}catch{/* already gone */}}
      callback.close()
      callback.closeAllConnections()
    }
  },'team gateway proxy')
}
