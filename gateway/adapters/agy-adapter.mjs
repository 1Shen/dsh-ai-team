import { killProcessTree, runMemoryCli } from './memory-cli.mjs'
import { tmpdir } from 'node:os'
import { spawn as start } from 'node:child_process'
import { createInterface } from 'node:readline'
import { normalize } from '../normalize.mjs'
import { session } from '../db.mjs'
import { agyProbeOptions, isQuotaExhaustedError } from '../cooldown.mjs'

const DEFAULT_MODEL = 'gemini-4-neon-high'
const MAX_MESSAGE_CHARS = 30000
const TOO_LONG_ERROR = '消息过长，请拆段发送或放到文件里'
export const DEFAULT_GEMINI_AUTO_COMPACT_TOKENS = 200000
export const DEFAULT_GEMINI_COMPACT_MODEL = 'gemini-4-neon-medium'

export function resolveAutoCompactOverride(env = process.env) {
  const direct = env?.AGY_CLI_AUTO_COMPACT_OVERRIDE
  if (typeof direct === 'string' && direct.trim()) return direct.trim()
  const configured = env?.TEAM_GEMINI_AUTO_COMPACT_TOKENS
  if (typeof configured === 'string' && configured.trim()) return configured.trim()
  return String(DEFAULT_GEMINI_AUTO_COMPACT_TOKENS)
}

export function classifyAgyError(detail, code) {
  const text = String(detail || '')
  if (/stream idle timeout|context deadline exceeded/i.test(text)) {
    return { code: 'GEMINI_TIMEOUT', userMessage: 'Gemini 响应超时（上下文可能过长），建议先压缩上下文后重试。' }
  }
  if (/wsasend|forcibly closed|TLS handshake|ECONNRESET|proxy/i.test(text)) {
    return { code: 'GEMINI_NETWORK', userMessage: 'Gemini 网络或代理连接中断，请稍后重试。' }
  }
  if (/maxMessageTokens/i.test(text)) {
    return { code: 'GEMINI_COMPACT_THRESHOLD', userMessage: 'Gemini 上下文压缩阈值设置过低。' }
  }
  return { code: 'AGY_FAILED', userMessage: 'Gemini 调用失败（退出码 ' + code + '），请稍后重试。' }
}

export function createGeminiAdapter({ db, spawn = start, fullAccess = true, bin = agyProbeOptions().bin, transport = process.env.TEAM_GATEWAY_AGY_TRANSPORT, emit = () => {}, handshakeMs = 15000 } = {}) {
  const permissionArgs = fullAccess ? ['--dangerously-skip-permissions'] : []
  const pool = new Map(), active = new Map()
  // Default to the battle-tested agy stream-json CLI; ACP is opt-in only.
  let fallback = transport !== 'acp'
  function launch(args, cwd, { stdin = 'pipe', env } = {}) {
    const child = spawn(bin, args, {
      cwd, windowsHide: true,
      stdio: [stdin === 'ignore' ? 'ignore' : 'pipe', 'pipe', 'pipe'],
      env: { ...process.env, TEAM_MEMORY_MEMBER: 'gemini', AGY_CLI_AUTO_COMPACT_OVERRIDE: resolveAutoCompactOverride(), ...(env || {}) },
    })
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
    if (active.has(callerKey)) throw Object.assign(Error('Gemini busy'), { code: 'GEMINI_BUSY', status: 409 })
    const key = cwd + '\0' + callerKey
    const row = db?.prepare('SELECT * FROM sessions WHERE key=?').get(callerKey)
    const tools = []
    let thinkingText = ''
    let id = row?.external_session_id, injected = row?.prefix_injected, text = '', finalResponse = '', usage, client, proc
    let exhausted = false
    let contextTokens = null, resultError = '', compacted = false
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
      const rawError = raw.result?.error || raw.error || ''
      if (typeof rawError === 'string' && rawError) resultError = rawError
      if (raw.result?.status === 'ERROR' && !resultError) resultError = 'result status ERROR'
      exhausted ||= isQuotaExhaustedError(rawError)
      if (typeof raw.result?.response === 'string' && raw.result.response) finalResponse = raw.result.response
      if (raw.result?.response && !text) raw = { type: 'text', text: raw.result.response }
      if (raw.step_update) {
        const s = raw.step_update
        const u = s.usage && typeof s.usage === 'object' ? s.usage : null
        if (s.step_type === 'checkpoint') {
          compacted = true
          if (s.state === 'DONE') {
            contextTokens = Math.max(15000, Number(u?.output_tokens || 0) + 15000)
          }
          const ev = { type: 'progress', memberId: 'gemini', text: s.state === 'DONE' ? 'Gemini 上下文已压缩' : '正在压缩 Gemini 上下文…', compacted: true }
          if (contextTokens !== null) ev.contextTokens = contextTokens
          emit({ ...ev, channelId: callerKey, roomId })
          onEvent?.(ev)
          return
        }
        if (u && (u.input_tokens !== undefined || u.cache_read_tokens !== undefined)) {
          contextTokens = Number(u.input_tokens || 0) + Number(u.cache_read_tokens || 0)
        }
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
        model ||= ['low','medium','high'].includes(effort) ? 'gemini-4-neon-' + effort : DEFAULT_MODEL
        args.push('--model', model)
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
            const cls = classifyAgyError([resultError, stderrTail].filter(Boolean).join('\n'), code)
            done(reject, Object.assign(Error(cls.userMessage), { code: cls.code, userMessage: cls.userMessage, exitCode: code }))
          })
          createInterface({ input: proc.stdout }).on('line', line => {
            try { const msg = JSON.parse(line); exhausted ||= isQuotaExhaustedError(msg.error || msg.result?.error || ''); update(msg) } catch { /* ignore non-JSON line */ }
          })
        })
      }
      abort.signal.throwIfAborted()
      const output = finalResponse || text
      if (!output.trim()) {
        if (resultError) {
          const cls = classifyAgyError(resultError)
          throw Object.assign(Error(cls.userMessage), { code: cls.code, userMessage: cls.userMessage })
        }
        throw Error('Gemini returned no text')
      }
      if (contextTokens === null && !compacted && tools.length === 0 && usage && typeof usage === 'object') {
        const fallbackTokens = Number(usage.input_tokens || 0) + Number(usage.cache_read_tokens || 0)
        if (Number.isFinite(fallbackTokens) && fallbackTokens > 0) contextTokens = fallbackTokens
      }
      const storedUsage = contextTokens === null
        ? usage
        : { ...(usage && typeof usage === 'object' ? usage : {}), context_tokens: contextTokens }
      if (db) session(db, callerKey, 'gemini', callerKey, id, { model: model || DEFAULT_MODEL, effort, usage: storedUsage, cwd }, Boolean(id))
      emit({ type: 'done', memberId: 'gemini', roomId, channelId: callerKey, usage })
      return { text: output, sessionId: id, usage, thinkingText, toolEvents: tools, contextTokens, compacted }
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort', cancel)
      active.delete(callerKey)
    }
  }
  async function compact({ callerKey, cwd, conversationId, model, focus, signal, timeoutMs = 300000, onEvent } = {}) {
    if (active.has(callerKey)) throw Object.assign(Error('Gemini busy'), { code: 'GEMINI_BUSY', status: 409 })
    const row = db?.prepare('SELECT * FROM sessions WHERE key=?').get(callerKey)
    const id = conversationId || row?.external_session_id
    if (!id) throw Object.assign(Error('当前还没有可压缩的 Gemini 会话。'), { code: 'NO_GEMINI_SESSION', status: 409 })
    const compactModel = model || DEFAULT_GEMINI_COMPACT_MODEL
    const focusText = typeof focus === 'string'
      ? focus.replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200)
      : ''
    const compactPrompt = '/compact' + (focusText ? ' ' + focusText : '')
    const abort = new AbortController()
    abort.started = Date.now()
    active.set(callerKey, abort)
    const cancel = () => abort.abort()
    signal?.addEventListener('abort', cancel)
    let timedOut = false
    const timer = timeoutMs > 0 && setTimeout(() => { timedOut = true; abort.abort() }, timeoutMs)
    let proc
    let stderrTail = ''
    let exhausted = false
    let checkpointDone = false, resultStatus = '', resultError = '', usage
    let beforeTokens = null, afterTokens = null
    const compactedAt = new Date().toISOString()
    const progress = text => { try { onEvent?.({ type: 'progress', text }) } catch { /* ignore listener errors */ } }
    abort.signal.onabort = () => { if (proc) killProcessTree(proc) }
    try {
      signal?.throwIfAborted()
      const args = ['--output-format', 'stream-json', ...permissionArgs, '--model', compactModel, '--conversation', id, '--print=' + compactPrompt]
      proc = launch(args, cwd, { stdin: 'ignore' })
      progress('正在压缩 Gemini 上下文…')
      const exitCode = await new Promise((resolve, reject) => {
        let settled = false
        const done = (fn, value) => { if (!settled) { settled = true; fn(value) } }
        proc.once('error', err => done(reject, Object.assign(Error(err?.message || 'agy spawn failed'), {
          code: /too long|ENAMETOOLONG|E2BIG|206/i.test(String(err?.message || err?.code || '')) ? 'TOO_LONG' : 'SPAWN_FAILED',
        })))
        proc.stderr?.on('data', chunk => {
          const s = String(chunk)
          stderrTail = (stderrTail + s).slice(-2000)
          exhausted ||= isQuotaExhaustedError(s)
        })
        proc.once('close', code => done(resolve, code))
        createInterface({ input: proc.stdout }).on('line', line => {
          let raw
          try { raw = JSON.parse(line) } catch { return }
          usage = raw.result?.usage || raw.usage || usage
          const err = raw.result?.error || raw.error || ''
          if (typeof err === 'string' && err) resultError = err
          if (raw.result?.status) resultStatus = raw.result.status
          exhausted ||= isQuotaExhaustedError(err)
          const s = raw.step_update
          if (s && s.step_type === 'checkpoint') {
            const u = s.usage && typeof s.usage === 'object' ? s.usage : null
            if (u) beforeTokens = Number(u.input_tokens || 0) + Number(u.cache_read_tokens || 0)
            if (s.state === 'DONE') {
              checkpointDone = true
              afterTokens = Math.max(15000, Number(u?.output_tokens || 0) + 15000)
              progress('Gemini 上下文已压缩')
            }
          }
        })
      })
      if (signal?.aborted) {
        const err = Error('已取消。')
        err.name = 'AbortError'
        throw err
      }
      if (timedOut) {
        throw Object.assign(Error('Gemini 上下文压缩超时，请稍后重试。'), {
          code: 'GEMINI_TIMEOUT', userMessage: 'Gemini 上下文压缩超时，请稍后重试。',
        })
      }
      if (exhausted) throw Object.assign(Error('Gemini quota'), { status: 429, quotaExhausted: true })
      const ok = exitCode === 0 && (checkpointDone || resultStatus === 'SUCCESS')
      if (!ok) {
        const cls = classifyAgyError([resultError, stderrTail].filter(Boolean).join('\n'), exitCode)
        throw Object.assign(Error(cls.userMessage), { code: cls.code, userMessage: cls.userMessage, exitCode })
      }
      if (db && callerKey) {
        const existing = db.prepare('SELECT * FROM sessions WHERE key=?').get(callerKey)
        let prevUsage = {}
        try { prevUsage = JSON.parse(existing?.usage_json || '{}') } catch { prevUsage = {} }
        const baseUsage = Object.keys(prevUsage).length
          ? prevUsage
          : (usage && typeof usage === 'object' ? usage : {})
        const nextUsage = { ...baseUsage, compacted_at: compactedAt }
        if (checkpointDone) nextUsage.context_tokens = afterTokens
        session(db, callerKey, 'gemini', callerKey, id, {
          model: existing?.model || compactModel,
          effort: existing?.effort || '',
          sandbox: existing?.sandbox || '',
          cwd: existing?.cwd || cwd || '',
          usage: nextUsage,
        }, Boolean(existing?.prefix_injected ?? id))
      }
      return {
        ok: true, sessionId: id, beforeTokens, afterTokens, usage, compactedAt,
        compacted: checkpointDone, model: compactModel,
      }
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort', cancel)
      if (active.get(callerKey) === abort) active.delete(callerKey)
    }
  }
  function distill({ system, input, signal, timeoutMs }) {
    const prompt = (system + '\n\n' + input).slice(0, 12000)
    const args = ['--output-format', 'stream-json', '--disable-slash-commands', '--sandbox', '--mode', 'plan',
      '--model', DEFAULT_GEMINI_COMPACT_MODEL, '--effort', 'low', '--print=' + prompt]
    let text = '', finalResponse = ''
    return runMemoryCli({ signal, timeoutMs,
      start: () => launch(args, tmpdir(), { stdin: 'ignore', env: { TEAM_MEMORY_MEMBER: 'disabled' } }),
      receive(raw) {
        if (typeof raw.result?.response === 'string') finalResponse = raw.result.response
        if (raw.step_update?.step_type === 'agent_response') text += raw.step_update.text_delta || ''
        else for (const e of normalize(raw, 'gemini')) if (e.type === 'text_delta') text += e.text
      },
      result: () => finalResponse || text,
    })
  }

  return { call, compact, distill, reset(key) {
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
