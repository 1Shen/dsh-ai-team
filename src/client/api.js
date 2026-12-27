import React from 'react'
const h = React.createElement
const useState = React.useState
const useEffect = React.useEffect
const useRef = React.useRef
import { BINDINGS_SUMMARY_URL, DEFAULT_MODEL, DEFAULT_VIEW_MODE, EMPLOYEES, FILL_DRAFT_RETRY_MS, FILL_DRAFT_TIMEOUT_MS, GROUP_ACTIVE_MODEL_PROVIDERS, GROUP_CITED_MAX, GROUP_DEFAULT_INTRANET_KEYWORDS, GROUP_POLL_MS, GROUP_SNAPSHOT_URL, HANDOFF_GEMINI_HEADER, LS_COLLAPSED, LS_LAST_EMPLOYEE, LS_MODEL, LS_NATIVE_WORKSPACE_VIEW, LS_ROOM_MODES, LS_SESSIONS_VIEW, MODEL_OPTIONS, POLL_IDLE_MS, POLL_RUNNING_MS, REMOTE_ACTIVE_STATES, REMOTE_FAILED_STATES, REMOTE_FOLD_CHARS, REMOTE_FOLD_LINES, REMOTE_HEALTH_URL, REMOTE_POLL_ACTIVE_MS, REMOTE_POLL_BACKGROUND_MS, REMOTE_POLL_IDLE_MS, REMOTE_SNAPSHOT_URL, ROOMS_SNAPSHOT_URL, SUMMARY_FRESH_MS, SUMMARY_POLL_MS } from './i18n.js'
import { GroupWorkspace } from './group.js'

export const EcDraftStore = (function () {
  const entries = new Map()
  let loaded = false
  let timer
  function load() {
    if (loaded) return
    loaded = true
    try {
      for (const [key, value] of JSON.parse(localStorage.getItem('ec.drafts.v1') || '[]').slice(-40)) {
        if (typeof value === 'string') entries.set(key, value.slice(0, 20000))
      }
    } catch {}
  }
  function save(key, value) {
    load()
    entries.delete(key)
    if (value) entries.set(key, value.slice(0, 20000))
    if (entries.size > 40) entries.delete(entries.keys().next().value)
    clearTimeout(timer)
    timer = setTimeout(function () {
      try { localStorage.setItem('ec.drafts.v1', JSON.stringify(Array.from(entries))) } catch {}
    }, 300)
  }
  return function (mode) {
    const key = id => id + '::' + mode
    return {
      get(id) { load(); return entries.get(key(id)) || '' },
      set(id, value) { if (id) save(key(id), value) },
      delete(id) { if (id) save(key(id), '') },
    }
  }
})()
export const groupDrafts = EcDraftStore('group')

export function pad2(n) { return n < 10 ? '0' + n : String(n) }

export function asDate(value) {
  if (value === null || value === undefined || value === '') return null
  const d = typeof value === 'number' ? new Date(value) : new Date(String(value))
  return isNaN(d.getTime()) ? null : d
}

export function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() }

export function fmtClock(value) {
  const d = asDate(value)
  if (!d) return ''
  return pad2(d.getHours()) + ':' + pad2(d.getMinutes())
}

export function fmtRowTime(value) {
  const d = asDate(value)
  if (!d) return ''
  const now = new Date()
  const diff = Math.round((startOfDay(now) - startOfDay(d)) / 86400000)
  if (diff === 0) return fmtClock(d)
  if (diff === 1) return '昨天'
  if (d.getFullYear() === now.getFullYear()) return (d.getMonth() + 1) + '月' + d.getDate() + '日'
  return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate()
}

export function fmtTime(value) {
  const d = asDate(value)
  if (!d) return ''
  const now = new Date()
  const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()
  try {
    if (sameDay) return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
    return d.toLocaleString(undefined, { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
  } catch (e) {
    return sameDay ? d.toTimeString().slice(0, 8) : d.toLocaleString()
  }
}

export function dayKeyOf(value) {
  const d = asDate(value)
  if (!d) return ''
  return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate()
}

export function dayLabelOf(value, t) {
  const d = asDate(value)
  if (!d) return ''
  const now = new Date()
  const diff = Math.round((startOfDay(now) - startOfDay(d)) / 86400000)
  if (diff === 0) return t('today')
  if (diff === 1) return t('yesterday')
  if (d.getFullYear() === now.getFullYear()) return (d.getMonth() + 1) + '月' + d.getDate() + '日'
  return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日'
}

export function fmtSecs(sec) {
  if (!Number.isFinite(sec) || sec < 0) return ''
  if (sec < 60) {
    const r = Math.round(sec * 10) / 10
    return (r % 1 === 0 ? r.toFixed(0) : r.toFixed(1)) + 's'
  }
  const total = Math.round(sec)
  const m = Math.floor(total / 60)
  const s = total % 60
  return m + 'm ' + pad2(s) + 's'
}

export function fmtDuration(ms) {
  if (!Number.isFinite(ms) || ms < 0) return ''
  return fmtSecs(ms / 1000)
}

export function fmtNumber(n) {
  if (!Number.isFinite(n)) return '0'
  try { return n.toLocaleString() } catch (e) { return String(n) }
}

export function shortId(id, n) {
  const s = String(id || '')
  return s.length > n ? s.slice(0, n) : s
}

export function modelLabel(id) {
  const s = String(id || '')
  if (!s) return ''
  const m = /^(?:gemini-)?4-neon-(low|medium|high|xhigh)$/.exec(s)
  if (m) return 'Gemini 4 Neon (' + m[1].charAt(0).toUpperCase() + m[1].slice(1) + ')'
  return s
}

export function modelDisplay(id) {
  const s = String(id || '')
  if (!s) return ''
  for (let i = 0; i < MODEL_OPTIONS.length; i++) {
    if (MODEL_OPTIONS[i].id === s) return MODEL_OPTIONS[i].label
  }
  return modelLabel(s)
}

export function baseName(p) {
  if (!p) return ''
  const parts = String(p).replace(/[\\/]+$/, '').split(/[\\/]/)
  return parts[parts.length - 1] || String(p)
}

export function normalizePath(p) {
  return String(p || '').trim().replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase()
}

export function oneLine(s) { return String(s || '').replace(/\s+/g, ' ').trim() }

// ---- v8 rooms: stable native room id (must match group-store deriveRoomId) ----
export function sha256Hex(input) {
  const s = String(input === null || input === undefined ? '' : input)
  const bytes = []
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i)
    if (c < 0x80) bytes.push(c)
    else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f))
    else bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f))
  }
  const bitLen = bytes.length * 8
  bytes.push(0x80)
  while (bytes.length % 64 !== 56) bytes.push(0)
  const hi = Math.floor(bitLen / 0x100000000)
  const lo = bitLen >>> 0
  bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255,
    (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255)
  const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]
  const rotr = function (x, n) { return (x >>> n) | (x << (32 - n)) }
  const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]
  for (let off = 0; off < bytes.length; off += 64) {
    const w = new Array(64)
    for (let i = 0; i < 16; i++) w[i] = ((bytes[off + i * 4] << 24) | (bytes[off + i * 4 + 1] << 16) | (bytes[off + i * 4 + 2] << 8) | bytes[off + i * 4 + 3]) >>> 0
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0
    }
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7]
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)
      const ch = (e & f) ^ ((~e) & g)
      const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const t2 = (S0 + maj) >>> 0
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0
  }
  return H.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8) }).join('')
}

export function roomIdForAnchor(anchorSessionId) {
  const s = String(anchorSessionId || '')
  return s ? 'r-' + sha256Hex(s).slice(0, 12) : ''
}

export function normalizeRoomMode(mode) {
  const s = mode === 'dm:intranet' ? 'dm:ds_intranet' : String(mode || '')
  return /^(?:group|dm:(?:deepseek|gemini|ds_intranet|codex))$/.test(s) ? s : ''
}
export function roomModeToEmployee(mode) {
  const m = normalizeRoomMode(mode)
  return m.indexOf('dm:') === 0 ? m.slice(3) : ''
}
export function roomModeFromState(groupMode, employee) {
  return groupMode ? 'group' : ('dm:' + (employee === 'gemini' || employee === 'ds_intranet' || employee === 'codex' ? employee : 'deepseek'))
}
export function readRoomModes() {
  try {
    const raw = readLocal(LS_ROOM_MODES)
    const v = raw ? JSON.parse(raw) : {}
    if (!v || typeof v !== 'object' || Array.isArray(v)) return {}
    const out = {}
    Object.keys(v).forEach(function (k) { const m = normalizeRoomMode(v[k]); if (m) out[k] = m })
    return out
  } catch (e) { return {} }
}
export function writeRoomMode(roomId, mode) {
  if (!roomId) return
  const m = normalizeRoomMode(mode)
  if (!m) return
  const map = readRoomModes()
  if (map[roomId] === m) return
  map[roomId] = m
  try { writeLocal(LS_ROOM_MODES, JSON.stringify(map)) } catch (e) { /* ignore */ }
}

// One excerpt rule for both the snapshot fallback and the batch summary:
// collapse whitespace, trim, cap at 80 chars (same as Host excerptText).
export function excerptOf(value) {
  return String(value === null || value === undefined ? '' : value).replace(/\s+/g, ' ').trim().slice(0, 80)
}

// Clipboard handoff payload: whitespace-only text counts as "nothing read".
export function nonBlankClipboardText(value) {
  return typeof value === 'string' && value.trim() ? value : ''
}

export function employeeById(id) {
  if (id === 'intranet') id = 'ds_intranet'
  for (let i = 0; i < EMPLOYEES.length; i++) if (EMPLOYEES[i].id === id) return EMPLOYEES[i]
  return null
}

// ---- v2 pure helpers: workspace tree, view prefs, handoff text ----
export function normalizeGroupBy(value) {
  return value === 'workspace-tree' || value === 'workspace' || value === 'flat' ? value : ''
}

// The native store persists a plain JSON string, but old/other builds may
// wrap or double-encode it. Unwrap defensively and only accept the 3 modes.
export function parseStoredGroupBy(raw) {
  function walkValue(value, depth) {
    if (depth > 5) return ''
    if (typeof value === 'string') {
      const s = value.trim()
      if (!s) return ''
      try { return walkValue(JSON.parse(s), depth + 1) } catch (e) { return '' }
    }
    if (!value || typeof value !== 'object') return ''
    const direct = normalizeGroupBy(value.groupBy)
    if (direct) return direct
    const keys = ['state', 'value', 'data', 'payload', 'snapshot', 'view', 'prefs', 'settings']
    for (let i = 0; i < keys.length; i++) {
      if (Object.prototype.hasOwnProperty.call(value, keys[i])) {
        const got = walkValue(value[keys[i]], depth + 1)
        if (got) return got
      }
    }
    return ''
  }
  return walkValue(raw, 0)
}

export function parseSessionViewPrefs(raw) {
  let value = raw
  for (let i = 0; i < 3 && typeof value === 'string'; i++) {
    try { value = JSON.parse(value) } catch (e) { return { groupBy: '', collapsed: {} } }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { groupBy: '', collapsed: {} }
  const groupBy = normalizeGroupBy(value.groupBy)
  const collapsed = {}
  if (value.collapsed && typeof value.collapsed === 'object' && !Array.isArray(value.collapsed)) {
    Object.keys(value.collapsed).forEach(function (k) { if (value.collapsed[k] === true) collapsed[k] = true })
  }
  return { groupBy: groupBy, collapsed: collapsed }
}

// Own key wins once it has a valid mode; otherwise seed from the native
// store (read-only); otherwise the directory tree.
export function readInitialSessionView() {
  const own = parseSessionViewPrefs(readLocal(LS_SESSIONS_VIEW))
  let groupBy = own.groupBy
  if (!groupBy) groupBy = parseStoredGroupBy(readLocal(LS_NATIVE_WORKSPACE_VIEW))
  if (!groupBy) groupBy = DEFAULT_VIEW_MODE
  return { groupBy: groupBy, collapsed: own.collapsed }
}

export function writeSessionViewPrefs(prefs) {
  const groupBy = normalizeGroupBy(prefs && prefs.groupBy) || DEFAULT_VIEW_MODE
  const collapsed = {}
  if (prefs && prefs.collapsed && typeof prefs.collapsed === 'object') {
    Object.keys(prefs.collapsed).forEach(function (k) { if (prefs.collapsed[k] === true) collapsed[k] = true })
  }
  writeLocal(LS_SESSIONS_VIEW, JSON.stringify({ groupBy: groupBy, collapsed: collapsed }))
}

export function readStoredEmployee() {
  const v = readLocal(LS_LAST_EMPLOYEE)
  return v === 'gemini' || v === 'deepseek' || v === 'ds_intranet' || v === 'codex' ? v : 'deepseek'
}

// Exact copy of the native workspace tree rule (dsh-client-ui-workspace
// tree.ts folderPath / owningParentFolder): Windows drive/UNC paths turn
// backslashes into slashes and drop trailing slashes; POSIX backslashes are
// literal characters. Matching is case-sensitive, strict-prefix, longest parent.
export function folderPathOf(path) {
  const p = String(path === null || path === undefined ? '' : path)
  const windows = /^[A-Za-z]:[/\\]/.test(p) || p.indexOf('\\\\') === 0
  return (windows ? p.replace(/\\/g, '/') : p).replace(/\/+$/, '')
}

export function owningParentFolderOf(path, parents) {
  const child = folderPathOf(path)
  let owner
  let length = -1
  const list = Array.isArray(parents) ? parents : []
  for (let i = 0; i < list.length; i++) {
    const root = folderPathOf(list[i])
    if (root.length > length && child !== root && child.indexOf(root + '/') === 0) {
      owner = list[i]
      length = root.length
    }
  }
  return owner
}

export function currentMainViewSessionId(sessionsState) {
  if (!sessionsState || !sessionsState.byId) return ''
  const ids = Array.isArray(sessionsState.ids) ? sessionsState.ids : Object.keys(sessionsState.byId)
  for (let i = 0; i < ids.length; i++) {
    const s = sessionsState.byId[ids[i]]
    if (s && s.retainedBy && s.retainedBy.mainView > 0) return s.id
  }
  return ''
}

// Visible session rows: hide subagent/side origins, archived sessions and
// blank drafts, except a blank session explicitly kept (current selection /
// the main-view session while initializing the default selection).
export function filterVisibleSessions(sessionsState, workspaces, keepIds) {
  const st = sessionsState
  if (!st || !st.byId) return []
  const keep = new Set()
  if (Array.isArray(keepIds)) {
    for (let i = 0; i < keepIds.length; i++) if (keepIds[i]) keep.add(keepIds[i])
  } else if (typeof keepIds === 'string' && keepIds) {
    keep.add(keepIds)
  }
  const archived = new Set(workspaces && Array.isArray(workspaces.archivedSessionIds) ? workspaces.archivedSessionIds : [])
  const ids = Array.isArray(st.ids) ? st.ids : Object.keys(st.byId)
  const out = []
  for (let i = 0; i < ids.length; i++) {
    const s = st.byId[ids[i]]
    if (!s) continue
    if (s.origin === 'subagent' || s.origin === 'side') continue
    if (s.blank && !keep.has(s.id)) continue
    if (archived.has(s.id)) continue
    out.push(s)
  }
  return out
}

// pinnedSessionIds order first, then updatedAt descending (id as a stable
// tie-breaker so identical timestamps do not depend on input order).
export function sortSessionRows(rows, pinnedIds) {
  const list = Array.isArray(rows) ? rows.slice() : []
  const pins = Array.isArray(pinnedIds) ? pinnedIds : []
  const rank = new Map()
  for (let i = 0; i < pins.length; i++) if (!rank.has(pins[i])) rank.set(pins[i], i)
  list.sort(function (a, b) {
    const idA = a && a.session ? a.session.id : ''
    const idB = b && b.session ? b.session.id : ''
    const ra = rank.has(idA) ? rank.get(idA) : Infinity
    const rb = rank.has(idB) ? rank.get(idB) : Infinity
    if (ra !== rb) return ra < rb ? -1 : 1
    const ua = a && a.session ? (Number(a.session.updatedAt) || 0) : 0
    const ub = b && b.session ? (Number(b.session.updatedAt) || 0) : 0
    if (ua !== ub) return ub - ua
    return String(idA).localeCompare(String(idB))
  })
  return list
}

// Build the session list data for the three view modes. Returns
// { mode, sections, flat }: sections for workspace-tree / workspace (with
// a trailing ungrouped section when needed), flat for flat.
export function buildWorkspaceTree(mode, workspaces, rows, pinnedIds, collapsed, t, extraRows) {
  const viewMode = normalizeGroupBy(mode) || DEFAULT_VIEW_MODE
  const rowList = Array.isArray(rows) ? rows : []
  const extraList = Array.isArray(extraRows) ? extraRows : []
  if (viewMode === 'flat') return { mode: viewMode, sections: [], flat: sortSessionRows(rowList.concat(extraList), pinnedIds) }
  const items = workspaces && Array.isArray(workspaces.items) ? workspaces.items.slice() : []
  const rowById = new Map()
  for (let i = 0; i < rowList.length; i++) {
    const r = rowList[i]
    if (r && r.session) rowById.set(r.session.id, r)
  }
  for (let i = 0; i < extraList.length; i++) {
    const r = extraList[i]
    if (r && r.session) rowById.set(r.session.id, r)
  }
  const assigned = new Set()
  const nodes = []
  const byWorkspaceId = new Map()
  const nodeByPath = new Map()
  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    if (!item || !item.workspaceId) continue
    const own = []
    const ids = Array.isArray(item.sessionIds) ? item.sessionIds : []
    for (let j = 0; j < ids.length; j++) {
      const sid = ids[j]
      if (assigned.has(sid)) continue
      const row = rowById.get(sid)
      if (!row) continue
      assigned.add(sid)
      own.push(row)
    }
    const itemPath = normalizePath(item.path)
    if (itemPath) {
      for (let j = 0; j < extraList.length; j++) {
        const er = extraList[j]
        if (!er || !er.session || assigned.has(er.session.id)) continue
        if (normalizePath(er.session.cwd) === itemPath) {
          assigned.add(er.session.id)
          own.push(er)
        }
      }
    }
    const ownSorted = sortSessionRows(own, pinnedIds)
    const node = {
      key: 'ws-' + item.workspaceId,
      type: 'workspace',
      workspaceId: item.workspaceId,
      path: String(item.path || ''),
      title: item.title || baseName(item.path) || String(item.path || ''),
      rows: ownSorted,
      children: [],
      collapsed: !!(collapsed && collapsed[item.workspaceId]),
      ownCount: ownSorted.length,
      count: 0,
      running: ownSorted.some(function (r) { return r && (typeof r.employeeRunning === 'boolean' ? r.employeeRunning : r.running) }),
    }
    nodes.push(node)
    byWorkspaceId.set(item.workspaceId, node)
    if (item.path && !nodeByPath.has(item.path)) nodeByPath.set(item.path, node)
  }
  const allPaths = items.map(function (it) { return it && it.path }).filter(function (p) { return typeof p === 'string' && p.length > 0 })
  const roots = []
  if (viewMode === 'workspace-tree') {
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      const node = byWorkspaceId.get(item && item.workspaceId)
      if (!node) continue
      const parentPath = owningParentFolderOf(item.path, allPaths)
      const parentNode = parentPath ? (nodeByPath.get(parentPath) || null) : null
      if (parentNode && parentNode !== node) parentNode.children.push(node)
      else roots.push(node)
    }
  }
  const finish = function (node) {
    let count = node.ownCount
    for (let i = 0; i < node.children.length; i++) {
      finish(node.children[i])
      count += node.children[i].count
      if (node.children[i].running) node.running = true
    }
    node.count = count
  }
  if (viewMode === 'workspace-tree') roots.forEach(finish)
  else nodes.forEach(finish)
  const ungrouped = []
  const allRows = rowList.concat(extraList)
  for (let i = 0; i < allRows.length; i++) {
    const r = allRows[i]
    if (r && r.session && !assigned.has(r.session.id)) ungrouped.push(r)
  }
  const ungroupedSorted = sortSessionRows(ungrouped, pinnedIds)
  const sections = viewMode === 'workspace-tree' ? roots.slice() : nodes.slice()
  if (ungroupedSorted.length) {
    sections.push({
      key: 'ungrouped',
      type: 'ungrouped',
      workspaceId: '',
      path: '',
      title: t('ungrouped'),
      rows: ungroupedSorted,
      children: [],
      collapsed: false,
      ownCount: ungroupedSorted.length,
      count: ungroupedSorted.length,
      running: ungroupedSorted.some(function (r) { return r && (typeof r.employeeRunning === 'boolean' ? r.employeeRunning : r.running) }),
    })
  }
  return { mode: viewMode, sections: sections, flat: [] }
}

// Workspace ids on the selected session's branch: its direct workspace plus
// every owning ancestor (for auto-expand when the selection changes).
// Returns null when the session is not (yet) found in any workspace; the
// caller must not mark the selection as handled in that case, because the
// workspace list may arrive later.
export function workspaceBranchIdsForSession(selectedId, workspaces) {
  if (!selectedId || !workspaces || !Array.isArray(workspaces.items) || !workspaces.items.length) return null
  const items = workspaces.items
  let direct = null
  for (let i = 0; i < items.length; i++) {
    const it = items[i]
    if (it && Array.isArray(it.sessionIds) && it.sessionIds.indexOf(selectedId) !== -1) { direct = it; break }
  }
  if (!direct || !direct.workspaceId) return null
  const allPaths = items.map(function (it) { return it && it.path }).filter(function (p) { return typeof p === 'string' && p.length > 0 })
  const branchIds = [direct.workspaceId]
  let cur = direct
  const guard = new Set()
  while (cur && cur.workspaceId && !guard.has(cur.workspaceId)) {
    guard.add(cur.workspaceId)
    const parentPath = owningParentFolderOf(cur.path, allPaths)
    if (!parentPath) break
    let parent = null
    for (let i = 0; i < items.length; i++) if (items[i] && items[i].path === parentPath) { parent = items[i]; break }
    if (!parent || parent.workspaceId === cur.workspaceId) break
    branchIds.push(parent.workspaceId)
    cur = parent
  }
  return branchIds
}

export function handoffTextFromGemini(reply) {
  const body = String(reply === null || reply === undefined ? '' : reply).replace(/\s+$/, '')
  if (!body.trim()) return ''
  return HANDOFF_GEMINI_HEADER + '\n\n' + body
}

export function mergeDraftText(existing, incoming) {
  const inc = String(incoming === null || incoming === undefined ? '' : incoming)
  if (!inc) return String(existing || '')
  const prev = String(existing || '')
  if (!prev.trim()) return inc
  return prev.replace(/\s+$/, '') + '\n\n' + inc
}

export function readNativeDraft(input) {
  try {
    const state = input && input.state
    if (state && typeof state.getSnapshot === 'function') {
      const snap = state.getSnapshot()
      if (snap && typeof snap.draft === 'string') return snap.draft
    }
  } catch (e) { /* unreadable draft: treat as empty */ }
  return ''
}

// Fill (or append to) the native DeepSeek composer draft. Never sends.
// Resolves { status: 'filled'|'merged'|'aborted'|'timeout', draft?, unchanged? }.
// Retries until the embedded host has retained the session (up to ~5s); an
// optional AbortSignal cancels before/after every wait and before setDraft.
export function fillDeepSeekDraftWith(resolveSessions, sessionId, text, signal, timing) {
  const retryMs = timing && Number.isFinite(timing.retryMs) ? timing.retryMs : FILL_DRAFT_RETRY_MS
  const timeoutMs = timing && Number.isFinite(timing.timeoutMs) ? timing.timeoutMs : FILL_DRAFT_TIMEOUT_MS
  const isAborted = function () { return !!(signal && signal.aborted) }
  const wait = function (ms) { return new Promise(function (resolve) { setTimeout(resolve, ms) }) }
  return new Promise(function (resolve) {
    if (!sessionId || typeof text !== 'string' || !text) { resolve({ status: 'aborted', reason: 'invalid' }); return }
    if (isAborted()) { resolve({ status: 'aborted' }); return }
    const deadline = Date.now() + timeoutMs
    let settled = false
    const finish = function (result) {
      if (settled) return
      settled = true
      resolve(result)
    }
    const attempt = async function () {
      if (isAborted()) { finish({ status: 'aborted' }); return }
      try {
        const svc = typeof resolveSessions === 'function' ? resolveSessions() : null
        if (svc && typeof svc.scope === 'function') {
          const scope = svc.scope(sessionId)
          const conv = scope && typeof scope.get === 'function' ? scope.get('conversation') : (scope ? scope.conversation : null)
          const input = conv && conv.input && typeof conv.input.for === 'function' ? conv.input.for(scope) : null
          if (input && typeof input.setDraft === 'function') {
            if (isAborted()) { finish({ status: 'aborted' }); return }
            const existing = readNativeDraft(input)
            if (existing.trim()) {
              // Keep the user's draft: append with a blank line instead of
              // overwriting. Already contained -> focus only, no duplicate.
              if (existing.indexOf(text) !== -1) {
                try { if (typeof input.focus === 'function') input.focus() } catch (e) { /* best effort */ }
                finish({ status: 'merged', draft: existing, unchanged: true })
                return
              }
              const merged = existing.replace(/\s+$/, '') + '\n\n' + text
              input.setDraft(merged)
              try { if (typeof input.focus === 'function') input.focus() } catch (e) { /* best effort */ }
              finish({ status: 'merged', draft: merged })
              return
            }
            input.setDraft(text)
            try { if (typeof input.focus === 'function') input.focus() } catch (e) { /* best effort */ }
            finish({ status: 'filled', draft: text })
            return
          }
        }
      } catch (e) { /* scope/input not ready yet: retry */ }
      if (isAborted()) { finish({ status: 'aborted' }); return }
      if (Date.now() >= deadline) { finish({ status: 'timeout' }); return }
      await wait(retryMs)
      if (isAborted()) { finish({ status: 'aborted' }); return }
      return attempt()
    }
    attempt().catch(function () { finish({ status: 'timeout' }) })
  })
}

// ---- v2.1 pure helpers: 「出差 DS」 remote status / polling / rows / text ----
// Polling cadence for the LOCAL /dsh-relay/api/snapshot cache. Only local
// same-origin requests; the backend does its own public-network throttling.
// Returns milliseconds, or null when no timer should be scheduled.
export function remotePollDelay(employee, activeCount, available) {
  if (!available) return null
  const active = (Number(activeCount) || 0) > 0
  if (employee === 'ds_intranet') return active ? REMOTE_POLL_ACTIVE_MS : REMOTE_POLL_IDLE_MS
  return active ? REMOTE_POLL_BACKGROUND_MS : null
}

export function remoteLastTask(snapshot) {
  const tasks = snapshot && Array.isArray(snapshot.tasks) ? snapshot.tasks : []
  return tasks.length ? tasks[tasks.length - 1] : null
}

export function remoteStateKey(state) {
  switch (state) {
    case 'pending': return 'remoteStatePending'
    case 'queued': return 'remoteStateQueued'
    case 'approved': return 'remoteStateApproved'
    case 'running': return 'remoteStateRunning'
    case 'uploading': return 'remoteStateUploading'
    case 'downloading': return 'remoteStateDownloading'
    case 'completed': return 'remoteStateCompleted'
    case 'failed': return 'remoteStateFailed'
    case 'denied': return 'remoteStateDenied'
    case 'expired': return 'remoteStateExpired'
    case 'cancelled': return 'remoteStateCancelled'
    default: return 'remoteStateUnknown'
  }
}

export function remoteTypeKey(type) {
  switch (type) {
    case 'task': return 'remoteTypeTask'
    case 'pull': return 'remoteTypePull'
    case 'push': return 'remoteTypePush'
    case 'secret': return 'remoteTypeSecret'
    default: return 'remoteTypeOther'
  }
}

// Left rail status dot priority for the third employee:
// unconfigured/hidden => gray; pending > active > recent failure > online
// idle (green) > offline/unknown/unchecked (gray). "Recent failure" = the
// last task of the current session is failed/denied/expired.
export function aggregateRemote(health, snapshot) {
  if (!health || health.available !== true) return { level: 'offline', key: 'remoteStatusUnchecked' }
  if (health.configured === false) return { level: 'offline', key: 'remoteStatusUnconfigured' }
  const pending = snapshot && Array.isArray(snapshot.pending) ? snapshot.pending : []
  if (pending.length > 0) return { level: 'warn', key: 'remoteStatusPending' }
  const active = !!(snapshot && Number(snapshot.active_count) > 0)
  if (active) return { level: 'busy', key: 'remoteStatusActive' }
  const last = remoteLastTask(snapshot)
  if (last && REMOTE_FAILED_STATES.indexOf(last.state) !== -1) return { level: 'error', key: 'remoteStatusFailed' }
  const conn = snapshot && snapshot.connectivity ? snapshot.connectivity.state : ''
  if (conn === 'online') return { level: 'ok', key: 'remoteStatusOnline' }
  if (conn === 'offline') return { level: 'offline', key: 'remoteStatusOffline' }
  return { level: 'offline', key: snapshot ? 'remoteStatusUnknown' : 'remoteStatusUnchecked' }
}

export function remoteSnippet(value, n) {
  const text = oneLine(value)
  const max = n || 48
  return text.length > max ? text.slice(0, max - 1) + '…' : text
}

export function remoteRowBusy(snapshot, sessionId) {
  if (!snapshot) return false
  // Per-session busy only: never use the global active_count (it includes
  // other local sessions and ownerless pull/push/secret requests), and do
  // not only look at the last task: an earlier pending/active task still
  // means this session has remote work in flight.
  const tasks = Array.isArray(snapshot.tasks) ? snapshot.tasks : []
  if (tasks.some(function (t) { return t && REMOTE_ACTIVE_STATES.indexOf(t.state) !== -1 })) return true
  const pending = Array.isArray(snapshot.pending) ? snapshot.pending : []
  return !!(sessionId && pending.some(function (p) { return p && p.caller_session_id === sessionId }))
}

export function remoteTaskTimeMs(task) {
  const ms = task && task.created_at ? Date.parse(task.created_at) : NaN
  return Number.isFinite(ms) ? ms : 0
}

// Merge task-like objects by id; callers give existing tasks, new records
// (oldest -> newest by created_at) and pending task items (authoritative
// pending overwrites matching ids). Output is ordered oldest -> newest.
export function mergeRemoteTaskLists(prevTasks, recordTasks, pendingTasks) {
  const byId = new Map()
  const seqById = new Map()
  let seq = 0
  const add = function (task, overwrite) {
    if (!task || typeof task !== 'object') return
    const id = typeof task.id === 'string' && task.id ? task.id : ''
    if (!id) return
    if (!byId.has(id)) {
      byId.set(id, Object.assign({}, task))
      seqById.set(id, seq++)
    } else if (overwrite) {
      byId.set(id, Object.assign({}, byId.get(id), task))
    }
  }
  ;(Array.isArray(prevTasks) ? prevTasks : []).forEach(function (t) { add(t, false) })
  const records = (Array.isArray(recordTasks) ? recordTasks : []).slice().sort(function (a, b) {
    const ta = remoteTaskTimeMs(a)
    const tb = remoteTaskTimeMs(b)
    if (ta !== tb) return ta - tb
    return String((a && a.id) || '').localeCompare(String((b && b.id) || ''))
  })
  records.forEach(function (r) { add(r, true) })
  const pending = (Array.isArray(pendingTasks) ? pendingTasks : []).slice().sort(function (a, b) {
    return remoteTaskTimeMs(a) - remoteTaskTimeMs(b)
  })
  pending.forEach(function (p) { add(p, true) })
  return Array.from(byId.keys()).map(function (id) {
    return { task: byId.get(id), seq: seqById.get(id) }
  }).sort(function (a, b) {
    const ta = remoteTaskTimeMs(a.task)
    const tb = remoteTaskTimeMs(b.task)
    if (ta !== tb) return ta - tb
    return a.seq - b.seq
  }).map(function (x) { return x.task })
}

export function remoteStaleIdleTasks(tasks) {
  if (!Array.isArray(tasks)) return tasks
  return tasks.map(function (t) {
    if (t && REMOTE_ACTIVE_STATES.indexOf(t.state) !== -1) return Object.assign({}, t, { state: 'unknown' })
    return t
  })
}

// Consume one snapshot for the session list cache. The selected session
// keeps the complete snapshot; every other caller surviving in records
// (type==='task') or global pending gets its own scoped tasks/pending merged
// by id, without being overwritten by the current session's task list.
// active_count===0 is global proof that no non-current cached row is busy,
// so those rows are forced idle and their stale active tasks become unknown
// (never fabricated as completed). Sessions absent from both records and
// pending are never newly invented.
export function mergeRemoteKnown(known, json, currentSid) {
  if (!known || typeof known.get !== 'function' || typeof known.set !== 'function' || !json) return
  const sid = typeof currentSid === 'string' ? currentSid : ''
  if (sid) known.set(sid, { snapshot: json, busy: remoteRowBusy(json, sid) })
  const activeCount = Number(json.active_count) || 0
  const pendingAll = Array.isArray(json.pending) ? json.pending : []
  const pendingByCaller = new Map()
  pendingAll.forEach(function (p) {
    const cid = p && typeof p.caller_session_id === 'string' && p.caller_session_id ? p.caller_session_id : ''
    if (!cid || cid === sid) return
    if (!pendingByCaller.has(cid)) pendingByCaller.set(cid, [])
    pendingByCaller.get(cid).push(p)
  })
  const recordsByCaller = new Map()
  const records = Array.isArray(json.records) ? json.records : []
  records.forEach(function (r) {
    if (!r || r.type !== 'task') return
    const cid = typeof r.caller_session_id === 'string' && r.caller_session_id ? r.caller_session_id : ''
    if (!cid || cid === sid) return
    if (!recordsByCaller.has(cid)) recordsByCaller.set(cid, [])
    recordsByCaller.get(cid).push(r)
  })
  const callers = new Set()
  recordsByCaller.forEach(function (v, k) { callers.add(k) })
  pendingByCaller.forEach(function (v, k) { callers.add(k) })
  callers.forEach(function (caller) {
    const prevEntry = known.get(caller)
    const prevSnap = prevEntry && prevEntry.snapshot ? prevEntry.snapshot : {}
    const prevTasks = Array.isArray(prevSnap.tasks) ? prevSnap.tasks : []
    const callerPending = pendingByCaller.get(caller) || []
    const pendingTasks = callerPending.filter(function (p) { return p && p.type === 'task' })
    let mergedTasks = mergeRemoteTaskLists(prevTasks, recordsByCaller.get(caller) || [], pendingTasks)
    let busy
    if (activeCount === 0) {
      // Global idle: never leave another cached session spinning, and avoid
      // a stale "running" summary when no newer record resolved that task.
      mergedTasks = remoteStaleIdleTasks(mergedTasks)
      busy = false
    } else {
      busy = null
    }
    const nextSnap = Object.assign({}, prevSnap, {
      tasks: mergedTasks,
      pending: callerPending,
      active_count: activeCount,
    })
    if (json.connectivity && typeof json.connectivity === 'object') nextSnap.connectivity = json.connectivity
    if (busy === null) busy = remoteRowBusy(nextSnap, caller)
    known.set(caller, { snapshot: nextSnap, busy: busy })
  })
  if (activeCount === 0) {
    known.forEach(function (entry, key) {
      if (key === sid || callers.has(key) || !entry) return
      const prevSnap = entry.snapshot || {}
      const prevTasks = Array.isArray(prevSnap.tasks) ? prevSnap.tasks : []
      const nextTasks = remoteStaleIdleTasks(prevTasks)
      const changed = nextTasks.some(function (t, i) { return t !== prevTasks[i] })
      known.set(key, {
        snapshot: changed ? Object.assign({}, prevSnap, { tasks: nextTasks }) : prevSnap,
        busy: false,
      })
    })
  }
}

// One-line summary for the session list when the selected employee is
// 「出差 DS」. Uses only whitelisted task/pending fields.
export function remoteRowSummary(snapshot, sessionId, t) {
  if (!snapshot) return t('remoteNoTasks')
  const tasks = Array.isArray(snapshot.tasks) ? snapshot.tasks : []
  const pending = Array.isArray(snapshot.pending) ? snapshot.pending : []
  const matchingPending = pending.filter(function (p) { return p && p.caller_session_id === sessionId })
  const last = tasks.length ? tasks[tasks.length - 1] : null
  if (last && last.state === 'pending') {
    const text = remoteSnippet(last.title || last.user_text || last.progress || t('remoteTypeTask'), 40)
    return t('remoteSummaryPending', { text: text })
  }
  if (matchingPending.length) {
    const p = matchingPending[0]
    const text = remoteSnippet(p.title || p.user_text || t(remoteTypeKey(p.type)), 40)
    return t('remoteSummaryPending', { text: text })
  }
  if (last) {
    const state = String(last.state || '')
    const base = last.title || last.user_text || t('remoteTypeTask')
    if (state === 'queued') return t('remoteSummaryQueued', { text: remoteSnippet(last.progress || base, 40) })
    if (REMOTE_ACTIVE_STATES.indexOf(state) !== -1) return t('remoteSummaryRunning', { text: remoteSnippet(last.progress || base, 40) })
    if (state === 'completed') return t('remoteSummaryCompleted', { text: remoteSnippet(last.result || base, 40) })
    if (state === 'failed') return t('remoteSummaryFailed', { text: remoteSnippet(last.error || last.progress || base, 40) })
    if (state === 'denied') return t('remoteSummaryDenied', { text: remoteSnippet(last.error || last.progress || base, 40) })
    if (state === 'expired') return t('remoteSummaryExpired', { text: remoteSnippet(last.error || last.progress || base, 40) })
    return t('remoteSummaryUnknown', { text: remoteSnippet(base, 40) })
  }
  if (snapshot.session && snapshot.session.pending_new_session === true) return t('remoteSummaryPendingNew')
  return t('remoteNoTasks')
}

// Remaining whole minutes for a pending item (from expires_in_seconds, else
// expires_at - now); null when no timing information is present.
export function remoteRemainingMinutes(item, now) {
  if (!item) return null
  if (Number.isFinite(item.expires_in_seconds)) return Math.max(0, Math.ceil(item.expires_in_seconds / 60))
  const exp = item.expires_at ? Date.parse(item.expires_at) : NaN
  if (Number.isFinite(exp)) return Math.max(0, Math.ceil((exp - now) / 60000))
  return null
}

// Remaining milliseconds for an in-memory verification code; null when the
// expiry is unknown (never auto-expire a code without an expires_at).
export function remoteCodeRemainingMs(entry, now) {
  if (!entry || !entry.expires_at) return null
  const exp = Date.parse(entry.expires_at)
  if (!Number.isFinite(exp)) return null
  return exp - now
}

export function formatRemoteCountdown(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return h > 0 ? h + ':' + pad2(m) + ':' + pad2(s) : m + ':' + pad2(s)
}

export function remoteNeedsFold(text, maxChars, maxLines) {
  const value = String(text === null || text === undefined ? '' : text)
  const chars = maxChars || REMOTE_FOLD_CHARS
  const lines = maxLines || REMOTE_FOLD_LINES
  if (value.length > chars) return true
  return value.split(/\r?\n/).length > lines
}

export function remoteFoldPreview(text, maxChars, maxLines) {
  const value = String(text === null || text === undefined ? '' : text)
  const chars = maxChars || REMOTE_FOLD_CHARS
  const lines = maxLines || REMOTE_FOLD_LINES
  if (!remoteNeedsFold(value, chars, lines)) return value
  const parts = value.split(/\r?\n/)
  if (parts.length > lines) return parts.slice(0, lines).join('\n') + '…'
  return value.slice(0, chars) + '…'
}

// Drop in-memory verification codes once their request is no longer in
// snapshot.pending. A snapshot generated before the code was created may
// still list the old pending set, so never prune against a stale snapshot.
export function pruneRemoteCodes(codes, snapshot) {
  if (!codes || typeof codes.forEach !== 'function' || typeof codes.delete !== 'function') return false
  if (!snapshot || !Array.isArray(snapshot.pending)) return false
  const pendingIds = new Set()
  snapshot.pending.forEach(function (p) { if (p && typeof p.id === 'string' && p.id) pendingIds.add(p.id) })
  const generatedMs = Date.parse(snapshot.generated_at || '')
  let changed = false
  const drop = []
  codes.forEach(function (entry, requestId) {
    if (pendingIds.has(requestId)) return
    if (Number.isFinite(generatedMs) && entry && Number.isFinite(entry.createdAt) && generatedMs < entry.createdAt - 1000) return
    drop.push(requestId)
  })
  drop.forEach(function (id) { codes.delete(id); changed = true })
  return changed
}

// v2.1 remote POST helper. Only same-origin /dsh-relay/api/*; every POST
// carries content-type JSON + the non-simple x-dsh-employee-center header.
// Error extraction priority: json.message > json.error > controlled fallback.
export function postJsonRemote(url, body) {
  const init = {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'content-type': 'application/json', accept: 'application/json', 'x-dsh-employee-center': '1' },
    body: JSON.stringify(body || {}),
  }
  return fetch(url, init).then(function (res) {
    return res.json().catch(function () { return null }).then(function (json) {
      if (!res.ok || !json || json.ok !== true) {
        const err = new Error('remote api error')
        err.name = 'RemoteApiError'
        err.status = res.status
        let message = ''
        if (json) {
          if (typeof json.message === 'string' && json.message) message = json.message
          else if (typeof json.error === 'string' && json.error) message = json.error
        }
        err.serverMessage = message ? message.slice(0, 300) : ''
        err.code = json && typeof json.code === 'string' && json.code
          ? json.code
          : (json && typeof json.error === 'string' ? json.error : '')
        throw err
      }
      return json
    })
  }).catch(function (e) {
    if (e && (e.name === 'RemoteApiError' || e.name === 'AbortError')) throw e
    const err = new Error('network')
    err.name = 'RemoteNetworkError'
    err.serverMessage = ''
    throw err
  })
}

export function remoteErrorText(t, err, fallbackKey) {
  if (err && typeof err.serverMessage === 'string' && err.serverMessage) return err.serverMessage.slice(0, 300)
  return t(fallbackKey)
}

// Connectivity-related failures (and the explicit offline/unconfigured
// guards) should trigger an immediate local snapshot reload so the topbar
// offline pill/status follows the backend cache; ordinary validation
// errors (400 BAD_REQUEST etc.) must not cause extra network calls.
export function remoteErrorNeedsRefresh(err) {
  if (!err) return false
  if (err.name === 'RemoteNetworkError') return true
  if (err.status === 0 || err.status === 502 || err.status === 503 || err.status === 504) return true
  const code = typeof err.code === 'string' ? err.code.toUpperCase() : ''
  return code === 'REMOTE_UNAVAILABLE' || code === 'NOT_CONFIGURED' || code === 'OFFLINE' || code === 'REMOTE_OFFLINE'
}

// ---- v3 G2 pure helpers: group routing / messages / memory / ids ----
export function groupIsPlainObject(v) {
  return !!v && typeof v === 'object' && !Array.isArray(v)
}

export function groupEscapeRe(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function groupKeywordHits(textLower, keywords) {
  const hits = []
  if (!Array.isArray(keywords)) return hits
  for (let i = 0; i < keywords.length; i++) {
    const kw = keywords[i]
    if (typeof kw !== 'string') continue
    const k = kw.trim()
    if (!k) continue
    if (textLower.indexOf(k.toLowerCase()) !== -1) hits.push(k)
  }
  return hits
}

// v22: provider-level aliases so `@gpt` / `@codex` / `@ChatGPT` all reach
// the codex member regardless of its configured display name. Mirrors
// group-store.js memberMentionAliases (case-insensitive de-dupe).
export function groupMemberMentionAliases(member) {
  const out = []
  const seen = {}
  const push = function (value) {
    if (typeof value !== 'string') return
    const s = value.trim()
    if (!s) return
    const key = s.toLowerCase()
    if (seen[key]) return
    seen[key] = true
    out.push(s)
  }
  if (!member) return out
  push(member.id)
  push(member.displayName)
  if (member.id === 'ds_intranet') ['出差DS','出差 DS','内网DS','内网 DS','内网','出差大肥鱼'].forEach(push)
  if (member.provider === 'codex') { push('gpt'); push('codex'); push('ChatGPT') }
  return out
}

// Mirrors group-store.js matchesExplicitLeadMention: only sentence-leading
// `ChatGPT，...` / `gpt：...` / `codex, ...` and `让 gpt ...` / `让 ChatGPT ...`
// (optional 请/麻烦 prefix) are explicit calls. Plain body mentions never are.
export function groupExplicitLeadMention(textStr, aliases) {
  if (!textStr || !Array.isArray(aliases) || !aliases.length) return false
  const alts = aliases.map(groupEscapeRe).join('|')
  if (new RegExp('^\\s*(?:' + alts + ')\\s*[,，:：]', 'i').test(textStr)) return true
  if (new RegExp('^\\s*(?:请|麻烦)?\\s*让\\s*(?:' + alts + ')(?=$|[\\s,，:：]|[^A-Za-z0-9_-])', 'i').test(textStr)) return true
  return false
}

// v22 mention highlighting: split plain text into text / mention segments
// for the known member aliases plus the built-in ChatGPT aliases. Only an
// exact `@alias` token at a word boundary is highlighted (e-mails stay plain).
export function groupMentionSegments(text, members) {
  const s = text === null || text === undefined ? '' : String(text)
  if (!s) return []
  const aliases = []
  const seen = {}
  const addAlias = function (value) {
    const a = String(value === null || value === undefined ? '' : value).trim()
    const k = a.toLowerCase()
    if (!a || seen[k]) return
    seen[k] = true
    aliases.push(a)
  }
  addAlias('gpt'); addAlias('codex'); addAlias('ChatGPT')
  ;(Array.isArray(members) ? members : []).forEach(function (m) {
    groupMemberMentionAliases(m).forEach(addAlias)
  })
  aliases.sort(function (a, b) { return b.length - a.length })
  if (!aliases.length) return [{ type: 'text', text: s }]
  const re = new RegExp('@(?:' + aliases.map(groupEscapeRe).join('|') + ')(?=$|[\\s,，。；;、:!！?？]|[^A-Za-z0-9_-])', 'gi')
  const out = []
  let last = 0
  let m
  while ((m = re.exec(s))) {
    if (m.index > last) out.push({ type: 'text', text: s.slice(last, m.index) })
    out.push({ type: 'mention', text: m[0] })
    last = m.index + m[0].length
    if (re.lastIndex === m.index) re.lastIndex += 1
  }
  if (last < s.length) out.push({ type: 'text', text: s.slice(last) })
  return out.length ? out : [{ type: 'text', text: s }]
}

// UI-side mirror of G1 group-store.js resolveRoute (same order / regex /
// fallback / intranet-channel rules). The backend remains authoritative;
// this is only for the Composer predicted chips. groupPreviewRoute(group,
// text) is the two-arg auto preview; optional override mirrors the G1
// manual override branch (used when the chips are manually edited).
export function groupPreviewRoute(group, text, override) {
  const members = group && Array.isArray(group.members) ? group.members : []
  const enabled = members.filter(function (m) { return m && m.enabled !== false })
  const enabledById = new Map(enabled.map(function (m) { return [m.id, m] }))
  const deepseekMember = enabledById.get('deepseek')
  const textStr = text === null || text === undefined ? '' : String(text)
  const textLower = textStr.toLowerCase()
  const intranetHits = groupKeywordHits(textLower, group && Array.isArray(group.intranetKeywords) ? group.intranetKeywords : GROUP_DEFAULT_INTRANET_KEYWORDS)
  const buildChannels = function (calledIds, forceDsChannel) {
    const channels = {}
    for (let i = 0; i < calledIds.length; i++) {
      const id = calledIds[i]
    const m = enabledById.get(id)
    if (!m) continue
      if (m.provider === 'deepseek') channels[id] = id === 'ds_intranet' ? 'intranet' : 'local'
    else channels[id] = m.defaultChannel || groupProviderDefaultChannel(m.provider)
    }
    return channels
  }
  if (override && groupIsPlainObject(override)) {
    const reqMembers = Array.isArray(override.members) ? override.members : null
    if (!reqMembers || reqMembers.length === 0) {
      return { callMode: 'mention', called: [], channels: {}, intranetNeeded: false, routeReason: [], keywords: {}, error: 'INVALID_OVERRIDE' }
    }
    const unique = []
    for (let i = 0; i < reqMembers.length; i++) {
      const id = reqMembers[i] === 'deepseek' && override.deepseekChannel === 'intranet' ? 'ds_intranet' : reqMembers[i]
      if (typeof id !== 'string' || !enabledById.has(id)) {
        return { callMode: 'mention', called: [], channels: {}, intranetNeeded: false, routeReason: [], keywords: {}, error: 'INVALID_OVERRIDE' }
      }
      if (unique.indexOf(id) === -1) unique.push(id)
    }
    let dsChan = null
    if (override.deepseekChannel !== undefined) {
      if (override.deepseekChannel !== 'local' && override.deepseekChannel !== 'intranet') {
        return { callMode: 'mention', called: [], channels: {}, intranetNeeded: false, routeReason: [], keywords: {}, error: 'INVALID_OVERRIDE' }
      }
      dsChan = override.deepseekChannel
    }
    const channels = buildChannels(unique, dsChan)
    const intranetNeeded = unique.includes('ds_intranet')
    return {
      callMode: intranetNeeded && unique.length === 1 ? 'channel' : 'mention',
      called: unique,
      channels: channels,
      intranetNeeded: intranetNeeded,
      routeReason: ['用户手动指定本轮成员'],
      keywords: {},
    }
  }
  if (!enabled.length) {
    return { callMode: 'fallback', called: [], channels: {}, intranetNeeded: false, routeReason: [], keywords: {}, error: 'NO_AVAILABLE_MEMBER' }
  }
  const hasAllMention = /(?:^|[\s,，。；;、])@(?:all|全员)(?=$|[\s,，。；;、:!！?？])/i.test(textStr)
  const hasIntranetMention = /(?:^|[\s,，。；;、])@(?:出差\s*ds|内网\s*ds|内网)(?=$|[\s,，。；;、:!！?？]|[^\x00-\x7f])/i.test(textStr)
    || /@(?:出差\s*DS|内网\s*DS)/i.test(textStr)
  const mentionedEnabled = []
  const ignoredMentions = []
  const atMentioned = []
  const leadMentioned = []
  for (let i = 0; i < members.length; i++) {
    const m = members[i]
    if (!m) continue
    const aliases = groupMemberMentionAliases(m)
    const atHit = aliases.some(function (alias) {
      const re = new RegExp('@' + groupEscapeRe(alias) + '(?=$|[\\s,，。；;、:!！?？]|[^A-Za-z0-9_-])', 'i')
      return re.test(textStr)
    })
    const leadHit = !atHit && groupExplicitLeadMention(textStr, aliases)
    if (!atHit && !leadHit) continue
    if (m.enabled !== false) {
      if (mentionedEnabled.indexOf(m.id) === -1) mentionedEnabled.push(m.id)
      if (atHit && atMentioned.indexOf(m.id) === -1) atMentioned.push(m.id)
      if (leadHit && leadMentioned.indexOf(m.id) === -1) leadMentioned.push(m.id)
    } else {
      ignoredMentions.push(m.displayName || m.id)
    }
  }
  const routeReason = []
  const keywordsMap = {}
  if (hasAllMention) {
    const called = enabled.map(function (m) { return m.id })
    const intranetNeeded = called.includes('ds_intranet')
    routeReason.push('显式 @all / @全员')
    if (intranetNeeded) routeReason.push(hasIntranetMention ? '显式指定出差 DS 内网通道' : '命中内网关键词：' + intranetHits.join('、'))
    return { callMode: 'all', called: called, channels: buildChannels(called, intranetNeeded ? 'intranet' : 'local'), intranetNeeded: intranetNeeded, routeReason: routeReason, keywords: keywordsMap, ignoredMentions: ignoredMentions }
  }
  if (mentionedEnabled.length > 0 || hasIntranetMention || ignoredMentions.length > 0) {
    const called = mentionedEnabled.slice()
    let intranetNeeded = called.includes('ds_intranet')
    if (hasIntranetMention) {
      if (enabledById.has('ds_intranet')) {
        if (!intranetNeeded) called.unshift('ds_intranet')
        intranetNeeded = true
        routeReason.push('显式 @出差DS / @内网，使用 DeepSeek 内网通道')
      } else {
        ignoredMentions.push('DeepSeek(内网)')
      }
    }
    if (mentionedEnabled.length > 0) {
      const mentionNameOf = function (id) { const m = enabledById.get(id) || members.find(function (x) { return x && x.id === id }); return m && m.displayName ? m.displayName : id }
      if (atMentioned.length > 0) routeReason.push('显式 @ ' + atMentioned.map(mentionNameOf).join('、'))
      if (leadMentioned.length > 0) routeReason.push('显式点名 ' + leadMentioned.map(mentionNameOf).join('、'))
    }
    if (!called.length) {
      return { callMode: 'mention', called: [], channels: {}, intranetNeeded: false, routeReason: routeReason, keywords: keywordsMap, ignoredMentions: ignoredMentions, error: 'NO_AVAILABLE_MEMBER' }
    }
    if (!called.some(function (id) { const m = enabledById.get(id); return m && m.provider === 'deepseek' }) && intranetHits.length > 0) {
      routeReason.push('检测到内网关键词但未指定 DeepSeek（如需内网执行请 @DeepSeek 或 @出差 DS）')
    }
    const callMode = intranetNeeded && called.length === 1 ? 'channel' : 'mention'
    return { callMode: callMode, called: called, channels: buildChannels(called, intranetNeeded ? 'intranet' : 'local'), intranetNeeded: intranetNeeded, routeReason: routeReason, keywords: keywordsMap, ignoredMentions: ignoredMentions }
  }
  // Slim routing: no keyword auto-call. Without @ only the default
  // member(s) run (DeepSeek in the default template); intranet keywords
  // may only switch the default DeepSeek's channel.
  const defaults = enabled.filter(function (m) { return m.defaultCall === true }).map(function (m) { return m.id })
  const fallback = defaults.length > 0 ? defaults : [enabled[0].id]
  let intranetNeeded = false
  if (intranetHits.length > 0 && deepseekMember && fallback.indexOf(deepseekMember.id) !== -1) {
    if (!enabledById.has('ds_intranet')) return { error: 'NO_AVAILABLE_MEMBER', called: [], channels: {} }
    fallback[fallback.indexOf('deepseek')] = 'ds_intranet'
    intranetNeeded = true
    routeReason.push('命中内网关键词（' + intranetHits.slice(0, 4).join('、') + '），DeepSeek 走内网通道')
  }
  routeReason.push('未点名，由默认成员 ' + fallback.map(function (id) { const m = enabledById.get(id); return m && m.displayName ? m.displayName : id }).join('、') + ' 负责')
  return { callMode: 'fallback', called: fallback, channels: buildChannels(fallback, intranetNeeded ? 'intranet' : 'local'), intranetNeeded: intranetNeeded, routeReason: routeReason, keywords: keywordsMap }
}

export function groupRouteReasonArray(value) {
  if (Array.isArray(value)) return value.filter(function (x) { return typeof x === 'string' && x.trim() }).map(function (x) { return x.trim() })
  if (typeof value === 'string' && value.trim()) return [value.trim()]
  return []
}

export function groupCallModeKey(mode) {
  if (mode === 'auto') return 'groupCallModeAuto'
  if (mode === 'fallback') return 'groupCallModeFallback'
  if (mode === 'channel') return 'groupCallModeChannel'
  if (mode === 'all') return 'groupCallModeAll'
  return 'groupCallModeMention'
}

export function groupStatusKey(status) {
  switch (status) {
    case 'queued': return 'groupStatusQueued'
    case 'running': return 'groupStatusRunning'
    case 'pending_approval': return 'groupStatusPendingApproval'
    case 'needs_user': return 'groupStatusNeedsUser'
    case 'failed': return 'groupStatusFailed'
    case 'timeout': return 'groupStatusTimeout'
    case 'cancelled': return 'groupStatusCancelled'
    case 'done': return 'groupStatusDone'
    case 'partial': return 'groupStatusPartial'
    case 'waiting_handoff': return 'groupStatusWaitingHandoff'
    case 'needs_handoff': return 'groupStatusNeedsHandoff'
    case 'skipped': return 'groupStatusSkipped'
    default: return 'groupStatusUnknown'
  }
}

export function groupRouteErrorKey(code) {
  if (code === 'NO_AVAILABLE_MEMBER') return 'groupRouteNoAvailable'
  if (code === 'NO_DEFAULT_MEMBER') return 'groupRouteNoDefault'
  if (code === 'INVALID_OVERRIDE') return 'groupRouteInvalidOverride'
  return 'groupRouteErrorUnknown'
}

export function groupModelMembers(group) {
  const list = group && Array.isArray(group.members) ? group.members : []
  return list.filter(function (m) { return m && GROUP_ACTIVE_MODEL_PROVIDERS.indexOf(m.provider) !== -1 })
}

export function groupMemberAvatarKind(member) {
  if (member?.id === 'ds_intranet') return 'intranet'
  if (member && member.provider === 'gemini') return 'gemini'
  if (member && (member.provider === 'codex' || member.id === 'codex')) return 'codex'
  if (member && (member.provider === 'deepseek' || member.id === 'deepseek')) return 'deepseek'
  return 'deepseek'
}

export function groupMemberDmEmployee(member, meta) {
  if (member?.channel === 'intranet' || member?.memberId === 'ds_intranet' || meta?.id === 'ds_intranet') return 'ds_intranet'
  if ((meta && meta.provider === 'gemini') || (member && member.memberId === 'gemini')) return 'gemini'
  if ((meta && meta.provider === 'codex') || (member && (member.memberId === 'codex' || member.channel === 'codex'))) return 'codex'
  return 'deepseek'
}

// v20 Phase 1b: parse slim group-sync / synthesis headers injected into a
// member unified DM session S so the Gemini DM view can fold them cleanly.
export function parseGroupSyncPrompt(rawText) {
  const text = typeof rawText === 'string' ? rawText : ''
  if (!text) return null
  if (text.indexOf('[群聊整合]') === 0) {
    const lines = text.split(/\r?\n/)
    const memberCount = lines.slice(1).filter(function (l) { return l.trim().indexOf('- ') === 0 }).length
    return { kind: 'synthesis', hasConfig: false, hasMemory: false, deltaCount: memberCount, header: text, body: '' }
  }
  if (text.indexOf('[群聊设定') !== 0 && text.indexOf('[共享记忆]') !== 0 && text.indexOf('[群聊同步]') !== 0) {
    return null
  }
  const blocks = text.split(/\r?\n\r?\n/)
  const headerBlocks = []
  let hasConfig = false
  let hasMemory = false
  let deltaCount = 0
  let idx = 0
  while (idx < blocks.length) {
    const b = blocks[idx]
    if (b.indexOf('[群聊设定') === 0) { hasConfig = true; headerBlocks.push(b); idx += 1 }
    else if (b.indexOf('[共享记忆]') === 0) { hasMemory = true; headerBlocks.push(b); idx += 1 }
    else if (b.indexOf('[群聊同步]') === 0) {
      deltaCount += b.split(/\r?\n/).slice(1).filter(function (l) { return l.trim().indexOf('- ') === 0 }).length
      headerBlocks.push(b)
      idx += 1
    } else {
      break
    }
  }
  if (!headerBlocks.length) return null
  return {
    kind: 'group',
    hasConfig: hasConfig,
    hasMemory: hasMemory,
    deltaCount: deltaCount,
    header: headerBlocks.join('\n\n'),
    body: blocks.slice(idx).join('\n\n'),
  }
}

export function groupProviderDefaultChannel(provider) {
  if (provider === 'deepseek') return 'local'
  if (provider === 'gemini') return 'agy'
  if (provider === 'codex') return 'codex'
  return 'local'
}

export function groupProviderAllowedChannels(provider) {
  if (provider === 'deepseek') return ['local', 'intranet']
  if (provider === 'gemini') return ['agy']
  if (provider === 'codex') return ['codex']
  return ['local']
}

export function groupProviderLabel(provider) {
  if (provider === 'deepseek') return 'DeepSeek'
  if (provider === 'gemini') return 'Gemini'
  if (provider === 'codex') return 'ChatGPT'
  return String(provider || '')
}

export function isGroupSynthesisRoleName(name) {
  return typeof name === 'string' && /·整合$/.test(name)
}

export function groupSynthesisExecutorOf(synth) {
  if (synth && synth.executor === 'gemini') return 'gemini'
  if (synth && synth.executor === 'codex') return 'codex'
  return 'deepseek'
}

export function groupNormalizeEffortChoice(value) {
  if (typeof value !== 'string') return null
  const v = value.trim().toLowerCase()
  return v === 'normal' || v === 'high' ? v : null
}

export function groupActiveRunsOf(group) {
  if (!group || typeof group !== 'object') return []
  if (Array.isArray(group.activeRuns) && group.activeRuns.length) {
    return group.activeRuns.filter(function (r) { return r && r.id })
  }
  if (group.activeRun && group.activeRun.id) return [group.activeRun]
  return []
}

export function groupActiveBusyMembers(activeRuns) {
  const busy = new Set()
  ;(Array.isArray(activeRuns) ? activeRuns : []).forEach(function (r) {
    if (!r) return
    const members = Array.isArray(r.members) ? r.members : []
    members.forEach(function (m) {
      if (!m || !m.memberId) return
      const st = m.status || ''
      if (st === 'running' || st === 'queued' || st === 'needs_user' || st === 'waiting_handoff') busy.add(m.memberId)
    })
  })
  return busy
}

export function groupSynthesisRoleName(provider) {
  return (provider === 'gemini' ? 'Gemini' : (provider === 'codex' ? 'ChatGPT' : 'DeepSeek')) + '·整合'
}

export function groupRunHasMemberMessage(messages, runId, member) {
  if (!Array.isArray(messages) || !runId || !member) return false
  const mid = member.memberId || member.id || ''
  return messages.some(function (m) {
    return m && m.role === 'member' && m.runId === runId && m.memberId === mid && !isGroupSynthesisRoleName(m.roleName)
      && (!member.channel || !m.channel || m.channel === member.channel)
  })
}

export function groupRunHasSynthesisMessage(messages, runId) {
  if (!Array.isArray(messages) || !runId) return false
  return messages.some(function (m) { return m && m.runId === runId && m.role === 'member' && isGroupSynthesisRoleName(m.roleName) })
}

// v17 P2: pure citation-list update used by GroupWorkspace; the same max
// (GROUP_CITED_MAX = 8) is enforced by the backend quoteMaxExplicit limit.
export function groupUpdateCitations(prev, msgOrRef, max) {
  const list = Array.isArray(prev) ? prev : []
  const limit = Number.isFinite(Number(max)) && Number(max) > 0 ? Math.floor(Number(max)) : GROUP_CITED_MAX
  if (!msgOrRef || typeof msgOrRef.id !== 'string' || !msgOrRef.id) return { items: list, action: 'none' }
  const id = msgOrRef.id
  if (list.some(function (x) { return x && x.id === id })) {
    return { items: list.filter(function (x) { return !x || x.id !== id }), action: 'removed' }
  }
  if (list.length >= limit) return { items: list, action: 'limit' }
  const isMsg = typeof msgOrRef.role === 'string'
  const displayName = isMsg
    ? (msgOrRef.role === 'user' ? '用户' : (msgOrRef.displayName || msgOrRef.roleName || msgOrRef.memberId || '成员'))
    : (msgOrRef.displayName || '')
  const excerpt = String(msgOrRef.excerpt || msgOrRef.text || '').replace(/\s+/g, ' ').trim().slice(0, 80)
  return { items: list.concat([{ id: id, displayName: displayName, excerpt: excerpt }]), action: 'added' }
}

export function groupParseList(value) {
  const raw = Array.isArray(value) ? value : String(value === null || value === undefined ? '' : value).split(/[,，\n]/)
  const out = []
  raw.forEach(function (x) {
    if (typeof x !== 'string') return
    const s = x.trim()
    if (s && out.indexOf(s) === -1) out.push(s)
  })
  return out
}

export function groupTitleFromMessage(text) {
  const s = String(text === null || text === undefined ? '' : text)
  const lines = s.split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].replace(/\s+/g, ' ').trim()
    if (t) return t.slice(0, 80)
  }
  return ''
}

export function groupContentFromMessage(text) {
  return String(text === null || text === undefined ? '' : text).slice(0, 4000)
}

export function groupMakeRequestId() {
  try {
    if (typeof crypto !== 'undefined' && crypto && typeof crypto.randomUUID === 'function') return 'req-' + crypto.randomUUID()
  } catch (e) { /* ignore */ }
  return 'req-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12)
}


export function groupInboxTypeKey(type) {
  if (type === 'remote_approval') return 'groupInboxTypeRemote'
  if (type === 'deepseek_needs_user') return 'groupInboxTypeNeedsUser'
  if (type === 'gemini_handoff') return 'groupInboxTypeHandoff'
  return ''
}

export function groupInboxTypeLabel(t, type) {
  const key = groupInboxTypeKey(type)
  return key ? t(key) : String(type || '')
}

export function groupInboxWhere(t, item) {
  const it = item || {}
  if (it.source === 'remote' && !it.groupId) return t('groupInboxWhereRemote')
  const name = typeof it.groupName === 'string' && it.groupName.trim() ? it.groupName.trim() : ''
  if (name) return t('groupInboxWhereGroup', { name: name })
  if (it.groupId) return String(it.groupId)
  return t('groupInboxWhereRemote')
}

export function groupInboxWhen(t, item, nowMs) {
  const it = item || {}
  const now = Number.isFinite(nowMs) ? nowMs : Date.now()
  const exp = typeof it.expiresAt === 'number' ? it.expiresAt : (typeof it.expiresAt === 'string' && it.expiresAt ? Date.parse(it.expiresAt) : NaN)
  if (Number.isFinite(exp)) {
    const left = exp - now
    if (left <= 0) return t('groupInboxExpired')
    const mins = Math.max(1, Math.ceil(left / 60000))
    if (mins <= 1) return t('groupInboxExpiresSoon')
    return t('groupInboxExpiresIn', { n: mins })
  }
  const created = typeof it.createdAt === 'number' ? it.createdAt : (typeof it.createdAt === 'string' && it.createdAt ? Date.parse(it.createdAt) : NaN)
  if (Number.isFinite(created)) {
    const mins = Math.floor((now - created) / 60000)
    if (mins < 1) return t('groupInboxWaitUnderMinute')
    return t('groupInboxWaitMinutes', { n: mins })
  }
  return ''
}

export function groupInboxSummaryOf(t, item) {
  const it = item || {}
  const preview = typeof it.taskPreview === 'string' ? it.taskPreview : ''
  const reason = typeof it.waitReason === 'string' ? it.waitReason : ''
  return reason || preview || groupInboxTypeLabel(t, it.type)
}

export function getJsonSameOrigin(url, signal) {
  const init = { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } }
  if (signal) init.signal = signal
  return fetch(url, init).then(function (res) {
    return res.json().catch(function () { return null }).then(function (json) {
      if (!res.ok || !json || json.ok !== true) {
        const err = new Error('group api error')
        err.name = 'RemoteApiError'
        err.status = res.status
        let message = ''
        if (json) {
          if (typeof json.message === 'string' && json.message) message = json.message
          else if (typeof json.error === 'string' && json.error) message = json.error
        }
        err.serverMessage = message ? message.slice(0, 300) : ''
        err.code = json && typeof json.code === 'string' && json.code ? json.code : (json && typeof json.error === 'string' ? json.error : '')
        throw err
      }
      return json
    })
  }).catch(function (e) {
    if (e && (e.name === 'RemoteApiError' || e.name === 'AbortError')) throw e
    const err = new Error('network')
    err.name = 'RemoteNetworkError'
    err.serverMessage = ''
    throw err
  })
}

export function statusInfo(status, t) {
  switch (status) {
    case 'running': return { cls: 'running', label: t('statusRunning') }
    case 'completed': return { cls: 'completed', label: t('statusCompleted') }
    case 'failed': return { cls: 'failed', label: t('statusFailed') }
    case 'cancelled': return { cls: 'cancelled', label: t('statusCancelled') }
    default: return { cls: 'idle', label: t('statusUnknown') }
  }
}

// DeepSeek session status (useSessionStatus -> Map<SessionId, SessionStatus>).
export function pendingKindOf(st) {
  const k = st && st.pendingInteraction && st.pendingInteraction.kind
  return k === 'approval' || k === 'question' || k === 'plan-review' ? k : ''
}

export function dsCodeOfStatus(st) {
  const k = pendingKindOf(st)
  if (k === 'approval') return { level: 'warn', key: 'dsApproval' }
  if (k === 'question' || k === 'plan-review') return { level: 'warn', key: 'dsAnswer' }
  if (st && st.running) return { level: 'busy', key: 'dsWorking' }
  return { level: 'idle', key: 'dsIdle' }
}

export function aggregateDeepSeek(ids, statuses) {
  let running = false
  let approval = false
  let answer = false
  if (statuses && typeof statuses.get === 'function') {
    for (let i = 0; i < ids.length; i++) {
      const st = statuses.get(ids[i])
      if (!st) continue
      const k = pendingKindOf(st)
      if (k === 'approval') approval = true
      else if (k === 'question' || k === 'plan-review') answer = true
      if (st.running) running = true
    }
  }
  if (approval) return { level: 'warn', key: 'dsApproval' }
  if (answer) return { level: 'warn', key: 'dsAnswer' }
  if (running) return { level: 'busy', key: 'dsWorking' }
  return { level: 'idle', key: 'dsIdle' }
}

export function aggregateGemini(data, activeTurn, summaryRunning) {
  const s = data && data.status ? data.status : null
  const ownRunning = !!(s && (s.state === 'thinking' || s.state === 'tool'))
  const busy = ownRunning || !!activeTurn || !!summaryRunning
  if (busy) {
    if (s && s.state === 'tool') return { level: 'busy', key: 'gsTool' }
    if (s && s.state === 'thinking') return { level: 'busy', key: 'gsThinking' }
    return { level: 'busy', key: 'gsBusy' }
  }
  if (s && s.state === 'failed') return { level: 'error', key: 'gsFailed' }
  return { level: 'idle', key: 'gsIdle' }
}

export function isRunningTurn(turn) { return !!(turn && turn.status === 'running') }

export function isSnapshotBusy(data) {
  if (!data) return false
  if (data.active_turn && data.active_turn.status === 'running') return true
  if (data.status && (data.status.state === 'thinking' || data.status.state === 'tool')) return true
  if (Array.isArray(data.turns)) {
    for (let i = 0; i < data.turns.length; i++) if (isRunningTurn(data.turns[i])) return true
  }
  // Legacy global snapshot shape.
  const meta = data.current_turn && data.current_turn.meta ? data.current_turn.meta : null
  if (meta && meta.status === 'running') return true
  if (Array.isArray(data.jobs)) {
    for (let i = 0; i < data.jobs.length; i++) if (data.jobs[i] && data.jobs[i].status === 'running') return true
  }
  return false
}

export function toolsElapsedSeconds(tools, turn, now) {
  let sum = 0
  let any = false
  for (let i = 0; i < tools.length; i++) {
    const d = tools[i] && tools[i].duration_seconds
    if (Number.isFinite(d) && d >= 0) { sum += d; any = true }
  }
  if (any) return sum
  if (turn) {
    if (Number.isFinite(turn.duration_seconds) && turn.duration_seconds >= 0) return turn.duration_seconds
    const a = asDate(turn.started_at)
    const b = turn.finished_at ? asDate(turn.finished_at) : (turn.status === 'running' ? new Date(now) : null)
    if (a && b) return Math.max(0, (b.getTime() - a.getTime()) / 1000)
  }
  return null
}

export function totalTokensOf(usage) {
  if (!usage || typeof usage !== 'object') return null
  const input = Number.isFinite(usage.input_tokens) ? Math.max(0, usage.input_tokens) : null
  const cacheRead = Number.isFinite(usage.cache_read_tokens) ? Math.max(0, usage.cache_read_tokens) : null
  const cacheWrite = Number.isFinite(usage.cache_write_tokens) ? Math.max(0, usage.cache_write_tokens) : null
  const output = Number.isFinite(usage.output_tokens) ? Math.max(0, usage.output_tokens) : null
  const reported = Number.isFinite(usage.total_tokens) ? Math.max(0, usage.total_tokens) : null
  // Align with DSH native StatsPills total (uncachedInput + cacheRead + cacheWrite + output):
  // agy reports total_tokens = input_tokens + output_tokens excluding cache_read_tokens,
  // so include cache_read/cache_write when reported omits them so dialog rows sum to the total.
  if (input !== null || cacheRead !== null || cacheWrite !== null || output !== null) {
    const partsTotal = (input || 0) + (cacheRead || 0) + (cacheWrite || 0) + (output || 0)
    if (reported === null) return partsTotal
    if ((cacheRead || 0) > 0 && reported <= (input || 0) + (output || 0)) return partsTotal
    return reported
  }
  return reported
}

export function readLocal(key) {
  try {
    if (typeof localStorage === 'undefined') return null
    return localStorage.getItem(key)
  } catch (e) { return null }
}

export function writeLocal(key, value) {
  try {
    if (typeof localStorage === 'undefined') return
    if (value === null || value === undefined) localStorage.removeItem(key)
    else localStorage.setItem(key, String(value))
  } catch (e) { /* storage unavailable: ignore */ }
}

export function readCollapsed() { return readLocal(LS_COLLAPSED) === '1' }

export function readStoredModel() {
  const v = readLocal(LS_MODEL)
  for (let i = 0; i < MODEL_OPTIONS.length; i++) if (MODEL_OPTIONS[i].id === v) return v
  return DEFAULT_MODEL
}

export const ERROR_TEXT_KEYS = {
  MESSAGE_TOO_LONG: 'errTooLong',
  SESSION_UNAVAILABLE: 'errUnavailable',
  RELAY_BUSY: 'errRelayBusy',
  RELAY_UNAVAILABLE: 'errRelayUnavailable',
  EMPTY_MESSAGE: 'errEmpty',
  NO_ACTIVE_TURN: 'errNoActive',
  NOT_OWNER: 'errNotOwner',
}

export function makeApiError(json, status) {
  const code = json && typeof json.code === 'string' ? json.code : ''
  const msg = json && typeof json.message === 'string' ? json.message.slice(0, 300) : ''
  const err = new Error(msg || code || ('HTTP ' + status))
  err.name = 'ApiError'
  err.code = code
  err.serverMessage = msg
  return err
}

export function friendlyError(t, err, fallbackKey) {
  if (err && err.code && ERROR_TEXT_KEYS[err.code]) return t(ERROR_TEXT_KEYS[err.code])
  if (err && err.serverMessage) return err.serverMessage
  return t(fallbackKey)
}

export function postJson(url, body) {
  return fetch(url, {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'content-type': 'application/json', accept: 'application/json', 'x-dsh-employee-center': '1' },
    body: JSON.stringify(body),
  }).then(function (res) {
    return res.json().catch(function () { return null }).then(function (json) {
      if (!res.ok || !json || json.ok === false) throw makeApiError(json, res.status)
      return json
    })
  })
}

export function copyText(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    return navigator.clipboard.writeText(text)
  }
  return Promise.reject(new Error('clipboard unavailable'))
}

// ---------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------
export function useLocaleRevision(locale) {
  const pair = useState(0)
  const setRev = pair[1]
  useEffect(function () {
    if (!locale || typeof locale.subscribe !== 'function') return undefined
    return locale.subscribe(function () { setRev(function (v) { return v + 1 }) })
  }, [locale])
}

export function selectSelf(snapshot) { return snapshot }

// Standard hooks arrive as props named `use<Source>` (standardHookPropName).
// They are selector hooks; a missing hook yields the defensive fallback.
export function useStd(props, name, selector, fallback) {
  const fn = props ? props[name] : null
  if (typeof fn === 'function') return fn(selector)
  return fallback
}

export function useNow(active) {
  const pair = useState(function () { return Date.now() })
  const now = pair[0]
  const setNow = pair[1]
  useEffect(function () {
    if (!active) return undefined
    setNow(Date.now())
    const timer = setInterval(function () { setNow(Date.now()) }, 1000)
    return function () { clearInterval(timer) }
  }, [active])
  return now
}

// In-memory knowledge of which local sessions have a Gemini binding. Seeded
// by the batch summary (GET /agy-panel/api/bindings_summary, overall refresh)
// and supplemented by the selected session's snapshot while summary is
// missing/failing. Kept in memory only; no native storage is written.
export const knownBindings = new Map()
export const knownBindingListeners = new Set()
export let knownBindingsVersion = 0
// Timestamp of the last successful batch summary. While it is fresh,
// summary owns bound/excerpt/running; snapshot rememberBinding only fills
// in after the summary is missing, failed or older than 15s.
export let summaryActiveAt = 0

export function bindingSummaryIsFresh(now) {
  const at = now === undefined ? Date.now() : now
  return summaryActiveAt > 0 && (at - summaryActiveAt) < SUMMARY_FRESH_MS
}

export function resetBindingSummaryClock() {
  summaryActiveAt = 0
}

export function notifyKnownBindings() {
  knownBindingsVersion += 1
  knownBindingListeners.forEach(function (fn) {
    try { fn() } catch (e) { /* ignore listener errors */ }
  })
}

export function normalizeBindingInfo(info) {
  const src = info || {}
  return {
    bound: src.bound === true,
    excerpt: excerptOf(src.excerpt),
    running: src.running === true,
    activeTurnId: typeof src.activeTurnId === 'string' && src.activeTurnId ? src.activeTurnId : null,
    updatedAt: typeof src.updatedAt === 'string' ? src.updatedAt : '',
    model: typeof src.model === 'string' ? src.model : '',
    conversationId: typeof src.conversationId === 'string' ? src.conversationId : '',
  }
}

export function sameBindingInfo(a, b) {
  if (!a || !b) return false
  return a.bound === b.bound
    && a.excerpt === b.excerpt
    && a.running === b.running
    && a.activeTurnId === b.activeTurnId
    && a.updatedAt === b.updatedAt
    && a.model === b.model
    && a.conversationId === b.conversationId
}

export function deriveKnownBinding(data) {
  const b = data && data.binding ? data.binding : null
  const turns = data && Array.isArray(data.turns) ? data.turns : []
  const last = turns.length ? turns[turns.length - 1] : null
  let excerpt = ''
  if (last) {
    const src = (typeof last.response === 'string' && last.response.trim()) ? last.response : (typeof last.user_text === 'string' ? last.user_text : '')
    excerpt = excerptOf(src)
  }
  const bound = turns.length > 0 || !!(b && (b.conversation_id || (Array.isArray(b.turn_ids) && b.turn_ids.length > 0)))
  const sessionId = data && data.session && typeof data.session.id === 'string' ? data.session.id : ''
  const at = data && data.active_turn && data.active_turn.status === 'running' ? data.active_turn : null
  const atMatch = !!(at && sessionId && at.dsh_session_id === sessionId)
  let runningTurn = null
  for (let i = 0; i < turns.length; i++) if (isRunningTurn(turns[i])) { runningTurn = turns[i]; break }
  const running = atMatch || !!runningTurn
  const activeTurnId = atMatch && at.turn_id ? String(at.turn_id) : (runningTurn && runningTurn.turn_id ? String(runningTurn.turn_id) : null)
  return {
    bound: bound,
    excerpt: excerpt,
    running: running,
    activeTurnId: activeTurnId,
    updatedAt: b && typeof b.updated_at === 'string' ? b.updated_at : '',
    model: (b && typeof b.model === 'string' && b.model) || (last && typeof last.model === 'string' ? last.model : ''),
    conversationId: b && typeof b.conversation_id === 'string' ? b.conversation_id : '',
  }
}

export function rememberBinding(sessionId, info) {
  if (!sessionId) return
  // A fresh batch summary is authoritative: do not let the 2.5s snapshot
  // overwrite its bound/excerpt/running (avoids two-source jitter).
  if (bindingSummaryIsFresh()) return
  const next = normalizeBindingInfo(info)
  const prev = knownBindings.get(sessionId)
  // Never create entries for sessions that are not bound. For a previously
  // bound session that became unbound (e.g. /gemini --clear) drop its mark.
  if (!next.bound) {
    if (prev) {
      knownBindings.delete(sessionId)
      notifyKnownBindings()
    }
    return
  }
  if (prev) {
    if (!next.updatedAt && prev.updatedAt) next.updatedAt = prev.updatedAt
    if (!next.model && prev.model) next.model = prev.model
    if (!next.conversationId && prev.conversationId) next.conversationId = prev.conversationId
  }
  if (prev && sameBindingInfo(prev, next)) return
  knownBindings.set(sessionId, next)
  notifyKnownBindings()
}

// Overall refresh from the batch summary: only bound sessions are present,
// so entries missing from the response are dropped (no stale marks).
export function applyBindingsSummary(json) {
  if (!json || json.ok !== true || !json.bindings || typeof json.bindings !== 'object' || Array.isArray(json.bindings)) return false
  const next = new Map()
  const keys = Object.keys(json.bindings)
  for (let i = 0; i < keys.length; i++) {
    const sid = keys[i]
    const b = json.bindings[sid]
    if (!sid || !b || b.bound !== true) continue
    next.set(sid, normalizeBindingInfo({
      bound: true,
      excerpt: typeof b.excerpt === 'string' ? b.excerpt : '',
      running: b.running === true,
      activeTurnId: typeof b.active_turn_id === 'string' ? b.active_turn_id : null,
      updatedAt: typeof b.updated_at === 'string' ? b.updated_at : '',
      model: typeof b.model === 'string' ? b.model : '',
      conversationId: typeof b.conversation_id === 'string' ? b.conversation_id : '',
    }))
  }
  let changed = next.size !== knownBindings.size
  if (!changed) {
    next.forEach(function (value, key) {
      if (!sameBindingInfo(knownBindings.get(key), value)) changed = true
    })
  }
  summaryActiveAt = Date.now()
  if (changed) {
    knownBindings.clear()
    next.forEach(function (value, key) { knownBindings.set(key, value) })
    notifyKnownBindings()
  }
  return true
}

export function anyKnownRunning() {
  let busy = false
  knownBindings.forEach(function (info) {
    if (info && info.bound && (info.running || info.activeTurnId)) busy = true
  })
  return busy
}

export function useKnownBindings() {
  const pair = useState(0)
  const bump = pair[1]
  useEffect(function () {
    const fn = function () { bump(function (v) { return v + 1 }) }
    knownBindingListeners.add(fn)
    return function () { knownBindingListeners.delete(fn) }
  }, [])
  return knownBindings
}

// Batch binding summary poll: visible only, every ~5s, silent fallback on
// 404/failure (the selected snapshot's rememberBinding keeps working).
export function useBindingsSummary(active, refreshKey) {
  useEffect(function () {
    if (!active) return undefined
    let disposed = false
    let timer = null
    let controller = null
    let inFlight = false
    const isHidden = function () { return typeof document !== 'undefined' && document.visibilityState === 'hidden' }
    const clearTimer = function () { if (timer) { clearTimeout(timer); timer = null } }
    const schedule = function () {
      if (disposed) return
      clearTimer()
      timer = setTimeout(tick, SUMMARY_POLL_MS)
    }
    const tick = function () {
      if (disposed || inFlight || isHidden()) return
      clearTimer()
      inFlight = true
      controller = typeof AbortController !== 'undefined' ? new AbortController() : null
      const init = { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } }
      if (controller) init.signal = controller.signal
      fetch(BINDINGS_SUMMARY_URL, init).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status)
        return res.json()
      }).then(function (json) {
        if (disposed) return
        inFlight = false
        if (json && json.ok === true) {
          let applied = false
          try { applied = applyBindingsSummary(json) } catch (e) { applied = false }
          if (!applied) resetBindingSummaryClock()
        } else resetBindingSummaryClock()
        schedule()
      }).catch(function (e) {
        if (disposed) return
        inFlight = false
        if (e && e.name === 'AbortError') return
        resetBindingSummaryClock()
        schedule()
      })
    }
    const onVisibility = function () {
      if (disposed) return
      if (isHidden()) { clearTimer(); return }
      // Coming back to the page: drop the old summary freshness so the
      // immediate tick runs, and let snapshot rememberBinding fill in
      // until that summary response arrives.
      resetBindingSummaryClock()
      tick()
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    tick()
    return function () {
      disposed = true
      clearTimer()
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
    }
  }, [active, refreshKey])
}

// Probe /dsh-relay/api/health once on mount. Only HTTP 200 + ok:true makes
// the third employee visible; 404/anything else hides it silently.
export function useRemoteHealth() {
  const pair = useState(function () { return { checked: false, available: false, configured: true } })
  const health = pair[0]
  const setHealth = pair[1]
  const noncePair = useState(0)
  const nonce = noncePair[0]
  useEffect(function () {
    let disposed = false
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
    const init = { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } }
    if (controller) init.signal = controller.signal
    fetch(REMOTE_HEALTH_URL, init).then(function (res) {
      if (!res || res.status !== 200) throw new Error('HTTP ' + (res ? res.status : '?'))
      return res.json()
    }).then(function (json) {
      if (disposed) return
      if (json && json.ok === true) setHealth({ checked: true, available: true, configured: json.configured !== false })
      else setHealth({ checked: true, available: false, configured: false })
    }).catch(function () {
      if (disposed) return
      setHealth({ checked: true, available: false, configured: false })
    })
    return function () {
      disposed = true
      if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
    }
  }, [nonce])
  return {
    health: health,
    hide: function () { setHealth({ checked: true, available: false, configured: false }) },
    recheck: function () { setNonce(function (v) { return v + 1 }) },
  }
}

// Remote snapshot polling (ONLY the same-origin local /dsh-relay/api/snapshot).
// - chosen employee 'intranet': active_count>0 -> 2s, idle -> 4.5s
// - other employees: only continue at 8s while the last snapshot had
//   active_count>0; once active_count===0 (or when never active) stop.
// - hidden page: timer cleared + in-flight aborted; visible: immediate tick.
// - 404: call onUnavailable (hide the third employee silently); other errors
//   keep the old data and surface a controlled error.
// - selectedId/employee/nonce change -> immediate fetch.
export function useRemoteSnapshot(sessionId, employee, available, onSnapshot, onUnavailable) {
  const sid = typeof sessionId === 'string' ? sessionId : ''
  const avail = !!available
  const stPair = useState(function () { return { key: sid, data: null, error: null, loading: false } })
  const st = stPair[0]
  const setSt = stPair[1]
  const noncePair = useState(0)
  const nonce = noncePair[0]
  const setNonce = noncePair[1]
  const dataRef = useRef(null)
  const prevNonceRef = useRef(nonce)
  const callbacksRef = useRef({ onSnapshot: onSnapshot, onUnavailable: onUnavailable })
  callbacksRef.current.onSnapshot = onSnapshot
  callbacksRef.current.onUnavailable = onUnavailable

  useEffect(function () {
    setSt(function (prev) {
      if (prev.key === sid) return prev
      return { key: sid, data: null, error: null, loading: avail }
    })
  }, [sid, avail])

  useEffect(function () {
    if (!avail) return undefined
    let disposed = false
    let timer = null
    let controller = null
    let inFlight = false
    const currentSid = sid
    const isHidden = function () { return typeof document !== 'undefined' && document.visibilityState === 'hidden' }
    const clearTimer = function () { if (timer) { clearTimeout(timer); timer = null } }
    const lastActiveCount = function () { return dataRef.current ? (Number(dataRef.current.active_count) || 0) : 0 }
    const schedule = function () {
      if (disposed) return
      clearTimer()
      const delay = remotePollDelay(employee, lastActiveCount(), avail)
      if (delay !== null) timer = setTimeout(tick, delay)
    }
    const tick = function () {
      if (disposed || inFlight || isHidden()) return
      clearTimer()
      inFlight = true
      controller = typeof AbortController !== 'undefined' ? new AbortController() : null
      const url = REMOTE_SNAPSHOT_URL + (currentSid ? '?dsh_session_id=' + encodeURIComponent(currentSid) : '')
      const init = { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } }
      if (controller) init.signal = controller.signal
      fetch(url, init).then(function (res) {
        return res.json().catch(function () { return null }).then(function (json) {
          if (res.status === 404) {
            const err = new Error('HTTP 404')
            err.status = 404
            throw err
          }
          if (!res.ok) {
            const msg = json && (json.message || json.error)
            const err = new Error(msg ? String(msg) : ('HTTP ' + res.status))
            err.status = res.status
            throw err
          }
          if (!json || json.ok !== true) {
            const msg = json && (json.message || json.error)
            throw new Error(msg ? String(msg) : 'bad remote snapshot')
          }
          return json
        })
      }).then(function (json) {
        if (disposed) return
        inFlight = false
        dataRef.current = json
        setSt({ key: currentSid, data: json, error: null, loading: false })
        try {
          if (typeof callbacksRef.current.onSnapshot === 'function') callbacksRef.current.onSnapshot(json, currentSid)
        } catch (e) { /* cache/code bookkeeping must not break polling */ }
        schedule()
      }).catch(function (e) {
        if (disposed) return
        inFlight = false
        if (e && e.name === 'AbortError') return
        if (e && e.status === 404) {
          try {
            if (typeof callbacksRef.current.onUnavailable === 'function') callbacksRef.current.onUnavailable()
          } catch (err) { /* ignore */ }
          return
        }
        const msg = String((e && e.message) || e || '读取失败').slice(0, 240)
        setSt(function (prev) {
          return { key: currentSid, data: prev.key === currentSid ? prev.data : null, error: msg, loading: false }
        })
        schedule()
      })
    }
    const onVisibility = function () {
      if (disposed) return
      if (isHidden()) {
        clearTimer()
        if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
        return
      }
      // Only the selected intranet view, or a previously active snapshot
      // whose active_count is still >0, may resume polling on visible.
      // Merely having a selected session / no local snapshot is NOT reason
      // enough (it would keep the backend viewer window alive for nobody).
      if (employee === 'ds_intranet' || lastActiveCount() > 0) tick()
    }
    const nonceChanged = prevNonceRef.current !== nonce
    prevNonceRef.current = nonce
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    const immediate = nonceChanged || employee === 'ds_intranet'
    // Show "loading" only when a fetch is actually going to happen (or a
    // previously active background poll is scheduled). Switching sessions
    // while the third employee is NOT selected and last active_count===0
    // must not fetch at all.
    if (immediate || lastActiveCount() > 0) {
      setSt(function (prev) {
        if (prev.key === currentSid && prev.data) return prev
        return { key: currentSid, data: null, error: null, loading: true }
      })
    }
    if (immediate) tick()
    else schedule()
    return function () {
      disposed = true
      clearTimer()
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
    }
  }, [avail, sid, employee, nonce])

  const current = st.key === sid ? st : { key: sid, data: null, error: null, loading: avail }
  return {
    data: current.data,
    error: current.error,
    loading: !!current.loading && !current.data,
    reload: function () { setNonce(function (n) { return n + 1 }) },
    applyConnectivity: function (connectivity) {
      if (!connectivity || typeof connectivity !== 'object') return
      if (dataRef.current) dataRef.current = Object.assign({}, dataRef.current, { connectivity: connectivity })
      setSt(function (prev) {
        if (prev.key !== sid || !prev.data) return prev
        return Object.assign({}, prev, { data: Object.assign({}, prev.data, { connectivity: connectivity }) })
      })
    },
  }
}

// v3 G2 group snapshot polling: only while active (group mode), selected
// group present (or briefly without a group to fetch the list/default),
// and document visible. 1s recursive setTimeout, in-flight de-duped,
// hidden clears timer + aborts, visible ticks immediately. Old group data
// is never overwritten by loading/error states.
export function useGroupSnapshot(active, groupId, refreshKey, sourceSessionId, title) {
  const activeBool = !!active
  const gid = typeof groupId === 'string' ? groupId : ''
  const sourceId = typeof sourceSessionId === 'string' ? sourceSessionId : ''
  const titleText = typeof title === 'string' ? title : ''
  const pair = useState(function () { return { groups: [], group: null, capabilities: null, loading: false, error: null, errorStatus: 0, initialized: false } })
  const st = pair[0]
  const setSt = pair[1]
  const gidRef = useRef(gid)
  gidRef.current = gid
  useEffect(function () {
    if (!activeBool) return undefined
    let disposed = false
    let timer = null
    let controller = null
    let inFlight = false
    let reqSeq = 0
    const isHidden = function () { return typeof document !== 'undefined' && document.visibilityState === 'hidden' }
    const clearTimer = function () { if (timer) { clearTimeout(timer); timer = null } }
    const schedule = function () {
      if (disposed) return
      clearTimer()
      timer = setTimeout(tick, GROUP_POLL_MS)
    }
    const tick = function () {
      if (disposed || inFlight || isHidden()) return
      clearTimer()
      inFlight = true
      const seq = ++reqSeq
      controller = typeof AbortController !== 'undefined' ? new AbortController() : null
      const query = []
      if (gid) query.push('group_id=' + encodeURIComponent(gid))
      if (sourceId) query.push('source_session_id=' + encodeURIComponent(sourceId))
      if (titleText) query.push('title=' + encodeURIComponent(titleText))
      const url = GROUP_SNAPSHOT_URL + (query.length ? '?' + query.join('&') : '')
      Promise.resolve().then(function () {
        return getJsonSameOrigin(url, controller ? controller.signal : undefined)
      }).then(function (json) {
        if (disposed || seq !== reqSeq) return
        inFlight = false
        controller = null
        setSt(function (prev) {
          return {
            groups: Array.isArray(json.groups) ? json.groups : prev.groups,
            group: json.group && typeof json.group === 'object' ? json.group : prev.group,
            capabilities: json.capabilities && typeof json.capabilities === 'object' ? json.capabilities : prev.capabilities,
            loading: false,
            error: null,
            errorStatus: 0,
            initialized: true,
          }
        })
        schedule()
      }).catch(function (e) {
        if (disposed || seq !== reqSeq) return
        inFlight = false
        controller = null
        if (e && e.name === 'AbortError') return
        const msg = (e && e.serverMessage) || ''
        setSt(function (prev) {
          return Object.assign({}, prev, {
            loading: false,
            error: msg,
            errorStatus: (e && e.status) || 0,
            initialized: true,
          })
        })
        schedule()
      })
    }
    const onVisibility = function () {
      if (disposed) return
      if (isHidden()) {
        clearTimer()
        reqSeq += 1
        inFlight = false
        if (controller) { try { controller.abort() } catch (e) { /* ignore */ } controller = null }
        return
      }
      tick()
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    setSt(function (prev) { return Object.assign({}, prev, { loading: true, error: null, errorStatus: 0 }) })
    tick()
    return function () {
      disposed = true
      reqSeq += 1
      clearTimer()
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
    }
  }, [activeBool, gid, refreshKey, sourceId, titleText])
  return st
}

// v20 Phase 2: on-demand read-only DM progress fetcher. Never polls on a
// timer; fires only when entering group mode, switching rooms, after an
// active group run finishes (refreshTrigger), or on manual refresh().
// v8 room metadata + internal hidden-session blacklist. Polls slowly while
// visible so running/waiting badges on other rooms stay current without a
// second 1s loop; the selected room still uses useGroupSnapshot.
export function useRoomsSnapshot(active, refreshKey) {
  const activeBool = !!active
  const pair = useState({ rooms: [], hiddenSessionIds: [], loading: false, error: '', initialized: false })
  const st = pair[0]
  const setSt = pair[1]
  useEffect(function () {
    if (!activeBool) return undefined
    let disposed = false
    let timer = null
    let inFlight = false
    let controller = null
    const isHidden = function () { return typeof document !== 'undefined' && document.visibilityState === 'hidden' }
    const clearTimer = function () { if (timer) { clearTimeout(timer); timer = null } }
    const schedule = function () { if (!disposed) { clearTimer(); timer = setTimeout(tick, 4000) } }
    const tick = function () {
      if (disposed || inFlight || isHidden()) return
      clearTimer()
      inFlight = true
      controller = typeof AbortController !== 'undefined' ? new AbortController() : null
      Promise.resolve().then(function () { return getJsonSameOrigin(ROOMS_SNAPSHOT_URL, controller ? controller.signal : undefined) }).then(function (json) {
        if (disposed) return
        inFlight = false
        controller = null
        setSt({
          rooms: Array.isArray(json && json.rooms) ? json.rooms : [],
          hiddenSessionIds: Array.isArray(json && json.hiddenSessionIds) ? json.hiddenSessionIds.filter(function (x) { return typeof x === 'string' && x }) : [],
          loading: false,
          error: '',
          initialized: true,
        })
        schedule()
      }, function (e) {
        if (disposed) return
        inFlight = false
        controller = null
        if (e && e.name === 'AbortError') return
        setSt(function (prev) { return Object.assign({}, prev, { loading: false, error: (e && e.serverMessage) || '', initialized: true }) })
        schedule()
      })
    }
    const onVisibility = function () {
      if (disposed) return
      if (isHidden()) { clearTimer(); if (controller) { try { controller.abort() } catch (e) { /* ignore */ } controller = null } inFlight = false; return }
      tick()
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    setSt(function (prev) { return Object.assign({}, prev, { loading: true, error: '' }) })
    tick()
    return function () {
      disposed = true
      clearTimer()
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
    }
  }, [activeBool, refreshKey])
  return st
}

export function snapshotUrl(sessionId, legacy, turnId) {
  if (legacy || !sessionId) {
    return '/agy-panel/api/snapshot' + (turnId ? '?turn_id=' + encodeURIComponent(turnId) : '')
  }
  return '/agy-panel/api/snapshot?dsh_session_id=' + encodeURIComponent(sessionId)
}

// Single snapshot polling hook (both the employee center and the right pane).
// Visible pages only; running -> 1s, idle -> 2.5s; AbortController + cleanup;
// errors keep the previous data and surface an error string.
export function useSessionSnapshot(dshSessionId, active, options) {
  const opts = options || {}
  const legacy = !!opts.legacy
  const turnId = opts.turnId ? String(opts.turnId) : ''
  const fast = !!opts.fast
  const sessionKey = String(dshSessionId || '')
  const key = sessionKey + (legacy ? '|legacy|' + turnId : '')
  const stPair = useState(function () { return { id: key, data: null, error: null, loading: true } })
  const st = stPair[0]
  const setSt = stPair[1]
  const noncePair = useState(0)
  const nonce = noncePair[0]
  const setNonce = noncePair[1]

  useEffect(function () {
    setSt(function (prev) {
      if (prev.id === key) return prev
      return { id: key, data: null, error: null, loading: true }
    })
  }, [key])

  useEffect(function () {
    if (!active) return undefined
    let disposed = false
    let timer = null
    let controller = null
    let inFlight = false
    let lastData = null
    const url = snapshotUrl(dshSessionId, legacy, turnId)
    const isHidden = function () { return typeof document !== 'undefined' && document.visibilityState === 'hidden' }
    const clearTimer = function () {
      if (timer) { clearTimeout(timer); timer = null }
    }
    const schedule = function () {
      if (disposed) return
      clearTimer()
      const ms = (fast || isSnapshotBusy(lastData)) ? POLL_RUNNING_MS : POLL_IDLE_MS
      timer = setTimeout(tick, ms)
    }
    const tick = function () {
      if (disposed || inFlight || isHidden()) return
      clearTimer()
      inFlight = true
      controller = typeof AbortController !== 'undefined' ? new AbortController() : null
      const init = { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } }
      if (controller) init.signal = controller.signal
      fetch(url, init).then(function (res) {
        return res.json().catch(function () { return null }).then(function (json) {
          if (!res.ok) {
            const msg = json && (json.message || json.error)
            throw new Error(msg ? String(msg) : ('HTTP ' + res.status))
          }
          if (!json || json.ok === false) {
            const msg = json && (json.message || json.error)
            throw new Error(msg ? String(msg) : 'bad snapshot')
          }
          return json
        })
      }).then(function (json) {
        if (disposed) return
        inFlight = false
        lastData = json
        setSt({ id: key, data: json, error: null, loading: false })
        try {
          if (json && json.session && typeof json.session.id === 'string' && json.session.id) {
            rememberBinding(json.session.id, deriveKnownBinding(json))
          }
        } catch (e) { /* binding memory must never break the view */ }
        schedule()
      }).catch(function (e) {
        if (disposed) return
        inFlight = false
        if (e && e.name === 'AbortError') return
        const msg = String((e && e.message) || e || '读取失败').slice(0, 240)
        setSt(function (prev) {
          return { id: key, data: prev.id === key ? prev.data : null, error: msg || '读取失败', loading: false }
        })
        schedule()
      })
    }
    const onVisibility = function () {
      if (disposed) return
      if (isHidden()) { clearTimer(); return }
      tick()
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    tick()
    return function () {
      disposed = true
      clearTimer()
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
    }
  }, [key, nonce, active, fast])

  const current = st.id === key ? st : { id: key, data: null, error: null, loading: true }
  return {
    data: current.data,
    error: current.error,
    loading: !!current.loading && !current.data,
    reload: function () { setNonce(function (n) { return n + 1 }) },
  }
}

// ---------------------------------------------------------------------
// Shared visual primitives
// ---------------------------------------------------------------------
export function codexTabStatus(quotaJson, snapshot) {
  const q = quotaJson && typeof quotaJson === 'object' ? quotaJson : null
  const quota = q && q.quota && typeof q.quota === 'object' ? q.quota : null
  const s = snapshot && typeof snapshot === 'object' ? snapshot : null
  if (q && q.ok === true) {
    if (q.available === true) return { level: 'ok', key: 'codexStatusOk' }
    if (quota && quota.ok === true) {
      if (quota.code === 'cli-not-logged-in') return { level: 'warn', key: 'codexStatusLoggedOut' }
      return { level: 'warn', key: 'codexStatusNoQuota' }
    }
  }
  if (s) {
    if (s.codex_available === true) return { level: 'ok', key: 'codexStatusOk' }
    if (s.codex_logged_in === true && s.codex_available === false) return { level: 'warn', key: 'codexStatusNoQuota' }
    // backend reports codex_available/codex_logged_in=false for BOTH logged-out
    // and probe-failure; without an authoritative quota probe stay neutral.
  }
  return { level: 'idle', key: 'codexStatusUnknown' }
}
