import { redactSensitiveText } from './routing.mjs'

// Each invocation owns a slot. Ignore late callbacks, including after retry or stop.
export function createLiveProgress(now, getActiveCodes) {
  const liveProgress = new Map()
  function begin(runId, memberId, signal) {
    const key = runId + ':' + memberId
    const slot = {}
    liveProgress.set(key, slot)
    function close() {
      if (liveProgress.get(key) === slot) liveProgress.delete(key)
      signal?.removeEventListener('abort', close)
    }
    if (signal?.aborted) close()
    else signal?.addEventListener('abort', close, { once: true })
    function onEvent(evt) {
      if (liveProgress.get(key) !== slot || !evt) return
      const state = slot.live || { thinkingText: '', progressText: '', timeline: [] }
      // A claimed relay code can already have left the active-code registry.
      const clean = value => typeof value === 'string'
        ? redactSensitiveText(value, getActiveCodes()).replace(/(?<!\d)\d{8}(?!\d)/g, '[已脱敏]') : ''
      if (evt.type === 'thought_delta' && typeof evt.text === 'string' && evt.text) {
        state.thinkingText = clean(state.thinkingText + evt.text).slice(-4000)
      } else if (evt.type === 'progress' && typeof evt.text === 'string') {
        state.progressText = clean(evt.text).slice(0, 400)
      } else if (evt.type === 'tool_call' || evt.type === 'tool_result') {
        const callId = clean(String(evt.callId ?? '')).slice(0, 128)
        const index = callId ? state.timeline.findIndex(tool => tool.callId === callId) : -1
        const prev = state.timeline[index]
        const name = clean(evt.name || evt.display_name).slice(0, 120) || prev?.name || 'tool'
        const tool = {
          kind: 'tool', callId, name, display_name: name,
          state: evt.type === 'tool_call' ? 'running' : evt.ok === false || evt.error ? 'error' : 'done',
          summary: clean(evt.summary).slice(0, 240),
        }
        if (index < 0) state.timeline.push(tool)
        else state.timeline[index] = tool
        if (state.timeline.length > 30) state.timeline.shift()
      } else return
      state.updatedAt = now()
      slot.live = state
    }
    return { onEvent, close }
  }

  function attachLiveProgress(group) {
    if (!group || !liveProgress.size) return group
    function attach(run) {
      if (!run) return run
      function withLive(member, id) {
        const live = liveProgress.get(run.id + ':' + id)?.live
        return live ? { ...member, live: { ...live, timeline: live.timeline.map(tool => ({ ...tool })) } } : member
      }
      const out = { ...run }
      if (run.members) out.members = run.members.map(m =>
        ['running', 'pending_approval', 'needs_user'].includes(m?.status) ? withLive(m, m.memberId) : m)
      if (run.synthesis?.status === 'running') out.synthesis = withLive(run.synthesis, 'synthesis')
      return out
    }
    return { ...group, runs: group.runs?.map(attach), activeRuns: group.activeRuns?.map(attach), activeRun: attach(group.activeRun) }
  }
  return { begin, attachLiveProgress, clear: () => liveProgress.clear() }
}
