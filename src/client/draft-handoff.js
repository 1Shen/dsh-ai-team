import { FILL_DRAFT_RETRY_MS, FILL_DRAFT_TIMEOUT_MS, HANDOFF_GEMINI_HEADER } from './i18n.js'
export function handoffTextFromGemini(reply) {
  const body = String(reply === null || reply === undefined ? '' : reply).replace(/\s+$/, '')
  if (!body.trim()) return ''
  return HANDOFF_GEMINI_HEADER + '\n\n' + body
}

export function mergeDraftText(existing, incoming) {
  const inc = String(incoming === null || incoming === undefined ? '' : incoming)
  if (!inc) return String(existing || '')
  const prev = String(existing || '')
  if (!prev.trim()) return inc
  return prev.replace(/\s+$/, '') + '\n\n' + inc
}

export function readNativeDraft(input) {
  try {
    const state = input && input.state
    if (state && typeof state.getSnapshot === 'function') {
      const snap = state.getSnapshot()
      if (snap && typeof snap.draft === 'string') return snap.draft
    }
  } catch (e) { /* unreadable draft: treat as empty */ }
  return ''
}

// Fill (or append to) the native DeepSeek composer draft. Never sends.
// Resolves { status: 'filled'|'merged'|'aborted'|'timeout', draft?, unchanged? }.
// Retries until the embedded host has retained the session (up to ~5s); an
// optional AbortSignal cancels before/after every wait and before setDraft.
export function fillDeepSeekDraftWith(resolveSessions, sessionId, text, signal, timing) {
  const retryMs = timing && Number.isFinite(timing.retryMs) ? timing.retryMs : FILL_DRAFT_RETRY_MS
  const timeoutMs = timing && Number.isFinite(timing.timeoutMs) ? timing.timeoutMs : FILL_DRAFT_TIMEOUT_MS
  const isAborted = function () { return !!(signal && signal.aborted) }
  const wait = function (ms) { return new Promise(function (resolve) { setTimeout(resolve, ms) }) }
  return new Promise(function (resolve) {
    if (!sessionId || typeof text !== 'string' || !text) { resolve({ status: 'aborted', reason: 'invalid' }); return }
    if (isAborted()) { resolve({ status: 'aborted' }); return }
    const deadline = Date.now() + timeoutMs
    let settled = false
    const finish = function (result) {
      if (settled) return
      settled = true
      resolve(result)
    }
    const attempt = async function () {
      if (isAborted()) { finish({ status: 'aborted' }); return }
      try {
        const svc = typeof resolveSessions === 'function' ? resolveSessions() : null
        if (svc && typeof svc.scope === 'function') {
          const scope = svc.scope(sessionId)
          const conv = scope && typeof scope.get === 'function' ? scope.get('conversation') : (scope ? scope.conversation : null)
          const input = conv && conv.input && typeof conv.input.for === 'function' ? conv.input.for(scope) : null
          if (input && typeof input.setDraft === 'function') {
            if (isAborted()) { finish({ status: 'aborted' }); return }
            const existing = readNativeDraft(input)
            if (existing.trim()) {
              // Keep the user's draft: append with a blank line instead of
              // overwriting. Already contained -> focus only, no duplicate.
              if (existing.indexOf(text) !== -1) {
                try { if (typeof input.focus === 'function') input.focus() } catch (e) { /* best effort */ }
                finish({ status: 'merged', draft: existing, unchanged: true })
                return
              }
              const merged = existing.replace(/\s+$/, '') + '\n\n' + text
              input.setDraft(merged)
              try { if (typeof input.focus === 'function') input.focus() } catch (e) { /* best effort */ }
              finish({ status: 'merged', draft: merged })
              return
            }
            input.setDraft(text)
            try { if (typeof input.focus === 'function') input.focus() } catch (e) { /* best effort */ }
            finish({ status: 'filled', draft: text })
            return
          }
        }
      } catch (e) { /* scope/input not ready yet: retry */ }
      if (isAborted()) { finish({ status: 'aborted' }); return }
      if (Date.now() >= deadline) { finish({ status: 'timeout' }); return }
      await wait(retryMs)
      if (isAborted()) { finish({ status: 'aborted' }); return }
      return attempt()
    }
    attempt().catch(function () { finish({ status: 'timeout' }) })
  })
}
