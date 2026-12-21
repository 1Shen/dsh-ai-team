const AUTO_HANDOFF_DELAY_MS = 5000
// The message is the durable dispatch receipt. Only the live Host owns timers
// and quota checks. Never recreate a timer from a stored message or turn card.
export function createAutoHandoff({ store, now, clock, quotaCheck, enqueue, cancelQueued, error }) {
  const claims = new Map()
  const key = (groupId, id) => JSON.stringify([groupId, id])
  const conflict = () => error(409, 'HANDOFF_CHANGED', '交接已取消、已处理或目标不可用。')
  const save = (g, msg, card) => {
    store.updateMessage(g, msg.id, { autoHandoff: card })
    store.updateRun(g, msg.runId, { autoHandoff: { ...card, sourceMessageId: msg.id } })
  }

  function source(g, id) {
    const group = store.getGroupMeta(g)
    const msg = group && store.getMessage(g, id)
    const run = msg?.handoff && store.getRun(g, msg.runId)
    if (!run || msg.role !== 'member' || msg.status !== 'done') throw conflict()
    const target = group.members.find(m => m.enabled !== false && m.id === msg.handoff.to)
    const chain = run.handoffChain || {
      chainId: run.id, hop: 0, visited: run.called || [], maxHops: group.autoHandoffMaxHops,
    }
    return { group, msg, run, chain, target }
  }

  function blocked({ group, run, chain, msg, target }) {
    if (!group.autoHandoff || run.originEpoch !== group.autoHandoffEpoch || run.autoRevoked) return 'obsolete'
    if (run.status !== 'done' || run.called.length !== 1 || run.called[0] !== msg.memberId) return 'single'
    if (!target || target.id === msg.memberId) return 'target'
    if (msg.channel === 'intranet' || target.defaultChannel === 'intranet') return 'intranet'
    if (chain.hop >= Math.min(chain.maxHops, group.autoHandoffMaxHops, 6)) return 'limit'

    return ''
  }

  function release(job) {
    if (job.timer != null) clock.clearTimeout(job.timer)
    job.controller.abort()
    claims.delete(job.key)
  }

  function settle(job, card) {
    if (claims.get(job.key) !== job) return
    release(job)
    save(job.g, job.msg, card)
  }

  function fallback(job, reason) {
    settle(job, { state: 'fallback_manual', reason })
    return { state: 'fallback_manual', reason }
  }

  // Called only after the producer's finally block has freed its slots.
  function schedule(g, result, eligible) {
    if (!result?.handoff || !result.messageId) return
    const ctx = source(g, result.messageId)
    const { group, msg, chain } = ctx
    if (msg.autoHandoff?.state !== 'idle' || claims.has(key(g, msg.id))) return
    if (!group.autoHandoff) return save(g, msg, { state: 'fallback_manual', reason: 'disabled' })
    const reason = eligible ? blocked(ctx) : 'single'
    if (reason) return save(g, msg, { state: 'fallback_manual', reason, maxHops: Math.min(chain.maxHops, group.autoHandoffMaxHops) })
    const job = { key: key(g, msg.id), g, msg, chain, auto: true, controller: new AbortController() }
    claims.set(job.key, job)
    save(g, msg, { state: 'countdown', dueAt: now() + AUTO_HANDOFF_DELAY_MS, hop: chain.hop + 1, maxHops: Math.min(chain.maxHops, group.autoHandoffMaxHops, 6) })
    job.timer = clock.setTimeout(() => {
      if (claims.get(job.key) === job) trigger(g, msg.id, true).catch(() => fallback(job, 'failed'))
    }, AUTO_HANDOFF_DELAY_MS)
    job.timer?.unref?.()
  }

  async function trigger(g, id, immediate = false) {
    const ctx = source(g, id)
    const { msg, chain, target, run, group } = ctx
    const card = msg.autoHandoff
    if (card?.state === 'dispatched') return { childRunId: card.childRunId, deduplicated: true }
    const k = key(g, id)
    let job = claims.get(k)
    if (job?.started) throw conflict()
    if (immediate && (!job || card?.state !== 'countdown')) throw conflict()
    if (!job) {
      if (!target || target.id === msg.memberId || !['done', 'partial', 'failed', 'cancelled'].includes(run.status)) throw conflict()
      job = { key: k, g, msg, chain, auto: false, controller: new AbortController() }
      claims.set(k, job)
    }
    job.started = true
    if (job.timer != null) clock.clearTimeout(job.timer)
    try {
      if (job.auto) {
        const reason = blocked(ctx)
        if (reason) return fallback(job, reason)
        save(g, msg, { ...card, state: 'checking_quota' })
        let verdict = 'unknown'
        try {
          verdict = target.provider === 'deepseek' ? 'available'
            : await quotaCheck?.({ member: target, signal: job.controller.signal })
        } catch { /* unknown quota may proceed */ }
        if (job.controller.signal.aborted) return { state: 'cancelled' }
        if (verdict === 'exhausted') return fallback(job, 'exhausted')
      }
      const { task, report, effort } = msg.handoff
      job.target = target
      job.epoch = group.autoHandoffEpoch
      job.next = {
        chainId: chain.chainId, hop: chain.hop + 1, maxHops: Math.min(chain.maxHops, group.autoHandoffMaxHops, 6),
        visited: [...new Set([...chain.visited, msg.memberId, target.id])],
        fromRunId: run.id, fromMemberId: msg.memberId, fromMessageId: msg.id,
      }
      const result = await enqueue({
        groupId: g, requestId: job.auto ? 'auto:' + chain.chainId + ':' + job.next.hop : 'manual:' + id,
        text: '请接手：' + task + (report ? '（参考报告：' + report + '）' : ''),
        useRawText: true, override: { members: [target.id], deepseekChannel: 'local', effort }, handoffJob: job,
      })
      if (result.deduplicated) settle(job, { state: 'dispatched', childRunId: result.run.id, auto: job.auto })
      return { childRunId: result.run.id }
    } catch (err) {
      if (claims.get(k) === job) fallback(job, 'failed')
      throw err
    }
  }

  // Final check inside the per-room enqueue lock. No await between this check,
  // appending the system record, addRun and the dispatch receipt.
  function validate(job, route) {
    if (claims.get(job.key) !== job) throw conflict()
    const ctx = source(job.g, job.msg.id)
    const { target, msg } = ctx
    if (!target || target.provider !== job.target.provider || route.called.length !== 1 ||
        route.called[0] !== target.id || route.channels[target.id] === 'intranet') throw conflict()
    if (job.auto) {
      const reason = blocked(ctx)
      if (reason || msg.autoHandoff?.state !== 'checking_quota') {
        fallback(job, reason || 'obsolete')
        throw conflict()
      }
    }
  }

  function invalidate(g, chainId = null) {
    for (const job of claims.values()) {
      if (job.g === g && job.auto && (!chainId || job.chain.chainId === chainId)) settle(job, { state: 'cancelled' })
    }
    cancelQueued(g, chainId)
  }

  function cancel(g, id) {
    const { msg, chain } = source(g, id)
    if (msg.autoHandoff?.state === 'dispatched') {
      const child = store.getRun(g, msg.autoHandoff.childRunId)
      if (child?.origin !== 'auto-handoff' || child.status !== 'queued') throw conflict()
      cancelQueued(g, chain.chainId)
    } else {
      const job = claims.get(key(g, id))
      if (job?.auto) settle(job, { state: 'cancelled' })
      else if (msg.autoHandoff?.state !== 'cancelled') throw conflict()
    }
    return { state: 'cancelled' }
  }

  function stop() {
    for (const job of claims.values()) fallback(job, 'restart')
    store.onHandoffDisabled(null)
  }
  store.onHandoffDisabled(invalidate)
  return { schedule, trigger, validate, invalidate, settle, cancel, stop }
}
