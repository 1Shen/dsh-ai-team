import { SNAPSHOT_VERSION, MAX_JOBS, MAX_TURN_CACHE, MAX_JOB_CACHE, JOBS_CACHE_TTL_MS, TURN_ID_RE, readJsonFile, readTextFile, obj, normalizeTurn, effectiveTurnStatus, readJob, createBridgeReader, sanitizeTurnError, freezeTimeline } from './http.mjs'
import fs from 'node:fs'
import path from 'node:path'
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
export function createBridgeStore(bridgeDir, options = {}) {
  const root = path.resolve(bridgeDir)
  const statePath = path.join(root, 'relay-state.json')
  const turnsDir = path.join(root, 'turns')
  const runsDir = path.join(root, 'runs')
  const legacy = createBridgeReader(root)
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
        const rawEv = readTextFile(eventsPath)
        c.evText = rawEv || ''
        c.evReleased = false
      }
      c.norm = normalizeTurn(c.evText, c.meta)
      stats.eventsParses += 1
      c.normDirty = false
    }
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
      if (!conversationId && !turnIds.length) continue
      const lastId = typeof rb.last_turn_id === 'string' && TURN_ID_RE.test(rb.last_turn_id) && !rb.last_turn_id.includes('..')
        ? rb.last_turn_id
        : null
      let excerptTurnId = null
      if (turnIds.length) {
        excerptTurnId = lastId && turnIds.includes(lastId) ? lastId : turnIds[turnIds.length - 1]
      }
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
