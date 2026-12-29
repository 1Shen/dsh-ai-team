export function hostAdapter(config,emit) {
  async function host(route,data) {
    const {url,token}=config
    const unavailable=()=>Object.assign(Error('HOST_BRIDGE_UNAVAILABLE'),{status:503,code:'HOST_BRIDGE_UNAVAILABLE'})
    if(!url || !token || new URL(url).hostname!=='127.0.0.1') throw unavailable()
    const {signal,onStatus,onCode,onEvent,...payload}=data || {}
    const res=await fetch(url+route,{method:data?'POST':'GET',redirect:'error',signal,
      headers:{'content-type':'application/json','x-gateway-host-token':token},body:data?JSON.stringify(payload):undefined})
    if(!res.ok) throw unavailable()
    if(!res.headers.get('content-type')?.includes('ndjson'))return res.json()
    let pending='',text='',result
    for await(const chunk of res.body.pipeThrough(new TextDecoderStream())){
      const lines=(pending+chunk).split('\n')
      pending=lines.pop()
      for(const line of lines.filter(Boolean)){
        const event=JSON.parse(line)
        if(['thought_delta','tool_call','tool_result','progress'].includes(event.type)){
          onEvent?.(event)
          continue
        }
        if(event.status) {onStatus?.(event.status,event.info);continue}
        if(event.verification){onCode?.(...event.verification);continue}
        if(event.error)throw Error(event.error)
        if(event.type==='text_delta')text+=event.text
        if(event.type==='done')result=event.result
        emit?.({...event,roomId:data.roomId})
      }
    }
    return result || {text}
  }
  const isAvailable=()=>!!config.url
  return {host,deepseek:{isAvailable,
    cancelLocal:(sessionId,{requestId,stillActive}={})=>stillActive && !stillActive()?{accepted:false}:host('/deepseek/cancel',{sessionId,requestId}),
    callLocal:data=>host('/deepseek/turn',data)},
    relay:{isAvailable,
    cancelIntranet:requestId=>host('/intranet/cancel',{requestId}).catch(()=>({localCancelled:false,remoteMayContinue:true})),
    callIntranet(data){
      if(data.prompt.includes('[关于你的私下了解]'))throw Error('private prefix blocked')
      return host('/intranet/turn',data)
    },listPending:()=>host('/inbox/remote')}}
}
