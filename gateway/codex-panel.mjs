import { attachmentPrompt, withFiles } from './attachments.mjs'
import { meta, saveDm } from './db.mjs'
import { normalize } from './normalize.mjs'
export * from './codex-state.mjs'
import { CODEX_PANEL_STATE_VERSION, CODEX_PANEL_MAX_TURNS, CODEX_MODEL_ID_RE, CODEX_DEFAULT_MODEL, CODEX_DEFAULT_SANDBOX, CODEX_DEFAULT_POLL_SLICE_MS, CODEX_DEFAULT_TIMEOUT_MS, CODEX_ERROR_MESSAGES, EFFORT_SET, SANDBOX_SET, TERMINAL_JOB_STATUSES, DM_KEY_RE, STATUS_CACHE_TTL_MS, DIAG_QUOTA_FRESH_MS, DEFAULT_STATUS_WAIT_MS, defaultCodexBridgeDir, expandHome, isPlainObject, httpError, dmKey, nowIso, normalizeCodexUsage, sanitizeCodexError, sanitizeTurn, cloneTurn, normalizeState, sanitizeModels, sanitizeQuota, normalizeCodexStatus, atomicWriteText } from './codex-state.mjs'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { MAX_MESSAGE_CHARS, SESSION_ID_RE } from './routes-dm.mjs'
import {
  cancelCodexJob as runnerCancelCodexJob,
  getCodexStatus as runnerGetCodexStatus,
  listCodexModels as runnerListCodexModels,
  startCodexJob as runnerStartCodexJob,
  waitCodexJob as runnerWaitCodexJob,
} from './adapters/codex-adapter.mjs'
import { createCodexQuotaProbe, isCodexQuotaAvailable } from './adapters/codex-quota.mjs'
export function createCodexPanelHost(options = {}) {
  const expanded = expandHome(options.bridgeDir)
  const bridgeDir = path.resolve(expanded || defaultCodexBridgeDir())
  const stateFile = typeof options.stateFile === 'string' && options.stateFile.trim()
    ? path.resolve(expandHome(options.stateFile))
    : path.join(bridgeDir, 'codex-panel-dm.json')
  const now = typeof options.now === 'function' ? options.now : () => Date.now()
  const startJob = typeof options.startCodexJob === 'function' ? options.startCodexJob : runnerStartCodexJob
  const waitJob = typeof options.waitCodexJob === 'function' ? options.waitCodexJob : runnerWaitCodexJob
  const cancelJob = typeof options.cancelCodexJob === 'function' ? options.cancelCodexJob : runnerCancelCodexJob
  const listModelsFn = typeof options.listCodexModels === 'function' ? options.listCodexModels : runnerListCodexModels
  const getStatusFn = typeof options.getCodexStatus === 'function' ? options.getCodexStatus : runnerGetCodexStatus
  const resolveCwdForSession = typeof options.resolveCwdForSession === 'function' ? options.resolveCwdForSession : null
  const pollSliceMs = Number.isFinite(options.pollSliceMs) && options.pollSliceMs > 0
    ? options.pollSliceMs
    : CODEX_DEFAULT_POLL_SLICE_MS
  const timeoutMs = Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
    ? options.timeoutMs
    : CODEX_DEFAULT_TIMEOUT_MS
  const statusWaitMs = Number.isFinite(options.statusWaitMs) && options.statusWaitMs >= 0
    ? options.statusWaitMs
    : DEFAULT_STATUS_WAIT_MS

  let quotaProbe = null
  if (typeof options.quotaProbe === 'function') quotaProbe = { getQuota: options.quotaProbe }
  else if (options.quotaProbe && typeof options.quotaProbe.getQuota === 'function') quotaProbe = options.quotaProbe
  else if (typeof options.getQuota === 'function') quotaProbe = { getQuota: options.getQuota }
  function ensureQuotaProbe() {
    if (!quotaProbe) quotaProbe = createCodexQuotaProbe()
    return quotaProbe
  }

  let state = readStateFromDisk()
  /** @type {Map<string, {turnId:string, jobId:string|null, startedAt:number, finished:boolean, disposed:boolean, cancelRequested:boolean, done:Promise<void>, resolveDone:()=>void}>} */
  const active = new Map()
  const pendingAnchors = new Set()
  let disposed = false
  let modelsCache = []
  let statusCache = { value: null, at: 0, inflight: null }
  let quotaCache = { has: false, at: 0, quota: null, available: false }
  let diagQuotaInflight = null
  let disposedJobs = []

  function readStateFromDisk() {
    if (options.db) return normalizeState(meta(options.db, "dm:codex"))
    let raw = null
    try { raw = JSON.parse(fs.readFileSync(stateFile, 'utf8')) } catch { raw = null }
    return normalizeState(raw)
  }

  function persistState() {
    if (options.db) return saveDm(options.db, 'codex', state)
    const payload = JSON.stringify({
      version: CODEX_PANEL_STATE_VERSION,
      bindings: state.bindings,
      prefs: state.prefs,
      turns: state.turns,
    })
    try {
      atomicWriteText(stateFile, payload)
    } catch {
      throw httpError(500, 'STATE_WRITE_FAILED', CODEX_ERROR_MESSAGES.STATE_WRITE_FAILED)
    }
  }

  /**
   * Any on-disk `running` turn without a live in-memory task was interrupted by
   * a process restart: mark it failed so the UI never waits forever.
   */
  function recoverInterruptedTurns() {
    let changed = false
    const ts = nowIso(now())
    for (const [key, turns] of Object.entries(state.turns)) {
      const m = DM_KEY_RE.exec(key)
      if (!m) continue
      const anchor = m[1]
      const entry = active.get(anchor)
      for (const turn of turns) {
        if (turn.status !== 'running') continue
        if (entry && entry.turnId === turn.id && !entry.finished) continue
        turn.status = 'failed'
        turn.error = CODEX_ERROR_MESSAGES.INTERRUPTED
        turn.finished_at = ts
        changed = true
      }
    }
    return changed
  }

  if (recoverInterruptedTurns()) {
    try { persistState() } catch { /* snapshot retries best-effort */ }
  }

  function assertAnchor(anchor) {
    if (typeof anchor !== 'string' || !SESSION_ID_RE.test(anchor)) {
      throw httpError(400, 'INVALID_SESSION', '会话标识不合法')
    }
    return anchor
  }

  function activeEntryOf(anchor) {
    const entry = active.get(anchor)
    return entry && !entry.finished ? entry : null
  }

  function findTurn(key, turnId) {
    const turns = state.turns[key]
    if (!Array.isArray(turns)) return null
    return turns.find((t) => t.id === turnId) || null
  }

  function setBinding(key, sessionId, sandbox = null) {
    if (typeof sessionId !== 'string' || !sessionId.trim()) return false
    const effectiveSandbox = sandbox && SANDBOX_SET.has(sandbox)
      ? sandbox
      : (state.prefs[key]?.sandbox || state.bindings[key]?.sandbox || CODEX_DEFAULT_SANDBOX)
    state.bindings[key] = {
      codex_session_id: sessionId.trim(),
      sandbox: effectiveSandbox,
      updated_at: nowIso(now()),
    }
    return true
  }

  function applyNormalizedEvent(turn, evt) {
    if (!turn || !evt || typeof evt !== 'object') return
    if (evt.type === 'text_delta' && typeof evt.text === 'string' && evt.text) {
      turn.reply_text = evt.text
      return
    }
    if (evt.type === 'thought_delta' && typeof evt.text === 'string' && evt.text) {
      turn.thinkingText = ((turn.thinkingText || '') + (turn.thinkingText ? '\n' : '') + evt.text).slice(-8000)
      return
    }
    if (evt.type !== 'tool_call' && evt.type !== 'tool_result') return
    if (!Array.isArray(turn.timeline)) turn.timeline = []
    const callId = typeof evt.callId === 'string' && evt.callId ? evt.callId : ''
    let item = callId ? turn.timeline.find((x) => x && x.callId === callId) : null
    if (!item) {
      item = { kind: 'tool', callId: callId || ('tool-' + turn.timeline.length), name: evt.name || 'tool', display_name: evt.name || 'tool', state: 'running', summary: '' }
      turn.timeline.push(item)
      if (turn.timeline.length > 60) turn.timeline = turn.timeline.slice(-60)
    }
    if (evt.name) { item.name = evt.name; item.display_name = evt.name }
    if (evt.type === 'tool_result') {
      item.state = evt.ok === false ? 'error' : 'done'
      if (evt.summary) item.summary = String(evt.summary).slice(0, 512)
    }
  }

  function pushTurnEvent(turn, rawEvt) {
    if (!turn || !rawEvt || typeof rawEvt !== 'object') return
    for (const evt of normalize(rawEvt, 'codex')) applyNormalizedEvent(turn, evt)
  }

  function setPrefs(key, turn) {
    state.prefs[key] = {
      model: turn.model || null,
      effort: turn.effort || null,
      sandbox: turn.sandbox && SANDBOX_SET.has(turn.sandbox) ? turn.sandbox : CODEX_DEFAULT_SANDBOX,
    }
  }

  function startStatusProbe() {
    if (statusCache.inflight) return statusCache.inflight
    const run = Promise.resolve()
      .then(() => getStatusFn())
      .then((raw) => {
        const norm = normalizeCodexStatus(raw)
        statusCache.value = norm
        statusCache.at = now()
        return norm
      })
      .catch(() => {
        const norm = { available: false, logged_in: false }
        statusCache.value = norm
        statusCache.at = now()
        return norm
      })
      .finally(() => { statusCache.inflight = null })
    statusCache.inflight = run
    return run
  }

  async function readStatus({ force = false, waitMs = 0 } = {}) {
    const fresh = statusCache.value && (now() - statusCache.at) < STATUS_CACHE_TTL_MS
    if (!force && fresh) return statusCache.value
    const inflight = startStatusProbe()
    if (!(waitMs > 0)) {
      void inflight.catch(() => {})
      return statusCache.value
    }
    let timer = null
    const timeout = new Promise((resolve) => {
      timer = setTimeout(() => resolve(null), waitMs)
      timer.unref?.()
    })
    try {
      const result = await Promise.race([inflight.catch(() => null), timeout])
      return result || statusCache.value
    } finally {
      if (timer) clearTimeout(timer)
    }
  }

  async function snapshot(anchorSessionId) {
    const anchor = assertAnchor(anchorSessionId)
    if (recoverInterruptedTurns()) {
      try { persistState() } catch { /* keep serving the honest in-memory state */ }
    }
    const key = dmKey(anchor)
    const binding = state.bindings[key] || null
    const prefs = state.prefs[key] || null
    const entry = activeEntryOf(anchor)
    const status = await readStatus({ waitMs: statusWaitMs })
    const allTurns = (state.turns[key] || []).map(cloneTurn)
    const groupTurns = allTurns.filter((t) => t && t.source === 'group')
    const activeGroupTurn = groupTurns.find((t) => t.status === 'running') || null
    return {
      ok: true,
      dsh_session_id: anchor,
      bound: Boolean(binding && binding.codex_session_id),
      session_id: binding && binding.codex_session_id ? binding.codex_session_id : null,
      binding_sandbox: binding && typeof binding.sandbox === 'string' ? binding.sandbox : null,
      running: Boolean(entry),
      active_turn_id: entry ? entry.turnId : null,
      turns: allTurns,
      group_turns: groupTurns,
      active_group_turn: activeGroupTurn,
      model: prefs && typeof prefs.model === 'string' && prefs.model ? prefs.model : CODEX_DEFAULT_MODEL,
      effort: prefs && typeof prefs.effort === 'string' && prefs.effort ? prefs.effort : null,
      sandbox: prefs && typeof prefs.sandbox === 'string' && SANDBOX_SET.has(prefs.sandbox) ? prefs.sandbox : CODEX_DEFAULT_SANDBOX,
      updated_at: binding && typeof binding.updated_at === 'string' ? binding.updated_at : null,
      codex_available: Boolean(status && status.available),
      codex_logged_in: Boolean(status && status.logged_in),
    }
  }

  async function models({ forceRefresh = false } = {}) {
    try {
      const raw = await listModelsFn({ forceRefresh: Boolean(forceRefresh) })
      const list = sanitizeModels(raw && Array.isArray(raw.models) ? raw.models : [])
      if (raw && raw.ok === true) {
        modelsCache = list
        return { ok: true, models: list.slice(), cached: raw.cached === true }
      }
      const fallback = list.length ? list : modelsCache
      return { ok: false, models: fallback.slice(), cached: fallback.length > 0 }
    } catch {
      return { ok: false, models: modelsCache.slice(), cached: modelsCache.length > 0 }
    }
  }

  async function quota({ refresh = false } = {}) {
    try {
      const probe = ensureQuotaProbe()
      if (!probe || typeof probe.getQuota !== 'function') throw new Error('quota probe unavailable')
      const raw = await probe.getQuota({ forceRefresh: Boolean(refresh) })
      const sanitized = sanitizeQuota(raw)
      const avail = isCodexQuotaAvailable(sanitized)
      const available = avail && avail.available === true
      const availableReason = avail && typeof avail.reason === 'string' && avail.reason ? avail.reason : (available ? 'ChatGPT 配额可用' : 'ChatGPT 配额状态未知')
      quotaCache = { has: true, at: now(), quota: sanitized, available }
      return {
        ok: true,
        quota: sanitized,
        available,
        availableReason,
        peak: null, suggestion: null,
      }
    } catch {
      quotaCache = { has: true, at: now(), quota: null, available: false }
      return {
        ok: false,
        code: 'QUOTA_UNAVAILABLE',
        message: CODEX_ERROR_MESSAGES.QUOTA_FAILED,
        quota: null,
        available: false,
        availableReason: 'ChatGPT 配额状态未知',
        peak: null, suggestion: null,
      }
    }
  }

  /**
   * Non-blocking, redacted flags for desktop-diag (booleans or null).
   * `probe: false` reports cached readiness only (no CLI/quota subprocess is
   * launched from telemetry refreshes); the Host passes false so diag reads
   * never spawn Codex behind the user's back.
   */
  function getDiagFlags({ probe = true } = {}) {
    try {
      if (probe) {
        const statusFresh = statusCache.value && (now() - statusCache.at) < STATUS_CACHE_TTL_MS
        if (!statusFresh && !statusCache.inflight) {
          try { void startStatusProbe().catch(() => {}) } catch { /* ignore */ }
        }
        if (!quotaCache.has || (now() - quotaCache.at) >= DIAG_QUOTA_FRESH_MS) {
          if (!diagQuotaInflight) {
            diagQuotaInflight = Promise.resolve()
              .then(() => quota({ refresh: false }))
              .catch(() => null)
              .finally(() => { diagQuotaInflight = null })
          }
        }
      }
    } catch { /* telemetry must never break the Host */ }
    return {
      codex_available: statusCache.value ? statusCache.value.available === true : null,
      codex_logged_in: statusCache.value ? statusCache.value.logged_in === true : null,
      codex_quota_ok: quotaCache.has ? quotaCache.available === true : null,
    }
  }

  async function send(input = {}) {
    if (disposed) throw httpError(503, 'CODEX_UNAVAILABLE', 'ChatGPT（Codex）通道暂不可用，请稍后重试。')
    if (!isPlainObject(input)) throw httpError(400, 'BAD_REQUEST', '请求格式不正确')
    const anchor = assertAnchor(input.dsh_session_id)
    const { publicList, imagePaths, filePaths } = options.attachments?.resolveAttachments(input.attachments) || { publicList: [] }
    const text = input.text === undefined && publicList.length ? '' : input.text
    if (typeof text !== 'string') throw httpError(400, 'BAD_REQUEST', '请求格式不正确')
    if (!text.trim() && !publicList.length) throw httpError(400, 'EMPTY_MESSAGE', '消息不能为空。')
    if (text.length > MAX_MESSAGE_CHARS) {
      throw httpError(413, 'MESSAGE_TOO_LONG', '消息过长（超过 30000 字符），请拆段发送或放到文件里。')
    }
    const key = dmKey(anchor)
    const prefs = state.prefs[key] || null

    let model = prefs && prefs.model ? prefs.model : CODEX_DEFAULT_MODEL
    if (input.model !== undefined && input.model !== null && input.model !== '') {
      if (typeof input.model !== 'string' || !CODEX_MODEL_ID_RE.test(input.model)) {
        throw httpError(400, 'INVALID_MODEL', '模型标识不合法')
      }
      model = input.model
    }

    let effort = prefs && prefs.effort ? prefs.effort : null
    if (input.effort !== undefined) {
      if (input.effort === null || input.effort === '') effort = null
      else if (typeof input.effort !== 'string' || !EFFORT_SET.has(input.effort)) {
        throw httpError(400, 'INVALID_EFFORT', '推理档位不合法')
      } else effort = input.effort
    }

    let sandbox = prefs && prefs.sandbox && SANDBOX_SET.has(prefs.sandbox) ? prefs.sandbox : CODEX_DEFAULT_SANDBOX
    if (input.sandbox !== undefined && input.sandbox !== null && input.sandbox !== '') {
      if (typeof input.sandbox !== 'string' || !SANDBOX_SET.has(input.sandbox)) {
        throw httpError(400, 'INVALID_SANDBOX', '沙箱模式不合法')
      }
      sandbox = input.sandbox
    }

    if (activeEntryOf(anchor) || pendingAnchors.has(anchor)) {
      throw httpError(409, 'CODEX_BUSY', CODEX_ERROR_MESSAGES.BUSY)
    }
    pendingAnchors.add(anchor)
    try {
      let cwd = null
      if (resolveCwdForSession) {
        try { cwd = await resolveCwdForSession(anchor) } catch { cwd = null }
        if (typeof cwd !== 'string' || !cwd.trim()) {
          throw httpError(400, 'SESSION_UNAVAILABLE', CODEX_ERROR_MESSAGES.SESSION_UNAVAILABLE)
        }
        cwd = cwd.trim()
      } else {
        if (typeof input.cwd !== 'string' || !input.cwd.trim()) {
          throw httpError(400, 'INVALID_CWD', CODEX_ERROR_MESSAGES.INVALID_CWD)
        }
        cwd = input.cwd.trim()
      }
      try {
        if (!path.isAbsolute(cwd) || !fs.statSync(cwd).isDirectory()) throw new Error('bad cwd')
      } catch {
        if (resolveCwdForSession) throw httpError(400, 'SESSION_UNAVAILABLE', CODEX_ERROR_MESSAGES.SESSION_UNAVAILABLE)
        throw httpError(400, 'INVALID_CWD', CODEX_ERROR_MESSAGES.INVALID_CWD)
      }
      cwd = path.resolve(cwd)

      if (activeEntryOf(anchor)) throw httpError(409, 'CODEX_BUSY', CODEX_ERROR_MESSAGES.BUSY)

      const createdIso = nowIso(now())
      const turnId = `ct-${now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`
      const turn = {
        id: turnId,
        ...(publicList.length ? { attachments: publicList } : {}),
        user_text: text,
        reply_text: '',
        status: 'running',
        created_at: createdIso,
        finished_at: null,
        usage: null,
        error: null,
        model,
        effort,
        sandbox,
        job_id: null,
      }
      const previousTurns = state.turns[key]
      const turns = Array.isArray(previousTurns) ? previousTurns.slice() : []
      turns.push(turn)
      state.turns[key] = turns.slice(-CODEX_PANEL_MAX_TURNS)

      let resolveDone = null
      const done = new Promise((resolve) => { resolveDone = resolve })
      const entry = {
        turnId,
        jobId: null,
        startedAt: now(),
        finished: false,
        disposed: false,
        cancelRequested: false,
        done,
        resolveDone,
      }
      active.set(anchor, entry)
      try { persistState() } catch (err) {
        active.delete(anchor)
        if (previousTurns === undefined) delete state.turns[key]
        else state.turns[key] = previousTurns
        throw err
      }

      let job = null
      try {
        const bound = state.bindings[key] || null
        const boundSandbox = bound?.sandbox || prefs?.sandbox || null
        const reuseSessionId = bound?.codex_session_id && (!boundSandbox || boundSandbox === sandbox)
          ? bound.codex_session_id
          : null
        const prefix = !reuseSessionId && options.buildDmPrefix?.('codex')
        job = await startJob({
          onEvent:event=>{pushTurnEvent(turn,event);options.onEvent?.(key+':codex',event)},
          images: imagePaths,
          prompt: (prefix ? prefix + '\n\n' : '') + withFiles(text.trim() ? text : attachmentPrompt(publicList), filePaths),
          cwd,
          sandbox,
          model,
          effort,
          session_id: reuseSessionId,
          timeout_seconds: Math.max(1, Math.round(timeoutMs / 1000)),
          wait_seconds: 0,
        })
      } catch { job = null }

      const jobId = job && typeof job.job_id === 'string' && job.job_id ? job.job_id : null
      if (!jobId) {
        turn.status = 'failed'
        turn.error = CODEX_ERROR_MESSAGES.FAILED
        turn.reply_text = ''
        turn.finished_at = nowIso(now())
        active.delete(anchor)
        entry.finished = true
        entry.resolveDone()
        try { persistState() } catch { /* the original failure is what we report */ }
        throw httpError(503, 'CODEX_START_FAILED', CODEX_ERROR_MESSAGES.START_FAILED)
      }
      turn.job_id = jobId
      entry.jobId = jobId
      try {
        persistState()
      } catch (err) {
        try { await cancelJob(jobId) } catch { /* best effort */ }
        turn.status = 'failed'
        turn.error = CODEX_ERROR_MESSAGES.FAILED
        turn.finished_at = nowIso(now())
        entry.finished = true
        try { active.delete(anchor) } catch { /* ignore */ }
        entry.resolveDone()
        try { persistState() } catch { /* ignore */ }
        throw err
      }
      void runTurn(anchor, key, turn, entry).catch(() => {})
      return { ok: true, accepted: true, turn_id: turnId }
    } finally {
      pendingAnchors.delete(anchor)
    }
  }

  async function runTurn(anchor, key, turn, entry) {
    let result = null
    let ourTimeout = false
    try {
      const deadline = Date.now() + timeoutMs
      while (!entry.finished && !entry.disposed && !disposed) {
        const remaining = deadline - Date.now()
        if (remaining <= 0) { ourTimeout = true; break }
        const sliceMs = Math.max(1, Math.min(pollSliceMs, remaining))
        let slice = null
        try { slice = await waitJob(entry.jobId, sliceMs / 1000) } catch { slice = null }
        if (entry.finished || entry.disposed || disposed) return
        if (!slice) break
        result = slice
        if (typeof result.status === 'string' && TERMINAL_JOB_STATUSES.has(result.status)) break
        if (typeof result.status === 'string' && !['running', 'queued', 'pending'].includes(result.status)) break
      }
      if (entry.finished || entry.disposed || disposed) return
      const finishedIso = nowIso(now())
      if (ourTimeout) {
        turn.status = 'failed'
        turn.error = CODEX_ERROR_MESSAGES.TIMEOUT
        turn.finished_at = finishedIso
        try { void Promise.resolve(cancelJob(entry.jobId)).catch(() => {}) } catch { /* ignore */ }
      } else if (!result) {
        turn.status = 'failed'
        turn.error = CODEX_ERROR_MESSAGES.FAILED
        turn.finished_at = finishedIso
      } else if (result.status === 'completed') {
        const finalText = typeof result.final_text === 'string' ? result.final_text : ''
        turn.usage = normalizeCodexUsage(result.usage)
        if (finalText.trim()) {
          turn.status = 'completed'
          turn.reply_text = finalText
          turn.error = null
          turn.finished_at = finishedIso
          setBinding(key, result.session_id, turn.sandbox)
          setPrefs(key, turn)
          void Promise.resolve().then(() => options.onDmTurnCompleted?.({
            memberId: 'codex', sourceKey: 'dm:codex:' + anchor, turnId: turn.id,
            userText: turn.user_text, assistantText: finalText, timestampMs: now(),
          })).catch(() => {})
        } else {
          turn.status = 'failed'
          turn.error = CODEX_ERROR_MESSAGES.FAILED
          turn.finished_at = finishedIso
          setBinding(key, result.session_id)
        }
      } else if (result.status === 'cancelled') {
        turn.status = 'cancelled'
        turn.error = CODEX_ERROR_MESSAGES.CANCELLED
        turn.reply_text = ''
        turn.usage = normalizeCodexUsage(result.usage)
        turn.finished_at = finishedIso
      } else {
        turn.status = 'failed'
        turn.error = sanitizeCodexError(result.error || result.message || '')
        turn.usage = normalizeCodexUsage(result.usage)
        turn.finished_at = finishedIso
        setBinding(key, result.session_id)
      }
    } catch {
      if (!entry.finished) {
        turn.status = 'failed'
        turn.error = CODEX_ERROR_MESSAGES.FAILED
        turn.finished_at = nowIso(now())
      }
    } finally {
      entry.finished = true
      if (active.get(anchor) === entry) active.delete(anchor)
      try { persistState() } catch { /* background persistence is best effort */ }
      try { entry.resolveDone() } catch { /* ignore */ }
    }
  }

  async function cancel(input = {}) {
    if (!isPlainObject(input)) throw httpError(400, 'BAD_REQUEST', '请求格式不正确')
    const anchor = assertAnchor(input.dsh_session_id)
    const entry = activeEntryOf(anchor)
    if (!entry || !entry.jobId) throw httpError(409, 'NO_ACTIVE_TURN', CODEX_ERROR_MESSAGES.NO_ACTIVE_TURN)
    entry.cancelRequested = true
    try {
      await cancelJob(entry.jobId)
    } catch {
      entry.cancelRequested = false
      throw httpError(503, 'CANCEL_FAILED', CODEX_ERROR_MESSAGES.CANCEL_FAILED)
    }
    const key = dmKey(anchor)
    if (entry.finished || active.get(anchor) !== entry) {
      const raced = findTurn(key, entry.turnId)
      if (raced && raced.status === 'cancelled') return { ok: true, cancelled: true }
      throw httpError(409, 'NO_ACTIVE_TURN', CODEX_ERROR_MESSAGES.NO_ACTIVE_TURN)
    }
    entry.finished = true
    active.delete(anchor)
    const turn = findTurn(key, entry.turnId)
    if (turn && turn.status === 'running') {
      turn.status = 'cancelled'
      turn.error = CODEX_ERROR_MESSAGES.CANCELLED
      turn.reply_text = ''
      turn.finished_at = nowIso(now())
    }
    try { persistState() } catch {
      try { entry.resolveDone() } catch { /* ignore */ }
      throw httpError(500, 'STATE_WRITE_FAILED', CODEX_ERROR_MESSAGES.STATE_WRITE_FAILED)
    }
    try { entry.resolveDone() } catch { /* ignore */ }
    return { ok: true, cancelled: true }
  }

  async function reset(input = {}) {
    if (!isPlainObject(input)) throw httpError(400, 'BAD_REQUEST', '请求格式不正确')
    const anchor = assertAnchor(input.dsh_session_id)
    if (activeEntryOf(anchor) || pendingAnchors.has(anchor)) {
      throw httpError(409, 'CODEX_BUSY', CODEX_ERROR_MESSAGES.BUSY)
    }
    const key = dmKey(anchor)
    if (state.bindings[key]) {
      delete state.bindings[key]
      persistState()
    }
    return { ok: true, reset: true }
  }

  async function dispose() {
    disposed = true
    const entries = Array.from(active.entries())
    const jobs = []
    for (const [, entry] of entries) {
      entry.disposed = true
      if (entry.jobId) {
        try {
          jobs.push(Promise.resolve(cancelJob(entry.jobId)).catch(() => {}))
        } catch { /* ignore */ }
      }
    }
    disposedJobs = jobs
    for (const [anchor, entry] of entries) {
      if (entry.finished) continue
      entry.finished = true
      if (active.get(anchor) === entry) active.delete(anchor)
      const key = dmKey(anchor)
      const turn = findTurn(key, entry.turnId)
      if (turn && turn.status === 'running') {
        turn.status = 'cancelled'
        turn.error = CODEX_ERROR_MESSAGES.CANCELLED
        turn.reply_text = ''
        turn.finished_at = nowIso(now())
      }
      try { entry.resolveDone() } catch { /* ignore */ }
    }
    if (entries.length) {
      try { persistState() } catch { /* uninstall path: best effort */ }
    }
    await Promise.allSettled(jobs)
  }

  function beginGroupTurn(anchor, meta) {
    const key = dmKey(assertAnchor(anchor))
    if (disposed || pendingAnchors.has(anchor) || activeEntryOf(anchor)) throw httpError(409, 'CODEX_BUSY', CODEX_ERROR_MESSAGES.BUSY)
    const turn = sanitizeTurn({
      ...meta, source: 'group', id: 'ct-' + crypto.randomUUID(),
      status: 'running', created_at: nowIso(now()),
    })
    const previous = state.turns[key] || []
    state.turns[key] = previous.concat(turn).slice(-CODEX_PANEL_MAX_TURNS)
    try { persistState() } catch (err) { state.turns[key] = previous; throw err }
    active.set(anchor, { turnId: turn.id, group: true })
    return turn.id
  }

  function updateGroupJob(anchor, id, jobId) {
    const entry = activeEntryOf(anchor)
    if (!entry?.group || entry.turnId !== id) return
    entry.jobId = jobId
    findTurn(dmKey(anchor), id).job_id = jobId
    try { persistState() } catch { /* retry on finish */ }
  }

  function pushGroupEvent(anchor, id, rawEvt) {
    const entry = activeEntryOf(anchor)
    if (!entry?.group || entry.turnId !== id) return
    const turn = findTurn(dmKey(anchor), id)
    if (turn) pushTurnEvent(turn, rawEvt)
  }

  function finishGroupTurn(anchor, id, result) {
    const entry = activeEntryOf(anchor)
    if (!entry?.group || entry.turnId !== id) return
    active.delete(anchor)
    const key = dmKey(anchor)
    const turn = findTurn(key, id)
    turn.status = result.status
    turn.finished_at = nowIso(now())
    turn.reply_text = result.text || turn.reply_text || ''
    turn.job_id = result.jobId || turn.job_id
    turn.usage = normalizeCodexUsage(result.usage)
    if (turn.status === 'failed') turn.error = CODEX_ERROR_MESSAGES.FAILED
    if (turn.status === 'completed') setBinding(key, result.sessionId, result.sandbox || turn.sandbox)
    try { persistState() } catch { /* keep completed reply in memory */ }
  }

  async function updatePrefs(input = {}) {
    if (!isPlainObject(input)) throw httpError(400, 'BAD_REQUEST', '请求格式不正确')
    const anchor = assertAnchor(input.dsh_session_id)
    const key = dmKey(anchor)
    const prev = state.prefs[key] || { model: null, effort: null, sandbox: CODEX_DEFAULT_SANDBOX }
    let sandbox = prev.sandbox && SANDBOX_SET.has(prev.sandbox) ? prev.sandbox : CODEX_DEFAULT_SANDBOX
    if (input.sandbox !== undefined && input.sandbox !== null && input.sandbox !== '') {
      if (typeof input.sandbox !== 'string' || !SANDBOX_SET.has(input.sandbox)) {
        throw httpError(400, 'INVALID_SANDBOX', '沙箱模式不合法')
      }
      sandbox = input.sandbox
    }
    const nextPrefs = {
      model: typeof input.model === 'string' && input.model && CODEX_MODEL_ID_RE.test(input.model) ? input.model : prev.model,
      effort: typeof input.effort === 'string' && EFFORT_SET.has(input.effort) ? input.effort : prev.effort,
      sandbox,
    }
    state.prefs[key] = nextPrefs
    let resetSession = false
    if (input.reset_on_sandbox_change !== false && state.bindings[key] && !activeEntryOf(anchor) && !pendingAnchors.has(anchor)) {
      const boundSandbox = state.bindings[key].sandbox || prev.sandbox || null
      if (boundSandbox !== sandbox) {
        delete state.bindings[key]
        resetSession = true
      }
    }
    persistState()
    return { ok: true, sandbox, reset_session: resetSession, prefs: { ...nextPrefs } }
  }

  return {
    beginGroupTurn, updateGroupJob, pushGroupEvent, finishGroupTurn, updatePrefs,
    getPrefs: anchor => {
      const p = state.prefs[dmKey(assertAnchor(anchor))]
      return p ? { ...p } : { model: null, effort: null, sandbox: CODEX_DEFAULT_SANDBOX }
    },
    getBindingInfo: anchor => {
      const b = state.bindings[dmKey(assertAnchor(anchor))]
      return b ? { ...b } : null
    },
    getBinding: anchor => state.bindings[dmKey(assertAnchor(anchor))]?.codex_session_id || null,
    peekActivity(anchor) {
      const last = anchor && state.turns[dmKey(anchor)]?.at(-1)
      const quota = quotaCache.quota
      return { running: active.has(anchor) || pendingAnchors.has(anchor),
        lastError: ['failed','error'].includes(last?.status),
        available: statusCache.value?.available ?? null, loggedIn: statusCache.value?.logged_in ?? null,
        quotaCode: quota?.code || (quota?.ok && !quotaCache.available ? 'exhausted' : null) }
    },
    snapshotTurns: anchor => (state.turns[dmKey(assertAnchor(anchor))] || []).map(cloneTurn),
    bridgeDir,
    stateFile,
    snapshot,
    models,
    quota,
    send,
    cancel,
    reset,
    dispose,
    getDiagFlags,
    _state: () => JSON.parse(JSON.stringify(state)),
    _activeCount: () => active.size,
  }
}

export * from './routes-codex.mjs'
