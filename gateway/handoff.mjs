export function createAutoHandoff({ store, enqueue, error }) {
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
  function inspect(g, id) {
    const data = source(g, id)
    const { group, msg, target, chain } = data
    if (!target || target.id === msg.memberId || (msg.channelId || 'group') !== 'group') throw conflict()
    const maxHops = Math.min(chain.maxHops ?? 5, group.autoHandoffMaxHops ?? 5, 6)
    return { ...data, maxHops }
  }
  function schedule(g, result) {
    const { msg, chain, maxHops } = inspect(g, result.messageId)
    if (msg.autoHandoff?.state !== 'dispatched')
      save(g, msg, { state: chain.hop >= maxHops ? 'limit' : 'ready', hop: chain.hop + 1, maxHops })
  }
  async function trigger(g, id) {
    const { msg, target, chain, run, maxHops } = inspect(g, id)
    if (msg.autoHandoff?.state === 'dispatched') return { childRunId: msg.autoHandoff.childRunId, deduplicated: true }
    if (chain.hop >= maxHops) throw conflict()
    const k = key(g, id)
    if (claims.has(k)) return claims.get(k)
    const { task, report, effort } = msg.handoff
    const job = { g, id, msg, target, auto: false, next: {
      ...chain, hop: chain.hop + 1, maxHops, fromMessageId: id, fromMemberId: msg.memberId,
      fromRunId: run.id, visited: [...new Set([...(chain.visited || []), target.id])],
    } }
    const promise = Promise.resolve().then(() => enqueue({
      groupId: g, requestId: 'manual:' + id, text: '请接手：' + task + (report ? '（参考报告：' + report + '）' : ''),
      override: { members: [target.id], effort }, handoffJob: job,
    })).then(result => ({ childRunId: result.run.id })).finally(() => claims.delete(k))
    claims.set(k, promise)
    return promise
  }
  function validate(job, route) {
    const { target, chain, maxHops } = inspect(job.g, job.id)
    if (chain.hop >= maxHops || target.id !== job.target.id || route.called.length !== 1 || route.called[0] !== target.id) throw conflict()
  }
  function settle(job, card) { save(job.g, job.msg, card) }
  return { trigger, schedule, validate, settle, invalidate() {}, cancel() {}, stop() { claims.clear() } }
}
