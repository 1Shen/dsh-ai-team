import React from 'react'
import { NS, en, setTranslate, translate, zhNative } from './i18n.js'
import { useLocaleRevision } from './session-hooks.js'
import { Avatar, EcErrorBoundary, EmployeesGlyph } from './primitives.js'
import { EmployeeCenterPage } from './page-layout.js'
import { DeepSeekNativeConversation, DeepSeekNativeHost, clearDiagReportTimer, installDiagPanelProbe, pushDiagError, setDiagPluginNavIntent } from './deepseek-embed.js'
import { baseName } from './format.js'
import { fillDeepSeekDraftWith } from './draft-handoff.js'
const h = React.createElement
import cssText from './styles.css'
const CSS = cssText
export { EmployeeCenterPage }

// Whole-page boundary registered as the `employees` main component: a render
// failure anywhere inside keeps the outer DSH shell intact and offers retry /
// reload. It re-creates the `.ec-root` container-query box so the fallback
// still fills the same region.
export function EmployeeCenterRoot(props) {
  const t = (props && props.t) || translate
  useLocaleRevision(props.locale)
  const fallback = function (err, retry) {
    return h('div', { className: 'ec-root ec-error-fallback' },
      h('div', { className: 'ec-page-fallback', role: 'alert' },
        h(Avatar, { kind: 'gemini', size: 64, alt: 'AI们' }),
        h('div', { className: 'ec-empty-title' }, t('pageErrorTitle')),
        h('div', { className: 'ec-empty-hint' }, t('pageErrorHint')),
        h('div', { className: 'ec-note' }, t('componentError', { msg: String((err && err.message) || err || '') })),
        h('div', { className: 'ec-ds-actions' },
          typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-btn', onClick: retry }, t('retry')) : null,
          h('button', {
            type: 'button', className: 'ec-btn ec-btn--primary',
            onClick: function () {
              try {
                if (typeof window !== 'undefined' && window.location && typeof window.location.reload === 'function') window.location.reload()
              } catch (e) { /* ignore */ }
            },
          }, t('reloadPage')))))
  }
  return h(EcErrorBoundary, { renderFallback: fallback }, h(EmployeeCenterPage, props))
}

export const plugin = {
  inject: ['slots', 'locale', 'sidebarRight', 'uiWorkspace', 'sessions', 'layout'],
  apply: function (ctx) {
    setTranslate(ctx.locale.bind(NS))
    ctx.effect(function () { return ctx.locale.register(NS, { zh: zhNative, en: en }) }, 'agy-panel: dictionaries')
    ctx.effect(function () {
      if (typeof document === 'undefined') return undefined
      const el = document.createElement('style')
      el.setAttribute('data-dsh-agy-panel', 'style')
      el.textContent = CSS
      document.head.appendChild(el)
      return function () { if (el.parentNode) el.parentNode.removeChild(el) }
    }, 'agy-panel: styles')
    ctx.effect(function () {
      if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return undefined
      const onWinErr = function (ev) {
        const msg = (ev && ev.message) || (ev && ev.error && ev.error.message) || ''
        const file = (ev && ev.filename) || ''
        if (/agy-panel|employee-center/i.test(file + ' ' + msg) || (typeof document !== 'undefined' && document.querySelector && document.querySelector('.ec-root'))) {
          pushDiagError('window.error', msg || 'uncaught error', file ? baseName(file) : '')
        }
      }
      const onRej = function (ev) {
        const reason = ev && ev.reason
        const msg = reason && typeof reason.message === 'string' ? reason.message : String(reason || '')
        if (/agy-panel|employee-center/i.test(msg) || (typeof document !== 'undefined' && document.querySelector && document.querySelector('.ec-root'))) {
          pushDiagError('unhandledrejection', msg || 'unhandled rejection', '')
        }
      }
      window.addEventListener('error', onWinErr)
      window.addEventListener('unhandledrejection', onRej)
      return function () {
        try { window.removeEventListener('error', onWinErr) } catch (e) { /* ignore */ }
        try { window.removeEventListener('unhandledrejection', onRej) } catch (e) { /* ignore */ }
        clearDiagReportTimer()
      }
    }, 'agy-panel: client diag error telemetry')

    // UI actions are resolved lazily and guarded. uiWorkspace.openSession and
    // startSession switch the main view back to the conversation themselves
    // (they call layout.selectPanel(null)).
    const resolveWorkspace = function () {
      if (ctx.uiWorkspace) return ctx.uiWorkspace
      try { return typeof ctx.get === 'function' ? ctx.get('uiWorkspace') : null } catch (e) { return null }
    }
    ctx.effect(function () {
      return installDiagPanelProbe(ctx, resolveWorkspace)
    }, 'agy-panel: panel jump probe')
    const openSession = function (sessionId) {
      const ws = resolveWorkspace()
      if (!ws || typeof ws.openSession !== 'function') throw new Error('uiWorkspace.openSession unavailable')
      setDiagPluginNavIntent({ atMs: Date.now(), kind: 'plugin-openSession' })
      try { ws.openSession(sessionId) } finally { setDiagPluginNavIntent(null) }
    }
    const startSession = function (workspaceId) {
      const ws = resolveWorkspace()
      if (!ws || typeof ws.startSession !== 'function') throw new Error('uiWorkspace.startSession unavailable')
      setDiagPluginNavIntent({ atMs: Date.now(), kind: 'plugin-startSession' })
      try {
        if (workspaceId) ws.startSession(workspaceId)
        else ws.startSession()
      } finally { setDiagPluginNavIntent(null) }
    }
    const archiveNativeSession = function (sessionId, opts) {
      let ctrl = null
      try { ctrl = ctx.workspaces || (typeof ctx.get === 'function' ? ctx.get('workspaces') : null) } catch (e) { ctrl = null }
      if (ctrl && typeof ctrl.archiveSession === 'function') return ctrl.archiveSession(sessionId, opts)
      const ws = resolveWorkspace()
      if (ws && typeof ws.archiveSession === 'function') return ws.archiveSession(sessionId, opts)
      return Promise.reject(new Error('archiveSession unavailable'))
    }
    const openSessionContextMenu = function (sessionId, displayTitle, point) {
      if (!sessionId || !point) return false
      let cm = null
      try { cm = ctx.contextMenus || (typeof ctx.get === 'function' ? ctx.get('contextMenus') : null) } catch (e) { cm = null }
      if (!cm || typeof cm.open !== 'function') return false
      cm.open({ kind: 'session', value: { sessionId: sessionId, displayTitle: displayTitle || sessionId } }, point)
      return true
    }
    // v11/v12 (B1): the native Timeline dock inside the embedded DeepSeek
    // transcript cannot show its task-tree sidebar while the employee center
    // occupies main. Navigate to the native conversation, then wait for
    // sidebarRight to mount and adopt this session's store before calling
    // openTabIn(sessionId, 'timeline') (otherwise openTabIn is a silent no-op).
    let cancelPendingTimeline = null
    const openNativeTimeline = function (sessionId) {
      if (!sessionId) return
      if (typeof cancelPendingTimeline === 'function') {
        try { cancelPendingTimeline() } catch (e) { /* ignore */ }
        cancelPendingTimeline = null
      }
      try { openSession(sessionId) } catch (e) { /* fall through to sidebar */ }
      let sb = null
      try { sb = ctx.sidebarRight || (typeof ctx.get === 'function' ? ctx.get('sidebarRight') : null) } catch (e) { sb = null }
      if (!sb || typeof sb.openTabIn !== 'function') return
      const isTimelineShowing = function () {
        try {
          const mountedId = sb.mounted && typeof sb.mounted.getSnapshot === 'function' ? sb.mounted.getSnapshot() : undefined
          if (mountedId !== sessionId) return false
          const expanded = typeof sb.isExpanded === 'function' ? sb.isExpanded() : false
          const active = typeof sb.active === 'function' ? sb.active() : null
          return !!(expanded && active && active.kind === 'timeline')
        } catch (e) { return false }
      }
      const tryOpen = function () {
        try { sb.openTabIn(sessionId, 'timeline') } catch (e2) { /* tab type may be unavailable */ }
        return isTimelineShowing()
      }
      if (tryOpen()) return
      const timers = []
      let unsub = null
      let done = false
      const cleanup = function () {
        if (done) return
        done = true
        if (typeof unsub === 'function') { try { unsub() } catch (e) { /* ignore */ } unsub = null }
        for (let i = 0; i < timers.length; i++) { try { clearTimeout(timers[i]) } catch (e) { /* ignore */ } }
        timers.length = 0
        if (cancelPendingTimeline === cleanup) cancelPendingTimeline = null
      }
      cancelPendingTimeline = cleanup
      const attempt = function () {
        if (done) return
        if (tryOpen()) cleanup()
      }
      if (sb.mounted && typeof sb.mounted.subscribe === 'function') {
        try {
          unsub = sb.mounted.subscribe(function () {
            if (done) return
            const id = typeof sb.mounted.getSnapshot === 'function' ? sb.mounted.getSnapshot() : undefined
            if (id === sessionId) {
              if (typeof requestAnimationFrame === 'function') requestAnimationFrame(attempt)
              else attempt()
            }
          })
        } catch (e) { unsub = null }
      }
      const delays = [40, 120, 280, 560, 1000]
      for (let i = 0; i < delays.length; i++) {
        const isLast = i === delays.length - 1
        timers.push(setTimeout(function () {
          attempt()
          if (isLast) cleanup()
        }, delays[i]))
      }
    }
    const resolveSessions = function () {
      try { if (ctx.sessions) return ctx.sessions } catch (e) { /* optional lookup below */ }
      try { return typeof ctx.get === 'function' ? ctx.get('sessions') : null } catch (e) { return null }
    }
    // v9: the optional voice-input bundle mounts `remote.speech` as a
    // separate Cordis service. Observe it without making it a hard plugin
    // dependency; the mic button reports a controlled error if absent.
    let speechNamespace = null
    try {
      if (typeof ctx.inject === 'function') {
        ctx.inject(['remote.speech'], function (scope) {
          let svc = null
          try { svc = scope.get('remote.speech') } catch (e) { svc = null }
          if (!svc) { try { svc = scope.remote && scope.remote.speech ? scope.remote.speech : null } catch (e2) { svc = null } }
          speechNamespace = svc || null
          if (typeof scope.effect === 'function') {
            scope.effect(function () {
              return function () { if (speechNamespace === svc) speechNamespace = null }
            }, 'agy-panel: observe speech remote')
          }
        })
      }
    } catch (e) { speechNamespace = null }
    const voiceAvailable = function () {
      if (speechNamespace) return true
      try { if (typeof ctx.get === 'function' && ctx.get('remote.speech')) return true } catch (e) { /* not mounted */ }
      try { if (ctx.remote && ctx.remote.speech) return true } catch (e2) { /* not mounted */ }
      return false
    }
    // v10: DSH model-selection exposes per-session ModelDirectory through
    // the optional `modelDirectories` service. Observing it lazily keeps the
    // employee center independent of that plugin's load order.
    let modelDirectoriesService = null
    try {
      if (typeof ctx.inject === 'function') {
        ctx.inject(['modelDirectories'], function (scope) {
          let svc = null
          try { svc = scope.get('modelDirectories') } catch (e) { svc = null }
          modelDirectoriesService = svc || null
          if (typeof scope.effect === 'function') {
            scope.effect(function () {
              return function () { if (modelDirectoriesService === svc) modelDirectoriesService = null }
            }, 'agy-panel: observe model directories')
          }
        })
      }
    } catch (e) { modelDirectoriesService = null }
    const deepSeekModelDirectory = function (sessionId) {
      let svc = modelDirectoriesService
      if (!svc) { try { svc = typeof ctx.get === 'function' ? ctx.get('modelDirectories') : null } catch (e) { svc = null } }
      if (!svc || typeof svc.directoryFor !== 'function' || !sessionId) return null
      try { return svc.directoryFor(sessionId) } catch (e) { return null }
    }
    const stopEmbeddedSession = async function (sessionId) {
      const sessions = resolveSessions()
      if (!sessions || typeof sessions.scope !== 'function' || !sessionId) return
      let scoped = null
      try { scoped = sessions.scope(sessionId) } catch (e) { scoped = null }
      if (!scoped || typeof scoped.get !== 'function') return
      let conversation = null
      try { conversation = scoped.get('conversation') } catch (e) { conversation = null }
      if (conversation && typeof conversation.cancel === 'function') await conversation.cancel()
    }

    // Hand off a Gemini reply into the native DeepSeek composer without
    // sending it. The embedded host retains the session asynchronously after
    // the employee switch, so retry for the conversation input service; the
    // optional AbortSignal cancels a pending handoff (no setDraft/focus).
    const fillDeepSeekDraft = function (sessionId, text, signal) {
      return fillDeepSeekDraftWith(resolveSessions, sessionId, text, signal)
    }
    // v9 embedded new conversation: ISessions.create({workspaceId}) sends
    // session.create without a named sessionId, so the Host mints a BRAND-NEW
    // session (never reusing an existing blank like connectWorkspace does),
    // attaches it to the workspace, and the Client catalog publishes its row
    // before resolving. Never call openWorkspace/openSession/startSession:
    // the main panel stays on the employee center, which adopts the id.
    const createEmbeddedSession = async function (opts) {
      const sessions = resolveSessions()
      if (!sessions || typeof sessions.create !== 'function') {
        throw new Error('会话服务不可用，暂时无法新建会话。')
      }
      const request = {}
      if (opts && typeof opts.workspaceId === 'string' && opts.workspaceId) request.workspaceId = opts.workspaceId
      else if (opts && typeof opts.cwd === 'string' && opts.cwd) request.cwd = opts.cwd
      else throw new Error('缺少目标工作区，暂时无法新建会话。')
      return await sessions.create(request)
    }
    // v9: reuse the enabled DSH speech Remote (voice-input bundle). Audio is
    // captured in this browser; the Host keeps it transient and returns the
    // transcript only. Custom composers insert it into their own draft.
    const transcribeSpeech = async function (request, signal) {
      // DSH mounts this namespace as the Cordis service `remote.speech`
      // (see dsh-api-gateway createNamespace); look it up directly rather
      // than assuming the base remote service carries a `.speech` property.
      let speech = speechNamespace
      if (!speech) { try { speech = typeof ctx.get === 'function' ? ctx.get('remote.speech') : null } catch (e) { speech = null } }
      if (!speech) {
        try { const remote = ctx.remote; speech = remote && remote.speech ? remote.speech : null } catch (e2) { speech = null }
      }
      if (!speech || typeof speech.transcribe !== 'function') {
        return { ok: false, error: { code: 'speech/service-unavailable', message: translate('voiceUnavailable') } }
      }
      try {
        const req = { audioBase64: String(request && request.audioBase64 ? request.audioBase64 : '') }
        if (request && typeof request.providerId === 'string' && request.providerId) req.providerId = request.providerId
        if (request && typeof request.language === 'string' && request.language) req.language = request.language
        return await speech.transcribe(req, signal)
      } catch (e) {
        return { ok: false, error: { code: 'speech/transcription-failed', message: String((e && e.message) || e || translate('voiceFailed')) } }
      }
    }

    // v2 probe: a root factory declaring a session-scoped child slot. The
    // host retains the chosen local Session and wraps the child in the
    // framework SessionProvider; the child embeds conversation.content with
    // variant:'embedded', so the real DeepSeek Chat + Composer run here.
    ctx.effect(function () {
      return ctx.slots.registerFactory({
        name: 'employeeCenter.deepseek.host',
        scope: 'root',
        locale: NS,
        inject: function () {
          return {
            retain: function (id) {
              const svc = resolveSessions()
              if (!svc || typeof svc.retain !== 'function') throw new Error('sessions.retain unavailable')
              return svc.retain(id, { source: 'employeeCenter', facets: { conversation: true } })
            },
            connectWorkspace: function (workspaceId) {
              const ws = resolveWorkspace()
              if (!ws || typeof ws.connectWorkspace !== 'function') return Promise.reject(new Error('uiWorkspace.connectWorkspace unavailable'))
              return ws.connectWorkspace(workspaceId)
            },
          }
        },
        children: { 'employeeCenter.deepseek.conversation': { kind: 'single', scope: 'session' } },
      }, DeepSeekNativeHost)
    }, 'agy-panel: deepseek native host factory')

    ctx.effect(function () {
      return ctx.slots.inject('employeeCenter.deepseek.conversation', function () {
        return ctx.slots.register({
          name: 'employeeCenter.deepseek.conversation',
          locale: NS,
          inject: function () {
            return {
              locale: ctx.locale, t: translate,
              voiceTranscribe: transcribeSpeech, voiceAvailable: voiceAvailable,
              stopSession: stopEmbeddedSession, getModelDirectory: deepSeekModelDirectory,
              openNativeTimeline: openNativeTimeline,
            }
          },
        }, DeepSeekNativeConversation)
      })
    }, 'agy-panel: deepseek native conversation')

    ctx.effect(function () {
      return ctx.slots.inject('sidebar.panellist', function () {
        return ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'employees',
          order: 20,
          label: function () { return translate('panelLabel') },
        }, EmployeesGlyph)
      })
    }, 'agy-panel: employee nav entry')

    ctx.effect(function () {
      return ctx.slots.inject('main', function () {
        return ctx.slots.register({
          name: 'main',
          key: 'employees',
          locale: NS,
          inject: function () {
            return {
              locale: ctx.locale, openSession: openSession, startSession: startSession,
              archiveSession: archiveNativeSession, openSessionMenu: openSessionContextMenu,
              fillDeepSeekDraft: fillDeepSeekDraft, voiceTranscribe: transcribeSpeech, voiceAvailable: voiceAvailable, createSession: createEmbeddedSession,
            }
          },
        }, EmployeeCenterRoot)
      })
    }, 'agy-panel: employee center page')
  },
}

export default plugin
export * from './i18n.js'
export * from './format.js'
export * from './session-store.js'
export * from './workspace-tree.js'
export * from './draft-handoff.js'
export * from './remote-status.js'
export * from './group-helpers.js'
export * from './api.js'
export * from './session-status.js'
export * from './session-hooks.js'
export * from './remote-hooks.js'
export * from './room-hooks.js'
export * from './primitives.js'
export * from './navigation.js'
export * from './turn-stream.js'
export * from './voice.js'
export * from './workspace-gemini.js'
export * from './codex-model.js'
export * from './workspace-codex.js'
export * from './workspace-remote.js'
export * from './deepseek-embed.js'
export * from './drawers.js'
export * from './group-messages.js'
export * from './group-composer.js'
export * from './group.js'
export * from './member-panel.js'
