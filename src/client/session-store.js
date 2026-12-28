import { DEFAULT_MODEL, DEFAULT_VIEW_MODE, LS_COLLAPSED, LS_LAST_EMPLOYEE, LS_MODEL, LS_NATIVE_WORKSPACE_VIEW, LS_ROOM_MODES, LS_SESSIONS_VIEW, MODEL_OPTIONS } from './i18n.js'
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
