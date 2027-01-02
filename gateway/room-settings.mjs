import { MAX_GROUPS, MAX_ROOMS, MAX_GROUP_NAME_CHARS, MAX_KEYWORDS_COUNT, MAX_KEYWORD_CHARS, DEFAULT_MEMBER_TIMEOUT_SEC, MIN_MEMBER_TIMEOUT_SEC, MAX_MEMBER_TIMEOUT_SEC, ROOM_MODE_RE, deriveRoomId, ALLOWED_APPROVALS, DEFAULT_SYNTHESIS, DEFAULT_SYNTHESIS_EXECUTOR, isTextCapableMember, memberExistsInGroup, resolveDefaultExecutorId, GROUP_INDEX_VERSION, DEFAULT_INTRANET_KEYWORDS, defaultMembersTemplate, isPlainObject, deepClone, makeId, messageSenderName, cleanStringList, validateAndNormalizeMembers } from './routing.mjs'
import { normalizeMemberEffort } from './employees.mjs'
import fs from 'node:fs'
import path from 'node:path'
export function createRoomSettings({ indexFile, roomLayout, groupsDir, nowFn, groupDataFiles, options, normalizeMemberAssignmentFlags, reconcileAssignmentFlags, defaultMembersTemplateFromGlobal, applyEmployeeAvailability, getGroupDataFile, normalizeQueueData, findGroupIndex }) {
  function normalizeGroupMetaInPlace(g) {
    if (!isPlainObject(g)) return false
    let changed = false
    for (const key of ['autoMemory', 'hubSessionId', 'clarifySessionId', 'effortMode', 'autoEffort', 'effortLocks', 'peakCodingRouting', 'geminiAppFallback']) {
      if (key in g) { delete g[key]; changed = true }
    }
    if (!ALLOWED_APPROVALS.has(g.approval)) { g.approval = 'local'; changed = true }
    for (const member of g.members || []) {
      if (!member) continue
      const level = normalizeMemberEffort(member.defaultEffort, member.provider) || normalizeMemberEffort(undefined, member.provider)
      if (member.defaultEffort !== level) {
        member.defaultEffort = level
        changed = true
      }
    }
    if (typeof g.synthesis !== 'boolean') {
      g.synthesis = DEFAULT_SYNTHESIS
      changed = true
    }
    if (typeof g.synthesisExecutor !== 'string' || !memberExistsInGroup(g, g.synthesisExecutor)) {
      g.synthesisExecutor = resolveDefaultExecutorId(g, DEFAULT_SYNTHESIS_EXECUTOR)
      changed = true
    }
    if (g.memberTimeoutSec === undefined) {
      g.memberTimeoutSec = DEFAULT_MEMBER_TIMEOUT_SEC
      changed = true
    }
    if (g.codexSessionId === undefined) {
      g.codexSessionId = null
      changed = true
    } else if (g.codexSessionId !== null && (typeof g.codexSessionId !== 'string' || !g.codexSessionId.trim())) {
      g.codexSessionId = null
      changed = true
    }
    if (!['read-only', 'workspace-write', 'danger-full-access'].includes(g.codexSandbox)) {
      g.codexSandbox = 'danger-full-access'
      g.codexSandboxFullDefaulted = true
      changed = true
    } else if (g.codexSandboxFullDefaulted !== true) {
      if (g.codexSandbox === 'workspace-write') {
        g.codexSandbox = 'danger-full-access'
        g.codexSessionId = null
      }
      g.codexSandboxFullDefaulted = true
      changed = true
    }
    if (typeof g.autoHandoff !== 'boolean') { g.autoHandoff = true; changed = true }
    if (!Number.isSafeInteger(g.autoHandoffEpoch)) { g.autoHandoffEpoch = 0; changed = true }
    if (typeof g.voiceCleanup !== 'boolean') { g.voiceCleanup = true; changed = true }
    if (g.lastMode === 'dm:intranet') { g.lastMode = 'dm:ds_intranet'; changed = true }
    if (Array.isArray(g.members) && !g.intranetMemberSeeded) {
      if (!g.members.some(m => m.id === 'ds_intranet')) g.members.push(defaultMembersTemplate().find(m => m.id === 'ds_intranet'))
      g.intranetMemberSeeded = true
      changed = true
    }
    for (const m of g.members || []) {
      if (m.provider !== 'deepseek') continue
      const ch = m.id === 'ds_intranet' ? 'intranet' : 'local'
      if (m.defaultChannel !== ch || m.supportedChannels?.join() !== ch) {
        m.defaultChannel = ch; m.supportedChannels = [ch]; changed = true
      }
    }
    if (!Number.isInteger(g.autoHandoffMaxHops) || g.autoHandoffMaxHops < 2 || g.autoHandoffMaxHops > 10) { g.autoHandoffMaxHops = 10; changed = true }
    if (Array.isArray(g.members) && g.codexMemberSeeded !== true) {
      const hasCodex = g.members.some(m => m && (m.provider === 'codex' || m.id === 'codex'))
      if (!hasCodex) {
        const seed = defaultMembersTemplateFromGlobal().find(m => m && m.id === 'codex')
          || defaultMembersTemplate().find(m => m && m.id === 'codex')
        if (seed) g.members.push(deepClone(seed))
      }
      g.codexMemberSeeded = true
      changed = true
    }
    if (g.promptStates !== undefined && !isPlainObject(g.promptStates)) {
      g.promptStates = {}
      changed = true
    }
    if (normalizeMemberAssignmentFlags(g)) changed = true
    if (roomLayout) {
      if (g.kind !== 'native' && g.kind !== 'legacy-group') {
        g.kind = 'legacy-group'
        changed = true
      }
      if (g.anchorSessionId === undefined) {
        g.anchorSessionId = null
        changed = true
      } else if (g.anchorSessionId !== null && (typeof g.anchorSessionId !== 'string' || !g.anchorSessionId)) {
        g.anchorSessionId = null
        changed = true
      }
      if (!ROOM_MODE_RE.test(String(g.lastMode || ''))) {
        g.lastMode = 'group'
        changed = true
      }
    }
    return changed
  }

  function ensureGroupDefaults() {
    const root = indexFile.get()
    let changed = false
    if (!(Number(root.version) >= GROUP_INDEX_VERSION)) {
      for (const g of root.groups) {
        if (!isPlainObject(g)) continue
        if (g.synthesis !== DEFAULT_SYNTHESIS) { g.synthesis = DEFAULT_SYNTHESIS; changed = true }
      }
      root.version = GROUP_INDEX_VERSION
      changed = true
    }
    for (const g of root.groups) {
      if (normalizeGroupMetaInPlace(g)) changed = true
    }
    if (changed) indexFile.touch()
  }

  function getGroupMeta(groupId) {
    const idx = findGroupIndex(groupId)
    if (idx < 0) return null
    return applyEmployeeAvailability(deepClone(indexFile.get().groups[idx]))
  }

  function listGroupSummaries() {
    ensureGroupDefaults()
    let touched = false
    const summaries = indexFile.get().groups.map(g => {
      if (g.lastMessagePreview && !g.lastMessageSender && typeof getGroupDataFile === 'function') {
        try {
          const msgs = getGroupDataFile(g.id)?.get()?.messages
          if (Array.isArray(msgs)) {
            for (let i = msgs.length - 1; i >= 0; i--) {
              const m = msgs[i]
              if (m && (m.channelId || 'group') === 'group') {
                const sender = messageSenderName(m, g)
                if (sender) { g.lastMessageSender = sender; touched = true }
                break
              }
            }
          }
        } catch { /* keep existing summary */ }
      }
      return {
        id: g.id,
        name: g.name,
        title: g.name,
        cwd: g.cwd || '',
        archived: g.archived === true,
        ...(roomLayout ? {
          kind: g.kind === 'native' ? 'native' : 'legacy-group',
          anchorSessionId: typeof g.anchorSessionId === 'string' && g.anchorSessionId ? g.anchorSessionId : null,
          lastMode: ROOM_MODE_RE.test(String(g.lastMode || '')) ? g.lastMode : 'group',
        } : {}),
        createdAt: g.createdAt,
        updatedAt: g.updatedAt,
        codexSessionId: typeof g.codexSessionId === 'string' && g.codexSessionId ? g.codexSessionId : null,
        members: (Array.isArray(g.members) ? g.members : []).map(m => ({
          id: m.id,
          displayName: m.displayName,
          provider: m.provider,
          enabled: m.enabled !== false,
          defaultChannel: m.defaultChannel,
        })),
        lastMessageSender: g.lastMessageSender || '',
        lastMessagePreview: g.lastMessagePreview || '',
        lastMessageAt: g.lastMessageAt || null,
        activeRunStatus: g.activeRunStatus || null,
      }
    })
    if (touched) indexFile.touch()
    return summaries
  }

  /** All internal backing sessions that must never render as conversation rows. */
  function listInternalSessionIds() {
    ensureGroupDefaults()
    const out = new Set()
    const root = indexFile.get()
    if (Array.isArray(root.retiredSessionIds)) {
      for (const sid of root.retiredSessionIds) {
        if (typeof sid === 'string' && sid) out.add(sid)
      }
    }
    return [...out]
  }

  /**
   * v20: remember the last prompt-config/memory fingerprint injected into one
   * member's unified session S, so the compact [群聊设定] block is injected
   * only on first use or when config/memory actually changes.
   */
  function setMemberPromptState(groupId, memberId, state) {
    const idx = findGroupIndex(groupId)
    if (idx < 0) throw Object.assign(new Error('找不到该群聊。'), { status: 404, code: 'GROUP_NOT_FOUND' })
    const g = indexFile.get().groups[idx]
    if (!isPlainObject(g.promptStates)) g.promptStates = {}
    const prev = isPlainObject(g.promptStates[memberId]) ? g.promptStates[memberId] : {}
    g.promptStates[memberId] = { ...prev, ...(isPlainObject(state) ? state : {}) }
    indexFile.touch()
    return deepClone(g.promptStates[memberId])
  }

  /**
   * Lazy native-room metadata. Called only when a native conversation first
   * enters group mode or saves a room preference; plain private sessions never
   * create a record. Idempotent and anchor-unique.
   */
  function ensureNativeRoom({ roomId, anchorSessionId, cwd, title } = {}) {
    if (!roomLayout) throw Object.assign(new Error('rooms layout is not enabled'), { status: 500, code: 'ROOMS_DISABLED' })
    const anchor = typeof anchorSessionId === 'string' ? anchorSessionId.trim() : ''
    const expected = deriveRoomId(anchor)
    if (!anchor || !expected) throw Object.assign(new Error('房间锚点会话不合法。'), { status: 400, code: 'INVALID_ROOM_ANCHOR' })
    if (roomId && roomId !== expected) throw Object.assign(new Error('房间标识与锚点不匹配。'), { status: 400, code: 'ROOM_ID_MISMATCH' })
    ensureGroupDefaults()
    let idx = indexFile.get().groups.findIndex(g => g && (g.id === expected || g.anchorSessionId === anchor))
    if (idx >= 0) {
      const g = indexFile.get().groups[idx]
      if (g.kind === 'native' && (g.anchorSessionId === anchor || g.anchorSessionId === null)) {
        let changed = false
        if (g.anchorSessionId === null) { g.anchorSessionId = anchor; changed = true }
        if (!g.cwd && typeof cwd === 'string' && cwd) { g.cwd = cwd; changed = true }
        if (!g.name && typeof title === 'string' && title.trim()) { g.name = title.trim().slice(0, MAX_GROUP_NAME_CHARS); changed = true }
        if (changed) { g.updatedAt = nowFn(); indexFile.touch() }
        return deepClone(g)
      }
      throw Object.assign(new Error('该锚点会话已被其他房间占用。'), { status: 409, code: 'ROOM_ANCHOR_CONFLICT' })
    }
    if (indexFile.get().groups.length >= MAX_ROOMS) {
      const candidates = indexFile.get().groups
        .filter(g => g && g.kind === 'native' && !g.activeRunStatus && !g.lastMessageAt)
        .sort((a, b) => (Number(a.updatedAt) || 0) - (Number(b.updatedAt) || 0))
      let pruned = false
      for (const cand of candidates) {
        const df = getGroupDataFile(cand.id)
        const d = normalizeQueueData(df.get())
        if ((d.messages && d.messages.length > 0) || d.activeRunIds.length > 0 || (d.pendingQueue && d.pendingQueue.length > 0)) continue
        const rmIdx = findGroupIndex(cand.id)
        if (rmIdx >= 0) {
          indexFile.get().groups.splice(rmIdx, 1)
          groupDataFiles.delete(cand.id)
          if (!options.db) try { fs.unlinkSync(path.join(groupsDir, `${cand.id}.json`)) } catch { /* ignore */ }
          indexFile.touch()
          pruned = true
          break
        }
      }
      if (!pruned && indexFile.get().groups.length >= MAX_ROOMS) {
        throw Object.assign(new Error(`房间数量已达上限（${MAX_ROOMS} 个）。`), { status: 400, code: 'ROOM_LIMIT' })
      }
    }
    const now = nowFn()
    const name = typeof title === 'string' && title.trim() ? title.replace(/\s+/g, ' ').trim().slice(0, MAX_GROUP_NAME_CHARS) : '新会话'
    const meta = {
      id: expected,
      kind: 'native',
      anchorSessionId: anchor,
      lastMode: 'group',
      name,
      createdAt: now,
      updatedAt: now,
      cwd: typeof cwd === 'string' ? cwd : '',
      autoCall: true,
      synthesis: DEFAULT_SYNTHESIS,
      synthesisExecutor: DEFAULT_SYNTHESIS_EXECUTOR,
      autoHandoff: true, autoHandoffMaxHops: 10, autoHandoffEpoch: 0,
      voiceCleanup: true,
      codexSessionId: null,
      codexSandbox: 'danger-full-access',
      codexSandboxFullDefaulted: true,
      intranetMemberSeeded: true, codexMemberSeeded: true,
      approval: 'local',
      memberTimeoutSec: DEFAULT_MEMBER_TIMEOUT_SEC,
      intranetKeywords: DEFAULT_INTRANET_KEYWORDS.slice(),
        members: defaultMembersTemplateFromGlobal(),
      lastMessageSender: '',
      lastMessagePreview: '',
      lastMessageAt: null,
      activeRunStatus: null,
    }
    indexFile.get().groups.push(meta)
    indexFile.touch()
    return deepClone(meta)
  }

  function setRoomLastMode(roomId, mode) {
    if (mode === 'dm:intranet') mode = 'dm:ds_intranet'
    if (!ROOM_MODE_RE.test(String(mode || ''))) throw Object.assign(new Error('房间模式不合法。'), { status: 400, code: 'INVALID_ROOM_MODE' })
    const idx = findGroupIndex(roomId)
    if (idx < 0) throw Object.assign(new Error('找不到该房间。'), { status: 404, code: 'GROUP_NOT_FOUND' })
    const g = indexFile.get().groups[idx]
    if (g.lastMode !== mode) {
      g.lastMode = mode
      g.updatedAt = nowFn()
      indexFile.touch()
    }
    return deepClone(g)
  }

  /** Claim a lazily-created native anchor for a legacy room (unique, idempotent). */
  function claimAnchorSession(roomId, anchorSessionId) {
    if (!roomLayout) throw Object.assign(new Error('rooms layout is not enabled'), { status: 500, code: 'ROOMS_DISABLED' })
    const anchor = typeof anchorSessionId === 'string' ? anchorSessionId.trim() : ''
    if (!anchor) throw Object.assign(new Error('房间锚点会话不合法。'), { status: 400, code: 'INVALID_ROOM_ANCHOR' })
    const idx = findGroupIndex(roomId)
    if (idx < 0) throw Object.assign(new Error('找不到该房间。'), { status: 404, code: 'GROUP_NOT_FOUND' })
    const other = indexFile.get().groups.find(g => g && g.id !== roomId && g.anchorSessionId === anchor)
    if (other) throw Object.assign(new Error('该锚点会话已被其他房间占用。'), { status: 409, code: 'ROOM_ANCHOR_CONFLICT' })
    const g = indexFile.get().groups[idx]
    if (g.anchorSessionId && g.anchorSessionId !== anchor) {
      throw Object.assign(new Error('该房间已有锚点会话。'), { status: 409, code: 'ROOM_ANCHOR_EXISTS' })
    }
    if (g.anchorSessionId !== anchor) {
      g.anchorSessionId = anchor
      g.updatedAt = nowFn()
      indexFile.touch()
    }
    return deepClone(g)
  }

  /** Internal-only: remember the lazy-created clarify session of a group. */

  /**
   * v22 internal-only: remember the room's group-chat ChatGPT via Codex thread
   * id so the next group turn resumes the same thread. Passing null/'' clears
   * the binding (e.g. when the room's group chat session is reset). Never
   * accepted from updateGroup client patches.
   */
  function setCodexSessionId(roomId, sessionId) {
    const idx = findGroupIndex(roomId)
    if (idx < 0) throw Object.assign(new Error('找不到该群聊。'), { status: 404, code: 'GROUP_NOT_FOUND' })
    const g = indexFile.get().groups[idx]
    const next = typeof sessionId === 'string' && sessionId.trim() ? sessionId.trim().slice(0, 200) : null
    if (g.codexSessionId !== next) {
      g.codexSessionId = next
      indexFile.touch()
    }
    return deepClone(g)
  }

  function createGroup({ name, anchorSessionId = null, cwd, workspaceId = null }) {
    const trimmed = typeof name === 'string' ? name.replace(/\s+/g, ' ').trim() : ''
    if (!trimmed || trimmed.length > MAX_GROUP_NAME_CHARS) {
      throw Object.assign(new Error(`群名需为 1–${MAX_GROUP_NAME_CHARS} 字。`), { status: 400, code: 'INVALID_NAME' })
    }
    if (indexFile.get().groups.filter(g => g && g.kind !== 'native').length >= MAX_GROUPS) {
      throw Object.assign(new Error(`群数量已达上限（${MAX_GROUPS} 个）。`), { status: 400, code: 'GROUP_LIMIT' })
    }
    const now = nowFn()
    const id = makeId('g')
    const anchor = typeof anchorSessionId === 'string' && anchorSessionId.trim()
      ? anchorSessionId.trim()
      : null
    const meta = {
      id,
      name: trimmed,
      createdAt: now,
      updatedAt: now,
      anchorSessionId: anchor,
      promptStates: {},
      cwd: String(cwd || ''),
      ...(workspaceId ? { workspaceId: String(workspaceId) } : {}),
      autoCall: true,
      synthesis: DEFAULT_SYNTHESIS,
      synthesisExecutor: DEFAULT_SYNTHESIS_EXECUTOR,
      autoHandoff: true, autoHandoffMaxHops: 10, autoHandoffEpoch: 0,
      voiceCleanup: true,
      codexSessionId: null,
      codexSandbox: 'danger-full-access',
      codexSandboxFullDefaulted: true,
      intranetMemberSeeded: true, codexMemberSeeded: true,
      approval: 'local',
      memberTimeoutSec: DEFAULT_MEMBER_TIMEOUT_SEC,
      intranetKeywords: DEFAULT_INTRANET_KEYWORDS.slice(),
      members: defaultMembersTemplateFromGlobal(),
      lastMessageSender: '',
      lastMessagePreview: '',
      lastMessageAt: null,
      activeRunStatus: null,
    }
    indexFile.get().groups.push(meta)
    indexFile.touch()
    const df = getGroupDataFile(id)
    df.touch()
    return deepClone(meta)
  }

  function updateGroup(groupId, patch = {}) {
    if (patch.autoHandoffMaxHops !== undefined && !Number.isInteger(patch.autoHandoffMaxHops)) {
      throw Object.assign(new Error('自动交接设置无效。'), { status: 400, code: 'INVALID_AUTO_HANDOFF' })
    }
    if (patch.autoHandoff !== undefined && typeof patch.autoHandoff !== 'boolean') {
      throw Object.assign(new Error('自动交接开关只能是 true 或 false。'), { status: 400, code: 'INVALID_AUTO_HANDOFF' })
    }
    if (patch.voiceCleanup !== undefined && typeof patch.voiceCleanup !== 'boolean') {
      throw Object.assign(new Error('语音清理开关只能是 true 或 false。'), { status: 400, code: 'INVALID_VOICE_CLEANUP' })
    }
    if (patch.codexSandbox !== undefined && !['read-only', 'workspace-write', 'danger-full-access'].includes(patch.codexSandbox)) {
      throw Object.assign(new Error('ChatGPT 沙箱权限不合法。'), { status: 400, code: 'INVALID_SANDBOX' })
    }
    const idx = findGroupIndex(groupId)
    if (idx < 0) throw Object.assign(new Error('找不到该群聊。'), { status: 404, code: 'GROUP_NOT_FOUND' })
    const g = indexFile.get().groups[idx]
    const wasAutoHandoff = g.autoHandoff === true
    if (patch.resetDefaults === true) {
      g.autoCall = true
      g.synthesis = DEFAULT_SYNTHESIS
      g.synthesisExecutor = DEFAULT_SYNTHESIS_EXECUTOR
      g.approval = 'local'
      g.memberTimeoutSec = DEFAULT_MEMBER_TIMEOUT_SEC
      g.intranetKeywords = DEFAULT_INTRANET_KEYWORDS.slice()
      g.members = defaultMembersTemplateFromGlobal()
      g.autoHandoff = true
      g.autoHandoffMaxHops = 10
      g.voiceCleanup = true
      g.codexSandbox = 'danger-full-access'
      g.codexSandboxFullDefaulted = true
    }
    if (patch.name !== undefined) {
      const trimmed = typeof patch.name === 'string' ? patch.name.replace(/\s+/g, ' ').trim() : ''
      if (!trimmed || trimmed.length > MAX_GROUP_NAME_CHARS) {
        throw Object.assign(new Error(`群名需为 1–${MAX_GROUP_NAME_CHARS} 字。`), { status: 400, code: 'INVALID_NAME' })
      }
      g.name = trimmed
    }
    if (patch.autoCall !== undefined) g.autoCall = Boolean(patch.autoCall)
    if (patch.synthesis !== undefined) g.synthesis = Boolean(patch.synthesis)
    if (patch.approval !== undefined) {
      if (!ALLOWED_APPROVALS.has(patch.approval)) {
        throw Object.assign(new Error('审批模式只能是 local 或 intranet。'), { status: 400, code: 'INVALID_APPROVAL' })
      }
      g.approval = patch.approval
    }
    if (patch.memberTimeoutSec !== undefined) {
      if (patch.memberTimeoutSec === null) {
        g.memberTimeoutSec = null
      } else {
        const n = Number(patch.memberTimeoutSec)
        if (!Number.isFinite(n) || n < MIN_MEMBER_TIMEOUT_SEC || n > MAX_MEMBER_TIMEOUT_SEC) {
          throw Object.assign(new Error(`超时时间需在 ${MIN_MEMBER_TIMEOUT_SEC}–${MAX_MEMBER_TIMEOUT_SEC} 秒之间，或设为 null 表示不限时。`), { status: 400, code: 'INVALID_TIMEOUT' })
        }
        g.memberTimeoutSec = Math.round(n)
      }
    }
    if (patch.intranetKeywords !== undefined) {
      if (!Array.isArray(patch.intranetKeywords)) {
        throw Object.assign(new Error('内网关键词必须是字符串数组。'), { status: 400, code: 'INVALID_KEYWORDS' })
      }
      g.intranetKeywords = cleanStringList(patch.intranetKeywords, MAX_KEYWORDS_COUNT, MAX_KEYWORD_CHARS)
    }
    if (patch.members !== undefined) {
      const check = validateAndNormalizeMembers(patch.members)
      if (!check.ok) throw Object.assign(new Error(check.message), { status: 400, code: check.code })
      g.members = check.members
      normalizeGroupMetaInPlace(g)
      reconcileAssignmentFlags(g)
    }
    if (patch.synthesisExecutor !== undefined) {
      const id = patch.synthesisExecutor
      const target = Array.isArray(g.members) ? g.members.find(m => m && m.id === id) : null
      if (typeof id !== 'string' || !target || !isTextCapableMember(target)) {
        throw Object.assign(new Error('整合执行者必须是本房间内已启用且支持文本生成的员工。'), { status: 400, code: 'INVALID_SYNTHESIS_EXECUTOR' })
      }
      g.synthesisExecutor = id
    }
    if (patch.autoHandoff !== undefined) g.autoHandoff = patch.autoHandoff
    if (patch.autoHandoffMaxHops !== undefined) g.autoHandoffMaxHops = Math.max(2, Math.min(10, patch.autoHandoffMaxHops))
    if (patch.voiceCleanup !== undefined) g.voiceCleanup = patch.voiceCleanup
    if (patch.codexSandbox !== undefined && g.codexSandbox !== patch.codexSandbox) {
      g.codexSandbox = patch.codexSandbox
      g.codexSandboxFullDefaulted = true
      g.codexSessionId = null
    }
    if (wasAutoHandoff && !g.autoHandoff) g.autoHandoffEpoch = (g.autoHandoffEpoch || 0) + 1
    g.updatedAt = nowFn()
    indexFile.touch()
    return deepClone(g)
  }

  return { normalizeGroupMetaInPlace, ensureGroupDefaults, getGroupMeta, listGroupSummaries, listInternalSessionIds, setMemberPromptState, ensureNativeRoom, setRoomLastMode, claimAnchorSession, setCodexSessionId, createGroup, updateGroup }
}
