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

// ---------------------------------------------------------------------
// Codex availability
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
