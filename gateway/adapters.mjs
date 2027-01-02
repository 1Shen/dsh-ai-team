export * from './dsh-events.mjs'
import { makeError, sleepAbortable } from './dsh-events.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { isQuotaExhaustedError } from './cooldown.mjs'
import { distillCodex, startCodexJob as realStartCodexJob, waitCodexJob as realWaitCodexJob, cancelCodexJob as realCancelCodexJob } from './adapters/codex-adapter.mjs'
export * from './dsh-host.mjs'
export { createGeminiAdapter } from './adapters/agy-adapter.mjs'
const CODEX_TERMINAL_STATUSES = new Set(['completed', 'failed', 'cancelled'])
const CODEX_NOT_LOGGED_IN_RE = /not logged in|login|unauthor/i
const CODEX_UNLIMITED_JOB_SECONDS = 86_400 // job-side ceiling; adapter waits without deadline when timeoutMs===null
const CODEX_BUSY_MESSAGE = 'ChatGPT 上一轮还没结束，请稍后再试。'
const CODEX_NOT_LOGGED_IN_MESSAGE = 'Codex 渠道尚未登录，请在终端运行 codex login 完成 ChatGPT 授权。'
const CODEX_EMPTY_MESSAGE = 'ChatGPT 未返回文字答复。'
const CODEX_FAILED_MESSAGE = '经 Codex 渠道调用 ChatGPT 失败，请稍后重试。'
const CODEX_TIMEOUT_MESSAGE = 'ChatGPT 响应超时。'
const CODEX_ABORT_MESSAGE = '已取消。'

function normalizeCodexCallerKey(callerKey) {
  return typeof callerKey === 'string' && callerKey.trim() ? callerKey.trim() : '__codex_default__'
}

function codexAbortError() {
  return makeError('ABORTED', CODEX_ABORT_MESSAGE, 'AbortError')
}

function codexTimeoutError() {
  return makeError('TIMEOUT', CODEX_TIMEOUT_MESSAGE, 'TimeoutError')
}

/**
 * @param {object} [options]
 * @param {typeof realStartCodexJob} [options.startCodexJob]
 * @param {typeof realWaitCodexJob} [options.waitCodexJob]
 * @param {typeof realCancelCodexJob} [options.cancelCodexJob]
 * @param {() => Promise<{logged_in?: boolean}>} [options.getStatus] optional status hint for isAvailable()
 * @param {() => boolean} [options.isAvailable] optional synchronous availability override
 * @returns {{ isAvailable: () => boolean, call: (args: object) => Promise<object>, cancel: (callerKey: string) => Promise<{cancelled: boolean, jobId: string|null}> }}
 */
export function createCodexAdapter(options = {}) {
  const startJob = typeof options.startCodexJob === 'function' ? options.startCodexJob : realStartCodexJob
  const waitJob = typeof options.waitCodexJob === 'function' ? options.waitCodexJob : realWaitCodexJob
  const cancelJob = typeof options.cancelCodexJob === 'function' ? options.cancelCodexJob : realCancelCodexJob
  const injectedStatus = typeof options.getStatus === 'function' ? options.getStatus : null
  const nowFn = typeof options.now === 'function' ? options.now : Date.now

  /** callerKey -> { jobId: string|null, cancelRequested: boolean } */
  const active = new Map()

  let loggedInHint = null
  let statusProbeStarted = false
  function maybeProbeStatus() {
    if (!injectedStatus || statusProbeStarted) return
    statusProbeStarted = true
    try {
      Promise.resolve(injectedStatus()).then((st) => {
        if (st && typeof st.logged_in === 'boolean') loggedInHint = st.logged_in
      }, () => { /* unknown: keep treating the adapter as available */ })
    } catch { /* unknown */ }
  }

  function isAvailable() {
    if (typeof options.isAvailable === 'function') {
      try { return Boolean(options.isAvailable()) } catch { return false }
    }
    maybeProbeStatus()
    return loggedInHint !== false
  }

  async function waitWithSignal(jobId, sliceSeconds, signal) {
    if (!signal) return await waitJob(jobId, sliceSeconds)
    if (signal.aborted) throw codexAbortError()
    let onAbort = null
    const abortPromise = new Promise((_, reject) => {
      onAbort = () => reject(codexAbortError())
      signal.addEventListener('abort', onAbort, { once: true })
    })
    let waitPromise
    try {
      waitPromise = Promise.resolve(waitJob(jobId, sliceSeconds))
    } catch (err) {
      try { signal.removeEventListener('abort', onAbort) } catch { /* ignore */ }
      throw err
    }
    waitPromise.catch(() => {})
    try {
      return await Promise.race([waitPromise, abortPromise])
    } finally {
      try { signal.removeEventListener('abort', onAbort) } catch { /* ignore */ }
    }
  }

  async function call({
    callerKey,
    onJobId,
    onEvent,
    cwd,
    prompt, images,
    model = null,
    effort = null,
    sandbox = 'danger-full-access',
    sessionId = null,
    signal,
    timeoutMs = 600_000,
  } = {}) {
    if (typeof cwd !== 'string' || !cwd || !path.isAbsolute(cwd)) {
      throw makeError('INVALID_CWD', '群聊工作目录不可用。')
    }
    try {
      if (!fs.statSync(cwd).isDirectory()) throw new Error('not a directory')
    } catch {
      throw makeError('INVALID_CWD', '群聊工作目录不可用。')
    }
    if (signal?.aborted) throw codexAbortError()

    const key = normalizeCodexCallerKey(callerKey)
    if (active.has(key)) throw makeError('CODEX_BUSY', CODEX_BUSY_MESSAGE)
    const entry = { jobId: null, cancelRequested: false }
    active.set(key, entry)

    try {
      const unlimited = timeoutMs === null
      const effectiveTimeoutMs = unlimited ? CODEX_UNLIMITED_JOB_SECONDS * 1000 : (Number(timeoutMs) || 600_000)
      const timeoutSeconds = Math.max(1, Math.ceil((timeoutMs === null ? CODEX_UNLIMITED_JOB_SECONDS * 1000 : Number(timeoutMs) || 600_000) / 1000))
      const started = await startJob({
        onEvent:event=>{options.onEvent?.(callerKey,event);onEvent?.(event)},
        images, prompt: String(prompt ?? ''),
        cwd,
        session_id: sessionId || null,
        model: model || null,
        effort: effort || null,
        sandbox,
        timeout_seconds: timeoutSeconds,
        wait_seconds: 0,
      })
      let res = started && typeof started === 'object' ? started : null
      const jobId = res && typeof res.job_id === 'string' && res.job_id ? res.job_id : ''
      entry.jobId = jobId || null
      if (jobId && onJobId) onJobId(jobId)

      if (jobId && entry.cancelRequested) {
        try { await cancelJob(jobId) } catch { /* ignore */ }
        throw codexAbortError()
      }

      if (!(res && CODEX_TERMINAL_STATUSES.has(res.status))) {
        if (!jobId) throw makeError('CODEX_FAILED', CODEX_FAILED_MESSAGE)
        const deadline = unlimited ? null : nowFn() + effectiveTimeoutMs
        for (;;) {
          if (signal?.aborted) throw codexAbortError()
          let slice = 600
          if (deadline !== null) {
            const remainMs = deadline - nowFn()
            if (remainMs <= 0) throw codexTimeoutError()
            slice = Math.min(600, remainMs / 1000)
          }
          const waitStartedAt = nowFn()
          res = await waitWithSignal(jobId, slice, signal)
          if (signal?.aborted) throw codexAbortError()
          if (res && CODEX_TERMINAL_STATUSES.has(res.status)) break
          const waited = nowFn() - waitStartedAt
          if (waited < 5) {
            let sleepMs = 10
            if (deadline !== null) sleepMs = Math.max(1, Math.min(10, deadline - nowFn()))
            await sleepAbortable(sleepMs, signal)
          }
        }
      }

      if (signal?.aborted) throw codexAbortError()
      const rawError = res && typeof res.error === 'string' ? res.error : ''
      const finalText = res && typeof res.final_text === 'string' ? res.final_text : ''
      if (res?.status !== 'completed' && res?.status !== 'cancelled' && isQuotaExhaustedError(rawError)) throw Object.assign(makeError('CODEX_QUOTA', 'ChatGPT 额度耗尽'), { quotaExhausted: true })
      if (CODEX_NOT_LOGGED_IN_RE.test(rawError)) {
        throw makeError('CODEX_NOT_LOGGED_IN', CODEX_NOT_LOGGED_IN_MESSAGE)
      }
      if (res && res.status === 'cancelled') throw codexAbortError()
      if (res && res.status === 'completed') {
        if (!finalText.trim()) throw makeError('EMPTY_RESPONSE', CODEX_EMPTY_MESSAGE)
        return {
          text: finalText,
          sessionId: res.session_id || sessionId || null,
          jobId: res.job_id || jobId || null,
          usage: res.usage || null,
          effort: { requested: effort || null, applied: Boolean(effort), level: effort || null },
        }
      }
      throw makeError('CODEX_FAILED', CODEX_FAILED_MESSAGE)
    } catch (err) {
      const isAbort = signal?.aborted === true || err?.name === 'AbortError'
      const isTimeout = err?.name === 'TimeoutError'
      if (entry.jobId && (isAbort || isTimeout) && !(isAbort && entry.cancelRequested)) {
        try { await cancelJob(entry.jobId) } catch { /* ignore */ }
      }
      if (isAbort) throw codexAbortError()
      if (isTimeout) throw codexTimeoutError()
      if (isQuotaExhaustedError(err)) throw Object.assign(makeError('CODEX_QUOTA', 'ChatGPT 额度耗尽'), { quotaExhausted: true })
      if (err && err.name === 'AdapterError' && typeof err.code === 'string') throw err
      if (CODEX_NOT_LOGGED_IN_RE.test(String(err?.message || ''))) {
        throw makeError('CODEX_NOT_LOGGED_IN', CODEX_NOT_LOGGED_IN_MESSAGE)
      }
      throw makeError('CODEX_FAILED', CODEX_FAILED_MESSAGE)
    } finally {
      if (active.get(key) === entry) active.delete(key)
    }
  }

  async function cancel(callerKey) {
    const key = normalizeCodexCallerKey(callerKey)
    const entry = active.get(key)
    if (!entry) return { cancelled: false, jobId: null }
    entry.cancelRequested = true
    const jobId = entry.jobId || null
    if (!jobId) return { cancelled: false, jobId: null }
    try {
      await cancelJob(jobId)
      return { cancelled: true, jobId }
    } catch {
      return { cancelled: false, jobId }
    }
  }

  return { isAvailable, call, cancel, distill: args => distillCodex(args, options.spawn) }
}
