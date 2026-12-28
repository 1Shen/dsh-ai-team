import { isPlainObject, jsonResponse, fail, errorToResponse } from './codex-state.mjs'
import { checkRequest, MAX_BODY_BYTES, ROUTE_PREFIX, SESSION_ID_RE } from './routes-dm.mjs'

/**
 * Fetch-style resource for `/agy-panel/api/codex/*`.
 *
 *   GET  /api/codex/snapshot?dsh_session_id=S
 *   GET  /api/codex/models?refresh=1
 *   GET  /api/codex/quota?refresh=1
 *   POST /api/codex/send   { dsh_session_id, text, model?, effort?, sandbox? }
 *   POST /api/codex/cancel { dsh_session_id }
 *   POST /api/codex/reset  { dsh_session_id }
 *
 * Every request goes through the shared loopback/Origin/CSRF `checkRequest`
 * guard and the 1 MiB body cap. Errors are always { ok:false, code, message }.
 */
export function createCodexPanelResource({ host, server } = {}) {
  if (!host || typeof host.snapshot !== 'function') {
    throw new Error('createCodexPanelResource requires a codex panel host')
  }
  const GET_PATHS = new Set(['/api/codex/snapshot', '/api/codex/models', '/api/codex/quota'])
  const POST_PATHS = new Set(['/api/codex/send', '/api/codex/cancel', '/api/codex/reset', '/api/codex/prefs'])

  async function handleGet(sub, url) {
    if (sub === '/api/codex/snapshot') {
      const sid = url.searchParams.get('dsh_session_id') || ''
      if (!sid || !SESSION_ID_RE.test(sid)) return fail(400, 'INVALID_SESSION', '会话标识不合法')
      return jsonResponse(await host.snapshot(sid), 200)
    }
    if (sub === '/api/codex/models') {
      const forceRefresh = url.searchParams.get('refresh') === '1'
      return jsonResponse(await host.models({ forceRefresh }), 200)
    }
    if (sub === '/api/codex/quota') {
      const refresh = url.searchParams.get('refresh') === '1'
      return jsonResponse(await host.quota({ refresh }), 200)
    }
    return fail(404, 'NOT_FOUND', '接口不存在')
  }

  return async function codexResource(request) {
    const port = typeof server?.getPort === 'function' ? server.getPort() : undefined
    const protocol = typeof server?.getProtocol === 'function' ? server.getProtocol() : 'http:'
    const method = String((request && request.method) || 'GET').toUpperCase()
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
      if (POST_PATHS.has(sub)) return fail(405, 'METHOD_NOT_ALLOWED', '方法不允许')
      if (!GET_PATHS.has(sub)) return fail(404, 'NOT_FOUND', '接口不存在')
      try {
        return await handleGet(sub, url)
      } catch (err) {
        return errorToResponse(err)
      }
    }

    if (GET_PATHS.has(sub)) return fail(405, 'METHOD_NOT_ALLOWED', '方法不允许')
    if (!POST_PATHS.has(sub)) return fail(404, 'NOT_FOUND', '接口不存在')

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
      if (sub === '/api/codex/send') {
        const res = await host.send({
          dsh_session_id: body.dsh_session_id,
          text: body.text,
          attachments: body.attachments,
          model: body.model,
          effort: body.effort,
          sandbox: body.sandbox,
        })
        return jsonResponse(res, 200)
      }
      if (sub === '/api/codex/cancel') {
        return jsonResponse(await host.cancel({ dsh_session_id: body.dsh_session_id }), 200)
      }
      if (sub === '/api/codex/reset') {
        return jsonResponse(await host.reset({ dsh_session_id: body.dsh_session_id }), 200)
      }
      if (sub === '/api/codex/prefs') {
        if (typeof host.updatePrefs !== 'function') return fail(503, 'CODEX_UNAVAILABLE', '服务暂不可用')
        return jsonResponse(await host.updatePrefs({
          dsh_session_id: body.dsh_session_id,
          sandbox: body.sandbox,
          model: body.model,
          effort: body.effort,
          reset_on_sandbox_change: body.reset_on_sandbox_change,
        }), 200)
      }
    } catch (err) {
      return errorToResponse(err)
    }
    return fail(404, 'NOT_FOUND', '接口不存在')
  }
}
