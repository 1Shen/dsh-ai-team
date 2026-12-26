import { EventEmitter } from 'node:events'
export function createBus() {
  const bus = new EventEmitter()
  bus.setMaxListeners(0)
  function subscribe(res, query) {
    res.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-cache','x-accel-buffering':'no'})
    res.write(': ready\n\n')
    const ping=setInterval(()=>res.write(': ping\n\n'),15000)
    const send=e=>{
      if(['roomId','channelId'].every(k=>!query.get(k)||query.get(k)===e[k]))
        res.write('data: '+JSON.stringify(e)+'\n\n')
    }
    bus.on('event',send)
    res.on('close',()=>{clearInterval(ping);bus.off('event',send)})
  }
  return {subscribe,emit:e=>bus.emit('event',e)}
}
