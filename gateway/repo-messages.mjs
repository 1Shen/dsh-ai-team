import { buildTurnCardsFromData, MAX_MESSAGES_PER_GROUP, MAX_RUNS_PER_GROUP, MAX_USER_TEXT_CHARS, isPlainObject, deepClone, makeId, messageSenderName } from './routing.mjs'
import { normalizeCleanupMeta } from './text-clean.mjs'
export function createRepoMessages({ indexFile, nowFn, getGroupDataFile, normalizeQueueData, computeActiveRunStatusFromData, refreshActiveRunStatus, findGroupIndex, getGroupMeta }) {
  function appendMessage(groupId, msg) {
    const idx = findGroupIndex(groupId)
    if (idx < 0) return null
    const df = getGroupDataFile(groupId)
    const data = df.get()
    const channelId = typeof msg.channelId === 'string' && /^(?:group|dm:[a-z][a-z0-9_-]{1,30})$/.test(msg.channelId) ? msg.channelId : 'group'
    const clean = {
      channelId,
      ...(msg.meta?.kind === 'quota_notice' && ['member_resting','member_back'].includes(msg.meta.event)
        ? { meta: { kind:'quota_notice', event:msg.meta.event, resetAt:msg.meta.resetAt || null } } : {}),
      id: msg.id || makeId('msg'),
      ...(msg.role === 'system' && msg.meta?.externalReport ? {
        authorName: 'Gemini Web', meta: { externalReport: deepClone(msg.meta.externalReport) },
      } : {}),
      ...(msg.handoffRecord ? { handoffRecord: deepClone(msg.handoffRecord) } : {}),
      role: msg.role === 'user' || msg.role === 'system' ? msg.role : 'member',
      ...(msg.memberId ? { memberId: String(msg.memberId) } : {}),
      ...(msg.displayName ? { displayName: String(msg.displayName) } : {}),
      ...(msg.roleName ? { roleName: String(msg.roleName) } : {}),
      ...(msg.channel ? { channel: String(msg.channel) } : {}),
      ...(msg.thinkingText ? {thinkingText:msg.thinkingText} : {}),
      ...(msg.toolEvents?.length ? {toolEvents:msg.toolEvents} : {}),
      ...(msg.attachments?.length ? { attachments: deepClone(msg.attachments) } : {}),
      text: String(msg.text ?? '').slice(0, MAX_USER_TEXT_CHARS),
      ...(typeof msg.modelText === 'string' ? { modelText: msg.modelText.slice(0, MAX_USER_TEXT_CHARS) } : {}),
      ...(normalizeCleanupMeta(msg.cleanup) ? { cleanup: normalizeCleanupMeta(msg.cleanup) } : {}),
      ...(msg.runId ? { runId: String(msg.runId) } : {}),
      ...(msg.status ? { status: String(msg.status) } : {}),
      ...(Array.isArray(msg.mentions) ? { mentions: msg.mentions.slice(0, 10) } : {}),
      ...(isPlainObject(msg.handoff) && typeof msg.handoff.to === 'string' && msg.handoff.to.trim() && typeof msg.handoff.task === 'string' && msg.handoff.task.trim()
        ? {
            autoHandoff: { state: 'idle' },
            ...(msg.handoffSource === 'mcp' ? { handoffSource: 'mcp' } : {}),
            handoff: {
              to: msg.handoff.to.trim().slice(0, 64),
              task: msg.handoff.task.trim().slice(0, 300),
              ...(typeof msg.handoff.report === 'string' && msg.handoff.report.trim() ? { report: msg.handoff.report.trim().slice(0, 260) } : {}),
              ...(typeof msg.handoff.effort === 'string' && /^(?:normal|low|medium|high)$/i.test(msg.handoff.effort.trim())
                ? { effort: msg.handoff.effort.trim().toLowerCase() }
                : {}),
            },
          }
        : {}),
      createdAt: msg.createdAt || nowFn(),
    }
    data.messages.push(clean)
    if (data.messages.length > MAX_MESSAGES_PER_GROUP) {
      data.messages = data.messages.slice(data.messages.length - MAX_MESSAGES_PER_GROUP)
    }
    df.touch()
    if (channelId !== 'group') return deepClone(clean)
    const g = indexFile.get().groups[idx]
    g.lastMessageSender = messageSenderName(clean, g)
    g.lastMessagePreview = clean.text.replace(/\s+/g, ' ').trim().slice(0, 80)
    g.lastMessageAt = clean.createdAt
    g.updatedAt = clean.createdAt
    indexFile.touch()
    return deepClone(clean)
  }

  function updateMessage(groupId, messageId, patch) {
    const df = getGroupDataFile(groupId)
    if (!df) return null
    const list = df.get().messages
    const item = list.find(m => m && m.id === messageId)
    if (!item) return null
    if (patch.text !== undefined) item.text = String(patch.text).slice(0, MAX_USER_TEXT_CHARS)
    if (patch.status !== undefined) item.status = String(patch.status)
    if (patch.autoHandoff) item.autoHandoff = deepClone(patch.autoHandoff)
    df.touch()
    return deepClone(item)
  }

  function findRunByRequestId(groupId, requestId) {
    if (!requestId) return null
    const df = getGroupDataFile(groupId)
    if (!df) return null
    const data = df.get()
    const map = isPlainObject(data.recentRequestIds) ? data.recentRequestIds : {}
    const runId = map[requestId]
    if (!runId) return null
    const run = data.runs.find(r => r && r.id === runId)
    return run ? deepClone(run) : null
  }

  function addRun(groupId, run, requestId = null) {
    const df = getGroupDataFile(groupId)
    if (!df) return null
    const data = df.get()
    const copy = deepClone(run)
    data.runs.push(copy)
    if (data.runs.length > MAX_RUNS_PER_GROUP) {
      data.runs = data.runs.slice(data.runs.length - MAX_RUNS_PER_GROUP)
    }
    if (requestId) {
      if (!isPlainObject(data.recentRequestIds)) data.recentRequestIds = {}
      data.recentRequestIds[requestId] = copy.id
      const keys = Object.keys(data.recentRequestIds)
      if (keys.length > 50) {
        for (const k of keys.slice(0, keys.length - 50)) delete data.recentRequestIds[k]
      }
    }
    df.touch()
    return deepClone(copy)
  }

  function updateRun(groupId, runId, updater) {
    const df = getGroupDataFile(groupId)
    if (!df) return null
    const data = df.get()
    const idx = data.runs.findIndex(r => r && r.id === runId)
    if (idx < 0) return null
    const next = typeof updater === 'function' ? updater(deepClone(data.runs[idx])) : Object.assign({}, data.runs[idx], updater)
    data.runs[idx] = next
    df.touch()
    return deepClone(next)
  }

  function getRun(groupId, runId) {
    const df = getGroupDataFile(groupId)
    if (!df) return null
    const r = df.get().runs.find(x => x && x.id === runId)
    return r ? deepClone(r) : null
  }

  function setGroupQueueState(groupId, { activeRunIds, activeRunId, pendingQueue } = {}) {
    const df = getGroupDataFile(groupId)
    if (!df) return
    const data = normalizeQueueData(df.get())
    if (Array.isArray(activeRunIds)) {
      data.activeRunIds = activeRunIds.filter(id => typeof id === 'string' && id)
    } else if (activeRunId !== undefined) {
      data.activeRunIds = typeof activeRunId === 'string' && activeRunId ? [activeRunId] : []
    }
    data.activeRunIds = [...new Set(data.activeRunIds)]
    data.activeRunId = data.activeRunIds[0] || null
    if (Array.isArray(pendingQueue)) data.pendingQueue = pendingQueue.slice()
    df.touch()
    refreshActiveRunStatus(groupId)
  }

  function getGroupQueueState(groupId) {
    const df = getGroupDataFile(groupId)
    if (!df) return { activeRunId: null, activeRunIds: [], pendingQueue: [] }
    const data = normalizeQueueData(df.get())
    return {
      activeRunId: data.activeRunId || null,
      activeRunIds: data.activeRunIds.slice(),
      pendingQueue: Array.isArray(data.pendingQueue) ? data.pendingQueue.slice() : [],
    }
  }

  function recoverInterruptedRuns() {
    let recovered = 0
    for (const g of indexFile.get().groups) {
      const df = getGroupDataFile(g.id)
      const data = normalizeQueueData(df.get())
      let changed = false
      const now = nowFn()
      const interrupted = new Set(data.runs.filter(r => r.origin === 'auto-handoff' && r.status === 'queued').map(r => r.id))
      if (interrupted.size) {
        data.pendingQueue = data.pendingQueue.filter(id => !interrupted.has(id))
        changed = true
      }
      for (const item of [...data.messages, ...data.runs]) {
        const card = item.autoHandoff
        if (card && (card.state === 'countdown' || card.state === 'checking_quota' || interrupted.has(card.childRunId))) {
          item.autoHandoff = { state: 'fallback_manual', reason: 'restart' }
          changed = true
        }
      }
      for (const r of data.runs) {
        if (r && ['running', 'queued', 'waiting_handoff'].includes(r.status)) {
          r.status = interrupted.has(r.id) ? 'cancelled' : 'failed'
          r.finishedAt = now
          r.error = '进程重启，运行中断'
          if (Array.isArray(r.members)) {
            for (const m of r.members) {
              if (m && ['running','queued','needs_user','pending','needs_handoff'].includes(m.status)) {
                m.status = r.status
                m.error = '进程重启，运行中断'
                m.finishedAt = now
              }
            }
          }
          if (r.synthesis && (r.synthesis.status === 'running' || r.synthesis.status === 'queued')) {
            r.synthesis.status = 'failed'
            r.synthesis.error = '进程重启，运行中断'
            r.synthesis.finishedAt = now
          }
          changed = true
          recovered += 1
        }
      }
        if (data.activeRunIds.length > 0 || (Array.isArray(data.pendingQueue) && data.pendingQueue.length > 0)) {
          data.activeRunIds = []
          data.activeRunId = null
          data.pendingQueue = []
          changed = true
        }
      if (changed) df.touch()
      const nextStatus = computeActiveRunStatusFromData(data)
      if (g.activeRunStatus !== nextStatus) {
        g.activeRunStatus = nextStatus
        indexFile.touch()
      }
    }
    return recovered
  }

  function getMessagesPage(groupId, { before = null, limit = 80, channelId = 'group' } = {}) {
    const df = getGroupDataFile(groupId)
    if (!df) return null
    const all = df.get().messages.filter(m => (m.channelId || 'group') === channelId)
    const cap = Math.max(1, Math.min(200, Number(limit) || 80))
    let endIdx = all.length
    if (typeof before === 'string' && before) {
      const pos = all.findIndex(m => m && m.id === before)
      if (pos >= 0) endIdx = pos
    }
    const startIdx = Math.max(0, endIdx - cap)
    const slice = all.slice(startIdx, endIdx).map(deepClone)
    const hasMore = startIdx > 0
    const nextBefore = hasMore && slice.length > 0 ? slice[0].id : undefined
    return { messages: slice, hasMore, nextBefore }
  }

  function syncTurnCards(groupId) {
    const df = getGroupDataFile(groupId)
    if (!df) return []
    const data = df.get()
    const next = buildTurnCardsFromData({ messages: data.messages, runs: data.runs }).slice(-50)
    const prev = Array.isArray(data.turns) ? data.turns : []
    if (JSON.stringify(prev) !== JSON.stringify(next)) {
      data.turns = next
      df.touch()
    }
    return deepClone(next)
  }

  function getContextData(groupId) {
    const df = getGroupDataFile(groupId)
    if (!df) return { messages: [], runs: [], turns: [] }
    const data = df.get()
    const turns = syncTurnCards(groupId)
    return {
      messages: data.messages.filter(m => (m.channelId || 'group') === 'group').slice(-240).map(deepClone),
      runs: data.runs.slice(-30).map(deepClone),
      turns: turns.slice(-30),
    }
  }

  function getGroupDetail(groupId, { before = null, limit = 80 } = {}) {
    const meta = getGroupMeta(groupId)
    if (!meta) return null
    const df = getGroupDataFile(groupId)
    const data = normalizeQueueData(df.get())
    const allTurns = buildTurnCardsFromData({ messages: data.messages, runs: data.runs }).slice(-50)
    const page = getMessagesPage(groupId, { before, limit, channelId: 'group' })
    const runs = data.runs.slice(-10).map(deepClone)
    const activeRuns = data.activeRunIds
      .map(id => data.runs.find(r => r && r.id === id))
      .filter(r => r && (r.status === 'running' || r.status === 'waiting_handoff'))
      .sort((a, b) => (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0))
      .map(deepClone)
    const activeRun = activeRuns[0] || null
    return {
      ...meta,
      messages: page.messages,
      hasMore: page.hasMore,
      ...(page.nextBefore ? { nextBefore: page.nextBefore } : {}),
      runs,
      activeRun,
      activeRuns,
      activeRunIds: data.activeRunIds.slice(),
      activeRunStatus: computeActiveRunStatusFromData(data),
      turns: allTurns.slice(-20),
      pendingQueueCount: Array.isArray(data.pendingQueue) ? data.pendingQueue.length : 0,
    }
  }

  return { appendMessage, updateMessage, findRunByRequestId, addRun, updateRun, getRun, setGroupQueueState, getGroupQueueState, recoverInterruptedRuns, getMessagesPage, syncTurnCards, getContextData, getGroupDetail }
}
