// v3 Group Chat + Shared Memory HTTP route handler under `/agy-panel/api/group/*`.
// Reuses the exact same `checkRequest` loopback/Origin/CSRF guard and 1 MiB body
// cap from `./host.js`. Never returns verification codes on snapshot/send.
import { checkRequest, MAX_BODY_BYTES, ROUTE_PREFIX } from './host.js'
import { buildInboxItems } from './group-inbox.js'
import { createDmProgressService } from './group-dm-progress.js'

export const GROUP_WRITE_PATHS = [
  ROUTE_PREFIX + '/api/gemini-web/active',
  ROUTE_PREFIX + '/api/gemini-web/token',
  ROUTE_PREFIX + '/api/gemini-web/open',
  ROUTE_PREFIX + '/api/gemini-web/send-prompt',
  ROUTE_PREFIX + '/api/rooms/mode',
  ROUTE_PREFIX + '/api/rooms/anchor',
  ROUTE_PREFIX + '/api/rooms/new',
  ROUTE_PREFIX + '/api/rooms/archive',
  ROUTE_PREFIX + '/api/rooms/delete',
  ROUTE_PREFIX + '/api/employees/save',
  ROUTE_PREFIX + '/api/employees/delete',
  ROUTE_PREFIX + '/api/personas/save',
  ROUTE_PREFIX + '/api/personas/restore',
  ROUTE_PREFIX + '/api/personas/delete',
  ROUTE_PREFIX + '/api/role-templates/apply',
  ROUTE_PREFIX + '/api/group/assignment/generate',
  ROUTE_PREFIX + '/api/group/create',
  ROUTE_PREFIX + '/api/group/update',
  ROUTE_PREFIX + '/api/group/effort-lock',
  ROUTE_PREFIX + '/api/group/send',
  ROUTE_PREFIX + '/api/group/handoff/trigger',
  ROUTE_PREFIX + '/api/group/handoff/cancel-auto',
  ROUTE_PREFIX + '/api/group/synthesize',
  ROUTE_PREFIX + '/api/group/claim-code',
  ROUTE_PREFIX + '/api/group/cancel',
  ROUTE_PREFIX + '/api/group/handoff/import',
  ROUTE_PREFIX + '/api/group/handoff/skip',
  ROUTE_PREFIX + '/api/group/handoff/retry',
  ROUTE_PREFIX + '/api/group/memory/save',
  ROUTE_PREFIX + '/api/group/memory/delete',
  // ChatGPT (Codex) private-chat writes are served by codex-panel-host.js but
  // registered through the same employee-center write whitelist.
  ROUTE_PREFIX + '/api/codex/send',
  ROUTE_PREFIX + '/api/codex/cancel',
  ROUTE_PREFIX + '/api/codex/reset',
]

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  })
}

function fail(status, code, message) {
  return jsonResponse({ ok: false, code, message }, status)
}

function errorToResponse(err, fallbackCode = 'INTERNAL_ERROR', fallbackMessage = '操作失败，请稍后重试。') {
  const status = Number(err?.status)
  if (Number.isInteger(status) && status >= 400 && status < 600 && typeof err?.code === 'string' && err.code) {
    const msg = typeof err.message === 'string' && err.message && err.message.length <= 260 ? err.message : fallbackMessage
    return fail(status, err.code, msg)
  }
  return fail(500, fallbackCode, fallbackMessage)
}

export function createGroupResource({ geminiWebBridge, store, runner, server, now = Date.now, resolveCwdForSession = null, getRelayBridge = null, peekGemini, peekCodex, geminiQuota = null, dmProgress = null }) {
  // v20 Phase 2 read-only DM progress projection. The Host injects the real
  // multi-source service (DeepSeek / Gemini / intranet / ChatGPT); without it every source degrades to partial:true
  // (still HTTP 200, never a 500).
  const dmProgressService = dmProgress || createDmProgressService({ store, now })
  async function cwdFromSourceSession(sourceId) {
    if (typeof sourceId !== 'string' || !sourceId || typeof resolveCwdForSession !== 'function') return null
    try {
      const resolved = await resolveCwdForSession(sourceId)
      return typeof resolved === 'string' && resolved ? resolved : null
    } catch { return null }
  }
  /**
   * v8: lazily materialize a native room when its first group operation
   * arrives. The Host resolves cwd from the anchor session; the client never
   * supplies a filesystem path. Unknown legacy/group ids return null so the
   * old 404 behavior stays unchanged.
   */
  async function ensureRoomForRequest(roomId, anchorSessionId, title) {
    if (typeof roomId !== 'string' || !roomId) return null
    let existing = store.getGroupMeta(roomId)
    if (existing) return existing
    if (typeof store.ensureNativeRoom !== 'function') return null
    const anchor = typeof anchorSessionId === 'string' ? anchorSessionId.trim() : ''
    if (!anchor) return null
    const cwd = await cwdFromSourceSession(anchor)
    if (!cwd) throw Object.assign(new Error('房间工作目录不可用，无法创建房间。'), { status: 400, code: 'ROOM_CWD_UNAVAILABLE' })
    existing = store.ensureNativeRoom({ roomId, anchorSessionId: anchor, cwd, title })
    await store.flushAll().catch(() => {})
    return existing
  }
  function buildEphemeralRoomPreview(roomId, anchorSessionId, cwd, title) {
    const cleanTitle = typeof title === 'string' && title.trim() ? title.trim().slice(0, 80) : '新对话'
    return {
      id: roomId,
      name: cleanTitle,
      kind: 'native',
      anchorSessionId: anchorSessionId || '',
      lastMode: 'group',
      cwd: cwd || '',
      members: [
        { id: 'deepseek', provider: 'deepseek', displayName: 'DeepSeek', roleName: '架构/编码/调试/评审', defaultChannel: 'local', enabled: true, defaultCall: false },
        { id: 'gemini', provider: 'gemini', displayName: 'Gemini', roleName: '规划/调研/设计/整合', defaultChannel: 'agy', enabled: true, defaultCall: true },
        {
          id: 'codex',
          provider: 'codex',
          displayName: 'ChatGPT',
          roleName: '编码/实现/调试（峰期主力）',
          prompt: '负责编码实现、调试排错与工程交付；在 DeepSeek 峰期且配额充足时作为优先编码主力单人承接，仅在明确要求时参与交叉评审。',
          keywords: ['编码', '实现', '调试', '排错', '工程'],
          defaultChannel: 'codex',
          supportedChannels: ['codex'],
          defaultCall: false,
          enabled: true,
          assignmentCustom: false,
        },
      ],
      autoCall: true,
      synthesis: false,
      synthesisExecutor: 'gemini',
      autoMemory: true,
      autoHandoff: false, autoHandoffMaxHops: 5, autoHandoffEpoch: 0,
      peakCodingRouting: true,
      toneMode: 'work',
      autoEffort: true, effortMode: 'sticky', effortLocks: {},
      geminiAppFallback: true,
      voiceCleanup: true,
      memberTimeoutSec: null,
      messages: [],
      runs: [],
      activeRunId: null,
      activeRunIds: [],
      activeRunStatus: null,
      pendingQueue: [],
      ephemeral: true,
    }
  }
  return async function groupResource(request) {
    const port = typeof server?.getPort === 'function' ? server.getPort() : undefined
    const protocol = typeof server?.getProtocol === 'function' ? server.getProtocol() : 'http:'
    const method = String(request?.method || 'GET').toUpperCase()
    const rejection = checkRequest(request, { port, protocol })
    if (rejection) {
      const code = rejection === 405 ? 'METHOD_NOT_ALLOWED'
        : rejection === 415 ? 'UNSUPPORTED_MEDIA_TYPE'
          : rejection === 503 ? 'SERVICE_UNAVAILABLE' : 'FORBIDDEN'
      const message = rejection === 405 ? '方法不允许'
        : rejection === 415 ? '请求格式不正确'
          : rejection === 503 ? '服务暂不可用' : '请求被拒绝'
      return fail(rejection, code, message)
    }

    let url
    try { url = new URL(request.url) } catch { return fail(400, 'BAD_REQUEST', '请求格式不正确') }
    const sub = url.pathname.startsWith(ROUTE_PREFIX) ? url.pathname.slice(ROUTE_PREFIX.length) : url.pathname

    if (method === 'GET' || method === 'HEAD') {
      if (sub === '/api/gemini-web/status' && geminiWebBridge) return jsonResponse(geminiWebBridge.status())
      if (sub === '/api/rooms/status-summary') {
        const anchor = url.searchParams.get('anchor') || ''
        const group = store.peekActivity(url.searchParams.get('room_id'), anchor)
        const bridge = getRelayBridge?.()
        let pending = false
        try { pending = !!anchor && !!bridge?.listPending?.().some(x => x.caller_session_id === anchor) } catch {}
        const merge = (id, cached = {}) => ({ ...cached, running: !!cached.running || group.activeMembers.includes(id) })
        return jsonResponse({ ok: true, group, gemini: merge('gemini', peekGemini?.(anchor)),
          codex: merge('codex', peekCodex?.(anchor)),
          intranet: merge('intranet', { available: !!bridge, pendingApproval: pending || group.pendingApproval }) }, 200)
      }
      if (sub === '/api/employees') {
        try {
          return jsonResponse({ ok: true, employees: typeof store.listEmployees === 'function' ? store.listEmployees() : [] }, 200)
        } catch (err) {
          return errorToResponse(err, 'EMPLOYEES_READ_FAILED', '读取员工配置失败，请稍后重试。')
        }
      }
      if (sub === '/api/personas') {
        try {
          if (typeof store.ensureLibraryFiles === 'function') {
            store.ensureLibraryFiles()
            await store.flushAll().catch(() => {})
          }
          return jsonResponse({ ok: true, personas: typeof store.listPersonas === 'function' ? store.listPersonas() : [] }, 200)
        } catch (err) {
          return errorToResponse(err, 'PERSONAS_READ_FAILED', '读取人设卡失败，请稍后重试。')
        }
      }
      if (sub === '/api/role-templates') {
        try {
          if (typeof store.ensureLibraryFiles === 'function') {
            store.ensureLibraryFiles()
            await store.flushAll().catch(() => {})
          }
          return jsonResponse({ ok: true, templates: typeof store.listRoleTemplates === 'function' ? store.listRoleTemplates() : [] }, 200)
        } catch (err) {
          return errorToResponse(err, 'ROLE_TEMPLATES_READ_FAILED', '读取分工模板失败，请稍后重试。')
        }
      }
      if (sub === '/api/rooms/snapshot') {
        try {
          const roomId = url.searchParams.get('room_id') || url.searchParams.get('group_id') || ''
          const before = url.searchParams.get('before') || null
          const limitRaw = url.searchParams.get('limit')
          const limit = limitRaw ? Number(limitRaw) : 80
          const rooms = store.listGroupSummaries()
          let room = null
          if (roomId) {
            room = store.getGroupDetail(roomId, { before, limit })
            if (!room) return fail(404, 'GROUP_NOT_FOUND', '找不到该房间。')
          }
          const hiddenSessionIds = typeof store.listInternalSessionIds === 'function' ? store.listInternalSessionIds() : []
          return jsonResponse({
            ok: true,
            generated_at: new Date(now()).toISOString(),
            rooms,
            hiddenSessionIds,
            ...(room ? { room, group: room } : {}),
            capabilities: runner.capabilities(),
          }, 200)
        } catch (err) {
          return errorToResponse(err, 'ROOMS_SNAPSHOT_FAILED', '读取房间快照失败，请稍后重试。')
        }
      }

      if (sub === '/api/group/snapshot') {
        try {
          if (store.listGroupSummaries().length === 0) {
            // One-time legacy default group seed when storage is empty.
            const sourceCwd = await cwdFromSourceSession(url.searchParams.get('source_session_id') || '')
            await runner.ensureDefaultGroup(sourceCwd)
          }
          const groupId = url.searchParams.get('group_id') || ''
          const anchor = url.searchParams.get('anchor_session_id') || url.searchParams.get('source_session_id') || ''
          const before = url.searchParams.get('before') || null
          const limitRaw = url.searchParams.get('limit')
          const limit = limitRaw ? Number(limitRaw) : 80
          const groups = store.listGroupSummaries()
          let group
          if (groupId) {
            group = store.getGroupDetail(groupId, { before, limit })
            // P1-16: GET never writes/materializes native rooms on disk; if an
            // unmaterialized native r-* room is requested with a valid anchor,
            // return a read-only ephemeral preview until a POST write arrives.
            if (!group && groupId.startsWith('r-') && anchor) {
              const cwd = await cwdFromSourceSession(anchor)
              if (cwd) group = buildEphemeralRoomPreview(groupId, anchor, cwd, url.searchParams.get('title') || undefined)
            }
            if (!group) return fail(404, 'GROUP_NOT_FOUND', '找不到该群聊。')
          }
          return jsonResponse({
            ok: true,
            generated_at: new Date(now()).toISOString(),
            groups,
            ...(group ? { group } : {}),
            hiddenSessionIds: typeof store.listInternalSessionIds === 'function' ? store.listInternalSessionIds() : [],
            capabilities: runner.capabilities(),
          }, 200)
        } catch (err) {
          return errorToResponse(err, 'SNAPSHOT_FAILED', '读取群聊快照失败，请稍后重试。')
        }
      }

      if (sub === '/api/group/dm-progress') {
        // v20 Phase 2: on-demand read-only DM progress (never part of the 1s
        // snapshot polling). GET only, loopback-only via checkRequest above,
        // 3s in-memory TTL unless refresh=1. Unpersisted native r-* rooms are
        // served with sinceMs=0 when anchor_session_id is supplied.
        try {
          const groupId = (url.searchParams.get('group_id') || '').trim()
          const anchorParam = (url.searchParams.get('anchor_session_id') || '').trim()
          const refresh = url.searchParams.get('refresh') === '1'
          if (!groupId) return fail(400, 'INVALID_GROUP', '群标识不合法。')
          let room = typeof store.getGroupMeta === 'function' ? store.getGroupMeta(groupId) : null
          let ephemeral = false
          if (!room) {
            if (groupId.startsWith('r-') && anchorParam) {
              ephemeral = true
              room = { id: groupId, anchorSessionId: anchorParam, members: [], messages: [], runs: [] }
            } else {
              return fail(404, 'GROUP_NOT_FOUND', '找不到该群聊。')
            }
          }
          const anchorSessionId = typeof room.anchorSessionId === 'string' && room.anchorSessionId ? room.anchorSessionId : anchorParam
          if (!anchorSessionId) return fail(400, 'INVALID_GROUP', '房间缺少锚点会话。')
          const result = await dmProgressService.getDmProgress({
            groupId,
            anchorSessionId,
            refresh,
            ...(ephemeral ? { sinceMs: 0 } : {}),
          })
          return jsonResponse(result, 200)
        } catch (err) {
          return errorToResponse(err, 'DM_PROGRESS_FAILED', '读取私聊进展失败，请稍后重试。')
        }
      }

      if (sub === '/api/group/memory/list') {
        try {
          const groupId = url.searchParams.get('group_id') || ''
          const q = url.searchParams.get('q') || ''
          if (!groupId) return fail(404, 'GROUP_NOT_FOUND', '找不到该群聊。')
        const memories = store.listMemories(groupId, q)
        if (memories === null) return fail(404, 'GROUP_NOT_FOUND', '找不到该群聊。')
        return jsonResponse({
          ok: true,
          memories,
          generated_at: new Date(now()).toISOString(),
        }, 200)
        } catch (err) {
          return errorToResponse(err, 'MEMORY_LIST_FAILED', '读取共享记忆失败，请稍后重试。')
        }
      }

      if (sub === '/api/group/messages') {
        try {
          const groupId = url.searchParams.get('group_id') || ''
          if (!groupId || !store.getGroupMeta(groupId)) return fail(404, 'GROUP_NOT_FOUND', '找不到该群聊。')
          const before = url.searchParams.get('before') || null
          const limitRaw = url.searchParams.get('limit')
          const limit = limitRaw ? Number(limitRaw) : 80
          const page = store.getMessagesPage(groupId, { before, limit })
          if (!page) return fail(404, 'GROUP_NOT_FOUND', '找不到该群聊。')
          return jsonResponse({ ok: true, ...page }, 200)
        } catch (err) {
          return errorToResponse(err, 'MESSAGES_FAILED', '读取群聊消息失败，请稍后重试。')
        }
      }

      if (sub === '/api/inbox') {
        try {
          // Read-only aggregate; any unavailable component degrades to a
          // missing section (never a 500). GET has no side effects.
          let relayPending = []
          try {
            const bridge = typeof getRelayBridge === 'function' ? getRelayBridge() : null
            if (bridge && typeof bridge.listPending === 'function') {
              const listed = bridge.listPending()
              relayPending = Array.isArray(listed) ? listed : (listed && Array.isArray(listed.pending) ? listed.pending : [])
            }
          } catch { relayPending = [] }
          const items = buildInboxItems({ store, runner, relayPending, now })
          return jsonResponse({ ok: true, items, generatedAt: new Date(now()).toISOString() }, 200)
        } catch (err) {
          return errorToResponse(err, 'INBOX_FAILED', '读取收件箱失败，请稍后重试。')
        }
      }

      if (sub === '/api/gemini/quota') {
        // v5 read-only Antigravity quota probe. GET only, no side effects other
        // than the probe's own 2-3 min cache (refresh=1 forces a fresh read).
        // Any failure degrades to 200 available:false; raw stderr, command
        // paths and credentials never appear here.
        const force = url.searchParams.get('refresh') === '1' || url.searchParams.get('force') === '1'
        let q = null
        try {
          if (geminiQuota && typeof geminiQuota.getQuota === 'function') q = await geminiQuota.getQuota(force ? { force: true } : undefined)
        } catch { q = null }
        const available = !!(q && q.available === true)
        const num = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1 ? v : null)
        const iso = (v) => (typeof v === 'string' && Number.isFinite(Date.parse(v)) ? v : null)
        const errorCode = (v) => (typeof v === 'string' && /^[a-z][a-z0-9_]{0,40}$/.test(v) ? v : 'quota_unavailable')
        const weeklyRemaining = available ? num(q.weeklyRemaining) : null
        const fiveHourRemaining = available ? num(q.fiveHourRemaining) : null
        return jsonResponse({
          ok: true,
          available,
          weeklyRemaining,
          fiveHourRemaining,
          weeklyResetAt: available ? iso(q.weeklyResetAt) : null,
          fiveHourResetAt: available ? iso(q.fiveHourResetAt) : null,
          exhausted: available
            ? (q.exhausted === true || (weeklyRemaining !== null && weeklyRemaining <= 0) || (fiveHourRemaining !== null && fiveHourRemaining <= 0))
            : false,
          fetchedAt: q && iso(q.fetchedAt) ? iso(q.fetchedAt) : new Date(now()).toISOString(),
          cached: q ? q.cached === true : false,
          ...(available ? {} : { error: q ? errorCode(q.error) : 'quota_unavailable' }),
        }, 200)
      }

      return fail(404, 'NOT_FOUND', '接口不存在')
    }

    // POST endpoints
    const contentLength = request.headers.get('content-length')
    if (contentLength !== null) {
      const n = Number(contentLength)
      if (Number.isFinite(n) && n > MAX_BODY_BYTES) return fail(413, 'PAYLOAD_TOO_LARGE', '请求内容过大')
    }
    let raw = ''
    try { raw = await request.text() } catch { return fail(400, 'BAD_REQUEST', '请求格式不正确') }
    if (Buffer.byteLength(raw, 'utf8') > MAX_BODY_BYTES) return fail(413, 'PAYLOAD_TOO_LARGE', '请求内容过大')
    let body = null
    try { body = raw.trim() ? JSON.parse(raw) : {} } catch { return fail(400, 'BAD_REQUEST', '请求格式不正确') }
    if (!isPlainObject(body)) return fail(400, 'BAD_REQUEST', '请求格式不正确')

    try {
      if (sub.startsWith('/api/gemini-web/') && geminiWebBridge) {
        if (sub === '/api/gemini-web/send-prompt' && typeof body.prompt === 'string' && body.prompt.trim() && geminiWebBridge.status().running) {
          await ensureRoomForRequest(body.roomId, body.anchor_session_id, body.title)
        }
        return jsonResponse(await geminiWebBridge.action(sub.slice('/api/gemini-web/'.length), body))
      }
      if (sub === '/api/rooms/mode') {
        const roomId = typeof body.room_id === 'string' ? body.room_id.trim() : ''
        const anchor = typeof body.anchor_session_id === 'string' ? body.anchor_session_id.trim() : ''
        if (!roomId) return fail(400, 'INVALID_GROUP', '房间标识不合法。')
        const mode = typeof body.mode === 'string' ? body.mode.trim() : ''
        if (!/^(?:group|dm:(?:deepseek|gemini|intranet|codex))$/.test(mode)) {
          return fail(400, 'INVALID_ROOM_MODE', '房间模式不合法。')
        }
        const existing = await ensureRoomForRequest(roomId, anchor, typeof body.title === 'string' ? body.title : undefined)
        if (!existing) return fail(404, 'GROUP_NOT_FOUND', '找不到该房间。')
        if (typeof store.setRoomLastMode !== 'function') return fail(500, 'ROOMS_DISABLED', '房间功能不可用。')
        const updated = store.setRoomLastMode(roomId, mode)
        await store.flushAll().catch(() => {})
        return jsonResponse({ ok: true, room: updated }, 200)
      }

      if (sub === '/api/rooms/archive') {
        const roomId = typeof body.room_id === 'string' ? body.room_id.trim() : ''
        if (!roomId) return fail(400, 'INVALID_GROUP', '房间标识不合法。')
        const archived = body.archived === undefined ? true : !!body.archived
        if (typeof store.setRoomArchived !== 'function') return fail(500, 'ROOMS_DISABLED', '房间功能不可用。')
        const updated = store.setRoomArchived(roomId, archived)
        if (!updated) return fail(404, 'GROUP_NOT_FOUND', '找不到该房间。')
        await store.flushAll().catch(() => {})
        return jsonResponse({ ok: true, room: updated }, 200)
      }

      if (sub === '/api/rooms/delete') {
        const roomId = typeof body.room_id === 'string' ? body.room_id.trim() : ''
        if (!roomId) return fail(400, 'INVALID_GROUP', '房间标识不合法。')
        if (typeof store.deleteRoom !== 'function') return fail(500, 'ROOMS_DISABLED', '房间功能不可用。')
        const deleted = store.deleteRoom(roomId)
        if (!deleted) return fail(404, 'GROUP_NOT_FOUND', '找不到该房间。')
        await store.flushAll().catch(() => {})
        return jsonResponse({ ok: true, deleted: true, room_id: roomId }, 200)
      }

      if (sub === '/api/employees/save') {
        try {
          const saved = store.saveEmployee(body.employee && typeof body.employee === 'object' ? body.employee : body)
          await store.flushAll().catch(() => {})
          return jsonResponse({ ok: true, employee: saved }, 200)
        } catch (err) {
          return errorToResponse(err, 'EMPLOYEE_SAVE_FAILED', '保存员工配置失败。')
        }
      }

      if (sub === '/api/employees/delete') {
        try {
          const id = typeof body.id === 'string' ? body.id.trim() : ''
          const res = store.deleteEmployee(id)
          await store.flushAll().catch(() => {})
          return jsonResponse({ ok: true, ...(res || { id }) }, 200)
        } catch (err) {
          return errorToResponse(err, 'EMPLOYEE_DELETE_FAILED', '删除员工失败。')
        }
      }

      if (sub === '/api/personas/save') {
        try {
          const persona = store.savePersona(body.persona && typeof body.persona === 'object' ? body.persona : body)
          await store.flushAll().catch(() => {})
          return jsonResponse({ ok: true, persona }, 200)
        } catch (err) {
          return errorToResponse(err, 'PERSONA_SAVE_FAILED', '保存人设卡失败。')
        }
      }

      if (sub === '/api/personas/restore') {
        try {
          const id = typeof body.id === 'string' ? body.id.trim() : ''
          const persona = store.restorePersonaDefault(id)
          await store.flushAll().catch(() => {})
          return jsonResponse({ ok: true, persona }, 200)
        } catch (err) {
          return errorToResponse(err, 'PERSONA_RESTORE_FAILED', '恢复默认人设卡失败。')
        }
      }

      if (sub === '/api/personas/delete') {
        try {
          const id = typeof body.id === 'string' ? body.id.trim() : ''
          const result = store.deletePersona(id)
          await store.flushAll().catch(() => {})
          return jsonResponse({ ok: true, ...result }, 200)
        } catch (err) {
          return errorToResponse(err, 'PERSONA_DELETE_FAILED', '删除人设卡失败。')
        }
      }

      if (sub === '/api/role-templates/apply') {
        try {
          const templateId = typeof body.templateId === 'string' ? body.templateId.trim() : ''
          const scope = body.scope === 'global' ? 'global' : 'room'
          if (scope === 'global') {
            const result = store.applyRoleTemplateToGlobal(templateId)
            await store.flushAll().catch(() => {})
            return jsonResponse({ ok: true, scope, ...result }, 200)
          }
          const groupId = typeof body.group_id === 'string' ? body.group_id.trim() : ''
          if (!groupId) return fail(400, 'INVALID_GROUP', '群标识不合法。')
          await ensureRoomForRequest(groupId, body.anchor_session_id, body.title)
          const result = store.applyRoleTemplateToGroup(groupId, templateId)
          await store.flushAll().catch(() => {})
          return jsonResponse({ ok: true, scope, templateId: result.templateId, templateName: result.templateName, applied: result.applied, skipped: result.skipped, group: result.group }, 200)
        } catch (err) {
          return errorToResponse(err, 'ROLE_TEMPLATE_APPLY_FAILED', '套用分工模板失败。')
        }
      }

      if (sub === '/api/group/assignment/generate') {
        try {
          const groupId = typeof body.group_id === 'string' ? body.group_id.trim() : ''
          if (!groupId) return fail(400, 'INVALID_GROUP', '群标识不合法。')
          if (typeof runner.generateAssignmentDraft !== 'function') return fail(503, 'ASSIGNMENT_GENERATE_UNAVAILABLE', '分工草案生成暂不可用。')
          await ensureRoomForRequest(groupId, body.anchor_session_id, body.title)
          const result = await runner.generateAssignmentDraft({ groupId, prompt: body.prompt })
          return jsonResponse({ ok: true, ...result }, 200)
        } catch (err) {
          return errorToResponse(err, 'ASSIGNMENT_GENERATE_FAILED', '生成分工建议失败。')
        }
      }

      if (sub === '/api/rooms/anchor') {
        const roomId = typeof body.room_id === 'string' ? body.room_id.trim() : ''
        if (!roomId) return fail(400, 'INVALID_GROUP', '房间标识不合法。')
        if (typeof runner.ensureRoomAnchor !== 'function') return fail(503, 'ANCHOR_CREATE_UNAVAILABLE', '房间私聊会话暂不可用。')
        const anchorSessionId = await runner.ensureRoomAnchor(roomId)
        const room = store.getGroupMeta(roomId)
        return jsonResponse({ ok: true, room_id: roomId, anchor_session_id: anchorSessionId, ...(room ? { room } : {}) }, 200)
      }

      if (sub === '/api/rooms/new') {
        let cwd = null
        const roomId = typeof body.room_id === 'string' ? body.room_id.trim() : ''
        if (roomId) {
          const meta = store.getGroupMeta(roomId)
          if (meta && typeof meta.cwd === 'string' && meta.cwd) cwd = meta.cwd
        }
        if (!cwd) {
          const sourceId = typeof body.source_session_id === 'string' ? body.source_session_id.trim() : ''
          if (sourceId) cwd = await cwdFromSourceSession(sourceId)
          if (sourceId && !cwd && body.require_source === true) return fail(400, 'ROOM_CWD_UNAVAILABLE', '无法定位目标工作区。')
        }
        if (typeof runner.createRoomSession !== 'function') return fail(503, 'ROOM_CREATE_UNAVAILABLE', '本机会话服务不可用，暂时无法新建会话。')
        const created = await runner.createRoomSession({ cwd })
        return jsonResponse({ ok: true, anchor_session_id: created.sessionId, session_id: created.sessionId, cwd: created.cwd }, 200)
      }

      if (sub === '/api/group/create') {
        // Never trust any client-supplied cwd/workspace path. A source session
        // id, if sent, is resolved to its cwd on the Host. A room always runs
        // on one native anchor session S: reuse body.anchor_session_id when
        // given, otherwise mint a new DSH session to serve as the anchor.
        const sourceCwd = await cwdFromSourceSession(body.source_session_id)
        if (typeof runner.createGroupWithAnchor !== 'function') return fail(503, 'ANCHOR_CREATE_UNAVAILABLE', '房间会话暂不可用，无法创建群聊。')
        const created = await runner.createGroupWithAnchor({
          name: body.name,
          ...(sourceCwd ? { cwd: sourceCwd } : {}),
          ...(typeof body.anchor_session_id === 'string' && body.anchor_session_id.trim() ? { anchorSessionId: body.anchor_session_id.trim() } : {}),
        })
        return jsonResponse({
          ok: true,
          group: {
            id: created.id,
            name: created.name,
            anchorSessionId: created.anchorSessionId || '',
            cwd: created.cwd,
            createdAt: created.createdAt,
            updatedAt: created.updatedAt,
          },
          anchor_session_id: created.anchorSessionId || '',
          session_id: created.anchorSessionId || '',
        }, 200)
      }

      if (sub === '/api/group/effort-lock') {
        const { groupId = body.group_id, memberId, level } = body
        if (typeof groupId !== 'string' || !groupId || typeof memberId !== 'string' ||
            (memberId === '*' ? level != null : level !== null && typeof level !== 'string')) {
          return fail(400, 'INVALID_EFFORT_LOCK', '成员或档位无效。')
        }
        await ensureRoomForRequest(groupId, body.anchor_session_id || '', body.title)
        const group = memberId === '*' ? store.clearEffortLocks(groupId)
          : store.setMemberEffortLock(groupId, memberId, level === null ? null
            : { level, source: 'manual', updatedAt: Date.now(), upgrades: 0 })
        await store.flushAll()
        return jsonResponse({ ok: true, group }, 200)
      }

      if (sub === '/api/group/update') {
        const groupId = typeof body.group_id === 'string' ? body.group_id.trim() : ''
        if (!groupId) return fail(400, 'INVALID_GROUP', '群标识不合法。')
        await ensureRoomForRequest(groupId, typeof body.anchor_session_id === 'string' ? body.anchor_session_id : '', typeof body.title === 'string' ? body.title : undefined)
        const updated = store.updateGroup(groupId, {
          name: body.name,
          autoCall: body.autoCall,
          synthesis: body.synthesis,
          synthesisExecutor: body.synthesisExecutor,
          autoMemory: body.autoMemory,
          autoHandoff: body.autoHandoff,
          autoHandoffMaxHops: body.autoHandoffMaxHops,
          toneMode: body.toneMode,
          autoEffort: body.autoEffort, effortMode: body.effortMode,
          geminiAppFallback: body.geminiAppFallback,
          voiceCleanup: body.voiceCleanup,
          approval: body.approval,
          memberTimeoutSec: body.memberTimeoutSec,
          members: body.members,
          intranetKeywords: body.intranetKeywords,
          resetDefaults: body.resetDefaults,
        })
        await store.flushAll().catch(() => {})
        return jsonResponse({ ok: true, group: updated }, 200)
      }

      if (sub === '/api/group/handoff/trigger' || sub === '/api/group/handoff/cancel-auto') {
        const groupId = typeof body.group_id === 'string' ? body.group_id.trim() : ''
        const source = typeof body.sourceMessageId === 'string' ? body.sourceMessageId.trim() : ''
        if (!groupId || !source) return fail(400, 'INVALID_HANDOFF_REQUEST', '缺少交接来源。')
        const result = sub.endsWith('/trigger')
          ? await runner.triggerHandoff(groupId, source, body.immediate === true)
          : runner.cancelAutoHandoff(groupId, source)
        await store.flushAll()
        return jsonResponse({ ok: true, ...result }, 200)
      }

      if (sub === '/api/group/send') {
        const groupId = typeof body.group_id === 'string' ? body.group_id.trim() : ''
        if (!groupId) return fail(400, 'INVALID_GROUP', '群标识不合法。')
        await ensureRoomForRequest(groupId, typeof body.anchor_session_id === 'string' ? body.anchor_session_id : '', typeof body.title === 'string' ? body.title : undefined)
        const res = await runner.enqueueMessage({
          groupId,
          text: body.text,
          requestId: body.request_id,
          override: body.override, manualLock: body.manualLock,
          quotedMessageIds: body.quotedMessageIds,
          useRawText: body.useRawText,
        })
        return jsonResponse({ ok: true, group_id: res.group_id, run: res.run }, 200)
      }

      if (sub === '/api/group/synthesize') {
        // On-demand "整合本轮": the only path that spends an extra model call
        // for synthesis when the group's automatic synthesis switch is OFF.
        const groupId = typeof body.group_id === 'string' ? body.group_id.trim() : ''
        const runId = typeof body.run_id === 'string' ? body.run_id.trim() : ''
        if (!groupId || !runId) return fail(400, 'INVALID_SYNTHESIS_REQUEST', '缺少整合所需参数。')
        await ensureRoomForRequest(groupId, typeof body.anchor_session_id === 'string' ? body.anchor_session_id : '', typeof body.title === 'string' ? body.title : undefined)
        if (typeof runner.synthesizeRun !== 'function') return fail(503, 'SYNTHESIS_UNAVAILABLE', '本机暂不支持按需整合。')
        const res = await runner.synthesizeRun({ groupId, runId })
        return jsonResponse({ ok: true, run: res.run, deduplicated: res.deduplicated === true }, 200)
      }

      if (sub === '/api/group/claim-code') {
        const groupId = typeof body.group_id === 'string' ? body.group_id.trim() : ''
        const runId = typeof body.run_id === 'string' ? body.run_id.trim() : ''
        const memberId = typeof body.member_id === 'string' ? body.member_id.trim() : ''
        if (!groupId || !runId || !memberId) {
          return fail(400, 'BAD_REQUEST', '缺少领取验证码所需参数。')
        }
        const claimed = runner.claimCode(groupId, runId, memberId)
        if (!claimed.ok) {
          return fail(claimed.status || 410, claimed.code || 'CODE_UNAVAILABLE', claimed.message)
        }
        return jsonResponse({ ok: true, code: claimed.code, expires_at: claimed.expires_at }, 200)
      }

      if (sub === '/api/group/handoff/import' || sub === '/api/group/handoff/skip' || sub === '/api/group/handoff/retry') {
        // v5 manual Gemini App handoff. Same Host/Origin/CSRF/1MiB guards as
        // every other group write. All state validation happens in the runner;
        // errors are controlled {ok:false, code, message} (no prompt/code echo).
        const groupId = typeof body.group_id === 'string' ? body.group_id.trim() : ''
        const runId = typeof body.run_id === 'string' ? body.run_id.trim() : ''
        const memberId = typeof body.member_id === 'string' ? body.member_id.trim() : ''
        if (!groupId || !runId || !memberId) return fail(400, 'INVALID_HANDOFF_REQUEST', '缺少接续所需参数。')
        let res
        if (sub === '/api/group/handoff/import') {
          res = await runner.importGeminiAppReply({ groupId, runId, memberId, text: body.text })
        } else if (sub === '/api/group/handoff/skip') {
          res = await runner.skipGeminiHandoff({ groupId, runId, memberId })
        } else {
          res = await runner.retryGeminiHandoff({ groupId, runId, memberId })
        }
        return jsonResponse({ ok: true, outcome: res && res.outcome ? res.outcome : '', run: res && res.run ? res.run : null }, 200)
      }

      if (sub === '/api/group/cancel') {
        const groupId = typeof body.group_id === 'string' ? body.group_id.trim() : ''
        if (!groupId) return fail(400, 'INVALID_GROUP', '群标识不合法。')
        const runId = typeof body.run_id === 'string' ? body.run_id.trim() : ''
        // v21: optional run_id cancels only that run; without it the whole
        // group's active runs are cancelled and its pendingQueue cleared.
        const res = runId ? await runner.cancelGroupRun(groupId, runId) : await runner.cancelGroupRun(groupId)
        return jsonResponse({ ok: true, run: res.run }, 200)
      }

      if (sub === '/api/group/memory/save') {
        const saved = store.saveManualMemory(body, runner.getActiveCodes())
        await store.flushAll().catch(() => {})
        return jsonResponse({ ok: true, memory: saved }, 200)
      }

      if (sub === '/api/group/memory/delete') {
        const id = typeof body.id === 'string' ? body.id.trim() : ''
        if (!id) return fail(400, 'BAD_REQUEST', '缺少记忆标识。')
        const deleted = store.deleteMemory(id)
        if (!deleted) return fail(404, 'MEMORY_NOT_FOUND', '找不到该记忆词条。')
        await store.flushAll().catch(() => {})
        return jsonResponse({ ok: true, deleted: true }, 200)
      }
    } catch (err) {
      return errorToResponse(err)
    }

    return fail(404, 'NOT_FOUND', '接口不存在')
  }
}
