import { execFile } from 'node:child_process'
import { createInterface } from 'node:readline'
import { isQuotaExhaustedError } from '../cooldown.mjs'

export function killProcessTree(proc) {
  if (!proc) return
  try { proc.kill() } catch { /* already gone */ }
  if (process.platform !== 'win32') return
  // Node ChildProcess (real spawn) exposes spawnfile; test doubles do not.
  if (typeof proc.spawnfile !== 'string' || !proc.pid) return
  try { execFile('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { windowsHide: true }, () => {}) } catch { /* ignore */ }
}

// One transient JSONL call. Never forward raw output or errors into a conversation.
export function runMemoryCli({ start, signal, timeoutMs = 60000, stdin, receive, result }) {
  return new Promise((resolve, reject) => {
    signal?.throwIfAborted()
    const proc = start()
    let settled = false, quota = false, bytes = 0
    const stop = () => finish(Error(signal?.aborted ? 'cancelled' : 'timeout'), true)
    const timer = setTimeout(stop, timeoutMs)
    function finish(error, kill = false) {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal?.removeEventListener('abort', stop)
      if (kill) killProcessTree(proc)
      if (quota) return reject(Object.assign(Error('quota'), { quotaExhausted: true, status: 429 }))
      if (error) return reject(error)
      const text = result()
      if (!text?.trim()) return reject(Error('missing response'))
      resolve(text)
    }
    proc.once('error', () => finish(Error('CLI unavailable')))
    proc.stderr?.on('data', chunk => { quota ||= isQuotaExhaustedError(String(chunk)) })
    proc.stdout.on('data', chunk => { if ((bytes += chunk.length) > 2000000) finish(Error('oversize'), true) })
    createInterface({ input: proc.stdout }).on('line', line => {
      if (settled) return
      let raw
      try { raw = JSON.parse(line) } catch { return }
      const error = raw?.error || raw?.result?.error || (raw?.type === 'error' && raw.message)
      quota ||= isQuotaExhaustedError(error)
      if (error || raw?.result?.status === 'ERROR' || raw?.type === 'turn.failed' ||
          raw?.step_update?.step_type === 'tool' || ['command_execution','mcp_tool_call','file_change'].includes(raw?.item?.type))
        return finish(Error('distill failed'), true)
      try { receive(raw) } catch { finish(Error('invalid stream'), true) }
    })
    proc.once('close', code => finish(code === 0 ? null : Error('distill failed')))
    signal?.addEventListener('abort', stop, { once: true })
    if (signal?.aborted) return stop()
    if (stdin !== undefined) {
      proc.stdin.on('error', () => finish(Error('stdin failed'), true))
      proc.stdin.end(stdin)
    }
  })
}
