export * from './routing.mjs'
import { GROUP_ID_RE, ROOM_MODE_RE, ALLOWED_PROVIDERS, GROUP_INDEX_VERSION, defaultMembersTemplate, isPlainObject, deepClone } from './routing.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { EMPLOYEES_VERSION, BUILTIN_EMPLOYEE_IDS, defaultEmployeeSeed, validateAndNormalizeEmployee, publicEmployee } from './employees.mjs'
import { createPersonaStore } from './personas.mjs'
import { createRoomSettings } from './room-settings.mjs'
import { createRepoMessages } from './repo-messages.mjs'
import { sqlDocuments } from './db.mjs'
function legacyDocument(filePath, defaultFactory, validateFn, nowFn) {
  let corruptBackupPath = null
  let writeProtected = false
  let writeSeq = 0
  let dirty = false
  let writeChain = Promise.resolve()
  let scheduled = null
  let value = defaultFactory()

  function backup(tag) {
    const stamp = new Date(nowFn()).toISOString().replace(/[:.]/g, '-')
    let target = `${filePath}.${tag}-${stamp}`
    if (fs.existsSync(target)) target = `${target}-${process.pid}-${Math.floor(Math.random() * 10000)}`
    try {
      fs.renameSync(filePath, target)
      corruptBackupPath = target
      return true
    } catch {
      return false
    }
  }

  function load() {
    let raw
    try {
      raw = fs.readFileSync(filePath, 'utf8')
    } catch (err) {
      if (err?.code === 'ENOENT') {
        value = defaultFactory()
        return
      }
      if (!backup('unreadable')) writeProtected = true
      value = defaultFactory()
      return
    }
    try {
      const parsed = JSON.parse(raw)
      if (!validateFn(parsed)) throw new Error('invalid schema')
      value = parsed
    } catch {
      if (!backup('corrupt')) {
        const stamp = new Date(nowFn()).toISOString().replace(/[:.]/g, '-')
        const target = `${filePath}.corrupt-${stamp}`
        try { fs.copyFileSync(filePath, target); corruptBackupPath = target } catch { writeProtected = true }
      }
      value = defaultFactory()
    }
  }

  async function writeOnce() {
    if (!dirty) return
    if (writeProtected) {
      const err = new Error('storage file is write-protected')
      err.code = 'STORAGE_WRITE_PROTECTED'
      throw err
    }
    dirty = false
    const json = JSON.stringify(value, null, 2)
    await fs.promises.mkdir(path.dirname(filePath), { recursive: true })
    writeSeq += 1
    const tmp = `${filePath}.tmp-${process.pid}-${writeSeq}`
    try {
      await fs.promises.writeFile(tmp, json, 'utf8')
      try {
        await fs.promises.rename(tmp, filePath)
      } catch (err) {
        if (err && (err.code === 'EPERM' || err.code === 'EACCES' || err.code === 'EBUSY')) {
          await new Promise(r => setTimeout(r, 25))
          await fs.promises.rename(tmp, filePath)
        } else {
          throw err
        }
      }
    } catch (err) {
      try { await fs.promises.rm(tmp, { force: true }) } catch { /* ignore */ }
      dirty = true
      throw err
    }
  }

  function schedule() {
    dirty = true
    if (scheduled) return scheduled
    scheduled = writeChain.then(async () => {
      scheduled = null
      while (dirty) await writeOnce()
    })
    writeChain = scheduled.catch(() => {})
    return scheduled
  }

  load()

  return {
    filePath,
    get: () => value,
    set: (next) => { value = next; return schedule() },
    touch: () => schedule(),
    flush: () => (dirty ? schedule() : writeChain),
    corruptBackupPath: () => corruptBackupPath,
    isWriteProtected: () => writeProtected,
  }
}

export function createGroupStore(baseDir, options = {}) {
  const createJsonFile = options.db ? sqlDocuments(options.db) : legacyDocument
  const dir = path.resolve(baseDir)
  const roomLayout = options.layout === 'rooms'
  const groupsDir = path.join(dir, roomLayout ? 'rooms' : 'groups')
  const nowFn = typeof options.now === 'function' ? options.now : Date.now
  const envRef = options.env && typeof options.env === 'object' ? options.env : process.env

  if (roomLayout && !options.db) {
    const legacyIndex = path.join(dir, 'groups-index.json')
    const roomsIndex = path.join(dir, 'rooms-index.json')
    if (!fs.existsSync(roomsIndex) && fs.existsSync(legacyIndex)) {
      let parsed = null
      try { parsed = JSON.parse(fs.readFileSync(legacyIndex, 'utf8')) } catch { parsed = null }
      if (!isPlainObject(parsed) || !Array.isArray(parsed.groups)) {
        throw new Error('legacy groups-index.json is malformed; refusing to migrate')
      }
      const legacyGroupsDir = path.join(dir, 'groups')
      const rooms = parsed.groups.map((g) => ({
        ...g,
        kind: g && g.kind === 'native' ? 'native' : 'legacy-group',
        anchorSessionId: g && typeof g.anchorSessionId === 'string' && g.anchorSessionId ? g.anchorSessionId : null,
        lastMode: g && ROOM_MODE_RE.test(String(g.lastMode || '')) ? g.lastMode : 'group',
      }))
      fs.mkdirSync(groupsDir, { recursive: true })
      if (fs.existsSync(legacyGroupsDir)) {
        for (const name of fs.readdirSync(legacyGroupsDir)) {
          if (!name.endsWith('.json')) continue
          const src = path.join(legacyGroupsDir, name)
          const dst = path.join(groupsDir, name)
          try { if (fs.statSync(src).isFile() && !fs.existsSync(dst)) fs.copyFileSync(src, dst) } catch { /* skip non-files */ }
        }
      }
      const tmpIndex = roomsIndex + '.tmp-' + process.pid
      fs.writeFileSync(tmpIndex, JSON.stringify({ version: 2, groups: rooms }, null, 2), 'utf8')
      fs.renameSync(tmpIndex, roomsIndex)
      const backupSuffix = (base) => {
        let p = base
        let n = 1
        while (fs.existsSync(p)) { p = `${base}.${n}`; n += 1 }
        return p
      }
      try { fs.renameSync(legacyIndex, backupSuffix(path.join(dir, 'groups-index.legacy-backup.json'))) } catch { /* keep original if locked */ }
      if (fs.existsSync(legacyGroupsDir)) {
        try { fs.renameSync(legacyGroupsDir, backupSuffix(path.join(dir, 'groups.legacy-backup'))) } catch { /* copied data already safe */ }
      }
    }
  }

  const indexFile = createJsonFile(
    path.join(dir, roomLayout ? 'rooms-index.json' : 'groups-index.json'),
    () => ({ version: GROUP_INDEX_VERSION, groups: [] }),
    (p) => isPlainObject(p) && Array.isArray(p.groups),
    nowFn,
  )

  const employeesFile = createJsonFile(
    path.join(dir, 'employees.json'),
    () => ({ version: EMPLOYEES_VERSION, employees: defaultEmployeeSeed() }),
    (p) => isPlainObject(p) && Array.isArray(p.employees),
    nowFn,
  )

  const personaStore = createPersonaStore({ baseDir: dir })
  function ensureEmployeeDefaults() {
    const data = employeesFile.get()
    let changed = false
    if (!Array.isArray(data.employees)) { data.employees = []; changed = true }
    if (Number(data.version) !== EMPLOYEES_VERSION) { data.version = EMPLOYEES_VERSION; changed = true }
    for (const seed of defaultEmployeeSeed()) {
      const existing = data.employees.find(e => e && e.id === seed.id)
      if (existing) {
        if ('personaIds' in existing) { delete existing.personaIds; changed = true }
        for (const key of ['personaFile','defaultChannel','supportedChannels','capabilities','allowPersonalMemory','allowHandoffAuto','defaultModel','defaultEffort']) {
          if (key === 'defaultEffort' && existing.defaultEffort != null) continue
          if (JSON.stringify(existing[key]) !== JSON.stringify(seed[key])) { existing[key] = seed[key]; changed = true }
        }
      }
      if (!existing) {
        data.employees.push(seed)
        changed = true
      } else if (seed.id === 'codex' && seed.modelId && (!existing.modelId || !String(existing.modelId).trim())) {
        existing.modelId = seed.modelId
        changed = true
      }
    }
    if (changed) employeesFile.touch()
    return data
  }

  function listEmployees() {
    const data = ensureEmployeeDefaults()
    return data.employees.map(e => publicEmployee(e, envRef)).filter(Boolean)
  }

  function getEmployee(employeeId) {
    if (typeof employeeId !== 'string' || !employeeId) return null
    const data = ensureEmployeeDefaults()
    const found = data.employees.find(e => e && e.id === employeeId)
    if (!found || !ALLOWED_PROVIDERS.has(found.provider)) return null
    const out = deepClone(found)
    return out
  }

  function saveEmployee(raw) {
    const data = ensureEmployeeDefaults()
    const id = raw && typeof raw.id === 'string' ? raw.id.trim() : ''
    const idx = data.employees.findIndex(e => e && e.id === id)
    const existing = idx >= 0 ? data.employees[idx] : null
    const checked = validateAndNormalizeEmployee(raw, { existing, env: envRef })
    if (!checked.ok) throw Object.assign(new Error(checked.message), { status: 400, code: checked.code })
    const now = nowFn()
    const next = {
      ...checked.employee,
      createdAt: existing && existing.createdAt ? existing.createdAt : now,
      updatedAt: now,
    }
    if (idx >= 0) data.employees[idx] = next
    else data.employees.push(next)
    employeesFile.touch()
    // Configuration is shared. Room-specific activation and channel flags stay local.
    if (BUILTIN_EMPLOYEE_IDS.includes(id) && ['displayName','modelId','defaultEffort'].some(k => raw[k] !== undefined)) {
      for (const room of indexFile.get().groups) {
        const member = room.members?.find(m => m.id === id)
        if (!member) continue
        Object.assign(member, { displayName: next.displayName, modelId: next.modelId, defaultEffort: next.defaultEffort })
        room.updatedAt = now
      }
      indexFile.touch()
    }
    return publicEmployee(next, envRef)
  }

  function deleteEmployee(employeeId) {
    if (typeof employeeId !== 'string' || !employeeId) throw Object.assign(new Error('员工标识不合法。'), { status: 400, code: 'INVALID_EMPLOYEE_ID' })
    if (BUILTIN_EMPLOYEE_IDS.includes(employeeId)) {
      throw Object.assign(new Error('内置员工不可删除，只能停用。'), { status: 400, code: 'EMPLOYEE_BUILTIN_PROTECTED' })
    }
    const data = ensureEmployeeDefaults()
    const idx = data.employees.findIndex(e => e && e.id === employeeId)
    if (idx < 0) throw Object.assign(new Error('找不到该员工。'), { status: 404, code: 'EMPLOYEE_NOT_FOUND' })
    data.employees.splice(idx, 1)
    employeesFile.touch()
    return { ok: true, id: employeeId }
  }

  function ensureLibraryFiles() { return personaStore.ensureFiles() }

  function normalizeMemberAssignmentFlags(g) {
    if (!g || !Array.isArray(g.members)) return false
    let changed = false
    const data = ensureEmployeeDefaults()
    const byId = new Map(data.employees.filter(e => e && e.id).map(e => [e.id, e]))
    for (const m of g.members) {
      if (!m || typeof m !== 'object' || typeof m.assignmentCustom === 'boolean') continue
      const emp = byId.get(m.id)
      const same = !!emp
        && String(m.roleName || '') === String(emp.defaultRoleName || '')
        && String(m.prompt || '') === String(emp.defaultPrompt || '')
      m.assignmentCustom = !same
      changed = true
    }
    return changed
  }

  function reconcileAssignmentFlags(g) {
    if (!g || !Array.isArray(g.members)) return
    const data = ensureEmployeeDefaults()
    const byId = new Map(data.employees.filter(e => e && e.id).map(e => [e.id, e]))
    for (const m of g.members) {
      if (!m || m.assignmentCustom !== false) continue
      const emp = byId.get(m.id)
      if (!emp) continue
      if (String(m.roleName || '') !== String(emp.defaultRoleName || '') || String(m.prompt || '') !== String(emp.defaultPrompt || '')) {
        m.assignmentCustom = true
      }
    }
  }

  function defaultMembersTemplateFromGlobal() {
    const data = ensureEmployeeDefaults()
    const byId = new Map(data.employees.filter(e => e && e.id).map(e => [e.id, e]))
    return defaultMembersTemplate().map(m => {
      const emp = byId.get(m.id)
      if (!emp) return m
      return {
        ...m, defaultEffort: emp.defaultEffort,
        displayName: emp.displayName || m.displayName,
        roleName: typeof emp.defaultRoleName === 'string' && emp.defaultRoleName ? emp.defaultRoleName : m.roleName,
        prompt: typeof emp.defaultPrompt === 'string' ? emp.defaultPrompt : m.prompt,
        ...(typeof emp.modelId === 'string' && emp.modelId ? { modelId: emp.modelId } : {}),
      }
    })
  }

  function applyEmployeeAvailability(group) {
    if (!group || !Array.isArray(group.members)) return group
    const data = ensureEmployeeDefaults()
    const byId = new Map(data.employees.filter(e => e && e.id).map(e => [e.id, e]))
    for (const m of group.members) {
      if (!m || !m.id) continue
      const emp = byId.get(m.id)
      if (!emp) {
        m.enabled = false
        m.employeeMissing = true
        delete m.employeeDisabled
      } else if (emp.enabled === false) {
        m.enabled = false
        m.employeeDisabled = true
        delete m.employeeMissing
      } else {
        delete m.employeeDisabled
        delete m.employeeMissing
      }
      if (emp && m.assignmentCustom === false) {
        if (typeof emp.defaultRoleName === 'string') m.roleName = emp.defaultRoleName
        if (typeof emp.defaultPrompt === 'string') m.prompt = emp.defaultPrompt
      }
    }
    return group
  }

  /** @type {Map<string, ReturnType<typeof createJsonFile>>} */
  const groupDataFiles = new Map()

  function getGroupDataFile(groupId) {
    if (!GROUP_ID_RE.test(groupId)) return null
    let f = groupDataFiles.get(groupId)
    if (!f) {
      f = createJsonFile(
        path.join(groupsDir, `${groupId}.json`),
        () => ({ version: 1, messages: [], runs: [], turns: [], activeRunId: null, activeRunIds: [], pendingQueue: [], recentRequestIds: {} }),
        (p) => isPlainObject(p) && Array.isArray(p.messages) && Array.isArray(p.runs),
        nowFn,
      )
      groupDataFiles.set(groupId, f)
    }
    return f
  }

  function normalizeQueueData(data) {
    if (!isPlainObject(data)) return data
    let ids = []
    if (Array.isArray(data.activeRunIds)) {
      ids = data.activeRunIds.filter(id => typeof id === 'string' && id)
    } else if (typeof data.activeRunId === 'string' && data.activeRunId) {
      ids = [data.activeRunId]
    }
    const out = []
    const seen = new Set()
    for (const id of ids) {
      if (seen.has(id)) continue
      seen.add(id)
      out.push(id)
    }
    data.activeRunIds = out
    data.activeRunId = out[0] || null
    if (!Array.isArray(data.pendingQueue)) data.pendingQueue = []
    return data
  }

  function computeActiveRunStatusFromData(data) {
    const runs = Array.isArray(data && data.runs) ? data.runs : []
    const activeRuns = (Array.isArray(data && data.activeRunIds) ? data.activeRunIds : [])
      .map(id => runs.find(r => r && r.id === id))
      .filter(Boolean)
    if (activeRuns.some(r => r.status === 'running')) return 'running'
    if (activeRuns.some(r => r.status === 'waiting_handoff')) return 'waiting_handoff'
    if (Array.isArray(data && data.pendingQueue) && data.pendingQueue.length > 0) return 'queued'
    return null
  }

  /** Recompute the room's summed activeRunStatus (running > waiting_handoff > queued > null). */
  function refreshActiveRunStatus(groupId) {
    const idx = findGroupIndex(groupId)
    if (idx < 0) return null
    const df = getGroupDataFile(groupId)
    const status = df ? computeActiveRunStatusFromData(normalizeQueueData(df.get())) : null
    const g = indexFile.get().groups[idx]
    if (g && g.activeRunStatus !== status) {
      g.activeRunStatus = status
      g.updatedAt = nowFn()
      indexFile.touch()
    }
    return status
  }

  function findGroupIndex(groupId) {
    const groups = indexFile.get().groups
    ensureGroupDefaults()
    return groups.findIndex(g => g && g.id === groupId)
  }

  const { normalizeGroupMetaInPlace, ensureGroupDefaults, getGroupMeta, listGroupSummaries, listInternalSessionIds, setMemberPromptState, ensureNativeRoom, setRoomLastMode, claimAnchorSession, setCodexSessionId, createGroup, updateGroup } = createRoomSettings({
    indexFile, roomLayout, groupsDir, nowFn, groupDataFiles, options, normalizeMemberAssignmentFlags: (...args) => normalizeMemberAssignmentFlags(...args), reconcileAssignmentFlags: (...args) => reconcileAssignmentFlags(...args), defaultMembersTemplateFromGlobal: (...args) => defaultMembersTemplateFromGlobal(...args), applyEmployeeAvailability: (...args) => applyEmployeeAvailability(...args), getGroupDataFile: (...args) => getGroupDataFile(...args), normalizeQueueData: (...args) => normalizeQueueData(...args), findGroupIndex: (...args) => findGroupIndex(...args)
  })
  function setActiveRunStatus(groupId, status) {
    const idx = findGroupIndex(groupId)
    if (idx < 0) return
    const g = indexFile.get().groups[idx]
    if (g.activeRunStatus !== status) {
      g.activeRunStatus = status || null
      g.updatedAt = nowFn()
      indexFile.touch()
    }
  }

  const { appendMessage, updateMessage, findRunByRequestId, addRun, updateRun, getRun, setGroupQueueState, getGroupQueueState, recoverInterruptedRuns, getMessagesPage, syncTurnCards, getContextData, getGroupDetail } = createRepoMessages({
    indexFile, nowFn, getGroupDataFile: (...args) => getGroupDataFile(...args), normalizeQueueData: (...args) => normalizeQueueData(...args), computeActiveRunStatusFromData: (...args) => computeActiveRunStatusFromData(...args), refreshActiveRunStatus: (...args) => refreshActiveRunStatus(...args), findGroupIndex: (...args) => findGroupIndex(...args), getGroupMeta: (...args) => getGroupMeta(...args)
  })
  function setRoomArchived(roomId, archived = true) {
    const idx = findGroupIndex(roomId)
    if (idx < 0) return null
    const g = indexFile.get().groups[idx]
    g.archived = !!archived
    g.updatedAt = nowFn()
    indexFile.touch()
    return deepClone(g)
  }

  function deleteRoom(roomId) {
    const idx = findGroupIndex(roomId)
    if (idx < 0) return false
    const df = getGroupDataFile(roomId)
    const d = normalizeQueueData(df.get())
    if (d.activeRunIds.length > 0 || (Array.isArray(d.pendingQueue) && d.pendingQueue.length > 0)) {
      throw Object.assign(new Error('该房间仍有进行中或排队中的任务，无法删除。'), { status: 409, code: 'ROOM_BUSY' })
    }
    const root = indexFile.get()
    const removed = root.groups[idx]
    const retired = Array.isArray(root.retiredSessionIds) ? new Set(root.retiredSessionIds) : new Set()
    if (retired.size > 0) root.retiredSessionIds = [...retired]
    root.groups.splice(idx, 1)
    groupDataFiles.delete(roomId)
    if (!options.db) try { fs.unlinkSync(path.join(groupsDir, `${roomId}.json`)) } catch { /* ignore */ }
    indexFile.touch()
    return true
  }

  async function flushAll() {
    const tasks = [indexFile.flush(), employeesFile.flush()]
    for (const f of groupDataFiles.values()) tasks.push(f.flush())
    await Promise.all(tasks)
  }

  return {
    dir,
    roomLayout,
    listGroupSummaries,
    listInternalSessionIds,
    getGroupMeta,
    getGroupDetail,
    defaultMembersTemplateFromGlobal,
    listEmployees,
    getEmployee,
    saveEmployee,
    deleteEmployee,
    personasDir: personaStore.dir,
    listPersonaFiles: personaStore.list,
    loadPersonaPrompt: id => personaStore.load(id)?.content || '',
    ensureLibraryFiles,
    syncTurnCards,
    getContextData,
    getMessagesPage,
    createGroup,
    updateGroup,
    peekActivity(id, anchor) {
      const data = groupDataFiles.get(id)?.get()
      const meta = indexFile.get().groups.find(g => g.id === id)
      const runs = data && (!meta?.anchorSessionId || meta.anchorSessionId === anchor) ? data.runs : []
      const active = runs.filter(r => ['running','waiting_handoff'].includes(r.status))
      const internal = m => m.channel === 'intranet' || m.memberId === 'ds_intranet'
      const latest = runs.findLast(r => r.members?.some(internal))?.members.find(internal)
      const members = active.flatMap(r => r.members || []).filter(m => ['running','queued','pending_approval','needs_user','needs_handoff'].includes(m.status))
      return {
        running: active.length > 0, queued: runs.some(r => r.status === 'queued'),
        activeMembers: [...new Set(members.map(m => internal(m) ? 'ds_intranet' : m.memberId))],
        intranetFailed: latest?.status === 'failed' || latest?.status === 'timeout',
        pendingApproval: members.some(m => m.status === 'pending_approval'),
      }
    },
    getMessage(groupId, id) {
      const msg = getGroupDataFile(groupId)?.get().messages.find(m => m.id === id)
      return msg ? deepClone(msg) : null
    },
    setCodexSessionId,
    setMemberPromptState,
    ensureNativeRoom,
    setRoomArchived,
    deleteRoom,
    setRoomLastMode,
    claimAnchorSession,
    setActiveRunStatus,
    refreshActiveRunStatus,
    appendMessage,
    appendExternalReportMessage(id, report, summary) {
      return appendMessage(id, {
        role: 'system', displayName: 'Gemini Web', meta: { externalReport: report },
        text: [report.title, summary, report.relPath].join('\n'),
      })
    },
    updateMessage,
    findRunByRequestId,
    addRun,
    updateRun,
    getRun,
    setGroupQueueState,
    getGroupQueueState,
    recoverInterruptedRuns,
    flushAll,
    debugFiles: () => ({
      indexBackup: indexFile.corruptBackupPath(),
      indexWriteProtected: indexFile.isWriteProtected(),
    }),
  }
}
