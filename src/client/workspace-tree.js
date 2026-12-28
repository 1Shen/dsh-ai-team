// Session filtering helpers retained for the default native-session picker.
// The old workspace tree / three view modes were retired in wave F: the
// sidebar now lists true direct DMs and flat plugin group rooms only.

export function currentMainViewSessionId(sessionsState) {
  if (!sessionsState || !sessionsState.byId) return ''
  const ids = Array.isArray(sessionsState.ids) ? sessionsState.ids : Object.keys(sessionsState.byId)
  for (let i = 0; i < ids.length; i++) {
    const s = sessionsState.byId[ids[i]]
    if (s && s.retainedBy && s.retainedBy.mainView > 0) return s.id
  }
  return ''
}

// Visible session rows: hide subagent/side origins, archived sessions and
// blank drafts, except a blank session explicitly kept (current selection /
// the main-view session while initializing the default selection).
export function filterVisibleSessions(sessionsState, workspaces, keepIds) {
  const st = sessionsState
  if (!st || !st.byId) return []
  const keep = new Set()
  if (Array.isArray(keepIds)) {
    for (let i = 0; i < keepIds.length; i++) if (keepIds[i]) keep.add(keepIds[i])
  } else if (typeof keepIds === 'string' && keepIds) {
    keep.add(keepIds)
  }
  const archived = new Set(workspaces && Array.isArray(workspaces.archivedSessionIds) ? workspaces.archivedSessionIds : [])
  const ids = Array.isArray(st.ids) ? st.ids : Object.keys(st.byId)
  const out = []
  for (let i = 0; i < ids.length; i++) {
    const s = st.byId[ids[i]]
    if (!s) continue
    if (s.origin === 'subagent' || s.origin === 'side') continue
    if (s.blank && !keep.has(s.id)) continue
    if (archived.has(s.id)) continue
    out.push(s)
  }
  return out
}
