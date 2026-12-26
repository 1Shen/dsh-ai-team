import { redactSensitiveText } from './repo-rooms.mjs'

export const INBOX_TYPE_RANK = Object.freeze({
  remote_approval: 0,
  deepseek_needs_user: 1,
  gemini_handoff: 3,
})

const HANDOFF_MEMBER_STATUSES = new Set(['needs_handoff', 'waiting_handoff'])
const GROUP_CALLER_PREFIX = 'ec-group-'

function toMs(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim()) {
    const t = Date.parse(value)
    if (Number.isFinite(t)) return t
  }
  return null
}

function isExpired(value, nowMs) {
  const t = toMs(value)
  return t !== null && t <= nowMs
}

function safeInline(value, activeCodes = [], max = 200) {
  const s = redactSensitiveText(typeof value === 'string' ? value : String(value ?? ''), activeCodes)
    .replace(/\s+/g, ' ')
    .trim()
  if (!s) return ''
  return s.length > max ? s.slice(0, max - 1) + '…' : s
}

function safePreview(value, activeCodes = [], max = 60) {
  return safeInline(value, activeCodes, max)
}

/**
 * Aggregate the read-only inbox items from authoritative sources:
 * group active runs and relay pending records.
 * `relayPending` must already be sanitized public records from the bridge
 * (defensively whitelisted again here).
 */
export function buildInboxItems({ store, runner, relayPending = [], now = Date.now } = {}) {
  const nowMs = typeof now === 'function' ? now() : now
  let activeCodes = []
  try { activeCodes = typeof runner?.getActiveCodes === 'function' ? runner.getActiveCodes() || [] : [] } catch { activeCodes = [] }
  const items = []
  const groups = typeof store?.listGroupSummaries === 'function' ? store.listGroupSummaries() : []
  const groupById = new Map()
  const groupNameById = new Map()
  const remoteToGroup = new Map()
  for (const g of groups) {
    if (!g || typeof g.id !== 'string') continue
    groupById.set(g.id, g)
    groupNameById.set(g.id, typeof g.name === 'string' ? g.name : '')
  }

  for (const g of groups) {
    if (!g || typeof g.id !== 'string') continue
    let q = null
    try { q = store.getGroupQueueState(g.id) } catch { q = null }
    const activeRunIds = q
      ? (Array.isArray(q.activeRunIds) ? q.activeRunIds : (typeof q.activeRunId === 'string' && q.activeRunId ? [q.activeRunId] : []))
      : []
    for (const activeRunId of activeRunIds) {
    if (!activeRunId) continue
    let run = null
    try { run = store.getRun(g.id, activeRunId) } catch { run = null }
    if (!run || !Array.isArray(run.members)) continue
    const membersMeta = Array.isArray(g.members) ? g.members : []
    const runPreview = safePreview(run.text, activeCodes, 60)
    for (const m of run.members) {
      if (!m || typeof m.memberId !== 'string') continue
      if (typeof m.remoteRequestId === 'string' && m.remoteRequestId) remoteToGroup.set(m.remoteRequestId, g.id)
      let type = ''
      if (m.status === 'pending_approval') type = 'remote_approval'
      else if (m.status === 'needs_user') type = 'deepseek_needs_user'
      else if (HANDOFF_MEMBER_STATUSES.has(m.status)) type = 'gemini_handoff'
      if (!type) continue
      const meta = membersMeta.find(x => x && x.id === m.memberId) || null
      const createdAt = Number.isFinite(m.startedAt) ? m.startedAt : (Number.isFinite(run.createdAt) ? run.createdAt : null)
      const expiresAt = m.expiresAt || null
      if (type === 'remote_approval' && isExpired(expiresAt, nowMs)) continue
      const memberName = meta && typeof meta.displayName === 'string' && meta.displayName
        ? meta.displayName
        : (typeof m.displayName === 'string' && m.displayName ? m.displayName : m.memberId)
      let hasCode = false
      if (type === 'remote_approval' && typeof runner?.hasCode === 'function') {
        try { hasCode = runner.hasCode(run.id, m.memberId) === true } catch { hasCode = false }
      }
      items.push({
        id: `group:${g.id}:${run.id}:${m.memberId}:${type}`,
        source: 'group',
        type,
        groupId: g.id,
        groupName: typeof g.name === 'string' ? g.name : '',
        runId: run.id,
        memberId: m.memberId,
        memberName,
        channel: typeof m.channel === 'string' ? m.channel : null,
        state: m.status,
        waitReason: safeInline(m.waitReason || '', activeCodes, 200),
        taskPreview: runPreview,
        createdAt,
        expiresAt,
        ...(type === 'remote_approval' && typeof m.remoteRequestId === 'string' && m.remoteRequestId
          ? { remoteRequestId: m.remoteRequestId }
          : {}),
        callerSessionId: typeof g.anchorSessionId === 'string' && g.anchorSessionId ? g.anchorSessionId : '',
        hasCode,
      })
    }
    }
  }

  const groupRemoteIds = new Set(items.filter(it => it.type === 'remote_approval' && it.source === 'group' && it.remoteRequestId).map(it => it.remoteRequestId))
  const seenRemote = new Set()
  const remoteList = Array.isArray(relayPending) ? relayPending : []
  for (const rec of remoteList) {
    if (!rec || typeof rec !== 'object') continue
    if (rec.state !== 'pending') continue
    if (typeof rec.id !== 'string' || !rec.id.trim()) continue
    const rid = rec.id.trim()
    if (seenRemote.has(rid)) continue
    seenRemote.add(rid)
    if (groupRemoteIds.has(rid)) continue
    if (isExpired(rec.expires_at, nowMs)) continue
    const caller = typeof rec.caller_session_id === 'string' && rec.caller_session_id.trim() ? rec.caller_session_id.trim() : null
    let gid = remoteToGroup.get(rid) || ''
    if (!gid && caller && caller.startsWith(GROUP_CALLER_PREFIX)) {
      const candidate = caller.slice(GROUP_CALLER_PREFIX.length)
      if (groupById.has(candidate)) gid = candidate
    }
    const type = typeof rec.type === 'string' && rec.type ? rec.type : 'task'
    const summary = safePreview(rec.title || rec.workspace || '', activeCodes, 60) || type
    items.push({
      id: `remote:${rid}`,
      source: 'remote',
      type: 'remote_approval',
      ...(gid ? { groupId: gid, groupName: groupNameById.get(gid) || '' } : {}),
      state: 'pending',
      waitReason: '',
      taskPreview: summary,
      remoteType: type,
      createdAt: toMs(rec.created_at) ?? (typeof rec.created_at === 'string' ? rec.created_at : null),
      expiresAt: toMs(rec.expires_at) ?? (typeof rec.expires_at === 'string' ? rec.expires_at : null),
      remoteRequestId: rid,
      callerSessionId: caller,
      channel: null,
      hasCode: false,
    })
  }

  const rankOf = (type) => Object.prototype.hasOwnProperty.call(INBOX_TYPE_RANK, type) ? INBOX_TYPE_RANK[type] : 9
  items.sort((a, b) => {
    const ra = rankOf(a.type)
    const rb = rankOf(b.type)
    if (ra !== rb) return ra - rb
    if (a.type === 'remote_approval') {
      const ea = toMs(a.expiresAt)
      const eb = toMs(b.expiresAt)
      const va = ea === null ? Infinity : ea
      const vb = eb === null ? Infinity : eb
      if (va !== vb) return va - vb
    }
    const ca = toMs(a.createdAt)
    const cb = toMs(b.createdAt)
    const va = ca === null ? Infinity : ca
    const vb = cb === null ? Infinity : cb
    if (va !== vb) return va - vb
    return String(a.id).localeCompare(String(b.id))
  })
  return items
}
