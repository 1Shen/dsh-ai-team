import React from 'react'
const h = React.createElement
const useState = React.useState
const useEffect = React.useEffect
const useRef = React.useRef
import { DIAG_REPORT_URL, translate } from './i18n.js'
import { fmtDuration, fmtNumber, fmtTime, modelDisplay, modelLabel, normalizePath, shortId, totalTokensOf, useLocaleRevision } from './api.js'
import { AgySpinner, Avatar, EcErrorBoundary, GeminiStatePill, JobsSection, PanelStatusDot, StatusPill, TimelineItem, relatedJobIdsOf, setEcErrorReporter, visibleDmText } from './primitives.js'
import { WorkspaceShell, WorkspaceTopBar } from './navigation.js'
import { plugin } from './index.js'

export function matchWorkspace(workspaces, cwd) {
  if (!workspaces || !Array.isArray(workspaces.items) || !cwd) return null
  const want = normalizePath(cwd)
  if (!want) return null
  for (let i = 0; i < workspaces.items.length; i++) {
    const item = workspaces.items[i]
    if (item && normalizePath(item.path) === want) return item
  }
  return null
}

export function DeepSeekWorkspace(props) {
  const t = props.t
  const session = props.session
  const dsStatus = props.dsStatus || { level: 'idle', key: 'dsIdle' }
  const error = props.error || ''
  if (!session) {
    return h('div', { className: 'ec-ds' },
      h('div', { className: 'ec-ds-empty' },
        h(Avatar, { kind: 'deepseek', size: 64, alt: 'DeepSeek' }),
        h('div', { className: 'ec-empty-title' }, t('dsEmptyTitle')),
        h('div', { className: 'ec-empty-hint' }, t('dsEmptyHint')),
        h('button', { type: 'button', className: 'ec-btn ec-btn--primary', onClick: props.onNew }, '+ ' + t('dsNewChat')),
        error ? h('div', { className: 'ec-error-item', role: 'alert' }, error) : null),
      h('div', { className: 'ec-ds-note' }, t('dsNote')))
  }
  const ws = matchWorkspace(props.workspaces, session.cwd)
  const pv = session.projectionValues || {}
  let model = ''
  if (typeof pv.model === 'string') model = pv.model
  else if (typeof pv.modelSelection === 'string') model = pv.modelSelection
  else if (typeof pv.selectedModel === 'string') model = pv.selectedModel
  const preset = typeof pv.agentPreset === 'string' ? pv.agentPreset : ''
  let modelText = model ? modelDisplay(model) : t('dsModelNative')
  if (preset) modelText += ' · ' + t('dsPreset') + ' ' + preset
  const title = session.displayTitle || session.title || shortId(session.id, 18)
  const rows = [
    { k: 'dsState', v: t(dsStatus.key) },
    { k: 'dsCwd', v: session.cwd || t('dsNoCwd'), mono: !!session.cwd },
    { k: 'dsWorkspace', v: ws ? (ws.title || ws.path) : t('dsNoWorkspace'), title: ws ? ws.path : '' },
    { k: 'dsModel', v: modelText },
    { k: 'dsLastActive', v: fmtTime(session.updatedAt) || '—' },
  ]
  return h('div', { className: 'ec-ds' },
    h('div', { className: 'ec-ds-card' },
      h('div', { className: 'ec-ds-head' },
        h(Avatar, { kind: 'deepseek', size: 64, alt: 'DeepSeek', dot: { level: dsStatus.level, label: t(dsStatus.key) }, dotSize: 12 }),
        h('div', { className: 'ec-ds-name' },
          h('span', { className: 'ec-ds-name-text' }, 'DeepSeek'),
          h(PanelStatusDot, { t: t, level: dsStatus.level === 'busy' ? 'busy' : dsStatus.level === 'warn' ? 'warn' : 'ok', labelKey: dsStatus.key || 'dsIdle' }),
          h('span', { className: 'ec-chat-sub' }, t('dsWorkbench')))),
      h('h2', { className: 'ec-ds-title' }, title),
      h('div', { className: 'ec-ds-rows' }, rows.map(function (row) {
        return h('div', { key: row.k, className: 'ec-ds-row' },
          h('span', { className: 'ec-ds-k' }, t(row.k)),
          h('span', { className: 'ec-ds-v' + (row.mono ? ' ec-ds-v--mono' : ''), title: row.title || undefined }, row.v))
      })),
      h('div', { className: 'ec-ds-actions' },
        h('button', { type: 'button', className: 'ec-btn ec-btn--primary', onClick: props.onEnter }, t('dsEnterNative')),
        h('button', { type: 'button', className: 'ec-btn', onClick: props.onNew }, '+ ' + t('dsNewChat'))),
      error ? h('div', { className: 'ec-error-item', role: 'alert' }, error) : null),
    h('div', { className: 'ec-ds-note' }, t('dsNote')))
}

// ---- Lightweight client-side diagnostic telemetry (opt-in browser only) ----
export const diagErrorQueue = []
export let diagReportTimer = null
export let diagLastActive = null
export let diagPluginNavIntent = null
export function clearDiagReportTimer() {
  if (diagReportTimer) { try { clearTimeout(diagReportTimer) } catch (e) { /* ignore */ } diagReportTimer = null }
}
export function setDiagLastActive(value) { diagLastActive = value }
export function setDiagPluginNavIntent(value) { diagPluginNavIntent = value }
export const DIAG_PROBE_MAX_EVENTS = 20
export const diagPanelProbe = {
  installedAt: null,
  seq: 0,
  events: [],
  lastKnown: null,
  lastSelectPanel: null,
  lastSlots: null,
  lastJump: null,
}

export function diagProbeStack(maxFrames) {
  try {
    const raw = String((new Error()).stack || '').split(/\r?\n/).slice(2, 2 + (maxFrames || 10))
    return raw.map(function (s) { return String(s).trim().slice(0, 220) }).filter(Boolean)
  } catch (e) { return [] }
}

export function diagProbePush(evt) {
  try {
    if (!evt || typeof evt !== 'object') return
    diagPanelProbe.seq += 1
    const ev = Object.assign({ seq: diagPanelProbe.seq, at: new Date().toISOString() }, evt)
    diagPanelProbe.events.push(ev)
    if (diagPanelProbe.events.length > DIAG_PROBE_MAX_EVENTS) diagPanelProbe.events.splice(0, diagPanelProbe.events.length - DIAG_PROBE_MAX_EVENTS)
  } catch (e) { /* ignore telemetry failure */ }
}

export function diagProbeSummary() {
  try {
    return {
      installed_at: diagPanelProbe.installedAt,
      active_panel_id: diagPanelProbe.lastKnown,
      last_jump: diagPanelProbe.lastJump,
      events: diagPanelProbe.events.slice(-DIAG_PROBE_MAX_EVENTS),
    }
  } catch (e) { return null }
}

export function diagProbeLandingSession(resolveWorkspace) {
  try {
    const ws = typeof resolveWorkspace === 'function' ? resolveWorkspace() : null
    if (!ws) return null
    const sel = ws.selection && typeof ws.selection.getSnapshot === 'function' ? ws.selection.getSnapshot() : null
    if (sel && typeof sel.sessionId === 'string' && sel.sessionId) return sel.sessionId
    if (ws.mainReference && typeof ws.mainReference.sessionId === 'string' && ws.mainReference.sessionId) return ws.mainReference.sessionId
  } catch (e) { /* ignore */ }
  return null
}

/**
 * Read-only diagnostic probe for unexpected main-panel exits from
 * `employees` → native conversation (activePanelId null). Records the
 * panel transition, main-slot keys, selectPanel call stack, plugin-button
 * attribution and landing native session into desktop-diag.json; it never
 * prevents or alters navigation.
 */
export function installDiagPanelProbe(ctx, resolveWorkspace) {
  let layout = null
  try { layout = ctx && ctx.layout ? ctx.layout : (typeof ctx.get === 'function' ? ctx.get('layout') : null) } catch (e) { layout = null }
  diagPanelProbe.installedAt = new Date().toISOString()
  const disposers = []
  if (!layout || !layout.panelInfo || typeof layout.panelInfo.subscribe !== 'function' || typeof layout.panelInfo.getSnapshot !== 'function') {
    diagProbePush({ kind: 'probe-unavailable' })
    scheduleDiagReport('panel-probe', 120)
    return function () {}
  }
  let prevPanel = null
  try { prevPanel = layout.panelInfo.getSnapshot() && layout.panelInfo.getSnapshot().activePanelId !== undefined ? layout.panelInfo.getSnapshot().activePanelId : null } catch (e) { prevPanel = null }
  diagPanelProbe.lastKnown = prevPanel
  let savedLast = null
  try { savedLast = typeof localStorage !== 'undefined' ? localStorage.getItem('ec.diag.panel.v1') : null } catch (e) { savedLast = null }
  diagProbePush({ kind: 'probe-install', from: savedLast, to: prevPanel, landing_session_id: diagProbeLandingSession(resolveWorkspace), stack: diagProbeStack(8) })
  if (savedLast === 'employees' && prevPanel === null) {
    const jump = {
      at: new Date().toISOString(), from: 'employees', to: null, reason: 'reload-after-employees',
      plugin_triggered: false, landing_session_id: diagProbeLandingSession(resolveWorkspace),
      stack: diagProbeStack(8),
    }
    diagPanelProbe.lastJump = jump
    diagProbePush(Object.assign({ kind: 'panel-jump' }, jump))
    scheduleDiagReport('panel-jump', 80)
  }
  try { if (typeof localStorage !== 'undefined') localStorage.setItem('ec.diag.panel.v1', String(prevPanel)) } catch (e) { /* ignore */ }

  const onPanelChange = function () {
    let cur = null
    try {
      const snapNow = layout.panelInfo.getSnapshot()
      cur = snapNow && snapNow.activePanelId !== undefined ? snapNow.activePanelId : null
    } catch (e) { return }
    if (cur === prevPanel) return
    const from = prevPanel
    prevPanel = cur
    diagPanelProbe.lastKnown = cur
    const nowMs = Date.now()
    const select = diagPanelProbe.lastSelectPanel
    const slots = diagPanelProbe.lastSlots
    const recentSelect = !!(select && nowMs - select.ms <= 1500 && select.to === cur)
    const recentSlots = !!(slots && nowMs - slots.ms <= 1500 && Array.isArray(slots.keys) && slots.keys.indexOf('employees') === -1)
    let reason = 'other'
    let stack = diagProbeStack(10)
    let pluginTriggered = false
    if (from === 'employees' && cur === null) {
      if (recentSelect) {
        reason = 'selectPanel'
        stack = select.stack || stack
        pluginTriggered = !!select.pluginTriggered
      } else if (recentSlots) {
        reason = 'retainMainPanels'
        stack = slots.stack || stack
        pluginTriggered = false
      } else {
        reason = 'unknown'
      }
      const jump = {
        at: new Date().toISOString(), from, to: cur, reason,
        plugin_triggered: pluginTriggered,
        landing_session_id: diagProbeLandingSession(resolveWorkspace),
        stack,
        ...(recentSelect ? { select_stack: select.stack || [], plugin_intent: select.intent || null } : {}),
        ...(recentSlots ? { main_slots_stack: slots.stack || [], main_keys: slots.keys || [] } : {}),
      }
      diagPanelProbe.lastJump = jump
      diagProbePush(Object.assign({ kind: 'panel-jump' }, jump))
      scheduleDiagReport('panel-jump', 60)
    } else {
      diagProbePush({
        kind: 'panel-change', from, to: cur,
        reason: recentSelect ? 'selectPanel' : (recentSlots ? 'main-slots-change' : 'other'),
        plugin_triggered: recentSelect ? !!select.pluginTriggered : false,
        landing_session_id: diagProbeLandingSession(resolveWorkspace),
        stack: recentSelect ? (select.stack || []) : diagProbeStack(6),
      })
    }
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('ec.diag.panel.v1', String(cur)) } catch (e) { /* ignore */ }
  }

  try {
    const unsub = layout.panelInfo.subscribe(onPanelChange)
    if (typeof unsub === 'function') disposers.push(unsub)
  } catch (e) { /* ignore */ }

  try {
    if (typeof layout.selectPanel === 'function' && !layout.selectPanel.__ecDiagProbeWrapped) {
      const orig = layout.selectPanel
      const wrapped = function (panelId) {
        let from = null
        try {
          const s = layout.panelInfo.getSnapshot()
          from = s && s.activePanelId !== undefined ? s.activePanelId : null
        } catch (e) { from = null }
        const intent = diagPluginNavIntent && (Date.now() - diagPluginNavIntent.atMs <= 1500) ? diagPluginNavIntent.kind : ''
        const rec = { ms: Date.now(), from, to: panelId === undefined ? null : panelId, stack: diagProbeStack(12), pluginTriggered: !!intent, intent: intent || null }
        diagPanelProbe.lastSelectPanel = rec
        diagProbePush({ kind: 'select-panel-call', from: rec.from, to: rec.to, plugin_triggered: rec.pluginTriggered, reason: rec.intent || undefined, stack: rec.stack })
        return orig.call(this, panelId)
      }
      wrapped.__ecDiagProbeWrapped = true
      layout.selectPanel = wrapped
      disposers.push(function () { try { if (layout.selectPanel === wrapped) layout.selectPanel = orig } catch (e) { /* ignore */ } })
    }
  } catch (e) { /* ignore */ }

  try {
    if (ctx && ctx.slots && typeof ctx.slots.subscribe === 'function') {
      const readKeys = function () {
        try { return (ctx.slots.entries('main') || []).map(function (entry) { return entry && entry.options ? entry.options.key : null }).filter(function (k) { return typeof k === 'string' }) } catch (e) { return [] }
      }
      const initialKeys = readKeys()
      diagPanelProbe.lastSlots = { ms: Date.now(), keys: initialKeys, stack: [] }
      diagProbePush({ kind: 'main-slots-initial', keys: initialKeys })
      const unsubSlots = ctx.slots.subscribe('main', function () {
        const keys = readKeys()
        const rec = { ms: Date.now(), keys, stack: diagProbeStack(10) }
        diagPanelProbe.lastSlots = rec
        diagProbePush({ kind: 'main-slots-change', keys, stack: rec.stack })
      })
      if (typeof unsubSlots === 'function') disposers.push(unsubSlots)
    }
  } catch (e) { /* ignore */ }

  scheduleDiagReport('panel-probe', 150)
  return function () {
    for (let i = disposers.length - 1; i >= 0; i--) { try { disposers[i]() } catch (e) { /* ignore */ } }
    diagPanelProbe.lastKnown = null
  }
}

export function pushDiagError(source, err, component) {
  try {
    const msg = err && typeof err.message === 'string' && err.message ? err.message : String(err || '')
    if (!msg) return
    diagErrorQueue.push({
      at: new Date().toISOString(),
      source: String(source || 'client').slice(0, 32),
      message: msg.slice(0, 320),
      component: component ? String(component).slice(0, 48) : undefined,
    })
    if (diagErrorQueue.length > 30) diagErrorQueue.splice(0, diagErrorQueue.length - 30)
    scheduleDiagReport('error', 150)
  } catch (e) { /* ignore telemetry failure */ }
}

export function collectEcDomMetrics() {
  if (typeof document === 'undefined' || typeof window === 'undefined' || typeof window.getComputedStyle !== 'function' || typeof document.querySelector !== 'function') {
    return []
  }
  const probes = [
    { key: 'native_composer_slot', selector: '[data-slot="conversation.composer.bar"]' },
    { key: 'native_composer_card', selector: '[data-composer-card]' },
    { key: 'native_composer_dock', selector: '[data-composer-dock]' },
    { key: 'ec_native_composer', selector: '.ec-native-composer' },
    { key: 'ec_native_card', selector: '.ec-native-composer .ec-composer' },
    { key: 'ec_native_input', selector: '.ec-native-composer .ec-native-input' },
    { key: 'ec_native_dock', selector: '.ec-native-composer-dock' },
    { key: 'ec_remote_card', selector: '.ec-remote-composer .ec-composer' },
  ]
  const out = []
  for (let i = 0; i < probes.length; i++) {
    const p = probes[i]
    try {
      const el = document.querySelector(p.selector)
      if (!el) {
        out.push({ key: p.key, selector: p.selector, present: false })
        continue
      }
      const r = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null
      const cs = window.getComputedStyle(el)
      out.push({
        key: p.key,
        selector: p.selector,
        present: true,
        rect: r ? { x: Math.round(r.x * 10) / 10, y: Math.round(r.y * 10) / 10, width: Math.round(r.width * 10) / 10, height: Math.round(r.height * 10) / 10 } : null,
        style: cs ? {
          display: cs.display,
          visibility: cs.visibility,
          borderRadius: cs.borderRadius,
          backgroundColor: cs.backgroundColor,
          boxShadow: cs.boxShadow,
          outline: cs.outline,
          border: cs.border,
          padding: cs.padding,
          fontSize: cs.fontSize,
          lineHeight: cs.lineHeight,
          color: cs.color,
          caretColor: cs.caretColor,
        } : null,
      })
    } catch (e) { /* skip broken probe */ }
  }
  return out
}

export function sendDiagReportNow(reason) {
  if (typeof window === 'undefined' || typeof document === 'undefined' || typeof window.getComputedStyle !== 'function' || typeof fetch !== 'function') return
  try {
    const dark = !!(document.body && document.body.hasAttribute && document.body.hasAttribute('data-ds-dark-theme'))
    const payload = {
      reason: String(reason || 'state').slice(0, 32),
      theme: dark ? 'dark' : 'light',
      viewport: {
        width: Number(window.innerWidth) || 0,
        height: Number(window.innerHeight) || 0,
        dpr: Number(window.devicePixelRatio) || 1,
      },
      active: diagLastActive,
      slots: {
        'conversation.composer.bar': !!(document.querySelector && document.querySelector('[data-slot="conversation.composer.bar"]')),
        'ec.root': !!(document.querySelector && document.querySelector('.ec-root')),
      },
      dom_metrics: collectEcDomMetrics(),
      errors: diagErrorQueue.splice(0, diagErrorQueue.length),
      panel_probe: diagProbeSummary(),
    }
    const p = fetch(DIAG_REPORT_URL, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-dsh-employee-center': '1' },
      body: JSON.stringify(payload),
    })
    if (p && typeof p.catch === 'function') p.catch(function () {})
  } catch (e) { /* silent telemetry */ }
}

export function scheduleDiagReport(reason, delayMs) {
  if (typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') return
  try {
    if (diagReportTimer) { clearTimeout(diagReportTimer); diagReportTimer = null }
    diagReportTimer = setTimeout(function () {
      diagReportTimer = null
      sendDiagReportNow(reason)
    }, typeof delayMs === 'number' ? delayMs : 350)
  } catch (e) { /* ignore */ }
}


// ---- v2 probe: native DeepSeek conversation embedded inside the employee center ----
export function DeepSeekFixedChatView(props) {
  return h(React.Fragment, null, props.renderSlot('conversation.session', { view: 'chat' }))
}

/** True when a click on DSH's Timeline dock should jump to native details. */
export function isTimelineJumpClick(target) {
  if (!target || typeof target.closest !== 'function') return false
  if (target.closest('.timeline-dock-remove')) return false
  return !!target.closest('.timeline-dock')
}

export function DeepSeekNativeConversation(props) {
  const sessionId = props.sessionId
  const session = typeof props.useSession === 'function' ? props.useSession(function (v) { return v }) : null
  const conversation = typeof props.useConversation === 'function' ? props.useConversation(function (v) { return v }) : null
  const blankSummary = typeof props.useSessions === 'function'
    ? props.useSessions(function (s) { return s && s.byId ? (s.byId[sessionId] && s.byId[sessionId].blank) : undefined })
    : undefined
  const inputSelector = typeof props.useInput === 'function' ? props.useInput : function (selector) { return undefined }
  const inputState = inputSelector(function (s) { return s })
  if (!session || !conversation || typeof props.renderFactorySlot !== 'function') {
    return h('div', { className: 'ec-native-status', role: 'alert' }, '原生对话接口不可用')
  }
  const active = conversation.activeTargets.size > 0 || (!session.blank && !session.awaitingFirstTurn) || session.running
  const shellPhase = active ? 'active' : (session.promptAttempted ? 'engaging' : 'blank')
  const settling = shellPhase === 'blank' && session.openState === 'loading' && blankSummary !== true
  const hero = shellPhase === 'blank' && (session.openState === 'open' || blankSummary === true)
  const phase = settling ? 'settling' : (hero ? 'hero' : 'active')
  const onPick = typeof props.chooseWorkspace === 'function' ? props.chooseWorkspace : function () { return Promise.resolve() }
  // v12 (B1): listen in bubble phase so DSH's native TaskDock first updates
  // its own viewStore (tab='tasks', tree=activeTree, details=[]), then we
  // navigate to the native conversation and open the Timeline sidebar once
  // the right-sidebar seat adopts this session.
  const onNativeClick = function (e) {
    const target = e && e.target ? e.target : null
    if (!isTimelineJumpClick(target)) return
    try { if (typeof props.openNativeTimeline === 'function') props.openNativeTimeline(sessionId) } catch (err) { /* native navigation unavailable */ }
  }
  return h('div', { className: 'ec-native-wrap', 'data-native-session': sessionId, onClick: onNativeClick },
    h('div', { className: 'ec-native-surface' },
      props.renderFactorySlot('conversation.content', {
        // v12: render DSH's full native InputBar (attachments, slash
        // commands, Plan/Permission chips, native ModelSelect, native
        // VoiceInput, StatsPills + ContextMeter, hero & interaction cards).
        variant: 'embedded', phase: phase, hero: hero, onWorkspaceSelected: onPick,
      }, { slots: { views: DeepSeekFixedChatView } })))
}

export function DeepSeekNativeHost(props) {
  const t = (props && props.t) || translate
  const sessionId = typeof props.sessionId === 'string' ? props.sessionId : ''
  const heldRef = useRef(null)
  const heldPair = useState(null)
  const held = heldPair[0]
  const setHeld = heldPair[1]
  useEffect(function () {
    let active = true
    let reference = heldRef.current
    if (!sessionId) {
      if (reference) { heldRef.current = null; try { reference.release() } catch (e) { /* ignore */ } }
      setHeld(null)
      return undefined
    }
    if (!reference || reference.sessionId !== sessionId) {
      if (reference) { heldRef.current = null; try { reference.release() } catch (e) { /* ignore */ } }
      try {
        reference = props.retain(sessionId)
        heldRef.current = reference
      } catch (e) {
        heldRef.current = null
        setHeld({ sessionId: sessionId, reference: null, error: String((e && e.message) || e) })
        return undefined
      }
    }
    setHeld({ sessionId: sessionId, reference: reference, error: null })
    if (reference && reference.ready && typeof reference.ready.then === 'function') {
      reference.ready.then(function () {}, function (err) {
        if (!active) return
        setHeld(function (cur) {
          return cur && cur.sessionId === sessionId ? Object.assign({}, cur, { error: String((err && err.message) || err || 'load failed') }) : cur
        })
      })
    }
    return function () {
      active = false
      const ref = heldRef.current
      if (ref && ref.sessionId === sessionId) {
        heldRef.current = null
        try { if (typeof ref.release === 'function') ref.release() } catch (e) { /* ignore */ }
      }
    }
  }, [sessionId])
  function chooseWorkspace(workspaceId, adopt) {
    if (typeof props.connectWorkspace !== 'function') return Promise.reject(new Error('connectWorkspace unavailable'))
    return Promise.resolve(props.connectWorkspace(workspaceId)).then(function (nextId) {
      if (!nextId || nextId === sessionId) return
      let nextRef = null
      try { nextRef = props.retain(nextId) } catch (e) { throw e }
      try {
        if (typeof adopt === 'function') adopt(nextId)
      } catch (e) {
        try { if (nextRef && typeof nextRef.release === 'function') nextRef.release() } catch (e2) { /* ignore */ }
        throw e
      }
      const oldRef = heldRef.current
      heldRef.current = nextRef
      setHeld({ sessionId: nextId, reference: nextRef, error: null })
      if (oldRef && oldRef.sessionId !== nextId && typeof oldRef.release === 'function') {
        try { oldRef.release() } catch (e) { /* ignore */ }
      }
      if (typeof props.onSelectedSession === 'function') {
        try { props.onSelectedSession(nextId) } catch (e) { /* ignore */ }
      }
    })
  }
  if (!sessionId) return h('div', { className: 'ec-native-empty' }, t('noSessionSelected'))
  if (!held || held.sessionId !== sessionId) return h('div', { className: 'ec-native-status', role: 'status' }, t('loading'))
  if (held.error || !held.reference) return h('div', { className: 'ec-errorbar', role: 'alert' }, '原生 DeepSeek 会话暂不可用：' + String(held.error || 'no reference'))
  if (typeof props.SessionProvider !== 'function' || typeof props.renderSlot !== 'function') {
    return h('div', { className: 'ec-errorbar', role: 'alert' }, '原生 DeepSeek 会话宿主接口不可用')
  }
  return h('div', { className: 'ec-native-host', 'data-ec-native-host': sessionId },
    h(props.SessionProvider, { session: held.reference },
      props.renderSlot('employeeCenter.deepseek.conversation', { chooseWorkspace: chooseWorkspace })))
}

export function DeepSeekWorkspaceNative(props) {
  const t = props.t
  const selected = props.session
  const dsStatus = props.dsStatus || { level: 'idle', key: 'dsIdle' }
  const title = selected ? (selected.displayTitle || selected.title || shortId(selected.id, 18)) : ''
  const cwd = selected && selected.cwd ? selected.cwd : ''
  const actions = [
    h('button', { key: 'togemini', type: 'button', className: 'ec-btn', title: t('toGeminiHint'), onClick: props.onToGemini }, t('toGemini')),
  ]
  if (selected) {
    actions.push(h('button', { key: 'native', type: 'button', className: 'ec-btn ec-btn--primary', title: t('openOriginalTitle'), onClick: props.onEnter }, t('openNativeDetail')))
  }
  const topbar = h(WorkspaceTopBar, {
    t: t, employee: 'deepseek', title: title, cwd: cwd,
    statusPill: h(PanelStatusDot, { t: t, level: dsStatus.level === 'busy' ? 'busy' : dsStatus.level === 'warn' ? 'warn' : 'ok', labelKey: dsStatus.key || 'dsIdle' }),
    actions: actions,
  })
  const fallbackCard = function (err, retry) {
    return h('div', { className: 'ec-ws-fallback' },
      h(DeepSeekWorkspace, {
        t: t, session: selected, dsStatus: dsStatus, workspaces: props.workspaces,
        onEnter: props.onEnter, onNew: props.onNew, error: null,
      }),
      h('div', { className: 'ec-errorbar', role: 'alert' },
        h('span', null, t('dsWorkspaceError', { msg: String((err && err.message) || err || '') })),
        typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))
  }
  let content
  if (!selected) {
    content = h('div', { className: 'ec-ds-workspace-empty' },
      h(Avatar, { kind: 'deepseek', size: 64, alt: 'DeepSeek' }),
      h('div', { className: 'ec-empty-title' }, t('dsEmptyTitle')),
      h('div', { className: 'ec-empty-hint' }, t('dsEmptyHint')),
      h('button', { type: 'button', className: 'ec-btn ec-btn--primary', onClick: props.onNew }, '+ ' + t('dsNewChat')))
  } else if (typeof props.renderFactorySlot !== 'function') {
    content = fallbackCard(new Error('renderFactorySlot unavailable'))
  } else {
    // No key here: DeepSeekNativeHost must stay mounted across session
    // changes (chooseWorkspace passes a new sessionId without remounting),
    // otherwise the old effect cleanup cannot release the reference that
    // chooseWorkspace already handed over. resetKey clears an error state
    // without remounting the subtree.
    content = h(EcErrorBoundary, { resetKey: selected.id, renderFallback: fallbackCard },
      props.renderFactorySlot('employeeCenter.deepseek.host', {
        sessionId: selected.id,
        onSelectedSession: props.onSelectedSession,
      }))
  }
  return h(WorkspaceShell, { t: t, className: 'ec-dsv2', topbar: topbar, notice: props.notice },
    props.error ? h('div', { className: 'ec-errorbar', style: { margin: '8px 16px 0' }, role: 'alert' }, h('span', null, props.error)) : null,
    content)
}

export function ProcessDrawer(props) {
  const t = props.t
  const data = props.data
  const turns = data && Array.isArray(data.turns) ? data.turns : []
  useLocaleRevision(props.locale)
  const layerRef = useRef(null)
  const jumpJobId = props.jumpJobId || ''
  useEffect(function () {
    if (!jumpJobId) return undefined
    const timer = setTimeout(function () {
      try {
        const el = document.getElementById('ec-job-' + jumpJobId)
        if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      } catch (e) { /* ignore scroll failure */ }
    }, 60)
    return function () { clearTimeout(timer) }
  }, [jumpJobId])
  useEffect(function () {
    const onKey = function (e) {
      if (e && e.key === 'Escape') {
        try { props.onClose() } catch (err) { /* ignore */ }
      }
    }
    if (typeof document !== 'undefined') document.addEventListener('keydown', onKey)
    return function () { if (typeof document !== 'undefined') document.removeEventListener('keydown', onKey) }
  }, [props.onClose])
  const jumpInDrawer = function (jobId) {
    try {
      const el = document.getElementById('ec-job-' + jobId)
      if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    } catch (e) { /* ignore */ }
  }
  const bodyKids = []
  if (data && props.error) {
    bodyKids.push(h('div', { key: 'refresh-err', className: 'ec-errorbar', role: 'alert' },
      h('span', null, t('refreshFailed') + ' ' + props.error),
      h('button', { type: 'button', className: 'ec-link', onClick: props.onReload }, t('retry'))))
  }
  const procKids = []
  if (data) {
    const status = data.status || {}
    const binding = data.binding || null
    const convId = binding && binding.conversation_id ? String(binding.conversation_id) : ''
    procKids.push(h('div', { key: 'summary', className: 'ec-proc-summary' },
      h(GeminiStatePill, { state: status.state, t: t }),
      status.model ? h('span', { className: 'ec-model-chip', title: status.model }, modelDisplay(status.model)) : null,
      convId ? h('code', { className: 'ec-conv-chip', title: convId }, shortId(convId, 8)) : h('span', { className: 'ec-conv-none' }, t('bindingNone')),
      h('span', null, t('turnCountTotal', { n: turns.length }))))
    if (!turns.length) {
      procKids.push(h('div', { key: 'empty', className: 'agy-empty' }, t('noProcess')))
    } else {
      turns.forEach(function (turn, idx) {
        if (!turn) return
        const timeline = Array.isArray(turn.timeline) ? turn.timeline : []
        const hasAssistant = timeline.some(function (it) { return it && it.kind === 'assistant' && (it.text || it.streaming) })
        const hasRunningTool = timeline.some(function (it) { return it && it.kind === 'tool' && it.state === 'running' })
        const kids = []
        const head = [
          h('span', { key: 'no', className: 'ec-proc-turn-no' }, t('turnLabelShort', { n: idx + 1 })),
          h(StatusPill, { key: 'st', status: turn.status, t: t }),
        ]
        if (turn.model) head.push(h('span', { key: 'model', title: turn.model }, modelLabel(turn.model)))
        if (turn.source === 'command') head.push(h('span', { key: 'src', className: 'agy-chip' }, '/gemini'))
        if (turn.started_at) head.push(h('span', { key: 'time' }, fmtTime(turn.started_at)))
        if (Number.isFinite(turn.duration_seconds) && turn.duration_seconds >= 0) head.push(h('span', { key: 'dur' }, t('duration') + ' ' + fmtDuration(turn.duration_seconds * 1000)))
        kids.push(h('div', { key: 'head', className: 'ec-proc-turn-head' }, head))
        if (turn.user_text) {
          kids.push(h('div', { key: 'user', className: 'agy-msg agy-msg-user' },
            h('div', { className: 'agy-msg-head' }, h('span', { className: 'agy-who' }, t('userLabel'))),
            h('div', { className: 'agy-text' }, visibleDmText(turn.user_text))))
        }
        timeline.forEach(function (item, i) {
          kids.push(h(TimelineItem, { key: 'tl-' + i, item: item, t: t, onJump: jumpInDrawer }))
        })
        if (turn.status === 'running' && !hasAssistant && !hasRunningTool) {
          kids.push(h('div', { key: 'pending', className: 'agy-msg agy-msg-assistant' },
            h('div', { className: 'agy-msg-head' },
              h('span', { className: 'agy-who agy-who-agy' }, t('agyLabel')),
              h('span', { className: 'agy-streaming' }, h(AgySpinner), h('span', null, t('streaming'))))))
        }
        if (!hasAssistant && turn.response) {
          kids.push(h('div', { key: 'resp', className: 'agy-msg agy-msg-assistant' },
            h('div', { className: 'agy-msg-head' },
              h('span', { className: 'agy-who agy-who-agy' }, t('agyLabel')),
              h('span', { className: 'agy-mini-badge' }, t('finalBadge'))),
            h('div', { className: 'agy-text' }, turn.response)))
        }
        if ((turn.status === 'failed' || turn.status === 'cancelled') && turn.error) {
          kids.push(h('div', { key: 'err', className: 'agy-error-item', role: 'alert' }, String(turn.error)))
        }
        const toks = totalTokensOf(turn.usage)
        const foot = []
        if (turn.finished_at) foot.push(fmtTime(turn.finished_at))
        if (toks !== null) foot.push(t('tokens', { n: fmtNumber(toks) }))
        if (foot.length) kids.push(h('div', { key: 'meta', className: 'agy-muted' }, foot.join(' · ')))
        procKids.push(h('div', { key: turn.turn_id || ('t' + idx), className: 'ec-proc-turn' }, kids))
      })
    }
  } else if (props.loading) {
    procKids.push(h('div', { key: 'loading', className: 'agy-muted', role: 'status' }, t('loading')))
  } else if (props.error) {
    procKids.push(h('div', { key: 'load-err', className: 'ec-errorbar', role: 'alert' },
      h('span', null, t('loadFailed', { msg: props.error })),
      h('button', { type: 'button', className: 'ec-link', onClick: props.onReload }, t('retry'))))
  }
  bodyKids.push(h('div', { key: 'proc', className: 'ec-drawer-sec' },
    h('div', { className: 'ec-drawer-sec-head' }, h('span', { className: 'ec-drawer-sec-title' }, t('processSection'))),
    procKids))
  const jobs = data && Array.isArray(data.jobs) ? data.jobs : []
  bodyKids.push(h(JobsSection, {
    key: 'jobs', t: t, jobs: jobs, relatedIds: data ? relatedJobIdsOf(data) : [],
    total: data && Number.isFinite(data.jobs_total) ? data.jobs_total : jobs.length,
    truncated: !!(data && data.jobs_truncated), now: props.now, openSession: props.openSession,
    locale: props.locale, variant: 'ec', idPrefix: 'ec-job-',
  }))
  return h('div', { className: 'ec-drawer-layer', ref: layerRef },
    h('div', { className: 'ec-drawer-mask', onClick: props.onClose }),
    h('aside', { className: 'ec-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('drawerTitle') },
      h('div', { className: 'ec-drawer-head' },
        h('div', { className: 'ec-drawer-headcol' },
          h('div', { className: 'ec-drawer-title' }, t('drawerTitle')),
          h('div', { className: 'ec-note' }, props.sessionTitle ? props.sessionTitle + ' · ' + t('drawerHint') : t('drawerHint'))),
        h('button', { type: 'button', className: 'ec-icon-btn', title: t('dismiss'), 'aria-label': t('dismiss'), onClick: props.onClose }, '✕')),
      h('div', { className: 'ec-drawer-body' }, bodyKids)))
}

// =====================================================================
// v22 ChatGPT (Codex) private chat helpers, polling hooks and components
// =====================================================================

setEcErrorReporter(pushDiagError)
