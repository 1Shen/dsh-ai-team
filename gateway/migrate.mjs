import fs from 'node:fs'
import path from 'node:path'
import { defaultEmployeeSeed } from './employees.mjs'
import { createBridgeStore } from './bridge-history.mjs'
import { meta, transaction, saveDocument, saveDm } from './db.mjs'

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v)
const isId = v => typeof v === 'string' && /^[\w-]+$/.test(v)

export function migrate(db, root, groupDir = path.join(root, 'employee-center'), warn = console.warn) {
  if (meta(db, 'migrated_v1')) return false
  const note = typeof warn === 'function' ? warn : () => {}
  function read(file) {
    if (!fs.existsSync(file)) return {}
    try {
      const value = JSON.parse(fs.readFileSync(file, 'utf8'))
      return isObj(value) || Array.isArray(value) ? value : {}
    } catch { note('Invalid legacy JSON: ' + path.basename(file)); return {} }
  }
  function fallbackId(prefix, index, seen) {
    let id = prefix + '-' + index
    let n = 0
    while (seen.has(id)) id = prefix + '-' + index + '-' + (++n)
    return id
  }
  function normalizeMessages(raw, roomId) {
    if (raw === undefined) return []
    if (!Array.isArray(raw)) { note('Invalid messages list: ' + roomId); return [] }
    const out = [], seen = new Set()
    for (let i = 0; i < raw.length; i++) {
      const m = raw[i]
      if (!isObj(m)) { note('Invalid message in ' + roomId + ' at ' + i); continue }
      let id = typeof m.id === 'string' && m.id.trim() ? m.id.trim() : ''
      if (!id) id = fallbackId('legacy-msg-' + roomId, i, seen)
      if (seen.has(id)) { note('Duplicate message id in ' + roomId + ': ' + id); continue }
      seen.add(id)
      out.push({ ...m, id })
    }
    return out
  }
  function normalizeRuns(raw, roomId) {
    if (raw === undefined) return []
    const values = Array.isArray(raw) ? raw : (isObj(raw) ? Object.values(raw) : null)
    if (!values) { note('Invalid runs list: ' + roomId); return [] }
    const out = [], seen = new Set()
    for (let i = 0; i < values.length; i++) {
      const r = values[i]
      if (!isObj(r)) continue
      let id = typeof r.id === 'string' && r.id.trim() ? r.id.trim() : ''
      if (!id) id = fallbackId('legacy-run-' + roomId, i, seen)
      if (seen.has(id)) continue
      seen.add(id)
      out.push({ ...r, id })
    }
    return out
  }
  function sanitizeDm(raw, label) {
    const data = isObj(raw) ? raw : {}
    const bindings = isObj(data.bindings) ? data.bindings : {}
    const inputTurns = isObj(data.turns) ? data.turns : {}
    const turns = {}
    for (const [key, list] of Object.entries(inputTurns)) {
      if (!Array.isArray(list)) continue
      turns[key] = []
      const seen = new Set()
      for (let i = 0; i < list.length; i++) {
        const t = list[i]
        if (!isObj(t)) continue
        let id = typeof t.id === 'string' && t.id.trim() ? t.id.trim() : (typeof t.turn_id === 'string' && t.turn_id.trim() ? t.turn_id.trim() : '')
        if (!id) id = fallbackId('legacy-' + label + '-turn', i, seen)
        if (seen.has(id)) continue
        seen.add(id)
        turns[key].push({ ...t, id })
      }
    }
    const prefs = isObj(data.prefs) ? data.prefs : {}
    return { bindings, turns, prefs }
  }
  try {
    return transaction(db, () => {
      const employeeFile = read(path.join(groupDir, 'employees.json'))
      const rows = new Map(defaultEmployeeSeed().map(e => [e.id, e]))
      const employees = Array.isArray(employeeFile.employees) ? employeeFile.employees : []
      if (employeeFile.employees !== undefined && !Array.isArray(employeeFile.employees)) note('Invalid employees list')
      for (const e of employees) {
        if (!isObj(e) || !isId(e.id)) { note('Invalid employee entry'); continue }
        try { rows.set(e.id, { ...rows.get(e.id), ...e }) } catch { note('Invalid employee entry: ' + e.id) }
      }
      rows.get('ds_intranet').allowPersonalMemory = false
      saveDocument(db, 'employees', { employees: [...rows.values()] })

      const legacy = !fs.existsSync(path.join(groupDir, 'rooms-index.json'))
      const index = read(path.join(groupDir, legacy ? 'groups-index.json' : 'rooms-index.json'))
      const groupsInput = index.groups !== undefined ? index.groups : index.rooms
      const groups = [], groupSeen = new Set()
      for (const g of Array.isArray(groupsInput) ? groupsInput : []) {
        if (!isObj(g) || !isId(g.id) || groupSeen.has(g.id)) { if (g && typeof g === 'object' && g.id) note('Skipped invalid/duplicate group id: ' + g.id); continue }
        groupSeen.add(g.id)
        const copy = { ...g }
        if (!isObj(copy.memberSessions)) copy.memberSessions = {}
        if (!isObj(copy.promptStates)) copy.promptStates = {}
        groups.push(copy)
      }
      if (groupsInput !== undefined && !Array.isArray(groupsInput)) note('Invalid room index')
      index.groups = groups
      saveDocument(db, 'rooms-index', index)
      for (const room of groups) {
        const file = path.join(groupDir, legacy ? 'groups' : 'rooms', room.id + '.json')
        let data = {}
        try { data = read(file) } catch { data = {} }
        try {
          const messages = normalizeMessages(isObj(data) ? data.messages : undefined, room.id)
          const runs = normalizeRuns(isObj(data) ? data.runs : undefined, room.id)
          saveDocument(db, room.id, { ...(isObj(data) ? data : {}), messages, runs })
        } catch (err) { note('Skipped room ' + room.id + ': ' + (err?.message || err)) }
      }

      const codex = read(path.join(root, 'codex-bridge', 'codex-panel-dm.json'))
      try { saveDm(db, 'codex', sanitizeDm(codex, 'codex')) } catch (err) { note('Codex DM migration skipped: ' + (err?.message || err)) }

      const bridge = path.join(root, 'agy-bridge')
      const state = read(path.join(bridge, 'relay-state.json'))
      const history = (() => { try { return createBridgeStore(bridge) } catch (err) { note('Gemini bridge migration skipped: ' + (err?.message || err)); return null } })()
      const turns = {}, bindings = {}
      const stateBindings = isObj(state.bindings) ? state.bindings : {}
      const stateTurns = Array.isArray(state.turns) ? state.turns : []
      for (const [anchor, b] of Object.entries(stateBindings)) {
        if (typeof anchor !== 'string' || !anchor || !isObj(b)) continue
        const key = 'dm:' + anchor
        try {
          bindings[key] = b
          const records = history ? (history.sessionSnapshot(anchor).turns || []) : []
          const ids = new Set(Array.isArray(b.turn_ids) ? b.turn_ids : [])
          const raw = stateTurns.filter(t => isObj(t) && (t.dsh_session_id === anchor || ids.has(t.turn_id)))
          const all = new Map(raw.filter(t => t.turn_id).map(t => [t.turn_id, t]))
          for (const t of records) {
            if (!isObj(t) || !t.turn_id) continue
            const old = all.get(t.turn_id)
            all.set(t.turn_id, { ...old, ...t, user_text: t.user_text || old?.user_text, response: t.response || old?.response,
              timeline: t.timeline?.length ? t.timeline : old?.timeline || [] })
          }
          turns[key] = [...all.values()]
        } catch (err) { note('Skipped Gemini binding ' + anchor + ': ' + (err?.message || err)) }
      }
      try { saveDm(db, 'gemini', { bindings, turns }) } catch (err) { note('Gemini DM migration skipped: ' + (err?.message || err)) }

      for (const table of ['rooms', 'messages', 'sessions'])
        meta(db, table + '_migrated', db.prepare('SELECT count(*) n FROM ' + table).get().n)
      meta(db, 'migrated_v1', new Date().toISOString())
      return true
    })
  } catch (err) {
    note('Legacy migration aborted: ' + (err?.message || err))
    return false
  }
}
