import { REMOTE_ACTIVE_STATES, REMOTE_FAILED_STATES, REMOTE_FOLD_CHARS, REMOTE_FOLD_LINES, REMOTE_POLL_ACTIVE_MS, REMOTE_POLL_BACKGROUND_MS, REMOTE_POLL_IDLE_MS } from './i18n.js'
import { oneLine, pad2 } from './format.js'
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
