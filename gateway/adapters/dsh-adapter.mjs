import http from 'node:http'

function unavailable() {
  return Object.assign(Error('HOST_BRIDGE_UNAVAILABLE'), { status: 503, code: 'HOST_BRIDGE_UNAVAILABLE' })
}

async function readTurn(res, data, emit) {
  let pending = '', text = '', result
  let done = false
  function consume(line) {
    if (!line.trim()) return
    const event = JSON.parse(line)
    if (event.type === 'ping') return
    if (['thought_delta', 'tool_call', 'tool_result', 'progress'].includes(event.type)) {
      data.onEvent?.(event)
      return
    }
    if (event.status) { data.onStatus?.(event.status, event.info); return }
    if (event.verification) { data.onCode?.(...event.verification); return }
    if (event.error) throw Object.assign(Error(event.error), event.code ? { code: event.code,
      ...(event.code === 'TIMEOUT' ? { name: 'TimeoutError' } : event.code === 'ABORTED' ? { name: 'AbortError' } : {}) } : {})
    if (event.type === 'text_delta') text += event.text
    if (event.type === 'done') {
      done = true
      result = event.result
    }
    emit?.({ ...event, roomId: data.roomId })
  }
  for await (const chunk of res) {
    const lines = (pending + chunk).split('\n')
    pending = lines.pop()
    for (const line of lines) consume(line)
  }
  if (pending) consume(pending)
  if (!done) throw Object.assign(Error('Host turn ended before done'), { code: 'HOST_BRIDGE_INCOMPLETE' })
  return result || { text }
}

export function hostAdapter(config, emit) {
  async function host(route, data) {
    const { url, token } = config
    const endpoint = URL.parse(url + route)
    if (!token || endpoint?.protocol !== 'http:' || endpoint.hostname !== '127.0.0.1' ||
        endpoint.username || endpoint.password || endpoint.search || endpoint.hash) throw unavailable()
    const { signal, onStatus, onCode, onEvent, ...payload } = data || {}
    const body = data ? JSON.stringify(payload) : undefined
    let res
    try {
      // The turn's AbortSignal owns its deadline. node:http destroys the request
      // on abort, including while waiting for the first response byte.
      res = await new Promise((resolve, reject) => {
        const req = http.request(endpoint, {
          method: data ? 'POST' : 'GET', agent: false, signal,
          headers: { 'content-type': 'application/json', 'x-gateway-host-token': token },
        }, resolve)
        req.on('error', reject)
        req.setTimeout(0)
        req.end(body)
      })
      res.setTimeout(0)
      if (res.statusCode < 200 || res.statusCode >= 300) throw unavailable()
      res.setEncoding('utf8')
      if (res.headers['content-type']?.includes('ndjson')) return await readTurn(res, data, route === '/intranet/push' ? undefined : emit)
      let json = ''
      for await (const chunk of res) json += chunk
      return JSON.parse(json)
    } catch (err) {
      if (signal?.aborted) throw Object.assign(Error('Host request aborted'), { name: 'AbortError', code: 'ABORT_ERR' })
      if (!res || err instanceof SyntaxError || err.code === 'ECONNRESET' || err.code === 'ERR_STREAM_PREMATURE_CLOSE') throw unavailable()
      throw err
    } finally {
      res?.destroy()
    }
  }
  const isAvailable=()=>!!config.url
  return {host,deepseek:{isAvailable,
    cancelLocal:(sessionId,{requestId,stillActive}={})=>stillActive && !stillActive()?{accepted:false}:host('/deepseek/cancel',{sessionId,requestId}),
    callLocal:data=>host('/deepseek/turn',data)},
    relay:{isAvailable,
    cancelIntranet:requestId=>host('/intranet/cancel',{requestId}).catch(()=>({localCancelled:false,remoteMayContinue:true})),
    pushIntranet:data=>host('/intranet/push',data),
    callIntranet(data){
      if(data.prompt.includes('[关于你的私下了解]'))throw Error('private prefix blocked')
      return host('/intranet/turn',data)
    },listPending:()=>host('/inbox/remote')}}
}
