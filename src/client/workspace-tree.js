import { normalizeGroupBy } from './session-store.js'
import { DEFAULT_VIEW_MODE } from './i18n.js'
import { baseName, normalizePath } from './format.js'
// Exact copy of the native workspace tree rule (dsh-client-ui-workspace
// tree.ts folderPath / owningParentFolder): Windows drive/UNC paths turn
// backslashes into slashes and drop trailing slashes; POSIX backslashes are
// literal characters. Matching is case-sensitive, strict-prefix, longest parent.
export function folderPathOf(path) {
  const p = String(path === null || path === undefined ? '' : path)
  const windows = /^[A-Za-z]:[/\\]/.test(p) || p.indexOf('\\\\') === 0
  return (windows ? p.replace(/\\/g, '/') : p).replace(/\/+$/, '')
}

export function owningParentFolderOf(path, parents) {
  const child = folderPathOf(path)
  let owner
  let length = -1
  const list = Array.isArray(parents) ? parents : []
  for (let i = 0; i < list.length; i++) {
    const root = folderPathOf(list[i])
    if (root.length > length && child !== root && child.indexOf(root + '/') === 0) {
      owner = list[i]
      length = root.length
    }
  }
  return owner
}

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

// pinnedSessionIds order first, then updatedAt descending (id as a stable
// tie-breaker so identical timestamps do not depend on input order).
export function sortSessionRows(rows, pinnedIds) {
  const list = Array.isArray(rows) ? rows.slice() : []
  const pins = Array.isArray(pinnedIds) ? pinnedIds : []
  const rank = new Map()
  for (let i = 0; i < pins.length; i++) if (!rank.has(pins[i])) rank.set(pins[i], i)
  list.sort(function (a, b) {
    const idA = a && a.session ? a.session.id : ''
    const idB = b && b.session ? b.session.id : ''
    const ra = rank.has(idA) ? rank.get(idA) : Infinity
    const rb = rank.has(idB) ? rank.get(idB) : Infinity
    if (ra !== rb) return ra < rb ? -1 : 1
    const ua = a && a.session ? (Number(a.session.updatedAt) || 0) : 0
    const ub = b && b.session ? (Number(b.session.updatedAt) || 0) : 0
    if (ua !== ub) return ub - ua
    return String(idA).localeCompare(String(idB))
  })
  return list
}

// Build the session list data for the three view modes. Returns
// { mode, sections, flat }: sections for workspace-tree / workspace (with
// a trailing ungrouped section when needed), flat for flat.
export function buildWorkspaceTree(mode, workspaces, rows, pinnedIds, collapsed, t, extraRows) {
  const viewMode = normalizeGroupBy(mode) || DEFAULT_VIEW_MODE
  const rowList = Array.isArray(rows) ? rows : []
  const extraList = Array.isArray(extraRows) ? extraRows : []
  if (viewMode === 'flat') return { mode: viewMode, sections: [], flat: sortSessionRows(rowList.concat(extraList), pinnedIds) }
  const items = workspaces && Array.isArray(workspaces.items) ? workspaces.items.slice() : []
  const rowById = new Map()
  for (let i = 0; i < rowList.length; i++) {
    const r = rowList[i]
    if (r && r.session) rowById.set(r.session.id, r)
  }
  for (let i = 0; i < extraList.length; i++) {
    const r = extraList[i]
    if (r && r.session) rowById.set(r.session.id, r)
  }
  const assigned = new Set()
  const nodes = []
  const byWorkspaceId = new Map()
  const nodeByPath = new Map()
  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    if (!item || !item.workspaceId) continue
    const own = []
    const ids = Array.isArray(item.sessionIds) ? item.sessionIds : []
    for (let j = 0; j < ids.length; j++) {
      const sid = ids[j]
      if (assigned.has(sid)) continue
      const row = rowById.get(sid)
      if (!row) continue
      assigned.add(sid)
      own.push(row)
    }
    const itemPath = normalizePath(item.path)
    if (itemPath) {
      for (let j = 0; j < extraList.length; j++) {
        const er = extraList[j]
        if (!er || !er.session || assigned.has(er.session.id)) continue
        if (normalizePath(er.session.cwd) === itemPath) {
          assigned.add(er.session.id)
          own.push(er)
        }
      }
    }
    const ownSorted = sortSessionRows(own, pinnedIds)
    const node = {
      key: 'ws-' + item.workspaceId,
      type: 'workspace',
      workspaceId: item.workspaceId,
      path: String(item.path || ''),
      title: item.title || baseName(item.path) || String(item.path || ''),
      rows: ownSorted,
      children: [],
      collapsed: !!(collapsed && collapsed[item.workspaceId]),
      ownCount: ownSorted.length,
      count: 0,
      running: ownSorted.some(function (r) { return r && (typeof r.employeeRunning === 'boolean' ? r.employeeRunning : r.running) }),
    }
    nodes.push(node)
    byWorkspaceId.set(item.workspaceId, node)
    if (item.path && !nodeByPath.has(item.path)) nodeByPath.set(item.path, node)
  }
  const allPaths = items.map(function (it) { return it && it.path }).filter(function (p) { return typeof p === 'string' && p.length > 0 })
  const roots = []
  if (viewMode === 'workspace-tree') {
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      const node = byWorkspaceId.get(item && item.workspaceId)
      if (!node) continue
      const parentPath = owningParentFolderOf(item.path, allPaths)
      const parentNode = parentPath ? (nodeByPath.get(parentPath) || null) : null
      if (parentNode && parentNode !== node) parentNode.children.push(node)
      else roots.push(node)
    }
  }
  const finish = function (node) {
    let count = node.ownCount
    for (let i = 0; i < node.children.length; i++) {
      finish(node.children[i])
      count += node.children[i].count
      if (node.children[i].running) node.running = true
    }
    node.count = count
  }
  if (viewMode === 'workspace-tree') roots.forEach(finish)
  else nodes.forEach(finish)
  const ungrouped = []
  const allRows = rowList.concat(extraList)
  for (let i = 0; i < allRows.length; i++) {
    const r = allRows[i]
    if (r && r.session && !assigned.has(r.session.id)) ungrouped.push(r)
  }
  const ungroupedSorted = sortSessionRows(ungrouped, pinnedIds)
  const sections = viewMode === 'workspace-tree' ? roots.slice() : nodes.slice()
  if (ungroupedSorted.length) {
    sections.push({
      key: 'ungrouped',
      type: 'ungrouped',
      workspaceId: '',
      path: '',
      title: t('ungrouped'),
      rows: ungroupedSorted,
      children: [],
      collapsed: false,
      ownCount: ungroupedSorted.length,
      count: ungroupedSorted.length,
      running: ungroupedSorted.some(function (r) { return r && (typeof r.employeeRunning === 'boolean' ? r.employeeRunning : r.running) }),
    })
  }
  return { mode: viewMode, sections: sections, flat: [] }
}

// Workspace ids on the selected session's branch: its direct workspace plus
// every owning ancestor (for auto-expand when the selection changes).
// Returns null when the session is not (yet) found in any workspace; the
// caller must not mark the selection as handled in that case, because the
// workspace list may arrive later.
export function workspaceBranchIdsForSession(selectedId, workspaces) {
  if (!selectedId || !workspaces || !Array.isArray(workspaces.items) || !workspaces.items.length) return null
  const items = workspaces.items
  let direct = null
  for (let i = 0; i < items.length; i++) {
    const it = items[i]
    if (it && Array.isArray(it.sessionIds) && it.sessionIds.indexOf(selectedId) !== -1) { direct = it; break }
  }
  if (!direct || !direct.workspaceId) return null
  const allPaths = items.map(function (it) { return it && it.path }).filter(function (p) { return typeof p === 'string' && p.length > 0 })
  const branchIds = [direct.workspaceId]
  let cur = direct
  const guard = new Set()
  while (cur && cur.workspaceId && !guard.has(cur.workspaceId)) {
    guard.add(cur.workspaceId)
    const parentPath = owningParentFolderOf(cur.path, allPaths)
    if (!parentPath) break
    let parent = null
    for (let i = 0; i < items.length; i++) if (items[i] && items[i].path === parentPath) { parent = items[i]; break }
    if (!parent || parent.workspaceId === cur.workspaceId) break
    branchIds.push(parent.workspaceId)
    cur = parent
  }
  return branchIds
}
