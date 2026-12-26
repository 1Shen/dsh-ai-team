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
export const SESSION_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/
export const MODEL_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,80}$/
export const TURN_ID_RE = /^[A-Za-z0-9._-]{1,100}$/
export const PLUGIN_DIR = path.dirname(fileURLToPath(import.meta.url))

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

export function safeJson(value) {
  try { return JSON.stringify(value) } catch { return String(value) }
}

export function readJsonFile(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return null }
}

export function readTextFile(file) {
  try { return fs.readFileSync(file, 'utf8') } catch { return null }
}

export function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false
  try {
    process.kill(pid, 0)
    return true
  } catch (e) {
    return !!e && e.code === 'EPERM'
  }
}

export function previewOf(text, max = 160) {
  const flat = String(text || '').replace(/\s+/g, ' ').trim()
  return flat.length > max ? flat.slice(0, max) + '…' : flat
}

export function obj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v) ? v : null }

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

export function readTurnMeta(turnsDir, turnId) {
  if (typeof turnId !== 'string' || !/^[A-Za-z0-9._-]{1,100}$/.test(turnId) || turnId.includes('..')) return null
  return readJsonFile(path.join(turnsDir, turnId, 'meta.json'))
}

export function effectiveTurnStatus(meta, indexEntry) {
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

export function summarizeTurn(turnId, indexEntry, meta) {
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

export function effectiveJobStatus(meta) {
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

export function recoverJobFromEvents(dir) {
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

export function readJob(runsDir, dirName, meta) {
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
