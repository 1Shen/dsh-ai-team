// Pure data/guard helpers for the employee center Host half (same plugin as the
// Antigravity observability panel). No Cordis imports here, so the module can
// be exercised directly by tests.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { StringDecoder } from 'node:string_decoder'
import { fileURLToPath } from 'node:url'

export const ROUTE_PREFIX = '/agy-panel'
export const SNAPSHOT_VERSION = 1
export const MAX_TIMELINE_ITEMS = 200
export const MAX_TEXT_CHARS = 8192
export const MAX_ARGS_CHARS = 4096
export const MAX_JOBS = 50
export const MAX_MESSAGE_CHARS = 30000
export const MAX_BODY_BYTES = 1024 * 1024
export const MAX_TURN_CACHE = 300
export const MAX_JOB_CACHE = 500
export const JOBS_CACHE_TTL_MS = 5000
export const DEFAULT_RELAY_PATH = fileURLToPath(new URL('./bridge/relay.py', import.meta.url))
export const SESSION_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/
export const MODEL_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,80}$/
const TURN_ID_RE = /^[A-Za-z0-9._-]{1,100}$/
const PLUGIN_DIR = path.dirname(fileURLToPath(import.meta.url))

export function resolveRelayPath(config) {
  const fromConfig = config && typeof config.relayPath === 'string' ? config.relayPath.trim() : ''
  if (fromConfig) return fromConfig
  const fromEnv = typeof process.env.DSH_GEMINI_RELAY_PATH === 'string' ? process.env.DSH_GEMINI_RELAY_PATH.trim() : ''
  return fromEnv || DEFAULT_RELAY_PATH
}

export function pythonCandidates() {
  const list = []
  if (process.env.DSH_GEMINI_PYTHON) list.push(process.env.DSH_GEMINI_PYTHON)
  list.push('python')
  const local = process.env.LOCALAPPDATA
  if (local) {
    for (const dir of ['Python312', 'Python313', 'Python311', 'Python310']) {
      list.push(path.join(local, 'Programs', 'Python', dir, 'python.exe'))
    }
  }
  return [...new Set(list)]
}

export function defaultBridgeDir() {
  const home = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
  return process.env.DSH_AGY_BRIDGE_DIR || path.join(home, 'agy-bridge')
}

export function resolveBridgeDir(config) {
  const raw = config && typeof config.bridgeDir === 'string' ? config.bridgeDir.trim() : ''
  if (!raw) return defaultBridgeDir()
  if (raw === '~' || raw.startsWith('~/') || raw.startsWith('~\\')) {
    return path.join(os.homedir(), raw.slice(2))
  }
  return path.resolve(raw)
}

export function truncateText(value, max = MAX_TEXT_CHARS) {
  const text = typeof value === 'string' ? value : String(value ?? '')
  if (text.length <= max) return { text, truncated: false }
  return { text: text.slice(0, max) + '\n…[已截断，原文共 ' + String(text.length) + ' 字符]', truncated: true }
}

function safeJson(value) {
  try { return JSON.stringify(value) } catch { return String(value) }
}

function readJsonFile(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return null }
}

function readTextFile(file) {
  try { return fs.readFileSync(file, 'utf8') } catch { return null }
}

function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false
  try {
    process.kill(pid, 0)
    return true
  } catch (e) {
    return !!e && e.code === 'EPERM'
  }
}

function previewOf(text, max = 160) {
  const flat = String(text || '').replace(/\s+/g, ' ').trim()
  return flat.length > max ? flat.slice(0, max) + '…' : flat
}

function obj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v) ? v : null }

/**
 * Check a custom-route request without relying on the outer framework fence.
 * @param {Request} request Fetch Request created by the Host webServer.
 * @param {{port?: number, protocol?: string}} opts Bound webServer port/protocol.
 * @returns {number} 0 when accepted, otherwise the HTTP status to answer.
 */
export function checkRequest(request, opts = {}) {
  if (!request || typeof request.headers?.get !== 'function') return 403
  const method = String(request.method || 'GET').toUpperCase()
  if (method !== 'GET' && method !== 'HEAD' && method !== 'POST') return 405
  const protocol = opts.protocol === 'https:' ? 'https:' : 'http:'
  const expectedPort = Number.isInteger(opts.port) && opts.port > 0 ? opts.port : null
  if (expectedPort === null) return 503
  const host = request.headers.get('host') || ''
  if (!host || /[\s/@\\?#]/.test(host)) return 403
  let authority
  try { authority = new URL(protocol + '//' + host) } catch { return 403 }
  if (authority.username || authority.password) return 403
  const hostname = authority.hostname.toLowerCase()
  const loopback = hostname === 'localhost' || hostname === '[::1]' || /^127(?:\.\d{1,3}){3}$/.test(hostname)
  if (!loopback) return 403
  const hostPort = authority.port || (protocol === 'https:' ? '443' : '80')
  if (hostPort !== String(expectedPort)) return 403
  const origin = request.headers.get('origin')
  if (method === 'POST') {
    // State-changing requests: browsers send Origin; any present Origin must
    // be same-origin (null/mismatch rejected below). The installed DSH Desktop
    // transport forwards renderer fetch() without an Origin header, so a
    // missing Origin is accepted only together with a non-simple custom header
    // (cross-origin script would need a CORS preflight this server never grants).
    if (origin === null) {
      if (request.headers.get('x-dsh-employee-center') !== '1') return 403
    } else if (!origin || origin === 'null') {
      return 403
    }
  }
  if (origin !== null) {
    if (origin === 'null' || !origin) return 403
    let parsed
    try { parsed = new URL(origin) } catch { return 403 }
    if (parsed.origin !== authority.origin) return 403
  }
  const referer = request.headers.get('referer')
  if (referer) {
    try {
      if (new URL(referer).origin !== authority.origin) return 403
    } catch { return 403 }
  }
  const site = request.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin' && site !== 'none') return 403
  if (method === 'POST') {
    const contentType = request.headers.get('content-type') || ''
    const mediaType = contentType.split(';')[0].trim().toLowerCase()
    if (mediaType !== 'application/json') return 415
  }
  return 0
}

/**
 * Normalize raw agy stream-json events into timeline items the Client renders.
 * Unknown events/fields are ignored; raw events stay untouched in events.jsonl.
 */
export function normalizeTurn(eventsText, meta = {}) {
  const items = []
  const assistantByStep = new Map()
  const toolByStep = new Map()
  let resultPayload = null
  let eventCount = 0
  let lastStepUsage = null
  const lines = String(eventsText || '').split(/\r?\n/)

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) continue
    let objEvent
    try { objEvent = JSON.parse(line) } catch { continue }
    if (!obj(objEvent)) continue
    eventCount += 1
    const ev = objEvent.event
    if (ev === 'step_update') {
      const s = obj(objEvent.step_update)
      if (!s) continue
      const st = Number.isFinite(s.step_index) ? s.step_index : null
      const state = typeof s.state === 'string' ? s.state : ''
      const type = typeof s.step_type === 'string' ? s.step_type : ''
      if (s.usage && state === 'DONE') lastStepUsage = s.usage

      if (type === 'agent_response') {
        const delta = typeof s.text_delta === 'string' ? s.text_delta : ''
        if (!delta && state !== 'ACTIVE') continue
        let item = assistantByStep.get(st)
        if (!item) {
          item = { kind: 'assistant', step_index: st, text: '', state, streaming: state === 'ACTIVE', final: false, text_truncated: false }
          assistantByStep.set(st, item)
          items.push(item)
        }
        if (delta) item.text += delta
        if (state) {
          item.state = state
          item.streaming = state === 'ACTIVE'
        }
        if (Number.isFinite(s.duration_seconds)) item.duration_seconds = s.duration_seconds
        continue
      }

      if (type === 'tool') {
        const ti = obj(s.tool_info) || {}
        let item = toolByStep.get(st)
        if (!item) {
          item = {
            kind: 'tool', step_index: st, state: 'running', streaming: true,
            display_name: 'tool', name: null, server: null, tool: null,
            args: null, args_text: '', args_truncated: false,
            output: '', output_truncated: false, related_job_id: null,
          }
          toolByStep.set(st, item)
          items.push(item)
        }
        const params = obj(ti.parameters)
        if (params && typeof params.ToolName === 'string' && params.ToolName) {
          const server = typeof params.ServerName === 'string' ? params.ServerName : ''
          item.server = server || null
          item.tool = params.ToolName
          item.name = params.ToolName
          item.display_name = server ? server + ' · ' + params.ToolName : params.ToolName
          item.args = params.Arguments !== undefined ? params.Arguments : null
        } else {
          const name = (typeof ti.name === 'string' && ti.name) || (typeof s.tool_name === 'string' && s.tool_name) || item.name || 'tool'
          item.name = name
          item.tool = name
          if (!item.display_name || item.display_name === 'tool') item.display_name = name
          item.args = params !== null ? params : null
        }
        if (item.args !== null && item.args !== undefined) {
          const a = truncateText(safeJson(item.args), MAX_ARGS_CHARS)
          item.args_text = a.text
          item.args_truncated = a.truncated
        }
        if (state === 'DONE') { item.state = 'done'; item.streaming = false }
        else if (state === 'ACTIVE') { item.state = 'running'; item.streaming = true }
        else if (state && state !== 'DONE' && state !== 'ACTIVE') { item.state = state.toLowerCase(); item.streaming = false }
        if (Number.isFinite(s.duration_seconds)) item.duration_seconds = s.duration_seconds
        if (typeof ti.output === 'string') {
          const out = truncateText(ti.output, MAX_TEXT_CHARS)
          item.output = out.text
          item.output_truncated = out.truncated
          try {
            const parsed = JSON.parse(ti.output)
            if (obj(parsed) && typeof parsed.job_id === 'string' && /^job-[A-Za-z0-9-]+$/.test(parsed.job_id)) item.related_job_id = parsed.job_id
          } catch { /* output is not JSON; keep it as text */ }
        } else if (ti.output !== undefined && ti.output !== null) {
          const out = truncateText(safeJson(ti.output), MAX_TEXT_CHARS)
          item.output = out.text
          item.output_truncated = out.truncated
        }
        if (typeof s.error === 'string' && s.error) item.error = s.error
        else if (typeof ti.error === 'string' && ti.error) item.error = ti.error
        continue
      }

      if (type === 'error_message') {
        const txt = [s.error, s.message, s.error_code, s.text_delta].find(v => typeof v === 'string' && v.trim())
        if (txt) {
          const t = truncateText(txt)
          items.push({ kind: 'error', step_index: st, state, text: t.text, text_truncated: t.truncated })
        }
        continue
      }
      // user_input and any unknown step_type are not rendered; unknown shapes never throw.
      continue
    }
    if (ev === 'result') {
      const r = obj(objEvent.result)
      if (r) resultPayload = r
    }
  }

  const metaResponse = meta && typeof meta.response === 'string' ? meta.response : ''
  const resultResponse = resultPayload && typeof resultPayload.response === 'string' ? resultPayload.response : ''
  const finalResponse = resultResponse || metaResponse || null
  const nonEmptyAssistants = items.filter(i => i.kind === 'assistant' && i.text.trim())
  if (finalResponse !== null && finalResponse !== '') {
    let target = nonEmptyAssistants.length ? nonEmptyAssistants[nonEmptyAssistants.length - 1] : null
    if (!target) {
      target = { kind: 'assistant', step_index: null, text: '', state: 'DONE', streaming: false, final: true, text_truncated: false }
      items.push(target)
      nonEmptyAssistants.push(target)
    }
    const t = truncateText(finalResponse, MAX_TEXT_CHARS)
    target.text = t.text
    target.text_truncated = t.truncated
    target.streaming = false
    target.final = true
  } else if (nonEmptyAssistants.length) {
    nonEmptyAssistants[nonEmptyAssistants.length - 1].final = true
  }

  // Drop empty assistant placeholders that are no longer streaming; truncate oversize accumulated text.
  let timeline = []
  for (const item of items) {
    if (item.kind === 'assistant') {
      if (!item.text && !item.streaming) continue
      if (item.text.length > MAX_TEXT_CHARS) {
        const t = truncateText(item.text, MAX_TEXT_CHARS)
        item.text = t.text
        item.text_truncated = true
      }
    } else if (item.kind === 'error') {
      if (!item.text) continue
    }
    timeline.push(item)
  }
  let truncated = false
  if (timeline.length > MAX_TIMELINE_ITEMS) {
    timeline = timeline.slice(timeline.length - MAX_TIMELINE_ITEMS)
    truncated = true
  }
  return { timeline, timeline_truncated: truncated, event_count: eventCount, result_seen: !!resultPayload, last_step_usage: lastStepUsage, final_status: resultPayload ? resultPayload.status : null }
}

function readTurnMeta(turnsDir, turnId) {
  if (typeof turnId !== 'string' || !/^[A-Za-z0-9._-]{1,100}$/.test(turnId) || turnId.includes('..')) return null
  return readJsonFile(path.join(turnsDir, turnId, 'meta.json'))
}

function effectiveTurnStatus(meta, indexEntry) {
  const m = obj(meta) || {}
  const idx = obj(indexEntry) || {}
  let status = typeof m.status === 'string' ? m.status : (typeof idx.status === 'string' ? idx.status : 'failed')
  let error = typeof m.error === 'string' && m.error ? m.error : (typeof idx.error === 'string' && idx.error ? idx.error : null)
  let finishedAt = m.finished_at || idx.finished_at || null
  let stale = false
  if (status === 'running' && !finishedAt) {
    const pid = Number.isInteger(m.relay_pid) ? m.relay_pid : idx.pid
    const startedMs = Date.parse(m.started_at || idx.started_at || '')
    const graceOk = !Number.isFinite(startedMs) || Date.now() - startedMs > 2000
    if (Number.isInteger(pid) && pid > 0 && graceOk && !isPidAlive(pid)) {
      status = 'failed'
      stale = true
      error = error || 'relay 进程已退出，未收到最终结果'
    }
  }
  if (!finishedAt && (status === 'completed' || status === 'failed' || status === 'cancelled')) {
    finishedAt = idx.finished_at || null
  }
  return { status, error, finishedAt, stale }
}

function summarizeTurn(turnId, indexEntry, meta) {
  const m = obj(meta) || {}
  const idx = obj(indexEntry) || {}
  const eff = effectiveTurnStatus(meta, indexEntry)
  const prompt = typeof m.user_text === 'string' ? m.user_text : ''
  return {
    turn_id: turnId,
    conversation_id: m.conversation_id || idx.conversation_id || null,
    status: eff.status,
    started_at: m.started_at || idx.started_at || null,
    finished_at: eff.finishedAt,
    cwd: m.cwd || idx.cwd || null,
    error: eff.error,
    stale: eff.stale,
    prompt_preview: previewOf(prompt || idx.prompt_preview || ''),
    usage: m.usage && typeof m.usage === 'object' ? m.usage : null,
    duration_seconds: Number.isFinite(m.duration_seconds) ? m.duration_seconds : null,
  }
}

function effectiveJobStatus(meta) {
  const m = obj(meta) || {}
  let status = typeof m.status === 'string' && m.status ? m.status : 'failed'
  let error = typeof m.error === 'string' && m.error ? m.error : null
  let finishedAt = m.finished_at || null
  let stale = false
  if (status === 'running' && !finishedAt) {
    const pid = m.pid
    const startedMs = Date.parse(m.created_at || '')
    const graceOk = !Number.isFinite(startedMs) || Date.now() - startedMs > 4000
    if (Number.isInteger(pid) && pid > 0 && graceOk && !isPidAlive(pid)) {
      status = 'failed'
      stale = true
      error = error || 'DSH 任务进程已退出，未收到最终事件'
    }
  }
  if (!finishedAt && (status === 'completed' || status === 'failed' || status === 'cancelled')) {
    finishedAt = m.updated_at || null
  }
  return { status, error, finishedAt, stale }
}

function recoverJobFromEvents(dir) {
  const evPath = path.join(dir, 'events.jsonl')
  let text = null
  let mtimeIso = null
  try {
    const st = fs.statSync(evPath)
    if (!st.isFile() || st.size <= 0) return null
    mtimeIso = new Date(st.mtimeMs).toISOString()
    const maxBytes = 4 * 1024 * 1024
    if (st.size <= maxBytes) {
      text = fs.readFileSync(evPath, 'utf8')
    } else {
      const fd = fs.openSync(evPath, 'r')
      try {
        const buf = Buffer.alloc(maxBytes)
        const n = fs.readSync(fd, buf, 0, maxBytes, st.size - maxBytes)
        text = buf.subarray(0, n).toString('utf8')
      } finally {
        try { fs.closeSync(fd) } catch { /* ignore */ }
      }
    }
  } catch {
    return null
  }
  if (!text) return null
  let finalText = ''
  let finalStatus = null
  let finalError = null
  let finalReason = null
  let finalTime = null
  let sessionId = null
  const lines = text.split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line || line[0] !== '{') continue
    let ev
    try { ev = JSON.parse(line) } catch { continue }
    if (!obj(ev)) continue
    if (typeof ev.session_id === 'string' && ev.session_id) sessionId = ev.session_id
    else if (typeof ev.sessionId === 'string' && ev.sessionId) sessionId = ev.sessionId
    const t = typeof ev.type === 'string' ? ev.type : (typeof ev.event === 'string' ? ev.event : '')
    if (t === 'final' || t === 'result') {
      const txt = typeof ev.text === 'string' ? ev.text
        : (typeof ev.final_text === 'string' ? ev.final_text
          : (typeof ev.response === 'string' ? ev.response
            : (typeof ev.content === 'string' ? ev.content : '')))
      if (txt) finalText = txt
      if (ev.reason !== undefined) finalReason = ev.reason
      if (typeof ev.timestamp === 'string' && ev.timestamp) finalTime = ev.timestamp
      else if (typeof ev.time === 'string' && ev.time) finalTime = ev.time
      const reasonKind = obj(ev.reason) ? ev.reason.kind : (typeof ev.reason === 'string' ? ev.reason : '')
      if (ev.ok === false || (typeof ev.status === 'string' && ev.status === 'error') || reasonKind === 'error' || reasonKind === 'failed') {
        finalStatus = 'failed'
        if (typeof ev.error === 'string' && ev.error) finalError = ev.error
      } else if (reasonKind === 'aborted' || reasonKind === 'cancelled') {
        finalStatus = 'cancelled'
      } else {
        finalStatus = 'completed'
      }
    } else if (t === 'error' && !finalStatus) {
      if (typeof ev.message === 'string' && ev.message) finalError = ev.message
      else if (typeof ev.error === 'string' && ev.error) finalError = ev.error
    }
  }
  if (!finalStatus && !finalText) return null
  return {
    status: finalStatus || 'completed',
    answer: finalText,
    error: finalError,
    reason: finalReason,
    finishedAt: finalTime || mtimeIso,
    sessionId,
  }
}

function readJob(runsDir, dirName, meta) {
  const m = obj(meta) || {}
  const eff = effectiveJobStatus(m)
  const dir = path.join(runsDir, dirName)
  const prompt = readTextFile(path.join(dir, 'prompt.txt'))
  let status = eff.status
  let stale = eff.stale
  let error = eff.error
  let finishedAt = eff.finishedAt
  let answer = typeof m.final_text === 'string' ? m.final_text : ''
  let reason = m.reason
  let sessionId = typeof m.session_id === 'string' && m.session_id ? m.session_id : null
  // P1-7: detached background dsh_run jobs may finish after the MCP server exits,
  // writing their final event to events.jsonl without updating meta.json.
  if (stale || (status === 'completed' && !answer)) {
    const recovered = recoverJobFromEvents(dir)
    if (recovered) {
      if (stale) {
        status = recovered.status
        stale = false
        error = recovered.status === 'completed' ? null : (recovered.error || error)
        if (recovered.finishedAt) finishedAt = recovered.finishedAt
      }
      if (!answer && recovered.answer) answer = recovered.answer
      if (reason === undefined && recovered.reason !== null) reason = recovered.reason
      if (!sessionId && recovered.sessionId) sessionId = recovered.sessionId
    }
  }
  return {
    job_id: typeof m.job_id === 'string' && m.job_id ? m.job_id : dirName,
    session_id: sessionId,
    status,
    stale,
    created_at: m.created_at || null,
    updated_at: m.updated_at || null,
    finished_at: finishedAt,
    cwd: m.cwd || null,
    permission_mode: m.permission_mode || null,
    exit_code: Number.isFinite(m.exit_code) ? m.exit_code : null,
    error,
    reason_kind: obj(reason) ? (reason.kind ?? null) : (typeof reason === 'string' ? reason : null),
    task: prompt !== null ? prompt : (typeof m.task_preview === 'string' ? m.task_preview : ''),
    answer,
  }
}

export function createBridgeReader(bridgeDir) {
  const root = path.resolve(bridgeDir)
  const statePath = path.join(root, 'relay-state.json')
  const turnsDir = path.join(root, 'turns')
  const runsDir = path.join(root, 'runs')

  function snapshot(requestedTurnId) {
    const stateRaw = readJsonFile(statePath)
    const state = obj(stateRaw) || { version: 1, conversation_id: null, active_turn: null, turns: [] }
    const indexTurns = Array.isArray(state.turns) ? state.turns.filter(t => obj(t) && typeof t.turn_id === 'string') : []
    const indexById = new Map(indexTurns.map(t => [t.turn_id, t]))

    const turns = []
    for (const idx of indexTurns.slice(0, 50)) {
      const meta = readTurnMeta(turnsDir, idx.turn_id)
      turns.push(summarizeTurn(idx.turn_id, idx, meta))
    }

    let activeIndex = obj(state.active_turn)
    if (!activeIndex && indexTurns.length) activeIndex = indexTurns[0]
    let activeTurn = null
    if (activeIndex && typeof activeIndex.turn_id === 'string') {
      const meta = readTurnMeta(turnsDir, activeIndex.turn_id)
      activeTurn = summarizeTurn(activeIndex.turn_id, activeIndex, meta)
    }

    let selectedId = null
    let turnError = null
    if (typeof requestedTurnId === 'string' && requestedTurnId.trim()) {
      const wanted = requestedTurnId.trim()
      if (!indexById.has(wanted)) turnError = '找不到该轮次'
      else selectedId = wanted
    }
    if (!selectedId) {
      if (activeIndex && typeof activeIndex.turn_id === 'string') selectedId = activeIndex.turn_id
      else if (indexTurns.length) selectedId = indexTurns[0].turn_id
    }

    let currentTurn = null
    if (selectedId) {
      const metaRaw = readTurnMeta(turnsDir, selectedId)
      if (obj(metaRaw)) {
        const idx = indexById.get(selectedId) || null
        const eff = effectiveTurnStatus(metaRaw, idx)
        const promptFile = readTextFile(path.join(turnsDir, selectedId, 'prompt.txt'))
        const prompt = promptFile !== null ? promptFile : (typeof metaRaw.user_text === 'string' ? metaRaw.user_text : '')
        const eventsText = readTextFile(path.join(turnsDir, selectedId, 'events.jsonl')) || ''
        const norm = normalizeTurn(eventsText, metaRaw)
        const metaOut = {
          turn_id: selectedId,
          conversation_id: metaRaw.conversation_id || null,
          status: eff.status,
          stale: eff.stale,
          error: eff.error,
          cwd: metaRaw.cwd || null,
          model: typeof metaRaw.model === 'string' ? metaRaw.model : null,
          started_at: metaRaw.started_at || null,
          finished_at: eff.finishedAt,
          usage: metaRaw.usage && typeof metaRaw.usage === 'object' ? metaRaw.usage : null,
          last_step_usage: norm.last_step_usage,
          duration_seconds: Number.isFinite(metaRaw.duration_seconds) ? metaRaw.duration_seconds : null,
          num_turns: Number.isFinite(metaRaw.num_turns) ? metaRaw.num_turns : null,
          exit_code: Number.isFinite(metaRaw.exit_code) ? metaRaw.exit_code : null,
          response: typeof metaRaw.response === 'string' ? metaRaw.response : '',
        }
        currentTurn = {
          turn_id: selectedId,
          prompt,
          meta: metaOut,
          timeline: freezeTimeline(norm.timeline, eff.status),
          timeline_truncated: norm.timeline_truncated,
          event_count: norm.event_count,
          result_seen: norm.result_seen,
        }
      } else if (!turnError) {
        turnError = '该轮次的 meta.json 不可读'
      }
    }

    let jobsRaw = []
    let jobsTotal = 0
    try {
      const entries = fs.readdirSync(runsDir, { withFileTypes: true })
      for (const ent of entries) {
        if (!ent.isDirectory()) continue
        const meta = readJsonFile(path.join(runsDir, ent.name, 'meta.json'))
        if (!obj(meta)) continue
        const job = readJob(runsDir, ent.name, meta)
        if (job && typeof job.job_id === 'string') jobsRaw.push(job)
      }
    } catch { /* no runs yet */ }
    jobsRaw.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')) || String(b.job_id).localeCompare(String(a.job_id)))
    jobsTotal = jobsRaw.length
    const jobs = jobsRaw.slice(0, MAX_JOBS)

    return {
      version: SNAPSHOT_VERSION,
      generated_at: new Date().toISOString(),
      relay: {
        conversation_id: typeof state.conversation_id === 'string' ? state.conversation_id : null,
        active_turn: activeTurn,
        turns,
      },
      current_turn: currentTurn,
      selected_turn_id: selectedId,
      turn_error: turnError,
      jobs,
      jobs_total: jobsTotal,
      jobs_truncated: jobsTotal > jobs.length,
    }
  }

  return { root, snapshot }
}

// ---------------------------------------------------------------------------
// Employee center: cached BridgeStore, session snapshots, write routes.
// ---------------------------------------------------------------------------

function fileSig(file) {
  try {
    const st = fs.statSync(file)
    return String(st.size) + ':' + String(st.mtimeMs)
  } catch { return null }
}

function dirSig(dir) {
  try {
    const st = fs.statSync(dir)
    return String(st.mtimeMs) + ':' + String(st.ctimeMs)
  } catch { return null }
}

function normalizeState(raw) {
  const s = obj(raw) || {}
  return {
    ...s,
    version: Number.isFinite(s.version) ? s.version : 1,
    conversation_id: typeof s.conversation_id === 'string' && s.conversation_id ? s.conversation_id : null,
    active_turn: obj(s.active_turn),
    turns: Array.isArray(s.turns) ? s.turns.filter(t => obj(t) && typeof t.turn_id === 'string') : [],
    bindings: obj(s.bindings) ? s.bindings : {},
  }
}

/**
 * Classify a raw relay failure into a controlled Chinese message. Never
 * returns raw stderr, stack traces or local paths.
 */
export function sanitizeTurnError(raw, status) {
  if (status === 'cancelled') return '已停止'
  const text = typeof raw === 'string' ? raw.toLowerCase() : ''
  if (/timed out|timeout|超时/.test(text)) return 'Gemini 响应超时，请稍后重试'
  if (/another agy turn is running|busy|正忙/.test(text)) return 'Gemini 上一轮还没结束'
  if (/winerror 206|filename or extension is too long|too-long|too long|消息过长/.test(text)) return '消息过长，请拆段后重试'
  if (/quota|usage limit|exhausted|rate limit|resource_exhausted|\b429\b|额度/.test(text)) return 'Gemini 当前额度已用尽或达到限流，请稍后再试'
  if (/cancel/.test(text)) return '已停止'
  if (/empty message/.test(text)) return '消息不能为空'
  return 'Gemini 调用失败，请稍后重试'
}

/**
 * Freeze transient step flags for turns that are no longer running. The raw
 * events.jsonl and normalizeTurn keep their original semantics; public
 * snapshots (new session threads AND the legacy global snapshot) never expose
 * a leftover running tool / streaming assistant once the turn is cancelled,
 * failed, stale or completed.
 */
export function freezeTimeline(timeline, status) {
  if (!Array.isArray(timeline)) return []
  if (status === 'running') return timeline
  return timeline.map((item) => {
    if (!obj(item)) return item
    if (item.kind === 'tool' && item.state === 'running') {
      return { ...item, state: status === 'cancelled' ? 'cancelled' : 'error', streaming: false }
    }
    if (item.kind === 'assistant' && item.streaming) {
      return { ...item, streaming: false }
    }
    return item
  })
}

function parseRelayJson(stdout) {
  const lines = String(stdout || '').trim().split(/\r?\n/)
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i].trim()
    if (!line) continue
    try {
      const parsed = JSON.parse(line)
      if (obj(parsed)) return parsed
    } catch { /* keep looking at earlier lines */ }
  }
  return null
}

function delay(ms) {
  return new Promise(resolve => { const t = setTimeout(resolve, ms); if (typeof t.unref === 'function') t.unref() })
}

function killTreePid(pid) {
  return new Promise((resolve) => {
    if (!Number.isInteger(pid) || pid <= 0) { resolve(false); return }
    if (process.platform !== 'win32') {
      try { process.kill(pid, 'SIGTERM'); resolve(true) } catch { resolve(false) }
      return
    }
    let child
    try {
      child = spawn('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
    } catch { resolve(false); return }
    let settled = false
    const done = (value) => { if (settled) return; settled = true; clearTimeout(timer); resolve(value) }
    const timer = setTimeout(() => { try { child.kill() } catch { /* ignore */ } done(false) }, 3000)
    if (typeof timer.unref === 'function') timer.unref()
    child.once('close', (code) => done(code === 0))
    child.once('error', () => done(false))
  })
}

function attachCollector(child, limit = 64 * 1024) {
  const collected = { stdout: '', stderr: '', stdoutBytes: 0, stderrBytes: 0 }
  const outDecoder = new StringDecoder('utf8')
  const errDecoder = new StringDecoder('utf8')
  try {
    child.stdout.on('data', (chunk) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8')
      collected.stdoutBytes += buf.length
      if (collected.stdoutBytes <= limit) collected.stdout += outDecoder.write(buf)
    })
    child.stderr.on('data', (chunk) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8')
      collected.stderrBytes += buf.length
      if (collected.stderrBytes <= limit) collected.stderr += errDecoder.write(buf)
    })
    child.once('close', () => {
      if (collected.stdoutBytes <= limit) collected.stdout += outDecoder.end()
      if (collected.stderrBytes <= limit) collected.stderr += errDecoder.end()
    })
  } catch { /* collectors are best effort */ }
  return collected
}

async function defaultStartRelay(relayPath, args, text, cwd) {
  let lastError = null
  for (const py of pythonCandidates()) {
    let child
    try {
      child = spawn(py, [relayPath, '-', ...args], {
        cwd,
        env: process.env,
        windowsHide: true,
        stdio: ['pipe', 'pipe', 'pipe'],
      })
    } catch (e) {
      lastError = e
      continue
    }
    const spawned = await new Promise((resolve) => {
      let settled = false
      const onSpawn = () => { if (settled) return; settled = true; child.off('error', onError); resolve(true) }
      const onError = (e) => { if (settled) return; settled = true; lastError = e; child.off('spawn', onSpawn); resolve(false) }
      child.once('spawn', onSpawn)
      child.once('error', onError)
    })
    if (!spawned) { try { child.kill() } catch { /* ignore */ } continue }
    const collected = attachCollector(child)
    child.stdin.on('error', () => { /* child may exit before reading stdin */ })
    const closed = new Promise((resolve) => {
      child.once('close', (code, signal) => resolve({ code, signal }))
    })
    try { child.stdin.end(text, 'utf8') } catch (e) { lastError = e }
    return { child, collected, closed, spawnError: null }
  }
  return { child: null, collected: null, closed: null, spawnError: lastError || new Error('Python executable not found') }
}

async function defaultExecRelay(relayPath, args, opts = {}) {
  const timeoutMs = Number.isFinite(opts.timeoutMs) ? opts.timeoutMs : 8000
  let lastError = null
  for (const py of pythonCandidates()) {
    let child
    try {
      child = spawn(py, [relayPath, ...args], {
        cwd: opts.cwd || undefined,
        env: process.env,
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    } catch (e) { lastError = e; continue }
    const collected = attachCollector(child)
    const outcome = await new Promise((resolve) => {
      let settled = false
      let timedOut = false
      const timer = setTimeout(() => { timedOut = true; try { child.kill() } catch { /* ignore */ } }, timeoutMs)
      if (typeof timer.unref === 'function') timer.unref()
      const finish = (value) => { if (settled) return; settled = true; clearTimeout(timer); resolve(value) }
      child.once('error', (e) => finish({ spawnError: e }))
      child.once('close', (code, signal) => finish({ code, signal, timedOut, stdout: collected.stdout, stderr: collected.stderr }))
    })
    if (outcome.spawnError) { lastError = outcome.spawnError; continue }
    return { ...outcome, stdout: collected.stdout, stderr: collected.stderr }
  }
  return { spawnError: lastError || new Error('Python executable not found') }
}

/**
 * Create the cached bridge store used by the employee center. Reads only:
 * relay-state.json, turns/<id>/{meta.json,events.jsonl,prompt.txt}, runs/*.
 */
export function createBridgeStore(bridgeDir, options = {}) {
  const root = path.resolve(bridgeDir)
  const statePath = path.join(root, 'relay-state.json')
  const turnsDir = path.join(root, 'turns')
  const runsDir = path.join(root, 'runs')
  const legacy = createBridgeReader(root)
  // Injectable clock (tests) so the readJobs TTL can be exercised without
  // sleeping for real seconds.
  const nowMs = typeof options.now === 'function' ? options.now : Date.now

  const stats = { stateReads: 0, metaReads: 0, eventsParses: 0, jobScans: 0, snapshotCalls: 0 }
  const stateCache = { sig: undefined, value: null }
  const turnCache = new Map()
  const jobCache = new Map()
  let turnCacheEvictions = 0
  let jobCacheEvictions = 0
  let jobsView = { runsSig: undefined, scannedAt: 0, jobs: [], total: 0 }
  const scanCache = { dirSig: undefined, at: 0, bySession: new Map() }

  function readState() {
    const sig = fileSig(statePath)
    if (stateCache.sig === sig && stateCache.value) return stateCache.value
    stats.stateReads += 1
    stateCache.value = normalizeState(readJsonFile(statePath))
    stateCache.sig = sig
    return stateCache.value
  }

  function pruneTurnCache() {
    if (turnCache.size <= MAX_TURN_CACHE) return
    let activeTurnId = null
    try {
      const a = obj(readState().active_turn)
      if (a && typeof a.turn_id === 'string') activeTurnId = a.turn_id
    } catch { activeTurnId = null }
    // Map iterates in insertion order: drop the oldest entries first, never
    // the turn that is currently running.
    for (const key of Array.from(turnCache.keys())) {
      if (turnCache.size <= MAX_TURN_CACHE) break
      if (key === activeTurnId) continue
      turnCache.delete(key)
      turnCacheEvictions += 1
    }
  }

  function loadTurnData(turnId) {
    if (typeof turnId !== 'string' || !TURN_ID_RE.test(turnId) || turnId.includes('..')) return null
    const dir = path.join(turnsDir, turnId)
    const metaPath = path.join(dir, 'meta.json')
    const eventsPath = path.join(dir, 'events.jsonl')
    const metaSig = fileSig(metaPath)
    if (metaSig === null) return null
    let c = turnCache.get(turnId)
    if (!c) {
      c = { metaSig: undefined, evSig: undefined, meta: null, prompt: undefined, evText: '', evOffset: 0, decoder: null, norm: null, normDirty: true }
      turnCache.set(turnId, c)
      pruneTurnCache()
    }
    if (c.metaSig !== metaSig) {
      stats.metaReads += 1
      const meta = readJsonFile(metaPath)
      if (!obj(meta)) return null
      c.meta = meta
      c.metaSig = metaSig
      c.normDirty = true
      if (c.prompt === undefined || typeof meta.user_text !== 'string') {
        c.prompt = readTextFile(path.join(dir, 'prompt.txt'))
      }
    }
    const evSig = fileSig(eventsPath)
    if (c.evSig !== evSig) {
      if (evSig === null) {
        c.evText = ''
        c.evOffset = 0
        c.decoder = null
        c.evSig = null
        c.normDirty = true
      } else {
        const size = Number(String(evSig).split(':')[0])
        if (size < c.evOffset || c.evReleased) {
          c.evText = ''
          c.evOffset = 0
          c.decoder = null
          c.evReleased = false
          c.normDirty = true
        }
        let readOk = true
        if (size > c.evOffset) {
          let fd = null
          try {
            fd = fs.openSync(eventsPath, 'r')
            const buf = Buffer.alloc(size - c.evOffset)
            let total = 0
            while (total < buf.length) {
              const n = fs.readSync(fd, buf, total, buf.length - total, c.evOffset + total)
              if (n <= 0) break
              total += n
            }
            if (total > 0) {
              if (!c.decoder) c.decoder = new TextDecoder('utf-8')
              c.evText += c.decoder.decode(buf.subarray(0, total), { stream: true })
              c.evOffset += total
              c.normDirty = true
            }
          } catch {
            readOk = false
          } finally {
            if (fd !== null) { try { fs.closeSync(fd) } catch { /* ignore */ } }
          }
        }
        if (readOk) c.evSig = evSig
      }
    }
    if (c.normDirty || !c.norm) {
      if (c.evReleased && evSig !== null) {
        // Re-hydrate once if meta changed after evText was released.
        const rawEv = readTextFile(eventsPath)
        c.evText = rawEv || ''
        c.evReleased = false
      }
      c.norm = normalizeTurn(c.evText, c.meta)
      stats.eventsParses += 1
      c.normDirty = false
    }
    // P1-15: once a turn reaches a terminal status, release raw evText to bound RAM.
    const st = c.meta && typeof c.meta.status === 'string' ? c.meta.status : ''
    if ((st === 'completed' || st === 'failed' || st === 'cancelled') && c.evText) {
      c.evText = ''
      c.decoder = null
      c.evReleased = true
    }
    return c
  }

  function buildPublicTurn(turnId, indexEntry) {
    const c = loadTurnData(turnId)
    if (!c) return null
    const meta = obj(c.meta) || {}
    const idx = obj(indexEntry) || {}
    const eff = effectiveTurnStatus(meta, idx)
    const norm = c.norm || { timeline: [], timeline_truncated: false, event_count: 0 }
    const timeline = freezeTimeline(Array.isArray(norm.timeline) ? norm.timeline : [], eff.status)
    const related = []
    for (const item of timeline) {
      if (item && typeof item.related_job_id === 'string' && !related.includes(item.related_job_id)) related.push(item.related_job_id)
    }
    let error = null
    if (eff.status === 'failed') error = sanitizeTurnError(eff.error, 'failed')
    else if (eff.status === 'cancelled') error = '已停止'
    let userText = typeof meta.user_text === 'string' ? meta.user_text : ''
    if (!userText && typeof c.prompt === 'string') userText = c.prompt
    return {
      turn_id: turnId,
      conversation_id: meta.conversation_id || idx.conversation_id || null,
      status: eff.status,
      user_text: userText,
      response: typeof meta.response === 'string' ? meta.response : '',
      model: typeof meta.model === 'string' ? meta.model : null,
      source: typeof meta.source === 'string' ? meta.source : null,
      started_at: meta.started_at || idx.started_at || null,
      finished_at: eff.finishedAt,
      duration_seconds: Number.isFinite(meta.duration_seconds) ? meta.duration_seconds : null,
      usage: obj(meta.usage),
      error,
      timeline,
      timeline_truncated: !!norm.timeline_truncated,
      event_count: Number.isFinite(norm.event_count) ? norm.event_count : 0,
      related_job_ids: related,
    }
  }

  function activeTurnInfo(state) {
    const a = obj(state.active_turn)
    if (!a || a.status !== 'running' || typeof a.turn_id !== 'string') return null
    if (!TURN_ID_RE.test(a.turn_id) || a.turn_id.includes('..')) return null
    const meta = readJsonFile(path.join(turnsDir, a.turn_id, 'meta.json'))
    const eff = effectiveTurnStatus(meta, a)
    if (eff.status !== 'running') return null
    const m = obj(meta) || {}
    const pid = Number.isInteger(m.relay_pid) ? m.relay_pid : a.pid
    const sessionId = typeof m.dsh_session_id === 'string' && m.dsh_session_id
      ? m.dsh_session_id
      : (typeof a.dsh_session_id === 'string' && a.dsh_session_id ? a.dsh_session_id : null)
    return {
      turn_id: a.turn_id,
      dsh_session_id: sessionId,
      status: 'running',
      started_at: m.started_at || a.started_at || null,
      model: typeof m.model === 'string' ? m.model : null,
      relay_pid: pid,
    }
  }

  function publicActive(info) {
    if (!info) return null
    return {
      turn_id: info.turn_id,
      dsh_session_id: info.dsh_session_id,
      status: 'running',
      started_at: info.started_at,
      model: info.model,
    }
  }

  function readJobs() {
    const runsSig = dirSig(runsDir)
    const now = nowMs()
    const hasRunning = jobsView.jobs.some(j => j.status === 'running')
    // The employee center polls every 2500ms when idle: keep the jobs view
    // for at least that long (5s), while any runsDir change (a new job dir or
    // an updated meta) invalidates the cache immediately.
    if (jobsView.runsSig === runsSig && jobsView.scannedAt > 0 && !hasRunning && now - jobsView.scannedAt < JOBS_CACHE_TTL_MS) return jobsView
    stats.jobScans += 1
    let entries = []
    try { entries = fs.readdirSync(runsDir, { withFileTypes: true }) } catch { entries = [] }
    const list = []
    const keep = new Set()
    for (const ent of entries) {
      if (!ent.isDirectory()) continue
      const metaPath = path.join(runsDir, ent.name, 'meta.json')
      const sig = fileSig(metaPath)
      if (sig === null) continue
      const cached = jobCache.get(ent.name)
      if (cached && cached.sig === sig && cached.job.status !== 'running') {
        keep.add(ent.name)
        list.push(cached.job)
        continue
      }
      const meta = readJsonFile(metaPath)
      if (!obj(meta)) continue
      const job = readJob(runsDir, ent.name, meta)
      jobCache.delete(ent.name)
      jobCache.set(ent.name, { sig, job })
      keep.add(ent.name)
      list.push(job)
    }
    // Drop cached jobs whose directories/meta disappeared, then cap the cache.
    for (const key of Array.from(jobCache.keys())) {
      if (!keep.has(key)) {
        jobCache.delete(key)
        jobCacheEvictions += 1
      }
    }
    for (const key of Array.from(jobCache.keys())) {
      if (jobCache.size <= MAX_JOB_CACHE) break
      jobCache.delete(key)
      jobCacheEvictions += 1
    }
    list.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')) || String(b.job_id).localeCompare(String(a.job_id)))
    jobsView = { runsSig, scannedAt: now, jobs: list, total: list.length }
    return jobsView
  }

  function excerptText(meta) {
    const m = obj(meta) || {}
    const raw = typeof m.response === 'string' && m.response.trim()
      ? m.response
      : (typeof m.user_text === 'string' ? m.user_text : '')
    // One-line preview only: collapse all whitespace and cap at 80 chars.
    // meta.error / stderr / cwd are never read here.
    return String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 80)
  }

  function bindingsSummary() {
    const state = readState()
    const active = activeTurnInfo(state)
    const activeSessionId = active && typeof active.dsh_session_id === 'string' && active.dsh_session_id
      ? active.dsh_session_id
      : null
    const rawBindings = obj(state.bindings) || {}
    const out = {}
    for (const [sid, raw] of Object.entries(rawBindings)) {
      const rb = obj(raw)
      if (!rb || typeof sid !== 'string' || !sid) continue
      const conversationId = typeof rb.conversation_id === 'string' && rb.conversation_id ? rb.conversation_id : null
      const turnIds = Array.isArray(rb.turn_ids)
        ? rb.turn_ids.filter(id => typeof id === 'string' && TURN_ID_RE.test(id) && !id.includes('..'))
        : []
      // Only bound sessions: a reset binding (conversation_id null + no
      // turn_ids) and missing bindings must not be reported as bound.
      if (!conversationId && !turnIds.length) continue
      const lastId = typeof rb.last_turn_id === 'string' && TURN_ID_RE.test(rb.last_turn_id) && !rb.last_turn_id.includes('..')
        ? rb.last_turn_id
        : null
      let excerptTurnId = null
      if (turnIds.length) {
        excerptTurnId = lastId && turnIds.includes(lastId) ? lastId : turnIds[turnIds.length - 1]
      }
      // Reuse the capped turn cache (parsed timeline + meta) instead of an
      // uncached meta read; the summary then shares cache eviction limits.
      const cachedTurn = excerptTurnId ? loadTurnData(excerptTurnId) : null
      const meta = cachedTurn ? cachedTurn.meta : null
      const running = !!(active && activeSessionId === sid)
      out[sid] = {
        bound: true,
        conversation_id: conversationId,
        model: typeof rb.model === 'string' && rb.model ? rb.model : null,
        updated_at: typeof rb.updated_at === 'string' ? rb.updated_at : null,
        last_turn_id: lastId,
        excerpt: excerptText(meta),
        running,
        active_turn_id: running && active ? active.turn_id : null,
      }
    }
    return {
      generated_at: new Date().toISOString(),
      active_session_id: activeSessionId,
      bindings: out,
    }
  }

  function scanTurnIdsForSession(sessionId) {
    const sig = dirSig(turnsDir)
    const now = Date.now()
    if (scanCache.dirSig === sig && scanCache.at > 0 && now - scanCache.at < 30000) {
      return scanCache.bySession.get(sessionId) || []
    }
    const bySession = new Map()
    let entries = []
    try { entries = fs.readdirSync(turnsDir, { withFileTypes: true }) } catch { entries = [] }
    for (const ent of entries) {
      if (!ent.isDirectory()) continue
      const meta = readJsonFile(path.join(turnsDir, ent.name, 'meta.json'))
      if (!obj(meta) || typeof meta.dsh_session_id !== 'string' || !meta.dsh_session_id) continue
      if (!bySession.has(meta.dsh_session_id)) bySession.set(meta.dsh_session_id, [])
      bySession.get(meta.dsh_session_id).push(meta)
    }
    for (const [sid, metas] of bySession) {
      metas.sort((a, b) => String(a.started_at || '').localeCompare(String(b.started_at || '')))
      bySession.set(sid, metas.map(m => m.turn_id).filter(id => typeof id === 'string'))
    }
    scanCache.dirSig = sig
    scanCache.at = now
    scanCache.bySession = bySession
    return bySession.get(sessionId) || []
  }

  function snapshotSession(sessionId, extra = {}) {
    stats.snapshotCalls += 1
    const state = readState()
    const rawBindings = obj(state.bindings) || {}
    const rb = obj(rawBindings[sessionId])
    let binding = null
    if (rb) {
      const validIds = id => typeof id === 'string' && TURN_ID_RE.test(id) && !id.includes('..')
      binding = {
        conversation_id: typeof rb.conversation_id === 'string' && rb.conversation_id ? rb.conversation_id : null,
        created_at: typeof rb.created_at === 'string' ? rb.created_at : null,
        updated_at: typeof rb.updated_at === 'string' ? rb.updated_at : null,
        reset_at: typeof rb.reset_at === 'string' ? rb.reset_at : null,
        model: typeof rb.model === 'string' ? rb.model : null,
        last_turn_id: typeof rb.last_turn_id === 'string' ? rb.last_turn_id : null,
        turn_ids: Array.isArray(rb.turn_ids) ? rb.turn_ids.filter(validIds) : [],
        previous_conversation_ids: Array.isArray(rb.previous_conversation_ids)
          ? rb.previous_conversation_ids.filter(x => typeof x === 'string' && x)
          : [],
      }
    }
    const idxById = new Map()
    for (const t of state.turns) idxById.set(t.turn_id, t)
    const seen = new Set()
    const ids = (rb ? binding.turn_ids : scanTurnIdsForSession(sessionId)).filter((id) => {
      if (seen.has(id)) return false
      seen.add(id)
      return true
    })
    const turns = []
    for (const id of ids) {
      const t = buildPublicTurn(id, idxById.get(id))
      if (t) turns.push(t)
    }
    turns.sort((a, b) => String(a.started_at || '').localeCompare(String(b.started_at || '')) || String(a.turn_id).localeCompare(String(b.turn_id)))

    const runningTurn = turns.find(t => t.status === 'running') || null
    const latest = turns.length ? turns[turns.length - 1] : null
    const fallbackModel = (binding && binding.model) || (latest && latest.model) || null
    let status
    if (runningTurn) {
      let runningTool = null
      for (const item of runningTurn.timeline) {
        if (item && item.kind === 'tool' && item.state === 'running') runningTool = item
      }
      if (runningTool) {
        status = {
          state: 'tool',
          label: '调用工具',
          model: fallbackModel,
          detail: String(runningTool.display_name || runningTool.name || 'tool'),
          started_at: runningTurn.started_at,
        }
      } else {
        status = { state: 'thinking', label: '思考中', model: fallbackModel, detail: null, started_at: runningTurn.started_at }
      }
    } else {
      const lastItem = latest && latest.timeline.length ? latest.timeline[latest.timeline.length - 1] : null
      const failed = !!(latest && (latest.status === 'failed' || (lastItem && lastItem.kind === 'error')))
      if (failed) {
        status = {
          state: 'failed',
          label: '失败',
          model: fallbackModel,
          detail: (latest && latest.error) || 'Gemini 调用失败，请稍后重试',
          started_at: latest.started_at,
        }
      } else {
        status = { state: 'idle', label: '空闲', model: fallbackModel, detail: null, started_at: null }
      }
    }

    const activeInfo = activeTurnInfo(state)
    const jobsViewNow = readJobs()
    const relatedOrder = []
    for (let i = turns.length - 1; i >= 0; i--) {
      for (const id of turns[i].related_job_ids) if (!relatedOrder.includes(id)) relatedOrder.push(id)
    }
    const relatedSet = new Set(relatedOrder)
    const relatedJobs = relatedOrder
      .map(id => jobsViewNow.jobs.find(j => j.job_id === id))
      .filter(Boolean)
    const otherJobs = jobsViewNow.jobs.filter(j => !relatedSet.has(j.job_id))
    const mergedJobs = [...relatedJobs, ...otherJobs].slice(0, MAX_JOBS)

    return {
      version: SNAPSHOT_VERSION,
      generated_at: new Date().toISOString(),
      session: {
        id: sessionId,
        title: typeof extra.title === 'string' && extra.title ? extra.title : null,
        cwd: typeof extra.cwd === 'string' && extra.cwd ? extra.cwd : null,
      },
      binding,
      status,
      active_turn: publicActive(activeInfo),
      turns,
      jobs: mergedJobs,
      jobs_total: jobsViewNow.total,
      jobs_truncated: jobsViewNow.total > mergedJobs.length,
      turn_error: null,
    }
  }

  return {
    root,
    stats: () => ({
      ...stats,
      turnCacheSize: turnCache.size,
      jobCacheSize: jobCache.size,
      turnCacheEvictions,
      jobCacheEvictions,
    }),
    cacheInfo: () => ({ turnKeys: Array.from(turnCache.keys()), jobKeys: Array.from(jobCache.keys()) }),
    snapshot: legacy.snapshot,
    snapshotSession,
    sessionSnapshot: snapshotSession,
    bindingsSummary,
    readState,
    peekActivity(anchor) {
      const state = stateCache.value
      const active = state?.active_turn
      const binding = state?.bindings?.[anchor]
      const id = binding?.last_turn_id || binding?.turn_ids?.at(-1)
      const last = turnCache.get(id)?.meta || state?.turns?.findLast(t => t.turn_id === id)
      const running = active?.status === 'running' && !['completed','failed','cancelled','done'].includes(turnCache.get(active.turn_id)?.meta?.status)
      return { running: running && active.dsh_session_id === anchor, busyOther: running && active.dsh_session_id !== anchor,
        lastError: ['failed','error'].includes(last?.status) }
    },
    activeTurnInfo: () => activeTurnInfo(readState()),
    turnStatus: (turnId) => {
      if (typeof turnId !== 'string' || !TURN_ID_RE.test(turnId) || turnId.includes('..')) return null
      const meta = readJsonFile(path.join(turnsDir, turnId, 'meta.json'))
      if (!obj(meta)) return null
      const state = readState()
      const idx = state.turns.find(t => t.turn_id === turnId) || (obj(state.active_turn) && state.active_turn.turn_id === turnId ? state.active_turn : null)
      return effectiveTurnStatus(meta, idx)
    },
  }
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

/**
 * Legacy read-only resource (no session parameter): kept for old callers/tests.
 * @param {ReturnType<typeof createBridgeReader>} reader Bridge snapshot reader.
 * @param {{getPort: () => number | undefined, getProtocol?: () => string}} server Bound webServer facts.
 */
function createLegacyResource(reader, server) {
  return async function resource(request) {
    const legacyMethod = String(request?.method || 'GET').toUpperCase()
    if (legacyMethod !== 'GET' && legacyMethod !== 'HEAD') return jsonResponse({ ok: false, error: 'method not allowed' }, 405)
    const port = typeof server.getPort === 'function' ? server.getPort() : undefined
    const protocol = typeof server.getProtocol === 'function' ? server.getProtocol() : 'http:'
    const rejection = checkRequest(request, { port, protocol })
    if (rejection) {
      const message = rejection === 405 ? 'method not allowed' : rejection === 503 ? 'service unavailable' : 'forbidden'
      return jsonResponse({ ok: false, error: message }, rejection)
    }
    let url
    try { url = new URL(request.url) } catch { return jsonResponse({ ok: false, error: 'bad request' }, 400) }
    const sub = url.pathname.startsWith(ROUTE_PREFIX) ? url.pathname.slice(ROUTE_PREFIX.length) : url.pathname
    if (sub === '/api/health') return jsonResponse({ ok: true, version: SNAPSHOT_VERSION })
    if (sub === '/api/snapshot') {
      const requested = url.searchParams.get('turn_id') || undefined
      try {
        return jsonResponse({ ok: true, ...reader.snapshot(requested) })
      } catch {
        return jsonResponse({ ok: false, error: '快照读取失败' }, 500)
      }
    }
    return jsonResponse({ ok: false, error: 'not found' }, 404)
  }
}

/**
 * Build the Fetch resource registered at `/agy-panel`.
 * @param {ReturnType<typeof createBridgeStore>} store Cached bridge store.
 * @param {{getPort: () => number | undefined, getProtocol?: () => string}} server Bound webServer facts.
 * @param {object} [options] Test seams / runtime configuration.
 */
export function createResource(store, server, options = {}) {
  if (!store || typeof store.sessionSnapshot !== 'function') return createLegacyResource(store, server)
  const relayPath = options.relayPath || resolveRelayPath(null)
  const assetsDir = options.assetsDir || path.join(PLUGIN_DIR, 'assets')
  const startRelay = typeof options.startRelay === 'function'
    ? options.startRelay
    : (args, text, cwd) => defaultStartRelay(relayPath, args, text, cwd)
  const execRelay = typeof options.execRelay === 'function'
    ? options.execRelay
    : (args, opts) => defaultExecRelay(relayPath, args, opts)
  const killPid = typeof options.killPid === 'function' ? options.killPid : killTreePid
  const resolveSession = typeof options.resolveSession === 'function' ? options.resolveSession : null
  const describeSession = typeof options.describeSession === 'function' ? options.describeSession : null
  const startGraceMs = Number.isFinite(options.startGraceMs) ? options.startGraceMs : 1200
  const cancelWaitMs = Number.isFinite(options.cancelWaitMs) ? options.cancelWaitMs : 3000
  const cancelGraceMs = Number.isFinite(options.cancelGraceMs) ? options.cancelGraceMs : 1000
  const pollMs = Number.isFinite(options.pollMs) && options.pollMs > 0 ? options.pollMs : 100

  function fail(status, code, message) {
    return jsonResponse({ ok: false, code, message }, status)
  }

  function pidAlive(pid) {
    if (!Number.isInteger(pid) || pid <= 0) return false
    try { process.kill(pid, 0); return true } catch (e) { return !!e && e.code === 'EPERM' }
  }

  async function handleSend(body) {
    const sid = typeof body.dsh_session_id === 'string' ? body.dsh_session_id : ''
    if (!SESSION_ID_RE.test(sid)) return fail(400, 'INVALID_SESSION', '会话标识不合法')
    if (typeof body.text !== 'string') return fail(400, 'BAD_REQUEST', '请求格式不正确')
    if (!body.text.trim()) return fail(400, 'EMPTY_MESSAGE', '消息不能为空。')
    if (body.text.length > MAX_MESSAGE_CHARS) {
      return fail(413, 'MESSAGE_TOO_LONG', '消息过长（超过 30000 字符），请拆段发送或放到文件里。')
    }
    let model = null
    if (body.model !== undefined && body.model !== null && body.model !== '') {
      if (typeof body.model !== 'string' || !MODEL_ID_RE.test(body.model)) {
        return fail(400, 'INVALID_MODEL', '模型标识不合法')
      }
      model = body.model
    }
    if (!resolveSession) return fail(400, 'SESSION_UNAVAILABLE', '找不到该会话的工作目录，无法发送。')
    let info = null
    try { info = await resolveSession(sid) } catch { info = null }
    if (!info || typeof info.cwd !== 'string' || !path.isAbsolute(info.cwd)) {
      return fail(400, 'SESSION_UNAVAILABLE', '找不到该会话的工作目录，无法发送。')
    }
    try {
      if (!fs.statSync(info.cwd).isDirectory()) return fail(400, 'SESSION_UNAVAILABLE', '找不到该会话的工作目录，无法发送。')
    } catch {
      return fail(400, 'SESSION_UNAVAILABLE', '找不到该会话的工作目录，无法发送。')
    }
    // Cheap pre-check: never start a second relay while one is clearly running.
    let active = null
    try { active = store.activeTurnInfo() } catch { active = null }
    if (active) return fail(409, 'RELAY_BUSY', 'Gemini 上一轮还没结束，请稍后再试。')

    const args = ['--caller-session', sid, '--source', 'employee-center']
    if (model) args.push('--model', model)
    let started
    const snapshot = options.buildDmPrefix || options.onDmTurnCompleted ? store.sessionSnapshot(sid) : null
    const prefix = !snapshot?.binding?.conversation_id && options.buildDmPrefix?.('gemini')
    const prompt = prefix ? prefix + '\n\n[本轮用户消息]\n' + body.text : body.text
    try {
      started = await startRelay(args, prompt, info.cwd)
    } catch (e) {
      started = { spawnError: e }
    }
    if (!started || started.spawnError || !started.child) {
      return fail(503, 'RELAY_UNAVAILABLE', '无法启动 Gemini 通道，请检查 Python 环境。')
    }
    if (options.onDmTurnCompleted) {
      void started.closed.then(({ code }) => {
        if (code !== 0) return
        const current = store.sessionSnapshot(sid)
        const reply = current.turns.find(t => t.turn_id === current.binding?.last_turn_id) || current.turns.at(-1)
        if (!reply?.response?.trim() || snapshot.turns.some(t => t.turn_id === reply.turn_id) ||
            (reply.user_text && reply.user_text !== prompt)) return
        return options.onDmTurnCompleted({ memberId: 'gemini', sourceKey: 'dm:gemini:' + sid,
          turnId: reply.turn_id, userText: body.text, assistantText: reply.response, timestampMs: Date.now() })
      }).catch(() => {})
    }
    let early = null
    try {
      early = await Promise.race([started.closed, delay(startGraceMs).then(() => null)])
    } catch { early = null }
    if (early) {
      if (early.code === 0) return jsonResponse({ ok: true, accepted: true }, 200)
      const payload = parseRelayJson(started.collected && started.collected.stdout)
      const code = payload && typeof payload.code === 'string' ? payload.code : ''
      const rawError = payload && typeof payload.error === 'string' ? payload.error : ''
      if (code === 'busy' || /another agy turn is running/i.test(rawError)) {
        return fail(409, 'RELAY_BUSY', 'Gemini 上一轮还没结束，请稍后再试。')
      }
      if (code === 'too-long' || /too long|过长/.test(rawError)) {
        return fail(413, 'MESSAGE_TOO_LONG', '消息过长（超过 30000 字符），请拆段发送或放到文件里。')
      }
      if (code === 'empty-message') return fail(400, 'EMPTY_MESSAGE', '消息不能为空。')
      if (code === 'invalid') return fail(400, 'BAD_REQUEST', '请求格式不正确')
      return fail(500, 'RELAY_FAILED', 'Gemini 请求未能启动，请稍后重试。')
    }
    return jsonResponse({ ok: true, accepted: true }, 200)
  }

  async function handleNew(body) {
    const sid = typeof body.dsh_session_id === 'string' ? body.dsh_session_id : ''
    if (!SESSION_ID_RE.test(sid)) return fail(400, 'INVALID_SESSION', '会话标识不合法')
    let res = null
    try {
      res = await execRelay(['--reset-session', sid], { timeoutMs: 8000 })
    } catch {
      res = { spawnError: true }
    }
    if (!res || res.spawnError) return fail(500, 'RESET_FAILED', '新开对话失败，请稍后重试。')
    const payload = parseRelayJson(res.stdout)
    if (res.code === 0 && payload && payload.status === 'OK') return jsonResponse({ ok: true, reset: true }, 200)
    if (payload && (payload.code === 'busy' || /another agy turn is running/i.test(String(payload.error || '')))) {
      return fail(409, 'RELAY_BUSY', 'Gemini 正忙，等当前一轮结束后再新开对话。')
    }
    return fail(500, 'RESET_FAILED', '新开对话失败，请稍后重试。')
  }

  async function handleCancel(body) {
    let sid = null
    if (body.dsh_session_id !== undefined && body.dsh_session_id !== null && body.dsh_session_id !== '') {
      if (typeof body.dsh_session_id !== 'string' || !SESSION_ID_RE.test(body.dsh_session_id)) {
        return fail(400, 'INVALID_SESSION', '会话标识不合法')
      }
      sid = body.dsh_session_id
    }
    let active = null
    try { active = store.activeTurnInfo() } catch { active = null }
    if (!active) return fail(409, 'NO_ACTIVE_TURN', '当前没有正在运行的 Gemini 轮次。')
    if (sid && active.dsh_session_id !== sid) {
      return fail(409, 'NOT_OWNER', '正在运行的是另一个会话的 Gemini 轮次。')
    }
    const turnId = active.turn_id
    if (typeof turnId !== 'string' || !TURN_ID_RE.test(turnId) || turnId.includes('..')) {
      return fail(500, 'CANCEL_FAILED', '停止请求没有送达，请稍后再试。')
    }
    const turnDir = path.join(store.root, 'turns', turnId)
    try {
      // Never create the turn directory here: cancel.flag must land in the
      // directory of the turn that was actually confirmed as running. A
      // missing directory means the turn vanished -> controlled failure.
      if (!fs.statSync(turnDir).isDirectory()) {
        return fail(500, 'CANCEL_FAILED', '停止请求没有送达，请稍后再试。')
      }
      const tmp = path.join(turnDir, 'cancel.flag.tmp-' + String(process.pid))
      fs.writeFileSync(tmp, JSON.stringify({ requested_at: new Date().toISOString(), by: 'employee-center' }), 'utf8')
      fs.renameSync(tmp, path.join(turnDir, 'cancel.flag'))
    } catch {
      return fail(500, 'CANCEL_FAILED', '停止请求没有送达，请稍后再试。')
    }
    const isRunning = () => {
      try {
        const eff = store.turnStatus(turnId)
        return !!(eff && eff.status === 'running')
      } catch { return false }
    }
    let forced = false
    const deadline = Date.now() + cancelWaitMs
    while (Date.now() < deadline) {
      if (!isRunning()) break
      await delay(pollMs)
    }
    if (isRunning()) {
      forced = true
      let now = null
      try { now = store.activeTurnInfo() } catch { now = null }
      const sameOwner = !!(now && now.turn_id === turnId
        && Number.isInteger(now.relay_pid) && now.relay_pid > 0
        && now.relay_pid === active.relay_pid)
      if (sameOwner && pidAlive(active.relay_pid)) await killPid(active.relay_pid)
      const killDeadline = Date.now() + cancelGraceMs
      while (Date.now() < killDeadline) {
        if (!isRunning()) break
        await delay(pollMs)
      }
    }
    // Persist "cancelled" through the lock-owning relay maintenance path; never write state here.
    try {
      const fin = await execRelay(['--finalize-cancel', turnId], { timeoutMs: 4000 })
      const payload = fin && parseRelayJson(fin.stdout)
      if (payload && payload.code === 'busy' && !isRunning()) {
        await delay(200)
        await execRelay(['--finalize-cancel', turnId], { timeoutMs: 4000 })
      }
    } catch { /* stale-turn detection in snapshots keeps the UI honest even if finalize fails */ }
    // Only report success once the turn is really no longer running. If the
    // relay is still alive after the forced-kill fallback / finalize busy, the
    // UI must learn that stopping is pending instead of showing "stopped".
    let stillRunning = false
    try { stillRunning = isRunning() } catch { stillRunning = false }
    if (stillRunning) {
      return fail(503, 'CANCEL_PENDING', '停止请求已发送，但 Gemini 尚未结束，请稍后再试。')
    }
    return jsonResponse({ ok: true, cancelled: true, forced }, 200)
  }

  return async function resource(request) {
    const port = typeof server.getPort === 'function' ? server.getPort() : undefined
    const protocol = typeof server.getProtocol === 'function' ? server.getProtocol() : 'http:'
    const method = String(request && request.method || 'GET').toUpperCase()
    const rejection = checkRequest(request, { port, protocol })
    if (rejection) {
      const code = rejection === 405 ? 'METHOD_NOT_ALLOWED'
        : rejection === 415 ? 'UNSUPPORTED_MEDIA_TYPE'
          : rejection === 503 ? 'SERVICE_UNAVAILABLE' : 'FORBIDDEN'
      const message = rejection === 405 ? '方法不允许'
        : rejection === 415 ? '请求格式不正确'
          : rejection === 503 ? '服务暂不可用' : '请求被拒绝'
      return jsonResponse({ ok: false, code, message }, rejection)
    }
    let url
    try { url = new URL(request.url) } catch { return fail(400, 'BAD_REQUEST', '请求格式不正确') }
    const sub = url.pathname.startsWith(ROUTE_PREFIX) ? url.pathname.slice(ROUTE_PREFIX.length) : url.pathname

    if (method === 'GET' || method === 'HEAD') {
      if (sub === '/api/health') return jsonResponse({ ok: true, version: SNAPSHOT_VERSION })
      if (sub === '/api/bindings_summary') {
        try {
          return jsonResponse({ ok: true, ...store.bindingsSummary() })
        } catch {
          return fail(500, 'SUMMARY_FAILED', '绑定摘要读取失败，请稍后重试')
        }
      }
      if (sub === '/avatar/deepseek.png' || sub === '/avatar/gemini.png' || sub === '/avatar/intranet.png' || sub === '/avatar/codex.png') {
        const avatarFile = sub === '/avatar/deepseek.png' ? 'deepseek.png'
          : (sub === '/avatar/gemini.png' ? 'gemini.png' : (sub === '/avatar/codex.png' ? 'codex.png' : 'intranet.png'))
        const file = path.join(assetsDir, avatarFile)
        try {
          const bytes = fs.readFileSync(file)
          return new Response(bytes, {
            status: 200,
            headers: {
              'content-type': 'image/png',
              'cache-control': 'private, max-age=300',
              'x-content-type-options': 'nosniff',
            },
          })
        } catch {
          return fail(404, 'NOT_FOUND', '头像文件不存在')
        }
      }
      if (sub === '/api/snapshot') {
        try {
          const sid = url.searchParams.get('dsh_session_id')
          if (sid === null || sid === '') {
            const requested = url.searchParams.get('turn_id') || undefined
            return jsonResponse({ ok: true, ...store.snapshot(requested) })
          }
          if (!SESSION_ID_RE.test(sid)) return fail(400, 'INVALID_SESSION', '会话标识不合法')
          let extra = {}
          if (describeSession) {
            try {
              const info = await describeSession(sid)
              if (info) extra = { title: info.title || null, cwd: info.cwd || null }
            } catch { extra = {} }
          }
          return jsonResponse({ ok: true, ...store.snapshotSession(sid, extra) })
        } catch {
          return fail(500, 'SNAPSHOT_FAILED', '快照读取失败，请稍后重试')
        }
      }
      return fail(404, 'NOT_FOUND', '接口不存在')
    }

    // POST: writes go through the relay CLI (single writer); this Host never writes relay-state.json.
    const contentLength = request.headers.get('content-length')
    if (contentLength !== null) {
      const n = Number(contentLength)
      if (Number.isFinite(n) && n > MAX_BODY_BYTES) return fail(413, 'PAYLOAD_TOO_LARGE', '请求内容过大')
    }
    let raw = ''
    try { raw = await request.text() } catch { return fail(400, 'BAD_REQUEST', '请求格式不正确') }
    if (Buffer.byteLength(raw, 'utf8') > MAX_BODY_BYTES) return fail(413, 'PAYLOAD_TOO_LARGE', '请求内容过大')
    let body = null
    try { body = raw.trim() ? JSON.parse(raw) : {} } catch { return fail(400, 'BAD_REQUEST', '请求格式不正确') }
    if (!obj(body)) return fail(400, 'BAD_REQUEST', '请求格式不正确')
    try {
      if (sub === '/api/gemini/send') return await handleSend(body)
      if (sub === '/api/gemini/new') return await handleNew(body)
      if (sub === '/api/gemini/cancel') return await handleCancel(body)
    } catch {
      return fail(500, 'INTERNAL_ERROR', '操作失败，请稍后重试')
    }
    return fail(404, 'NOT_FOUND', '接口不存在')
  }
}

/**
 * Adapt the Fetch-style resource to a Node HTTP handler. DSH's webServer only
 * dispatches GET/HEAD to `resource` routes, so the three POST write endpoints
 * are registered as exact `handler` routes using this adapter.
 */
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
        const declared = Number(rawHeaders['content-length'])
        if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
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
          if (total > MAX_BODY_BYTES) { tooBig = true; break }
          chunks.push(buf)
        }
        if (tooBig) {
          sendJson(res, 413, { ok: false, code: 'PAYLOAD_TOO_LARGE', message: '请求内容过大' })
          try { req.resume() } catch { /* ignore */ }
          return
        }
        body = Buffer.concat(chunks)
      }
      const request = {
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
