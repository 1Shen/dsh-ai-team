// Read-only / telemetry diagnostic store for @local/dsh-ai-team.
// Persists a strictly whitelisted, secret-free runtime snapshot to
// `<bridgeDir>/desktop-diag.json` so local agents (e.g., agy-dsh-mcp) can
// inspect loaded version, Host services, DOM geometry/computed styles, and
// recent sanitized client errors without touching credentials or transcripts.
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { checkRequest, ROUTE_PREFIX } from './host.js'

export const DIAG_WRITE_PATH = ROUTE_PREFIX + '/api/diag/report'
export const DIAG_READ_PATH = ROUTE_PREFIX + '/api/diag'
const MAX_DIAG_BODY_BYTES = 128 * 1024
const MAX_DOM_ITEMS = 24
const MAX_ERRORS = 50
const MAX_PROBE_EVENTS = 20
const MAX_PROBE_STACK = 12

const SENSITIVE_PATTERNS = [
  /Bearer\s+[A-Za-z0-9._~+/=-]{8,}/gi,
  /\bsk-[A-Za-z0-9_-]{12,}\b/g,
  /\/relay\s+[0-9]{6,12}\b/gi,
  /(?:api[_-]?key|token|secret|password|passwd|cookie|authorization)\s*[:=]\s*['"]?[^\s'",;]{6,}/gi,
  /-----BEGIN [A-Z0-9 ]+-----/g,
]

function sanitizeText(value, maxLen = 320) {
  let s = typeof value === 'string' ? value : String(value ?? '')
  s = s.replace(/[\r\n\t]+/g, ' ').trim()
  for (const re of SENSITIVE_PATTERNS) {
    s = s.replace(re, '[REDACTED]')
  }
  if (s.length > maxLen) s = s.slice(0, maxLen) + '…'
  return s
}

function finiteNum(v) {
  const n = Number(v)
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null
}

function shortStr(v, maxLen = 64) {
  if (typeof v !== 'string') return null
  const s = v.trim()
  return s ? sanitizeText(s, maxLen) : null
}

function sanitizeDomMetrics(list) {
  if (!Array.isArray(list)) return []
  const out = []
  const styleKeys = [
    'display', 'visibility', 'borderRadius', 'backgroundColor', 'boxShadow',
    'outline', 'border', 'padding', 'fontSize', 'lineHeight', 'color', 'caretColor',
  ]
  for (let i = 0; i < list.length && out.length < MAX_DOM_ITEMS; i++) {
    const item = list[i]
    if (!item || typeof item !== 'object') continue
    const key = shortStr(item.key, 48)
    const selector = shortStr(item.selector, 96)
    if (!key || !selector) continue
    const present = item.present === true
    let rect = null
    if (present && item.rect && typeof item.rect === 'object') {
      rect = {
        x: finiteNum(item.rect.x),
        y: finiteNum(item.rect.y),
        width: finiteNum(item.rect.width),
        height: finiteNum(item.rect.height),
      }
    }
    let style = null
    if (present && item.style && typeof item.style === 'object') {
      style = {}
      for (const sk of styleKeys) {
        if (typeof item.style[sk] === 'string') {
          style[sk] = sanitizeText(item.style[sk], 160)
        }
      }
    }
    out.push({ key, selector, present, rect, style })
  }
  return out
}

function sanitizeErrors(list, fallbackIso) {
  if (!Array.isArray(list)) return []
  const out = []
  for (let i = 0; i < list.length; i++) {
    const e = list[i]
    if (!e || typeof e !== 'object') continue
    const msg = sanitizeText(e.message || '', 320)
    if (!msg) continue
    out.push({
      at: shortStr(e.at, 40) || fallbackIso,
      source: shortStr(e.source, 32) || 'client',
      message: msg,
      ...(shortStr(e.component, 48) ? { component: shortStr(e.component, 48) } : {}),
    })
  }
  return out.slice(-MAX_ERRORS)
}

function sanitizeProbePanel(value) {
  if (value === null || value === undefined) return null
  return shortStr(String(value), 48)
}

function sanitizeProbeKeys(list) {
  if (!Array.isArray(list)) return []
  const out = []
  for (let i = 0; i < list.length && out.length < 24; i++) {
    const k = shortStr(list[i], 64)
    if (k) out.push(k)
  }
  return out
}

function sanitizeProbeStack(list) {
  if (!Array.isArray(list)) return []
  const out = []
  for (let i = 0; i < list.length && out.length < MAX_PROBE_STACK; i++) {
    if (typeof list[i] !== 'string' || !list[i].trim()) continue
    out.push(sanitizeText(list[i], 220))
  }
  return out
}

function sanitizeProbeJump(raw, fallbackIso) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const jump = {
    at: shortStr(raw.at, 40) || fallbackIso,
    from: sanitizeProbePanel(raw.from),
    to: sanitizeProbePanel(raw.to),
    reason: shortStr(raw.reason, 48) || 'unknown',
    plugin_triggered: raw.plugin_triggered === true,
    landing_session_id: shortStr(raw.landing_session_id, 80),
    stack: sanitizeProbeStack(raw.stack),
  }
  if (Array.isArray(raw.select_stack)) jump.select_stack = sanitizeProbeStack(raw.select_stack)
  if (Array.isArray(raw.main_slots_stack)) jump.main_slots_stack = sanitizeProbeStack(raw.main_slots_stack)
  if (Array.isArray(raw.main_keys)) jump.main_keys = sanitizeProbeKeys(raw.main_keys)
  if (typeof raw.plugin_intent === 'string' && raw.plugin_intent.trim()) jump.plugin_intent = shortStr(raw.plugin_intent, 48)
  return jump
}

function sanitizePanelProbe(raw, fallbackIso) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const events = []
  if (Array.isArray(raw.events)) {
    for (let i = 0; i < raw.events.length && events.length < MAX_PROBE_EVENTS; i++) {
      const e = raw.events[i]
      if (!e || typeof e !== 'object' || Array.isArray(e)) continue
      const ev = {
        seq: finiteNum(e.seq),
        at: shortStr(e.at, 40) || fallbackIso,
        kind: shortStr(e.kind, 32) || 'event',
        from: sanitizeProbePanel(e.from),
        to: sanitizeProbePanel(e.to),
      }
      if (typeof e.reason === 'string' && e.reason.trim()) ev.reason = shortStr(e.reason, 48)
      if (typeof e.plugin_triggered === 'boolean') ev.plugin_triggered = e.plugin_triggered
      if (typeof e.landing_session_id === 'string' && e.landing_session_id.trim()) ev.landing_session_id = shortStr(e.landing_session_id, 80)
      if (Array.isArray(e.keys)) ev.keys = sanitizeProbeKeys(e.keys)
      if (Array.isArray(e.stack)) ev.stack = sanitizeProbeStack(e.stack)
      if (Array.isArray(e.select_stack)) ev.select_stack = sanitizeProbeStack(e.select_stack)
      if (Array.isArray(e.main_slots_stack)) ev.main_slots_stack = sanitizeProbeStack(e.main_slots_stack)
      if (typeof e.plugin_intent === 'string' && e.plugin_intent.trim()) ev.plugin_intent = shortStr(e.plugin_intent, 48)
      events.push(ev)
    }
  }
  return {
    installed_at: shortStr(raw.installed_at, 40),
    active_panel_id: sanitizeProbePanel(raw.active_panel_id),
    last_jump: sanitizeProbeJump(raw.last_jump, fallbackIso),
    events,
  }
}

function atomicWriteJson(filePath, data) {
  const dir = path.dirname(filePath)
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  const tmpPath = `${filePath}.tmp-${process.pid}-${crypto.randomBytes(3).toString('hex')}`
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8')
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      fs.renameSync(tmpPath, filePath)
      return true
    } catch (e) {
      if (e && (e.code === 'EPERM' || e.code === 'EACCES' || e.code === 'EBUSY')) {
        const until = Date.now() + 15 * (attempt + 1)
        while (Date.now() < until) { /* wait briefly on Windows */ }
        continue
      }
      break
    }
  }
  try { fs.unlinkSync(tmpPath) } catch { /* ignore */ }
  return false
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  })
}

export function createDiagStore(bridgeDir, { pluginVersion = null, now = Date.now } = {}) {
  const filePath = path.join(bridgeDir, 'desktop-diag.json')
  const state = {
    version: 1,
    updated_at: new Date(now()).toISOString(),
    host: {
      plugin_version: shortStr(pluginVersion, 32),
      pid: process.pid,
      node_version: process.version,
      started_at: new Date(now()).toISOString(),
      updated_at: new Date(now()).toISOString(),
      web_protocol: null,
      web_port: null,
      services: {},
      rooms_count: 0,
      // Redacted ChatGPT (Codex) readiness booleans only; never accountId,
      // tokens, paths, stderr or login text. null = not probed yet.
      codex_available: null,
      codex_logged_in: null,
      codex_quota_ok: null,
    },
    client: null,
  }
  let errorRing = []

  function persist() {
    state.updated_at = new Date(now()).toISOString()
    try {
      atomicWriteJson(filePath, state)
    } catch { /* best-effort telemetry, never break host */ }
  }

  function updateHost(patch = {}) {
    const ts = new Date(now()).toISOString()
    if (typeof patch.web_protocol === 'string') state.host.web_protocol = shortStr(patch.web_protocol, 16)
    if (Number.isInteger(patch.web_port) && patch.web_port > 0) state.host.web_port = patch.web_port
    if (Number.isInteger(patch.rooms_count) && patch.rooms_count >= 0) state.host.rooms_count = patch.rooms_count
    for (const key of ['codex_available', 'codex_logged_in', 'codex_quota_ok']) {
      if (typeof patch[key] === 'boolean' || patch[key] === null) state.host[key] = patch[key]
    }
    if (patch.services && typeof patch.services === 'object') {
      const clean = {}
      for (const [k, v] of Object.entries(patch.services)) {
        if (/^[a-zA-Z0-9._-]{1,48}$/.test(k)) clean[k] = Boolean(v)
      }
      state.host.services = clean
    }
    state.host.updated_at = ts
    persist()
    return state.host
  }

  function recordClientReport(body = {}) {
    const ts = new Date(now()).toISOString()
    const incomingErrors = sanitizeErrors(body.errors, ts)
    if (incomingErrors.length > 0) {
      // Deduplicate consecutive identical messages within the same report
      for (const err of incomingErrors) {
        const last = errorRing[errorRing.length - 1]
        if (!last || last.message !== err.message || last.at !== err.at) {
          errorRing.push(err)
        }
      }
      if (errorRing.length > MAX_ERRORS) errorRing = errorRing.slice(-MAX_ERRORS)
    }

    const viewport = body.viewport && typeof body.viewport === 'object' ? {
      width: finiteNum(body.viewport.width),
      height: finiteNum(body.viewport.height),
      dpr: finiteNum(body.viewport.dpr),
    } : null

    const active = body.active && typeof body.active === 'object' ? {
      panel: shortStr(body.active.panel, 32),
      employee: shortStr(body.active.employee, 32),
      group_mode: body.active.group_mode === true,
      room_mode: shortStr(body.active.room_mode, 32),
      layout_mode: shortStr(body.active.layout_mode, 24),
      has_session: body.active.has_session === true,
      // v22: ChatGPT (Codex) readiness booleans only; never credentials,
      // accountId, raw errors or paths. Non-boolean input is discarded.
      codex_available: typeof body.active.codex_available === 'boolean' ? body.active.codex_available : null,
      codex_logged_in: typeof body.active.codex_logged_in === 'boolean' ? body.active.codex_logged_in : null,
      codex_quota_ok: typeof body.active.codex_quota_ok === 'boolean' ? body.active.codex_quota_ok : null,
    } : null

    const slots = {}
    if (body.slots && typeof body.slots === 'object') {
      for (const [k, v] of Object.entries(body.slots)) {
        if (/^[a-zA-Z0-9._-]{1,64}$/.test(k)) slots[k] = Boolean(v)
      }
    }

    const incomingProbe = sanitizePanelProbe(body.panel_probe, ts)
    const prevProbe = state.client && state.client.panel_probe ? state.client.panel_probe : null
    state.client = {
      reported_at: ts,
      reason: shortStr(body.reason, 32) || 'heartbeat',
      theme: body.theme === 'dark' || body.theme === 'light' ? body.theme : 'unknown',
      viewport,
      active,
      slots,
      dom_metrics: sanitizeDomMetrics(body.dom_metrics),
      errors: errorRing.slice(-MAX_ERRORS),
      panel_probe: incomingProbe || prevProbe,
    }
    persist()
    return state.client
  }

  function snapshot() {
    return JSON.parse(JSON.stringify(state))
  }

  return { filePath, updateHost, recordClientReport, snapshot }
}

export function createDiagResource({ diagStore, server, refreshHost = null }) {
  return async function diagResource(request) {
    const port = typeof server?.getPort === 'function' ? server.getPort() : undefined
    const protocol = typeof server?.getProtocol === 'function' ? server.getProtocol() : 'http:'
    const method = String(request?.method || 'GET').toUpperCase()
    const rejection = checkRequest(request, { port, protocol })
    if (rejection) {
      return jsonResponse({ ok: false, code: 'FORBIDDEN', message: '请求被拒绝' }, rejection)
    }
    let url
    try { url = new URL(request.url) } catch { return jsonResponse({ ok: false, code: 'BAD_REQUEST', message: '请求格式不正确' }, 400) }
    const sub = url.pathname.startsWith(ROUTE_PREFIX) ? url.pathname.slice(ROUTE_PREFIX.length) : url.pathname

    if (method === 'GET' || method === 'HEAD') {
      if (sub === '/api/diag') {
        if (typeof refreshHost === 'function') { try { refreshHost() } catch { /* ignore */ } }
        return jsonResponse({ ok: true, diag: diagStore.snapshot() }, 200)
      }
      return jsonResponse({ ok: false, code: 'NOT_FOUND', message: '接口不存在' }, 404)
    }

    if (sub === '/api/diag/report') {
      const contentLength = request.headers.get('content-length')
      if (contentLength !== null && Number(contentLength) > MAX_DIAG_BODY_BYTES) {
        return jsonResponse({ ok: false, code: 'PAYLOAD_TOO_LARGE', message: '诊断数据过大' }, 413)
      }
      let raw = ''
      try { raw = await request.text() } catch { return jsonResponse({ ok: false, code: 'BAD_REQUEST', message: '请求格式不正确' }, 400) }
      if (Buffer.byteLength(raw, 'utf8') > MAX_DIAG_BODY_BYTES) {
        return jsonResponse({ ok: false, code: 'PAYLOAD_TOO_LARGE', message: '诊断数据过大' }, 413)
      }
      let body = null
      try { body = raw.trim() ? JSON.parse(raw) : {} } catch { return jsonResponse({ ok: false, code: 'BAD_REQUEST', message: '请求格式不正确' }, 400) }
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return jsonResponse({ ok: false, code: 'BAD_REQUEST', message: '请求格式不正确' }, 400)
      }
      if (typeof refreshHost === 'function') { try { refreshHost() } catch { /* ignore */ } }
      diagStore.recordClientReport(body)
      return jsonResponse({ ok: true }, 200)
    }

    return jsonResponse({ ok: false, code: 'NOT_FOUND', message: '接口不存在' }, 404)
  }
}
