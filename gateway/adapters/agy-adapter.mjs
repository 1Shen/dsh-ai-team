import { spawn as start, execFile } from 'node:child_process'
import { createInterface } from 'node:readline'
import { normalize } from '../normalize.mjs'
import { session } from '../db.mjs'
import { agyProbeOptions, isQuotaExhaustedError } from '../cooldown.mjs'

const DEFAULT_MODEL = 'gemini-4-neon-high'
const MAX_MESSAGE_CHARS = 30000
const TOO_LONG_ERROR = '消息过长，请拆段发送或放到文件里'

function killProcessTree(proc) {
  if (!proc) return
  try { proc.kill() } catch { /* already gone */ }
  if (process.platform !== 'win32') return
  // Node ChildProcess (real spawn) exposes spawnfile; test doubles do not.
  if (typeof proc.spawnfile !== 'string' || !proc.pid) return
  try { execFile('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { windowsHide: true }, () => {}) } catch { /* ignore */ }
}

export function createGeminiAdapter({ db, spawn = start, fullAccess = true, bin = agyProbeOptions().bin, transport = process.env.TEAM_GATEWAY_AGY_TRANSPORT, emit = () => {}, handshakeMs = 15000 } = {}) {
  const permissionArgs = fullAccess ? ['--dangerously-skip-permissions'] : []
  const pool = new Map(), active = new Map()
  // Default to the battle-tested agy stream-json CLI; ACP is opt-in only.
  let fallback = transport !== 'acp'
  function launch(args, cwd, { stdin = 'pipe' } = {}) {
    const child = spawn(bin, args, { cwd, windowsHide: true, stdio: [stdin === 'ignore' ? 'ignore' : 'pipe', 'pipe', 'pipe'] })
    if (child.stdin?.on) child.stdin.on('error', () => {})
    return child
  }
  function connect(key, cwd) {
    const proc = launch(['acp', '--stdio', ...permissionArgs], cwd)
    const pending = new Map()
    let seq = 0
    const send = obj => proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...obj }) + '\n')
    const client = { proc, send, rpc(method, params, timeout = handshakeMs) {
      return new Promise((resolve, reject) => {
        const id = ++seq
        const timer = timeout && setTimeout(() => { pending.delete(id); reject(Error('ACP timeout')) }, timeout)
        pending.set(id, msg => {
          clearTimeout(timer)
          if (msg.error) reject(Object.assign(Error('ACP request failed'), { code: msg.error.code, quotaExhausted: isQuotaExhaustedError(msg.error) }))
          else resolve(msg.result)
        })
        send({ id, method, params })
      })
    } }
    pool.set(key, client)
    const close = () => {
      if (pool.get(key) === client) pool.delete(key)
      clearTimeout(client.idle)
      for (const cb of pending.values()) cb({ error: {} })
      pending.clear()
    }
    proc.once('error', close)
    proc.once('close', close)
    createInterface({ input: proc.stdout }).on('line', line => {
      let msg
      try { msg = JSON.parse(line) } catch { return }
      if (msg.method === 'session/update') client.update?.(msg)
      else if (msg.method && msg.id != null) send({ id: msg.id, error: { code: -32601, message: 'Unsupported' } })
      else { pending.get(msg.id)?.(msg); pending.delete(msg.id) }
    })
    return client
  }
  async function call({ images, callerKey, cwd, prompt, model, effort, signal, timeoutMs, prefix = '', reloadPrefix, onEvent, roomId }) {
    if (active.has(callerKey)) throw Object.assign(Error('Gemini busy'), { code: 'GEMINI_BUSY' })
    const key = cwd + '\0' + callerKey
    const row = db?.prepare('SELECT * FROM sessions WHERE key=?').get(callerKey)
    const tools = []
    let thinkingText = ''
    let id = row?.external_session_id, injected = row?.prefix_injected, text = '', finalResponse = '', usage, client, proc
    let exhausted = false
    const abort = new AbortController()
    abort.started = Date.now()
    active.set(callerKey, abort)
    const cancel = () => abort.abort()
    signal?.addEventListener('abort', cancel)
    const timer = timeoutMs > 0 && setTimeout(cancel, timeoutMs)
    if (images?.length) prompt += '\n\n[附带本地图片，请直接用 read_file 读取并结合内容回答]\n- ' + images.join('\n- ')
    const input = () => !injected && prefix ? prefix + '\n\n' + prompt : prompt
    const update = raw => {
      id = raw.init?.conversation_id || raw.result?.conversation_id || raw.conversation_id || raw.conversationId || id
      usage = raw.result?.usage || raw.usage || usage
      exhausted ||= isQuotaExhaustedError(raw.error || raw.result?.error || '')
      if (typeof raw.result?.response === 'string' && raw.result.response) finalResponse = raw.result.response
      if (raw.result?.response && !text) raw = { type: 'text', text: raw.result.response }
      if (raw.step_update) {
        const s = raw.step_update
        if (s.step_type === 'tool') {
          const ti = s.tool_info && typeof s.tool_info === 'object' ? s.tool_info : {}
          const params = ti.parameters && typeof ti.parameters === 'object' ? ti.parameters : null
          const name = (params && typeof params.ToolName === 'string' && params.ToolName)
            || (typeof ti.name === 'string' && ti.name) || (typeof s.tool_name === 'string' && s.tool_name) || 'tool'
          const rawOut = ti.output
          const summary = typeof rawOut === 'string' ? rawOut.slice(0, 512)
            : (rawOut !== undefined && rawOut !== null ? (() => { try { return JSON.stringify(rawOut).slice(0, 512) } catch { return String(rawOut).slice(0, 512) } })() : '')
          raw = { type: s.state === 'ACTIVE' ? 'tool_call' : 'tool_result',
            callId: String(s.step_index), name, ok: s.state === 'DONE', summary }
        }
        else raw = { ...s, type: s.step_type === 'agent_response' ? 'text' : s.step_type, text: s.text_delta }
      }
      for (const event of normalize(raw, 'gemini')) {
        if (event.type === 'thought_delta') thinkingText += event.text
        if (event.type.startsWith('tool_')) tools.push(event)
        if (event.type === 'text_delta') text += event.text
        if (event.type !== 'done') { emit({ ...event, channelId: callerKey, roomId }); onEvent?.(event) }
      }
    }
    abort.signal.onabort = () => {
      if (proc) killProcessTree(proc)
      else if (client) {
        client.send({ method: 'session/cancel', params: { sessionId: id } })
        setTimeout(() => { if (active.get(callerKey) === abort) killProcessTree(client.proc) }, 2000).unref()
      }
    }
    try {
      signal?.throwIfAborted()
      const promptText = input()
      if (promptText.length > MAX_MESSAGE_CHARS) {
        throw Object.assign(Error(TOO_LONG_ERROR), { code: 'TOO_LONG', status: 413 })
      }
      if (!fallback) {
        try {
          client = pool.get(key) || connect(key, cwd)
          clearTimeout(client.idle)
          client.update = update
          if (!client.id) {
            await client.rpc('initialize', { protocolVersion: 1, clientCapabilities: {} })
            const options = { cwd, model, effort, mcpServers: [] }
            if (id) try { await client.rpc('session/load', { ...options, sessionId: id }) }
            catch (err) { if (err.quotaExhausted) throw err; id = null; if (injected && reloadPrefix) prefix = reloadPrefix(); injected = false; db?.prepare('UPDATE sessions SET prefix_injected=0,external_session_id=? WHERE key=?').run('', callerKey) }
            if (!id) id = (await client.rpc('session/new', options)).sessionId
            if (!id) throw Error('missing ACP session')
            client.id = id
          }
          id = client.id
        } catch (err) {
          killProcessTree(client?.proc)
          if (err.quotaExhausted) throw err
          fallback = true
          console.warn('ACP unavailable; using stream-json')
        }
        if (!fallback) {
          abort.signal.throwIfAborted()
          try {
            const result = await client.rpc('session/prompt', { sessionId: id, prompt: [{ type: 'text', text: promptText }] }, 0)
            usage = result?.usage
            client.idle = setTimeout(() => killProcessTree(client.proc), 900000)
            client.idle.unref()
          } catch (err) {
            if (err.quotaExhausted || text || ![-32601, -32602].includes(err.code)) throw err
            killProcessTree(client.proc)
            fallback = true
            console.warn('ACP incompatible; using stream-json')
          }
        }
      }
      if (fallback && !text) {
        abort.signal.throwIfAborted()
        const args = ['--output-format', 'stream-json', ...permissionArgs]
        const useModel = model || (['low','medium','high'].includes(effort) ? 'gemini-4-neon-' + effort : DEFAULT_MODEL)
        if (useModel) args.push('--model', useModel)
        if (id) args.push('--conversation', id)
        args.push('--print=' + promptText)
        proc = launch(args, cwd, { stdin: 'ignore' })
        await new Promise((resolve, reject) => {
          let settled = false
          const done = (fn, value) => { if (!settled) { settled = true; fn(value) } }
          proc.once('error', err => done(reject, Object.assign(Error(err?.message || 'agy spawn failed'), {
            code: /too long|ENAMETOOLONG|E2BIG|206/i.test(String(err?.message || err?.code || '')) ? 'TOO_LONG' : 'SPAWN_FAILED',
          })))
          let stderrTail = ''
          proc.stderr?.on('data', chunk => {
            const s = String(chunk)
            stderrTail = (stderrTail + s).slice(-2000)
            exhausted ||= isQuotaExhaustedError(s)
          })
          proc.once('close', code => {
            if (exhausted && (code !== 0 || !(finalResponse || text))) return done(reject, Object.assign(Error('Gemini quota'), { status: 429, quotaExhausted: true }))
            if (code === 0) return done(resolve)
            done(reject, Object.assign(Error('agy exit ' + code + (stderrTail ? ': ' + stderrTail.trim().slice(0, 300) : '')), { code: 'AGY_FAILED' }))
          })
          createInterface({ input: proc.stdout }).on('line', line => {
            try { const msg = JSON.parse(line); exhausted ||= isQuotaExhaustedError(msg.error || msg.result?.error || ''); update(msg) } catch { /* ignore non-JSON line */ }
          })
        })
      }
      abort.signal.throwIfAborted()
      const output = finalResponse || text
      if (!output.trim()) throw Error('Gemini returned no text')
      if (db) session(db, callerKey, 'gemini', callerKey, id, { model: model || DEFAULT_MODEL, effort, usage, cwd }, Boolean(id))
      emit({ type: 'done', memberId: 'gemini', roomId, channelId: callerKey, usage })
      return { text: output, sessionId: id, usage, thinkingText, toolEvents: tools }
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort', cancel)
      active.delete(callerKey)
    }
  }
  return { call, reset(key) {
    for (const [id, c] of pool) if (id.endsWith('\0' + key)) { killProcessTree(c.proc); pool.delete(id) }
    db?.prepare('DELETE FROM sessions WHERE key=?').run(key)
  }, isAvailable: () => true, cancel(key, { sinceMs = 0 } = {}) {
    const task = active.get(key)
    if (!task || task.started < sinceMs) return { flagged: false, foreign: true }
    task.abort()
    return { flagged: true }
  }, dispose() {
    for (const a of active.values()) a.abort()
    for (const c of pool.values()) killProcessTree(c.proc)
  } }
}
