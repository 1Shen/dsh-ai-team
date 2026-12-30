export const AUTO_HANDOFF_DELAY_MS = 5000
// The message is the durable dispatch receipt. Only the live gateway owns timers;
// never recreate a timer from a stored message or turn card on restart.
export function createAutoHandoff({ store, enqueue, error, now = Date.now, clock = globalThis, cooldown = null,
  quotaCheck = null, cancelQueued = () => {}, delayMs = AUTO_HANDOFF_DELAY_MS }) {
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
    const chain = run.handoffChain || { chainId: run.id, hop: 0, visited: run.called || [], maxHops: group.autoHandoffMaxHops }
    return { group, msg, run, chain, target }
  }
  function maxHopsOf(group, chain) {
    return Math.min(chain.maxHops ?? 10, group.autoHandoffMaxHops ?? 10, 10)
  }
  function inspect(g, id) {
    const data = source(g, id)
    const { group, msg, target, chain } = data
    if (!target || target.id === msg.memberId || (msg.channelId || 'group') !== 'group') throw conflict()
    return { ...data, maxHops: maxHopsOf(group, chain) }
  }
  function blocked(ctx) {
    const { group, run, chain, msg, target, maxHops } = ctx
    if (group.autoHandoff !== true) return 'disabled'
    if (msg.autoHandoff?.epoch !== undefined && msg.autoHandoff.epoch !== (group.autoHandoffEpoch || 0)) return 'obsolete'
    if (run.status !== 'done' || run.called.length !== 1 || run.called[0] !== msg.memberId) return 'single'
    if (!target || target.id === msg.memberId) return 'target'
    if (cooldown?.isResting?.(target.id)) return 'resting'
    if (chain.hop >= maxHops) return 'limit'
    return ''
  }
  function release(job) {
    if (job.timer != null) clock.clearTimeout(job.timer)
    job.controller?.abort?.()
    if (claims.get(job.key) === job) claims.delete(job.key)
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
    const ctx = inspect(g, result.messageId)
    const { group, msg, chain, maxHops } = ctx
    if (msg.autoHandoff?.state !== 'idle' || claims.has(key(g, msg.id))) return
    if (group.autoHandoff !== true) {
      return save(g, msg, { state: 'fallback_manual', reason: 'disabled', maxHops })
    }
    const reason = eligible ? blocked(ctx) : 'single'
    if (reason) return save(g, msg, { state: 'fallback_manual', reason, maxHops })
    const job = { key: key(g, msg.id), g, msg, chain, auto: true, controller: new AbortController() }
    claims.set(job.key, job)
    const dueAt = now() + delayMs
    save(g, msg, { state: 'countdown', dueAt, countdownUntil: dueAt, hop: chain.hop + 1, maxHops,
      epoch: group.autoHandoffEpoch || 0 })
    job.timer = clock.setTimeout(() => {
      if (claims.get(job.key) === job) trigger(g, msg.id, true).catch(() => fallback(job, 'failed'))
    }, delayMs)
    job.timer?.unref?.()
  }
  async function trigger(g, id, immediate = false) {
    const base = source(g, id)
    const ctx = { ...base, maxHops: maxHopsOf(base.group, base.chain) }
    const { msg, chain, target, maxHops } = ctx
    const card = msg.autoHandoff
    if (card?.state === 'dispatched') return { childRunId: card.childRunId, deduplicated: true }
    // Imported receipts may predate the current 'dispatched' state.
    if (['queued', 'running', 'done', 'completed', 'triggered', 'limit'].includes(card?.state)) throw conflict()
    const k = key(g, id)
    let job = claims.get(k)
    if (job?.started) {
      if (job.promise) return job.promise
      throw conflict()
    }
    if (immediate && (!job || card?.state !== 'countdown')) throw conflict()
    if (!job) {
      if (!target || target.id === msg.memberId || chain.hop >= maxHops) throw conflict()
      job = { key: k, g, msg, chain, auto: false, controller: new AbortController() }
      claims.set(k, job)
    }
    job.started = true
    const promise = runTrigger(job, ctx)
    job.promise = promise
    return promise
  }
  async function runTrigger(job, ctx) {
    const { msg, chain, target, run, group, maxHops } = ctx
    const card = msg.autoHandoff
    const g = job.g
    const k = job.key
    if (job.timer != null) clock.clearTimeout(job.timer)
    try {
      if (job.auto) {
        const reason = blocked({ ...ctx, maxHops })
        if (reason) return fallback(job, reason)
        save(g, msg, { ...card, state: 'checking_quota' })
        let verdict = 'available'
        try {
          if (target.provider !== 'deepseek' && typeof quotaCheck === 'function') {
            verdict = await quotaCheck({ member: target, signal: job.controller.signal })
          }
        } catch { /* unknown quota may proceed */ }
        if (job.controller.signal.aborted) return { state: 'cancelled' }
        if (verdict === 'exhausted') return fallback(job, 'exhausted')
      }
      const { task, report, effort } = msg.handoff
      job.target = target
      job.epoch = group.autoHandoffEpoch || 0
      job.next = {
        chainId: chain.chainId, hop: chain.hop + 1, maxHops,
        visited: [...new Set([...(chain.visited || []), msg.memberId, target.id])],
        fromRunId: run.id, fromMemberId: msg.memberId, fromMessageId: msg.id,
        ...(report && msg.handoffSource === 'mcp' ? { report } : {}),
      }
      const result = await enqueue({
        groupId: g, requestId: job.auto ? 'auto:' + chain.chainId + ':' + job.next.hop : 'manual:' + msg.id,
        text: '请接手：' + task + (report ? '（参考报告：' + report + '）' : ''),
        useRawText: true, override: { members: [target.id], effort }, handoffJob: job,
      })
      if (result.deduplicated) settle(job, { state: 'dispatched', childRunId: result.run.id, auto: job.auto })
      return { childRunId: result.run.id }
    } catch (err) {
      if (claims.get(k) === job) fallback(job, 'failed')
      throw err
    }
  }
  // Final check inside the per-room enqueue lock.
  function validate(job, route) {
    if (claims.get(job.key) !== job) throw conflict()
    const ctx = inspect(job.g, job.msg.id)
    const { target, msg, chain, maxHops } = ctx
    if (chain.hop >= maxHops || target.id !== job.target.id || route.called.length !== 1 || route.called[0] !== target.id) throw conflict()
    if (job.auto) {
      const reason = blocked(ctx)
      if (reason || msg.autoHandoff?.state !== 'checking_quota') {
        fallback(job, reason || 'obsolete')
        throw conflict()
      }
    }
  }
  function invalidate(g, chainId = null) {
    for (const job of [...claims.values()]) {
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
    for (const job of [...claims.values()]) fallback(job, 'restart')
    claims.clear()
  }
  return { schedule, trigger, validate, invalidate, settle, cancel, stop }
}
