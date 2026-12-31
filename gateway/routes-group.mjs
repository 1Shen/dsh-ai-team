import { defaultMembersTemplate } from './routing.mjs'
import { MAX_ATTACHMENT_BODY_BYTES, UPLOAD_PATH } from './attachments.mjs'
import { checkRequest, MAX_BODY_BYTES, ROUTE_PREFIX } from './routes-dm.mjs'
import { buildInboxItems } from './inbox.mjs'
import { createFsReveal, normalizeRevealPath } from './fs-reveal.mjs'
import { CODEGRAPH_INSTALL_CMD, CODEGRAPH_INSTALL_HINT, codegraphRoot, isCodegraphAvailable, syncWorkspaceCodegraph } from './codegraph.mjs'
import fs from 'node:fs'
import path from 'node:path'

export const GROUP_WRITE_PATHS = [
  ROUTE_PREFIX + UPLOAD_PATH,
  ROUTE_PREFIX + '/api/memory-repo/revert',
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
  ROUTE_PREFIX + '/api/fs/reveal',
  ROUTE_PREFIX + '/api/fs/codegraph-sync',
  ROUTE_PREFIX + '/api/direct-dm/ensure',
  ROUTE_PREFIX + '/api/group/create',
  ROUTE_PREFIX + '/api/group/update',
  ROUTE_PREFIX + '/api/group/send',
  ROUTE_PREFIX + '/api/group/handoff/trigger',
  ROUTE_PREFIX + '/api/group/handoff/cancel-auto',
  ROUTE_PREFIX + '/api/group/synthesize',
  ROUTE_PREFIX + '/api/group/claim-code',
  ROUTE_PREFIX + '/api/group/cancel',
  ROUTE_PREFIX + '/api/codex/send',
  ROUTE_PREFIX + '/api/codex/cancel',
  ROUTE_PREFIX + '/api/codex/reset',
  ROUTE_PREFIX + '/api/codex/prefs',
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

function validGroupCwd(raw) {
  if (typeof raw !== 'string') return ''
  const cwd = raw.trim()
  if (!cwd || cwd.length > 1024) return ''
  let normalized = ''
  try { normalized = normalizeRevealPath(cwd, '') } catch { return '' }
  if (!path.isAbsolute(normalized) || /^[\\/]{2}/.test(normalized)) return ''
  try { if (!fs.statSync(normalized).isDirectory()) return '' } catch { return '' }
  return normalized
}

export function createGroupResource({ attachments, distiller = null, memberCooldown = null, geminiWebBridge, store, runner, server, now = Date.now, resolveCwdForSession = null, getRelayBridge = null, peekGemini, peekCodex, onCodexSandboxChange = null, groupDir = '', dataDir = '', fsReveal = null, syncCodegraph = syncWorkspaceCodegraph, checkCodegraph = isCodegraphAvailable, directDm = null }) {
  const snapshotCapabilities = () => ({ ...runner.capabilities(), codegraph: Boolean(checkCodegraph()) })
  const fsRevealApi = fsReveal || createFsReveal({ store, groupDir, dataDir, resolveCwdForAnchor: resolveCwdForSession })
  function directRunning(employeeId, anchor) {
    if (employeeId === 'gemini') return !!(peekGemini?.(anchor)?.running)
    if (employeeId === 'codex') return !!(peekCodex?.(anchor)?.running)
    return false
  }
  function allHiddenSessionIds() {
    const base = typeof store.listInternalSessionIds === 'function' ? store.listInternalSessionIds() : []
    const direct = directDm && typeof directDm.hiddenSessionIds === 'function' ? directDm.hiddenSessionIds() : []
    return [...new Set([...base, ...direct])]
  }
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
      members: store.defaultMembersTemplateFromGlobal?.() || defaultMembersTemplate(),
      approval: 'local',
      autoCall: true,
      synthesis: false,
      synthesisExecutor: 'gemini',
      autoHandoff: true, autoHandoffMaxHops: 10, autoHandoffEpoch: 0,
      voiceCleanup: true,
      codexSandbox: 'danger-full-access',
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

    const limit = sub === UPLOAD_PATH ? MAX_ATTACHMENT_BODY_BYTES : MAX_BODY_BYTES
    if (method === 'GET' || method === 'HEAD') {
      if (sub.startsWith('/api/attachments/')) {
        const parts = sub.split('/')
        try {
          if (parts.length !== 5) return fail(404, 'NOT_FOUND', '图片不存在')
          const { buffer, mime } = attachments.readAttachment(parts[3], parts[4])
          return new Response(method === 'HEAD' ? null : buffer, { headers: {
            ...(mime === 'application/octet-stream' ? { 'content-disposition': 'attachment' } : {}),
            'content-type': mime, 'x-content-type-options': 'nosniff', 'cache-control': 'private, max-age=86400',
          } })
        } catch { return fail(404, 'NOT_FOUND', '图片不存在') }
      }
      if (sub === '/api/memory-repo/summary' && distiller) {
        try { return jsonResponse({ ok: true, ...await distiller.getSummary({ limitCommits: 10 }) }, 200) }
        catch { return fail(503, 'MEMORY_UNAVAILABLE', '记忆库暂不可用') }
      }
      if (sub === '/api/memory-repo/search' && distiller) {
        try {
          const memberId = url.searchParams.get('member_id') || ''
          const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit')) || 8))
          const memories = distiller.searchMemories({ memberId, query: url.searchParams.get('q') || '', limit, includeArchived: url.searchParams.get('include_archived') === '1' })
          return jsonResponse({ ok: true, memories }, 200)
        } catch { return fail(503, 'MEMORY_UNAVAILABLE', '记忆库暂不可用') }
      }
      if (sub === '/api/gemini-web/status' && geminiWebBridge) return jsonResponse(geminiWebBridge.status())
      if (sub === '/api/rooms/status-summary') {
        const anchor = url.searchParams.get('anchor') || ''
        const group = store.peekActivity(url.searchParams.get('room_id'), anchor)
        const bridge = getRelayBridge?.()
        let pending = false
        try { pending = !!anchor && !!(await bridge?.listPending?.())?.some(x => x.caller_session_id === anchor) } catch {}
        const merge = (id, cached = {}) => ({ ...cached, running: !!cached.running || group.activeMembers.includes(id) })
        return jsonResponse({ ok: true, group, cooldowns: memberCooldown?.getAllStates() || {}, gemini: merge('gemini', peekGemini?.(anchor)),
          codex: merge('codex', peekCodex?.(anchor)),
          ds_intranet: merge('ds_intranet', { lastError: !!group.intranetFailed, available: !!bridge, pendingApproval: pending || group.pendingApproval }) }, 200)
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
          return jsonResponse({ ok: true, dir: store.personasDir, personas: store.listPersonaFiles() }, 200)
        } catch (err) {
          return errorToResponse(err, 'PERSONAS_READ_FAILED', '读取人设卡失败，请稍后重试。')
        }
      }
      if (sub === '/api/rooms/list') {
        try {
          return jsonResponse({ ok: true, rooms: store.listGroupSummaries() }, 200)
        } catch (err) {
          return errorToResponse(err, 'ROOMS_LIST_FAILED', '读取房间列表失败，请稍后重试。')
        }
      }
      if (sub === '/api/direct-dm/list') {
        try {
          if (!directDm) return fail(503, 'DIRECT_DM_UNAVAILABLE', '真私聊暂不可用。')
          return jsonResponse(directDm.list({ isRunning: directRunning }), 200)
        } catch (err) {
          return errorToResponse(err, 'DIRECT_DM_LIST_FAILED', '读取真私聊列表失败，请稍后重试。')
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
            room = runner.attachLiveProgress?.(room) ?? room
          }
          const hiddenSessionIds = allHiddenSessionIds()
          return jsonResponse({
            ok: true,
            generated_at: new Date(now()).toISOString(),
            rooms,
            hiddenSessionIds,
            ...(room ? { room, group: room } : {}),
            capabilities: snapshotCapabilities(),
          }, 200)
        } catch (err) {
          return errorToResponse(err, 'ROOMS_SNAPSHOT_FAILED', '读取房间快照失败，请稍后重试。')
        }
      }

      if (sub === '/api/group/snapshot') {
        try {
          if (store.listGroupSummaries().length === 0) {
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
            ...(group ? { group: runner.attachLiveProgress?.(group) ?? group } : {}),
            hiddenSessionIds: allHiddenSessionIds(),
            capabilities: snapshotCapabilities(),
          }, 200)
        } catch (err) {
          return errorToResponse(err, 'SNAPSHOT_FAILED', '读取群聊快照失败，请稍后重试。')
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
          let relayPending = []
          try {
            const bridge = typeof getRelayBridge === 'function' ? getRelayBridge() : null
            if (bridge && typeof bridge.listPending === 'function') {
              const listed = await bridge.listPending()
              relayPending = Array.isArray(listed) ? listed : (listed && Array.isArray(listed.pending) ? listed.pending : [])
            }
          } catch { relayPending = [] }
          const items = buildInboxItems({ store, runner, relayPending, now })
          return jsonResponse({ ok: true, items, generatedAt: new Date(now()).toISOString() }, 200)
        } catch (err) {
          return errorToResponse(err, 'INBOX_FAILED', '读取收件箱失败，请稍后重试。')
        }
      }

      return fail(404, 'NOT_FOUND', '接口不存在')
    }

    const contentLength = request.headers.get('content-length')
    if (contentLength !== null) {
      const n = Number(contentLength)
      if (Number.isFinite(n) && n > limit) return fail(413, 'PAYLOAD_TOO_LARGE', '请求内容过大')
    }
    let raw = ''
    try { raw = await request.text() } catch { return fail(400, 'BAD_REQUEST', '请求格式不正确') }
    if (Buffer.byteLength(raw, 'utf8') > limit) return fail(413, 'PAYLOAD_TOO_LARGE', '请求内容过大')
    let body = null
    try { body = raw.trim() ? JSON.parse(raw) : {} } catch { return fail(400, 'BAD_REQUEST', '请求格式不正确') }
    if (!isPlainObject(body)) return fail(400, 'BAD_REQUEST', '请求格式不正确')

    try {
      if (sub === UPLOAD_PATH) {
        const { path, ...attachment } = attachments.saveAttachment(body)
        return jsonResponse({ ok: true, attachment })
      }
      if (sub === '/api/fs/codegraph-sync') {
        const keys = Object.keys(body)
        const key = keys[0]
        if (keys.length !== 1 || !['group_id', 'anchor_session_id'].includes(key) ||
            typeof body[key] !== 'string' || !body[key].trim()) return fail(400, 'BAD_REQUEST', '请选择群聊或会话。')
        const id = body[key].trim()
        try {
          const group = key === 'group_id' ? store.getGroupMeta(id) : null
          if (key === 'group_id' && !group) return fail(404, 'GROUP_NOT_FOUND', '群聊不存在。')
          const cwd = codegraphRoot(validGroupCwd(group ? group.cwd : await cwdFromSourceSession(id)))
          const result = await syncCodegraph({ cwd })
          return jsonResponse(result, result.ok ? 200 : 500)
        } catch (err) {
          if (err.code === 'SESSION_UNAVAILABLE') return fail(400, err.code, '工作区目录不可用。')
          if (err.code === 'CODEGRAPH_BUSY') return fail(409, err.code, '当前工作区正在同步 CodeGraph，请稍候。')
          if (err.code === 'CODEGRAPH_NOT_FOUND') return jsonResponse({
            ok: false, code: err.code, message: CODEGRAPH_INSTALL_HINT, installCommand: CODEGRAPH_INSTALL_CMD,
          }, 503)
          return fail(500, 'CODEGRAPH_FAILED', 'CodeGraph 同步失败，请稍后重试。')
        }
      }
      if (sub === '/api/fs/reveal') {
        try {
          if (body.attachment) {
            const { roomKey, fileName } = body.attachment
            const [file] = attachments.resolveAttachments([{ roomKey, fileName }]).filePaths
            return jsonResponse(await fsRevealApi.reveal({ path: file }), 200)
          }
          return jsonResponse(await fsRevealApi.reveal(body), 200)
        }
        catch (err) { return errorToResponse(err, 'REVEAL_FAILED', '无法打开资源管理器定位文件。') }
      }
      if (sub === '/api/direct-dm/ensure') {
        try {
          if (!directDm) return fail(503, 'DIRECT_DM_UNAVAILABLE', '真私聊暂不可用。')
          return jsonResponse(await directDm.ensure(body), 200)
        } catch (err) {
          return errorToResponse(err, 'DIRECT_DM_ENSURE_FAILED', '创建真私聊失败，请稍后重试。')
        }
      }
      if (sub === '/api/memory-repo/revert' && distiller) {
        if (typeof body.hash !== 'string' || !/^[0-9a-f]{7,40}$/.test(body.hash))
          return fail(400, 'INVALID_HASH', '提交编号无效')
        try { return jsonResponse(await distiller.revertCommit(body.hash), 200) }
        catch { return fail(409, 'REVERT_FAILED', '无法撤销，请检查本地记忆库') }
      }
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
        if (!/^(?:group|dm:(?:deepseek|gemini|intranet|ds_intranet|codex))$/.test(mode)) {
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
          await store.flushAll()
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
        let explicitCwd = ''
        if (body.cwd !== undefined) {
          explicitCwd = validGroupCwd(body.cwd)
          if (!explicitCwd) return fail(400, 'INVALID_CWD', '工作区目录不合法，需为本机已存在的绝对目录路径。')
        }
        let name = body.name
        if (name === undefined) {
          name = '新会话'
        } else {
          name = typeof name === 'string' ? name.trim() : ''
          if (!name || name.length > 80) return fail(400, 'INVALID_NAME', '群名需为 1–80 字。')
        }
        const sourceCwd = explicitCwd ? '' : await cwdFromSourceSession(body.source_session_id)
        const targetCwd = explicitCwd || sourceCwd
        if (typeof runner.createGroupWithAnchor !== 'function') return fail(503, 'ANCHOR_CREATE_UNAVAILABLE', '房间会话暂不可用，无法创建群聊。')
        const created = await runner.createGroupWithAnchor({
          name,
          ...(targetCwd ? { cwd: targetCwd } : {}),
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

      if (sub === '/api/group/update') {
        const groupId = typeof body.group_id === 'string' ? body.group_id.trim() : ''
        if (!groupId) return fail(400, 'INVALID_GROUP', '群标识不合法。')
        await ensureRoomForRequest(groupId, typeof body.anchor_session_id === 'string' ? body.anchor_session_id : '', typeof body.title === 'string' ? body.title : undefined)
        const updated = store.updateGroup(groupId, {
          name: body.name,
          autoCall: body.autoCall,
          synthesis: body.synthesis,
          synthesisExecutor: body.synthesisExecutor,
          autoHandoff: body.autoHandoff,
          autoHandoffMaxHops: body.autoHandoffMaxHops,
          voiceCleanup: body.voiceCleanup,
          codexSandbox: body.codexSandbox,
          approval: body.approval,
          memberTimeoutSec: body.memberTimeoutSec,
          members: body.members,
          intranetKeywords: body.intranetKeywords,
          resetDefaults: body.resetDefaults,
        })
        if (body.codexSandbox !== undefined && updated?.anchorSessionId && typeof onCodexSandboxChange === 'function') {
          try { await onCodexSandboxChange(updated.anchorSessionId, updated.codexSandbox) } catch { /* best effort */ }
        }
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
          attachments: body.attachments,
          requestId: body.request_id,
          override: body.override,
          quotedMessageIds: body.quotedMessageIds,
          useRawText: body.useRawText,
        })
        return jsonResponse({ ok: true, group_id: res.group_id, run: res.run }, 200)
      }

      if (sub === '/api/group/synthesize') {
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

      if (sub === '/api/group/cancel') {
        const groupId = typeof body.group_id === 'string' ? body.group_id.trim() : ''
        if (!groupId) return fail(400, 'INVALID_GROUP', '群标识不合法。')
        const runId = typeof body.run_id === 'string' ? body.run_id.trim() : ''
        const res = runId ? await runner.cancelGroupRun(groupId, runId) : await runner.cancelGroupRun(groupId)
        return jsonResponse({ ok: true, run: res.run }, 200)
      }

    } catch (err) {
      return errorToResponse(err)
    }

    return fail(404, 'NOT_FOUND', '接口不存在')
  }
}
