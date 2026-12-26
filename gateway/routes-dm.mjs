export * from './http.mjs'
import { ROUTE_PREFIX, SNAPSHOT_VERSION, MAX_MESSAGE_CHARS, MAX_BODY_BYTES, SESSION_ID_RE, MODEL_ID_RE, TURN_ID_RE, PLUGIN_DIR, obj, checkRequest, createBridgeReader } from './http.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
export * from './bridge-history.mjs'
function parseRelayJson(stdout) {
  const lines = String(stdout || '').trim().split(/\r?\n/)
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i].trim()
    if (!line) continue
    try {
      const parsed = JSON.parse(line)
      if (obj(parsed)) return parsed
    } catch { /* keep looking at earlier lines */ }
  }
  return null
}

function delay(ms) {
  return new Promise(resolve => { const t = setTimeout(resolve, ms); if (typeof t.unref === 'function') t.unref() })
}

function killTreePid(pid) {
  return new Promise((resolve) => {
    if (!Number.isInteger(pid) || pid <= 0) { resolve(false); return }
    if (process.platform !== 'win32') {
      try { process.kill(pid, 'SIGTERM'); resolve(true) } catch { resolve(false) }
      return
    }
    let child
    try {
      child = spawn('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
    } catch { resolve(false); return }
    let settled = false
    const done = (value) => { if (settled) return; settled = true; clearTimeout(timer); resolve(value) }
    const timer = setTimeout(() => { try { child.kill() } catch { /* ignore */ } done(false) }, 3000)
    if (typeof timer.unref === 'function') timer.unref()
    child.once('close', (code) => done(code === 0))
    child.once('error', () => done(false))
  })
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

/**
 * Legacy read-only resource (no session parameter): kept for old callers/tests.
 * @param {ReturnType<typeof createBridgeReader>} reader Bridge snapshot reader.
 * @param {{getPort: () => number | undefined, getProtocol?: () => string}} server Bound webServer facts.
 */
function createLegacyResource(reader, server) {
  return async function resource(request) {
    const legacyMethod = String(request?.method || 'GET').toUpperCase()
    if (legacyMethod !== 'GET' && legacyMethod !== 'HEAD') return jsonResponse({ ok: false, error: 'method not allowed' }, 405)
    const port = typeof server.getPort === 'function' ? server.getPort() : undefined
    const protocol = typeof server.getProtocol === 'function' ? server.getProtocol() : 'http:'
    const rejection = checkRequest(request, { port, protocol })
    if (rejection) {
      const message = rejection === 405 ? 'method not allowed' : rejection === 503 ? 'service unavailable' : 'forbidden'
      return jsonResponse({ ok: false, error: message }, rejection)
    }
    let url
    try { url = new URL(request.url) } catch { return jsonResponse({ ok: false, error: 'bad request' }, 400) }
    const sub = url.pathname.startsWith(ROUTE_PREFIX) ? url.pathname.slice(ROUTE_PREFIX.length) : url.pathname
    if (sub === '/api/health') return jsonResponse({ ok: true, version: SNAPSHOT_VERSION })
    if (sub === '/api/snapshot') {
      const requested = url.searchParams.get('turn_id') || undefined
      try {
        return jsonResponse({ ok: true, ...reader.snapshot(requested) })
      } catch {
        return jsonResponse({ ok: false, error: '快照读取失败' }, 500)
      }
    }
    return jsonResponse({ ok: false, error: 'not found' }, 404)
  }
}

/**
 * Build the Fetch resource registered at `/agy-panel`.
 * @param {ReturnType<typeof import('./bridge-history.mjs').createBridgeStore>} store Cached bridge store.
 * @param {{getPort: () => number | undefined, getProtocol?: () => string}} server Bound webServer facts.
 * @param {object} [options] Test seams / runtime configuration.
 */
export function createResource(store, server, options = {}) {
  if (!store || typeof store.sessionSnapshot !== 'function') return createLegacyResource(store, server)
  const assetsDir = options.assetsDir || path.join(PLUGIN_DIR, 'assets')
  const startRelay = typeof options.startRelay === 'function'
    ? options.startRelay
    : async () => null
  const execRelay = typeof options.execRelay === 'function'
    ? options.execRelay
    : async () => null
  const killPid = typeof options.killPid === 'function' ? options.killPid : killTreePid
  const resolveSession = typeof options.resolveSession === 'function' ? options.resolveSession : null
  const describeSession = typeof options.describeSession === 'function' ? options.describeSession : null
  const startGraceMs = Number.isFinite(options.startGraceMs) ? options.startGraceMs : 1200
  const cancelWaitMs = Number.isFinite(options.cancelWaitMs) ? options.cancelWaitMs : 3000
  const cancelGraceMs = Number.isFinite(options.cancelGraceMs) ? options.cancelGraceMs : 1000
  const pollMs = Number.isFinite(options.pollMs) && options.pollMs > 0 ? options.pollMs : 100

  function fail(status, code, message) {
    return jsonResponse({ ok: false, code, message }, status)
  }

  function pidAlive(pid) {
    if (!Number.isInteger(pid) || pid <= 0) return false
    try { process.kill(pid, 0); return true } catch (e) { return !!e && e.code === 'EPERM' }
  }

  async function handleSend(body) {
    const sid = typeof body.dsh_session_id === 'string' ? body.dsh_session_id : ''
    if (!SESSION_ID_RE.test(sid)) return fail(400, 'INVALID_SESSION', '会话标识不合法')
    if (typeof body.text !== 'string') return fail(400, 'BAD_REQUEST', '请求格式不正确')
    if (!body.text.trim()) return fail(400, 'EMPTY_MESSAGE', '消息不能为空。')
    if (body.text.length > MAX_MESSAGE_CHARS) {
      return fail(413, 'MESSAGE_TOO_LONG', '消息过长（超过 30000 字符），请拆段发送或放到文件里。')
    }
    let model = null
    if (body.model !== undefined && body.model !== null && body.model !== '') {
      if (typeof body.model !== 'string' || !MODEL_ID_RE.test(body.model)) {
        return fail(400, 'INVALID_MODEL', '模型标识不合法')
      }
      model = body.model
    }
    if (!resolveSession) return fail(400, 'SESSION_UNAVAILABLE', '找不到该会话的工作目录，无法发送。')
    let info = null
    try { info = await resolveSession(sid) } catch { info = null }
    if (!info || typeof info.cwd !== 'string' || !path.isAbsolute(info.cwd)) {
      return fail(400, 'SESSION_UNAVAILABLE', '找不到该会话的工作目录，无法发送。')
    }
    try {
      if (!fs.statSync(info.cwd).isDirectory()) return fail(400, 'SESSION_UNAVAILABLE', '找不到该会话的工作目录，无法发送。')
    } catch {
      return fail(400, 'SESSION_UNAVAILABLE', '找不到该会话的工作目录，无法发送。')
    }
    let active = null
    try { active = store.activeTurnInfo() } catch { active = null }
    if (active) return fail(409, 'RELAY_BUSY', 'Gemini 上一轮还没结束，请稍后再试。')

    const args = ['--caller-session', sid, '--source', 'employee-center']
    if (model) args.push('--model', model)
    let started
    const snapshot = options.buildDmPrefix || options.onDmTurnCompleted ? store.sessionSnapshot(sid) : null
    const prefix = !snapshot?.binding?.conversation_id && options.buildDmPrefix?.('gemini')
    const prompt = prefix ? prefix + '\n\n[本轮用户消息]\n' + body.text : body.text
    try {
      started = await startRelay(args, prompt, info.cwd)
    } catch (e) {
      started = { spawnError: e }
    }
    if (!started || started.spawnError || !started.child) {
      return fail(503, 'RELAY_UNAVAILABLE', '无法启动 Gemini 通道，请检查 Python 环境。')
    }
    if (options.onDmTurnCompleted) {
      void started.closed.then(({ code }) => {
        if (code !== 0) return
        const current = store.sessionSnapshot(sid)
        const reply = current.turns.find(t => t.turn_id === current.binding?.last_turn_id) || current.turns.at(-1)
        if (!reply?.response?.trim() || snapshot.turns.some(t => t.turn_id === reply.turn_id) ||
            (reply.user_text && reply.user_text !== prompt)) return
        return options.onDmTurnCompleted({ memberId: 'gemini', sourceKey: 'dm:gemini:' + sid,
          turnId: reply.turn_id, userText: body.text, assistantText: reply.response, timestampMs: Date.now() })
      }).catch(() => {})
    }
    let early = null
    try {
      early = await Promise.race([started.closed, delay(startGraceMs).then(() => null)])
    } catch { early = null }
    if (early) {
      if (early.code === 0) return jsonResponse({ ok: true, accepted: true }, 200)
      const payload = parseRelayJson(started.collected && started.collected.stdout)
      const code = payload && typeof payload.code === 'string' ? payload.code : ''
      const rawError = payload && typeof payload.error === 'string' ? payload.error : ''
      if (code === 'busy' || /another agy turn is running/i.test(rawError)) {
        return fail(409, 'RELAY_BUSY', 'Gemini 上一轮还没结束，请稍后再试。')
      }
      if (code === 'too-long' || /too long|过长/.test(rawError)) {
        return fail(413, 'MESSAGE_TOO_LONG', '消息过长（超过 30000 字符），请拆段发送或放到文件里。')
      }
      if (code === 'empty-message') return fail(400, 'EMPTY_MESSAGE', '消息不能为空。')
      if (code === 'invalid') return fail(400, 'BAD_REQUEST', '请求格式不正确')
      return fail(500, 'RELAY_FAILED', 'Gemini 请求未能启动，请稍后重试。')
    }
    return jsonResponse({ ok: true, accepted: true }, 200)
  }

  async function handleNew(body) {
    const sid = typeof body.dsh_session_id === 'string' ? body.dsh_session_id : ''
    if (!SESSION_ID_RE.test(sid)) return fail(400, 'INVALID_SESSION', '会话标识不合法')
    let res = null
    try {
      res = await execRelay(['--reset-session', sid], { timeoutMs: 8000 })
    } catch {
      res = { spawnError: true }
    }
    if (!res || res.spawnError) return fail(500, 'RESET_FAILED', '新开对话失败，请稍后重试。')
    const payload = parseRelayJson(res.stdout)
    if (res.code === 0 && payload && payload.status === 'OK') return jsonResponse({ ok: true, reset: true }, 200)
    if (payload && (payload.code === 'busy' || /another agy turn is running/i.test(String(payload.error || '')))) {
      return fail(409, 'RELAY_BUSY', 'Gemini 正忙，等当前一轮结束后再新开对话。')
    }
    return fail(500, 'RESET_FAILED', '新开对话失败，请稍后重试。')
  }

  async function handleCancel(body) {
    let sid = null
    if (body.dsh_session_id !== undefined && body.dsh_session_id !== null && body.dsh_session_id !== '') {
      if (typeof body.dsh_session_id !== 'string' || !SESSION_ID_RE.test(body.dsh_session_id)) {
        return fail(400, 'INVALID_SESSION', '会话标识不合法')
      }
      sid = body.dsh_session_id
    }
    let active = null
    try { active = store.activeTurnInfo() } catch { active = null }
    if (!active) return fail(409, 'NO_ACTIVE_TURN', '当前没有正在运行的 Gemini 轮次。')
    if (sid && active.dsh_session_id !== sid) {
      return fail(409, 'NOT_OWNER', '正在运行的是另一个会话的 Gemini 轮次。')
    }
    const turnId = active.turn_id
    if (typeof turnId !== 'string' || !TURN_ID_RE.test(turnId) || turnId.includes('..')) {
      return fail(500, 'CANCEL_FAILED', '停止请求没有送达，请稍后再试。')
    }
    const turnDir = path.join(store.root, 'turns', turnId)
    try {
      if (!fs.statSync(turnDir).isDirectory()) {
        return fail(500, 'CANCEL_FAILED', '停止请求没有送达，请稍后再试。')
      }
      const tmp = path.join(turnDir, 'cancel.flag.tmp-' + String(process.pid))
      fs.writeFileSync(tmp, JSON.stringify({ requested_at: new Date().toISOString(), by: 'employee-center' }), 'utf8')
      fs.renameSync(tmp, path.join(turnDir, 'cancel.flag'))
    } catch {
      return fail(500, 'CANCEL_FAILED', '停止请求没有送达，请稍后再试。')
    }
    const isRunning = () => {
      try {
        const eff = store.turnStatus(turnId)
        return !!(eff && eff.status === 'running')
      } catch { return false }
    }
    let forced = false
    const deadline = Date.now() + cancelWaitMs
    while (Date.now() < deadline) {
      if (!isRunning()) break
      await delay(pollMs)
    }
    if (isRunning()) {
      forced = true
      let now = null
      try { now = store.activeTurnInfo() } catch { now = null }
      const sameOwner = !!(now && now.turn_id === turnId
        && Number.isInteger(now.relay_pid) && now.relay_pid > 0
        && now.relay_pid === active.relay_pid)
      if (sameOwner && pidAlive(active.relay_pid)) await killPid(active.relay_pid)
      const killDeadline = Date.now() + cancelGraceMs
      while (Date.now() < killDeadline) {
        if (!isRunning()) break
        await delay(pollMs)
      }
    }
    try {
      const fin = await execRelay(['--finalize-cancel', turnId], { timeoutMs: 4000 })
      const payload = fin && parseRelayJson(fin.stdout)
      if (payload && payload.code === 'busy' && !isRunning()) {
        await delay(200)
        await execRelay(['--finalize-cancel', turnId], { timeoutMs: 4000 })
      }
    } catch { /* stale-turn detection in snapshots keeps the UI honest even if finalize fails */ }
    let stillRunning = false
    try { stillRunning = isRunning() } catch { stillRunning = false }
    if (stillRunning) {
      return fail(503, 'CANCEL_PENDING', '停止请求已发送，但 Gemini 尚未结束，请稍后再试。')
    }
    return jsonResponse({ ok: true, cancelled: true, forced }, 200)
  }

  return async function resource(request) {
    const port = typeof server.getPort === 'function' ? server.getPort() : undefined
    const protocol = typeof server.getProtocol === 'function' ? server.getProtocol() : 'http:'
    const method = String(request && request.method || 'GET').toUpperCase()
    const rejection = checkRequest(request, { port, protocol })
    if (rejection) {
      const code = rejection === 405 ? 'METHOD_NOT_ALLOWED'
        : rejection === 415 ? 'UNSUPPORTED_MEDIA_TYPE'
          : rejection === 503 ? 'SERVICE_UNAVAILABLE' : 'FORBIDDEN'
      const message = rejection === 405 ? '方法不允许'
        : rejection === 415 ? '请求格式不正确'
          : rejection === 503 ? '服务暂不可用' : '请求被拒绝'
      return jsonResponse({ ok: false, code, message }, rejection)
    }
    let url
    try { url = new URL(request.url) } catch { return fail(400, 'BAD_REQUEST', '请求格式不正确') }
    const sub = url.pathname.startsWith(ROUTE_PREFIX) ? url.pathname.slice(ROUTE_PREFIX.length) : url.pathname

    if (method === 'GET' || method === 'HEAD') {
      if (sub === '/api/health') return jsonResponse({ ok: true, version: SNAPSHOT_VERSION })
      if (sub === '/api/bindings_summary') {
        try {
          return jsonResponse({ ok: true, ...store.bindingsSummary() })
        } catch {
          return fail(500, 'SUMMARY_FAILED', '绑定摘要读取失败，请稍后重试')
        }
      }
      if (sub === '/avatar/deepseek.png' || sub === '/avatar/gemini.png' || sub === '/avatar/intranet.png' || sub === '/avatar/codex.png') {
        const avatarFile = sub === '/avatar/deepseek.png' ? 'deepseek.png'
          : (sub === '/avatar/gemini.png' ? 'gemini.png' : (sub === '/avatar/codex.png' ? 'codex.png' : 'intranet.png'))
        const file = path.join(assetsDir, avatarFile)
        try {
          const bytes = fs.readFileSync(file)
          return new Response(bytes, {
            status: 200,
            headers: {
              'content-type': 'image/png',
              'cache-control': 'private, max-age=300',
              'x-content-type-options': 'nosniff',
            },
          })
        } catch {
          return fail(404, 'NOT_FOUND', '头像文件不存在')
        }
      }
      if (sub === '/api/snapshot') {
        try {
          const sid = url.searchParams.get('dsh_session_id')
          if (sid === null || sid === '') {
            const requested = url.searchParams.get('turn_id') || undefined
            return jsonResponse({ ok: true, ...store.snapshot(requested) })
          }
          if (!SESSION_ID_RE.test(sid)) return fail(400, 'INVALID_SESSION', '会话标识不合法')
          let extra = {}
          if (describeSession) {
            try {
              const info = await describeSession(sid)
              if (info) extra = { title: info.title || null, cwd: info.cwd || null }
            } catch { extra = {} }
          }
          return jsonResponse({ ok: true, ...store.snapshotSession(sid, extra) })
        } catch {
          return fail(500, 'SNAPSHOT_FAILED', '快照读取失败，请稍后重试')
        }
      }
      return fail(404, 'NOT_FOUND', '接口不存在')
    }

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
    if (!obj(body)) return fail(400, 'BAD_REQUEST', '请求格式不正确')
    try {
      if (sub === '/api/gemini/send') return await handleSend(body)
      if (sub === '/api/gemini/new') return await handleNew(body)
      if (sub === '/api/gemini/cancel') return await handleCancel(body)
    } catch {
      return fail(500, 'INTERNAL_ERROR', '操作失败，请稍后重试')
    }
    return fail(404, 'NOT_FOUND', '接口不存在')
  }
}

/**
 * Adapt the Fetch-style resource to a Node HTTP handler. DSH's webServer only
 * dispatches GET/HEAD to `resource` routes, so the three POST write endpoints
 * are registered as exact `handler` routes using this adapter.
 */
export function createNodeHandler(resource) {
  function sendJson(res, status, body) {
    const text = JSON.stringify(body)
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'content-length': String(Buffer.byteLength(text, 'utf8')),
    })
    res.end(text)
  }
  return async function nodeHandler(req, res) {
    try {
      const method = String(req && req.method || 'GET').toUpperCase()
      const rawHeaders = (req && req.headers) || {}
      const host = rawHeaders.host ? String(rawHeaders.host) : ''
      const url = 'http://' + (host || '127.0.0.1') + (req && req.url ? String(req.url) : '/')
      const headers = {
        get(name) {
          const key = String(name).toLowerCase()
          const value = rawHeaders[key]
          if (value === undefined) return null
          return Array.isArray(value) ? value.join(', ') : String(value)
        },
      }
      let body = Buffer.alloc(0)
      if (method !== 'GET' && method !== 'HEAD') {
        const declared = Number(rawHeaders['content-length'])
        if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
          sendJson(res, 413, { ok: false, code: 'PAYLOAD_TOO_LARGE', message: '请求内容过大' })
          try { req.resume() } catch { /* ignore */ }
          return
        }
        const chunks = []
        let total = 0
        let tooBig = false
        for await (const chunk of req) {
          const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
          total += buf.length
          if (total > MAX_BODY_BYTES) { tooBig = true; break }
          chunks.push(buf)
        }
        if (tooBig) {
          sendJson(res, 413, { ok: false, code: 'PAYLOAD_TOO_LARGE', message: '请求内容过大' })
          try { req.resume() } catch { /* ignore */ }
          return
        }
        body = Buffer.concat(chunks)
      }
      const request = {
        method,
        url,
        headers,
        async text() { return body.toString('utf8') },
      }
      const response = await resource(request)
      const outHeaders = {}
      if (response.headers && typeof response.headers.forEach === 'function') {
        response.headers.forEach((value, key) => { outHeaders[key] = value })
      }
      res.writeHead(response.status, outHeaders)
      const bytes = Buffer.from(await response.arrayBuffer())
      res.end(bytes)
    } catch {
      try {
        if (!res.headersSent) sendJson(res, 500, { ok: false, code: 'INTERNAL_ERROR', message: '操作失败，请稍后重试' })
        else res.end()
      } catch { /* socket already gone */ }
    }
  }
}
