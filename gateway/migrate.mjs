import fs from 'node:fs'
import path from 'node:path'
import { defaultEmployeeSeed } from './employees.mjs'
import { createBridgeStore } from './bridge-history.mjs'
import { meta, transaction, saveDocument, saveDm } from './db.mjs'

export function migrate(db, root, groupDir = path.join(root,'employee-center'), warn = console.warn) {
  if (meta(db,'migrated_v1')) return false
  function read(file) {
    if (!fs.existsSync(file)) return {}
    try { return JSON.parse(fs.readFileSync(file,'utf8')) || {} }
    catch { warn('Invalid legacy JSON: ' + path.basename(file)); return {} }
  }
  return transaction(db, () => {
    const employees = read(path.join(groupDir,'employees.json')).employees
    const rows = new Map(defaultEmployeeSeed().map(e => [e.id,e]))
    if (Array.isArray(employees)) for (const e of employees) if (e?.id) rows.set(e.id,{...rows.get(e.id),...e})
    rows.get('ds_intranet').allowPersonalMemory = false
    saveDocument(db,'employees',{employees:[...rows.values()]})
    const legacy = !fs.existsSync(path.join(groupDir,'rooms-index.json'))
    const index = read(path.join(groupDir,legacy?'groups-index.json':'rooms-index.json'))
    const groups = index.groups || index.rooms
    index.groups = Array.isArray(groups) ? groups.filter(g => /^[\w-]+$/.test(g?.id || '')) : []
    saveDocument(db,'rooms-index',index)
    for (const room of index.groups) {
      const data = read(path.join(groupDir,legacy?'groups':'rooms',room.id+'.json'))
      saveDocument(db,room.id,{messages:[],runs:[],...data})
    }
    const codex = read(path.join(root,'codex-bridge','codex-panel-dm.json'))
    saveDm(db,'codex',codex)
    const bridge = path.join(root,'agy-bridge')
    const state = read(path.join(bridge,'relay-state.json'))
    const history = createBridgeStore(bridge)
    const turns = {}
    const bindings = {}
    for (const [anchor,b] of Object.entries(state.bindings || {})) {
      const key = 'dm:'+anchor
      bindings[key] = b
      const records = history.sessionSnapshot(anchor).turns
      const ids = new Set(b.turn_ids || [])
      const raw = (Array.isArray(state.turns)?state.turns:[]).filter(t => t.dsh_session_id === anchor || ids.has(t.turn_id))
      const all = new Map(raw.map(t => [t.turn_id,t]))
      for (const t of records) {
        const old = all.get(t.turn_id)
        all.set(t.turn_id,{...old,...t,user_text:t.user_text || old?.user_text,response:t.response || old?.response,
          timeline:t.timeline?.length?t.timeline:old?.timeline || []})
      }
      turns[key] = [...all.values()]
    }
    saveDm(db,'gemini',{bindings,turns})
    for (const table of ['rooms','messages','sessions'])
      meta(db,table+'_migrated',db.prepare('SELECT count(*) n FROM '+table).get().n)
    meta(db,'migrated_v1',new Date().toISOString())
    return true
  })
}
