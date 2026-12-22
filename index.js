// Host half of the employee center + Antigravity observability panel.
// One plugin, one cached BridgeStore: read-only snapshots for the main panel
// and right sidebar, plus session-scoped write routes that delegate to relay.py
// (the only writer of relay-state.json).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  createBridgeStore,
  createNodeHandler,
  createResource,
  resolveBridgeDir,
  resolveRelayPath,
  ROUTE_PREFIX,
} from './host.js'
import { createGroupStore, resolveGroupDir } from './group-store.js'
import { createCodexAdapter, createDeepSeekAdapter, createGeminiAdapter, createRelayAdapter } from './group-adapters.js'
import { createGroupRunner } from './group-runner.js'
import { createGeminiWebBridge } from './gemini-web-bridge.js'
import { createGroupResource, GROUP_WRITE_PATHS } from './group-routes.js'
import { createDmProgressService } from './group-dm-progress.js'
import { createDiagResource, createDiagStore, DIAG_WRITE_PATH } from './diag-store.js'
import { createCodexPanelHost, createCodexPanelResource, defaultCodexBridgeDir } from './codex-panel-host.js'
import { createCodexQuotaProbe, isCodexQuotaAvailable } from './bridge/codex-quota.mjs'

export function widgetQuotaStatus(data) {
  if (data?.ok !== true || data.stale === true) return 'unknown'
  const windows = [data.fiveH, data.weekly].filter(w => w != null)
  if (windows.some(w => Number.isFinite(w.remainingPct) && w.remainingPct <= 0)) return 'exhausted'
  return windows.length && windows.every(w => Number.isFinite(w.remainingPct) && w.remainingPct > 0) ? 'available' : 'unknown'
}

export function createHandoffQuotaCheck(getOrigin, codexQuota, request = fetch) {
  return async ({ member, signal }) => {
    try {
      if (member.provider === 'deepseek') return 'available'
      if (member.provider === 'codex') {
        const quota = await codexQuota.getQuota()
        const status = widgetQuotaStatus(quota)
        if (status !== 'available') return status
        return isCodexQuotaAvailable(quota).available ? 'available' : 'exhausted'
      }
      if (member.provider !== 'gemini') return 'unknown'
      const origin = getOrigin()
      if (!/^https?:\/\/127\.0\.0\.1:\d+$/.test(origin)) return 'unknown'
      const deadline = AbortSignal.timeout(5000)
      const response = await request(origin + '/dsh-gemini/quota.json', {
        method: 'GET', redirect: 'error', signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
      })
      return response.ok ? widgetQuotaStatus(await response.json()) : 'unknown'
    } catch { return 'unknown' }
  }
}

export const inject = ['webServer']

const PLUGIN_DIR = path.dirname(fileURLToPath(import.meta.url))
const SESSION_CACHE_MS = 3000

function readPluginVersion() {
  try {
    const raw = fs.readFileSync(path.join(PLUGIN_DIR, 'package.json'), 'utf8')
    const parsed = JSON.parse(raw)
    return typeof parsed?.version === 'string' ? parsed.version : null
  } catch {
    return null
  }
}

function serviceOf(ctx, name) {
  try {
    if (typeof ctx.get === 'function') return ctx.get(name)
    return ctx[name]
  } catch {
    return undefined
  }
}

function disposeObservation(obs) {
  if (!obs) return
  try {
    if (typeof obs[Symbol.dispose] === 'function') obs[Symbol.dispose]()
    else if (typeof obs.dispose === 'function') obs.dispose()
  } catch { /* releasing an observation is best effort */ }
}

export function apply(ctx, config = {}) {
  const bridgeDir = resolveBridgeDir(config)
  const relayPath = resolveRelayPath(config)
  // ChatGPT (Codex) keeps its own bridge dir/state: never shared with Gemini's
  // relay-state.json or the group room store. `config.codexBridgeDir` is a
  // test/ops seam; the default mirrors codex-runner's ~/.dsh/codex-bridge.
  const codexBridgeConfigured = typeof config.codexBridgeDir === 'string' && config.codexBridgeDir.trim().length > 0
  const codexBridgeDir = codexBridgeConfigured
    ? path.resolve(config.codexBridgeDir.trim())
    : defaultCodexBridgeDir()
  const store = createBridgeStore(bridgeDir)
  const cache = new Map()

  // Resolve a Session's legal working directory from Host state only; client
  // supplied paths are never trusted, and the Host process cwd is never used.
  async function resolveSessionInfo(sessionId, allowCache = false) {
    const now = Date.now()
    const cached = cache.get(sessionId)
    if (allowCache && cached && now - cached.at < SESSION_CACHE_MS) return cached.value
    let cwd = null
    let title = null
    try {
      const sessions = serviceOf(ctx, 'sessions')
      const workingDirectory = serviceOf(ctx, 'workingDirectory')
      const query = serviceOf(ctx, 'sessionQuery')
      let live = null
      try { live = sessions && typeof sessions.get === 'function' ? sessions.get(sessionId) : null } catch { live = null }
      if (live) {
        try {
          if (workingDirectory && typeof workingDirectory.get === 'function') cwd = workingDirectory.get(live)
        } catch { cwd = null }
        if (!cwd && live.header && typeof live.header.cwd === 'string') cwd = live.header.cwd
      }
      if ((!cwd || typeof cwd !== 'string') && query && typeof query.observeSession === 'function') {
        let obs = null
        try {
          obs = await query.observeSession(sessionId, { projectionMode: 'none' })
          if (obs && obs.header && typeof obs.header.cwd === 'string') cwd = obs.header.cwd
        } catch { cwd = null } finally { disposeObservation(obs) }
      }
      if (query && typeof query.readTitle === 'function') {
        try {
          const snap = await query.readTitle(sessionId)
          if (snap && typeof snap.title === 'string') title = snap.title
        } catch { title = null }
      }
    } catch { /* best effort: keep whatever title/cwd was already resolved */ }
    // cwd must be an existing directory; a missing/invalid cwd only nulls cwd
    // (title still flows to the snapshot). send keeps rejecting null cwd.
    let validCwd = null
    if (typeof cwd === 'string' && cwd) {
      try { if (fs.statSync(cwd).isDirectory()) validCwd = cwd } catch { validCwd = null }
    }
    const result = {
      id: sessionId,
      cwd: validCwd,
      title: typeof title === 'string' && title ? title : null,
    }
    cache.set(sessionId, { at: now, value: result })
    if (cache.size > 200) {
      for (const [key, entry] of cache) {
        if (now - entry.at > 60000) cache.delete(key)
      }
    }
    return result
  }

  const baseResource = createResource(store, {
    getPort: () => ctx.webServer.port,
    getProtocol: () => ctx.webServer.protocol,
  }, {
    relayPath,
    assetsDir: path.join(PLUGIN_DIR, 'assets'),
    resolveSession: (sessionId) => resolveSessionInfo(sessionId, false),
    describeSession: (sessionId) => resolveSessionInfo(sessionId, true),
  })

  // --- v3 Group Chat + Shared Memory + Auto-Call (optional services, never static inject) ---
  // v8 rooms: rooms-index.json + rooms/ are the single runtime source of
  // truth; the legacy groups-index.json is migrated once and sealed as backup.
  const groupStore = createGroupStore(resolveGroupDir(config), { layout: 'rooms' })
  let currentRelayBridge = serviceOf(ctx, 'dshRelayGroupBridge') || null

  // v20 Phase 2 + v22: on-demand read-only DM progress projector shared by the route
  // (3s TTL cache) and the runner's cross-member [群聊同步] injection (no cache,
  // <= 1500ms budget, silent degradation). Four read-only sources:
  //  - DeepSeek: passive sessionController.events(S) tail (does not activate S)
  //  - Gemini: bridgeStore.snapshotSession(S)
  //  - 出差 DS: loopback GET /dsh-relay/api/snapshot?dsh_session_id=S
  //  - ChatGPT: only the current anchor's panel history.
  function getLoopbackOrigin() {
    const { port, protocol } = ctx.webServer
    if (!Number.isInteger(port) || port <= 0) return ''
    return `${protocol || 'http:'}//127.0.0.1:${port}`
  }
  const dmProgress = createDmProgressService({
    store: groupStore,
    getDeepSeekEvents: async (sessionId) => {
      const sc = serviceOf(ctx, 'sessionController')
      if (!sc || typeof sc.events !== 'function') throw new Error('sessionController events unavailable')
      const resp = await sc.events({ address: { kind: 'session', sessionId }, maxMessages: 60 })
      return Array.isArray(resp?.records) ? resp.records : (Array.isArray(resp) ? resp : [])
    },
    getGeminiSnapshot: (sessionId) => (store && typeof store.snapshotSession === 'function' ? store.snapshotSession(sessionId) : null),
    getLoopbackOrigin,
    // v22: read-only ChatGPT (Codex) DM progress source. Opt-in so unit tests
    // that omit it keep the legacy 3-source view; the Host always passes it.
    getCodexSnapshot: anchor => codexHost.snapshotTurns(anchor),
  })

  async function resolveDefaultGroupCwd() {
    try {
      const wd = serviceOf(ctx, 'workingDirectory')
      const def = wd && typeof wd.defaultDirectory === 'string' ? wd.defaultDirectory : null
      if (def && path.isAbsolute(def) && fs.statSync(def).isDirectory()) return def
    } catch { /* fall through */ }
    try {
      const wr = serviceOf(ctx, 'workspaceRegistry')
      if (wr && typeof wr.list === 'function') {
        const listed = await wr.list()
        const items = Array.isArray(listed) ? listed : (Array.isArray(listed?.items) ? listed.items : [])
        for (const item of items) {
          const p = typeof item?.path === 'string' ? item.path : ''
          if (p && path.isAbsolute(p)) {
            try { if (fs.statSync(p).isDirectory()) return p } catch { /* skip */ }
          }
        }
      }
    } catch { /* fall through */ }
    const existingGroups = groupStore.listGroupSummaries()
    for (const g of existingGroups) {
      const meta = groupStore.getGroupMeta(g.id)
      if (meta?.cwd && path.isAbsolute(meta.cwd)) {
        try { if (fs.statSync(meta.cwd).isDirectory()) return meta.cwd } catch { /* skip */ }
      }
    }
    try {
      const p = process.cwd()
      if (p && path.isAbsolute(p) && fs.statSync(p).isDirectory()) return p
    } catch { /* ignore */ }
    return null
  }

  async function createGroupHub(cwd) {
    const sc = serviceOf(ctx, 'sessionController')
    if (!sc || typeof sc.create !== 'function') {
      throw new Error('sessionController unavailable')
    }
    return await sc.create({ cwd })
  }

  // Shared Codex real-time quota probe for the peak/valley coding router and
  // the ChatGPT panel quota endpoint (single-flight + 60s cache inside).
  const codexQuota = createCodexQuotaProbe()

  // --- ChatGPT (Codex) private-chat Host + resource ---
  // State lives in <codexBridgeDir>/codex-panel-dm.json keyed by dm:<anchor>;
  // the cwd is always resolved by the Host from the anchor DSH session.
  const codexHost = createCodexPanelHost({
    bridgeDir: codexBridgeDir,
    quotaProbe: codexQuota,
    resolveCwdForSession: async (sessionId) => {
      if (typeof sessionId !== 'string' || !sessionId) return null
      try {
        const info = await resolveSessionInfo(sessionId, true)
        return info && typeof info.cwd === 'string' && info.cwd ? info.cwd : null
      } catch { return null }
    },
  })
  const groupRunner = createGroupRunner({
    codexPanel: codexHost,
    store: groupStore,
    adapters: {
      // getLlm lets the adapter validate the session-local effort via
      // llm.resolveCallConfig before agent.model.select (never selectModel,
      // which would persist a global default selection).
      deepseek: createDeepSeekAdapter(() => serviceOf(ctx, 'sessionController'), {
        getSubagents: () => serviceOf(ctx, 'subagents'),
        getLlm: () => serviceOf(ctx, 'llm'),
        // v22 polish: detect running background child sessions so the group
        // turn does not finalize early while the main agent is idle.
        listSessions: async () => {
          const sc = serviceOf(ctx, 'sessionController')
          if (sc && typeof sc.list === 'function') return await sc.list()
          const sessions = serviceOf(ctx, 'sessions')
          if (sessions && typeof sessions.list === 'function') return await sessions.list()
          return []
        },
      }),
      relay: createRelayAdapter(() => currentRelayBridge),
      gemini: createGeminiAdapter({ relayPath, bridgeStore: store }),
      codex: createCodexAdapter({}),
    },
    createHub: createGroupHub,
    resolveDefaultCwd: resolveDefaultGroupCwd,
    codexQuota,
    autoHandoffQuotaCheck: createHandoffQuotaCheck(getLoopbackOrigin, codexQuota),
    dmProgress,
    // v8: no automatic standalone group seeding; legacy group is migrated to
    // a room and native sessions are projected by the client.
    autoSeed: false,
  })

  try {
    if (typeof ctx.inject === 'function') {
      ctx.inject(['dshRelayGroupBridge'], (subCtx) => {
        const bridge = subCtx?.dshRelayGroupBridge ?? serviceOf(subCtx, 'dshRelayGroupBridge')
        currentRelayBridge = bridge || null
        if (typeof subCtx.effect === 'function') {
          subCtx.effect(() => () => {
            if (currentRelayBridge === bridge) currentRelayBridge = null
          })
        }
      })
    }
  } catch { /* optional bridge */ }

  const geminiWebBridge = createGeminiWebBridge({
    store: groupStore, dir: resolveGroupDir(config), pluginVersion: readPluginVersion(), port: config?.geminiWebBridgePort,
  })
  const groupResource = createGroupResource({
    geminiWebBridge,
    store: groupStore,
    runner: groupRunner,
    resolveCwdForSession: async (sessionId) => {
      if (typeof sessionId !== 'string' || !sessionId) return null
      try {
        const info = await resolveSessionInfo(sessionId, true)
        return info && typeof info.cwd === 'string' && info.cwd ? info.cwd : null
      } catch { return null }
    },
    // Read-only accessor for the optional relay bridge (for GET /api/inbox).
    // The method itself is optional: missing bridge/listPending degrades to
    // skipping remote items without errors.
    peekGemini: anchor => store.peekActivity(anchor),
    peekCodex: anchor => codexHost.peekActivity(anchor),
    getRelayBridge: () => currentRelayBridge,
    dmProgress,
    server: {
      getPort: () => ctx.webServer.port,
      getProtocol: () => ctx.webServer.protocol,
    },
  })

  const codexResource = createCodexPanelResource({
    host: codexHost,
    server: {
      getPort: () => ctx.webServer.port,
      getProtocol: () => ctx.webServer.protocol,
    },
  })

  // Read-only runtime diagnostic snapshot written atomically to
  // `<bridgeDir>/desktop-diag.json` for local agent inspection.
  const diagStore = createDiagStore(bridgeDir, { pluginVersion: readPluginVersion() })
  function refreshHostDiag() {
    let roomsCount = 0
    try { roomsCount = groupStore.listGroupSummaries().length } catch { roomsCount = 0 }
    let codexFlags = null
    try { codexFlags = typeof codexHost.getDiagFlags === 'function' ? codexHost.getDiagFlags({ probe: false }) : null } catch { codexFlags = null }
    diagStore.updateHost({
      web_protocol: typeof ctx.webServer?.protocol === 'string' ? ctx.webServer.protocol : 'http:',
      web_port: Number.isInteger(ctx.webServer?.port) ? ctx.webServer.port : null,
      rooms_count: roomsCount,
      // Redacted ChatGPT readiness booleans only; never accountId/token/path.
      codex_available: codexFlags ? codexFlags.codex_available : null,
      codex_logged_in: codexFlags ? codexFlags.codex_logged_in : null,
      codex_quota_ok: codexFlags ? codexFlags.codex_quota_ok : null,
      services: {
        webServer: !!serviceOf(ctx, 'webServer'),
        sessions: !!serviceOf(ctx, 'sessions'),
        sessionController: !!serviceOf(ctx, 'sessionController'),
        workingDirectory: !!serviceOf(ctx, 'workingDirectory'),
        workspaceRegistry: !!serviceOf(ctx, 'workspaceRegistry'),
        llm: !!serviceOf(ctx, 'llm'),
        dshRelayGroupBridge: !!currentRelayBridge,
      },
    })
  }
  const diagResource = createDiagResource({
    diagStore,
    refreshHost: refreshHostDiag,
    server: {
      getPort: () => ctx.webServer.port,
      getProtocol: () => ctx.webServer.protocol,
    },
  })

  const resource = async (request) => {
    try {
      const u = new URL(request.url)
      const sub = u.pathname.startsWith(ROUTE_PREFIX) ? u.pathname.slice(ROUTE_PREFIX.length) : u.pathname
      if (sub === '/api/diag' || sub === '/api/diag/report') return await diagResource(request)
      if (sub.startsWith('/api/codex/')) return await codexResource(request)
      if (sub.startsWith('/api/gemini-web/') || sub.startsWith('/api/group/') || sub.startsWith('/api/rooms/') || sub.startsWith('/api/employees/') || sub === '/api/employees'
        || sub === '/api/personas' || sub.startsWith('/api/personas/') || sub === '/api/role-templates' || sub.startsWith('/api/role-templates/')
        || sub === '/api/inbox' || sub === '/api/gemini/quota') return await groupResource(request)
    } catch { /* let baseResource handle malformed URL */ }
    return await baseResource(request)
  }

  // DSH webServer only sends GET/HEAD to `resource` routes; POST write
  // endpoints are exact `handler` routes backed by the same resource logic.
  const nodeHandler = createNodeHandler(resource)
  const WRITE_PATHS = [
    ROUTE_PREFIX + '/api/gemini/send',
    ROUTE_PREFIX + '/api/gemini/cancel',
    ROUTE_PREFIX + '/api/gemini/new',
    ROUTE_PREFIX + '/api/codex/send',
    ROUTE_PREFIX + '/api/codex/cancel',
    ROUTE_PREFIX + '/api/codex/reset',
    DIAG_WRITE_PATH,
    ...GROUP_WRITE_PATHS,
  ]
  // GROUP_WRITE_PATHS also lists the Codex writes; register each path once.
  const UNIQUE_WRITE_PATHS = Array.from(new Set(WRITE_PATHS))
  ctx.effect(() => {
    refreshHostDiag()
    const disposers = []
    disposers.push(ctx.webServer.register({
      kind: 'prefix',
      path: ROUTE_PREFIX,
      auth: 'required',
      resource,
    }))
    for (const routePath of UNIQUE_WRITE_PATHS) {
      disposers.push(ctx.webServer.register({
        kind: 'exact',
        path: routePath,
        auth: 'required',
        handler: nodeHandler,
      }))
    }
    void geminiWebBridge.start()
    return () => {
      geminiWebBridge.close()
      groupRunner.stop()
      try {
        const p = codexHost.dispose()
        if (p && typeof p.catch === 'function') p.catch(() => {})
      } catch { /* releasing Codex tasks is best effort */ }
      for (const dispose of disposers.reverse()) {
        try { if (typeof dispose === 'function') dispose() } catch { /* ignore */ }
      }
    }
  }, 'agy-panel: employee center + observability routes')
}
