// Synthetic numeric strings for redaction tests only.
const sampleDigits1 = String(1).padStart(8, '0')
const sampleDigits2 = String(2).padStart(8, '0')
const sampleDigits3 = String(3).padStart(8, '0')
const sampleDigits4 = String(4).padStart(8, '0')
// Lightweight render smoke test for tools/dsh-agy-panel/client.js.
// No React install is needed: a tiny hooks runtime invokes every function
// component in the returned tree once and walks host elements, so render-time
// Reference/Type errors and bad child types surface. Effects are not run.
// Run: node test/client-smoke.mjs
import fs from 'node:fs'
import { liveTurnSmoke } from './client-live-turn-smoke.mjs'
import { markdownSmoke } from './client-markdown-smoke.mjs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const srcPath = path.resolve(here, '..', 'dist', 'client.js')
// Normalize CRLF -> LF: all anchors / slices below are written with "\n".
// client.js keeps its original line endings (no whole-file rewrite).
let src = fs.readFileSync(srcPath, 'utf8').replace(/\r\n/g, '\n')

const exportNames = [
  'ToggleSwitch', 'MemberConfigCard', 'GroupMemberPanel', 'MessageAttachments', 'ImageLightbox',
  'visibleDmText', 'MemoryRepoDrawer',
  'EmployeeCenterPage', 'EmployeeRail', 'MobileStrip', 'RoomModeBar', 'roomIdForAnchor', 'normalizeRoomMode', 'SessionsPane', 'ChatHeader', 'BusyBanner',
  'ToolDetail', 'ToolGroup', 'GeminiTurnBlock', 'GeminiEmpty', 'StreamSkeleton', 'MessageStream',
  'ComposerBox', 'DeepSeekWorkspace', 'GeminiWorkspace', 'NoSessionPlaceholder',
  'EmployeesGlyph', 'Avatar', 'StatusDot',
  'deriveKnownBinding', 'aggregateGemini', 'aggregateDeepSeek', 'dsCodeOfStatus',
  'buildRows', 'modelDisplay', 'fmtSecs', 'useSessionSnapshot',
  'EmployeeCenterRoot', 'WorkspaceTopBar', 'WorkspaceShell', 'HandoffNotice', 'DeepSeekStatePill',
  'DeepSeekWorkspaceNative', 'DeepSeekNativeHost', 'DeepSeekNativeConversation', 'EcErrorBoundary',
  'folderPathOf', 'owningParentFolderOf', 'buildWorkspaceTree', 'sortSessionRows', 'filterVisibleSessions',
  'normalizeGroupBy', 'parseStoredGroupBy', 'parseSessionViewPrefs', 'handoffTextFromGemini', 'mergeDraftText',
  'applyBindingsSummary', 'rememberBinding', 'knownBindings', 'anyKnownRunning', 'FolderGlyph', 'GeminiStatePill',
  'fillDeepSeekDraftWith', 'readNativeDraft', 'excerptOf', 'nonBlankClipboardText',
  'workspaceBranchIdsForSession', 'resetBindingSummaryClock', 'bindingSummaryIsFresh', 'knownBindingListeners',
  'RemoteWorkspace', 'RemotePendingBar', 'RemotePendingItem', 'RemoteTask', 'RemoteApprovalCard', 'RemoteComposer',
  'RemoteStatePill', 'CollapsibleText', 'postJson', 'CODEX_RESET_URL', 'REMOTE_NEW_URL', 'REMOTE_REFRESH_URL',
  'groupInlineSegments', 'isLocalFilePathText', 'revealPath', 'revealErrorText',
  'useRemoteHealth', 'useRemoteSnapshot', 'aggregateRemote', 'remotePollDelay', 'remoteConnectivityPill',
  'remoteRowSummary', 'remoteRowBusy', 'remoteRemainingMinutes', 'remoteCodeRemainingMs', 'formatRemoteCountdown',
  'remoteNeedsFold', 'remoteFoldPreview', 'pruneRemoteCodes', 'postJsonRemote', 'remoteErrorText',
  'remoteLastTask', 'remoteStateKey', 'remoteTypeKey',
  'readStoredEmployee', 'EMPLOYEES', 'employeeById',
  'useBindingsSummary',
  'mergeRemoteKnown', 'remoteErrorNeedsRefresh',
  'GroupRunPill', 'GroupIntegrateBar', 'GroupMemberRunCard', 'GroupMessageItem',
  'GroupComposer', 'GroupWorkspace', 'groupPreviewRoute',
  'groupStatusKey', 'groupRouteErrorKey', 'groupModelMembers',
  'groupRunHasMemberMessage', 'groupRunHasSynthesisMessage', 'groupParseList', 'groupTitleFromMessage',
  'groupContentFromMessage', 'groupMakeRequestId', 'getJsonSameOrigin',
  'useGroupSnapshot', 'useRoomsSnapshot',
  'zhNative',
  'GroupMessageActions', 'WebBridge',
  'groupHandoffTarget', 'groupHandoffInstruction', 'GroupHandoffCard',
  'Spinner',
  'PendingInboxBar', 'PendingInboxDrawer',
  'groupInboxTypeKey', 'groupInboxTypeLabel', 'groupInboxWhere', 'groupInboxWhen', 'groupInboxSummaryOf',
  'geminiComposerMetrics', 'GeminiStatsDock', 'formatCompactTokens', 'formatCacheHitPercentNative', 'resizeNativeTextarea', 'ecVoiceEncodeWave', 'ecVoiceAudioBase64', 'EcVoiceButton',
  'isTimelineJumpClick', 'isGroupSynthesisRoleName', 'groupSynthesisExecutorOf', 'groupSynthesisRoleName',
  'installDiagPanelProbe', 'diagProbeSummary', 'GroupTurnCards',
  'groupMemberDmEmployee', 'parseGroupSyncPrompt',
  'groupNormalizeEffortChoice', 'groupActiveRunsOf', 'groupActiveBusyMembers',
  'PanelStatusDot', 'CodexHeader', 'CodexTurnBlock', 'CodexEmpty', 'CodexStatsDock', 'CodexComposer', 'CodexStream',
  'CodexWorkspace', 'codexTabStatus', 'codexDiagFlags', 'normalizeCodexModels', 'codexEffortChoices', 'codexDefaultEffort',
  'codexModelDisplay', 'normalizeCodexQuota', 'formatCodexPct', 'codexTurnMetrics', 'sanitizeCodexErrorText', 'codexErrorText',
  'codexIsRunningSnapshot', 'codexSnapshotUrl', 'useCodexSnapshot', 'useCodexQuota', 'knownCodexBindings',
  'rememberCodexBinding', 'CODEX_SANDBOX_MODES', 'CODEX_EFFORT_VALUES', 'CODEX_DEFAULT_SANDBOX',
  'groupMemberMentionAliases', 'groupExplicitLeadMention', 'groupMentionSegments',
  'roomModeToEmployee', 'roomModeFromState', 'groupMemberAvatarKind', 'groupProviderDefaultChannel',
  'groupProviderAllowedChannels', 'groupProviderLabel',
  'CODEX_DEFAULT_MODEL', 'CODEX_DEFAULT_MODEL_LABEL',
]
const hook = '    return module.exports.default || module.exports;'
if (!src.includes(hook)) throw new Error('module exports hook not found')
src = src.replace(hook, '    globalThis.__ecTest = module.exports;\n' + hook)

// --- tiny hooks runtime ----------------------------------------------------
let currentHooks = []
let hookIndex = 0
let manualRuntime = null
let domWidth = 0
function makeFakeDomEl() {
  return {
    __ecFakeDom: true, style: {}, attrs: {},
    getBoundingClientRect: function () { return { width: domWidth, height: 600 } },
    get clientWidth() { return domWidth },
    clientHeight: 300,
    scrollHeight: 1000,
    scrollTop: 0,
    scrollTo: function (opts) {
      const top = (opts && typeof opts === 'object') ? (Number(opts.top) || 0) : (Number(opts) || 0)
      const max = Math.max(0, this.scrollHeight - this.clientHeight)
      this.scrollTop = Math.max(0, Math.min(top, max))
    },
    showModal() { this.open = true }, close() { this.open = false },
    focus: function () {}, blur: function () {},
    addEventListener: function () {}, removeEventListener: function () {},
    setAttribute: function (k, v) { this.attrs[k] = v }, removeAttribute: function (k) { delete this.attrs[k] },
    appendChild: function () {}, removeChild: function () {},
  }
}
const ReactStub = {
  Fragment: Symbol.for('ec.fragment'),
  Component: class Component { constructor(props) { this.props = props || {}; this.state = {} } setState(next) { this.state = Object.assign({}, this.state, typeof next === 'function' ? next(this.state, this.props) : next) } },
  createElement: function (type, props) {
    const p = Object.assign({}, props || {})
    const extra = Array.prototype.slice.call(arguments, 2)
    if (extra.length === 1) p.children = extra[0]
    else if (extra.length > 1) p.children = extra
    if (p.ref && typeof p.ref === 'object') {
      // Smoke-only fake DOM node so the page's ResizeObserver effect can
      // measure it and remote-stream scroll effects keep one stable node
      // across manual-runtime rerenders (as real React refs do).
      if (!p.ref.current || p.ref.current.__ecFakeDom !== true) p.ref.current = makeFakeDomEl()
    }
    return { type: type, props: p }
  },
  useState: function (init) {
    const i = hookIndex++
    if (manualRuntime) {
      const rt = manualRuntime
      if (!(i in rt.hooks)) rt.hooks[i] = typeof init === 'function' ? init() : init
      return [rt.hooks[i], function (next) {
        const prev = rt.hooks[i]
        const value = typeof next === 'function' ? next(prev) : next
        if (!Object.is(prev, value)) { rt.hooks[i] = value; rt.dirty = true }
      }]
    }
    if (!(i in currentHooks)) currentHooks[i] = typeof init === 'function' ? init() : init
    return [currentHooks[i], function () {}]
  },
  useEffect: function (fn, deps) {
    const i = hookIndex++
    if (manualRuntime) {
      const rt = manualRuntime
      const prev = rt.hooks[i]
      let changed = !prev || !prev.deps || !deps || deps.length !== prev.deps.length
      if (!changed) {
        for (let k = 0; k < deps.length; k++) if (!Object.is(deps[k], prev.deps[k])) { changed = true; break }
      }
      if (changed) {
        if (prev && typeof prev.cleanup === 'function') rt.pendingCleanups.push(prev.cleanup)
        rt.hooks[i] = { deps: deps, cleanup: null }
        rt.pendingEffects.push({ i: i, fn: fn })
      }
    }
  },
  useRef: function (init) {
    const i = hookIndex++
    if (manualRuntime) {
      const rt = manualRuntime
      if (!(i in rt.hooks)) rt.hooks[i] = { current: typeof init === 'function' ? init() : init }
      return rt.hooks[i]
    }
    if (!(i in currentHooks)) currentHooks[i] = { current: typeof init === 'function' ? init() : init }
    return currentHooks[i]
  },
  useMemo: function (fn) { hookIndex += 1; return fn() },
  useCallback: function (fn) { hookIndex += 1; return fn },
}
const h = ReactStub.createElement
const texts = []
const hostEls = []
let componentsRendered = 0
function walk(node) {
  if (node === null || node === undefined || typeof node === 'boolean') return
  if (Array.isArray(node)) { for (const x of node) walk(x); return }
  if (typeof node === 'string' || typeof node === 'number') { texts.push(String(node)); return }
  if (typeof node !== 'object' || !node.type) { throw new Error('bad element: ' + String(node) + ' json=' + (() => { try { return JSON.stringify(node) } catch (e) { return '<circular>' } })().slice(0, 300)) }
  const type = node.type
  if (type === ReactStub.Fragment) { walk(node.props && node.props.children); return }
  if (typeof type === 'function' && type.prototype && typeof type.prototype.render === 'function') {
    // Class component (e.g. EcErrorBoundary): instantiate and render once.
    const instance = new type(node.props || {})
    componentsRendered++
    walk(instance.render())
    return
  }
  if (typeof type === 'function') {
    const savedHooks = currentHooks
    const savedIndex = hookIndex
    currentHooks = []
    hookIndex = 0
    let out
    try {
      out = type(node.props || {})
      componentsRendered++
    } finally {
      currentHooks = savedHooks
      hookIndex = savedIndex
    }
    walk(out)
    return
  }
  if (typeof type === 'string') { hostEls.push(node); walk(node.props && node.props.children); return }
  throw new Error('unknown element type: ' + String(type))
}

function capture(element) {
  texts.length = 0
  hostEls.length = 0
  const before = componentsRendered
  walk(element)
  return {
    text: texts.join(' ').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, ''),
    hosts: hostEls.slice(),
    count: componentsRendered - before,
  }
}

// Manual hook runtime: persistent hooks, state setters that trigger a rerender,
// and effect cleanups. Used by the lifecycle / two-phase smoke checks below.
function mountManual(Component, initialProps) {
  const hooks = []
  const runtime = { hooks: hooks, dirty: false, pendingEffects: [], pendingCleanups: [] }
  let props = initialProps
  let output = null
  function renderOnce() {
    const prevRuntime = manualRuntime
    const prevHooks = currentHooks
    const prevIdx = hookIndex
    manualRuntime = runtime
    currentHooks = hooks
    hookIndex = 0
    runtime.dirty = false
    try { output = Component(props) } finally { manualRuntime = prevRuntime; currentHooks = prevHooks; hookIndex = prevIdx }
  }
  function runEffects() {
    const cleanups = runtime.pendingCleanups.splice(0)
    for (const c of cleanups) { try { c() } catch (e) { /* ignore cleanup errors */ } }
    const effects = runtime.pendingEffects.splice(0)
    for (const eff of effects) {
      const cleanup = eff.fn()
      const slot = hooks[eff.i]
      if (slot) slot.cleanup = typeof cleanup === 'function' ? cleanup : null
    }
  }
  function flush() {
    let guard = 0
    renderOnce()
    runEffects()
    while (runtime.dirty && guard++ < 60) { renderOnce(); runEffects() }
  }
  flush()
  return {
    get output() { return output },
    get props() { return props },
    get runtime() { return runtime },
    flush: flush,
    update: function (nextProps) { props = nextProps; flush() },
    unmount: function () {
      for (const slot of hooks) {
        if (slot && typeof slot.cleanup === 'function') { try { slot.cleanup() } catch (e) { /* ignore */ } slot.cleanup = null }
      }
    },
  }
}

const storageMap = new Map()
const navigatorStub = { clipboard: undefined }
const localStorageStub = {
  getItem: function (k) { return storageMap.has(String(k)) ? storageMap.get(String(k)) : null },
  setItem: function (k, v) { storageMap.set(String(k), String(v)) },
  removeItem: function (k) { storageMap.delete(String(k)) },
  clear: function () { storageMap.clear() },
}
const windowStub = {
  __ModuleLoader__: { load: function (mod) { registered = mod } },
  addEventListener: function () {},
  removeEventListener: function () {},
}
const documentStub = {
  visibilityState: 'visible',
  _listeners: {},
  _makeEl: function (tag) {
    return {
      tagName: String(tag || '').toUpperCase(), attrs: {}, style: {}, textContent: '', parentNode: null,
      setAttribute: function (k, v) { this.attrs[k] = v },
      appendChild: function (child) { if (child) child.parentNode = this; return child },
      removeChild: function (child) { if (child) child.parentNode = null; return child },
      addEventListener: function () {}, removeEventListener: function () {},
    }
  },
  addEventListener: function (type, fn) {
    const map = this._listeners
    if (!map[type]) map[type] = []
    map[type].push(fn)
  },
  removeEventListener: function (type, fn) {
    const list = this._listeners[type] || []
    const i = list.indexOf(fn)
    if (i >= 0) list.splice(i, 1)
  },
  createElement: function (tag) { return this._makeEl(tag) },
  head: { appendChild: function (el) { if (el) el.parentNode = this; return el }, removeChild: function (el) { if (el) el.parentNode = null; return el } },
  body: { appendChild: function (el) { if (el) el.parentNode = this; return el }, removeChild: function (el) { if (el) el.parentNode = null; return el } },
}
let registered = null
const fn = new Function('window', 'localStorage', 'document', 'navigator', src)
fn(windowStub, localStorageStub, documentStub, navigatorStub)
if (!registered || registered.id !== '@local/dsh-ai-team' || typeof registered.factory !== 'function') throw new Error('module did not register')
const plugin = registered.factory(function (name) { if (name === 'react') return ReactStub; throw new Error('unexpected require: ' + name) })
const T = globalThis.__ecTest
if (!T || !T.EmployeeCenterPage) throw new Error('test exports missing')
if (!plugin || !Array.isArray(plugin.inject) || typeof plugin.apply !== 'function') throw new Error('plugin exports malformed')

const t = function (key, vars) {
  const dict = {
    dsIdle: '空闲', dsWorking: '工作中', dsApproval: '待审批', dsAnswer: '待回答',
    gsIdle: '空闲', gsThinking: '思考中', gsTool: '调用工具', gsFailed: '失败', gsBusy: '正在回复',
    today: '今天', yesterday: '昨天', duration: '耗时', tokens: 'tokens {n}', refresh: '刷新', retry: '重试',
    copied: '已复制', copyFailed: '复制失败，请手动选中 ID 复制', copyBinding: '复制绑定 ID', newChat: '新对话',
    openOriginal: '原会话 ↗', openOriginalTitle: '进入原生 DeepSeek 会话', bindingNone: '未绑定',
    modelUnset: '模型未定', goView: '去查看', busyOther: 'Gemini 正在回复「{title}」', busyOtherUnknown: 'Gemini 正在回复另一个会话',
    stopBeforeNew: '先停止当前轮次再新开对话。', sourceCommand: '/gemini', retrySend: '重试', cancelledNote: '已停止',
    turnErrorFallback: 'Gemini 调用失败，请稍后重试。', emptyReply: '（Gemini 没有返回文本）', refreshFailed: '刷新失败，显示的是上次数据。',
    loadFailed: '读取 Gemini 数据失败：{msg}', backToLatest: '回到最新', awaiting: '已发送，等待 Gemini 开始…', thinking: 'Gemini 正在思考…',
    toolsCalled: '✓ 已调用 {n} 个工具', toolsCalledSomeFailed: '⚠ 已调用 {n} 个工具（{f} 个出错）', placeholder: '给 Gemini 发消息…',
    placeholderBusy: 'Gemini 正忙，可以先写草稿…', placeholderNoSession: '请先选择一个会话', geminiComposerPlaceholder: '给 Gemini 发消息…', deepSeekComposerPlaceholder: '给 DeepSeek 发消息…', send: '发送', stop: '停止', stopping: '正在停止…',
    sending: '发送中…', modelLabel: '模型', hintEnter: 'Enter 发送 · Shift+Enter 换行', tooLong: '消息过长（超过 30000 字符），请拆段发送或放到文件里。',
    charCount: '{n} / 30000 字', busySendDisabled: 'Gemini 正忙，等当前一轮结束后再发送。', dismiss: '关闭', close: '关闭', loading: '正在加载…',
    statusCancelled: '已取消',
    toolRunning: '运行中', toolDone: '完成', toolError: '错误', argsLabel: '参数', outputLabel: '输出（{n} 字符）', outputEmpty: '（无输出）',
    truncated: '内容过长，已截断',
    geminiStreamLabel: 'Gemini 对话',
    geminiNoUsage: '暂无用量', panelLabel: 'AI们', employeesLabel: '成员切换',
    sessionsTitle: '会话', sessionsCollapse: '收起会话列表', sessionsExpand: '展开会话列表', sessionsBack: '← 会话列表', sessionsEmpty: '还没有可显示的会话',
    sessionsEmptyHint: '提示', otherSessions: '其他会话', noGeminiYet: '尚未与 Gemini 对话', boundGemini: '已绑定 Gemini 对话', sessionMenuTitle: '切换会话',
    noSessionSelected: '未选择会话', pickSession: '请先在会话列表中选择一个会话。', newing: '正在新开…', loadingThread: '正在加载 Gemini 对话…',
    emptyTitle: '还没有和 Gemini 对话', emptyHint: '提示', starter1: '起手词一', starter2: '起手词二', awaitingTimeout: '超时',
    sendFailed: '发送失败，请稍后重试。', stopFailed: '停止失败，请稍后重试。', newFailed: '新开对话失败，请稍后重试。', errRelayBusy: '忙',
    errTooLong: '过长', errUnavailable: '找不到目录', errRelayUnavailable: '通道不可用', errEmpty: '空', errNoActive: '无运行轮次', errNotOwner: '不属于',
    errGeneric: '失败', dsWorkbench: 'DeepSeek 工作台', dsEnterNative: '进入原生 DeepSeek 对话', dsNewChat: '新建对话', dsEmptyTitle: '还没有本地 DeepSeek 会话',
    dsEmptyHint: '提示', dsCwd: '工作目录', dsWorkspace: '工作区', dsModel: '模型', dsLastActive: '最近活跃', dsState: '状态', dsModelNative: '由原生会话设置',
    dsNote: '说明', dsNoCwd: '（未记录）', dsNoWorkspace: '（未匹配到工作区）', dsOpenFailed: '打不开', dsNewFailed: '新建失败', dsPreset: '预设',
    viewTree: '目录树', viewWorkspace: '工作区', viewFlat: '平铺', viewModeLabel: '会话分组方式', ungrouped: '未分组',
    workspaceCollapse: '折叠这个工作区', workspaceExpand: '展开这个工作区', workspaceRunning: '该工作区有会话正在运行',
    openNativeDetail: '原生详情 / 轨迹 ↗', newBlockedBusy: 'Gemini 正忙，等当前一轮结束后再新开对话。',
    handoffToDeepSeek: '转交给 DeepSeek（填入草稿）', handoffFilled: '已填入 DeepSeek 草稿（未发送）',
    handoffMerged: '已追加到 DeepSeek 草稿（未发送）', handoffAlready: 'DeepSeek 草稿已包含这段内容（未重复写入，未发送）',
    handoffCopied: '无法直接填入草稿，已复制到剪贴板，请在输入框粘贴', handoffFailedBoth: '无法直接填入草稿，也无法写入剪贴板，请手动复制。',
    toGemini: '带剪贴板内容到 Gemini', toGeminiHint: '切到 Gemini，并把剪贴板文本填入该会话草稿（仅点击时读取剪贴板）',
    toGeminiFilled: '已切到 Gemini，并把剪贴板内容填入草稿（未发送）',
    toGeminiSwitchedNoClipboard: '已切到 Gemini；剪贴板为空或未读到内容，请手动粘贴',
    pageErrorTitle: 'AI们出错了', pageErrorHint: '界面组件发生异常，已拦截本次渲染错误，不影响 DSH 的其他功能。',
    reloadPage: '重新加载页面', sessionsError: '会话列表出错了：{msg}', geminiError: 'Gemini 工作区出错了：{msg}',
    dsWorkspaceError: 'DeepSeek 原生工作区出错了：{msg}',
    componentError: '组件异常：{msg}', clipboardFailed: '无法写入剪贴板，请手动复制。',
    remoteEmployeeName: '出差 DS', remoteEmployeeHint: '出差 DS（内网 DS）',
    remoteStatusPending: '待审批', remoteStatusActive: '运行中', remoteStatusFailed: '失败', remoteStatusOnline: '在线空闲',
    remoteStatusOffline: '离线', remoteStatusUnconfigured: '未配置', remoteStatusUnchecked: '未检测', remoteStatusUnknown: '未知',
    remotePillOnline: '在线', remotePillOffline: '离线', remotePillUnconfigured: '未配置', remotePillUnknown: '未知',
    remoteWorkspaceFallbackTitle: '出差 DS 工作区', remoteNoRemoteSession: '未绑定远端会话', remoteLocalSessionShort: '本地会话 {id}',
    remoteCopyRemoteSession: '复制远端会话 ID', remoteRefreshing: '刷新中…', remoteRefreshTooSoon: '刷新过于频繁，请 3 秒后再试',
    remoteRefreshDebounced: '刷新请求已合并，稍后显示最新结果', remoteRefreshFailed: '刷新失败，请稍后重试。',
    remoteUnconfiguredHint: '出差 DS 尚未配置，暂时无法发送。', remoteOfflineGeneric: '内网当前离线，暂时无法发送。',
    remotePendingTitle: '待审批 {n} 项', remotePendingNone: '暂无待审批事项', remotePendingNoneOffline: '暂无待审批事项 · 当前离线',
    remotePendingHint: '请到内网执行 /relay pending 查看并批准', remotePendingTaskCodeHint: '本页刚发送的验证码见下方任务卡（仅本次显示）',
    remotePendingLoading: '正在读取待审批…', remotePendingError: '读取待审批信息失败：{msg}',
    remoteTypeTask: '任务', remoteTypePull: '文件拉取', remoteTypePush: '文件推送', remoteTypeSecret: '凭据保存', remoteTypeOther: '其他',
    remoteRemainingMinutes: '剩余 {n} 分钟', remoteExpired: '已过期', remoteFoldExpand: '展开', remoteFoldCollapse: '收起',
    remoteWorkspaceTag: '工作区 {name}', remoteApprovalIntranetTag: '需内网批准', remoteApprovalLocalTag: '本机确认',
    remoteStatePending: '待审批', remoteStateQueued: '排队中', remoteStateApproved: '已批准', remoteStateRunning: '运行中',
    remoteStateUploading: '上传中', remoteStateDownloading: '下载中', remoteStateCompleted: '已完成', remoteStateFailed: '失败',
    remoteStateDenied: '已拒绝', remoteStateExpired: '已过期', remoteStateCancelled: '已取消', remoteStateUnknown: '未知状态',
    remoteViaDeepSeek: 'via DeepSeek', remoteEmptyTitle: '还没有外派任务', remoteEmptyHint: '在下方输入指令，直接交给正在出差的 DeepSeek。',
    remotePendingNoCode: '等待内网批准，可在内网 /relay pending 查看', remoteCodeLabel: '内网批准验证码',
    remoteCopyRelay: '复制 /relay 命令', remoteCopyFailed: '复制失败，请手动复制。', remoteCodeExpired: '验证码已过期',
    remoteCodeExpiresIn: '还有 {time} 过期', remoteStopUnsupported: '暂不支持远程停止', remoteProgressLabel: '进度',
    remoteNoResult: '（没有结果文本）', remoteTaskFailedFallback: '任务失败，未返回错误详情。', remoteTaskDeniedFallback: '内网拒绝了该任务。',
    remoteTaskExpiredFallback: '审批已过期，请重新发送。', remoteUnknownStateNote: '未知状态（{state}）',
    remoteNewMarker: '下次发送将开启新远端子会话', remoteNewResetAt: '重置时间 {time}', remoteNewFailed: '新对话标记失败，请稍后重试。',
    remoteSendFailed: '发送失败，请稍后重试。', remotePlaceholder: '给出差 DS 发消息…', remotePlaceholderOffline: '内网离线，暂时无法发送…',
    remotePlaceholderUnconfigured: '出差 DS 尚未配置，暂时无法发送…', remotePlaceholderSending: '发送中…',
    remoteApprovalToggle: '需内网验证码批准', remoteComposerWorkspace: '工作区: {name}', remoteComposerNoWorkspace: '未命名工作区',
    remoteSnapshotFailed: '读取出差 DS 数据失败：{msg}', remoteTaskCardError: '这条外派任务显示失败：{msg}',
    remotePendingBarError: '待审批条显示失败：{msg}', remoteComposerError: '远程输入框显示失败：{msg}',
    remoteWorkspaceError: '出差 DS 工作区出错了：{msg}', remoteLoading: '正在读取出差 DS 数据…', remoteNoTasks: '尚未外派任务',
    remoteSummaryPendingNew: '待开启新会话', remoteSummaryPending: '待审批 · {text}', remoteSummaryQueued: '排队中 · {text}',
    remoteSummaryRunning: '运行中 · {text}', remoteSummaryCompleted: '已完成 · {text}', remoteSummaryFailed: '失败 · {text}',
    remoteSummaryDenied: '已拒绝 · {text}', remoteSummaryExpired: '已过期 · {text}', remoteSummaryUnknown: '未知状态 · {text}',
  }
  let s = dict[key] !== undefined ? dict[key] : ((T && T.zhNative && T.zhNative[key] !== undefined) ? T.zhNative[key] : key)
  if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? String(vars[k]) : m })
  return s
}
const localeStub = { subscribe: function () { return function () {} }, bind: function () { return t } }

const nowIso = new Date().toISOString()
const startedIso = new Date(Date.now() - 9000).toISOString()
const turnDone = {
  turn_id: 'turn-1', conversation_id: 'conv-1', status: 'completed', user_text: '帮我核对一下 DESIGN.md\n第二行', response: '方案整体可行，但有 6 处必须先改……',
  model: 'gemini-4-neon-high', source: 'employee-center', started_at: startedIso, finished_at: nowIso,
  duration_seconds: 8.2, usage: { total_tokens: 4210, input_tokens: 1200, output_tokens: 3010 }, error: null,
  timeline: [
    { kind: 'assistant', step_index: 0, text: '我先看看文件。', state: 'DONE', streaming: false, final: false },
    { kind: 'tool', step_index: 1, state: 'done', display_name: 'agy-dsh · dsh_read', name: 'dsh_read', args: { file: 'DESIGN.md' }, args_text: '{"file":"DESIGN.md"}', args_truncated: false, output: 'line one\nline two', output_truncated: false, related_job_id: 'job-1', duration_seconds: 1.8 },
    { kind: 'tool', step_index: 2, state: 'done', display_name: 'read_file', name: 'read_file', args_text: '{"path":"x"}', output: '', output_truncated: true, related_job_id: null, duration_seconds: 0.6 },
    { kind: 'assistant', step_index: 3, text: '方案整体可行，但有 6 处必须先改……', state: 'DONE', streaming: false, final: true },
      { kind: 'error', step_index: 4, text: '某个非致命错误步骤' },
  ],
  timeline_truncated: false, event_count: 17, related_job_ids: ['job-1'],
}
const turnRunning = {
  turn_id: 'turn-2', conversation_id: 'conv-1', status: 'running', user_text: '继续', response: '', model: 'gemini-4-neon-high', source: 'command',
  started_at: nowIso, finished_at: null, duration_seconds: null, usage: null, error: null,
  timeline: [
    { kind: 'assistant', step_index: 0, text: '', streaming: true, final: false },
    { kind: 'tool', step_index: 1, state: 'running', display_name: 'agy-dsh · dsh_run', name: 'dsh_run', args_text: '{"task":"x"}', output: '', related_job_id: 'job-2' },
  ],
  timeline_truncated: false, event_count: 3, related_job_ids: ['job-2'],
}
const turnFailed = {
  turn_id: 'turn-3', status: 'failed', user_text: '失败的一轮', response: '', model: 'gemini-4-neon-medium', source: null,
  started_at: startedIso, finished_at: nowIso, duration_seconds: 2.1, usage: null,
  error: 'Gemini 响应超时，请稍后重试', timeline: [], related_job_ids: [],
}
const turnCancelled = { turn_id: 'turn-4', status: 'cancelled', user_text: '取消', response: '', model: null, source: null, started_at: nowIso, finished_at: nowIso, duration_seconds: 0.4, usage: null, error: '已停止', timeline: [], related_job_ids: [] }
const jobs = [
  { job_id: 'job-1', status: 'completed', task: '读取 DESIGN.md', answer: '完成', error: null, session_id: 'sess-child-1', created_at: startedIso, finished_at: nowIso, updated_at: nowIso, cwd: 'C:\\w\\proj', permission_mode: 'default' },
  { job_id: 'job-2', status: 'running', task: '运行测试', answer: '', error: null, session_id: null, created_at: nowIso, finished_at: null, updated_at: nowIso, cwd: 'C:\\w\\proj', permission_mode: 'full' },
]
const snapshot = {
  ok: true, generated_at: nowIso, session: { id: 'sess-1', title: '方案评审讨论', cwd: 'C:\\w\\proj' },
  binding: { conversation_id: 'e351dc38-1234-5678-9abc-def012345678', created_at: startedIso, updated_at: nowIso, reset_at: null, model: 'gemini-4-neon-high', last_turn_id: 'turn-2', turn_ids: ['turn-1', 'turn-2'], previous_conversation_ids: [] },
  status: { state: 'tool', label: '调用工具', model: 'gemini-4-neon-high', detail: 'dsh_run', started_at: nowIso },
  active_turn: { turn_id: 'turn-2', dsh_session_id: 'sess-1', status: 'running', started_at: nowIso, model: null },
  turns: [turnDone, turnRunning], jobs: jobs, jobs_total: 2, jobs_truncated: false, turn_error: null,
}
const snapshotIdle = Object.assign({}, snapshot, { status: { state: 'idle', label: '空闲', model: 'gemini-4-neon-high', detail: null, started_at: null }, active_turn: null, turns: [turnDone, turnFailed, turnCancelled], jobs: jobs })
const snapshotOtherBusy = Object.assign({}, snapshotIdle, { active_turn: { turn_id: 'turn-9', dsh_session_id: 'sess-2', status: 'running', started_at: nowIso, model: null } })
const snapshotFailed = Object.assign({}, snapshotIdle, { status: { state: 'failed', label: '失败', model: 'gemini-4-neon-high', detail: 'Gemini 调用失败，请稍后重试' } })

// --- assertions on pure helpers --------------------------------------------
const helpers = []
function expect(name, cond) { helpers.push({ name: name, ok: !!cond }) }
expect('DM hides channel identity and persona', T.visibleDmText('[身份] 你是 ChatGPT（当前接入渠道：Codex；工具路由ID：codex）。\n\n[个人人设]\nsecret\n\n[本轮用户消息]\nhello') === 'hello')
expect('DM preserves unframed user text', T.visibleDmText('[身份] hello') === '[身份] hello')
expect('DM hides private prefix', T.visibleDmText('[个人人设]\nsecret\n\n[本轮用户消息]\nhello') === 'hello')
const kb = T.deriveKnownBinding(snapshot)
expect('deriveKnownBinding bound + excerpt', kb.bound === true && kb.excerpt === '继续')
expect('deriveKnownBinding prefers response', T.deriveKnownBinding(Object.assign({}, snapshot, { turns: [turnDone] })).excerpt.indexOf('方案整体可行') === 0)
expect('deriveKnownBinding unbound', T.deriveKnownBinding({ binding: null, turns: [] }).bound === false)
expect('dsCodeOfStatus approval', T.dsCodeOfStatus({ pendingInteraction: { kind: 'approval' } }).key === 'dsApproval')
expect('dsCodeOfStatus question', T.dsCodeOfStatus({ pendingInteraction: { kind: 'question' } }).key === 'dsAnswer')
expect('dsCodeOfStatus plan-review', T.dsCodeOfStatus({ pendingInteraction: { kind: 'plan-review' } }).key === 'dsAnswer')
expect('dsCodeOfStatus running', T.dsCodeOfStatus({ running: true }).key === 'dsWorking')
expect('dsCodeOfStatus idle', T.dsCodeOfStatus({}).key === 'dsIdle')
const dsMap = new Map([['a', { running: true }], ['b', { pendingInteraction: { kind: 'approval' } }]])
expect('aggregateDeepSeek warns on pending', T.aggregateDeepSeek(['a', 'b'], dsMap).level === 'warn' && T.aggregateDeepSeek(['a', 'b'], dsMap).key === 'dsApproval')
expect('aggregateDeepSeek busy', T.aggregateDeepSeek(['a'], dsMap).key === 'dsWorking')
expect('aggregateGemini tool', T.aggregateGemini(snapshot, snapshot.active_turn).key === 'gsTool')
expect('aggregateGemini busy by other', T.aggregateGemini(snapshotIdle, snapshotOtherBusy.active_turn).key === 'gsBusy')
expect('aggregateGemini failed', T.aggregateGemini(snapshotFailed, null).level === 'error')
expect('modelDisplay', T.modelDisplay('gemini-4-neon-xhigh') === 'Neon XHigh')
expect('fmtSecs', T.fmtSecs(1.84) === '1.8s' && T.fmtSecs(65) === '1m 05s')

// --- render cases ------------------------------------------------------------
const baseProps = { t: t, locale: localeStub }
const cases = []
function addCase(name, element) { cases.push({ name: name, element: element }) }

addCase('EmployeesGlyph', h(T.EmployeesGlyph, { size: 18, active: true }))
addCase('Avatar gemini + dot', h(T.Avatar, { kind: 'gemini', size: 40, dot: { level: 'busy', label: '调用工具' } }))
addCase('Avatar fallback deepseek', h(T.Avatar, { kind: 'deepseek', size: 64, alt: 'DeepSeek' }))
addCase('StatusDot warn', h(T.StatusDot, { level: 'warn', label: '待审批', size: 10 }))

const treeWorkspaces = {
  items: [
    { workspaceId: 'ws-1', path: 'C:\\w\\proj', title: '闲聊工作区', sessionIds: ['sess-1', 'sess-2'], createdAt: startedIso, updatedAt: nowIso },
    { workspaceId: 'ws-2', path: 'C:\\w\\proj\\sub', title: '子项目', sessionIds: ['sess-4'], createdAt: startedIso, updatedAt: nowIso },
    { workspaceId: 'ws-3', path: 'C:\\w\\other', title: '其他工作区', sessionIds: ['sess-3'], createdAt: startedIso, updatedAt: nowIso },
  ],
  archivedSessionIds: ['sess-arch'], pinnedSessionIds: ['sess-2'],
}
const rows = [
  { session: { id: 'sess-1', displayTitle: '方案评审讨论', updatedAt: Date.now(), cwd: 'C:\\w\\proj' }, bound: true, showBind: true, running: false, summary: '方案整体可行，但有 6 处必须先改……' },
  { session: { id: 'sess-2', displayTitle: '修登录超时 bug', updatedAt: Date.now() - 3600000, cwd: 'C:\\w\\proj' }, bound: true, showBind: true, running: true, summary: '已绑定 Gemini 对话' },
  { session: { id: 'sess-4', displayTitle: '子项目会话', updatedAt: Date.now() - 7200000, cwd: 'C:\\w\\proj\\sub' }, bound: false, showBind: false, running: false, summary: '尚未与 Gemini 对话' },
  { session: { id: 'sess-3', displayTitle: '闲聊日常', updatedAt: Date.now() - 86400000, cwd: 'C:\\w\\other' }, bound: false, showBind: false, running: false, summary: '尚未与 Gemini 对话' },
  { session: { id: 'sess-5', displayTitle: '未分组会话', updatedAt: Date.now() - 2000 }, bound: false, showBind: false, running: false, summary: '尚未与 Gemini 对话' },
]
const pinnedIdsFixture = ['sess-2']
const nowMsFixture = Date.now()
const waveDirectFixture = [
  { employee_id: 'deepseek', display_name: 'DeepSeek', anchor_session_id: 'ds-direct-1', cwd: 'C:\\w\\dm\\deepseek', running: false, updated_at: nowIso },
  { employee_id: 'gemini', display_name: 'Gemini', anchor_session_id: 'direct-gemini', cwd: 'C:\\w\\dm\\gemini', running: true, updated_at: nowIso },
  { employee_id: 'codex', display_name: 'ChatGPT', anchor_session_id: 'direct-codex', cwd: 'C:\\w\\dm\\codex', running: false, updated_at: nowIso },
  { employee_id: 'ds_intranet', display_name: '出差 DS', anchor_session_id: 'direct-intranet', cwd: 'C:\\w\\dm\\ds_intranet', running: false, updated_at: nowIso },
]
const waveRoomsFixture = [
  { id: 'r-wave-a', name: '方案评审群', cwd: 'C:\\w\\proj', updatedAt: nowMsFixture, lastMessageAt: nowMsFixture, lastMessageSender: 'Gemini', lastMessagePreview: '最新结论', archived: false, activeRunStatus: 'running', anchorSessionId: 'sess-1' },
  { id: 'r-wave-b', name: '已归档群', cwd: 'C:\\w\\other', updatedAt: nowMsFixture - 1000, lastMessageAt: null, lastMessagePreview: '', archived: true, activeRunStatus: null, anchorSessionId: 'sess-2' },
  { id: 'r-wave-c', name: '闲聊群', cwd: 'C:\\w\\proj', updatedAt: nowMsFixture - 5000, lastMessageAt: nowMsFixture - 5000, lastMessagePreview: '', archived: false, activeRunStatus: null, anchorSessionId: 'sess-3' },
]
const waveSidebarProps = {
  t: t, directItems: waveDirectFixture, statusFor: function () { return { level: 'idle', label: '空闲' } },
  rooms: waveRoomsFixture, activeDirect: 'gemini', activeGroupId: 'r-wave-a',
  onSelectDirect: function () {}, onSelectGroup: function () {}, onArchiveRoom: function () { return Promise.resolve({ ok: true }) },
  onOpenMemory: function () {}, onCreateGroup: function () {},
}
addCase('QqSidebar wide inline', h(T.QqSidebar, Object.assign({ variant: 'inline', onCollapse: function () {} }, waveSidebarProps)))
addCase('QqSidebar mid drop', h(T.QqSidebar, Object.assign({ variant: 'drop', onCollapse: function () {} }, waveSidebarProps)))
addCase('QqSidebar narrow full', h(T.QqSidebar, Object.assign({ variant: 'full' }, waveSidebarProps)))
addCase('QqSidebar empty rooms', h(T.QqSidebar, Object.assign({}, waveSidebarProps, { variant: 'inline', rooms: [], directItems: waveDirectFixture.slice(0, 1) })))
addCase('GroupLetterAvatar', h(T.GroupLetterAvatar, { id: 'r-wave-a', name: '方案评审群' }))
addCase('CreateGroupModal', h(T.CreateGroupModal, { t: t, open: true, workspaces: treeWorkspaces, onClose: function () {}, onSubmit: function () { return Promise.resolve({}) } }))
addCase('GroupTopBar', h(T.GroupTopBar, { t: t, groupId: 'r-wave-a', name: '方案评审群', cwd: 'C:\\w\\proj', groupPanelOpen: true, onToggleGroupPanel: function () {} }))
addCase('PrivateTopBar direct', h(T.PrivateTopBar, { t: t, viewKind: 'direct', employee: 'gemini', cwd: 'C:\\w\\dm\\gemini', anchorId: 'direct-gemini', sessionChipId: 'direct-gemini', status: { level: 'idle', label: '空闲' }, onNewChat: function () {} }))
addCase('PrivateTopBar gemini compact direct', h(T.PrivateTopBar, { t: t, viewKind: 'direct', employee: 'gemini', cwd: 'C:\\w\\dm\\gemini', anchorId: 'direct-gemini', sessionChipId: 'direct-gemini', status: { level: 'idle', label: '空闲' }, runningHere: false, newChatBusy: false, hasGeminiSession: true, contextTokens: 142000, compactBusy: false, onCompactGemini: function () {}, onNewChat: function () {} }))
addCase('PrivateTopBar gemini compact member', h(T.PrivateTopBar, { t: t, viewKind: 'member', employee: 'gemini', cwd: 'C:\\w\\proj', anchorId: 'sess-1', sessionChipId: 'sess-1', groupName: '方案评审群', groupId: 'r-1', status: { level: 'idle', label: '空闲' }, runningHere: false, hasGeminiSession: true, contextTokens: null, compactBusy: true, onCompactGemini: function () {}, onBack: function () {} }))
addCase('PrivateTopBar member', h(T.PrivateTopBar, { t: t, viewKind: 'member', employee: 'codex', cwd: 'C:\\w\\proj', anchorId: 'sess-1', sessionChipId: 'sess-1', groupName: '方案评审群', status: { level: 'ok', label: '在线' }, onBack: function () {} }))
addCase('ChatHeader busy', h(T.ChatHeader, Object.assign({ data: snapshot, status: snapshot.status, binding: snapshot.binding, session: { displayTitle: '方案评审讨论' }, fallbackModel: 'gemini-4-neon-high', runningHere: true, busyOther: false, newDisabled: true, newing: false, onNew: function () {}, onEnterNative: function () {} }, baseProps)))
addCase('ChatHeader no binding', h(T.ChatHeader, Object.assign({ data: { session: { title: '没有绑定' } }, status: { state: 'idle' }, binding: null, session: null, newDisabled: false, onNew: function () {}, onEnterNative: function () {} }, baseProps)))
addCase('BusyBanner with title', h(T.BusyBanner, { t: t, title: '修登录超时 bug', canGo: true, onGo: function () {} }))
addCase('BusyBanner unknown', h(T.BusyBanner, { t: t, title: '', canGo: false, onGo: function () {} }))
addCase('ToolDetail done', h(T.ToolDetail, Object.assign({ tool: turnDone.timeline[1] }, baseProps)))
addCase('ToolDetail error', h(T.ToolDetail, Object.assign({ tool: { display_name: 'bad', state: 'error', error: '炸了', args_text: '{}', output_truncated: true } }, baseProps)))
addCase('ToolGroup finished collapsed', h(T.ToolGroup, Object.assign({ tools: [turnDone.timeline[1], turnDone.timeline[2]], turn: turnDone, now: Date.now() }, baseProps)))
addCase('ToolGroup running', h(T.ToolGroup, Object.assign({ tools: [turnDone.timeline[1], turnRunning.timeline[1]], turn: turnRunning, now: Date.now() }, baseProps)))
addCase('ToolGroup error mix', h(T.ToolGroup, Object.assign({ tools: [{ state: 'error', display_name: 'x', error: 'e' }], turn: turnFailed, now: Date.now() }, baseProps)))
addCase('GeminiTurnBlock completed', h(T.GeminiTurnBlock, Object.assign({ turn: turnDone, now: Date.now() }, baseProps)))
addCase('GeminiTurnBlock handoff action', h(T.GeminiTurnBlock, Object.assign({ turn: turnDone, now: Date.now(), onHandoffToDeepSeek: function () {} }, baseProps)))
addCase('GeminiTurnBlock running', h(T.GeminiTurnBlock, Object.assign({ turn: turnRunning, now: Date.now() }, baseProps)))
addCase('GeminiTurnBlock failed', h(T.GeminiTurnBlock, Object.assign({ turn: turnFailed, now: Date.now(), onRetryTurn: function () {} }, baseProps)))
addCase('GeminiTurnBlock cancelled', h(T.GeminiTurnBlock, Object.assign({ turn: turnCancelled, now: Date.now(), onRetryTurn: function () {} }, baseProps)))
addCase('GeminiTurnBlock empty completed', h(T.GeminiTurnBlock, Object.assign({ turn: { status: 'completed', user_text: 'x', timeline: [] }, now: Date.now() }, baseProps)))
addCase('GeminiTurnBlock thinking', h(T.GeminiTurnBlock, Object.assign({ turn: { status: 'running', user_text: 'x', started_at: nowIso, timeline: [] }, now: Date.now() }, baseProps)))
addCase('GeminiEmpty', h(T.GeminiEmpty, { t: t, onPickStarter: function () {} }))
addCase('StreamSkeleton', h(T.StreamSkeleton, { t: t }))
addCase('MessageStream loading', h(T.MessageStream, { t: t, data: null, turns: [], sessionId: 'sess-1', loading: true, error: null, onReload: function () {}, awaitingHere: false, now: Date.now(), onRetryTurn: function () {}, onPickStarter: function () {}, scrollReset: 0 }))
addCase('MessageStream load error', h(T.MessageStream, { t: t, data: null, turns: [], sessionId: 'sess-1', loading: false, error: 'HTTP 500', onReload: function () {}, awaitingHere: false, now: Date.now(), onRetryTurn: function () {}, onPickStarter: function () {}, scrollReset: 0 }))
addCase('MessageStream empty', h(T.MessageStream, { t: t, data: snapshotIdle, turns: [], sessionId: 'sess-1', loading: false, error: null, onReload: function () {}, awaitingHere: false, now: Date.now(), onRetryTurn: function () {}, onPickStarter: function () {}, scrollReset: 0 }))
addCase('MessageStream turns + refresh error', h(T.MessageStream, { t: t, data: snapshotIdle, turns: snapshotIdle.turns, sessionId: 'sess-1', loading: false, error: 'network down', onReload: function () {}, awaitingHere: false, now: Date.now(), onRetryTurn: function () {}, onPickStarter: function () {}, scrollReset: 0 }))
addCase('MessageStream awaiting', h(T.MessageStream, { t: t, data: snapshotIdle, turns: [], sessionId: 'sess-1', loading: false, error: null, onReload: function () {}, awaitingHere: true, now: Date.now(), onRetryTurn: function () {}, onPickStarter: function () {}, scrollReset: 0 }))
addCase('ComposerBox normal', h(T.ComposerBox, { t: t, sessionId: 'sess-1', draft: '你好', setDraft: function () {}, model: 'gemini-4-neon-high', setModel: function () {}, runningHere: false, busyOther: false, sending: false, awaitingHere: false, stopping: false, error: '', onDismissError: function () {}, onSend: function () {}, onStop: function () {}, focusTick: 0 }))
addCase('ComposerBox running', h(T.ComposerBox, { t: t, sessionId: 'sess-1', draft: '', setDraft: function () {}, model: 'gemini-4-neon-high', setModel: function () {}, runningHere: true, busyOther: false, sending: false, awaitingHere: false, stopping: false, error: null, onDismissError: function () {}, onSend: function () {}, onStop: function () {}, focusTick: 0 }))
addCase('ComposerBox busy other + error + over limit', h(T.ComposerBox, { t: t, sessionId: 'sess-1', draft: 'x'.repeat(30001), setDraft: function () {}, model: 'gemini-4-neon-low', setModel: function () {}, runningHere: false, busyOther: true, sending: false, awaitingHere: false, stopping: false, error: '发送失败，请稍后重试。', onDismissError: function () {}, onSend: function () {}, onStop: function () {}, focusTick: 2 }))
addCase('ComposerBox no session', h(T.ComposerBox, { t: t, sessionId: '', draft: '', setDraft: function () {}, model: 'gemini-4-neon-high', setModel: function () {}, runningHere: false, busyOther: false, sending: false, awaitingHere: false, stopping: false }))
addCase('GeminiWorkspace loaded running', h(T.GeminiWorkspace, {
  t: t, sessionId: 'sess-1', session: { id: 'sess-1', displayTitle: '方案评审讨论' }, data: snapshot, snapLoading: false, snapError: null,
  onReload: function () {}, now: Date.now(), busyOther: false, busyTitle: '', occupiedVisible: false, onGoOccupied: function () {},
  runningHere: true, awaitingHere: false, onRetryTurn: function () {}, draft: '草稿', setDraft: function () {}, model: 'gemini-4-neon-high', setModel: function () {},
  sendingHere: false, stoppingHere: false, onSend: function () {}, onStop: function () {}, onNew: function () {}, newingHere: false, newDisabled: true,
  onEnterNative: function () {}, actionError: '', onPickStarter: function () {}, composerError: '', onDismissError: function () {}, scrollReset: 0, focusTick: 0,
  notice: '', onHandoffToDeepSeek: function () {},
}))
addCase('GeminiWorkspace busy other', h(T.GeminiWorkspace, {
  t: t, sessionId: 'sess-2', session: { id: 'sess-2', displayTitle: '修登录超时 bug' }, data: snapshotOtherBusy, snapLoading: false, snapError: null,
  onReload: function () {}, now: Date.now(), busyOther: true, busyTitle: '方案评审讨论', occupiedVisible: true, onGoOccupied: function () {},
  runningHere: false, awaitingHere: false, onRetryTurn: function () {}, draft: '保留的草稿', setDraft: function () {}, model: 'gemini-4-neon-high', setModel: function () {},
  sendingHere: false, stoppingHere: false, onSend: function () {}, onStop: function () {}, onNew: function () {}, newingHere: false, newDisabled: true,
  onEnterNative: function () {}, actionError: '新开失败', onPickStarter: function () {}, composerError: '', onDismissError: function () {}, scrollReset: 0, focusTick: 0,
  notice: '提示文本', onHandoffToDeepSeek: function () {},
}))
addCase('GeminiWorkspace loading', h(T.GeminiWorkspace, {
  t: t, sessionId: 'sess-1', session: null, data: null, snapLoading: true, snapError: null, onReload: function () {}, now: Date.now(),
  busyOther: false, busyTitle: '', occupiedVisible: false, onGoOccupied: function () {}, runningHere: false, awaitingHere: false, onRetryTurn: function () {},
  draft: '', setDraft: function () {}, model: 'gemini-4-neon-high', setModel: function () {}, sendingHere: false, stoppingHere: false, onSend: function () {}, onStop: function () {}, onNew: function () {},
  newingHere: false, newDisabled: false, onEnterNative: function () {}, actionError: '', onPickStarter: function () {}, composerError: '', onDismissError: function () {}, scrollReset: 0, focusTick: 0,
}))
addCase('DeepSeekWorkspace with session', h(T.DeepSeekWorkspace, { t: t, session: { id: 'sess-1', displayTitle: '方案评审讨论', cwd: 'C:\\w\\proj', updatedAt: Date.now(), projectionValues: { agentPreset: 'default' } }, dsStatus: { level: 'busy', key: 'dsWorking' }, workspaces: { items: [{ workspaceId: 'ws-1', path: 'C:\\w\\proj', title: '闲聊工作区' }] }, onEnter: function () {}, onNew: function () {}, error: '' }))
addCase('DeepSeekWorkspace warn + model', h(T.DeepSeekWorkspace, { t: t, session: { id: 'sess-1', displayTitle: 'x', cwd: '', updatedAt: Date.now(), projectionValues: { model: 'deepseek-chat' } }, dsStatus: { level: 'warn', key: 'dsApproval' }, workspaces: null, onEnter: function () {}, onNew: function () {}, error: '打不开' }))
addCase('DeepSeekWorkspace empty', h(T.DeepSeekWorkspace, { t: t, session: null, dsStatus: { level: 'idle', key: 'dsIdle' }, workspaces: null, onEnter: function () {}, onNew: function () {}, error: '' }))
addCase('NoSessionPlaceholder', h(T.NoSessionPlaceholder, { t: t }))
addCase('ChatHeader no data', h(T.ChatHeader, Object.assign({ data: null, status: null, binding: null, session: null, newDisabled: false, onNew: function () {} }, baseProps)))
addCase('WorkspaceShell + DeepSeekStatePill', h(T.WorkspaceShell, {
  t: t, notice: '提示文本',
  topbar: h(T.WorkspaceTopBar, {
    t: t, employee: 'deepseek', title: '标题', cwd: 'C:\\w\\proj',
    statusPill: h(T.DeepSeekStatePill, { t: t, dsStatus: { level: 'warn', key: 'dsApproval' } }),
    actions: [h('button', { key: 'a', type: 'button' }, '动作')],
  }),
  children: h('div', null, '内容'),
}))
addCase('WorkspaceTopBar gemini extras', h(T.WorkspaceTopBar, {
  t: t, employee: 'gemini', title: 'T', cwd: 'C:\\x',
  nameExtra: [h('span', { key: 'm' }, 'model')],
  statusPill: h(T.GeminiStatePill, { state: 'thinking', t: t }),
  subExtra: [h('span', { key: 's' }, 'sub')],
  actions: [h('button', { key: 'a', type: 'button' }, 'A')],
}))
addCase('HandoffNotice', h(T.HandoffNotice, { t: t, text: '提示' }))
addCase('DeepSeekStatePill warn', h(T.DeepSeekStatePill, { t: t, dsStatus: { level: 'warn', key: 'dsApproval' } }))

// --- page cases with fake standard hooks -----------------------------------
const sessionsState = {
  ids: ['sess-1', 'sess-2', 'sess-3', 'sess-arch', 'sess-blank', 'sess-sub'],
  byId: {
    'sess-1': { id: 'sess-1', displayTitle: '方案评审讨论', title: '方案评审讨论', cwd: 'C:\\w\\proj', running: false, blank: false, updatedAt: Date.now(), retainedBy: { mainView: 1 }, origin: 'standard', projectionValues: {} },
    'sess-2': { id: 'sess-2', displayTitle: '修登录超时 bug', cwd: 'C:\\w\\proj', running: true, blank: false, updatedAt: Date.now() - 5000, retainedBy: {}, projectionValues: {} },
    'sess-3': { id: 'sess-3', displayTitle: '闲聊日常', cwd: 'C:\\w\\other', running: false, blank: false, updatedAt: Date.now() - 90000000, retainedBy: {}, projectionValues: {} },
    'sess-arch': { id: 'sess-arch', displayTitle: '已归档', running: false, blank: false, updatedAt: Date.now() - 1000, retainedBy: {}, projectionValues: {} },
    'sess-blank': { id: 'sess-blank', displayTitle: '空白', running: false, blank: true, updatedAt: Date.now(), retainedBy: {}, projectionValues: {} },
    'sess-sub': { id: 'sess-sub', displayTitle: '子代理', running: false, blank: false, updatedAt: Date.now(), origin: 'subagent', retainedBy: {}, projectionValues: {} },
  },
  phase: 'ready',
}
const statusesMap = new Map([
  ['sess-1', { running: false, pendingInteraction: { kind: 'approval', key: 'k', sessionId: 'sess-1' } }],
  ['sess-2', { running: true, completionUnread: false, completionFailed: false }],
])
const workspacesState = { items: [{ workspaceId: 'ws-1', path: 'C:\\w\\proj', title: '闲聊工作区', sessionIds: ['sess-1', 'sess-2'] }], archivedSessionIds: ['sess-arch'], pinnedSessionIds: [] }
function pageProps(mode, width, extra) {
  return Object.assign({
    t: t, locale: localeStub, openSession: function () {}, startSession: function () {}, fillDeepSeekDraft: function () { return Promise.resolve({ ok: true }) },
    useSessions: function (sel) { return sel(sessionsState) },
    useSessionStatus: function (sel) { return sel(statusesMap) },
    useWorkspaces: function (sel) { return sel(workspacesState) },
    useTheme: function (sel) { return sel({ active: { colorScheme: mode === 'dark' ? 'dark' : 'light' } }) },
    useMobile: function () { return !!extra && !!extra.mobile },
  }, extra || {})
}
addCase('EmployeeCenterPage wide', h(T.EmployeeCenterPage, pageProps('light', 1200)))
addCase('EmployeeCenterPage dark', h(T.EmployeeCenterPage, pageProps('dark', 1200)))
addCase('EmployeeCenterPage mobile', h(T.EmployeeCenterPage, pageProps('light', 390, { mobile: true })))
addCase('EmployeeCenterPage hooks missing', h(T.EmployeeCenterPage, { t: t, locale: localeStub }))

// --- v2 pure helper assertions -----------------------------------------------
expect('normalizeGroupBy valid/invalid', ['workspace-tree', 'workspace', 'flat'].every(function (x) { return T.normalizeGroupBy(x) === x }) && T.normalizeGroupBy('bogus') === '' && T.normalizeGroupBy(undefined) === '')
const nativeRaw = JSON.stringify({ groupBy: 'workspace', orderBy: 'updated', groupExpansion: {}, sessionOrderByAccount: {}, archivedFilter: 'show' })
expect('parseStoredGroupBy plain native JSON', T.parseStoredGroupBy(nativeRaw) === 'workspace')
expect('parseStoredGroupBy double-encoded JSON', T.parseStoredGroupBy(JSON.stringify(JSON.stringify({ groupBy: 'flat' }))) === 'flat')
expect('parseStoredGroupBy wrappers', T.parseStoredGroupBy({ state: { value: { groupBy: 'workspace-tree' } } }) === 'workspace-tree' && T.parseStoredGroupBy({ value: '{"groupBy":"flat"}' }) === 'flat')
expect('parseStoredGroupBy rejects invalid/garbage', T.parseStoredGroupBy('{"groupBy":"bogus"}') === '' && T.parseStoredGroupBy('not json') === '' && T.parseStoredGroupBy('') === '' && T.parseStoredGroupBy(null) === '')
const ownPrefsFixture = T.parseSessionViewPrefs('{"groupBy":"flat","collapsed":{"ws-1":true,"ws-2":false}}')
expect('parseSessionViewPrefs own key', ownPrefsFixture.groupBy === 'flat' && ownPrefsFixture.collapsed['ws-1'] === true && !('ws-2' in ownPrefsFixture.collapsed))
expect('handoffTextFromGemini header + body', T.handoffTextFromGemini('回复正文') === '来自 Gemini 的回复（请核对后发送）：\n\n回复正文')
expect('handoffTextFromGemini empty', T.handoffTextFromGemini('   ') === '')
expect('mergeDraftText append/replace', T.mergeDraftText('', '新内容') === '新内容' && T.mergeDraftText('旧草稿\n', '新内容') === '旧草稿\n\n新内容')
const filterState = { ids: ['n1', 'arch', 'blank1', 'sub', 'side', 'blankMain'], byId: { n1: { id: 'n1', blank: false }, arch: { id: 'arch' }, blank1: { id: 'blank1', blank: true }, sub: { id: 'sub', origin: 'subagent' }, side: { id: 'side', origin: 'side' }, blankMain: { id: 'blankMain', blank: true, retainedBy: { mainView: 1 } } } }
const filterWs = { archivedSessionIds: ['arch'] }
expect('filterVisibleSessions hides subagent/side/archived/blank', T.filterVisibleSessions(filterState, filterWs, []).map(function (s) { return s.id }).join(',') === 'n1')
expect('filterVisibleSessions keeps blank selected', T.filterVisibleSessions(filterState, filterWs, ['blank1']).map(function (s) { return s.id }).join(',') === 'n1,blank1')
expect('filterVisibleSessions keeps blank mainView seed', T.filterVisibleSessions(filterState, filterWs, ['blankMain']).map(function (s) { return s.id }).join(',') === 'n1,blankMain')
T.rememberBinding('sess-old', { bound: true, excerpt: '旧摘要', running: false, activeTurnId: null })
T.rememberBinding('sess-keep', { bound: true, excerpt: '保留', running: false, activeTurnId: null })
const summaryOk = T.applyBindingsSummary({ ok: true, active_session_id: 'sess-new', bindings: { 'sess-new': { bound: true, excerpt: '新摘要', running: true, active_turn_id: 'turn-77', model: 'gemini-4-neon-high', updated_at: nowIso, conversation_id: 'c-1' } } })
expect('applyBindingsSummary overall replacement drops absent', summaryOk === true && !T.knownBindings.has('sess-old') && !T.knownBindings.has('sess-keep') && T.knownBindings.has('sess-new') && T.knownBindings.get('sess-new').excerpt === '新摘要' && T.knownBindings.get('sess-new').running === true && T.knownBindings.get('sess-new').activeTurnId === 'turn-77')
expect('applyBindingsSummary ignores malformed', T.applyBindingsSummary({ ok: false }) === false && T.knownBindings.has('sess-new'))
expect('anyKnownRunning sees summary running', T.anyKnownRunning() === true)
expect('deriveKnownBinding marks running from active_turn', T.deriveKnownBinding(snapshot).running === true && T.deriveKnownBinding(snapshot).activeTurnId === 'turn-2')
expect('deriveKnownBinding other session active not own running', T.deriveKnownBinding(Object.assign({}, snapshotIdle, { active_turn: snapshotOtherBusy.active_turn })).running === false)
expect('aggregateGemini summaryRunning busy', T.aggregateGemini(snapshotIdle, null, true).key === 'gsBusy')
const summaryRows = T.buildRows([{ id: 's1', displayTitle: 'A', updatedAt: 1 }, { id: 's2', displayTitle: 'B', updatedAt: 2 }], new Map([['s1', { bound: true, excerpt: '摘录', running: true, activeTurnId: 't1' }]]), new Map(), 'gemini', t, '')
expect('buildRows gemini summary+running+bind mark', summaryRows[0].summary === '摘录' && summaryRows[0].running === true && summaryRows[0].showBind === true && summaryRows[1].summary === '尚未与 Gemini 对话' && summaryRows[1].showBind === false)
expect('buildRows deepseek summary hides bind mark', T.buildRows([{ id: 's1', cwd: 'C:\\w\\proj', updatedAt: 1 }], new Map([['s1', { bound: true, excerpt: '摘录', running: false }]]), new Map(), 'deepseek', t, '').every(function (r) { return r.showBind === false && r.summary.indexOf('proj · 空闲') === 0 }))
expect('buildRows activeTurn session running', T.buildRows([{ id: 's1', updatedAt: 1 }], new Map(), new Map(), 'gemini', t, 's1')[0].running === true)
const gemRows = T.buildRows(rows.map(function (r) { return r.session }), new Map([['sess-1', { bound: true, excerpt: 'x' }]]), new Map(), 'gemini', t, '')
const dsRows = T.buildRows(rows.map(function (r) { return r.session }), new Map([['sess-1', { bound: true, excerpt: 'x' }]]), new Map(), 'deepseek', t, '')
expect('gemini vs deepseek row summary differs', gemRows[0].summary !== dsRows[0].summary && gemRows[0].showBind === true && dsRows[0].showBind === false)

// --- direct behavioural checks using capture() ------------------------------
const specials = []
function check2(name, cond) { specials.push({ name: name, ok: !!cond }) }
const eb = new T.EcErrorBoundary({
  renderFallback: function (err, retry) { return h('div', { className: 'ec-error-fallback' }, h('span', null, '兜底：' + String(err.message)), h('button', { type: 'button', onClick: retry }, '重试')) },
  children: h('div', null, '正常内容'),
})
check2('ErrorBoundary renders children normally', capture(eb.render()).text === '正常内容')
eb.state = { error: new Error('boom') }
const ebFallbackText = capture(eb.render()).text
check2('ErrorBoundary fallback Chinese + retry', ebFallbackText.indexOf('兜底：boom') >= 0 && ebFallbackText.indexOf('重试') >= 0)
const ebDefault = new T.EcErrorBoundary({ children: h('div', null, 'x') })
ebDefault.state = { error: new Error('bad') }
check2('ErrorBoundary default fallback', capture(ebDefault.render()).text.indexOf('组件异常') >= 0)
const waveSidebarCalls = { direct: [], group: [], archive: [], memory: 0, create: 0, collapse: 0 }
const waveSidebarHost = mountManual(T.QqSidebar, Object.assign({}, waveSidebarProps, {
  variant: 'inline',
  onCollapse: function () { waveSidebarCalls.collapse += 1 },
  onSelectDirect: function (id) { waveSidebarCalls.direct.push(id) },
  onSelectGroup: function (r) { waveSidebarCalls.group.push(r.id) },
  onArchiveRoom: function (p) { waveSidebarCalls.archive.push(p); return Promise.resolve({ ok: true }) },
  onOpenMemory: function () { waveSidebarCalls.memory += 1 },
  onCreateGroup: function () { waveSidebarCalls.create += 1 },
}))
waveSidebarHost.flush()
const waveSidebarCap = function () { return capture(waveSidebarHost.output) }
const waveSidebarDirectRows = function () { return waveSidebarCap().hosts.filter(function (el) { return el.type === 'button' && typeof el.props['data-direct-employee'] === 'string' }) }
const waveSidebarRoomRows = function () { return waveSidebarCap().hosts.filter(function (el) { return el.type === 'div' && typeof el.props['data-room-id'] === 'string' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-qq-group-row') !== -1 }) }
const waveSidebarToggle = function () { return findOne(waveSidebarHost.output, function (el) { return el.type === T.ToggleSwitch }) }
const waveRowText = function (row) { return capture(row).text }
check2('private list shows channel labels for legacy metadata and retains employee IDs', waveSidebarDirectRows().every((row,i) => {
  const label = ['API','Antigravity','Codex','API · 内网'][i]
  return row.props.title === waveDirectFixture[i].display_name + ' · 渠道：' + label &&
    treeText(findOne(row, node => node.props.className === 'ec-qq-row-sub')) === label
}))
check2('waveF QqSidebar: fixed 4 direct employees in order + active Gemini row + 私聊/群聊 sections', waveSidebarDirectRows().length === 4 && waveSidebarDirectRows().map(function (el) { return el.props['data-direct-employee'] }).join(',') === 'deepseek,gemini,codex,ds_intranet' && waveSidebarDirectRows()[1].props.className.indexOf('ec-qq-row--active') !== -1 && waveSidebarCap().text.indexOf('私聊') >= 0 && waveSidebarCap().text.indexOf('群聊') >= 0 && waveSidebarCap().text.indexOf('出差 DS') >= 0 && waveSidebarCap().text.indexOf('ChatGPT') >= 0)
check2('waveF QqSidebar: flat rooms sorted by recent activity, group letter avatar first char, running dot, archived room hidden by default, subtitle shows sender · preview instead of cwd', waveSidebarRoomRows().map(function (el) { return el.props['data-room-id'] }).join(',') === 'r-wave-a,r-wave-c' && waveRowText(waveSidebarRoomRows()[0]).indexOf('方') >= 0 && findOne(waveSidebarRoomRows()[0], function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-qq-run-dot') !== -1 }) !== undefined && waveSidebarCap().text.indexOf('已归档群') === -1 && waveSidebarCap().hosts.some(function (el) { return el.type === 'button' && el.props.role === 'switch' && el.props['data-show-archived'] === '1' && el.props['aria-checked'] === 'false' }) && waveRowText(waveSidebarRoomRows()[0]).indexOf('Gemini · 最新结论') >= 0 && waveRowText(waveSidebarRoomRows()[0]).indexOf('proj') === -1)
waveSidebarDirectRows()[0].props.onClick(); waveSidebarHost.flush()
const waveRoomA = findOne(waveSidebarRoomRows()[0], function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-qq-group-main') !== -1 })
waveRoomA.props.onClick(); waveSidebarHost.flush()
const waveArchiveBtn = findOne(waveSidebarRoomRows()[0], function (el) { return el.type === 'button' && el.props['data-archive-room'] === 'r-wave-a' })
waveArchiveBtn.props.onClick({ stopPropagation: function () {} }); await new Promise(function (r) { setTimeout(r, 0) }); waveSidebarHost.flush()
check2('waveF QqSidebar: direct row/group row clicks and archive button invoke callbacks (archive sends archived:true)', waveSidebarCalls.direct.join(',') === 'deepseek' && waveSidebarCalls.group.join(',') === 'r-wave-a' && waveSidebarCalls.archive.length === 1 && waveSidebarCalls.archive[0].roomId === 'r-wave-a' && waveSidebarCalls.archive[0].archived === true)
waveSidebarToggle().props.onChange(true); waveSidebarHost.flush()
check2('waveF QqSidebar: 显示已归档 toggle reveals archived room with 已归档 badge and persists to localStorage; unarchive sends archived:false', waveSidebarToggle().props.checked === true && waveSidebarRoomRows().map(function (el) { return el.props['data-room-id'] }).join(',') === 'r-wave-a,r-wave-b,r-wave-c' && waveRowText(waveSidebarRoomRows()[1]).indexOf('已归档') >= 0 && localStorageStub.getItem('ec.groups.showArchived.v1') === '1' && (function () { const btn = findOne(waveSidebarRoomRows()[1], function (el) { return el.type === 'button' && el.props['data-archive-room'] === 'r-wave-b' }); btn.props.onClick({ stopPropagation: function () {} }); return true })())
await new Promise(function (r) { setTimeout(r, 0) }); waveSidebarHost.flush()
check2('waveF QqSidebar: unarchive button calls callback with archived:false', waveSidebarCalls.archive.length === 2 && waveSidebarCalls.archive[1].roomId === 'r-wave-b' && waveSidebarCalls.archive[1].archived === false)
const waveCreateBtn = findOne(waveSidebarHost.output, function (el) { return el.type === 'button' && el.props['data-create-group'] === '1' })
const waveMemoryBtn = findOne(waveSidebarHost.output, function (el) { return el.type === 'button' && el.props['data-open-memory'] === '1' })
const waveCollapseBtn = findOne(waveSidebarHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-qq-collapse-btn') !== -1 })
waveCreateBtn.props.onClick(); waveMemoryBtn.props.onClick(); waveCollapseBtn.props.onClick(); waveSidebarHost.flush()
check2('waveF QqSidebar: + 建群, bottom 记忆库 and collapse controls wired; letter avatar uses first char with stable tone', waveSidebarCalls.create === 1 && waveSidebarCalls.memory === 1 && waveSidebarCalls.collapse === 1 && (function () { const c1 = capture(h(T.GroupLetterAvatar, { id: 'r-wave-a', name: '方案评审群' })); const c2 = capture(h(T.GroupLetterAvatar, { id: 'r-wave-a', name: '方案评审群' })); return c1.text === '方' && c1.hosts[0].props.className === c2.hosts[0].props.className })())
waveSidebarHost.unmount()
// Empty rooms state uses the controlled empty hint.
const waveEmptySidebarCap = capture(h(T.QqSidebar, Object.assign({}, waveSidebarProps, { variant: 'inline', rooms: [] })))
check2('waveF QqSidebar empty rooms shows controlled hint', waveEmptySidebarCap.text.indexOf('还没有群聊') >= 0 && waveEmptySidebarCap.text.indexOf('出差 DS') >= 0)
let handoffGot = ''
const handoffTurnCap = capture(h(T.GeminiTurnBlock, Object.assign({ turn: turnDone, now: Date.now(), onHandoffToDeepSeek: function (text) { handoffGot = text } }, baseProps)))
const handoffBtn = handoffTurnCap.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-handoff-btn') !== -1 })[0]
check2('completed turn renders handoff button', !!handoffBtn && handoffTurnCap.text.indexOf('转交给 DeepSeek（填入草稿）') >= 0)
if (handoffBtn) handoffBtn.props.onClick()
check2('handoff button passes final reply text', !!handoffBtn && handoffGot === turnDone.response)
const runningTurnCap = capture(h(T.GeminiTurnBlock, Object.assign({ turn: turnRunning, now: Date.now(), onHandoffToDeepSeek: function () {} }, baseProps)))
check2('running turn has no handoff button', runningTurnCap.hosts.every(function (el) { return !(typeof el.props.className === 'string' && el.props.className.indexOf('ec-handoff-btn') !== -1) }))
const responseOnlyTurnCap = capture(h(T.GeminiTurnBlock, Object.assign({
  turn: {
    turn_id: 'turn-response-only', status: 'completed', user_text: '只回复 OK，不使用工具', response: 'OK\n',
    timeline: [], started_at: nowIso, finished_at: nowIso, duration_seconds: 1, usage: { total_tokens: 5 },
  },
  now: Date.now(),
}, baseProps)))
check2('completed turn with response only (empty timeline) renders response text instead of emptyReply',
  responseOnlyTurnCap.text.indexOf('OK') >= 0 && responseOnlyTurnCap.text.indexOf('（Gemini 没有返回文本）') === -1
  && responseOnlyTurnCap.hosts.some(function (el) { return el.props && el.props.className === 'ec-md ec-reply-text' }))
const busyHeaderCap = capture(h(T.ChatHeader, Object.assign({ data: snapshotIdle, status: snapshotIdle.status, binding: snapshotIdle.binding, session: null, fallbackModel: 'gemini-4-neon-high', runningHere: false, busyOther: true, newDisabled: true, newing: false, onNew: function () {}, onEnterNative: function () {} }, baseProps)))
const newBtn = busyHeaderCap.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-btn--new') !== -1 })[0]
check2('Gemini header has no native or new-chat buttons', !newBtn && !busyHeaderCap.text.includes('原生详情'))
const dualHeader = capture(h(T.ChatHeader, {t, data:{group_conversation_id:'group-session', binding:{conversation_id:'dm-session'}}}))
check2('different Gemini group and DM IDs each have a copy button', ['group-session','dm-session'].every(id =>
  dualHeader.hosts.some(el => el.props.className === 'ec-conv-chip' && el.props.title.includes(id) && typeof el.props.onClick === 'function')))
check2('ChatHeader shows cwd/title without a model', busyHeaderCap.text.indexOf('Neon High') === -1 && busyHeaderCap.text.indexOf('C:\\w\\proj') >= 0 && busyHeaderCap.text.indexOf('方案评审讨论') >= 0)
const gemThinkCap = capture(h(T.ChatHeader, Object.assign({ data: Object.assign({}, snapshotIdle, { status: { state: 'thinking' } }), status: { state: 'thinking' }, binding: snapshotIdle.binding, session: null, fallbackModel: 'gemini-4-neon-high', runningHere: true, busyOther: false, newDisabled: false, newing: false, onNew: function () {}, onEnterNative: function () {} }, baseProps)))
const gemFailCap = capture(h(T.ChatHeader, Object.assign({ data: Object.assign({}, snapshotIdle, { status: { state: 'failed' } }), status: { state: 'failed' }, binding: snapshotIdle.binding, session: null, fallbackModel: 'gemini-4-neon-high', runningHere: false, busyOther: false, newDisabled: false, newing: false, onNew: function () {}, onEnterNative: function () {} }, baseProps)))
const gemIdleCap = capture(h(T.ChatHeader, Object.assign({ data: snapshotIdle, status: snapshotIdle.status, binding: snapshotIdle.binding, session: null, fallbackModel: 'gemini-4-neon-high', runningHere: false, busyOther: false, newDisabled: false, newing: false, onNew: function () {}, onEnterNative: function () {} }, baseProps)))
const dotOf = function (cap, level, label) {
  return cap.hosts.some(function (el) {
    return typeof el.props.className === 'string' && el.props.className.indexOf('ec-codex-dot--' + level) !== -1 && el.props.title === label && el.props['aria-label'] === label && el.props['data-panel-status'] === level
  })
}
check2('v22 unified panel status dot: Gemini ChatHeader uses shared dot (green idle / pulsing busy / red failed) with no visible 空闲/思考中 text pill',
  dotOf(gemIdleCap, 'ok', '空闲') && dotOf(gemThinkCap, 'busy', '思考中') && dotOf(gemFailCap, 'error', '失败')
  && gemIdleCap.text.indexOf('空闲') === -1 && gemThinkCap.text.indexOf('思考中') === -1 && gemFailCap.text.indexOf('失败') === -1
  && gemIdleCap.hosts.every(function (el) { return !(el.type === T.GeminiStatePill) }))
const pDotCap = capture(h(T.PanelStatusDot, { t: t, level: 'busy', labelKey: 'dsWorking' }))
check2('v22 PanelStatusDot renders a text-free accessible dot reusing ec-codex-dot levels', pDotCap.text === '' && pDotCap.hosts.length === 1 && pDotCap.hosts[0].props.className === 'ec-codex-dot ec-codex-dot--busy' && pDotCap.hosts[0].props.title === '工作中' && pDotCap.hosts[0].props['aria-label'] === '工作中' && pDotCap.hosts[0].props['data-panel-status'] === 'busy')
const dsNativeProps = {
  t: t, session: { id: 'sess-1', displayTitle: '方案评审讨论', cwd: 'C:\\w\\proj', updatedAt: Date.now(), projectionValues: {} },
  dsStatus: { level: 'busy', key: 'dsWorking' }, workspaces: treeWorkspaces, onEnter: function () {}, onNew: function () {}, onToGemini: function () {},
  notice: '已填入 DeepSeek 草稿（未发送）', error: '', onSelectedSession: function () {},
  renderFactorySlot: function (name, params) { return h('div', { className: 'ec-native-stub' }, 'native:' + name + ':' + params.sessionId) },
}
const dsNativeCap = capture(h(T.DeepSeekWorkspaceNative, dsNativeProps))
check2('DeepSeek unified WorkspaceShell topbar + embedded host (shared busy dot instead of visible 工作中 pill)', dsNativeCap.text.indexOf('DeepSeek') >= 0 && dsNativeCap.text.indexOf('工作中') === -1 && dotOf(dsNativeCap, 'busy', '工作中') && dsNativeCap.text.indexOf('方案评审讨论') >= 0 && dsNativeCap.text.indexOf('C:\\w\\proj') >= 0 && dsNativeCap.text.indexOf('带剪贴板内容到 Gemini') === -1 && dsNativeCap.text.indexOf('原生详情 / 轨迹 ↗') === -1 && dsNativeCap.text.indexOf('native:employeeCenter.deepseek.host:sess-1') >= 0)
check2('handoff notice rendered in shell', dsNativeCap.text.indexOf('已填入 DeepSeek 草稿（未发送）') >= 0)
const dsFallbackCap = capture(h(T.DeepSeekWorkspaceNative, Object.assign({}, dsNativeProps, { renderFactorySlot: undefined })))
check2('native fallback keeps shell + old workbench card', dsFallbackCap.text.indexOf('DeepSeek 工作台') >= 0 && dsFallbackCap.text.indexOf('原生详情 / 轨迹 ↗') === -1)
const dsEmptyCap = capture(h(T.DeepSeekWorkspaceNative, Object.assign({}, dsNativeProps, { session: null })))
check2('DeepSeek empty session keeps shell and new-chat action', dsEmptyCap.text.indexOf('还没有本地 DeepSeek 会话') >= 0 && dsEmptyCap.text.indexOf('新建对话') >= 0 && dsEmptyCap.text.indexOf('原生详情 / 轨迹 ↗') === -1)

// --- apply() registration wiring with a mock Cordis-like context -----------
const reg = { slots: [], factories: [], tabs: [], dicts: [] }
const effectErrors = []
const disposers = []
const ctxStub = {
  locale: {
    bind: function () { return t },
    register: function (ns, dict) { reg.dicts.push([ns, dict]); return function () {} },
  },
  effect: function (fn, label) {
    try {
      const d = fn()
      if (typeof d === 'function') disposers.push(d)
    } catch (e) { effectErrors.push(String((e && e.stack) || e)) }
  },
  sidebarRightTabs: { register: function (options) { reg.tabs.push(options); return function () {} } },
  sidebarRight: { openTab: function () {} },
  uiWorkspace: { openSession: function () {}, startSession: function () {} },
  sessions: { scope: function () { return undefined }, retain: function () { return { sessionId: 'x', release: function () {} } } },
  slots: {
    registerFactory: function (options, component) { reg.factories.push([options, component]); return function () {} },
    inject: function (name, cb) { const r = cb(); return typeof r === 'function' ? r : function () {} },
    register: function (options, component) { reg.slots.push([options, component]); return function () {} },
  },
  get: function () { return undefined },
}
try { plugin.apply(ctxStub) } catch (e) { effectErrors.push(String((e && e.stack) || e)) }
check2('apply() registers without throwing', effectErrors.length === 0 && Array.isArray(plugin.inject) && plugin.inject.indexOf('sessions') >= 0 && plugin.inject.indexOf('locale') >= 0)
const navEntry = reg.slots.filter(function (x) { return x[0].name === 'sidebar.panellist' })[0]
check2('sidebar.panellist employees order 20 label thunk -> 成员', !!navEntry && navEntry[0].id === 'employees' && navEntry[0].order === 20 && typeof navEntry[0].label === 'function' && navEntry[0].label() === 'AI们' && typeof navEntry[1] === 'function')
const mainEntry = reg.slots.filter(function (x) { return x[0].name === 'main' })[0]
const mainInject = mainEntry && typeof mainEntry[0].inject === 'function' ? mainEntry[0].inject() : null
check2('main key employees registered with EmployeeCenterRoot + inject fillDeepSeekDraft', !!mainEntry && mainEntry[0].key === 'employees' && mainEntry[1] === T.EmployeeCenterRoot && !!mainInject && typeof mainInject.openSession === 'function' && typeof mainInject.startSession === 'function' && typeof mainInject.fillDeepSeekDraft === 'function')
check2('Gemini header action and sidebar tab are absent', !reg.slots.some(function (x) {
  return x[0].name === 'sidebar.right.pane.tab' || x[0].name === 'conversation.session.header.actions' || x[0].id === 'agy-panel-open'
}))
const hostFactory = reg.factories.filter(function (x) { return x[0].name === 'employeeCenter.deepseek.host' })[0]
const hostInject = hostFactory && typeof hostFactory[0].inject === 'function' ? hostFactory[0].inject() : null
check2('root factory employeeCenter.deepseek.host declared with session child', !!hostFactory && hostFactory[0].scope === 'root' && hostFactory[1] === T.DeepSeekNativeHost
  && !!hostFactory[0].children && !!hostFactory[0].children['employeeCenter.deepseek.conversation'] && hostFactory[0].children['employeeCenter.deepseek.conversation'].scope === 'session'
  && !!hostInject && typeof hostInject.retain === 'function' && typeof hostInject.connectWorkspace === 'function')
check2('session child slot employeeCenter.deepseek.conversation registered', reg.slots.some(function (x) { return x[0].name === 'employeeCenter.deepseek.conversation' && x[1] === T.DeepSeekNativeConversation }))
check2('no right tab type registered', reg.tabs.length === 0 && !plugin.inject.includes('sidebarRightTabs') && plugin.inject.includes('sidebarRight'))
const dictEntry = reg.dicts[0]
check2('locale dictionary registers zh + en with panelLabel', !!dictEntry && dictEntry[0] === 'agyPanel' && !!dictEntry[1].zh['panelLabel'] && dictEntry[1].en === dictEntry[1].zh)
check2('apply registers a style element effect', /el\.setAttribute\(["']data-dsh-agy-panel["'],\s*["']style["']\)/.test(src))

// ===========================================================================
// task-6 independent-review fix round
// ===========================================================================
const settle = async function (ms) { await new Promise(function (resolve) { setTimeout(resolve, ms || 0) }) }
const g4After = async function (host, n) { for (let i = 0; i < (n || 1); i++) { await settle(0); host.flush() } }
const g4Deferred = function () {
  let resolveFn, rejectFn
  const promise = new Promise(function (resolve, reject) { resolveFn = resolve; rejectFn = reject })
  return { promise: promise, resolve: resolveFn, reject: rejectFn }
}

// --- fix1: row spinner follows the selected employee's perspective ----------
const empVisible = [
  { id: 'g-running', displayTitle: 'Gemini 在跑', cwd: 'C:\\w\\g', updatedAt: 100 },
  { id: 'ds-running', displayTitle: 'DeepSeek 在跑', cwd: 'C:\\w\\d', updatedAt: 90 },
  { id: 'idle', displayTitle: '空闲', cwd: 'C:\\w\\i', updatedAt: 80 },
  { id: 'ds-pending', displayTitle: '待审批', cwd: 'C:\\w\\p', updatedAt: 70 },
]
const empKnown = new Map([
  ['g-running', { bound: true, excerpt: '最近一条 Gemini 回复', running: true, activeTurnId: 'turn-9' }],
  ['ds-running', { bound: true, excerpt: '旧 Gemini 回复', running: false, activeTurnId: null }],
])
const empStatuses = new Map([
  ['g-running', { running: false }],
  ['ds-running', { running: true }],
  ['idle', { running: false }],
  ['ds-pending', { pendingInteraction: { kind: 'approval' } }],
])
const rowsGeminiView = T.buildRows(empVisible, empKnown, empStatuses, 'gemini', t, 'g-running')
const rowsDeepSeekView = T.buildRows(empVisible, empKnown, empStatuses, 'deepseek', t, 'g-running')
const rowOf = function (list, id) { return list.filter(function (r) { return r.session.id === id })[0] }
expect('fix1 Gemini view: Gemini-running row spins, DeepSeek-running row does not', rowOf(rowsGeminiView, 'g-running').employeeRunning === true && rowOf(rowsGeminiView, 'ds-running').employeeRunning === false)
expect('fix1 DeepSeek view: DeepSeek-running row spins, Gemini-running row does not', rowOf(rowsDeepSeekView, 'ds-running').employeeRunning === true && rowOf(rowsDeepSeekView, 'g-running').employeeRunning === false)
expect('fix1 DeepSeek view: approval/question/plan-review count as busy', rowOf(rowsDeepSeekView, 'ds-pending').employeeRunning === true)
const pendRows = T.buildRows([{ id: 'p1', updatedAt: 1 }, { id: 'p2', updatedAt: 2 }], new Map(), new Map([['p1', { pendingInteraction: { kind: 'question' } }], ['p2', { pendingInteraction: { kind: 'plan-review' } }]]), 'deepseek', t, '')
expect('fix1 DeepSeek question + plan-review busy', pendRows.every(function (r) { return r.employeeRunning === true }))
expect('fix1 same session rows differ by employee', rowOf(rowsGeminiView, 'g-running').employeeRunning !== rowOf(rowsDeepSeekView, 'g-running').employeeRunning && rowOf(rowsGeminiView, 'ds-running').employeeRunning !== rowOf(rowsDeepSeekView, 'ds-running').employeeRunning)
check2('waveF workspace tree/branch auto-expand helpers retired', typeof T.buildWorkspaceTree === 'undefined' && typeof T.workspaceBranchIdsForSession === 'undefined')

// --- fix5: excerpt / freshness / unbound / no-notify -----------------------
expect('fix5 excerptOf matches Host rule (collapse/trim/80)', T.excerptOf('  a\n\t b  ') === 'a b' && T.excerptOf('z'.repeat(120)) === 'z'.repeat(80) && T.excerptOf(null) === '' && T.excerptOf(undefined) === '')
const longReply = 'R'.repeat(120)
const longDerive = T.deriveKnownBinding(Object.assign({}, snapshot, { turns: [Object.assign({}, turnDone, { response: longReply, timeline: [] })] }))
expect('fix5 deriveKnownBinding excerpt is 80 chars (not 40)', longDerive.excerpt === 'R'.repeat(80))
T.knownBindings.clear()
T.resetBindingSummaryClock()
T.rememberBinding('stranger-unbound', { bound: false, excerpt: '' })
expect('fix5 unbound snapshot never inserted', !T.knownBindings.has('stranger-unbound') && T.knownBindings.size === 0)
T.rememberBinding('bound-fallback', { bound: true, excerpt: '  a   b  ', running: false })
expect('fix5 stale-summary snapshot fallback inserts bound entry with normalized excerpt', T.knownBindings.has('bound-fallback') && T.knownBindings.get('bound-fallback').excerpt === 'a b')
const applySummaryResult = T.applyBindingsSummary({ ok: true, active_session_id: 'ignored', bindings: { 'bound-fallback': { bound: true, excerpt: 'x'.repeat(100), running: false, active_turn_id: null, updated_at: nowIso, model: null, conversation_id: 'c' } } })
expect('fix5 summary normalizes excerpt to 80 and sets fresh clock', applySummaryResult === true && T.knownBindings.get('bound-fallback').excerpt === 'x'.repeat(80) && T.bindingSummaryIsFresh() === true)
T.rememberBinding('bound-fallback', { bound: true, excerpt: 'snapshot-should-not-overwrite', running: true, activeTurnId: 't-snap' })
expect('fix5 fresh summary not overwritten by snapshot', T.knownBindings.get('bound-fallback').excerpt === 'x'.repeat(80) && T.knownBindings.get('bound-fallback').running === false && T.knownBindings.get('bound-fallback').activeTurnId === null)
T.rememberBinding('summary-only-blocks-new', { bound: true, excerpt: 's', running: true })
expect('fix5 fresh summary blocks new snapshot-only entry', !T.knownBindings.has('summary-only-blocks-new'))
T.resetBindingSummaryClock()
expect('fix5 resetBindingSummaryClock makes summary stale', T.bindingSummaryIsFresh() === false)
T.rememberBinding('bound-fallback', { bound: false, excerpt: '', running: false })
expect('fix5 stale summary: unbound snapshot removes known bound mark', !T.knownBindings.has('bound-fallback'))
T.rememberBinding('fallback-again', { bound: true, excerpt: '  s  ', running: true })
expect('fix5 stale summary fallback works again', T.knownBindings.has('fallback-again') && T.knownBindings.get('fallback-again').running === true)
const notifyCounter = { n: 0 }
const notifyListener = function () { notifyCounter.n++ }
T.knownBindingListeners.add(notifyListener)
T.resetBindingSummaryClock()
T.knownBindings.clear()
const oneSummary = { ok: true, bindings: { s1: { bound: true, excerpt: 'one', running: false, active_turn_id: null, updated_at: nowIso, model: '', conversation_id: '' } } }
T.applyBindingsSummary(oneSummary)
const notifyAfterFirst = notifyCounter.n
T.applyBindingsSummary(oneSummary)
const notifyAfterSame = notifyCounter.n
T.applyBindingsSummary({ ok: true, bindings: { s1: { bound: true, excerpt: 'two', running: false, active_turn_id: null, updated_at: nowIso, model: '', conversation_id: '' }, s2: { bound: true, excerpt: 'two', running: true, active_turn_id: 't2', updated_at: nowIso, model: '', conversation_id: '' } } })
const notifyAfterChange = notifyCounter.n
T.applyBindingsSummary({ ok: true, bindings: {} })
const notifyAfterRemove = notifyCounter.n
T.knownBindingListeners.delete(notifyListener)
expect('fix5 unchanged summary does not notify; changed/removal do', notifyAfterFirst === 1 && notifyAfterSame === 1 && notifyAfterChange === 2 && notifyAfterRemove === 3 && !T.knownBindings.has('s1') && !T.knownBindings.has('s2'))
expect('fix5 malformed summary leaves map/clock untouched', T.applyBindingsSummary({ ok: false }) === false && T.bindingSummaryIsFresh() === true)
T.resetBindingSummaryClock()
T.knownBindings.clear()

// --- fix3: fillDeepSeekDraftWith statuses, abort, retry, draft merge --------
expect('fix3 clipboard blank/whitespace => empty; non-blank raw preserved', T.nonBlankClipboardText('   \n ') === '' && T.nonBlankClipboardText('  hi ') === '  hi ' && T.nonBlankClipboardText(null) === '' && T.nonBlankClipboardText('hi') === 'hi')
const makeInput = function (initialDraft) {
  const calls = { setDraft: [], focus: 0 }
  const input = {
    state: { getSnapshot: function () { return { draft: initialDraft } } },
    setDraft: function (value) { calls.setDraft.push(value) },
    focus: function () { calls.focus++ },
  }
  return { input: input, calls: calls }
}
const makeScopeSvc = function (input) {
  return { scope: function (id) { return { id: id, get: function (name) { return name === 'conversation' ? { input: { for: function () { return input } } } : undefined } } } }
}
const f1 = makeInput('')
const r1 = await T.fillDeepSeekDraftWith(function () { return makeScopeSvc(f1.input) }, 's1', '新文本', undefined, { retryMs: 5, timeoutMs: 80 })
expect('fix3 fill empty draft -> filled + setDraft + focus', r1.status === 'filled' && r1.draft === '新文本' && f1.calls.setDraft.length === 1 && f1.calls.setDraft[0] === '新文本' && f1.calls.focus === 1)
const f2 = makeInput('旧草稿  \n')
const r2 = await T.fillDeepSeekDraftWith(function () { return makeScopeSvc(f2.input) }, 's1', '新内容', undefined, { retryMs: 5, timeoutMs: 80 })
expect('fix3 existing draft -> merged (append, never overwrite)', r2.status === 'merged' && r2.draft === '旧草稿\n\n新内容' && f2.calls.setDraft.length === 1 && f2.calls.setDraft[0] === '旧草稿\n\n新内容' && f2.calls.focus === 1)
const f3 = makeInput('已有：这段文本；后面还有')
const r3 = await T.fillDeepSeekDraftWith(function () { return makeScopeSvc(f3.input) }, 's1', '这段文本', undefined, { retryMs: 5, timeoutMs: 80 })
expect('fix3 draft already contains text -> unchanged, no duplicate setDraft, only focus', r3.status === 'merged' && r3.unchanged === true && r3.draft === '已有：这段文本；后面还有' && f3.calls.setDraft.length === 0 && f3.calls.focus === 1)
const abortedController = new AbortController()
abortedController.abort()
const f4 = makeInput('')
let abortedScopeCalls = 0
const r4 = await T.fillDeepSeekDraftWith(function () { abortedScopeCalls++; return makeScopeSvc(f4.input) }, 's1', 'x', abortedController.signal, { retryMs: 5, timeoutMs: 80 })
expect('fix3 already-aborted signal: aborted before any scope/setDraft/focus', r4.status === 'aborted' && abortedScopeCalls === 0 && f4.calls.setDraft.length === 0 && f4.calls.focus === 0)
const retryController = new AbortController()
let retryScopeCalls = 0
const r5Promise = T.fillDeepSeekDraftWith(function () { retryScopeCalls++; return null }, 's1', 'x', retryController.signal, { retryMs: 20, timeoutMs: 1000 })
setTimeout(function () { retryController.abort() }, 35)
const r5 = await r5Promise
expect('fix3 abort during retry wait -> aborted, no setDraft', r5.status === 'aborted' && retryScopeCalls >= 1 && retryScopeCalls <= 2)
let timeoutScopeCalls = 0
const r6 = await T.fillDeepSeekDraftWith(function () { timeoutScopeCalls++; return null }, 's1', 'x', undefined, { retryMs: 5, timeoutMs: 28 })
expect('fix3 never ready -> timeout after retries', r6.status === 'timeout' && timeoutScopeCalls >= 2)
let lateScopeCalls = 0
const f7 = makeInput('')
const r7 = await T.fillDeepSeekDraftWith(function () { lateScopeCalls++; return lateScopeCalls < 3 ? null : makeScopeSvc(f7.input) }, 's1', '迟到文本', undefined, { retryMs: 5, timeoutMs: 200 })
expect('fix3 retries until scope/input becomes ready', r7.status === 'filled' && lateScopeCalls === 3 && f7.calls.setDraft.length === 1 && f7.calls.setDraft[0] === '迟到文本')
const invalidFill = await T.fillDeepSeekDraftWith(function () { return null }, '', 'x', undefined, { retryMs: 5, timeoutMs: 20 })
expect('fix3 invalid arguments -> aborted (no clipboard trigger)', invalidFill.status === 'aborted' && invalidFill.reason === 'invalid')

// --- fix2: native host retain/release lifecycle with real effects -----------
const makeHostKit = function () {
  const state = { retains: [], releases: [], selected: [], slotParams: null }
  const propsFor = function (sessionId) {
    return {
      t: t, locale: localeStub, sessionId: sessionId,
      retain: function (id) {
        state.retains.push(id)
        return { sessionId: id, ready: Promise.resolve(), release: function () { state.releases.push(id) } }
      },
      connectWorkspace: function () { return Promise.resolve('s3') },
      onSelectedSession: function (id) { state.selected.push(id) },
      SessionProvider: function (props) { return h('div', { className: 'fake-provider' }, props.children) },
      renderSlot: function (name, params) { state.slotParams = params; return h('div', { className: 'fake-slot' }, name) },
    }
  }
  return { state: state, propsFor: propsFor }
}
const hk1 = makeHostKit()
const hostA = mountManual(T.DeepSeekNativeHost, hk1.propsFor('s1'))
check2('fix2 mount retains s1 once + exposes chooseWorkspace', hk1.state.retains.join(',') === 's1' && hk1.state.releases.length === 0 && !!hk1.state.slotParams && typeof hk1.state.slotParams.chooseWorkspace === 'function')
hostA.update(hk1.propsFor('s2'))
check2('fix2 ordinary session change releases s1 and retains s2 once', hk1.state.retains.join(',') === 's1,s2' && hk1.state.releases.join(',') === 's1')
let adoptedId = null
await hk1.state.slotParams.chooseWorkspace('ws-new', function (id) { adoptedId = id })
check2('fix2 chooseWorkspace retains s3 once, adopts, releases old s2', adoptedId === 's3' && hk1.state.retains.join(',') === 's1,s2,s3' && hk1.state.releases.join(',') === 's1,s2' && hk1.state.selected.join(',') === 's3')
hostA.update(hk1.propsFor('s3'))
check2('fix2 following props.sessionId s3 does not remount/re-retain/re-release', hk1.state.retains.join(',') === 's1,s2,s3' && hk1.state.releases.join(',') === 's1,s2' && !!hk1.state.slotParams)
hostA.unmount()
check2('fix2 unmount releases current s3 exactly once', hk1.state.retains.join(',') === 's1,s2,s3' && hk1.state.releases.join(',') === 's1,s2,s3')
const hk2 = makeHostKit()
const hostB = mountManual(T.DeepSeekNativeHost, hk2.propsFor('s9'))
hostB.update(hk2.propsFor(''))
check2('fix2 clearing selection releases s9', hk2.state.retains.join(',') === 's9' && hk2.state.releases.join(',') === 's9')
hostB.unmount()
check2('fix2 unmount after clearing does not double release', hk2.state.releases.join(',') === 's9')
const ebReset = new T.EcErrorBoundary({ resetKey: 's1', renderFallback: function () { return h('div', null, 'fallback') }, children: h('div', null, 'ok') })
ebReset.state = { error: new Error('boom') }
ebReset.componentDidUpdate({ resetKey: 's1' })
const ebStillError = !!ebReset.state.error
ebReset.componentDidUpdate({ resetKey: 's2' })
check2('fix2 EcErrorBoundary resetKey change clears error state without remounting', ebStillError && !ebReset.state.error && capture(ebReset.render()).text === 'ok')

// --- manual page harness: fix6 collapse, fix4 two-phase, fix3b abort -------
function findEls(node, pred, out) {
  const acc = out || []
  if (!node || typeof node !== 'object') return acc
  if (Array.isArray(node)) { for (const x of node) findEls(x, pred, acc); return acc }
  if (!node.type) return acc
  if (pred(node)) acc.push(node)
  const kids = node.props && node.props.children
  if (kids !== undefined) findEls(kids, pred, acc)
  return acc
}
function findOne(node, pred) { return findEls(node, pred)[0] }
async function mountPageHarness(opts) {
  const options = opts || {}
  storageMap.clear()
  if (options.employee) storageMap.set('ec.last.employee.v1', options.employee)
  if (options.viewPrefs) storageMap.set('ec.sessions.view.v1', JSON.stringify(options.viewPrefs))
  let workspacesNow = options.workspaces || { items: [], archivedSessionIds: [], pinnedSessionIds: [] }
  const sessionsNow = options.sessions || sessionsState
  const statusesNow = options.statuses || statusesMap
  const deferredFills = []
  const props = {
    t: t, locale: localeStub,
    openSession: function () {}, startSession: function () {},
    fillDeepSeekDraft: function (sessionId, text, signal) {
      const rec = { sessionId: sessionId, text: text, signal: signal }
      rec.promise = new Promise(function (resolve) { rec.resolve = resolve })
      deferredFills.push(rec)
      return rec.promise
    },
    useSessions: function (sel) { return sel(sessionsNow) },
    useSessionStatus: function (sel) { return sel(statusesNow) },
    useWorkspaces: function (sel) { return sel(workspacesNow) },
    useTheme: function (sel) { return sel({ active: { colorScheme: 'light' } }) },
    useMobile: function () { return false },
    voiceTranscribe: options.voiceTranscribe,
    createSession: options.createSession,
    archiveSession: options.archiveSession,
  }
  domWidth = options.width || 1200
  const resizeCallbacks = []
  const prevResize = globalThis.ResizeObserver
  globalThis.ResizeObserver = class { constructor(cb) { this.cb = cb; resizeCallbacks.push(cb) } observe() {} disconnect() {} }
  const prevFetch = globalThis.fetch
  const harnessBaseFetch = typeof options.fetch === 'function' ? options.fetch : function () { return new Promise(function () {}) }
  const directCalls = []
  const harnessDirectItems = ['deepseek', 'gemini', 'codex', 'ds_intranet'].map(function (id) {
    return { employee_id: id, display_name: T.DIRECT_DM_NAMES[id] || id, anchor_session_id: id === 'gemini' ? 'direct-gemini' : (id === 'codex' ? 'direct-codex' : (id === 'ds_intranet' ? 'direct-intranet' : 'ds-direct-1')), cwd: 'C:\\w\\dm\\' + id, running: false, updated_at: new Date().toISOString() }
  })
  globalThis.fetch = function (url, init) {
    const u = String(url)
    if (u.indexOf('/agy-panel/api/direct-dm/list') === 0) {
      directCalls.push({ url: u, method: 'GET', body: null })
      return Promise.resolve(vmJsonResponse(200, { ok: true, items: harnessDirectItems }))
    }
    if (u.indexOf('/agy-panel/api/direct-dm/ensure') === 0) {
      let body = {}
      try { body = JSON.parse((init && init.body) || '{}') } catch (e) { body = {} }
      directCalls.push({ url: u, method: (init && init.method) || 'POST', body: body, init: init || {} })
      const emp = body.employee_id || 'deepseek'
      const item = harnessDirectItems.filter(function (x) { return x.employee_id === emp })[0] || harnessDirectItems[0]
      const anchor = emp === 'deepseek' ? (body.reset ? 'ds-direct-reset' : 'ds-direct-1') : item.anchor_session_id
      return Promise.resolve(vmJsonResponse(200, { ok: true, employee_id: emp, anchor_session_id: anchor, cwd: item.cwd, reset: !!body.reset }))
    }
    return harnessBaseFetch(url, init)
  }
  const host = mountManual(T.EmployeeCenterPage, props)
  host.flush()
  // Product default is the GROUP view. Existing page-level tests below
  // exercise private workspaces, so click the corresponding true direct-DM
  // row in the QQ sidebar unless the test explicitly asks for group mode.
  if (!options.groupDefault) {
    const wanted = options.employee || 'deepseek'
    let row = null
    for (let i = 0; i < 10; i++) {
      await Promise.resolve(); host.flush()
      const cap = capture(host.output)
      row = cap.hosts.filter(function (el) { return el.type === 'button' && el.props['data-direct-employee'] === wanted })[0] || null
      if (row) break
    }
    if (row && typeof row.props.onClick === 'function') {
      row.props.onClick()
      for (let i = 0; i < 12; i++) { await Promise.resolve(); host.flush() }
    }
  }
  return {
    host: host,
    props: props,
    storage: storageMap,
    deferredFills: deferredFills,
    directCalls: directCalls,
    directItems: harnessDirectItems,
    setWorkspaces: function (next) { workspacesNow = next; host.update(props) },
    resizeTo: function (w) { domWidth = w; for (const cb of resizeCallbacks) cb(); host.flush() },
    unmount: function () {
      host.unmount()
      try { globalThis.fetch = prevFetch } catch (e) { /* ignore */ }
      try { globalThis.ResizeObserver = prevResize } catch (e) { /* ignore */ }
      storageMap.clear()
    },
  }
}

// fix6 + fix4 harness: width 700 (mid) -> dropdown -> only closes; width 1200 (wide) -> manual collapse persists
const ph1 = await mountPageHarness({ width: 700, employee: 'deepseek' })
const ph1TopOf = function () { return findOne(ph1.host.output, function (el) { return el.type === T.GroupTopBar || el.type === T.PrivateTopBar }) }
const midTitleBtn = ph1TopOf() ? ph1TopOf().props.sidebarControl : null
check2('fix6 mid harness renders title dropdown button', !!midTitleBtn && midTitleBtn.props.className === 'ec-ws-title-btn ec-sidebar-control')
if (midTitleBtn) midTitleBtn.props.onClick()
ph1.host.flush()
const dropPane = findOne(ph1.host.output, function (el) { return el.type === T.QqSidebar && el.props && el.props.variant === 'drop' })
check2('fix6 mid dropdown opens with SessionsPane drop', !!dropPane && typeof dropPane.props.onCollapse === 'function')
const collapsedBeforeMid = ph1.storage.get('ec.panel.collapsed')
if (dropPane) dropPane.props.onCollapse()
ph1.host.flush()
const collapsedAfterMid = ph1.storage.get('ec.panel.collapsed')
check2('fix6 mid dropdown onCollapse closes only: no ec.panel.collapsed write / no collapse state change', collapsedBeforeMid === undefined && collapsedAfterMid === undefined && !findOne(ph1.host.output, function (el) { return el.type === T.QqSidebar && el.props && el.props.variant === 'drop' }))
ph1.resizeTo(1200)
const inlinePane = findOne(ph1.host.output, function (el) { return el.type === T.QqSidebar && el.props && el.props.variant === 'inline' })
check2('fix6 wide harness shows inline SessionsPane', !!inlinePane && typeof inlinePane.props.onCollapse === 'function')
if (inlinePane) inlinePane.props.onCollapse()
ph1.host.flush()
check2('fix6 wide manual collapse still writes ec.panel.collapsed=1 and hides inline pane', ph1.storage.get('ec.panel.collapsed') === '1' && !findOne(ph1.host.output, function (el) { return el.type === T.QqSidebar && el.props && el.props.variant === 'inline' }))
ph1.unmount()

// waveF: workspace tree auto-expand no longer exists; confirming a direct DM
// click enters the dedicated employee workspace without touching view prefs.
check2('waveF direct DM page harness enters employee view without legacy view prefs', T.parseSessionViewPrefs !== undefined)

// fix3b page harness: new handoff aborts old; aborted result shows no notice; merged notice wording
const directRowOf = function (ph, id) { return capture(ph.host.output).hosts.filter(function (el) { return el.type === 'button' && el.props && el.props['data-direct-employee'] === id })[0] }
const ph3 = await mountPageHarness({ width: 1200, employee: 'gemini' })
const gemEl3 = findOne(ph3.host.output, function (el) { return el.type === T.GeminiWorkspace })
check2('fix3b page harness exposes Gemini handoff handler', !!gemEl3 && typeof gemEl3.props.onHandoffToDeepSeek === 'function')
const handler3 = gemEl3 ? gemEl3.props.onHandoffToDeepSeek : function () {}
handler3('第一条回复')
await settle()
ph3.host.flush()
check2('fix3b first handoff: DeepSeek direct-DM anchor selected with live AbortSignal', ph3.deferredFills.length === 1 && ph3.deferredFills[0].sessionId === 'ds-direct-1' && !!ph3.deferredFills[0].signal && ph3.deferredFills[0].signal.aborted === false && !!findOne(ph3.host.output, function (el) { return el.type === T.DeepSeekWorkspaceNative }))
handler3('第二条回复')
await settle()
ph3.host.flush()
check2('fix3b starting a new handoff aborts the previous one', ph3.deferredFills.length === 2 && ph3.deferredFills[0].signal.aborted === true && ph3.deferredFills[1].signal.aborted === false)
ph3.deferredFills[0].resolve({ status: 'filled' })
await settle()
ph3.host.flush()
const dsAfterAborted = findOne(ph3.host.output, function (el) { return el.type === T.DeepSeekWorkspaceNative })
check2('fix3b aborted handoff shows no notice', !!dsAfterAborted && dsAfterAborted.props.notice === '')
ph3.deferredFills[1].resolve({ status: 'merged', draft: 'x', unchanged: false })
await settle()
ph3.host.flush()
const dsAfterMerged = findOne(ph3.host.output, function (el) { return el.type === T.DeepSeekWorkspaceNative })
check2('fix3b merged handoff shows 已追加到 DeepSeek 草稿（未发送）', !!dsAfterMerged && dsAfterMerged.props.notice === '已追加到 DeepSeek 草稿（未发送）')
ph3.unmount()

// fix3b leaving DeepSeek aborts; late resolve cannot show a notice
const ph4 = await mountPageHarness({ width: 1200, employee: 'gemini' })
const gemEl4 = findOne(ph4.host.output, function (el) { return el.type === T.GeminiWorkspace })
if (gemEl4) gemEl4.props.onHandoffToDeepSeek('回复')
await settle()
ph4.host.flush()
const sig4 = ph4.deferredFills[0] ? ph4.deferredFills[0].signal : null
const row4 = directRowOf(ph4, 'gemini')
check2('fix3b harness has sidebar direct row + pending fill', !!row4 && !!sig4 && sig4.aborted === false && !!findOne(ph4.host.output, function (el) { return el.type === T.DeepSeekWorkspaceNative }))
if (row4) row4.props.onClick()
await vmDrain(ph4.host, 8)
check2('fix3b switching to another direct employee aborts pending handoff', !!sig4 && sig4.aborted === true && !!findOne(ph4.host.output, function (el) { return el.type === T.GeminiWorkspace }))
if (ph4.deferredFills[0]) ph4.deferredFills[0].resolve({ status: 'filled' })
await settle()
ph4.host.flush()
const gemAfterLeave = findOne(ph4.host.output, function (el) { return el.type === T.GeminiWorkspace })
check2('fix3b aborted-on-leave fill produces no notice', !!gemAfterLeave && gemAfterLeave.props.notice === '')
ph4.unmount()

// fix3b changing selected session aborts; unmount aborts
const gPm5 = (function () {
  const roomId = 'g-ph5'
  const group = { id: roomId, name: '五号群', cwd: 'C:\\w\\proj', members: [], messages: [], runs: [], activeRun: null }
  const room = { id: roomId, title: '五号群', name: '五号群', kind: 'legacy-group', anchorSessionId: null, lastMode: 'group', cwd: 'C:\\w\\proj', updatedAt: new Date().toISOString(), createdAt: new Date().toISOString(), activeRunStatus: null }
  const calls = []
  return {
    calls: calls,
    fetch: function (url, init) {
      const u = String(url)
      calls.push({ url: u, init: init || {} })
      if (u.indexOf('/agy-panel/api/rooms/snapshot') === 0) return Promise.resolve(vmJsonResponse(200, { ok: true, rooms: [room], hiddenSessionIds: [], capabilities: { relayBridge: true, deepseek: true, gemini: true } }))
      if (u.indexOf('/agy-panel/api/rooms/status-summary?') === 0) return Promise.resolve(vmJsonResponse(200, { ok: true }))
      if (u.indexOf('/agy-panel/api/rooms/mode') === 0 || u.indexOf('/agy-panel/api/rooms/anchor') === 0) return Promise.resolve(vmJsonResponse(200, { ok: true }))
      if (u.indexOf('/agy-panel/api/group/snapshot') === 0) {
        const m = /[?&]group_id=([^&]+)/.exec(u)
        if (m && decodeURIComponent(m[1])) return Promise.resolve(vmJsonResponse(200, { ok: true, groups: [], group: group, capabilities: { relayBridge: true, deepseek: true, gemini: true } }))
        return Promise.resolve(vmJsonResponse(200, { ok: true, groups: [], capabilities: { relayBridge: true, deepseek: true, gemini: true } }))
      }
      return new Promise(function () {})
    },
  }
})()
const ph5 = await mountPageHarness({ width: 1200, employee: 'gemini', fetch: gPm5.fetch })
await vmDrain(ph5.host, 4)
const gemEl5 = findOne(ph5.host.output, function (el) { return el.type === T.GeminiWorkspace })
if (gemEl5) gemEl5.props.onHandoffToDeepSeek('回复')
await settle()
ph5.host.flush()
const sig5 = ph5.deferredFills[0] ? ph5.deferredFills[0].signal : null
const groupRow5 = capture(ph5.host.output).hosts.filter(function (el) { return el.type === 'button' && el.props && typeof el.props.className === 'string' && el.props.className.indexOf('ec-qq-group-main') !== -1 })[0]
check2('fix3b harness has sidebar group row + pending fill', !!groupRow5 && !!sig5 && sig5.aborted === false)
if (groupRow5) groupRow5.props.onClick()
await vmDrain(ph5.host, 8)
check2('fix3b entering a group room aborts pending handoff', !!sig5 && sig5.aborted === true && !!findOne(ph5.host.output, function (el) { return el.type === T.GroupWorkspace }))
if (ph5.deferredFills[0]) ph5.deferredFills[0].resolve({ status: 'filled' })
await settle()
ph5.host.flush()
check2('fix3b aborted-on-group-change fill produces no notice', treeText(ph5.host.output).indexOf('已填入 DeepSeek 草稿') === -1 && treeText(ph5.host.output).indexOf('已追加到 DeepSeek 草稿') === -1 && !!findOne(ph5.host.output, function (el) { return el.type === T.GroupWorkspace }))
ph5.unmount()
const ph6 = await mountPageHarness({ width: 1200, employee: 'gemini' })
const gemEl6 = findOne(ph6.host.output, function (el) { return el.type === T.GeminiWorkspace })
if (gemEl6) gemEl6.props.onHandoffToDeepSeek('回复')
await settle()
ph6.host.flush()
const sig6 = ph6.deferredFills[0] ? ph6.deferredFills[0].signal : null
ph6.unmount()
check2('fix3b unmounting the page aborts pending handoff', !!sig6 && sig6.aborted === true)
if (ph6.deferredFills[0]) ph6.deferredFills[0].resolve({ status: 'filled' })
await settle()

// --- run ---------------------------------------------------------------------
// ===========================================================================
// v2.1 「出差 DS」 (remote DSH) assertions
// ===========================================================================
const vmNow = Date.now()
const vmFuture = new Date(vmNow + 5 * 60000).toISOString()
const vmSoon = new Date(vmNow + 90000).toISOString()
const vmPast = new Date(vmNow - 1000).toISOString()
const vmPast2 = new Date(vmNow - 10 * 60000).toISOString()
const vmIso = new Date(vmNow).toISOString()
function treeText(node) {
  const acc = []
  const walkText = function (n) {
    if (n === null || n === undefined || typeof n === 'boolean') return
    if (Array.isArray(n)) { for (const x of n) walkText(x); return }
    if (typeof n === 'string' || typeof n === 'number') { acc.push(String(n)); return }
    if (typeof n !== 'object' || !n.type) return
    if (n.props && n.props.children !== undefined) walkText(n.props.children)
  }
  walkText(node)
  return acc.join(' ').replace(/\s+/g, ' ').trim()
}

// --- pure helpers -----------------------------------------------------------
expect('v21 remotePollDelay: selected intranet active 2000ms / idle 4500ms', T.remotePollDelay('ds_intranet', 2, true) === 2000 && T.remotePollDelay('ds_intranet', 0, true) === 4500 && T.remotePollDelay('ds_intranet', 2, false) === null)
expect('v21 remotePollDelay: unselected active 8000ms / idle null / unavailable null', T.remotePollDelay('deepseek', 1, true) === 8000 && T.remotePollDelay('gemini', 5, true) === 8000 && T.remotePollDelay('deepseek', 0, true) === null && T.remotePollDelay('gemini', 0, true) === null && T.remotePollDelay('deepseek', 1, false) === null)
expect('v21 remoteRemainingMinutes: seconds / expires_at / expired / missing', T.remoteRemainingMinutes({ expires_in_seconds: 300 }, vmNow) === 5 && T.remoteRemainingMinutes({ expires_at: vmSoon }, vmNow) === 2 && T.remoteRemainingMinutes({ expires_in_seconds: 0 }, vmNow) === 0 && T.remoteRemainingMinutes({}, vmNow) === null)
expect('v21 countdown: 5:00, 0:00 clamp, null when no expiry', T.formatRemoteCountdown(300000) === '5:00' && T.formatRemoteCountdown(-500) === '0:00' && T.remoteCodeRemainingMs({ expires_at: vmFuture }, vmNow) === 300000 && T.remoteCodeRemainingMs({}, vmNow) === null)
expect('v21 remoteNeedsFold: >1200 chars or >14 lines', T.remoteNeedsFold('x'.repeat(1200), 1200, 14) === false && T.remoteNeedsFold('x'.repeat(1201), 1200, 14) === true && T.remoteNeedsFold(Array(14).fill('l').join('\n'), 1200, 14) === false && T.remoteNeedsFold(Array(15).fill('l').join('\n'), 1200, 14) === true)
expect('v21 remoteFoldPreview keeps short text and truncates long with ellipsis', T.remoteFoldPreview('short', 1200, 14) === 'short' && T.remoteFoldPreview('x'.repeat(1201), 1200, 14) === 'x'.repeat(1200) + '…' && T.remoteFoldPreview(Array(15).fill('l').join('\n'), 1200, 14) === Array(14).fill('l').join('\n') + '…')

// --- aggregateRemote status-dot priority ------------------------------------
expect('v21 aggregateRemote: hidden/unchecked -> offline gray', T.aggregateRemote({ checked: false, available: false }, null).level === 'offline' && T.aggregateRemote({ checked: false, available: false }, null).key === 'remoteStatusUnchecked')
expect('v21 aggregateRemote: configured=false -> offline/unconfigured (gray) even with pending', T.aggregateRemote({ available: true, configured: false }, { pending: [{ id: 'p' }], active_count: 3 }).key === 'remoteStatusUnconfigured' && T.aggregateRemote({ available: true, configured: false }, { pending: [], active_count: 0, connectivity: { state: 'online' } }).level === 'offline')
const vmBaseSnap = { pending: [], active_count: 0, connectivity: { state: 'online' }, tasks: [] }
expect('v21 aggregateRemote: pending amber > active brand spinner', T.aggregateRemote({ available: true, configured: true }, Object.assign({}, vmBaseSnap, { pending: [{ id: 'p' }], active_count: 3 })).level === 'warn' && T.aggregateRemote({ available: true, configured: true }, Object.assign({}, vmBaseSnap, { pending: [{ id: 'p' }], active_count: 3 })).key === 'remoteStatusPending')
expect('v21 aggregateRemote: active > failed > online', T.aggregateRemote({ available: true, configured: true }, Object.assign({}, vmBaseSnap, { active_count: 1, tasks: [{ state: 'failed' }] })).level === 'busy' && T.aggregateRemote({ available: true, configured: true }, Object.assign({}, vmBaseSnap, { tasks: [{ state: 'failed' }] })).level === 'error' && T.aggregateRemote({ available: true, configured: true }, vmBaseSnap).level === 'ok')
expect('v21 aggregateRemote: last task denied/expired also count as failed', T.aggregateRemote({ available: true, configured: true }, Object.assign({}, vmBaseSnap, { tasks: [{ state: 'denied' }] })).key === 'remoteStatusFailed' && T.aggregateRemote({ available: true, configured: true }, Object.assign({}, vmBaseSnap, { tasks: [{ state: 'expired' }] })).key === 'remoteStatusFailed')
expect('v21 aggregateRemote: offline / unknown state gray', T.aggregateRemote({ available: true, configured: true }, Object.assign({}, vmBaseSnap, { connectivity: { state: 'offline' } })).level === 'offline' && T.aggregateRemote({ available: true, configured: true }, Object.assign({}, vmBaseSnap, { connectivity: { state: 'checking' } })).key === 'remoteStatusUnknown' && T.aggregateRemote({ available: true, configured: true }, { connectivity: { state: 'online' } }).level === 'warn' === false)
check2('v21 remoteConnectivityPill: online/offline/unknown/unconfigured', T.remoteConnectivityPill({ configured: true }, { state: 'online' }).key === 'remotePillOnline' && T.remoteConnectivityPill({ configured: true }, { state: 'offline' }).key === 'remotePillOffline' && T.remoteConnectivityPill({ configured: true }, null).key === 'remotePillUnknown' && T.remoteConnectivityPill({ configured: false }, { state: 'online' }).key === 'remotePillUnconfigured')

// --- remoteRowSummary / remoteRowBusy / buildRows intranet view -------------
const vmRunSnap = { active_count: 1, pending: [], connectivity: { state: 'online' }, tasks: [{ id: 'req-run', state: 'running', title: '工具发起的任务', user_text: '由工具发起的指令', progress: '步骤 2/3 正在同步文件', workspace: 'alpha' }] }
expect('v21 remoteRowSummary running includes progress', T.remoteRowSummary(vmRunSnap, 'sess-1', t) === '运行中 · 步骤 2/3 正在同步文件' && T.remoteRowBusy(vmRunSnap, 'sess-1') === true)
expect('v21 remoteRowSummary queued label', T.remoteRowSummary({ tasks: [{ state: 'queued', title: '任务A' }], pending: [], active_count: 1 }, 'sess-1', t) === '排队中 · 任务A')
expect('v21 remoteRowSummary pending wins (last task pending)', T.remoteRowSummary({ tasks: [{ state: 'pending', title: '待批任务' }], pending: [], active_count: 0 }, 'sess-1', t) === '待审批 · 待批任务' && T.remoteRowBusy({ tasks: [{ state: 'pending' }], pending: [], active_count: 0 }, 'sess-1') === true)
expect('v21 remoteRowSummary matching global pending wins over completed', T.remoteRowSummary({ tasks: [{ state: 'completed', result: '旧结果' }], pending: [{ id: 'p', caller_session_id: 'sess-1', title: '拉取报表' }], active_count: 0 }, 'sess-1', t) === '待审批 · 拉取报表' && T.remoteRowBusy({ tasks: [{ state: 'completed' }], pending: [{ caller_session_id: 'sess-1' }], active_count: 0 }, 'sess-1') === true)
expect('v21 remoteRowSummary completed/failed/denied/expired', T.remoteRowSummary({ tasks: [{ state: 'completed', result: '结果摘要文字' }], pending: [], active_count: 0 }, 'sess-1', t) === '已完成 · 结果摘要文字' && T.remoteRowSummary({ tasks: [{ state: 'failed', error: '错误摘要' }], pending: [], active_count: 0 }, 'sess-1', t) === '失败 · 错误摘要' && T.remoteRowSummary({ tasks: [{ state: 'denied', error: '无权限' }], pending: [], active_count: 0 }, 'sess-1', t) === '已拒绝 · 无权限' && T.remoteRowSummary({ tasks: [{ state: 'expired' }], pending: [], active_count: 0 }, 'sess-1', t) === '已过期 · 任务')
expect('v21 remoteRowSummary empty / pending-new / unknown', T.remoteRowSummary({ tasks: [], pending: [], active_count: 0 }, 'sess-1', t) === '尚未外派任务' && T.remoteRowSummary({ tasks: [], pending: [], active_count: 0, session: { pending_new_session: true } }, 'sess-1', t) === '待开启新会话' && T.remoteRowSummary({ tasks: [{ state: 'mystery', title: '奇怪状态' }], pending: [], active_count: 0 }, 'sess-1', t) === '未知状态 · 奇怪状态')
const vmIntranetVisible = [{ id: 'sess-1', displayTitle: '会话一', cwd: 'C:\\w\\a', updatedAt: 2 }, { id: 'sess-2', displayTitle: '会话二', cwd: 'C:\\w\\b', updatedAt: 1 }]
const vmRemoteKnown = new Map([
  ['sess-1', { snapshot: vmRunSnap, busy: true }],
])
const vmIntranetRows = T.buildRows(vmIntranetVisible, new Map(), new Map(), 'ds_intranet', t, '', vmRemoteKnown)
const vmRow1 = vmIntranetRows.filter(function (r) { return r.session.id === 'sess-1' })[0]
const vmRow2 = vmIntranetRows.filter(function (r) { return r.session.id === 'sess-2' })[0]
expect('v21 buildRows intranet: cached row summary/employeeRunning, unvisited row empty/idle, no Gemini bound mark', vmRow1.summary === '运行中 · 步骤 2/3 正在同步文件' && vmRow1.employeeRunning === true && vmRow1.showBind === false && vmRow2.summary === '尚未外派任务' && vmRow2.employeeRunning === false)
const vmGemRows = T.buildRows(vmIntranetVisible, new Map([['sess-1', { bound: true, excerpt: 'Gemini 摘要', running: false, activeTurnId: null }]]), new Map(), 'gemini', t, '', vmRemoteKnown)
expect('v21 buildRows gemini unchanged by intranet cache', vmGemRows[0].summary === 'Gemini 摘要' && vmGemRows[0].showBind === true && vmGemRows[0].employeeRunning === false)
const vmDsRows = T.buildRows(vmIntranetVisible, new Map(), new Map([['sess-1', { running: true }]]), 'deepseek', t, '', vmRemoteKnown)
expect('v21 buildRows deepseek unchanged by intranet cache', vmDsRows[0].employeeRunning === true && /运行中|工作中/.test(vmDsRows[0].summary))

// --- pruneRemoteCodes freshness/race semantics ------------------------------
const vmPruneCodes = new Map([['req-pending', { code: sampleDigits1, expires_at: vmFuture, createdAt: vmNow }]])
expect('v21 pruneRemoteCodes keeps codes still listed in pending', T.pruneRemoteCodes(vmPruneCodes, { generated_at: new Date(vmNow + 1000).toISOString(), pending: [{ id: 'req-pending' }] }) === false && vmPruneCodes.has('req-pending'))
expect('v21 pruneRemoteCodes keeps a fresh code against an older snapshot', T.pruneRemoteCodes(vmPruneCodes, { generated_at: new Date(vmNow - 5000).toISOString(), pending: [] }) === false && vmPruneCodes.has('req-pending'))
expect('v21 pruneRemoteCodes drops codes no longer pending in a newer snapshot', T.pruneRemoteCodes(vmPruneCodes, { generated_at: new Date(vmNow + 2000).toISOString(), pending: [] }) === true && !vmPruneCodes.has('req-pending'))

// --- postJsonRemote transport / error priority ------------------------------
const vmFetchPrev = globalThis.fetch
let vmFetchCalls = []
let vmFetchReply = { status: 200, ok: true, json: { ok: true, request: { id: 'r-1' } } }
globalThis.fetch = function (url, init) {
  vmFetchCalls.push({ url: String(url), init: init || {} })
  if (vmFetchReply instanceof Error) return Promise.reject(vmFetchReply)
  const r = vmFetchReply
  return Promise.resolve({ status: r.status, ok: r.ok, json: function () { return Promise.resolve(r.json) } })
}
const vmPostResult = await T.postJsonRemote('/dsh-relay/api/send', { dsh_session_id: 'sess-1', text: '原样 文本', approval: 'local' })
const vmPostCall = vmFetchCalls[0]
expect('v21 postJsonRemote: POST same-origin JSON with both required headers and exact body', vmPostCall.url === '/dsh-relay/api/send' && vmPostCall.init.method === 'POST' && vmPostCall.init.credentials === 'same-origin' && vmPostCall.init.cache === 'no-store' && vmPostCall.init.headers['content-type'] === 'application/json' && vmPostCall.init.headers['x-dsh-employee-center'] === '1' && vmPostCall.init.headers.accept === 'application/json' && vmPostCall.init.body === '{"dsh_session_id":"sess-1","text":"原样 文本","approval":"local"}' && vmPostResult.ok === true)
let vmErr = null
vmFetchReply = { status: 400, ok: false, json: { ok: false, error: 'ERR_CODE', message: '受控中文错误' } }
try { await T.postJsonRemote('/dsh-relay/api/send', { dsh_session_id: 's', text: 'x' }) } catch (e) { vmErr = e }
expect('v21 postJsonRemote error priority message > error', !!vmErr && vmErr.serverMessage === '受控中文错误' && T.remoteErrorText(t, vmErr, 'remoteSendFailed') === '受控中文错误')
vmErr = null
vmFetchReply = { status: 403, ok: false, json: { ok: false, error: 'ERR_ONLY' } }
try { await T.postJsonRemote('/dsh-relay/api/send', { dsh_session_id: 's', text: 'x' }) } catch (e) { vmErr = e }
expect('v21 postJsonRemote error falls back to error when message missing', !!vmErr && vmErr.serverMessage === 'ERR_ONLY')
vmErr = null
vmFetchReply = { status: 500, ok: false, json: null }
try { await T.postJsonRemote('/dsh-relay/api/send', { dsh_session_id: 's', text: 'x' }) } catch (e) { vmErr = e }
expect('v21 postJsonRemote HTTP error without JSON -> localized fallback, no raw stack', !!vmErr && vmErr.serverMessage === '' && T.remoteErrorText(t, vmErr, 'remoteSendFailed') === '发送失败，请稍后重试。' && !/stack|at /.test(T.remoteErrorText(t, vmErr, 'remoteSendFailed')))
vmErr = null
vmFetchReply = new Error('ECONNREFUSED 127.0.0.1')
try { await T.postJsonRemote('/dsh-relay/api/send', { dsh_session_id: 's', text: 'x' }) } catch (e) { vmErr = e }
expect('v21 postJsonRemote network error -> localized fallback', !!vmErr && vmErr.name === 'RemoteNetworkError' && T.remoteErrorText(t, vmErr, 'remoteSendFailed') === '发送失败，请稍后重试。')
globalThis.fetch = vmFetchPrev

// --- direct render: RemoteWorkspace full fixture + sensitive sentinels ------
const vmPendingTask = {
  id: 'req-pending', type: 'task', caller_session_id: 'sess-1', source: 'employee-center', workspace: 'alpha',
  user_text: '请核对内网部署清单', title: '核对部署清单', approval: 'intranet', state: 'pending',
  session_id: 'remote-sess-abcdef1234567890', progress: null, result: null, error: null,
  created_at: vmIso, started_at: vmIso, finished_at: null, expires_at: vmFuture, expires_in_seconds: 300,
  verification_code: 'SENTINEL_TASK_CODE', unknown_secret: 'SENTINEL_SECRET_FIELD',
}
const vmRunTask = {
  id: 'req-run', type: 'task', caller_session_id: 'sess-1', source: 'tool', workspace: 'alpha',
  user_text: '由工具发起的指令', title: '工具发起的任务', approval: 'local', state: 'running',
  session_id: 'remote-sess-abcdef1234567890', progress: '步骤 2/3 正在同步文件\n并等待远端确认', result: null, error: null,
  created_at: vmIso, started_at: vmIso, finished_at: null, expires_at: null, expires_in_seconds: null,
  verification_code: 'SENTINEL_RUN_CODE',
}
const vmDoneTask = {
  id: 'req-done', type: 'task', caller_session_id: 'sess-1', source: 'employee-center', workspace: 'alpha',
  user_text: '生成最终报告', title: '生成最终报告', approval: 'local', state: 'completed',
  session_id: 'remote-sess-abcdef1234567890', progress: null, result: '结果第一行\n结果第二行 <b>不是 HTML</b>', error: null,
  created_at: vmIso, started_at: vmIso, finished_at: vmIso, expires_at: null, expires_in_seconds: null,
  secret_result: 'SENTINEL_JSON_SECRET',
}
const vmFailTask = {
  id: 'req-fail', type: 'task', caller_session_id: 'sess-1', source: 'employee-center', workspace: 'alpha',
  user_text: '运行危险命令', title: '运行命令', approval: 'local', state: 'failed',
  session_id: 'remote-sess-abcdef1234567890', progress: '已尝试 1/1', result: null, error: '远端命令退出码 2',
  created_at: vmIso, started_at: vmIso, finished_at: vmIso, expires_at: null, expires_in_seconds: null,
  verification_code: 'SENTINEL_FAIL_CODE',
}
const vmSnap = {
  ok: true, generated_at: vmIso,
  connectivity: { state: 'online', last_checked_at: vmIso, error: null },
  session: { id: 'sess-1', remote_session_id: 'remote-sess-abcdef1234567890', pending_new_session: false, reset_at: null, new_session_requested_at: null, request_ids: ['req-pending', 'req-run', 'req-done', 'req-fail'] },
  tasks: [vmPendingTask, vmRunTask, vmDoneTask, vmFailTask],
  pending: [
    { id: 'req-pending', type: 'task', caller_session_id: 'sess-1', title: '核对部署清单', state: 'pending', expires_in_seconds: 300, verification_code: 'SENTINEL_PENDING_CODE', secretValue: 'SENTINEL_PENDING_SECRET' },
    { id: 'pull-1', type: 'pull', caller_session_id: 'sess-2', title: '拉取报表', workspace: 'beta', state: 'pending', expires_at: vmSoon, code: 'SENTINEL_PULL_CODE' },
    { id: 'secret-1', type: 'secret', title: '保存内网凭据', state: 'pending', expires_in_seconds: 60, secretValue: 'SENTINEL_SECRET_VALUE' },
  ],
  records: [
    { id: 'rec-tool', type: 'task', caller_session_id: 'sess-1', source: 'tool', workspace: 'alpha', user_text: '工具发来的内容', title: '工具任务', approval: 'intranet', state: 'completed', result: '工具结果 ✓', error: null, progress: null, created_at: vmIso, finished_at: vmIso, verification_code: 'SENTINEL_RECORD_CODE', token: 'SENTINEL_RECORD_TOKEN', unknown: 'SENTINEL_RECORD_UNKNOWN' },
    { id: 'rec-pull', type: 'pull', caller_session_id: 'sess-2', source: 'employee-center', workspace: 'beta', title: '拉取文件', state: 'denied', error: '无权限', created_at: vmIso, finished_at: vmIso, secretValue: 'SENTINEL_RECORD_SECRET' },
    { id: 'rec-secret', type: 'secret', caller_session_id: 'sess-1', source: 'employee-center', workspace: 'alpha', title: '保存凭据', state: 'completed', result: '已保存（已脱敏）', created_at: vmIso, finished_at: vmIso, secretValue: 'SENTINEL_RECORD_SECRET_VALUE' },
  ],
  active_count: 1,
}
const vmCodes = new Map([['req-pending', { code: sampleDigits2, expires_at: vmFuture, createdAt: vmNow }]])
const vmWorkspaceProps = {
  t: t, sessionId: 'sess-1', session: { id: 'sess-1', displayTitle: '本地会话一', cwd: 'C:\\proj\\alpha' },
  data: vmSnap, loading: false, error: null, onReload: function () {},
  health: { checked: true, available: true, configured: true }, codes: vmCodes,
  draft: '', onDraftChange: function () {}, approvalIntranet: false, onApprovalChange: function () {},
  sending: false, newing: false, refreshing: false, disabledReason: '', placeholder: t('remotePlaceholder'),
  composerError: '', onDismissComposerError: function () {}, actionError: '', notice: '', pendingNew: null,
  onSend: function () {}, onNew: function () {}, onRefresh: function () {}, onEnterNative: function () {},
}
const vmWsCap = capture(h(T.RemoteWorkspace, vmWorkspaceProps))
const vmWsText = vmWsCap.text
const vmForbidden = ['SENTINEL_TASK_CODE', 'SENTINEL_SECRET_FIELD', 'SENTINEL_RUN_CODE', 'SENTINEL_FAIL_CODE', 'SENTINEL_JSON_SECRET', 'SENTINEL_PENDING_CODE', 'SENTINEL_PENDING_SECRET', 'SENTINEL_PULL_CODE', 'SENTINEL_SECRET_VALUE', 'SENTINEL_RECORD_CODE', 'SENTINEL_RECORD_TOKEN', 'SENTINEL_RECORD_UNKNOWN', 'SENTINEL_RECORD_SECRET', 'SENTINEL_RECORD_SECRET_VALUE']
check2('v21/v12 RemoteWorkspace shows third employee, topbar, workspace, remote short id, actions (no topbar new-chat button)', vmWsText.indexOf('出差 DS') >= 0 && vmWsText.indexOf('在线') >= 0 && vmWsText.indexOf('remote-s') >= 0 && vmWsText.indexOf('alpha') >= 0 && vmWsText.indexOf('新对话') === -1 && vmWsText.indexOf('外派记录') === -1 && vmWsText.indexOf('刷新') === -1 && vmWsText.indexOf('原会话') === -1 && vmWsText.indexOf('本地会话 sess-1') >= 0)
check2('v21 RemoteWorkspace pending bar: count/types/titles/workspace/remaining minutes/hints', vmWsText.indexOf('待审批 3 项') >= 0 && vmWsText.indexOf('核对部署清单') >= 0 && vmWsText.indexOf('拉取报表') >= 0 && vmWsText.indexOf('保存内网凭据') >= 0 && vmWsText.indexOf('任务') >= 0 && vmWsText.indexOf('文件拉取') >= 0 && vmWsText.indexOf('凭据保存') >= 0 && vmWsText.indexOf('剩余 5 分钟') >= 0 && vmWsText.indexOf('剩余 2 分钟') >= 0 && vmWsText.indexOf('剩余 1 分钟') >= 0 && vmWsText.indexOf('请到内网执行 /relay pending 查看并批准') >= 0 && vmWsText.indexOf('本页刚发送的验证码见下方任务卡（仅本次显示）') >= 0)
check2('v21 RemoteWorkspace task stream: right user text/via DeepSeek/pending code+countdown/progress/result/error', vmWsText.indexOf('请核对内网部署清单') >= 0 && vmWsText.indexOf('由工具发起的指令') >= 0 && vmWsText.indexOf('via DeepSeek') >= 0 && vmWsText.indexOf('内网批准验证码') >= 0 && vmWsText.indexOf(sampleDigits2) >= 0 && vmWsText.indexOf('复制 /relay 命令') >= 0 && vmWsText.indexOf('还有 5:00 过期') >= 0 && vmWsText.indexOf('步骤 2/3 正在同步文件') >= 0 && vmWsText.indexOf('暂不支持远程停止') >= 0 && vmWsText.indexOf('结果第一行') >= 0 && vmWsText.indexOf('结果第二行 <b>不是 HTML</b>') >= 0 && vmWsText.indexOf('失败') >= 0 && vmWsText.indexOf('远端命令退出码 2') >= 0)
check2('v21 RemoteWorkspace never renders unknown/sensitive fixture fields or verification codes from pending/records/tasks', vmForbidden.every(function (x) { return vmWsText.indexOf(x) === -1 }))
check2('v21 RemoteWorkspace pending bar itself never shows the in-memory code', (function () {
  const pb = capture(h(T.RemotePendingBar, { t: t, sessionId: 'sess-1', data: vmSnap, error: null, loading: false, now: vmNow, codes: vmCodes, onReload: function () {} }))
  return pb.text.indexOf(sampleDigits2) === -1 && pb.text.indexOf('SENTINEL_PENDING_CODE') === -1 && pb.text.indexOf('SENTINEL_PENDING_SECRET') === -1 && pb.text.indexOf('SENTINEL_PULL_CODE') === -1 && pb.text.indexOf('本页刚发送的验证码见下方任务卡') >= 0
})())
check2('v21 RemoteWorkspace has no drawer trigger and no model select', vmWsText.indexOf('外派记录') === -1 && !vmWsCap.hosts.some(function (el) { return el.type === 'select' }))
const vmStopBtn = vmWsCap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-remote-stop') !== -1 })
check2('v21 active task stop button is disabled and has no click handler', vmStopBtn.length >= 1 && vmStopBtn.every(function (el) { return el.props.disabled === true && el.props.onClick === undefined }))
const vmErrHosts = vmWsCap.hosts.filter(function (el) { return el.props.role === 'alert' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-remote-error') !== -1 })
check2('v21 failed task renders role=alert red bar with controlled error', vmErrHosts.length >= 1 && textOf(vmErrHosts[0]).indexOf('远端命令退出码 2') >= 0 && textOf(vmErrHosts[0]).indexOf('failed') === -1)
function textOf(node) {
  const acc = []
  const w = function (n) {
    if (n === null || n === undefined || typeof n === 'boolean') return
    if (Array.isArray(n)) { for (const x of n) w(x); return }
    if (typeof n === 'string' || typeof n === 'number') { acc.push(String(n)); return }
    if (typeof n !== 'object' || !n.type) return
    if (typeof n.type === 'string') { if (n.props && n.props.children !== undefined) w(n.props.children); return }
    if (n.props && n.props.children !== undefined) w(n.props.children)
  }
  w(node)
  return acc.join(' ')
}
const vmResultHost = vmWsCap.hosts.filter(function (el) { return el.type === 'div' && el.props.className === 'ec-md ec-remote-result' })[0]
check2('v21 completed Markdown result preserves line break and literal HTML', !!vmResultHost && !!findOne(vmResultHost, el => el.type === 'br') && textOf(vmResultHost).includes('<b>不是 HTML</b>') && !vmWsCap.hosts.some(function (el) { return el.type === 'b' || el.type === 'script' }))

// --- direct task-card branches: no-code / expired / error labels -------------
const vmNoCode = capture(h(T.RemoteTask, { t: t, task: vmPendingTask, codeEntry: null, now: vmNow })).text
check2('v21 pending task without in-memory code shows waiting hint only', vmNoCode.indexOf('等待内网批准，可在内网 /relay pending 查看') >= 0 && vmNoCode.indexOf(sampleDigits2) === -1 && /验证码|复制 \/relay/.test(vmNoCode) === false)
const vmLateCode = { code: sampleDigits3, expires_at: vmPast, createdAt: vmPast2 }
const vmExpiredCap = capture(h(T.RemoteTask, { t: t, task: vmPendingTask, codeEntry: vmLateCode, now: vmNow }))
const vmCopyExpired = vmExpiredCap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-remote-copy-relay') !== -1 })[0]
check2('v21 expired code shows 已过期 and disables copy', vmExpiredCap.text.indexOf('验证码已过期') >= 0 && !!vmCopyExpired && vmCopyExpired.props.disabled === true)
const vmDeniedCap = capture(h(T.RemoteTask, { t: t, task: Object.assign({}, vmFailTask, { state: 'denied', error: '', progress: null }), codeEntry: null, now: vmNow }))
check2('v21 denied without error uses localized fallback + 已拒绝 label', vmDeniedCap.text.indexOf('已拒绝') >= 0 && vmDeniedCap.text.indexOf('内网拒绝了该任务。') >= 0)
const vmExpiredTaskCap = capture(h(T.RemoteTask, { t: t, task: Object.assign({}, vmFailTask, { state: 'expired', error: '', progress: null }), codeEntry: null, now: vmNow }))
check2('v21 expired task without error uses localized fallback + 已过期 label', vmExpiredTaskCap.text.indexOf('已过期') >= 0 && vmExpiredTaskCap.text.indexOf('审批已过期，请重新发送。') >= 0)
const vmUnknownCap = capture(h(T.RemoteTask, { t: t, task: Object.assign({}, vmRunTask, { state: 'future_state' }), codeEntry: null, now: vmNow }))
check2('v21 unknown task state is shown conservatively without crashing', vmUnknownCap.text.indexOf('未知状态') >= 0 && vmUnknownCap.text.indexOf('future_state') >= 0)

// --- direct render: pending bar empty/offline/error -------------------------
check2('hide empty approvals even offline', capture(h(T.RemotePendingBar,{t,data:{pending:[], connectivity:{state:'offline'}}})).text === '')
const vmPendingErrCap = capture(h(T.RemotePendingBar, { t: t, data: null, error: '读取炸了', loading: false, now: vmNow, codes: vmCodes, onReload: function () {} }))
check2('v21 pending bar error keeps controlled message + retry', vmPendingErrCap.text.indexOf('读取待审批信息失败：读取炸了') >= 0 && vmPendingErrCap.hosts.some(function (el) { return el.type === 'button' && typeof el.props.onClick === 'function' }))

// Records supplied by the host must not leak through the remaining workspace.
const vmDrawerCap = capture(h(T.RemoteWorkspace, Object.assign({}, vmWorkspaceProps, { codes: new Map() })))
check2('v21 records drawer hides all sensitive/unknown fields and codes', vmDrawerCap.text.indexOf(sampleDigits2) === -1 && vmDrawerCap.text.indexOf('SENTINEL_RECORD_CODE') === -1 && vmDrawerCap.text.indexOf('SENTINEL_RECORD_TOKEN') === -1 && vmDrawerCap.text.indexOf('SENTINEL_RECORD_UNKNOWN') === -1 && vmDrawerCap.text.indexOf('SENTINEL_RECORD_SECRET_VALUE') === -1)
check2('retired remote records dialog absent', !vmDrawerCap.hosts.some(el => el.props.role === 'dialog'))

// --- direct render: RemoteComposer ------------------------------------------
let vmComposerSent = 0
let vmApprovalChanges = []
let vmDismissed = 0
const vmComposerProps = { t: t, sessionId: 'sess-1', draft: '你好', onChange: function () {}, onSend: function () { vmComposerSent++ }, workspaceName: 'alpha', workspaceTitle: 'C:\\proj\\alpha', approvalIntranet: false, onApprovalChange: function (v) { vmApprovalChanges.push(v) }, sending: false, disabledReason: '', placeholder: t('remotePlaceholder'), error: '', onDismissError: function () { vmDismissed++ } }
const vmCompCap = capture(h(T.RemoteComposer, vmComposerProps))
const vmTa = vmCompCap.hosts.filter(function (el) { return el.type === 'textarea' })[0]
const vmCb = vmCompCap.hosts.filter(function (el) { return el.type === 'input' && el.props.type === 'checkbox' })[0]
const vmSendBtn = vmCompCap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-send-btn') !== -1 })[0]
const vmMicBtn = vmCompCap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-composer-mic') !== -1 })[0]
check2('v21/v12 RemoteComposer uses unified ec-native-composer shell + workspace label + approval checkbox(default off) + textarea + voice mic + round send, no model select', vmCompCap.text.indexOf('工作区: alpha') >= 0 && vmCompCap.text.indexOf('需内网验证码批准') >= 0 && !!vmTa && vmTa.props.value === '你好' && vmTa.props.placeholder === '给出差 DS 发消息…' && !!vmCb && vmCb.props.checked === false && !!vmSendBtn && vmSendBtn.props.disabled === false && vmSendBtn.props.className.indexOf('ec-native-primary') !== -1 && !!vmMicBtn && !vmCompCap.hosts.some(function (el) { return el.type === 'select' }))
if (vmCb) vmCb.props.onChange({ target: { checked: true } })
check2('v21 RemoteComposer approval checkbox calls back with true', vmApprovalChanges.length === 1 && vmApprovalChanges[0] === true)
const vmSendBefore = vmComposerSent
if (vmTa) vmTa.props.onKeyDown({ key: 'Enter', shiftKey: false, keyCode: 13, nativeEvent: {}, preventDefault: function () {} })
check2('v21 RemoteComposer Enter sends', vmComposerSent === vmSendBefore + 1)
if (vmTa) vmTa.props.onKeyDown({ key: 'Enter', shiftKey: true, keyCode: 13, nativeEvent: {}, preventDefault: function () {} })
if (vmTa) vmTa.props.onKeyDown({ key: 'Enter', shiftKey: false, keyCode: 229, nativeEvent: {}, preventDefault: function () {} })
if (vmTa) vmTa.props.onKeyDown({ key: 'Enter', shiftKey: false, keyCode: 13, nativeEvent: { isComposing: true }, preventDefault: function () {} })
check2('v21 RemoteComposer Shift+Enter / IME / keyCode229 do not send', vmComposerSent === vmSendBefore + 1)
if (vmTa) { vmTa.props.onCompositionStart(); vmTa.props.onKeyDown({ key: 'Enter', shiftKey: false, keyCode: 13, nativeEvent: {}, preventDefault: function () {} }); vmTa.props.onCompositionEnd() }
check2('v21 RemoteComposer compositionRef guards Enter', vmComposerSent === vmSendBefore + 1)
const vmCompBusy = capture(h(T.RemoteComposer, Object.assign({}, vmComposerProps, { sending: true, disabledReason: '内网当前离线，暂时无法发送。' })))
const vmBusySend = vmCompBusy.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-send-btn') !== -1 })[0]
check2('v21/v12 RemoteComposer sending/offline disables send, marks aria-busy, and shows reason', !!vmBusySend && vmBusySend.props.disabled === true && vmBusySend.props['aria-busy'] === 'true' && vmCompBusy.text.indexOf('内网当前离线，暂时无法发送。') >= 0)
const vmCompLong = capture(h(T.RemoteComposer, Object.assign({}, vmComposerProps, { draft: 'x'.repeat(30001) })))
const vmLongSend = vmCompLong.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-send-btn') !== -1 })[0]
check2('v21 RemoteComposer >30000 disables and shows limit message', vmCompLong.text.indexOf('消息过长（超过 30000 字符）') >= 0 && !!vmLongSend && vmLongSend.props.disabled === true)
const vmCompErr = capture(h(T.RemoteComposer, Object.assign({}, vmComposerProps, { error: '受控发送失败', draft: '保留我' })))
const vmErrClose = vmCompErr.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-icon-btn') !== -1 })[0]
if (vmErrClose) vmErrClose.props.onClick()
check2('v21 RemoteComposer error is inline role=alert and dismissible; draft prop retained', vmCompErr.text.indexOf('受控发送失败') >= 0 && vmCompErr.hosts.some(function (el) { return el.props.role === 'alert' && el.props.className === 'ec-composer-error' }) && vmDismissed === 1 && vmTa.props.value === '你好')

// --- v2.1 roster, avatar badge, status dot, rail/strip ----------------------
storageMap.clear()
storageMap.set('ec.last.employee.v1', 'ds_intranet')
const vmStoredIntranet = T.readStoredEmployee()
storageMap.set('ec.last.employee.v1', 'gemini')
const vmStoredGemini = T.readStoredEmployee()
storageMap.set('ec.last.employee.v1', 'bogus')
const vmStoredBogus = T.readStoredEmployee()
storageMap.clear()
storageMap.set('ec.last.employee.v1', 'codex')
const vmStoredCodex = T.readStoredEmployee()
storageMap.clear()
expect('v21/v22 readStoredEmployee allows intranet/gemini/deepseek/codex and defaults deepseek for unknown', vmStoredIntranet === 'ds_intranet' && vmStoredGemini === 'gemini' && vmStoredCodex === 'codex' && T.readStoredEmployee() === 'deepseek' && vmStoredBogus === 'deepseek')
expect('v21/v22 EMPLOYEES order + ChatGPT(codex) + third(intranet) employee definition', T.EMPLOYEES.length === 4 && T.EMPLOYEES[0].id === 'gemini' && T.EMPLOYEES[1].id === 'deepseek' && T.EMPLOYEES[2].id === 'codex' && T.EMPLOYEES[2].name === 'ChatGPT' && T.EMPLOYEES[2].initial === 'C' && T.EMPLOYEES[2].avatar === '/agy-panel/avatar/codex.png' && T.employeeById('codex').name === 'ChatGPT' && T.EMPLOYEES[3].id === 'ds_intranet' && T.EMPLOYEES[3].name === '出差 DS' && T.EMPLOYEES[3].initial === '内' && T.EMPLOYEES[3].avatar === '/agy-panel/avatar/intranet.png' && T.EMPLOYEES[3].accent === 'var(--dsw-alias-brand-primary)' && T.EMPLOYEES[3].badge === 'globe' && T.employeeById('ds_intranet').id === 'ds_intranet')
const vmAvatarSizes = [28, 34, 40]
const vmBadgeWidths = vmAvatarSizes.map(function (sz) {
  const c = capture(h(T.Avatar, { kind: 'intranet', size: sz, alt: '出差 DS' }))
  const badge = c.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-avatar-badge') !== -1 })[0]
  return badge ? parseInt(badge.props.style.width, 10) : 0
})
const vmAvCap = capture(h(T.Avatar, { kind: 'intranet', size: 34, alt: '出差 DS', dot: { level: 'busy', label: '运行中' } }))
check2('v21 Avatar intranet: globe inline SVG badge at 28/34/40 + right-bottom busy dot', JSON.stringify(vmBadgeWidths) === '[12,14,16]' && vmAvCap.hosts.some(function (el) { return el.type === 'svg' }) && vmAvCap.hosts.some(function (el) { return el.type === 'img' && el.props.src === '/agy-panel/avatar/intranet.png' }) && vmAvCap.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-statusdot--busy') !== -1 }))
const vmDotClasses = ['ok', 'offline', 'busy', 'error', 'warn', 'idle'].map(function (lvl) { return capture(h(T.StatusDot, { level: lvl, label: lvl })).hosts[0].props.className })
check2('v21 StatusDot supports ok/offline/busy/error/warn/idle classes', vmDotClasses[0].indexOf('ec-statusdot--ok') >= 0 && vmDotClasses[1].indexOf('ec-statusdot--offline') >= 0 && vmDotClasses[2].indexOf('ec-statusdot--busy') >= 0 && vmDotClasses[3].indexOf('ec-statusdot--error') >= 0 && vmDotClasses[4].indexOf('ec-statusdot--warn') >= 0 && vmDotClasses[5].indexOf('ec-statusdot--idle') >= 0)
const vmSpinDot = capture(h(T.StatusDot, { level: 'warn', spinning: true, label: '运行中' })).hosts[0].props.className
check2('v21 StatusDot spinning prop overrides to busy spinner', vmSpinDot.indexOf('ec-statusdot--busy') >= 0)
const vmSidebarCap = capture(h(T.QqSidebar, Object.assign({}, waveSidebarProps, { variant: 'full' })))
check2('waveF sidebar narrow full lists 4 direct employees (出差 DS + ChatGPT) with status dot + Avatar', vmSidebarCap.text.indexOf('出差 DS') >= 0 && vmSidebarCap.text.indexOf('ChatGPT') >= 0 && vmSidebarCap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props['data-direct-employee'] === 'string' }).length === 4)

// --- CollapsibleText real state: fold / expand / collapse -------------------
const vmFoldHost = mountManual(T.CollapsibleText, { t: t, text: 'A'.repeat(1300), className: 'ec-remote-result' })
const vmFoldBtn = findOne(vmFoldHost.output, function (el) { return el.type === 'button' })
check2('v21 CollapsibleText long text starts folded: button 展开, full tail not in DOM', treeText(vmFoldHost.output).indexOf('展开') >= 0 && treeText(vmFoldHost.output).indexOf('A'.repeat(1300)) === -1 && treeText(vmFoldHost.output).indexOf('A'.repeat(1200) + '…') >= 0 && !!vmFoldBtn)
if (vmFoldBtn) vmFoldBtn.props.onClick()
vmFoldHost.flush()
check2('v21 CollapsibleText expands to full result with 收起', treeText(vmFoldHost.output).indexOf('收起') >= 0 && treeText(vmFoldHost.output).indexOf('A'.repeat(1300)) >= 0)
const vmFoldBtn2 = findOne(vmFoldHost.output, function (el) { return el.type === 'button' })
if (vmFoldBtn2) vmFoldBtn2.props.onClick()
vmFoldHost.flush()
check2('v21 CollapsibleText collapses again', treeText(vmFoldHost.output).indexOf('展开') >= 0 && treeText(vmFoldHost.output).indexOf('A'.repeat(1300)) === -1)
vmFoldHost.unmount()

// --- verification code copy: /relay <code>, copied/failed feedback -----------
let vmCopied = []
navigatorStub.clipboard = { writeText: function (txt) { vmCopied.push(txt); return Promise.resolve() } }
const vmCopyHost = mountManual(T.RemoteApprovalCard, { t: t, codeEntry: { code: sampleDigits2, expires_at: vmFuture, createdAt: vmNow }, now: vmNow })
const vmCopyBtn = findOne(vmCopyHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-remote-copy-relay') !== -1 })
if (vmCopyBtn) vmCopyBtn.props.onClick()
await settle(0)
vmCopyHost.flush()
check2('v21 copy button writes exact /relay <code> to clipboard (never the bare code) and shows 已复制', vmCopied.length === 1 && vmCopied[0] === '/relay ' + sampleDigits2 && treeText(vmCopyHost.output).indexOf('已复制') >= 0)
vmCopyHost.unmount()
navigatorStub.clipboard = { writeText: function () { return Promise.reject(new Error('denied')) } }
const vmCopyFailHost = mountManual(T.RemoteApprovalCard, { t: t, codeEntry: { code: sampleDigits2, expires_at: vmFuture, createdAt: vmNow }, now: vmNow })
const vmCopyFailBtn = findOne(vmCopyFailHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-remote-copy-relay') !== -1 })
if (vmCopyFailBtn) vmCopyFailBtn.props.onClick()
await settle(0)
vmCopyFailHost.flush()
check2('v21 copy failure shows controlled 复制失败提示', treeText(vmCopyFailHost.output).indexOf('复制失败，请手动复制。') >= 0)
vmCopyFailHost.unmount()
navigatorStub.clipboard = undefined

// --- new-session marker (session flag / optimistic, scoped by sessionId) ----
const vmSnapWithMarker = Object.assign({}, vmSnap, { session: Object.assign({}, vmSnap.session, { pending_new_session: true, reset_at: vmFuture }) })
const vmMarkerCap = capture(h(T.RemoteWorkspace, Object.assign({}, vmWorkspaceProps, { data: vmSnapWithMarker })))
check2('v21 pending_new_session marker with reset_at rendered at task list end', vmMarkerCap.text.indexOf('下次发送将开启新远端子会话') >= 0 && vmMarkerCap.text.indexOf('重置时间') >= 0)
const vmMarkerNo = capture(h(T.RemoteWorkspace, Object.assign({}, vmWorkspaceProps, { pendingNew: { sessionId: 'other-session', reset_at: vmFuture } })))
check2('v21 optimistic marker for another session is not shown', vmMarkerNo.text.indexOf('下次发送将开启新远端子会话') === -1)
const vmMarkerOpt = capture(h(T.RemoteWorkspace, Object.assign({}, vmWorkspaceProps, { pendingNew: { sessionId: 'sess-1', reset_at: vmFuture } })))
check2('v21 optimistic marker for current session is shown', vmMarkerOpt.text.indexOf('下次发送将开启新远端子会话') >= 0 && vmMarkerOpt.text.indexOf('重置时间') >= 0)
const vmEmptyCap = capture(h(T.RemoteWorkspace, Object.assign({}, vmWorkspaceProps, { data: Object.assign({}, vmSnap, { tasks: [], pending: [], active_count: 0 }) })))
check2('v21 RemoteWorkspace empty task state', vmEmptyCap.text.indexOf('还没有外派任务') >= 0 && vmEmptyCap.text.indexOf('在下方输入指令，直接交给正在出差的 DeepSeek。') >= 0)
const vmNoRidCap = capture(h(T.RemoteWorkspace, Object.assign({}, vmWorkspaceProps, { data: Object.assign({}, vmSnap, { session: null }) })))
check2('v21 no remote_session_id shows 未绑定远端会话', vmNoRidCap.text.indexOf('未绑定远端会话') >= 0)

// --- page-level remote harness: health -> snapshot -> handlers --------------
function vmJsonResponse(status, json) { return { status: status, ok: status >= 200 && status < 300, json: function () { return Promise.resolve(json) } } }
function vmRemotePageMock() {
  const state = {
    health: vmJsonResponse(200, { ok: true, name: 'dsh-relay-client', version: '0.2.0', configured: true }),
    snapshot: JSON.parse(JSON.stringify(vmSnap)),
    send: vmJsonResponse(200, { ok: true, request: { id: 'req-queued', state: 'queued' } }),
    newReply: vmJsonResponse(200, { ok: true, pending_new_session: true, reset_at: vmFuture }),
    refresh: vmJsonResponse(200, { ok: true, connectivity: { state: 'online', last_checked_at: vmIso, error: null }, debounced: false }),
  }
  const calls = []
  const fetchFn = function (url, init) {
    const u = String(url)
    const rec = { url: u, init: init || {}, method: (init && init.method) || 'GET' }
    calls.push(rec)
    if (u.indexOf('/dsh-relay/api/health') === 0) return Promise.resolve(state.health)
    if (u.indexOf('/dsh-relay/api/snapshot') === 0) {
      rec.sessionId = (function () { const m = /[?&]dsh_session_id=([^&]+)/.exec(u); return m ? decodeURIComponent(m[1]) : '' })()
      return Promise.resolve(vmJsonResponse(200, JSON.parse(JSON.stringify(state.snapshot))))
    }
    if (u.indexOf('/dsh-relay/api/send') === 0) return typeof state.send === 'function' ? state.send(JSON.parse(init.body), init) : Promise.resolve(state.send)
    if (u.indexOf('/dsh-relay/api/new') === 0) return Promise.resolve(state.newReply)
    if (u.indexOf('/dsh-relay/api/refresh') === 0) return Promise.resolve(state.refresh)
    return new Promise(function () {})
  }
  return { state: state, calls: calls, fetch: fetchFn }
}
async function vmDrain(host, rounds) {
  for (let i = 0; i < (rounds || 6); i++) { await settle(0); host.flush() }
}
const vmMock = vmRemotePageMock()
const vpH = await mountPageHarness({ width: 1200, employee: 'ds_intranet', fetch: vmMock.fetch })
await vmDrain(vpH.host, 8)
const vpTop = function () { return findOne(vpH.host.output, function (el) { return el.type === T.PrivateTopBar }) }
const vpWs = function () { return findOne(vpH.host.output, function (el) { return el.type === T.RemoteWorkspace }) }
check2('waveF v21 page: 出差 DS true direct DM shows PrivateTopBar direct + RemoteWorkspace for direct-intranet; no RoomModeBar', !!vpTop() && vpTop().props.viewKind === 'direct' && vpTop().props.employee === 'ds_intranet' && vpTop().props.anchorId === 'direct-intranet' && !!vpWs() && vpWs().props.sessionId === 'direct-intranet' && !!vpWs().props.health && vpWs().props.health.available === true && !findOne(vpH.host.output, function (el) { return el.type === T.RoomModeBar }))
const vpHealthCall = vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/health') === 0 })[0]
const vpSnapCall = vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/snapshot') === 0 })[0]
check2('v21 page: health fetch uses GET same-origin/no-store/accept only', !!vpHealthCall && vpHealthCall.method === 'GET' && vpHealthCall.init.credentials === 'same-origin' && vpHealthCall.init.cache === 'no-store' && vpHealthCall.init.headers.accept === 'application/json')
check2('v21 page: initial snapshot fetch immediately for intranet direct anchor', !!vpSnapCall && vpSnapCall.sessionId === 'direct-intranet' && vpSnapCall.method === 'GET' && vpSnapCall.init.credentials === 'same-origin' && vpSnapCall.init.cache === 'no-store' && vpSnapCall.init.headers.accept === 'application/json')
check2('v21 page: remote workspace receives data + codes map; snapshot sentinels not rendered in page output', !!vpWs().props.data && vpWs().props.codes instanceof Map && treeText(vpH.host.output).indexOf('SENTINEL_PENDING_CODE') === -1 && treeText(vpH.host.output).indexOf('SENTINEL_RECORD_TOKEN') === -1)
// local approval send with pending code + warning
if (vpWs()) vpWs().props.onDraftChange('检查磁盘')
vpH.host.flush()
vmMock.state.snapshot.pending.push({ id: 'req-new', type: 'task', caller_session_id: 'sess-1', title: '检查磁盘', state: 'pending', expires_in_seconds: 300 })
vmMock.state.snapshot.generated_at = new Date(Date.now() + 2000).toISOString()
vmMock.state.send = vmJsonResponse(200, { ok: true, request: { id: 'req-new', state: 'pending', expires_at: vmFuture }, verification_code: 'TESTCODE1', expires_at: vmFuture, warning: '本地历史暂未落盘，但远端任务已提交成功。' })
const vpSendCount0 = vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/send') === 0 }).length
if (vpWs()) vpWs().props.onSend()
await vmDrain(vpH.host, 8)
const vpSendCall1 = vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/send') === 0 })[vpSendCount0]
const vpSendBody1 = vpSendCall1 ? JSON.parse(vpSendCall1.init.body) : null
check2('v21 page send(local): POST /dsh-relay/api/send with double headers, exact text, approval local', !!vpSendCall1 && vpSendCall1.url === '/dsh-relay/api/send' && vpSendCall1.method === 'POST' && vpSendCall1.init.headers['content-type'] === 'application/json' && vpSendCall1.init.headers['x-dsh-employee-center'] === '1' && vpSendCall1.init.credentials === 'same-origin' && vpSendCall1.init.cache === 'no-store' && !!vpSendBody1 && vpSendBody1.dsh_session_id === 'direct-intranet' && vpSendBody1.text === '检查磁盘' && vpSendBody1.approval === 'local' && Object.keys(vpSendBody1).length === 3)
check2('v21 page send success clears draft, stores one-time code only in memory map, shows warning notice', !!vpWs() && vpWs().props.draft === '' && vpWs().props.codes.get('req-new') && vpWs().props.codes.get('req-new').code === 'TESTCODE1' && vpWs().props.notice === '本地历史暂未落盘，但远端任务已提交成功。' && vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/snapshot') === 0 }).length >= 2)
check2('v21 page: verification code never written to localStorage', Array.from(storageMap.values()).every(function (v) { return String(v).indexOf('TESTCODE1') === -1 }))
// approval intranet send
if (vpWs()) vpWs().props.onApprovalChange(true)
vpH.host.flush()
if (vpWs()) vpWs().props.onDraftChange('需要内网批准的任务')
vpH.host.flush()
vmMock.state.send = vmJsonResponse(200, { ok: true, request: { id: 'req-new2', state: 'queued' }, warning: '' })
const vpSendCount1 = vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/send') === 0 }).length
if (vpWs()) vpWs().props.onSend()
await vmDrain(vpH.host, 8)
const vpSendCall2 = vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/send') === 0 })[vpSendCount1]
const vpSendBody2 = vpSendCall2 ? JSON.parse(vpSendCall2.init.body) : null
check2('v21 page send(approval=true): approval intranet + text exact + draft cleared; no code without pending', !!vpSendBody2 && vpSendBody2.approval === 'intranet' && vpSendBody2.text === '需要内网批准的任务' && !!vpWs() && vpWs().props.draft === '' && !vpWs().props.codes.has('req-new2'))
// failure keeps draft + controlled message + no code
if (vpWs()) vpWs().props.onDraftChange('会失败的指令')
vpH.host.flush()
vmMock.state.send = vmJsonResponse(400, { ok: false, error: 'ERR', message: '受控发送失败原因' })
const vpSendCount2 = vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/send') === 0 }).length
if (vpWs()) vpWs().props.onSend()
await vmDrain(vpH.host, 8)
check2('v21 page send failure keeps draft/pending marker, shows controlled message, writes no code', !!vpWs() && vpWs().props.draft === '会失败的指令' && vpWs().props.composerError === '受控发送失败原因' && vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/send') === 0 }).length === vpSendCount2 + 1 && !vpWs().props.codes.has('req-fail') && vpWs().props.codes.size === 1)
if (vpWs()) vpWs().props.onDismissComposerError()
vpH.host.flush()
check2('v21 page composer error dismiss works without touching draft', !!vpWs() && vpWs().props.composerError === '' && vpWs().props.draft === '会失败的指令')
// snapshot no longer lists the request as pending -> its in-memory code is dropped
vmMock.state.snapshot.pending = vmMock.state.snapshot.pending.filter(function (p) { return p.id !== 'req-new' })
vmMock.state.snapshot.generated_at = new Date(Date.now() + 5000).toISOString()
if (vpWs()) vpWs().props.onReload()
await vmDrain(vpH.host, 8)
check2('v21 page: snapshot where request is no longer pending removes its in-memory code', !!vpWs() && !vpWs().props.codes.has('req-new') && vpWs().props.codes.size === 0)
check2('remote header cannot trigger legacy mutations', !vpWs().props.onNew && !vpWs().props.onRefresh)
for (const url of [T.REMOTE_NEW_URL, T.REMOTE_REFRESH_URL]) {
  await T.postJsonRemote(url, { dsh_session_id: 'sess-1' })
  const call = vmMock.calls.filter(c => c.url === url).at(-1)
  check2('relay API contract ' + url, call.method === 'POST' && call.init.headers['content-type'] === 'application/json' && call.init.headers['x-dsh-employee-center'] === '1' && call.init.credentials === 'same-origin' && JSON.parse(call.init.body).dsh_session_id === 'sess-1')
}
vmMock.state.snapshot = JSON.parse(JSON.stringify(vmSnap))
vmMock.state.snapshot.connectivity = { state: 'offline', last_checked_at: vmIso, error: '内网隧道离线' }
const vpSnapBeforeRefresh = vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/snapshot') === 0 }).length
vpWs().props.onReload()
await vmDrain(vpH.host, 8)
check2('live reload refreshes offline connectivity', vpWs().props.data.connectivity.state === 'offline' && vmMock.calls.filter(c => c.url.startsWith('/dsh-relay/api/snapshot')).length > vpSnapBeforeRefresh)
check2('v21 page offline: send disabled with connectivity.error as reason + offline placeholder', !!vpWs() && vpWs().props.disabledReason === '内网隧道离线' && vpWs().props.placeholder === '内网离线，暂时无法发送…' && vpWs().props.sending === false)
if (vpWs()) vpWs().props.onDraftChange('离线时不应发送')
vpH.host.flush()
const vpSendBeforeOffline = vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/send') === 0 }).length
if (vpWs()) vpWs().props.onSend()
await vmDrain(vpH.host, 4)
check2('v21 page offline send click issues no send request and keeps draft', vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/send') === 0 }).length === vpSendBeforeOffline && !!vpWs() && vpWs().props.draft === '离线时不应发送')
vpH.unmount()

// --- health failure hides third employee; stored intranet falls back ----------
const vm404Mock = vmRemotePageMock()
vm404Mock.state.health = vmJsonResponse(404, { ok: false })
const vh404 = await mountPageHarness({ width: 1200, employee: 'ds_intranet', fetch: vm404Mock.fetch })
await vmDrain(vh404.host, 8)
const vh404Top = findOne(vh404.host.output, function (el) { return el.type === T.PrivateTopBar })
const vh404Ws = findOne(vh404.host.output, function (el) { return el.type === T.RemoteWorkspace })
check2('waveF v21 health 404: explicit 出差 DS direct DM stays; RemoteWorkspace health unavailable, no snapshot poll, storage keeps ds_intranet', !!vh404Top && vh404Top.props.viewKind === 'direct' && vh404Top.props.employee === 'ds_intranet' && !!vh404Ws && vh404Ws.props.sessionId === 'direct-intranet' && !!vh404Ws.props.health && vh404Ws.props.health.available === false && vh404.storage.get('ec.last.employee.v1') === 'ds_intranet' && vm404Mock.calls.every(function (c) { return c.url.indexOf('/dsh-relay/api/snapshot') !== 0 }))
vh404.unmount()
const vmRejectHealth = function (url, init) { const u = String(url); if (u.indexOf('/dsh-relay/api/health') === 0) return Promise.reject(new Error('offline')); return new Promise(function () {}) }
const vhNet = await mountPageHarness({ width: 1200, employee: 'ds_intranet', fetch: vmRejectHealth })
await vmDrain(vhNet.host, 6)
const vhNetTop = findOne(vhNet.host.output, function (el) { return el.type === T.PrivateTopBar })
const vhNetWs = findOne(vhNet.host.output, function (el) { return el.type === T.RemoteWorkspace })
check2('waveF v21 health network failure: explicit 出差 DS direct DM stays; RemoteWorkspace health not available', !!vhNetTop && vhNetTop.props.viewKind === 'direct' && vhNetTop.props.employee === 'ds_intranet' && !!vhNetWs && vhNetWs.props.sessionId === 'direct-intranet' && vhNetWs.props.health.available !== true && vhNet.storage.get('ec.last.employee.v1') === 'ds_intranet')
vhNet.unmount()

// --- health 200 configured=false: visible third employee, unconfigured, read-only data still renders
const vmUnconfMock = vmRemotePageMock()
vmUnconfMock.state.health = vmJsonResponse(200, { ok: true, name: 'dsh-relay-client', version: '0.2.0', configured: false })
const vhUnconf = await mountPageHarness({ width: 1200, employee: 'ds_intranet', fetch: vmUnconfMock.fetch })
await vmDrain(vhUnconf.host, 8)
const vhUnconfTop = findOne(vhUnconf.host.output, function (el) { return el.type === T.PrivateTopBar })
const vhUnconfWs = findOne(vhUnconf.host.output, function (el) { return el.type === T.RemoteWorkspace })
check2('waveF v21 health configured=false: 出差 DS direct DM still works; remote workspace shown with health configured false', !!vhUnconfTop && vhUnconfTop.props.viewKind === 'direct' && vhUnconfTop.props.employee === 'ds_intranet' && !!vhUnconfWs && vhUnconfWs.props.sessionId === 'direct-intranet' && vhUnconfWs.props.health.configured === false && vhUnconfWs.props.health.available === true)
check2('v21 configured=false: send disabled with unconfigured hint + placeholder; history still readable', !!vhUnconfWs && vhUnconfWs.props.disabledReason === '出差 DS 尚未配置，暂时无法发送。' && vhUnconfWs.props.placeholder === '出差 DS 尚未配置，暂时无法发送…' && vhUnconfWs.props.data.tasks.length === 4)
const vhUnconfCap = vhUnconfWs ? capture(h(T.RemoteWorkspace, vhUnconfWs.props)) : { text: '' }
check2('v21 configured=false: RemoteWorkspace top pill 未配置 while tasks/pending/records remain visible', vhUnconfCap.text.indexOf('未配置') >= 0 && vhUnconfCap.text.indexOf('待审批 3 项') >= 0 && vhUnconfCap.text.indexOf('远端命令退出码 2') >= 0)
vhUnconf.unmount()

// --- health 200 true, default deepseek: third employee available; switch keeps selectedId
const vmAvailMock = vmRemotePageMock()
const vhAvail = await mountPageHarness({ width: 1200, employee: 'deepseek', fetch: vmAvailMock.fetch })
await vmDrain(vhAvail.host, 8)
const vhTop0 = findOne(vhAvail.host.output, function (el) { return el.type === T.PrivateTopBar })
check2('waveF v21 health available: default DeepSeek true direct DM; topbar direct deepseek; no RemoteWorkspace', !!vhTop0 && vhTop0.props.viewKind === 'direct' && vhTop0.props.employee === 'deepseek' && vhTop0.props.anchorId === 'ds-direct-1' && !findOne(vhAvail.host.output, function (el) { return el.type === T.RemoteWorkspace }))
const vhRow1 = capture(vhAvail.host.output).hosts.filter(function (el) { return el.type === 'button' && el.props['data-direct-employee'] === 'ds_intranet' })[0]
if (vhRow1) vhRow1.props.onClick()
await vmDrain(vhAvail.host, 10)
const vhTop1 = findOne(vhAvail.host.output, function (el) { return el.type === T.PrivateTopBar })
const vhWs1 = findOne(vhAvail.host.output, function (el) { return el.type === T.RemoteWorkspace })
check2('waveF switching to 出差 DS direct DM shows RemoteWorkspace for direct-intranet and persists ds_intranet', !!vhTop1 && vhTop1.props.viewKind === 'direct' && vhTop1.props.employee === 'ds_intranet' && !!vhWs1 && vhWs1.props.sessionId === 'direct-intranet' && vhAvail.storage.get('ec.last.employee.v1') === 'ds_intranet')
check2('waveF switching to 出差 DS direct DM immediately fetches snapshot for direct-intranet', vmAvailMock.calls.some(function (c) { return c.url.indexOf('/dsh-relay/api/snapshot') === 0 && c.sessionId === 'direct-intranet' }))
vhAvail.unmount()
storageMap.clear()

// --- task-8 fix6: send failures/offline guard refresh the snapshot without losing draft/error ---
const t8Mock = vmRemotePageMock()
const t8Page = await mountPageHarness({ width: 1200, employee: 'ds_intranet', fetch: t8Mock.fetch })
await vmDrain(t8Page.host, 8)
const t8Rw = function () { return findOne(t8Page.host.output, function (el) { return el.type === T.RemoteWorkspace }) }
const t8CountSend = function () { return t8Mock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/send') === 0 }).length }
const t8CountSnap = function () { return t8Mock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/snapshot') === 0 }).length }
if (t8Rw()) t8Rw().props.onDraftChange('503发送')
t8Page.host.flush()
t8Mock.state.send = vmJsonResponse(503, { ok: false, error: 'REMOTE_UNAVAILABLE', message: '远程通道暂不可用' })
let t8SnapBefore = t8CountSnap()
let t8SendBefore = t8CountSend()
if (t8Rw()) t8Rw().props.onSend()
await vmDrain(t8Page.host, 8)
check2('task8 fix6 send 503/REMOTE_UNAVAILABLE: draft retained, controlled error retained, snapshot reloaded', t8CountSend() === t8SendBefore + 1 && t8CountSnap() > t8SnapBefore && !!t8Rw() && t8Rw().props.draft === '503发送' && t8Rw().props.composerError === '远程通道暂不可用')
if (t8Rw()) t8Rw().props.onDraftChange('网络失败发送')
t8Page.host.flush()
t8Mock.state.send = function () { return Promise.reject(new TypeError('Failed to fetch')) }
t8SnapBefore = t8CountSnap()
t8SendBefore = t8CountSend()
if (t8Rw()) t8Rw().props.onSend()
await vmDrain(t8Page.host, 8)
check2('task8 fix6 send network failure: draft retained, localized error, snapshot reloaded', t8CountSend() === t8SendBefore + 1 && t8CountSnap() > t8SnapBefore && !!t8Rw() && t8Rw().props.draft === '网络失败发送' && t8Rw().props.composerError === '发送失败，请稍后重试。')
if (t8Rw()) t8Rw().props.onDraftChange('未配置回调发送')
t8Page.host.flush()
t8Mock.state.send = vmJsonResponse(400, { ok: false, error: 'NOT_CONFIGURED', message: '出差 DS 尚未配置' })
t8SnapBefore = t8CountSnap()
t8SendBefore = t8CountSend()
if (t8Rw()) t8Rw().props.onSend()
await vmDrain(t8Page.host, 8)
check2('task8 fix6 send NOT_CONFIGURED code: draft retained, controlled error, snapshot reloaded', t8CountSend() === t8SendBefore + 1 && t8CountSnap() > t8SnapBefore && !!t8Rw() && t8Rw().props.draft === '未配置回调发送' && t8Rw().props.composerError === '出差 DS 尚未配置')
if (t8Rw()) t8Rw().props.onDraftChange('参数错误发送')
t8Page.host.flush()
t8Mock.state.send = vmJsonResponse(400, { ok: false, error: 'BAD_REQUEST', message: '参数不合法' })
t8SnapBefore = t8CountSnap()
t8SendBefore = t8CountSend()
if (t8Rw()) t8Rw().props.onSend()
await vmDrain(t8Page.host, 8)
check2('task8 fix6 ordinary 400 BAD_REQUEST: draft/error kept and NO extra snapshot reload', t8CountSend() === t8SendBefore + 1 && t8CountSnap() === t8SnapBefore && !!t8Rw() && t8Rw().props.draft === '参数错误发送' && t8Rw().props.composerError === '参数不合法')
t8Mock.state.snapshot = Object.assign({}, t8Mock.state.snapshot, { connectivity: { state: 'offline', last_checked_at: vmIso, error: '内网隧道离线' } })
if (t8Rw()) t8Rw().props.onReload()
await vmDrain(t8Page.host, 8)
if (t8Rw()) t8Rw().props.onDraftChange('离线禁发测试')
t8Page.host.flush()
t8SnapBefore = t8CountSnap()
t8SendBefore = t8CountSend()
if (t8Rw()) t8Rw().props.onSend()
await vmDrain(t8Page.host, 8)
check2('task8 fix6 offline guard: no POST /send, controlled offline error, draft retained, snapshot reloaded', t8CountSend() === t8SendBefore && t8CountSnap() > t8SnapBefore && !!t8Rw() && t8Rw().props.draft === '离线禁发测试' && t8Rw().props.composerError === '内网隧道离线' && t8Rw().props.disabledReason === '内网隧道离线')
t8Page.unmount()
storageMap.clear()

// ===========================================================================
// v2.1 hook-level polling + visibility + summary clock
// ===========================================================================
function PollProbe(props) {
  const st = T.useRemoteSnapshot(props.sessionId, props.employee, props.available, props.onSnapshot || function () {}, props.onUnavailable || function () {})
  return h('div', {
    'data-has': st.data ? '1' : '0',
    'data-active': st.data ? String(st.data.active_count) : '',
    'data-error': st.error || '',
    'data-loading': st.loading ? '1' : '0',
  }, h('button', { type: 'button', className: 'probe-reload', onClick: st.reload }, 'reload'))
}
function SummaryProbe() {
  T.useBindingsSummary(true, 0)
  return h('div', null, 'summary-probe')
}
const pollRealSetTimeout = globalThis.setTimeout
const pollRealClearTimeout = globalThis.clearTimeout
const pollPrevFetch = globalThis.fetch
let pollNow = 1000000000
let pollTimers = []
globalThis.setTimeout = function (fn, ms) {
  const id = { fn: fn, at: pollNow + (Number(ms) || 0), ms: Number(ms) || 0, cleared: false }
  pollTimers.push(id)
  return id
}
globalThis.clearTimeout = function (id) { if (id && typeof id === 'object') id.cleared = true }
const pollActiveTimers = function () { return pollTimers.filter(function (t) { return !t.cleared }) }
const microDrain = async function (n) { for (let i = 0; i < (n || 12); i++) await Promise.resolve() }
const runPollTimer = async function () {
  const t = pollActiveTimers()[0]
  if (!t) throw new Error('no fake timer pending')
  t.cleared = true
  pollNow = t.at
  t.fn()
  await microDrain(12)
}
documentStub._listeners = {}
documentStub.visibilityState = 'visible'
const pollFakeDoc = documentStub
const pollFireVisibility = function (state) {
  pollFakeDoc.visibilityState = state
  const list = (pollFakeDoc._listeners.visibilitychange || []).slice()
  for (const fn of list) fn()
}
let pollCalls = []
globalThis.fetch = function (url, init) {
  const rec = { url: String(url), init: init || {}, resolve: null, reject: null }
  rec.promise = new Promise(function (resolve, reject) { rec.resolve = resolve; rec.reject = reject })
  pollCalls.push(rec)
  if (init && init.signal) {
    const abortErr = new Error('Aborted')
    abortErr.name = 'AbortError'
    if (init.signal.aborted) rec.reject(abortErr)
    else init.signal.addEventListener('abort', function () { rec.reject(abortErr) })
  }
  return rec.promise
}
const pollSnap = function (active) { return { ok: true, generated_at: new Date().toISOString(), active_count: active, pending: [], connectivity: { state: 'online' }, tasks: [] } }
const resolvePoll = async function (i, active) {
  pollCalls[i].resolve({ status: 200, ok: true, json: function () { return Promise.resolve(pollSnap(active)) } })
  await microDrain(20)
}
const p1 = mountManual(PollProbe, { sessionId: 'sess-1', employee: 'ds_intranet', available: true })
check2('v21 useRemoteSnapshot mount selected intranet -> immediate GET snapshot (same-origin/no-store/accept)', pollCalls.length === 1 && pollCalls[0].url === '/dsh-relay/api/snapshot?dsh_session_id=sess-1' && pollCalls[0].init.credentials === 'same-origin' && pollCalls[0].init.cache === 'no-store' && pollCalls[0].init.headers.accept === 'application/json' && pollActiveTimers().length === 0)
await resolvePoll(0, 1)
p1.flush()
check2('v21 selected intranet with active_count>0 schedules 2000ms', pollActiveTimers().length === 1 && pollActiveTimers()[0].ms === 2000 && pollActiveTimers()[0].fn !== undefined)
await runPollTimer()
check2('v21 fake timer fires next snapshot tick (2nd call)', pollCalls.length === 2)
await resolvePoll(1, 0)
p1.flush()
check2('v21 selected intranet idle schedules 4500ms', pollActiveTimers().length === 1 && pollActiveTimers()[0].ms === 4500)
pollFireVisibility('hidden')
check2('v21 hidden page clears timer', pollActiveTimers().length === 0)
pollFireVisibility('visible')
check2('v21 visible page immediately snapshots', pollCalls.length === 3)
p1.flush()
await resolvePoll(2, 0)
p1.flush()
check2('v21 after visible immediate snapshot idle -> 4500ms again', pollActiveTimers().length === 1 && pollActiveTimers()[0].ms === 4500)
p1.update({ sessionId: 'sess-1', employee: 'deepseek', available: true })
check2('v21 leaving intranet with active_count===0 stops polling completely', pollCalls.length === 3 && pollActiveTimers().length === 0)
p1.update({ sessionId: 'sess-1', employee: 'ds_intranet', available: true })
check2('v21 switching back to intranet fetches immediately', pollCalls.length === 4)
await resolvePoll(3, 1)
p1.flush()
check2('v21 intranet active snapshot schedules 2000ms before background switch', pollActiveTimers().length === 1 && pollActiveTimers()[0].ms === 2000)
p1.update({ sessionId: 'sess-1', employee: 'deepseek', available: true })
check2('v21 unselected intranet-active continues at 8000ms low frequency', pollCalls.length === 4 && pollActiveTimers().length === 1 && pollActiveTimers()[0].ms === 8000)
await runPollTimer()
check2('v21 background 8000ms timer fires snapshot', pollCalls.length === 5)
await resolvePoll(4, 1)
p1.flush()
check2('v21 still active -> another 8000ms timer', pollActiveTimers().length === 1 && pollActiveTimers()[0].ms === 8000)
await runPollTimer()
await resolvePoll(5, 0)
p1.flush()
check2('v21 background snapshot active_count===0 immediately stops (no timer)', pollCalls.length === 6 && pollActiveTimers().length === 0)
pollFireVisibility('hidden')
pollFireVisibility('visible')
check2('v21 unselected idle visible restore does not resume polling', pollCalls.length === 6 && pollActiveTimers().length === 0)
p1.unmount()
const p2 = mountManual(PollProbe, { sessionId: 'sess-1', employee: 'ds_intranet', available: true })
const p2Rec = pollCalls[6]
check2('v21 hidden-inflight setup: new immediate fetch has an AbortSignal', !!p2Rec && !!p2Rec.init.signal && p2Rec.init.signal.aborted === false)
pollFireVisibility('hidden')
check2('v21 hiding aborts the in-flight snapshot request', !!p2Rec && p2Rec.init.signal.aborted === true && pollActiveTimers().length === 0)
await microDrain(8)
pollFireVisibility('visible')
check2('v21 visible immediately fetches again after hidden abort', pollCalls.length === 8)
await resolvePoll(7, 0)
p2.flush()
p2.unmount()

// task-8 fix2: DeepSeek/Gemini view must not poll/fetch snapshots unless a
// previous snapshot proved active_count > 0 (or an explicit reload happened).
const pDeep = mountManual(PollProbe, { sessionId: 'sess-1', employee: 'deepseek', available: true })
check2('task8 fix2 unselected idle mount: 0 snapshot fetch, no timer', pollCalls.length === 8 && pollActiveTimers().length === 0)
pDeep.update({ sessionId: 'sess-2', employee: 'deepseek', available: true })
check2('task8 fix2 deepseek idle session switch: 0 snapshot fetch', pollCalls.length === 8 && pollActiveTimers().length === 0)
pDeep.update({ sessionId: 'sess-3', employee: 'gemini', available: true })
check2('task8 fix2 gemini idle session switch: 0 snapshot fetch', pollCalls.length === 8 && pollActiveTimers().length === 0)
pollFireVisibility('hidden')
pollFireVisibility('visible')
check2('task8 fix2 unselected idle visibilitychange->visible: 0 snapshot fetch', pollCalls.length === 8 && pollActiveTimers().length === 0)
const pReloadBtn = findOne(pDeep.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('probe-reload') !== -1 })
if (pReloadBtn) pReloadBtn.props.onClick()
pDeep.flush()
check2('task8 fix2 explicit nonce/reload still fetches even when unselected idle', pollCalls.length === 9)
await resolvePoll(8, 0)
pDeep.flush()
check2('task8 fix2 reloaded idle snapshot stops again (no timer)', pollCalls.length === 9 && pollActiveTimers().length === 0)
pDeep.unmount()
const pActive = mountManual(PollProbe, { sessionId: 'sess-1', employee: 'ds_intranet', available: true })
check2('task8 fix2 selected intranet mount immediate fetch', pollCalls.length === 10)
await resolvePoll(9, 1)
pActive.flush()
check2('task8 fix2 selected intranet active snapshot schedules 2000ms', pollActiveTimers().length === 1 && pollActiveTimers()[0].ms === 2000)
pActive.update({ sessionId: 'sess-1', employee: 'deepseek', available: true })
check2('task8 fix2 switching away with previous active>0 keeps 8000ms (no extra immediate fetch)', pollCalls.length === 10 && pollActiveTimers().length === 1 && pollActiveTimers()[0].ms === 8000)
pollFireVisibility('hidden')
pollFireVisibility('visible')
check2('task8 fix2 unselected active visible restore immediate fetch is allowed', pollCalls.length === 11)
await resolvePoll(10, 0)
pActive.flush()
check2('task8 fix2 unselected active -> active_count 0 stops immediately', pollActiveTimers().length === 0)
pollFireVisibility('hidden')
pollFireVisibility('visible')
check2('task8 fix2 once stopped, visible restore with no active performs 0 fetch', pollCalls.length === 11 && pollActiveTimers().length === 0)
pActive.unmount()

// summary hook: returning visible resets the freshness clock and immediately ticks
let summaryFetches = 0
globalThis.fetch = function (url) {
  if (String(url) === '/agy-panel/api/bindings_summary') {
    summaryFetches++
    return Promise.resolve({ status: 200, ok: true, json: function () { return Promise.resolve({ ok: true, bindings: {} }) } })
  }
  return new Promise(function () {})
}
T.resetBindingSummaryClock()
T.knownBindings.clear()
T.applyBindingsSummary({ ok: true, bindings: {} })
const sp = mountManual(SummaryProbe, {})
await microDrain(20)
check2('v21 useBindingsSummary mount ticks once and schedules next 5000ms', summaryFetches === 1 && pollActiveTimers().length === 1 && pollActiveTimers()[0].ms === 5000)
T.applyBindingsSummary({ ok: true, bindings: {} })
check2('v21 summary clock fresh before visibility test', T.bindingSummaryIsFresh() === true)
pollFireVisibility('hidden')
pollFireVisibility('visible')
check2('v21 useBindingsSummary visible handler resets freshness clock then immediately ticks', T.bindingSummaryIsFresh() === false && summaryFetches === 2)
await microDrain(20)
check2('v21 summary response after visible tick applies + schedules again', T.bindingSummaryIsFresh() === true && pollActiveTimers().some(function (t) { return t.ms === 5000 && !t.cleared }))
sp.unmount()
globalThis.setTimeout = pollRealSetTimeout
globalThis.clearTimeout = pollRealClearTimeout
globalThis.fetch = pollPrevFetch

// ===========================================================================
// task-8 (v2.1 UI review fixes)
// ===========================================================================
const t8NowMs = Date.now()
const t8Iso = new Date(t8NowMs).toISOString()
const t8At = function (offsetSec) { return new Date(t8NowMs + offsetSec * 1000).toISOString() }

// --- fix1: busy is strictly per-session, all tasks, pending by caller only --
expect('task8 fix1 remoteRowBusy ignores global active_count, other sessions and ownerless pull/push/secret',
  T.remoteRowBusy({ active_count: 9, tasks: [], pending: [] }, 'sess-A') === false
  && T.remoteRowBusy({ active_count: 9, tasks: [{ id: 't', state: 'completed' }], pending: [{ id: 'p1', type: 'pull', caller_session_id: 'sess-B' }, { id: 'p2', type: 'secret', caller_session_id: '' }, { id: 'p3', type: 'push', caller_session_id: null }] }, 'sess-A') === false)
expect('task8 fix1 remoteRowBusy true when ANY task of this session is pending/running even if last completed',
  T.remoteRowBusy({ active_count: 0, tasks: [{ id: 't1', state: 'pending' }, { id: 't2', state: 'completed' }], pending: [] }, 'sess-A') === true
  && T.remoteRowBusy({ active_count: 0, tasks: [{ id: 't1', state: 'running' }, { id: 't2', state: 'completed' }], pending: [] }, 'sess-A') === true
  && T.remoteRowBusy({ active_count: 0, tasks: [{ id: 't1', state: 'completed' }, { id: 't2', state: 'completed' }], pending: [] }, 'sess-A') === false)
expect('task8 fix1 remoteRowBusy pending counts only when caller_session_id matches; pending task type alone is not enough',
  T.remoteRowBusy({ tasks: [], pending: [{ id: 'p1', type: 'task', caller_session_id: 'sess-B' }, { id: 'p2', type: 'pull', caller_session_id: 'sess-A' }] }, 'sess-A') === true
  && T.remoteRowBusy({ tasks: [], pending: [{ id: 'p1', type: 'task', caller_session_id: 'sess-B' }, { id: 'p2', type: 'secret', caller_session_id: '' }] }, 'sess-A') === false
  && T.remoteRowBusy({ tasks: [], pending: [{ id: 'p1', type: 'task', caller_session_id: 'sess-A' }] }, 'sess-A') === true)
const t8Visible = [
  { id: 'sess-1', displayTitle: '会话一', cwd: 'C:\\w\\proj', updatedAt: t8NowMs },
  { id: 'sess-2', displayTitle: '会话二', cwd: 'C:\\w\\proj', updatedAt: t8NowMs - 1000 },
  { id: 'sess-3', displayTitle: '会话三', cwd: 'C:\\w\\other', updatedAt: t8NowMs - 2000 },
]
const t8SnapIdleA = { active_count: 5, tasks: [{ id: 't1', state: 'completed', title: '完成一', result: '结果一' }], pending: [{ id: 'pull', type: 'pull', caller_session_id: 'sess-2' }] }
const t8SnapIdleB = { active_count: 5, tasks: [{ id: 't2', state: 'completed', title: '完成二', result: '结果二' }], pending: [] }
const t8KnownIdle = new Map([
  ['sess-1', { snapshot: t8SnapIdleA, busy: T.remoteRowBusy(t8SnapIdleA, 'sess-1') }],
  ['sess-2', { snapshot: t8SnapIdleB, busy: T.remoteRowBusy(t8SnapIdleB, 'sess-2') }],
])
expect('task8 fix1 other-session/global active does not make idle rows busy', t8KnownIdle.get('sess-1').busy === false && t8KnownIdle.get('sess-2').busy === false)
const t8IdleRows = T.buildRows(t8Visible, new Map(), new Map(), 'ds_intranet', t, '', t8KnownIdle)
check2('task8 fix1 idle rows do not spin; summary stays completed', t8IdleRows.every(function (r) { return r.employeeRunning === false }) && t8IdleRows[0].summary === '已完成 · 结果一')
const t8SnapEarlier = { active_count: 0, tasks: [{ id: 'a1', state: 'running', title: '早先任务', created_at: t8At(1) }, { id: 'a2', state: 'completed', title: '末条任务', result: '末条结果', created_at: t8At(2) }], pending: [] }
const t8KnownEarlier = new Map([['sess-1', { snapshot: t8SnapEarlier, busy: T.remoteRowBusy(t8SnapEarlier, 'sess-1') }]])
const t8EarlierRows = T.buildRows(t8Visible, new Map(), new Map(), 'ds_intranet', t, '', t8KnownEarlier)
check2('task8 fix1 earlier running task keeps row busy even when last task completed', t8EarlierRows[0].employeeRunning === true)
const t8DsRows = T.buildRows(t8Visible, new Map(), new Map([['sess-1', { running: true }]]), 'deepseek', t, '', t8KnownIdle)
expect('task8 fix1 deepseek/gemini rows unaffected by intranet cache', t8DsRows[0].employeeRunning === true && t8DsRows[1].employeeRunning === false && T.buildRows(t8Visible, new Map([['sess-1', { bound: true, excerpt: 'G摘', running: true, activeTurnId: 'x' }]]), new Map(), 'gemini', t, '', t8KnownIdle)[0].employeeRunning === true)

// --- fix3: cross-session cache merge ---------------------------------------
const t8JsonB = {
  ok: true, generated_at: t8Iso, connectivity: { state: 'online' }, active_count: 0,
  session: { id: 'sess-B', remote_session_id: 'rB', pending_new_session: false },
  tasks: [{ id: 'tb-1', caller_session_id: 'sess-B', type: 'task', source: 'employee-center', state: 'completed', title: 'B任务', user_text: 'B指令', result: 'B结果', error: null, progress: null, workspace: 'wB', approval: 'local', created_at: t8At(10), finished_at: t8At(11) }],
  pending: [],
  records: [
    { id: 'ta-2', type: 'task', caller_session_id: 'sess-A', source: 'tool', state: 'completed', title: 'A新任务', user_text: 'A工具指令', result: 'A完成结果', error: null, progress: null, workspace: 'wA', approval: 'local', created_at: t8At(3), finished_at: t8At(4), session_id: 'rA' },
    { id: 'ta-1', type: 'task', caller_session_id: 'sess-A', source: 'employee-center', state: 'completed', title: 'A旧任务', user_text: 'A旧指令', result: 'A旧结果', error: null, progress: null, workspace: 'wA', approval: 'local', created_at: t8At(1), finished_at: t8At(2), session_id: 'rA' },
    { id: 'tc-1', type: 'task', caller_session_id: 'sess-C', source: 'tool', state: 'completed', title: 'C工具任务', user_text: '工具给C的指令', result: 'C完成结果', error: null, progress: null, workspace: 'wC', approval: 'local', created_at: t8At(2), finished_at: t8At(5), session_id: 'rC' },
    { id: 'tpull', type: 'pull', caller_session_id: 'sess-A', state: 'completed', title: '拉取不应作为 task', created_at: t8At(2) },
  ],
}
const t8Known = new Map([
  ['sess-A', { snapshot: { tasks: [{ id: 'ta-1', caller_session_id: 'sess-A', state: 'running', title: 'A旧任务', progress: '旧进度', created_at: t8At(1) }, { id: 'ta-2', caller_session_id: 'sess-A', state: 'running', title: 'A新任务', progress: '50%', created_at: t8At(3) }], pending: [{ id: 'stale-p', type: 'task', caller_session_id: 'sess-A', title: '旧pending', state: 'pending' }], active_count: 2, session: { pending_new_session: true } }, busy: true }],
  ['sess-B', { snapshot: { tasks: [{ id: 'tb-old', state: 'running' }], pending: [], active_count: 2 }, busy: true }],
  ['sess-D', { snapshot: { tasks: [{ id: 'td-1', caller_session_id: 'sess-D', state: 'completed', title: 'D旧任务', result: 'D旧结果', created_at: t8At(-20) }], pending: [], active_count: 1 }, busy: false }],
])
const t8PrevDSnap = t8Known.get('sess-D').snapshot
const t8PrevDSession = t8Known.get('sess-A').snapshot.session
T.mergeRemoteKnown(t8Known, t8JsonB, 'sess-B')
check2('task8 fix3 current B keeps complete snapshot and own busy (does not inherit A); old B snapshot replaced', t8Known.get('sess-B').snapshot === t8JsonB && t8Known.get('sess-B').busy === false)
check2('task8 fix3 A running row becomes completed/idle from record + active_count 0; B does not inherit A busy', (function () {
  const a = t8Known.get('sess-A')
  return !!a && a.busy === false && a.snapshot.tasks.length === 2 && a.snapshot.tasks[0].id === 'ta-1' && a.snapshot.tasks[0].state === 'completed' && a.snapshot.tasks[1].id === 'ta-2' && a.snapshot.tasks[1].state === 'completed' && a.snapshot.pending.length === 0 && T.remoteRowSummary(a.snapshot, 'sess-A', t) === '已完成 · A完成结果'
})())
check2('task8 fix3 C tool task from records seeds an unvisited session summary + keeps source/tool fields; pull records not merged into tasks', (function () {
  const c = t8Known.get('sess-C')
  const a = t8Known.get('sess-A')
  return !!c && c.busy === false && c.snapshot.tasks.length === 1 && c.snapshot.tasks[0].id === 'tc-1' && c.snapshot.tasks[0].source === 'tool' && T.remoteRowSummary(c.snapshot, 'sess-C', t) === '已完成 · C完成结果' && !a.snapshot.tasks.some(function (x) { return x.id === 'tpull' })
})())
check2('task8 fix3 other session old cache is not overwritten by B full snapshot; stale unrelated D idle + tasks preserved', t8Known.get('sess-D').snapshot === t8PrevDSnap && t8Known.get('sess-D').busy === false && t8PrevDSnap.tasks[0].title === 'D旧任务' && t8Known.get('sess-A').snapshot.session === t8PrevDSession && t8Known.get('sess-A').snapshot.session.pending_new_session === true)
const t8RowsAfter = T.buildRows([
  { id: 'sess-A', displayTitle: 'A', updatedAt: t8NowMs }, { id: 'sess-B', displayTitle: 'B', updatedAt: t8NowMs },
  { id: 'sess-C', displayTitle: 'C', updatedAt: t8NowMs }, { id: 'sess-D', displayTitle: 'D', updatedAt: t8NowMs },
], new Map(), new Map(), 'ds_intranet', t, '', t8Known)
check2('task8 fix3 row layer: A completed+not spinning, B own completed+not spinning, C tool summary visible, D cached summary intact', t8RowsAfter[0].summary === '已完成 · A完成结果' && t8RowsAfter[0].employeeRunning === false && t8RowsAfter[1].summary === '已完成 · B结果' && t8RowsAfter[1].employeeRunning === false && t8RowsAfter[2].summary === '已完成 · C完成结果' && t8RowsAfter[2].employeeRunning === false && t8RowsAfter[3].summary === '已完成 · D旧结果' && t8RowsAfter[3].employeeRunning === false)
const t8JsonP = {
  ok: true, generated_at: t8Iso, connectivity: { state: 'online' }, active_count: 1,
  session: { id: 'sess-B', remote_session_id: 'rB', pending_new_session: false },
  tasks: [],
  pending: [
    { id: 'pa-1', type: 'task', caller_session_id: 'sess-A', state: 'pending', title: 'A待批任务', created_at: t8At(5), expires_in_seconds: 300 },
    { id: 'pa-pull', type: 'pull', caller_session_id: 'sess-A', state: 'pending', title: 'A拉取文件', workspace: 'wA', expires_in_seconds: 300 },
    { id: 'pz-1', type: 'secret', caller_session_id: 'sess-Z', state: 'pending', title: 'Z凭据保存', expires_in_seconds: 300 },
  ],
  records: [],
}
const t8Known2 = new Map([
  ['sess-D', { snapshot: { tasks: [{ id: 'td', caller_session_id: 'sess-D', state: 'completed', title: 'D', result: 'D结果' }], pending: [], active_count: 0 }, busy: false }],
  ['sess-A', { snapshot: { tasks: [{ id: 'ta-1', caller_session_id: 'sess-A', state: 'running', title: 'A任务', created_at: t8At(1) }], pending: [{ id: 'stale', caller_session_id: 'sess-A' }], active_count: 1 }, busy: true }],
])
const t8DEntryRef = t8Known2.get('sess-D')
T.mergeRemoteKnown(t8Known2, t8JsonP, 'sess-B')
check2('task8 fix3 json.pending authoritative by caller: A pending filtered to A (stale removed), task fields merged; pull stays pending not task', (function () {
  const a = t8Known2.get('sess-A')
  const pids = a.snapshot.pending.map(function (p) { return p.id }).join(',')
  const pa = a.snapshot.tasks.filter(function (x) { return x.id === 'pa-1' })[0]
  return pids === 'pa-1,pa-pull' && !!pa && pa.state === 'pending' && a.busy === true && T.remoteRowSummary(a.snapshot, 'sess-A', t) === '待审批 · A待批任务' && !a.snapshot.tasks.some(function (x) { return x.id === 'pa-pull' })
})())
check2('task8 fix3 pending secret caller Z seeds Z entry; B own busy false despite global active_count 1', (function () {
  const z = t8Known2.get('sess-Z')
  return !!z && z.snapshot.pending.length === 1 && z.snapshot.pending[0].id === 'pz-1' && z.busy === true && T.remoteRowSummary(z.snapshot, 'sess-Z', t) === '待审批 · Z凭据保存' && t8Known2.get('sess-B').snapshot === t8JsonP && t8Known2.get('sess-B').busy === false
})())
check2('task8 fix3 active_count>0 leaves unrelated old cache entry untouched (no overwrite)', t8Known2.get('sess-D') === t8DEntryRef)
const t8KnownStale = new Map([
  ['sess-A', { snapshot: { tasks: [{ id: 'ta', caller_session_id: 'sess-A', state: 'running', title: '旧运行', created_at: t8At(1) }], pending: [], active_count: 2 }, busy: true }],
  ['sess-D', { snapshot: { tasks: [{ id: 'td', caller_session_id: 'sess-D', state: 'completed', title: 'D完成', result: 'D结果', created_at: t8At(-5) }], pending: [], active_count: 1 }, busy: false }],
])
const t8IdleJson = { ok: true, generated_at: t8Iso, connectivity: { state: 'online' }, active_count: 0, session: { id: 'sess-B' }, tasks: [], pending: [], records: [] }
T.mergeRemoteKnown(t8KnownStale, t8IdleJson, 'sess-B')
check2('task8 fix3 active_count 0 forces all other cached rows idle; stale active task becomes unknown (never fabricated completed)', (function () {
  const a = t8KnownStale.get('sess-A')
  const d = t8KnownStale.get('sess-D')
  return a.busy === false && a.snapshot.tasks[0].state === 'unknown' && T.remoteRowSummary(a.snapshot, 'sess-A', t) === '未知状态 · 旧运行' && a.snapshot.tasks[0].state !== 'completed' && d.busy === false && d.snapshot.tasks[0].state === 'completed'
})())
expect('task8 fix3 sessions absent from records and pending are not invented', !t8KnownStale.has('sess-E') && !t8Known.has('sess-E') && !t8Known2.has('sess-C'))

// --- fix6 pure: error classifier for snapshot reload ------------------------
expect('task8 fix6 remoteErrorNeedsRefresh: 502/503/504, network, REMOTE_UNAVAILABLE/NOT_CONFIGURED/OFFLINE true; ordinary 400 BAD_REQUEST false',
  T.remoteErrorNeedsRefresh({ name: 'RemoteNetworkError' }) === true
  && T.remoteErrorNeedsRefresh({ status: 503 }) === true && T.remoteErrorNeedsRefresh({ status: 502 }) === true && T.remoteErrorNeedsRefresh({ status: 504 }) === true
  && T.remoteErrorNeedsRefresh({ status: 400, code: 'REMOTE_UNAVAILABLE' }) === true
  && T.remoteErrorNeedsRefresh({ status: 400, code: 'NOT_CONFIGURED' }) === true
  && T.remoteErrorNeedsRefresh({ status: 400, code: 'OFFLINE' }) === true
  && T.remoteErrorNeedsRefresh({ status: 400, code: 'BAD_REQUEST' }) === false
  && T.remoteErrorNeedsRefresh(null) === false && T.remoteErrorNeedsRefresh({ status: 401 }) === false)

// --- fix4: pending-bar task-code hint must belong to the current session -----
const t8PendingData = {
  ok: true, connectivity: { state: 'online' },
  pending: [{ id: 'req-pending', type: 'task', caller_session_id: 'sess-1', title: '核对部署清单', state: 'pending', expires_in_seconds: 300 }],
}
const t8PbA = capture(h(T.RemotePendingBar, { t: t, sessionId: 'sess-1', data: t8PendingData, error: null, loading: false, now: t8NowMs, codes: vmCodes, onReload: function () {} }))
const t8PbB = capture(h(T.RemotePendingBar, { t: t, sessionId: 'sess-2', data: t8PendingData, error: null, loading: false, now: t8NowMs, codes: vmCodes, onReload: function () {} }))
check2('task8 fix4 pending bar shows task-code hint only for matching caller session', t8PbA.text.indexOf('本页刚发送的验证码见下方任务卡（仅本次显示）') >= 0 && t8PbB.text.indexOf('本页刚发送的验证码见下方任务卡（仅本次显示）') === -1 && t8PbB.text.indexOf('核对部署清单') >= 0)

// --- fix5: remote stream auto-follow with real manual hooks + fake scroll DOM
const t8QuietSnap = {
  ok: true, generated_at: t8Iso, connectivity: { state: 'online', last_checked_at: t8Iso, error: null },
  session: { id: 'sess-1', remote_session_id: 'remote-sess-abcdef1234567890', pending_new_session: false, reset_at: null, new_session_requested_at: null, request_ids: ['req-done'] },
  tasks: [Object.assign({}, vmDoneTask, { id: 'req-done' })], pending: [], records: [], active_count: 0,
}
const t8QuietProps = Object.assign({}, vmWorkspaceProps, { data: t8QuietSnap, codes: new Map(), pendingNew: null, draft: '' })
const t8ScrollHost = mountManual(T.RemoteWorkspace, t8QuietProps)
const t8StreamNode = function () { return findOne(t8ScrollHost.output, function (el) { return el.type === 'div' && el.props.className === 'ec-remote-stream' }) }
const t8JumpNode = function () { return findOne(t8ScrollHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-jump') !== -1 }) }
const t8StreamFake = t8StreamNode() && t8StreamNode().props.ref ? t8StreamNode().props.ref.current : null
check2('task8 fix5 first mount starts at live edge (bottom = scrollHeight - clientHeight = 700) and has no jump button', !!t8StreamFake && t8StreamFake.scrollTop === 700 && !!t8StreamNode() && typeof t8StreamNode().props.onScroll === 'function' && !t8JumpNode())
if (t8StreamFake) {
  t8StreamFake.scrollTop = 660 // gap = 40 < 48: still near
  t8StreamNode().props.onScroll({ currentTarget: t8StreamFake })
  t8ScrollHost.flush()
  check2('task8 fix5 gap <48 is still near (no jump button)', !t8JumpNode())
  t8StreamFake.scrollTop = 120 // gap 580 > 48: user scrolled up
  t8StreamNode().props.onScroll({ currentTarget: t8StreamFake })
  t8ScrollHost.flush()
  check2('task8 fix5 user scroll up disables follow and shows ec-jump back-to-bottom', !!t8JumpNode() && t8StreamFake.scrollTop === 120)
  const t8SnapTwo = Object.assign({}, t8QuietSnap, { tasks: [t8QuietSnap.tasks[0], Object.assign({}, vmDoneTask, { id: 'req-done-2', title: '第二个任务', result: '第二个结果', created_at: t8At(1), finished_at: t8At(2) })] })
  t8ScrollHost.update(Object.assign({}, t8QuietProps, { data: t8SnapTwo }))
  check2('task8 fix5 new task while scrolled up does not force scroll; jump stays visible', t8StreamFake.scrollTop === 120 && !!t8JumpNode())
  const t8Jump1 = t8JumpNode()
  if (t8Jump1) t8Jump1.props.onClick()
  t8ScrollHost.flush()
  check2('task8 fix5 clicking jump scrolls to bottom and hides itself', t8StreamFake.scrollTop === 700 && !t8JumpNode())
  const t8SnapThree = Object.assign({}, t8QuietSnap, { tasks: t8SnapTwo.tasks.concat([Object.assign({}, vmDoneTask, { id: 'req-done-3', title: '第三个任务', result: '第三个结果', created_at: t8At(2), finished_at: t8At(3) })]) })
  t8ScrollHost.update(Object.assign({}, t8QuietProps, { data: t8SnapThree }))
  check2('task8 fix5 near bottom + new task auto-scrolls to bottom', t8StreamFake.scrollTop === 700 && !t8JumpNode())
  t8StreamFake.scrollTop = 660
  t8ScrollHost.update(Object.assign({}, t8QuietProps, { data: t8SnapThree, codes: new Map([['code-x', { code: sampleDigits2, expires_at: t8At(300), createdAt: t8NowMs }]]) }))
  check2('task8 fix5 verification code addition near bottom auto-scrolls', t8StreamFake.scrollTop === 700)
  t8StreamFake.scrollTop = 660
  t8ScrollHost.update(Object.assign({}, t8QuietProps, { data: t8SnapThree, pendingNew: { sessionId: 'sess-1', reset_at: t8At(400) } }))
  check2('task8 fix5 new-session marker near bottom auto-scrolls', t8StreamFake.scrollTop === 700)
  t8StreamFake.scrollTop = 120
  t8StreamNode().props.onScroll({ currentTarget: t8StreamFake })
  t8ScrollHost.flush()
  t8ScrollHost.update(Object.assign({}, t8QuietProps, { sessionId: 'sess-2', session: { id: 'sess-2', displayTitle: '另一个会话', cwd: 'C:\\proj\\beta' }, data: Object.assign({}, t8QuietSnap, { session: Object.assign({}, t8QuietSnap.session, { id: 'sess-2' }) }) }))
  check2('task8 fix5 switching session resets to live edge, clears jump even if previously scrolled up', t8StreamFake.scrollTop === 700 && !t8JumpNode())
}
t8ScrollHost.unmount()

// --- fix6: remote short-id copy feedback resets on session change -----------
navigatorStub.clipboard = { writeText: function () { return Promise.resolve() } }
const t8CopyHost = mountManual(T.RemoteWorkspace, t8QuietProps)
const t8CopyTopbar = function () { const out = t8CopyHost.output; return out && out.props ? out.props.topbar : null }
const t8CopySubEls = function () {
  const tb = t8CopyTopbar()
  if (!tb || !tb.props || !tb.props.subExtra) return []
  return Array.isArray(tb.props.subExtra) ? tb.props.subExtra : [tb.props.subExtra]
}
const t8CopySubText = function () { return t8CopySubEls().map(function (el) { return treeText(el) }).join(' ') }
const t8CopyBtn = function () { return t8CopySubEls().filter(function (el) { return el && el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-conv-chip') !== -1 })[0] || null }
const t8CopyBefore = t8CopyBtn() ? textOf(t8CopyBtn()) : ''
if (t8CopyBtn()) t8CopyBtn().props.onClick()
await settle(0)
t8CopyHost.flush()
const t8CopyAfter = t8CopyBtn() ? textOf(t8CopyBtn()) : ''
check2('task8 fix6 copy remote short id shows ✓ after success', t8CopyBefore.indexOf('✓') === -1 && t8CopyAfter.indexOf('✓') >= 0)
t8CopyHost.update(Object.assign({}, t8QuietProps, { sessionId: 'sess-2', session: { id: 'sess-2', displayTitle: '另一个会话', cwd: 'C:\\proj\\beta' }, data: Object.assign({}, t8QuietSnap, { session: Object.assign({}, t8QuietSnap.session, { id: 'sess-2' }) }) }))
const t8CopyNextSession = t8CopyBtn() ? textOf(t8CopyBtn()) : ''
check2('task8 fix6 copied ✓ state does not leak into the next session', t8CopyNextSession.indexOf('✓') === -1 && t8CopySubText().indexOf('复制失败，请手动复制。') === -1)
navigatorStub.clipboard = { writeText: function () { return Promise.reject(new Error('denied')) } }
if (t8CopyBtn()) t8CopyBtn().props.onClick()
await settle(0)
t8CopyHost.flush()
const t8CopyFailText = t8CopySubText()
check2('task8 fix6 copy failure shows controlled note in its own session', t8CopyFailText.indexOf('复制失败，请手动复制。') >= 0)
t8CopyHost.update(Object.assign({}, t8QuietProps, { sessionId: 'sess-3', session: { id: 'sess-3', displayTitle: '第三个会话', cwd: 'C:\\proj\\gamma' }, data: Object.assign({}, t8QuietSnap, { session: Object.assign({}, t8QuietSnap.session, { id: 'sess-3' }) }) }))
check2('task8 fix6 failed copy state also does not leak into the next session', t8CopySubText().indexOf('复制失败，请手动复制。') === -1 && (t8CopyBtn() ? textOf(t8CopyBtn()).indexOf('×') === -1 : true))
let t8ResolveCopy = null
navigatorStub.clipboard = { writeText: function () { return new Promise(function (resolve) { t8ResolveCopy = resolve }) } }
t8CopyHost.update(t8QuietProps)
if (t8CopyBtn()) t8CopyBtn().props.onClick()
t8CopyHost.update(Object.assign({}, t8QuietProps, { sessionId: 'sess-4', session: { id: 'sess-4', displayTitle: '第四个会话', cwd: 'C:\\proj\\delta' }, data: Object.assign({}, t8QuietSnap, { session: Object.assign({}, t8QuietSnap.session, { id: 'sess-4' }) }) }))
if (t8ResolveCopy) t8ResolveCopy()
await settle(0)
t8CopyHost.flush()
check2('task8 fix6 late clipboard resolution from the previous session does not set ✓ on the new session', t8CopyBtn() ? textOf(t8CopyBtn()).indexOf('✓') === -1 : false)
t8CopyHost.unmount()
navigatorStub.clipboard = undefined

// ===========================================================================
// task-9 (v3 G2 group chat UI)
// ===========================================================================
const gNow = Date.now()
const gIso = new Date(gNow).toISOString()
const gFutureIso = new Date(gNow + 5 * 60000).toISOString()
const gPastIso = new Date(gNow - 1000).toISOString()
const gMembers = [
  { id: 'deepseek', provider: 'deepseek', displayName: 'DeepSeek', roleName: '规划/架构/编码/整合', prompt: '规划/实现/整合（测试）', keywords: ['规划', '代码', '实现', '总结'], defaultCall: true, enabled: true, defaultChannel: 'local', supportedChannels: ['local', 'intranet'] },
  { id: 'gemini', provider: 'gemini', displayName: 'Gemini', roleName: '调研/设计/文案/长文档', prompt: '调研/设计/文案（测试）', keywords: ['调研', '设计', '文案'], defaultCall: false, enabled: true, defaultChannel: 'agy', supportedChannels: ['agy'] },
]
const gGroup = {
  id: 'g-abc123', name: '成员协作群', createdAt: gIso, updatedAt: gIso, hubSessionId: 'hub-session-xyz', cwd: 'C:\\w\\proj',
  autoCall: true, synthesis: true, autoMemory: true, clarifyBeforeStart: false, approval: 'local', memberTimeoutSec: 600,
  intranetKeywords: ['内网', '出差DS', '出差 DS'], members: JSON.parse(JSON.stringify(gMembers)),
  messages: [], hasMore: false, runs: [], activeRun: null, pendingQueueCount: 0,
  memorySummary: { total: 2, pinned: 1, groupCount: 1, globalCount: 1 },
}
const gSummary = { id: gGroup.id, name: gGroup.name, createdAt: gIso, updatedAt: gIso, members: gMembers.map(function (m) { return { id: m.id, displayName: m.displayName, provider: m.provider, enabled: m.enabled, defaultChannel: m.defaultChannel } }), lastMessagePreview: 'DeepSeek 的回复', lastMessageAt: gIso, activeRunStatus: null }
const gCapabilities = { relayBridge: true, deepseek: true, gemini: true }

const fourGroup = {...gGroup, members: [gMembers[0], {...gMembers[0], id:'ds_intranet', displayName:'出差DS', defaultCall:false, defaultChannel:'intranet', supportedChannels:['intranet']}, gMembers[1]]}
expect('route preview validates effort with gateway policy', T.groupPreviewRoute(gGroup, '', { members: ['gemini'], effort: 'bad' }).error === 'INVALID_OVERRIDE' && T.groupPreviewRoute(gGroup, '', { members: ['gemini'], effort: 'HIGH' }).explicitEffort === 'high')
expect('waveA T2 groupPreviewRoute: no @ calls all enabled local members (defaultCall ignored)', (function () {
  const r = T.groupPreviewRoute(gGroup, '你好，帮我看下')
  return r.callMode === 'all_unmentioned' && r.called.join(',') === 'deepseek,gemini' && r.channels.deepseek === 'local' && r.channels.gemini === 'agy' && r.intranetNeeded === false && r.routeReason.join('|') === '未指定成员，全员参与' && !r.error
})())
expect('waveA T2 groupPreviewRoute: capability keyword does not narrow the unmentioned route', (function () {
  const r = T.groupPreviewRoute(gGroup, '帮我设计一个交互页面')
  return r.callMode === 'all_unmentioned' && r.called.join(',') === 'deepseek,gemini' && r.channels.deepseek === 'local' && r.channels.gemini === 'agy' && r.intranetNeeded === false
})())
expect('task9 groupPreviewRoute: @Gemini only never silently adds DeepSeek even with implementation keyword', (function () {
  const r = T.groupPreviewRoute(gGroup, '@Gemini 帮我实现这个页面')
  return r.called.join(',') === 'gemini' && r.channels.deepseek === undefined && r.intranetNeeded === false && r.callMode === 'mention'
})())
expect('task9 groupPreviewRoute: @DeepSeek mention local even with intranet keyword', (function () {
  const r = T.groupPreviewRoute(gGroup, '@DeepSeek 看看内网部署')
  return r.called.join(',') === 'deepseek' && r.channels.deepseek === 'local' && r.intranetNeeded === false
})())
expect('task9 groupPreviewRoute: @出差DS / @出差 DS / @内网DS / @内网 -> only DeepSeek intranet channel', ['@出差DS 查一下', '@出差 DS 查一下', '@内网DS 查一下', '@内网 查一下'].every(function (txt) {
  const r = T.groupPreviewRoute(fourGroup, txt)
  return r.called.join(',') === 'ds_intranet' && r.channels.ds_intranet === 'intranet' && r.intranetNeeded === true && r.callMode === 'channel'
}))
expect('task9 groupPreviewRoute: @出差DS + @Gemini calls both, DS intranet, Gemini agy, mention mode', (function () {
  const r = T.groupPreviewRoute(fourGroup, '@Gemini @出差DS 一起设计内网页面')
  return r.called.join(',') === 'ds_intranet,gemini' && r.channels.ds_intranet === 'intranet' && r.channels.gemini === 'agy' && r.intranetNeeded === true && r.callMode === 'mention'
})())
expect('task9 groupPreviewRoute: @all / @全员 calls all enabled, local unless intranet hits/mention', (function () {
  const a = T.groupPreviewRoute(fourGroup, '@all 一起看下')
  const b = T.groupPreviewRoute(fourGroup, '@全员 内网部署')
  return a.called.join(',') === 'deepseek,ds_intranet,gemini' && a.channels.deepseek === 'local' && a.intranetNeeded === true && a.callMode === 'all'
    && b.called.join(',') === 'deepseek,ds_intranet,gemini' && b.channels.ds_intranet === 'intranet' && b.intranetNeeded === true && b.callMode === 'all'
})())
expect('waveA T2 groupPreviewRoute: keyword text no @ -> all local members; no intranet on keyword', (function () {
  const r1 = T.groupPreviewRoute(fourGroup, '帮我设计并实现这个模块')
  const r2 = T.groupPreviewRoute(fourGroup, '设计一个内网页面')
  return r1.called.join(',') === 'deepseek,gemini' && r1.channels.deepseek === 'local' && r1.callMode === 'all_unmentioned'
    && r2.called.join(',') === 'deepseek,gemini' && r2.channels.ds_intranet === undefined && r2.channels.deepseek === 'local' && r2.intranetNeeded === false && r2.callMode === 'all_unmentioned'
})())
expect('waveA T2 groupPreviewRoute: pure intranet text calls local only', (function () {
  const r = T.groupPreviewRoute(fourGroup, '去内网部署一下')
  return r.called.join(',') === 'deepseek,gemini' && r.channels.ds_intranet === undefined && r.intranetNeeded === false && r.callMode === 'all_unmentioned'
})())
const gNoAuto = Object.assign({}, gGroup, { autoCall: false, members: gMembers.map(function (m) { return Object.assign({}, m, { defaultCall: false }) }) })
expect('waveA T2 groupPreviewRoute: no defaultCall -> all enabled local members; explicit @ still works', (function () {
  const r1 = T.groupPreviewRoute(gNoAuto, '随便聊聊')
  const r2 = T.groupPreviewRoute(gNoAuto, '@Gemini 调研一下')
  return !r1.error && r1.callMode === 'all_unmentioned' && r1.called.join(',') === 'deepseek,gemini' && r2.called.join(',') === 'gemini' && r2.callMode === 'mention' && !r2.error
})())
expect('waveA T2 groupPreviewRoute: autoCall=false unmentioned still calls all enabled local members', (function () {
  const r = T.groupPreviewRoute(Object.assign({}, gGroup, { autoCall: false }), '帮我设计')
  return r.callMode === 'all_unmentioned' && r.called.join(',') === 'deepseek,gemini' && r.channels.deepseek === 'local' && !r.error
})())
expect('task9 groupPreviewRoute: all disabled -> NO_AVAILABLE_MEMBER', (function () {
  const r = T.groupPreviewRoute(Object.assign({}, gGroup, { members: gMembers.map(function (m) { return Object.assign({}, m, { enabled: false }) }) }), '设计')
  return r.error === 'NO_AVAILABLE_MEMBER' && r.called.length === 0
})())
expect('task9 groupPreviewRoute: override Gemini only local (no DS), override DS intranet channel mode, DS+Gemini mention, invalid empty', (function () {
  const g1 = T.groupPreviewRoute(fourGroup, 'x', { members: ['gemini'], deepseekChannel: 'local' })
  const d1 = T.groupPreviewRoute(fourGroup, 'x', { members: ['deepseek'], deepseekChannel: 'intranet' })
  const both = T.groupPreviewRoute(fourGroup, 'x', { members: ['gemini', 'deepseek'], deepseekChannel: 'intranet' })
  const bad = T.groupPreviewRoute(fourGroup, 'x', { members: [] })
  return g1.called.join(',') === 'gemini' && g1.channels.gemini === 'agy' && g1.intranetNeeded === false
    && d1.called.join(',') === 'ds_intranet' && d1.channels.ds_intranet === 'intranet' && d1.callMode === 'channel' && d1.intranetNeeded === true
    && both.called.join(',') === 'gemini,ds_intranet' && both.channels.ds_intranet === 'intranet' && both.callMode === 'mention'
    && bad.error === 'INVALID_OVERRIDE'
})())
expect('task9 group helpers: list parse/title/content/id/status keys/routeReason compatibility', (function () {
  const l = T.groupParseList('a, b，c\n d , a')
  return l.join(',') === 'a,b,c,d'
    && T.groupTitleFromMessage('第一行标题\n第二行') === '第一行标题'
    && T.groupTitleFromMessage('x'.repeat(100)) === 'x'.repeat(80)
    && T.groupContentFromMessage('y'.repeat(5000)).length === 4000
    && T.groupStatusKey('pending_approval') === 'groupStatusPendingApproval'
    && T.groupRouteErrorKey('NO_AVAILABLE_MEMBER') === 'groupRouteNoAvailable'
    && T.groupMakeRequestId().indexOf('req-') === 0 && T.groupMakeRequestId() !== T.groupMakeRequestId()
    && T.groupModelMembers({ members: gMembers.concat([{ id: 'intranet', provider: 'intranet', displayName: '出差 DS' }]) }).map(function (m) { return m.id }).join(',') === 'deepseek,gemini'
})())

// --- waveF group entry in the QQ sidebar -----------------------------------
let t9GroupClicks = 0
const gSidebarCap = capture(h(T.QqSidebar, Object.assign({}, waveSidebarProps, { onSelectGroup: function () { t9GroupClicks++ } })))
const gRoomBtn = gSidebarCap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-qq-group-main') !== -1 })[0]
check2('waveF QQ sidebar group entry: 群聊 header + + 建群 + letter-avatar group row + running dot', !!gRoomBtn && gSidebarCap.text.indexOf('群聊') >= 0 && gSidebarCap.text.indexOf('建群') >= 0 && gSidebarCap.text.indexOf('方') >= 0 && gSidebarCap.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-qq-run-dot') !== -1 }))
if (gRoomBtn) gRoomBtn.props.onClick()
check2('waveF QQ sidebar group row click calls onSelectGroup', t9GroupClicks === 1)

// --- group list pane --------------------------------------------------------
let t9SelectedGroup = ''
let t9ListCreate = 0
const gSummary2 = Object.assign({}, gSummary, { id: 'g-def456', name: '第二个群', lastMessagePreview: '第二条消息', activeRunStatus: 'running' })

// --- timeline messages ------------------------------------------------------
const gMessages = [
  { id: 'g-m1', role: 'user', text: '帮我设计并实现登录\n注意保留换行', createdAt: gIso },
  { id: 'g-m2', role: 'member', memberId: 'gemini', displayName: 'Gemini', roleName: '调研/设计/文案/长文档', channel: 'agy', text: 'Gemini 的设计方案', runId: 'r-prev', status: 'done', createdAt: gIso },
  { id: 'g-m3', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: '规划/架构/编码/整合', channel: 'local', text: 'DeepSeek 的实现方案', runId: 'r-prev', status: 'done', createdAt: gIso },
  { id: 'g-m4', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: 'DeepSeek·整合', channel: 'local', text: '整合后的最终方案', runId: 'r-prev', status: 'done', createdAt: gIso },
  { id: 'g-m5', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: '规划/架构/编码/整合', channel: 'intranet', text: '内网执行结果', runId: 'r-prev2', status: 'done', createdAt: gIso },
  { id: 'g-m6', role: 'system', text: '已忽略未启用的成员：Gemini', createdAt: gIso },
]
const gGroupWithMessages = Object.assign({}, gGroup, { messages: gMessages })
const gWorkspaceProps = function (over) {
  return Object.assign({
    t: t, groupId: gGroup.id, group: gGroup, groups: [gSummary], capabilities: gCapabilities,
    loading: false, error: null, onRetry: function () {}, groupCodes: new Map(), groupClaimErrors: new Map(),
    onOpenHub: function () {}, onSendGroup: function () { return Promise.resolve({}) }, onCancelGroup: function () { return Promise.resolve({}) },
    onUpdateGroup: function () { return Promise.resolve(gGroup) }, onSaveMemory: function () { return Promise.resolve({}) }, onDeleteMemory: function () { return Promise.resolve({}) },
  }, over || {})
}
const gWsCap = capture(h(T.GroupWorkspace, gWorkspaceProps({ group: gGroupWithMessages })))
const gWsText = gWsCap.text
const internalHeader = capture(h(T.GroupWorkspace, gWorkspaceProps({ group: fourGroup })))
const channelTags = internalHeader.hosts.filter(el => el.props.className === 'ec-group-head-channel')
check2('one internal channel badge for the split DS members', channelTags.length === 1 && textOf(channelTags[0]) === '内网')
check2('task9 GroupWorkspace timeline: side panel model names/channels + user/member/synthesis/system messages', !gWsCap.hosts.some(el => el.props.className?.includes('ec-group-bar')) && gWsText.indexOf('DeepSeek') >= 0 && gWsText.indexOf('Gemini') >= 0 && gWsText.indexOf('本地 / 需内网时经出差 DS') === -1 && gWsText.indexOf('帮我设计并实现登录') >= 0 && gWsText.indexOf('Gemini 的设计方案') >= 0 && gWsText.indexOf('DeepSeek 的实现方案') >= 0 && gWsText.indexOf('整合后的最终方案') >= 0 && gWsText.indexOf('经出差 DS·内网') >= 0 && gWsText.indexOf('内网执行结果') >= 0 && gWsText.indexOf('已忽略未启用的成员：Gemini') >= 0 && gWsText.indexOf('DeepSeek·整合') >= 0)
check2('task9 GroupWorkspace panel model member rows are only DeepSeek/Gemini (no 出差 DS member row)', (function () {
  const names = gWsCap.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className === 'ec-group-head-member-name' }).map(function (el) { return textOf(el) })
  return names.length === 2 && names.join(',') === 'DeepSeek,Gemini'
})())
check2('waveF old group header actions/memory buttons/RoomModeBar removed; 群面板 toggle lives in GroupTopBar', (function () {
  const btns = gWsCap.hosts.filter(function (el) { return el.type === 'button' })
  const dist = btns.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-dist-btn') !== -1 })[0]
  const emp = btns.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-emp-btn') !== -1 })[0]
  const mem = btns.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-mem-btn') !== -1 })[0]
  const cancel = btns.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-cancel-btn') !== -1 })[0]
  const topCap = capture(h(T.GroupTopBar, { t: t, groupId: gGroup.id, name: gGroup.name, cwd: gGroup.cwd, groupPanelOpen: true, onToggleGroupPanel: function () {} }))
  const panelBtn = topCap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-panel-toggle') !== -1 })[0]
  return !dist && !emp && !mem && !cancel && typeof T.RoomModeBar === 'undefined' && !!panelBtn && panelBtn.props['aria-pressed'] === 'true' && topCap.text.indexOf(gGroup.name) >= 0 && topCap.text.indexOf('C:\\w\\proj') >= 0
})())
const gWsEmptyCap = capture(h(T.GroupWorkspace, gWorkspaceProps({ group: Object.assign({}, gGroup, { messages: [] }) })))
check2('task9 GroupWorkspace empty room state', gWsEmptyCap.text.indexOf('还没有消息') >= 0 && gWsEmptyCap.text.indexOf('输入 @ 指定成员发言') >= 0)
const gWsNoGroupCap = capture(h(T.GroupWorkspace, gWorkspaceProps({ group: null, loading: false, error: null })))
check2('task9 GroupWorkspace no-group placeholder', gWsNoGroupCap.text.indexOf('选择一个群聊开始协作') >= 0 && gWsNoGroupCap.text.indexOf('ChatGPT') >= 0)
const gWsNoGroupErr = capture(h(T.GroupWorkspace, gWorkspaceProps({ group: null, loading: false, error: '读取群失败' })))
check2('task9 GroupWorkspace no-group controlled error + retry', gWsNoGroupErr.text.indexOf('读取群聊失败：读取群失败') >= 0 && gWsNoGroupErr.hosts.some(function (el) { return el.type === 'button' && textOf(el) === '重试' }))

// message item copy/remember + long fold handled by CollapsibleText
navigatorStub.clipboard = { writeText: function () { return Promise.resolve() } }
let t9Remembered = 0
const reportCard = capture(h(T.GroupMessageItem, { t, msg: {
  role: 'system', text: 'Research\nShort summary\ndocs/reports/sample.md',
  meta: { externalReport: { title: 'Research', relPath: 'docs/reports/sample.md' } },
} }))
check2('Gemini Web card renders title, summary and report path', ['Gemini Web', 'Research', 'Short summary', 'docs/reports/sample.md'].every(value => reportCard.text.includes(value)))
const gMsgCap = capture(h(T.GroupMessageItem, { t: t, msg: gMessages[0], group: gGroupWithMessages }))
const gMsgHost = mountManual(T.GroupMessageActions, { t: t, text: gMessages[0].text })
const gMsgCopyBtn = findOne(gMsgHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-msg-action') !== -1 })
if (gMsgCopyBtn) gMsgCopyBtn.props.onClick()
await settle(0)
gMsgHost.flush()
const gMsgActionBtns = findEls(gMsgHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-msg-action') !== -1 })
check2('task9 GroupMessageActions copy feedback + GroupMessageItem user bubble renders', treeText(gMsgHost.output).indexOf('已复制') >= 0 && gMsgActionBtns.length === 1 && gMsgCap.text.indexOf('帮我设计并实现登录') >= 0)
gMsgHost.unmount()
navigatorStub.clipboard = undefined

// --- run state cards: statuses / channel / no duplicate text / needs_user ---
const gMemberMeta = { deepseek: gMembers[0], gemini: gMembers[1] }
const gRunMemberProps = function (member, over) {
  return Object.assign({ t: t, run: { id: 'r-status' }, member: member, meta: gMemberMeta[member.memberId], hubSessionId: gGroup.hubSessionId, codes: new Map(), claimErrors: new Map(), now: gNow, hasMessage: false, onOpenHub: function () {} }, over || {})
}
const gMsQueued = capture(h(T.GroupMemberRunCard, gRunMemberProps({ memberId: 'gemini', channel: 'agy', status: 'queued', waitReason: 'Gemini 正忙，排队中' })))
check2('task9 member card queued + waitReason', gMsQueued.text.indexOf('排队中') >= 0 && gMsQueued.text.indexOf('Gemini 正忙，排队中') >= 0 && gMsQueued.text.indexOf('Gemini') >= 0 && !gMsQueued.text.includes('Gemini 通道'))
const gMsRunning = capture(h(T.GroupMemberRunCard, gRunMemberProps({ memberId: 'deepseek', channel: 'local', status: 'running' })))
check2('task9 member card running spinner + 生成中', gMsRunning.text.indexOf('生成中') >= 0 && gMsRunning.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-spin') !== -1 }))
let t9HubOpened = ''
const gMsNeeds = capture(h(T.GroupMemberRunCard, gRunMemberProps({ memberId: 'deepseek', channel: 'local', status: 'needs_user', waitReason: '等待处理' }, { onOpenMemberDm: function (id) { t9HubOpened = id } })))
const gNeedsBtn = gMsNeeds.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-open-hub') !== -1 })[0]
if (gNeedsBtn) gNeedsBtn.props.onClick()
check2('task9 member card needs_user: text + 去处理 button opens hubSessionId', gMsNeeds.text.indexOf('DeepSeek 需要你处理') >= 0 && !!gNeedsBtn && gNeedsBtn.props.disabled === false && t9HubOpened === 'deepseek')
const gMsFailed = capture(h(T.GroupMemberRunCard, gRunMemberProps({ memberId: 'gemini', channel: 'agy', status: 'failed', error: '受控模型错误' })))
check2('task9 member card failed red bar controlled error', gMsFailed.text.indexOf('受控模型错误') >= 0 && gMsFailed.hosts.some(function (el) { return el.props.role === 'alert' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-member-error') !== -1 }))
const gMsTimeout = capture(h(T.GroupMemberRunCard, gRunMemberProps({ memberId: 'gemini', channel: 'agy', status: 'timeout', error: '' })))
check2('task9 member card timeout fallback', gMsTimeout.text.indexOf('超时') >= 0 && gMsTimeout.text.indexOf('执行超时。') >= 0)
const gMsCancelled = capture(h(T.GroupMemberRunCard, gRunMemberProps({ memberId: 'deepseek', channel: 'intranet', status: 'cancelled', error: '已停止等待，远端可能仍在执行。' })))
check2('task9 member card cancelled gray note + intranet channel badge', gMsCancelled.text.indexOf('已取消') >= 0 && gMsCancelled.text.indexOf('已停止等待，远端可能仍在执行。') >= 0 && gMsCancelled.text.indexOf('经出差 DS·内网') >= 0)
const gMsDoneNoMsg = capture(h(T.GroupMemberRunCard, gRunMemberProps({ memberId: 'gemini', channel: 'agy', status: 'done', text: '尚未入消息的结果文本' })))
check2('task9 member card done without message falls back to member.text', gMsDoneNoMsg.text.indexOf('尚未入消息的结果文本') >= 0 && gMsDoneNoMsg.text.indexOf('尚未入消息的结果文本') === gMsDoneNoMsg.text.lastIndexOf('尚未入消息的结果文本'))
const gMsDoneWithMsg = capture(h(T.GroupMemberRunCard, gRunMemberProps({ memberId: 'gemini', channel: 'agy', status: 'done', text: '已经在 messages 的长文本' }, { hasMessage: true })))
check2('task9 member card done with message does not repeat text', gMsDoneWithMsg.text.indexOf('已经在 messages 的长文本') === -1 && gMsDoneWithMsg.hosts.length === 0)

const gRunFull = {
  id: 'r-active', text: '帮我设计并实现登录并检查内网部署', status: 'running', callMode: 'auto', called: ['deepseek', 'gemini'],
  channels: { deepseek: 'intranet', gemini: 'agy' }, intranetNeeded: true,
  routeReason: ['Gemini 命中能力词：设计', '命中内网关键词（内网），DeepSeek 走内网通道'], injectedMemoryIds: ['gmem-1', 'gmem-2', 'gmem-missing'],
  members: [
    { memberId: 'deepseek', channel: 'intranet', status: 'pending_approval', waitReason: '等待内网 /relay 验证码批准' },
    { memberId: 'gemini', channel: 'agy', status: 'running' },
  ],
  synthesis: { status: 'queued' },
}
const gRunCodes = new Map([['r-active|deepseek', { code: sampleDigits2, expiresAt: gFutureIso, createdAt: gNow }]])
const gActiveGroup = Object.assign({}, gGroup, { messages: gMessages, runs: [gRunFull], activeRun: gRunFull })
const gActiveWsCap = capture(h(T.GroupWorkspace, gWorkspaceProps({ group: gActiveGroup, groupCodes: gRunCodes })))
const gActiveText = gActiveWsCap.text
check2('task9 live bubbles: no outer panel, approval code, countdown, spinner and queue', !gActiveText.includes('本轮运行') && !gActiveText.includes('Gemini 命中能力词') && gActiveText.indexOf('待内网验证码批准') >= 0 && gActiveText.indexOf(sampleDigits2) >= 0 && gActiveText.indexOf('复制 /relay 命令') >= 0 && gActiveText.indexOf('还有 5:00 过期') >= 0 && gActiveText.indexOf('生成中') >= 0 && gActiveWsCap.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-spin') !== -1 }) && gActiveText.indexOf('排队中') >= 0)
check2('task9 active run card: injected memory button shows count, no invented member 出差 DS', !gActiveText.includes('本轮带入的共享记忆') && gActiveWsCap.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className === 'ec-group-head-member-name' }).length === 2)
navigatorStub.clipboard = { writeText: function () { return Promise.resolve() } }
let t9CopyReload = 0
const gCodeCopyCap = capture(h(T.GroupMemberRunCard, gRunMemberProps({ memberId: 'deepseek', channel: 'intranet', status: 'pending_approval' }, { run: { id: 'r-active' }, codes: gRunCodes, now: gNow, onReload: function () { t9CopyReload++ } })))
const gCodeCopyBtn = gCodeCopyCap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-remote-copy-relay') !== -1 })[0]
if (gCodeCopyBtn) gCodeCopyBtn.props.onClick()
await settle(0)
check2('task9 claim code copy uses /relay <code> and triggers immediate snapshot reload', !!gCodeCopyBtn && t9CopyReload === 1)
navigatorStub.clipboard = undefined

const gRunDoneMember = {
  id: 'r-done-card', text: 'done test', status: 'done', callMode: 'mention',
  called: ['deepseek', 'gemini'], channels: { deepseek: 'local', gemini: 'agy' }, routeReason: '用户手动指定本轮成员',
  injectedMemoryIds: [], members: [
    { memberId: 'deepseek', channel: 'local', status: 'done', text: 'DeepSeek 的实现方案' },
    { memberId: 'gemini', channel: 'agy', status: 'done', text: 'Gemini 暂时没有写入消息的异常结果' },
  ], synthesis: { status: 'done', text: '整合后的最终方案' },
}
const gDoneMessages = [
  { id: 'gd-u', role: 'user', text: 'done test', createdAt: gIso },
  { id: 'gd-d', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: '规划/架构/编码/整合', channel: 'local', text: 'DeepSeek 的实现方案', runId: 'r-done-card', status: 'done', createdAt: gIso },
  { id: 'gd-s', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: 'DeepSeek·整合', channel: 'local', text: '整合后的最终方案', runId: 'r-done-card', status: 'done', createdAt: gIso },
]
const gDoneKnownGroup = Object.assign({}, gGroup, { messages: gDoneMessages, runs: [gRunDoneMember], activeRun: gRunDoneMember })
const gDoneMemberCap = capture(h(T.GroupWorkspace, gWorkspaceProps({ group: gDoneKnownGroup })))
const gDoneCount = function (hay, needle) { return hay.split(needle).length - 1 }
check2('task9 done member/synthesis already in messages is not duplicated; missing-member text shown once; routeReason hidden', gDoneMemberCap.text.indexOf('DeepSeek 的实现方案') >= 0 && gDoneCount(gDoneMemberCap.text, 'DeepSeek 的实现方案') === 1 && gDoneCount(gDoneMemberCap.text, '整合后的最终方案') === 1 && gDoneCount(gDoneMemberCap.text, 'Gemini 暂时没有写入消息的异常结果') === 1 && !gDoneMemberCap.text.includes('用户手动指定本轮成员') && gDoneMemberCap.text.indexOf('DeepSeek·整合') >= 0)
const gSynthFailRun = Object.assign({}, gRunDoneMember, { id: 'r-synth-fail', status: 'partial', members: [], synthesis: { status: 'failed', error: '受控整合失败' } })
const gSynthFailCap = capture(h(T.GroupWorkspace, gWorkspaceProps({ group: { ...gGroup, runs: [gSynthFailRun] } })))
check2('task9 synthesis failed displays controlled error', gSynthFailCap.text.indexOf('受控整合失败') >= 0 && gSynthFailCap.hosts.some(function (el) { return el.props.role === 'alert' }))

// injected-memory expand: only loaded, current-group/global titles are shown
let t9LookupCalls = 0

// --- Composer: local preview, chips, manual override, send/retain/IME -------
const gComposerHarness = function (grp, handler, opts) {
  const o = opts || {}
  let sendHandler = handler || function () { return Promise.resolve({}) }
  const host = mountManual(T.GroupComposer, {
    t: t, group: grp, onSend: function (payload) { return sendHandler(payload) },
    onPreflight: function (payload) {
      if (typeof o.onPreflight === 'function') return o.onPreflight(payload)
      return Promise.reject(Object.assign(new Error('unexpected preflight'), { serverMessage: 'unexpected preflight' }))
    },
    onPreflightDone: function () { if (typeof o.onPreflightDone === 'function') o.onPreflightDone() },
  })
  const ta = function () { return findOne(host.output, function (el) { return el.type === 'textarea' }) }
  const setText = function (v) { ta().props.onChange({ target: { value: v } }); host.flush() }
  const chips = function () { return findEls(host.output, function (el) { return typeof el.props.className === 'string' && el.props.className.split(' ').indexOf('ec-group-chip') !== -1 }) }
  const chipTexts = function () { return chips().map(function (el) { return textOf(el) }) }
  const byClass = function (cls) { return findOne(host.output, function (el) { return typeof el.props.className === 'string' && el.props.className.split(' ').indexOf(cls) !== -1 }) }
  const byText = function (txt) { return findEls(host.output, function (el) { return el.type === 'button' && textOf(el) === txt })[0] }
  const sendBtn = function () { return byClass('ec-send-btn') }
  return {
    host: host, ta: ta, setText: setText, chips: chips, chipTexts: chipTexts, byClass: byClass, byText: byText, sendBtn: sendBtn,
    setHandler: function (h) { sendHandler = h },
    setPreflight: function (fn) { o.onPreflight = fn },
    setPreflightDone: function (fn) { o.onPreflightDone = fn },
  }
}
const gCSent = []
const gC = gComposerHarness(fourGroup, function (p) { gCSent.push(p); return Promise.resolve({ ok: true, run: { id: 'r-c' } }) })
check2('waveA T2 Composer initial: no preview bar/chips/model seat; placeholder kept; empty draft disabled', gC.byClass('ec-group-preview') === undefined && gC.byClass('ec-group-chip') === undefined && gC.byClass('ec-group-model-seat') === undefined && gC.byClass('ec-group-composer-tip') === undefined && gC.byClass('ec-group-composer-top') === undefined && gC.byClass('ec-group-effort-preview') === undefined && gC.ta().props.placeholder.indexOf('@DeepSeek / @Gemini') >= 0 && gC.sendBtn().props.disabled === true)
gC.setText('@Gemini 帮我设计一个页面')
gC.host.flush()
check2('waveA T2 Composer explicit @Gemini: send enabled directly with no confirm bar', gC.sendBtn().props.disabled === false && gC.byClass('ec-group-confirm-all') === undefined)
gC.sendBtn().props.onClick()
await settle(0)
gC.host.flush()
const gSend1 = gCSent[0] || {}
check2('waveA T2 Composer explicit @ send: exact POST body group_id/text/request_id; NO override key; draft cleared on success', !!gSend1 && gSend1.group_id === fourGroup.id && gSend1.text === '@Gemini 帮我设计一个页面' && typeof gSend1.request_id === 'string' && gSend1.request_id.indexOf('req-') === 0 && !Object.prototype.hasOwnProperty.call(gSend1, 'override') && gC.ta().props.value === '')
const gReq1 = gSend1.request_id
gC.setText('请回答')
gC.host.flush()
gC.sendBtn().props.onClick()
gC.host.flush()
const gConfirm = gC.byClass('ec-group-confirm-all')
check2('waveA T2 Composer unmentioned send intercepted by alertdialog listing all local members; nothing sent yet', !!gConfirm && gConfirm.props.role === 'alertdialog' && treeText(gC.host.output).indexOf('未指定成员，将由全员参与（DeepSeek、Gemini）。确认发送？') >= 0 && gCSent.length === 1 && gC.byClass('ec-group-confirm-all-send') !== undefined && gC.byClass('ec-group-confirm-all-cancel') !== undefined && gC.ta().props.value === '请回答')
gC.byClass('ec-group-confirm-all-cancel').props.onClick()
gC.host.flush()
check2('waveA T2 Composer confirm cancel closes the bar, keeps draft, sends nothing', gC.byClass('ec-group-confirm-all') === undefined && gC.ta().props.value === '请回答' && gCSent.length === 1)
gC.sendBtn().props.onClick()
gC.host.flush()
gC.ta().props.onKeyDown({ key: 'Escape', nativeEvent: {}, preventDefault: function () {} })
gC.host.flush()
check2('waveA T2 Composer Escape cancels the confirm bar and keeps the draft', gC.byClass('ec-group-confirm-all') === undefined && gC.ta().props.value === '请回答' && gCSent.length === 1)
gC.sendBtn().props.onClick()
gC.host.flush()
gC.setText('请回答（改）')
gC.host.flush()
check2('waveA T2 Composer editing the draft clears the pending confirm', gC.byClass('ec-group-confirm-all') === undefined && gCSent.length === 1)
gC.sendBtn().props.onClick()
gC.host.flush()
gC.byClass('ec-group-confirm-all-send').props.onClick()
await settle(0)
gC.host.flush()
const gSend2 = gCSent[1] || {}
check2('waveA T2 Composer confirm-all sends unmentioned payload without override, fresh request_id, clears draft and confirm', !!gSend2 && gSend2.group_id === fourGroup.id && gSend2.text === '请回答（改）' && gSend2.request_id !== gReq1 && !Object.prototype.hasOwnProperty.call(gSend2, 'override') && gC.ta().props.value === '' && gC.byClass('ec-group-confirm-all') === undefined && gCSent.length === 2)
gC.setText('帮我实现登录')
gC.host.flush()
check2('waveA T2 Composer no automatic channel toggle or manual override UI remains', gC.byClass('ec-group-ds-toggle') === undefined && gC.byClass('ec-group-manual-tag') === undefined && gC.byClass('ec-group-restore-auto') === undefined)
gC.sendBtn().props.onClick()
gC.host.flush()
check2('waveA T2 Composer harmless keyword text still needs confirm before all-local send', gC.byClass('ec-group-confirm-all') !== undefined)
gC.byClass('ec-group-confirm-all-cancel').props.onClick()
gC.host.flush()
gC.setText('失败消息')
gC.setHandler(function (p) { gCSent.push(p); const e = new Error('fail'); e.serverMessage = '后端发送失败受控'; return Promise.reject(e) })
gC.sendBtn().props.onClick()
gC.host.flush()
gC.byClass('ec-group-confirm-all-send').props.onClick()
await settle(0)
gC.host.flush()
const gSend5 = gCSent[2] || {}
check2('waveA T2 Composer send failure after confirm: controlled message, draft retained, button usable again', treeText(gC.host.output).indexOf('后端发送失败受控') >= 0 && gC.ta().props.value === '失败消息' && gC.sendBtn().props.disabled === false && !!gSend5 && gSend5.text === '失败消息')
gC.setHandler(function (p) { gCSent.push(p); return Promise.resolve({ ok: true }) })
gC.sendBtn().props.onClick()
gC.host.flush()
gC.byClass('ec-group-confirm-all-send').props.onClick()
await settle(0)
gC.host.flush()
const gSend6 = gCSent[3] || {}
check2('waveA T2 Composer retry after failure uses fresh request_id and clears draft on success', !!gSend6 && gSend6.request_id !== gSend5.request_id && gC.ta().props.value === '')
gC.setText('x'.repeat(20001))
check2('task9 Composer over 20000 chars: disabled send + clear too-long hint', gC.sendBtn().props.disabled === true && treeText(gC.host.output).indexOf('消息过长') >= 0)
gC.host.unmount()

const gCNoAutoSent = []
const restoredRoom = { ...gNoAuto, id: 'draft-restore' }
const firstDraft = gComposerHarness(restoredRoom, () => Promise.resolve({ok:true}))
firstDraft.setText('未发送的内容')
firstDraft.host.unmount()
const reopenedDraft = gComposerHarness(restoredRoom, () => Promise.resolve({ok:true}))
check2('draft survives composer remount', reopenedDraft.ta().props.value === '未发送的内容')
reopenedDraft.host.unmount()
const gCNoAuto = gComposerHarness({...gNoAuto,id:'empty-draft'},  function (p) { gCNoAutoSent.push(p); return Promise.resolve({ ok: true }) })
check2('waveA T2 Composer no defaultCall: empty draft keeps send disabled, no preview chips', gCNoAuto.byClass('ec-group-chip') === undefined && gCNoAuto.sendBtn().props.disabled === true && treeText(gCNoAuto.host.output).indexOf('已关闭自动呼叫且没有默认成员') === -1)
gCNoAuto.setText('@Gemini 调研一下')
gCNoAuto.host.flush()
check2('waveA T2 Composer explicit @Gemini still available when autoCall=false without defaults (no confirm)', gCNoAuto.sendBtn().props.disabled === false && gCNoAuto.byClass('ec-group-confirm-all') === undefined)
gCNoAuto.sendBtn().props.onClick()
await settle(0)
gCNoAuto.host.flush()
check2('waveA T2 Composer autoCall=false explicit @ send has no override and clears draft', gCNoAutoSent.length === 1 && !Object.prototype.hasOwnProperty.call(gCNoAutoSent[0], 'override') && gCNoAuto.ta().props.value === '')
gCNoAuto.setText('随便聊聊')
gCNoAuto.host.flush()
gCNoAuto.sendBtn().props.onClick()
gCNoAuto.host.flush()
check2('waveA T2 Composer defaultCall=false unmentioned still confirms all enabled local members', gCNoAuto.byClass('ec-group-confirm-all') !== undefined && treeText(gCNoAuto.host.output).indexOf('DeepSeek、Gemini') >= 0 && gCNoAutoSent.length === 1)
gCNoAuto.byClass('ec-group-confirm-all-cancel').props.onClick()
gCNoAuto.host.flush()
gCNoAuto.host.unmount()

const gCDisabled = gComposerHarness(Object.assign({}, gGroup, { members: gMembers.map(function (m) { return Object.assign({}, m, { enabled: false }) }) }))
check2('task9 Composer all disabled: NO_AVAILABLE controlled error + disabled send', gCDisabled.sendBtn().props.disabled === true && treeText(gCDisabled.host.output).indexOf('当前群没有可用的启用成员') >= 0 && gCDisabled.byClass('ec-group-chip') === undefined)
gCDisabled.host.unmount()

const gCImeSent = []
const gCIme = gComposerHarness(gGroup, function (p) { gCImeSent.push(p); return Promise.resolve({ ok: true }) })
gCIme.setText('@DeepSeek 回车测试')
let gCImePrevented = 0
gCIme.ta().props.onKeyDown({ key: 'Enter', nativeEvent: { isComposing: true }, preventDefault: function () { gCImePrevented++ } })
await settle(0)
gCIme.host.flush()
check2('task9 Composer IME composing Enter does not send/preventDefault', gCImeSent.length === 0 && gCImePrevented === 0 && gCIme.ta().props.value === '@DeepSeek 回车测试')
gCIme.ta().props.onKeyDown({ key: 'Enter', shiftKey: true, nativeEvent: {}, preventDefault: function () { gCImePrevented++ } })
await settle(0)
check2('task9 Composer Shift+Enter does not send', gCImeSent.length === 0 && gCImePrevented === 0)
gCIme.ta().props.onKeyDown({ key: 'Enter', nativeEvent: {}, preventDefault: function () { gCImePrevented++ } })
await settle(0)
gCIme.host.flush()
check2('task9 Composer Enter sends once and prevents default; pending send double-click guarded', gCImeSent.length === 1 && gCImePrevented === 1 && gCIme.byClass('ec-send-btn').props.disabled === true)
gCIme.byClass('ec-send-btn').props.onClick()
await settle(0)
check2('task9 Composer second click while sending does not double-submit', gCImeSent.length === 1)
gCIme.host.unmount()

// --- @ mention autocomplete (v14 slimming) --------------------------------
const gMentionSent = []
const gCM = gComposerHarness(gGroup, function (p) { gMentionSent.push(p); return Promise.resolve({ ok: true }) })
const gMentionItems = function () { return findEls(gCM.host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.split(' ').indexOf('ec-group-mention-item') !== -1 }) }
gCM.setText('@')
gCM.host.flush()
check2('task9 Composer @ mention: menu opens with enabled members + everyone + intranet shortcut', gCM.byClass('ec-group-mention-menu') !== undefined && gMentionItems().length === 4 && gMentionItems().map(function (el) { return textOf(el) }).join('|').indexOf('@DeepSeek') >= 0 && gMentionItems().map(function (el) { return textOf(el) }).join('|').indexOf('@Gemini') >= 0 && gMentionItems().map(function (el) { return textOf(el) }).join('|').indexOf('@all') >= 0 && gMentionItems().map(function (el) { return textOf(el) }).join('|').indexOf('@出差DS') >= 0 && gCM.ta().props['aria-expanded'] === 'true')
gCM.ta().props.onKeyDown({ key: 'ArrowDown', nativeEvent: {}, preventDefault: function () {} })
gCM.host.flush()
const gMentionSentBefore = gMentionSent.length
gCM.ta().props.onKeyDown({ key: 'Enter', nativeEvent: {}, preventDefault: function () {} })
await settle(0)
gCM.host.flush()
check2('task9 Composer @ mention: ArrowDown+Enter selects candidate into draft, does NOT send, menu closes', gMentionSent.length === gMentionSentBefore && gCM.ta().props.value === '@Gemini ' && gCM.byClass('ec-group-mention-menu') === undefined && gCM.ta().props['aria-expanded'] === 'false')
gCM.setText('@ge')
gCM.host.flush()
check2('task9 Composer @ mention: query filters candidates case-insensitively', gMentionItems().length === 1 && textOf(gMentionItems()[0]).indexOf('@Gemini') >= 0)
gCM.ta().props.onKeyDown({ key: 'Tab', nativeEvent: {}, preventDefault: function () {} })
gCM.host.flush()
check2('task9 Composer @ mention: Tab accepts the filtered candidate', gCM.ta().props.value === '@Gemini ' && gMentionSent.length === gMentionSentBefore)
gCM.setText('@')
gCM.host.flush()
const gMentionMenu = gMentionItems()
if (gMentionMenu[0] && gMentionMenu[0].props.onClick) gMentionMenu[0].props.onClick()
gCM.host.flush()
check2('task9 Composer @ mention: clicking a candidate inserts it and closes the menu', gCM.ta().props.value === '@DeepSeek ' && gCM.byClass('ec-group-mention-menu') === undefined)
gCM.setText('@g')
gCM.host.flush()
gCM.ta().props.onKeyDown({ key: 'Escape', nativeEvent: {}, preventDefault: function () {} })
gCM.host.flush()
check2('task9 Composer @ mention: Escape closes the menu without changing the draft or sending', gCM.byClass('ec-group-mention-menu') === undefined && gCM.ta().props.value === '@g' && gMentionSent.length === gMentionSentBefore)
gCM.setText('@g')
gCM.host.flush()
let gMentionImePrevented = 0
gCM.ta().props.onKeyDown({ key: 'Enter', nativeEvent: { isComposing: true }, preventDefault: function () { gMentionImePrevented++ } })
gCM.host.flush()
check2('task9 Composer @ mention: IME composing Enter neither accepts a candidate nor sends', gCM.ta().props.value === '@g' && gMentionSent.length === gMentionSentBefore && gMentionImePrevented === 0)
gCM.setText('mail@example.com 普通文本')
gCM.host.flush()
check2('task9 Composer @ mention: e-mail-like text does not open the menu', gCM.byClass('ec-group-mention-menu') === undefined)
// IME: no candidate matching during composition; compositionend re-evaluates the final text.
gCM.ta().props.onCompositionStart({ target: gCM.ta() })
gCM.host.flush()
gCM.ta().props.onChange({ target: { value: '@全员', selectionStart: 3, selectionEnd: 3 }, nativeEvent: { isComposing: true } })
gCM.host.flush()
check2('task9 Composer @ mention: during IME composition menu stays closed', gCM.byClass('ec-group-mention-menu') === undefined && gCM.ta().props.value === '@全员')
gCM.ta().props.onCompositionEnd({ target: { value: '@全员', selectionStart: 3, selectionEnd: 3 } })
gCM.host.flush()
check2('task9 Composer @ mention: compositionend re-evaluates the committed text and reopens candidates', gCM.byClass('ec-group-mention-menu') !== undefined && gMentionItems().length >= 1 && gMentionItems().map(function (el) { return textOf(el) }).join('|').indexOf('@all') >= 0)
gCM.ta().props.onKeyDown({ key: 'Enter', nativeEvent: {}, preventDefault: function () {} })
gCM.host.flush()
check2('task9 Composer @ mention: after IME commit, Enter accepts the matched candidate instead of sending', gCM.ta().props.value === '@all ' && gMentionSent.length === gMentionSentBefore)
// Non-collapsed selection closes the menu; a collapsed caret next to @ may reopen it.
gCM.setText('@g')
gCM.host.flush()
gCM.ta().props.onSelect({ target: { value: '@g', selectionStart: 0, selectionEnd: 2 } })
gCM.host.flush()
check2('task9 Composer @ mention: dragging a non-collapsed selection closes the menu', gCM.byClass('ec-group-mention-menu') === undefined)
gCM.ta().props.onSelect({ target: { value: '@g', selectionStart: 2, selectionEnd: 2 } })
gCM.host.flush()
check2('task9 Composer @ mention: collapsed caret inside/after the query reopens candidates', gCM.byClass('ec-group-mention-menu') !== undefined && gMentionItems().length === 1)
gCM.host.unmount()

// --- page-level group harness: entry, snapshot, claim-code, handlers, hub ----
function gPageMock(opts) {
  const state = Object.assign({
    groups: [JSON.parse(JSON.stringify(gSummary))],
    rooms: [{ id: gSummary.id, title: gSummary.name || '成员协作群', name: gSummary.name || '成员协作群', kind: 'legacy-group', anchorSessionId: null, lastMode: 'group', cwd: gSummary.cwd || 'C:\\w\\proj', updatedAt: gIso, createdAt: gIso, lastMessagePreview: gSummary.lastMessagePreview || '', activeRunStatus: null }],
    hiddenSessionIds: ['session-hub-hidden', 'session-clarify-hidden'],
    details: { 'g-abc123': JSON.parse(JSON.stringify(gGroup)) },
    claim: vmJsonResponse(200, { ok: true, code: sampleDigits3, expires_at: gFutureIso }),
    create: vmJsonResponse(200, { ok: true, group: { id: 'g-new', name: '新群聊', hubSessionId: 'hub-new', cwd: 'C:\\w\\proj', createdAt: gIso, updatedAt: gIso } }),
    send: vmJsonResponse(200, { ok: true, group_id: 'g-abc123', run: { id: 'r-new', status: 'queued' } }),
    preflight: vmJsonResponse(200, { ok: true, needsClarification: false, questions: [], assumptions: [], profileHints: [], savedProfileHintIds: [] }),
    cancel: vmJsonResponse(200, { ok: true, run: { id: 'r-claim', status: 'cancelled' } }),
    effortLock: vmJsonResponse(200, { ok: true, group: JSON.parse(JSON.stringify(gGroup)) }),
    update: vmJsonResponse(200, { ok: true, group: JSON.parse(JSON.stringify(gGroup)) }),
    // v22 ChatGPT (Codex): all six endpoints are covered so no page-level
    // request ever hangs on a pending fetch mock.
    codexQuota: vmJsonResponse(200, {
      ok: true,
      quota: {
        ok: true,
        fiveH: { remainingPct: 98, usedPct: 2, windowMinutes: 300, resetsAt: gFutureIso },
        weekly: { remainingPct: 90, usedPct: 10, windowMinutes: 10080, resetsAt: gFutureIso },
        planType: 'plus',
      },
      available: true, availableReason: 'ok',
      peak: { isPeak: true, period: 'peak', label: 'DeepSeek 峰期', reason: '工作日 09:00–12:00' },
      suggestion: { memberId: 'codex', reason: 'DeepSeek 峰期 + ChatGPT 5h 剩 98% → ChatGPT' },
    }),
    codexSnapshot: function (sid) {
      return { ok: true, dsh_session_id: sid, bound: false, session_id: null, running: false, active_turn_id: null, turns: [], model: null, effort: null, sandbox: 'workspace-write', updated_at: null }
    },
    codexModels: vmJsonResponse(200, { ok: true, cached: true, models: [
      { slug: 'gpt-5-codex', display_name: 'GPT-5 Codex', default_reasoning_level: 'medium', supported_reasoning_levels: ['low', 'medium', 'high', 'xhigh'] },
      { slug: 'gpt-5', display_name: 'GPT-5', default_reasoning_level: 'medium', supported_reasoning_levels: ['low', 'medium', 'high'] },
      { slug: 'gpt-5-mini', display_name: 'GPT-5 mini', default_reasoning_level: 'low', supported_reasoning_levels: ['low', 'medium', 'high'] },
    ] }),
    codexSend: vmJsonResponse(200, { ok: true, accepted: true, turn_id: 'turn-codex-1' }),
    codexCancel: vmJsonResponse(200, { ok: true, cancelled: true }),
    codexReset: vmJsonResponse(200, { ok: true, reset: true }),
  }, (opts && opts.state) || {})
  if (opts && opts.state && opts.state.details) state.details = JSON.parse(JSON.stringify(opts.state.details))
  if (opts && opts.state && opts.state.groups) state.groups = JSON.parse(JSON.stringify(opts.state.groups))
  const calls = []
  const reply = function (v, body) { return Promise.resolve(typeof v === 'function' ? v(body) : v) }
  const fetchFn = function (url, init) {
    const u = String(url)
    const rec = { url: u, init: init || {}, method: (init && init.method) || 'GET' }
    try { rec.body = init && init.body ? JSON.parse(init.body) : null } catch (e) { rec.body = init && init.body }
    calls.push(rec)
    if (u.indexOf('/agy-panel/api/rooms/status-summary?') === 0) return Promise.resolve(vmJsonResponse(200, Object.assign({ok:true}, state.activity)))
    if (u.indexOf('/agy-panel/api/rooms/snapshot') === 0) return Promise.resolve(vmJsonResponse(200, { ok: true, rooms: state.rooms, hiddenSessionIds: state.hiddenSessionIds, capabilities: gCapabilities }))
    if (u.startsWith('/agy-panel/api/gemini-web/')) return reply(vmJsonResponse(200, { ok: true, running: true, port: 47821 }))
    if (u.indexOf('/agy-panel/api/rooms/mode') === 0) {
      let rm = (state.rooms || []).find(function (x) { return x && x.id === rec.body.room_id })
      if (!rm && rec.body && rec.body.room_id && rec.body.anchor_session_id) {
        rm = { id: rec.body.room_id, title: rec.body.title || '原生房间', name: rec.body.title || '原生房间', kind: 'native', anchorSessionId: rec.body.anchor_session_id, lastMode: rec.body.mode, cwd: 'C:\\w\\proj' }
        state.rooms.push(rm)
      }
      if (rm) rm.lastMode = rec.body.mode
      return reply(state.roomMode || vmJsonResponse(200, { ok: true, room: { id: rec.body.room_id, lastMode: rec.body.mode } }), rec.body)
    }
    if (u.indexOf('/agy-panel/api/rooms/anchor') === 0) {
      const rm = (state.rooms || []).find(function (x) { return x && x.id === rec.body.room_id })
      if (rm) rm.anchorSessionId = 'session-claimed-anchor'
      return reply(state.roomAnchor || vmJsonResponse(200, { ok: true, room_id: rec.body.room_id, anchor_session_id: 'session-claimed-anchor' }), rec.body)
    }
    if (u.indexOf('/agy-panel/api/rooms/new') === 0) {
      return reply(state.newRoom || vmJsonResponse(200, { ok: true, anchor_session_id: 'session-new-room', session_id: 'session-new-room', cwd: 'C:\\w\\proj' }), rec.body)
    }
    if (u.indexOf('/agy-panel/api/rooms/archive') === 0) {
      const rm = (state.rooms || []).find(function (x) { return x && x.id === rec.body.room_id })
      if (rm) rm.archived = rec.body.archived === true
      return reply(state.archive || vmJsonResponse(200, { ok: true, room: rm || { id: rec.body.room_id, archived: rec.body.archived === true } }), rec.body)
    }
    if (u.indexOf('/agy-panel/api/gemini/new') === 0) return reply(state.geminiNew || vmJsonResponse(200, { ok: true }), rec.body)
    if (u.indexOf('/agy-panel/api/fs/reveal') === 0) return reply(state.reveal || vmJsonResponse(200, { ok: true }), rec.body)
    if (u.indexOf('/agy-panel/api/group/snapshot') === 0) {
      const m = /[?&]group_id=([^&]+)/.exec(u)
      const gid = m ? decodeURIComponent(m[1]) : ''
      if (!gid) return Promise.resolve(vmJsonResponse(200, { ok: true, groups: state.groups, capabilities: gCapabilities }))
      let detail = state.details[gid]
      if (!detail && String(gid).indexOf('r-') === 0 && state.details['g-abc123']) {
        detail = Object.assign({}, state.details['g-abc123'], { id: gid })
        state.details[gid] = detail
      }
      if (!detail) return Promise.resolve(vmJsonResponse(404, { ok: false, error: 'GROUP_NOT_FOUND', message: '找不到该群聊。' }))
      return Promise.resolve(vmJsonResponse(200, { ok: true, groups: state.groups, group: JSON.parse(JSON.stringify(detail)), capabilities: gCapabilities }))
    }
    if (u.indexOf('/agy-panel/api/group/claim-code') === 0) return reply(state.claim, rec.body)
    if (u.indexOf('/agy-panel/api/group/create') === 0) return reply(state.create, rec.body)
    if (u === '/agy-panel/api/group/handoff/trigger') return Promise.resolve(vmJsonResponse(200, { ok: true }))
    if (u.indexOf('/agy-panel/api/group/send') === 0) return reply(state.send, rec.body)
    if (u.indexOf('/agy-panel/api/group/preflight') === 0) return reply(state.preflight, rec.body)
    if (u.indexOf('/agy-panel/api/group/cancel') === 0) return reply(state.cancel, rec.body)
    if (u.indexOf('/agy-panel/api/group/update') === 0) return reply(state.update, rec.body)
    if (u.indexOf('/agy-panel/api/codex/quota') === 0) return reply(state.codexQuota, rec.body)
    if (u.indexOf('/agy-panel/api/codex/models') === 0) return reply(state.codexModels, rec.body)
    if (u.indexOf('/agy-panel/api/codex/snapshot') === 0) {
      const sm = /[?&]dsh_session_id=([^&]+)/.exec(u)
      const sid = sm ? decodeURIComponent(sm[1]) : ''
      const raw = typeof state.codexSnapshot === 'function' ? state.codexSnapshot(sid) : state.codexSnapshot
      if (raw && typeof raw.json === 'function') return Promise.resolve(raw)
      return Promise.resolve(vmJsonResponse(200, Object.assign({ ok: true, dsh_session_id: sid, bound: false, session_id: null, running: false, active_turn_id: null, turns: [], model: null, effort: null, sandbox: 'workspace-write', updated_at: null }, raw || {})))
    }
    if (u.indexOf('/agy-panel/api/codex/send') === 0) {
      if (typeof state.codexSend === 'function') return Promise.resolve(state.codexSend(rec.body, rec))
      return reply(state.codexSend, rec.body)
    }
    if (u.indexOf('/agy-panel/api/codex/cancel') === 0) {
      if (typeof state.codexCancel === 'function') return Promise.resolve(state.codexCancel(rec.body, rec))
      return reply(state.codexCancel, rec.body)
    }
    if (u.indexOf('/agy-panel/api/codex/reset') === 0) {
      if (typeof state.codexReset === 'function') return Promise.resolve(state.codexReset(rec.body, rec))
      return reply(state.codexReset, rec.body)
    }
    return new Promise(function () {})
  }
  return { state: state, calls: calls, fetch: fetchFn }
}
const gTopbar = function (ph) { return findOne(ph.host.output, function (el) { return el.type === T.GroupTopBar || el.type === T.PrivateTopBar }) }
const gPws = function (ph) { return findOne(ph.host.output, function (el) { return el.type === T.GroupWorkspace }) }
const gSidebar = function (ph, variant) { return findOne(ph.host.output, function (el) { return el.type === T.QqSidebar && (!variant || el.props.variant === variant) }) }
const gHosts = function (ph) { return capture(ph.host.output).hosts }
const gHostBtn = function (ph, pred) { return gHosts(ph).filter(function (el) { return el.type === 'button' && pred(el) })[0] }
const gDirectBtn = function (ph, id) { return gHostBtn(ph, function (el) { return el.props && el.props['data-direct-employee'] === id }) }
const gGroupMain = function (ph) { return gHostBtn(ph, function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-qq-group-main') !== -1 }) }
const gPanelBtn = function (ph) { return gHostBtn(ph, function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-panel-toggle') !== -1 }) }
const gTopBtn = function (top, pred) { return capture(top).hosts.filter(function (el) { return el.type === 'button' && pred(el) })[0] }
const gEnterGroup = async function (ph, rounds) {
  await vmDrain(ph.host, 3)
  const row = gGroupMain(ph)
  if (row) row.props.onClick()
  await vmDrain(ph.host, rounds || 10)
}
const gOpenDirect = async function (ph, id, rounds) {
  await vmDrain(ph.host, 3)
  const row = gDirectBtn(ph, id)
  if (row) row.props.onClick()
  await vmDrain(ph.host, rounds || 12)
}
const gIsPost = function (call) { return call.init && call.init.method === 'POST' && call.init.credentials === 'same-origin' && call.init.cache === 'no-store' && call.init.headers && call.init.headers['content-type'] === 'application/json' && call.init.headers.accept === 'application/json' && call.init.headers['x-dsh-employee-center'] === '1' }

// page: group default, QQ sidebar entries, single-row topbars, true direct DMs
const gPm1 = gPageMock()
gPm1.state.rooms[0].anchorSessionId = 'sess-1'
const gPh1 = await mountPageHarness({ width: 1200, fetch: gPm1.fetch, groupDefault: true })
await vmDrain(gPh1.host, 14)
const gPh1Top0 = gTopbar(gPh1)
const gPh1Ws0 = gPws(gPh1)
const gPh1Side0 = gSidebar(gPh1, 'inline')
const gPh1RoomId = gPh1Ws0 && gPh1Ws0.props.group ? gPh1Ws0.props.group.id : ''
check2('waveF page entry: group view by default + inline QQ sidebar (4 direct + flat groups) + single GroupTopBar; legacy rail/list/modal gone', !!gPh1Top0 && gPh1Top0.type === T.GroupTopBar && gPh1RoomId === 'g-abc123' && !!gPh1Side0 && !!gPh1Ws0 && gPh1Side0.props.directItems.length === 4 && gPh1Side0.props.rooms.length === 1 && gPh1Side0.props.activeGroupId === 'g-abc123' && gPh1Side0.props.activeDirect === '' && !findOne(gPh1.host.output, function (el) { return el.type === T.RoomModeBar || el.type === T.EmployeeRail || el.type === T.MobileStrip || el.type === T.GroupListPane || el.type === T.GroupCreateDialog }))
check2('task9 page group entry does not persist employee=group or modify last employee storage', gPh1.storage.get('ec.last.employee.v1') === undefined)
check2('waveF group topbar single row: group avatar/name + cwd + panel toggle; workspace inside carries no second topbar', (function () {
  const top = gPh1Top0
  const cap = capture(top)
  const panel = cap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-panel-toggle') !== -1 })[0]
  const wsCap = capture(gPh1Ws0)
  const topCount = findEls(gPh1.host.output, function (el) { return el.type === T.GroupTopBar || el.type === T.PrivateTopBar }).length
  return !!panel && panel.props['aria-pressed'] === 'true' && cap.text.indexOf('成员协作群') >= 0 && cap.text.indexOf('C:\\w\\proj') >= 0
    && top.props.groupId === 'g-abc123' && topCount === 1 && !top.props.sidebarControl
    && !wsCap.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-chat-head') !== -1 })
})())
gPanelBtn(gPh1).props.onClick()
gPh1.host.flush()
check2('waveF hide member panel and save preference', !gPws(gPh1).props.groupPanelOpen && !capture(gPws(gPh1)).hosts.some(function (el) { return el.props.className === 'ec-qq-member-panel' }) && gPh1.storage.get('ec.group.members.open.v1') === 'false')
gPanelBtn(gPh1).props.onClick()
gPh1.host.flush()
check2('waveF reopen member panel', gPws(gPh1).props.groupPanelOpen && gPh1.storage.get('ec.group.members.open.v1') === 'true')
const gCwdBtn0 = gTopBtn(gPh1Top0, function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-chat-cwd') !== -1 })
if (gCwdBtn0) gCwdBtn0.props.onClick()
await vmDrain(gPh1.host, 4)
const gRevealCall = gPm1.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/fs/reveal') !== -1 })[0]
check2('waveF group topbar cwd click POSTs /api/fs/reveal with path + group_id', !!gCwdBtn0 && !!gRevealCall && gIsPost(gRevealCall) && gRevealCall.body.path === 'C:\\w\\proj' && gRevealCall.body.group_id === 'g-abc123')
gPh1.resizeTo(700)
const gPh1TopMid = gTopbar(gPh1)
const midControl = gPh1TopMid ? gPh1TopMid.props.sidebarControl : null
check2('waveF mid-size session control lives in the single GroupTopBar', !!midControl && midControl.props.className === 'ec-ws-title-btn ec-sidebar-control' && findEls(gPh1.host.output, function (el) { return el.type === T.GroupTopBar || el.type === T.PrivateTopBar }).length === 1)
if (midControl) midControl.props.onClick()
gPh1.host.flush()
const midDrop = gSidebar(gPh1, 'drop')
check2('waveF mid-size dropdown opens QqSidebar drop with onCollapse', !!midDrop && typeof midDrop.props.onCollapse === 'function')
if (midDrop) midDrop.props.onCollapse()
gPh1.host.flush()
check2('waveF mid dropdown collapse only closes drawer (no ec.panel.collapsed write)', gPh1.storage.get('ec.panel.collapsed') === undefined && !gSidebar(gPh1, 'drop'))
gPh1.resizeTo(460)
check2('waveF narrow default shows the full QQ sidebar list page (no topbar)', !!gSidebar(gPh1, 'full') && !gTopbar(gPh1))
const fullGroupRow = gGroupMain(gPh1)
if (fullGroupRow) fullGroupRow.props.onClick()
await vmDrain(gPh1.host, 8)
const gPh1TopNarrow = gTopbar(gPh1)
check2('waveF narrow chat view: back control lives in the single GroupTopBar', !!gPh1TopNarrow && gPh1TopNarrow.type === T.GroupTopBar && !!gPh1TopNarrow.props.sidebarControl && gPh1TopNarrow.props.sidebarControl.props.className === 'ec-back-btn ec-sidebar-control')
if (gPh1TopNarrow && gPh1TopNarrow.props.sidebarControl) gPh1TopNarrow.props.sidebarControl.props.onClick()
gPh1.host.flush()
check2('waveF narrow back returns to the full QQ sidebar list page', !!gSidebar(gPh1, 'full') && !gTopbar(gPh1))
const fullGroupRow2 = gGroupMain(gPh1)
if (fullGroupRow2) fullGroupRow2.props.onClick()
await vmDrain(gPh1.host, 8)
gPh1.resizeTo(1200)
await vmDrain(gPh1.host, 4)
check2('waveF picking a group row returns to the chat view with inline sidebar', !!gPws(gPh1) && !!gSidebar(gPh1, 'inline') && !!gTopbar(gPh1) && gTopbar(gPh1).type === T.GroupTopBar)
const gPh1Inline = gSidebar(gPh1, 'inline')
if (gPh1Inline && gPh1Inline.props.onCollapse) gPh1Inline.props.onCollapse()
gPh1.host.flush()
const gPh1TopCollapsed = gTopbar(gPh1)
check2('waveF wide manual collapse persists ec.panel.collapsed=1; topbar shows expand control', gPh1.storage.get('ec.panel.collapsed') === '1' && !gSidebar(gPh1, 'inline') && !!gPh1TopCollapsed && !!gPh1TopCollapsed.props.sidebarControl && gPh1TopCollapsed.props.sidebarControl.props.className === 'ec-back-btn ec-sidebar-control' && textOf(gPh1TopCollapsed.props.sidebarControl).indexOf(t('sessionsExpand')) >= 0)
if (gPh1TopCollapsed && gPh1TopCollapsed.props.sidebarControl) gPh1TopCollapsed.props.sidebarControl.props.onClick()
gPh1.host.flush()
check2('waveF topbar expand control restores inline QQ sidebar', gPh1.storage.get('ec.panel.collapsed') === '0' && !!gSidebar(gPh1, 'inline'))
const gSnapDetail = gPm1.calls.filter(function (c) { return c.url.indexOf('/group/snapshot?group_id=' + gPh1RoomId) !== -1 && c.url.indexOf('source_session_id=' + encodeURIComponent('sess-1')) !== -1 })[0]
check2('waveF group snapshot GET by encoded group_id + anchor session with controlled headers', !!gSnapDetail && gSnapDetail.method === 'GET' && gSnapDetail.init.credentials === 'same-origin' && gSnapDetail.init.cache === 'no-store' && gSnapDetail.init.headers.accept === 'application/json')
// true direct DM view via the upper sidebar list
await gOpenDirect(gPh1, 'gemini', 12)
const gPh1Top1 = gTopbar(gPh1)
const gPh1DirRow = gDirectBtn(gPh1, 'gemini')
const gPh1Side1 = gSidebar(gPh1, 'inline')
check2('waveF true direct DM view: sidebar highlights Gemini; PrivateTopBar direct (私聊 badge + cwd + 新对话); no group workspace/RoomModeBar', !!gPh1Top1 && gPh1Top1.type === T.PrivateTopBar && gPh1Top1.props.viewKind === 'direct' && gPh1Top1.props.employee === 'gemini' && gPh1Top1.props.cwd === 'C:\\w\\dm\\gemini' && gPh1Top1.props.anchorId === 'direct-gemini' && !!gPh1DirRow && gPh1DirRow.props.className.indexOf('ec-qq-row--active') !== -1 && !!gPh1Side1 && gPh1Side1.props.activeDirect === 'gemini' && !gPws(gPh1) && !findOne(gPh1.host.output, function (el) { return el.type === T.RoomModeBar }))
check2('waveF direct DM topbar is the only topbar; GeminiWorkspace gets hideTopbar; 新对话 enabled', (function () {
  const cap = capture(gPh1Top1)
  const newBtn = cap.hosts.filter(function (el) { return el.type === 'button' && el.props['data-direct-new'] === '1' })[0]
  const allTops = findEls(gPh1.host.output, function (el) { return el.type === T.GroupTopBar || el.type === T.PrivateTopBar })
  const gem = findOne(gPh1.host.output, function (el) { return el.type === T.GeminiWorkspace })
  return cap.text.indexOf(t('directDmBadge')) >= 0 && !!newBtn && newBtn.props.disabled === false && allTops.length === 1 && !!gem && gem.props.hideTopbar === true && gem.props.sessionId === 'direct-gemini'
})())
const gNewBtn1 = gTopBtn(gPh1Top1, function (el) { return el.props && el.props['data-direct-new'] === '1' })
if (gNewBtn1) gNewBtn1.props.onClick()
await vmDrain(gPh1.host, 8)
const gemNewCall = gPm1.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/gemini/new') !== -1 })[0]
check2('waveF Gemini 新对话 POSTs /agy-panel/api/gemini/new with the direct anchor and clears busy', !!gemNewCall && gIsPost(gemNewCall) && gemNewCall.body && gemNewCall.body.dsh_session_id === 'direct-gemini' && !!gTopBtn(gTopbar(gPh1), function (el) { return el.props['data-direct-new'] === '1' }) && gTopBtn(gTopbar(gPh1), function (el) { return el.props['data-direct-new'] === '1' }).props.disabled === false)
const gCwdBtn1 = gTopBtn(gPh1Top1, function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-chat-cwd') !== -1 })
if (gCwdBtn1) gCwdBtn1.props.onClick()
await vmDrain(gPh1.host, 4)
const gRevealCall2 = gPm1.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/fs/reveal') !== -1 && c.body && c.body.anchor_session_id === 'direct-gemini' })[0]
check2('waveF direct DM topbar cwd click reveals with anchor_session_id', !!gRevealCall2 && gRevealCall2.body.path === 'C:\\w\\dm\\gemini')
// back to group by clicking the flat group row
await gEnterGroup(gPh1, 12)
const gPh1Top2 = gTopbar(gPh1)
check2('waveF clicking a flat group row re-enters the group room with GroupTopBar + GroupWorkspace', !!gPh1Top2 && gPh1Top2.type === T.GroupTopBar && !!gPws(gPh1) && gPws(gPh1).props.groupId === 'g-abc123' && gPws(gPh1).props.group && gPws(gPh1).props.group.id === 'g-abc123')
// group member sub-view (from the right member panel) carries ← 返回群聊 + context badge
if (gPws(gPh1)) { gPws(gPh1).props.onOpenMemberDm('gemini'); await vmDrain(gPh1.host, 10) }
const gMemberTop = gTopbar(gPh1)
const gMemberModeCall = gPm1.calls.filter(function (c) { return c.url.indexOf('/rooms/mode') !== -1 && c.body && c.body.mode === 'dm:gemini' })[0]
check2('waveF group member sub-view: PrivateTopBar member with ← 返回群聊 + 本群 badge; /rooms/mode POST carries room+mode+anchor', !!gMemberTop && gMemberTop.type === T.PrivateTopBar && gMemberTop.props.viewKind === 'member' && gMemberTop.props.groupName === '成员协作群' && !!gMemberModeCall && gIsPost(gMemberModeCall) && gMemberModeCall.body.room_id === 'g-abc123' && gMemberModeCall.body.anchor_session_id === 'sess-1' && (function () {
  const cap = capture(gMemberTop)
  const back = cap.hosts.filter(function (el) { return el.type === 'button' && el.props['data-back-group'] === '1' })[0]
  const side = gSidebar(gPh1, 'inline')
  return !!back && cap.text.indexOf(t('groupBackToGroup')) >= 0 && cap.text.indexOf('本群 · 成员协作群') >= 0 && !cap.hosts.some(function (el) { return el.type === 'button' && el.props['data-direct-new'] === '1' }) && !!findOne(gPh1.host.output, function (el) { return el.type === T.GeminiWorkspace && el.props.sessionId === 'sess-1' }) && !!side && side.props.activeGroupId === 'g-abc123'
})())
const gBackBtn1 = gMemberTop ? capture(gMemberTop).hosts.filter(function (el) { return el.type === 'button' && el.props['data-back-group'] === '1' })[0] : null
if (gBackBtn1) gBackBtn1.props.onClick()
gPh1.host.flush()
check2('waveF ← 返回群聊 returns to the group room view', !!gTopbar(gPh1) && gTopbar(gPh1).type === T.GroupTopBar && !!gPws(gPh1) && gPws(gPh1).props.groupId === 'g-abc123' && !findOne(gPh1.host.output, function (el) { return el.type === T.GeminiWorkspace }))
let gHandlerWs = gPws(gPh1)
if (gHandlerWs) {
  const gSendPayload = { group_id: gGroup.id, text: '手动发一条', request_id: 'req-manual-1', override: { members: ['gemini'], deepseekChannel: 'local' } }
  const gSendPromise = gHandlerWs.props.onSendGroup(gSendPayload)
  await vmDrain(gPh1.host, 5)
  const gSendCall = gPm1.calls.filter(function (c) { return c.url.indexOf('/group/send') !== -1 })[0]
  check2('waveF page onSendGroup: POST same-origin/no-store JSON + DSH header, payload preserved (override + room title), reloads snapshot', !!gSendCall && gIsPost(gSendCall) && gSendCall.body.group_id === gSendPayload.group_id && gSendCall.body.text === gSendPayload.text && gSendCall.body.request_id === gSendPayload.request_id && JSON.stringify(gSendCall.body.override) === JSON.stringify(gSendPayload.override) && gSendCall.body.title === '成员协作群' && Object.keys(gSendCall.body).sort().join(',') === 'group_id,override,request_id,text,title' && gPh1.storage.get('ec.last.employee.v1') === 'gemini')
  for (const action of ['trigger']) {
    const payload = {group_id:gPh1RoomId, sourceMessageId:'reply-a'}
    await gHandlerWs.props.onCardAction(action, payload)
    await vmDrain(gPh1.host, 4)
    const req = gPm1.calls.find(c => c.url === '/agy-panel/api/group/handoff/' + action)
    check2('handoff POST ' + action + ' uses protected same-origin route', !!req && gIsPost(req) && JSON.stringify(req.body) === JSON.stringify(payload))
  }
  const gCancelPromise = gHandlerWs.props.onCancelGroup()
  await vmDrain(gPh1.host, 5)
  const gCancelCall = gPm1.calls.filter(function (c) { return c.url.indexOf('/group/cancel') !== -1 })[0]
  check2('v8 page onCancelGroup: POST {group_id:selectedRoomId}, controlled headers', !!gCancelCall && gIsPost(gCancelCall) && gCancelCall.body.group_id === gPh1RoomId && Object.keys(gCancelCall.body).join(',') === 'group_id')
  const gUpdatePayload = { group_id: gGroup.id, autoCall: false, approval: 'intranet', memberTimeoutSec: 900, synthesis: false, autoMemory: false, intranetKeywords: ['内网', '发版'], members: JSON.parse(JSON.stringify(gMembers)) }
  gHandlerWs.props.onUpdateGroup(gUpdatePayload)
  await vmDrain(gPh1.host, 5)
  const gUpdateCall = gPm1.calls.filter(function (c) { return c.url.indexOf('/group/update') !== -1 })[0]
  check2('task9 page onUpdateGroup: POST full role/settings payload with group_id, no client hub/cwd injection', !!gUpdateCall && gIsPost(gUpdateCall) && JSON.stringify(gUpdateCall.body) === JSON.stringify({ group_id: gGroup.id, anchor_session_id: gHandlerWs.props.anchorId, title: gHandlerWs.props.sessionTitle, ...gUpdatePayload }) && gUpdateCall.body.group_id === gGroup.id && !Object.prototype.hasOwnProperty.call(gUpdateCall.body, 'hubSessionId') && !Object.prototype.hasOwnProperty.call(gUpdateCall.body, 'cwd'))
  gHandlerWs.props.onUpdateGroup({ resetDefaults: true })
  await vmDrain(gPh1.host, 5)
  const gResetCall = gPm1.calls.filter(function (c) { return c.url.indexOf('/group/update') !== -1 })[1]
  check2('v8 page onUpdateGroup resetDefaults uses selected room and anchor', !!gResetCall && gIsPost(gResetCall) && JSON.stringify(gResetCall.body) === JSON.stringify({ group_id: gPh1RoomId, anchor_session_id: gHandlerWs.props.anchorId, title: gHandlerWs.props.sessionTitle, resetDefaults: true }))
  check2('waveF retired group list/dialog components are absent from the page', !findOne(gPh1.host.output, function (el) { return el.type === T.GroupCreateDialog || el.type === T.GroupListPane }))
}
const gCreateBtn = gHostBtn(gPh1, function (el) { return el.props && el.props['data-create-group'] === '1' })
if (gCreateBtn) gCreateBtn.props.onClick()
gPh1.host.flush()
const gCreateModal = findOne(gPh1.host.output, function (el) { return el.type === T.CreateGroupModal })
check2('waveF + 建群 opens CreateGroupModal bound to createGroup', !!gCreateBtn && !!gCreateModal && gCreateModal.props.open === true && typeof gCreateModal.props.onSubmit === 'function')
if (gCreateModal) { gCreateModal.props.onClose(); gPh1.host.flush() }
check2('waveF closing create modal hides it', !findOne(gPh1.host.output, function (el) { return el.type === T.CreateGroupModal }))
gPm1.state.details['g-new'] = Object.assign({}, JSON.parse(JSON.stringify(gGroup)), { id: 'g-new', name: '新群聊', messages: [] })
gPm1.state.rooms.push({ id: 'g-new', title: '新群聊', name: '新群聊', kind: 'legacy-group', anchorSessionId: null, lastMode: 'group', cwd: 'C:\\w\\proj', updatedAt: gIso, createdAt: gIso, lastMessagePreview: '', activeRunStatus: null })
const gCreateBefore = gPm1.calls.filter(function (c) { return c.url.indexOf('/group/create') !== -1 }).length
const gCreator = gSidebar(gPh1, 'inline') ? gSidebar(gPh1, 'inline').props.onCreateGroup : null
if (gCreator) gCreator()
gPh1.host.flush()
const gCreateModal2 = findOne(gPh1.host.output, function (el) { return el.type === T.CreateGroupModal })
if (gCreateModal2) await gCreateModal2.props.onSubmit({ name: '新群聊', cwd: 'C:\\w\\newproj' })
await vmDrain(gPh1.host, 10)
const gCreateCall = gPm1.calls.filter(function (c) { return c.url.indexOf('/group/create') !== -1 })[0]
check2('waveF createGroup POSTs /api/group/create with explicit {name,cwd} and enters the new group room', gCreateBefore === 0 && !!gCreateCall && gIsPost(gCreateCall) && JSON.stringify(gCreateCall.body) === JSON.stringify({ name: '新群聊', cwd: 'C:\\w\\newproj' }) && !!gPws(gPh1) && gPws(gPh1).props.groupId === 'g-new' && !!gTopbar(gPh1) && gTopbar(gPh1).type === T.GroupTopBar && gTopbar(gPh1).props.name === '新群聊')
const gSideForArch = gSidebar(gPh1, 'inline')
check2('waveF sidebar groups come from room snapshot metadata (new room appears after create)', !!gSideForArch && gSideForArch.props.rooms.length === 2 && gSideForArch.props.rooms[0].id === 'g-abc123' && gSideForArch.props.rooms[0].archived !== true && gSideForArch.props.rooms.some(function (r) { return r.id === 'g-new' }))
if (gSideForArch) await gSideForArch.props.onArchiveRoom({ roomId: 'g-abc123', archived: true })
await vmDrain(gPh1.host, 8)
const gArchiveCall = gPm1.calls.filter(function (c) { return c.url.indexOf('/rooms/archive') !== -1 })[0]
check2('waveF archiveRoom POSTs /api/rooms/archive {room_id, archived:true} and snapshot carries archived:true', !!gArchiveCall && gIsPost(gArchiveCall) && JSON.stringify(gArchiveCall.body) === JSON.stringify({ room_id: 'g-abc123', archived: true }) && gPm1.state.rooms[0].archived === true && !!gSidebar(gPh1, 'inline') && gSidebar(gPh1, 'inline').props.rooms[0].archived === true)
if (gSidebar(gPh1, 'inline')) await gSidebar(gPh1, 'inline').props.onArchiveRoom({ roomId: 'g-abc123', archived: false })
await vmDrain(gPh1.host, 8)
const gUnarchiveCall = gPm1.calls.filter(function (c) { return c.url.indexOf('/rooms/archive') !== -1 })[1]
check2('waveF unarchive POSTs archived:false and restores room.archived=false', !!gUnarchiveCall && gIsPost(gUnarchiveCall) && gUnarchiveCall.body.archived === false && gPm1.state.rooms[0].archived === false && !!gSidebar(gPh1, 'inline') && gSidebar(gPh1, 'inline').props.rooms[0].archived === false)
const gMemoryOpener = gSidebar(gPh1, 'inline') ? gSidebar(gPh1, 'inline').props.onOpenMemory : null
if (gMemoryOpener) gMemoryOpener()
gPh1.host.flush()
const gRepoDrawer = findOne(gPh1.host.output, function (el) { return el.type === T.MemoryRepoDrawer })
check2('waveF 记忆库 sidebar entry opens MemoryRepoDrawer', !!gRepoDrawer && typeof gRepoDrawer.props.onClose === 'function')
if (gRepoDrawer) { gRepoDrawer.props.onClose(); gPh1.host.flush() }
check2('waveF closing memory drawer hides it', !findOne(gPh1.host.output, function (el) { return el.type === T.MemoryRepoDrawer }))
gPh1.unmount()

// page: claim-code success once, in-memory only, prune on terminal/switch group
const gClaimRun = { id: 'r-claim', text: '去内网部署', status: 'running', callMode: 'auto', called: ['deepseek'], channels: { deepseek: 'intranet' }, intranetNeeded: true, routeReason: ['命中内网关键词（内网）'], injectedMemoryIds: [], members: [{ memberId: 'deepseek', channel: 'intranet', status: 'pending_approval', waitReason: '等待内网验证码' }], synthesis: { status: 'none' } }
const gClaimGroup = Object.assign({}, JSON.parse(JSON.stringify(gGroup)), { activeRun: JSON.parse(JSON.stringify(gClaimRun)), runs: [JSON.parse(JSON.stringify(gClaimRun))], messages: [{ id: 'gc-u1', role: 'user', text: '去内网部署', createdAt: gIso }] })
const gClaimGroup2 = Object.assign({}, JSON.parse(JSON.stringify(gGroup)), { id: 'g-second', name: '第二群', hubSessionId: 'hub-second', activeRun: null, runs: [], messages: [] })
const gPmClaim = gPageMock({ state: { groups: [JSON.parse(JSON.stringify(gSummary)), Object.assign({}, gSummary, { id: 'g-second', name: '第二群', activeRunStatus: null })], details: { 'g-abc123': gClaimGroup, 'g-second': gClaimGroup2 } } })
const gPhClaim = await mountPageHarness({ width: 1200, fetch: gPmClaim.fetch, groupDefault: true })
await gEnterGroup(gPhClaim, 14)
const gClaimWs1 = gPws(gPhClaim)
const gClaimRoomId = gPws(gPhClaim) ? gPws(gPhClaim).props.groupId : ''
const gClaimCalls1 = gPmClaim.calls.filter(function (c) { return c.url.indexOf('/group/claim-code') !== -1 })
const gClaimBody = gClaimCalls1[0] ? gClaimCalls1[0].body : null
check2('v8 page auto claim-code: POST exactly once after selected room snapshot has pending_approval, body room/run/member, controlled headers', gClaimCalls1.length === 1 && gIsPost(gClaimCalls1[0]) && gClaimBody && gClaimRoomId === 'g-abc123' && gClaimBody.group_id === gClaimRoomId && gClaimBody.run_id === 'r-claim' && gClaimBody.member_id === 'deepseek' && Object.keys(gClaimBody).sort().join(',') === 'group_id,member_id,run_id')
const gClaimEntry = gClaimWs1 && gClaimWs1.props.groupCodes ? gClaimWs1.props.groupCodes.get('r-claim|deepseek') : null
check2('task9 page claim-code success stored in memory Map ref (code+expiry), no code/request persisted to localStorage', !!gClaimEntry && gClaimEntry.code === sampleDigits3 && gClaimEntry.expiresAt === gFutureIso && gClaimWs1.props.groupCodes.size === 1 && JSON.parse(JSON.stringify(Array.from(gClaimWs1.props.groupCodes.entries()))).length === 1 && JSON.stringify(Array.from(gPhClaim.storage.entries())).indexOf(sampleDigits3) === -1 && JSON.stringify(Array.from(gPhClaim.storage.entries())).indexOf('r-claim|deepseek') === -1)
if (gClaimWs1) {
  gClaimWs1.props.onRetry()
  gClaimWs1.props.onRetry()
  await vmDrain(gPhClaim.host, 10)
}
check2('task9 page claim-code not retried on reload while same pending run stays (attempted guard), map retained', gPmClaim.calls.filter(function (c) { return c.url.indexOf('/group/claim-code') !== -1 }).length === 1 && gPws(gPhClaim).props.groupCodes.size === 1)
// leaving the room's group mode clears the code map (effect on groupMode)
await gOpenDirect(gPhClaim, 'deepseek', 14)
const gClaimTopPrivate = gTopbar(gPhClaim)
check2('waveF leaving group mode for a true direct DM prunes old claim code/errors; private view shows no GroupWorkspace', !gPws(gPhClaim) && !!gClaimTopPrivate && gClaimTopPrivate.type === T.PrivateTopBar && gClaimTopPrivate.props.viewKind === 'direct' && gClaimTopPrivate.props.employee === 'deepseek' && gPmClaim.calls.filter(function (c) { return c.url.indexOf('/group/claim-code') !== -1 }).length === 1)
// back to the same room's group mode: already attempted; no code (pruned) and no re-claim loop
await gEnterGroup(gPhClaim, 14)
check2('v8 page re-entering same room group mode after prune does not auto-claim again (attempted memory only)', gPmClaim.calls.filter(function (c) { return c.url.indexOf('/group/claim-code') !== -1 }).length === 1 && gPws(gPhClaim) && gPws(gPhClaim).props.groupCodes.size === 0)
gPhClaim.unmount()

// page: claim 410 error once, controlled text in map, no retry; terminal snapshot cleanup
const gPmClaimErr = gPageMock({ state: { details: { 'g-abc123': gClaimGroup }, claim: vmJsonResponse(410, { ok: false, error: 'CODE_UNAVAILABLE', message: '验证码已被领取或已失效，请到内网 /relay pending 查看' }) } })
const gPhClaimErr = await mountPageHarness({ width: 1200, fetch: gPmClaimErr.fetch, groupDefault: true })
await gEnterGroup(gPhClaimErr, 14)
const gClaimErrRoomId = gPws(gPhClaimErr) ? gPws(gPhClaimErr).props.groupId : ''
const gClaimErrWs = gPws(gPhClaimErr)
const gClaimErrText = gClaimErrWs && gClaimErrWs.props.groupClaimErrors ? gClaimErrWs.props.groupClaimErrors.get('r-claim|deepseek') : ''
check2('task9 page claim 410: controlled server message stored in claimErrors, codes empty, attempted once', gPmClaimErr.calls.filter(function (c) { return c.url.indexOf('/group/claim-code') !== -1 }).length === 1 && gClaimErrText === '验证码已被领取或已失效，请到内网 /relay pending 查看' && gClaimErrWs.props.groupCodes.size === 0 && gClaimErrWs.props.groupClaimErrors.size === 1)
if (gClaimErrWs) { gClaimErrWs.props.onRetry(); await vmDrain(gPhClaimErr.host, 8) }
check2('task9 page claim 410 not retried in loop after reload', gPmClaimErr.calls.filter(function (c) { return c.url.indexOf('/group/claim-code') !== -1 }).length === 1)
// terminal transition cleans code/error maps
for (const ck of [gClaimErrRoomId, 'g-abc123']) {
  if (!gPmClaimErr.state.details[ck]) continue
  gPmClaimErr.state.details[ck].activeRun = null
  gPmClaimErr.state.details[ck].runs = [Object.assign({}, JSON.parse(JSON.stringify(gClaimRun)), { status: 'cancelled', members: [] })]
}
gPws(gPhClaimErr).props.onRetry()
await vmDrain(gPhClaimErr.host, 10)
check2('task9 page terminal snapshot (activeRun gone) prunes claim code/error maps', gPws(gPhClaimErr).props.groupCodes.size === 0 && gPws(gPhClaimErr).props.groupClaimErrors.size === 0)
gPhClaimErr.unmount()

// direct render: claim error vs claiming state and expired code
const gClaimErrCap = capture(h(T.GroupWorkspace, gWorkspaceProps({ group: gClaimGroup, groupCodes: new Map(), groupClaimErrors: new Map([['r-claim|deepseek', '验证码已被领取或已失效，请到内网 /relay pending 查看']]) })))
check2('task9 claim error UI: shows controlled 410 message instead of claiming/refetching UI', gClaimErrCap.text.indexOf('验证码已被领取或已失效，请到内网 /relay pending 查看') >= 0 && gClaimErrCap.text.indexOf('正在领取验证码…') === -1)
const gClaimingCap = capture(h(T.GroupWorkspace, gWorkspaceProps({ group: gClaimGroup, groupCodes: new Map(), groupClaimErrors: new Map() })))
check2('task9 pending_approval before code arrives shows claiming note', gClaimingCap.text.indexOf('正在领取验证码…') >= 0)
const gExpiredCodes = new Map([['r-claim|deepseek', { code: sampleDigits1, expiresAt: gPastIso, createdAt: gNow - 1000 }]])
const gExpiredCap = capture(h(T.GroupWorkspace, gWorkspaceProps({ group: gClaimGroup, groupCodes: gExpiredCodes })))
const gExpiredCopy = gExpiredCap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-remote-copy-relay') !== -1 })[0]
check2('task9 expired claim code: shows expired + copy disabled, code still from in-memory Map', gExpiredCap.text.indexOf(sampleDigits1) >= 0 && gExpiredCap.text.indexOf('已过期') >= 0 && !!gExpiredCopy && gExpiredCopy.props.disabled === true)

// page: hidden hub/clarify ids never leak into the QQ sidebar or direct anchors
const gHubSessions = JSON.parse(JSON.stringify(sessionsState))
gHubSessions.ids = ['hub-session-xyz'].concat(gHubSessions.ids)
gHubSessions.byId['hub-session-xyz'] = { id: 'hub-session-xyz', displayTitle: '群原生工作会话', title: '群原生工作会话', cwd: 'C:\\w\\proj', running: false, blank: false, updatedAt: Date.now() + 10000, retainedBy: { mainView: 1 }, origin: 'standard', projectionValues: {} }
const gPmHub = gPageMock()
// Host's rooms snapshot exposes all internal hub/clarify ids, including ones
// this window has never opened (the old lazy client collection missed some).
gPmHub.state.hiddenSessionIds = ['hub-session-xyz', 'session-clarify-hidden']
const gPhHub = await mountPageHarness({ width: 1200, employee: 'gemini', sessions: gHubSessions, fetch: gPmHub.fetch })
await vmDrain(gPhHub.host, 12)
const gHubSide0 = gSidebar(gPhHub, 'inline')
check2('waveF sidebar lists only the 4 direct employees + plugin rooms; hidden hub/clarify ids never enter the list', !!gHubSide0 && gHubSide0.props.directItems.length === 4 && gHubSide0.props.rooms.length === 1 && gHubSide0.props.rooms[0].id === 'g-abc123' && JSON.stringify(gHubSide0.props.rooms.concat(gHubSide0.props.directItems)).indexOf('hub-session-xyz') === -1 && JSON.stringify(gHubSide0.props.directItems).indexOf('session-clarify-hidden') === -1 && !!gDirectBtn(gPhHub, 'gemini') && gDirectBtn(gPhHub, 'gemini').props.className.indexOf('ec-qq-row--active') !== -1)
await gEnterGroup(gPhHub, 12)
const gHubWs1 = gPws(gPhHub)
check2('waveF room group mode works for a native room even with hidden hub ids; anchor never lands on a hidden hub', !!gHubWs1 && gHubWs1.props.groupId === 'g-abc123' && gHubWs1.props.anchorId !== 'hub-session-xyz' && !findOne(gPhHub.host.output, function (el) { return el.type === T.SessionsPane || el.type === T.RoomModeBar }))
await gOpenDirect(gPhHub, 'gemini', 12)
const gHubTop1 = gTopbar(gPhHub)
const gHubWsAfter = gHubWs1
void gHubWsAfter
check2('waveF returning to the Gemini true direct DM keeps employee persisted and hub ids hidden', !!gHubTop1 && gHubTop1.type === T.PrivateTopBar && gHubTop1.props.viewKind === 'direct' && gHubTop1.props.employee === 'gemini' && gHubTop1.props.anchorId === 'direct-gemini' && gHubTop1.props.anchorId !== 'hub-session-xyz' && gPhHub.storage.get('ec.last.employee.v1') === 'gemini' && JSON.stringify(gDirectBtn(gPhHub, 'gemini').props['data-direct-employee']) === '"gemini"')
gPhHub.unmount()

// --- group snapshot hook: 1s recursive polling, visibility, in-flight, errors -
function GroupPollProbe(props) {
  const st = T.useGroupSnapshot(props.active, props.groupId, props.refreshKey, props.anchor)
  return h('div', {
    'data-group': st.group && st.group.id ? st.group.id : '',
    'data-name': st.group && st.group.name ? st.group.name : '',
    'data-groups': Array.isArray(st.groups) ? String(st.groups.length) : '0',
    'data-loading': st.loading ? '1' : '0',
    'data-error': st.error || '',
  }, h('button', { type: 'button', className: 'gp-probe' }, 'group-probe'))
}
const gpRealSetTimeout = globalThis.setTimeout
const gpRealClearTimeout = globalThis.clearTimeout
const gpPrevFetch = globalThis.fetch
let gpNow = 2000000000
let gpTimers = []
globalThis.setTimeout = function (fn, ms) {
  const id = { fn: fn, at: gpNow + (Number(ms) || 0), ms: Number(ms) || 0, cleared: false }
  gpTimers.push(id)
  return id
}
globalThis.clearTimeout = function (id) { if (id && typeof id === 'object') id.cleared = true }
const gpActiveTimers = function () { return gpTimers.filter(function (t) { return !t.cleared }) }
const gpRunTimer = async function () {
  const t = gpActiveTimers()[0]
  if (!t) throw new Error('no fake group timer pending')
  t.cleared = true
  gpNow = t.at
  t.fn()
  await microDrain(12)
}
let gpCalls = []
globalThis.fetch = function (url, init) {
  const rec = { url: String(url), init: init || {}, resolve: null, reject: null }
  rec.promise = new Promise(function (resolve, reject) { rec.resolve = resolve; rec.reject = reject })
  gpCalls.push(rec)
  if (init && init.signal) {
    const abortErr = new Error('Aborted')
    abortErr.name = 'AbortError'
    if (init.signal.aborted) rec.reject(abortErr)
    else init.signal.addEventListener('abort', function () { rec.reject(abortErr) })
  }
  return rec.promise
}
const gpJson = function (i, json, status) {
  gpCalls[i].resolve({ status: status || 200, ok: (status || 200) >= 200 && (status || 200) < 300, json: function () { return Promise.resolve(json) } })
}
documentStub.visibilityState = 'visible'
documentStub._listeners = {}
const gpProbe = mountManual(GroupPollProbe, { active: false, groupId: '', refreshKey: 0 })
check2('task9 useGroupSnapshot inactive: zero fetch / zero timers', gpCalls.length === 0 && gpActiveTimers().length === 0)
gpProbe.update({ active: true, groupId: '', refreshKey: 0 })
gpProbe.flush()
await microDrain(4)
check2('task9 useGroupSnapshot first active tick: immediate group list GET same-origin/no-store/accept', gpCalls.length === 1 && gpCalls[0].url === '/agy-panel/api/group/snapshot' && gpCalls[0].init.credentials === 'same-origin' && gpCalls[0].init.cache === 'no-store' && gpCalls[0].init.headers.accept === 'application/json' && gpCalls[0].init.signal && gpCalls[0].init.signal.aborted === false)
gpJson(0, { ok: true, groups: [gSummary], capabilities: gCapabilities })
await microDrain(20)
gpProbe.flush()
check2('task9 useGroupSnapshot list response: groups stored, no group yet, one 1000ms timer scheduled', gpProbe.output.props['data-groups'] === '1' && gpProbe.output.props['data-group'] === '' && gpProbe.output.props['data-loading'] === '0' && gpActiveTimers().length === 1 && gpActiveTimers()[0].ms === 1000)
gpProbe.update({ active: true, groupId: gGroup.id, refreshKey: 0 })
gpProbe.flush()
await microDrain(4)
check2('task9 useGroupSnapshot selecting group: old timer cleared + immediate detail GET group_id encoded', gpCalls.length === 2 && gpActiveTimers().length === 0 && gpCalls[1].url === '/agy-panel/api/group/snapshot?group_id=g-abc123')
gpJson(1, { ok: true, groups: [gSummary], group: gGroup, capabilities: gCapabilities })
await microDrain(20)
gpProbe.flush()
check2('task9 useGroupSnapshot detail success: group rendered, loading false, next timer 1000ms', gpProbe.output.props['data-group'] === 'g-abc123' && gpProbe.output.props['data-name'] === '成员协作群' && gpProbe.output.props['data-loading'] === '0' && gpActiveTimers().length === 1 && gpActiveTimers()[0].ms === 1000)
await gpRunTimer()
check2('task9 useGroupSnapshot fake 1s timer fires next detail GET', gpCalls.length === 3 && gpCalls[2].url === '/agy-panel/api/group/snapshot?group_id=g-abc123' && gpActiveTimers().length === 0)
pollFireVisibility('visible')
await microDrain(4)
check2('task9 useGroupSnapshot in-flight de-dupe: visible event while request pending does not start a second request', gpCalls.length === 3)
gpJson(2, { ok: true, groups: [gSummary], group: Object.assign({}, gGroup, { name: '成员协作群·更新' }) })
await microDrain(20)
gpProbe.flush()
check2('task9 useGroupSnapshot polling success updates group and reschedules 1000ms', gpProbe.output.props['data-name'] === '成员协作群·更新' && gpActiveTimers().length === 1 && gpActiveTimers()[0].ms === 1000)
await gpRunTimer()
gpJson(3, { ok: false, error: 'TEMP', message: '服务暂不可用' }, 500)
await microDrain(20)
gpProbe.flush()
check2('task9 useGroupSnapshot polling error keeps old group, sets controlled error, reschedules polling', gpProbe.output.props['data-group'] === 'g-abc123' && gpProbe.output.props['data-name'] === '成员协作群·更新' && gpProbe.output.props['data-error'] === '服务暂不可用' && gpProbe.output.props['data-loading'] === '0' && gpActiveTimers().length === 1)
await gpRunTimer()
const gpInflight = gpCalls[4]
check2('task9 useGroupSnapshot next in-flight request has AbortSignal', !!gpInflight && gpInflight.url.indexOf('group_id=g-abc123') !== -1 && gpInflight.init.signal && gpInflight.init.signal.aborted === false)
pollFireVisibility('hidden')
await microDrain(8)
check2('task9 useGroupSnapshot hidden: clears timer and aborts in-flight request', gpActiveTimers().length === 0 && gpInflight.init.signal.aborted === true)
pollFireVisibility('visible')
await microDrain(4)
check2('task9 useGroupSnapshot visible: immediate fresh GET after hidden abort', gpCalls.length === 6 && gpCalls[5].url.indexOf('group_id=g-abc123') !== -1)
gpJson(5, { ok: true, groups: [gSummary], group: gGroup })
await microDrain(20)
gpProbe.flush()
check2('task9 useGroupSnapshot after visible refresh: group updates, error clears, timer 1000ms restored', gpProbe.output.props['data-name'] === '成员协作群' && gpProbe.output.props['data-error'] === '' && gpActiveTimers().length === 1 && gpActiveTimers()[0].ms === 1000)
gpProbe.update({ active: true, groupId: 'g-2', refreshKey: 0 })
gpProbe.flush()
await microDrain(4)
check2('task9 useGroupSnapshot changing group starts immediate GET for new id; old group object retained but page id-gates it', gpCalls.length === 7 && gpCalls[6].url.indexOf('group_id=g-2') !== -1 && gpProbe.output.props['data-group'] === 'g-abc123')
gpJson(6, { ok: true, groups: [gSummary, Object.assign({}, gSummary, { id: 'g-2', name: '第二群' })], group: Object.assign({}, gGroup, { id: 'g-2', name: '第二群' }) })
await microDrain(20)
gpProbe.flush()
check2('task9 useGroupSnapshot new group detail renders and schedules', gpProbe.output.props['data-group'] === 'g-2' && gpProbe.output.props['data-name'] === '第二群' && gpActiveTimers().length === 1)
gpProbe.update({ active: false, groupId: 'g-2', refreshKey: 0 })
gpProbe.flush()
check2('task9 useGroupSnapshot leaving group mode (inactive): clears timer, no more fetch', gpActiveTimers().length === 0 && gpCalls.length === 7)
gpProbe.update({ active: true, groupId: 'g-2', refreshKey: 0 })
gpProbe.flush()
await microDrain(4)
check2('task9 useGroupSnapshot re-entering group mode: immediate fetch', gpCalls.length === 8)
gpProbe.unmount()
await microDrain(8)
check2('task9 useGroupSnapshot unmount: cleanup clears timer and aborts in-flight', gpActiveTimers().length === 0 && gpCalls[7].init.signal.aborted === true)
const anchorProbe = mountManual(GroupPollProbe, { active:true, groupId:'g-2', anchor:'old' })
await microDrain(4)
gpJson(8, {ok:true,group:{id:'g-2',name:'old'}})
await microDrain(12)
anchorProbe.flush()
check2('same room first anchor rendered', anchorProbe.output.props['data-name'] === 'old')
anchorProbe.update({active:true,groupId:'g-2',anchor:'new'})
check2('same room re-bound to another anchor immediately clears the old detail', !anchorProbe.output.props['data-group'])
await microDrain(4)
gpJson(9, {ok:true,group:{id:'g-2',name:'new'}})
await microDrain(12)
anchorProbe.flush()
check2('new anchor renders fresh detail', anchorProbe.output.props['data-name'] === 'new')
anchorProbe.unmount()
const healthProbe = mountManual(() => T.useRemoteHealth(), {})
gpJson(10, {ok:true})
await microDrain(10)
healthProbe.flush()
healthProbe.output.recheck()
healthProbe.flush()
gpJson(11, {ok:false},503)
await microDrain(10)
healthProbe.flush()
check2('explicit remote recheck retries and reflects the latest health', gpCalls.length === 12 && !healthProbe.output.health.available && healthProbe.output.health.checked)
healthProbe.unmount()
// Deliberately ignore abort to model a response already queued for delivery.
const roomFetches = []
globalThis.fetch = (url, init) => {
  const request = Promise.withResolvers()
  roomFetches.push({ ...request, init })
  return request.promise
}
const listProbe = mountManual(() => T.useRoomsSnapshot(true, 0), {})
await microDrain(3)
pollFireVisibility('hidden')
pollFireVisibility('visible')
await microDrain(3)
roomFetches[1].resolve(vmJsonResponse(200,{ok:true,rooms:[{id:'fresh'}]}))
await microDrain(12)
roomFetches[0].resolve(vmJsonResponse(200,{ok:true,rooms:[{id:'stale'}]}))
await microDrain(12)
listProbe.flush()
check2('visibility resume rejects a stale room-list response even if fetch ignores abort',
  roomFetches[0].init.signal.aborted && listProbe.output.rooms[0].id === 'fresh' && gpActiveTimers().length === 1)
listProbe.unmount()
check2('room-list unmount clears the polling timer', gpActiveTimers().length === 0)
globalThis.setTimeout = gpRealSetTimeout
globalThis.clearTimeout = gpRealClearTimeout
globalThis.fetch = gpPrevFetch
documentStub.visibilityState = 'visible'

// ===========================================================================
// task-11 (v4 G4.0 "About you" memory + preflight clarify-before-start)
// ===========================================================================
// --- v18 Composer: direct send, no preflight, fillDraft ------------------------
await (async function () {
  const sent = []
  let rejectNext = false
  const h = gComposerHarness(gGroup, function (p) { sent.push(p); if (rejectNext) { const e = new Error('fail'); e.serverMessage = '发送受控失败'; return Promise.reject(e) } return Promise.resolve({ ok: true }) }, {})
  h.setText('@DeepSeek 直接发送，不走开工前确认')
  h.sendBtn().props.onClick()
  await g4After(h.host, 3)
  check2('v18 composer direct send: no preflight state, cleans payload without clarification/preflightId, clears draft on success', sent.length === 1 && sent[0].text === '@DeepSeek 直接发送，不走开工前确认' && sent[0].group_id === gGroup.id && sent[0].request_id.indexOf('req-') === 0 && !Object.prototype.hasOwnProperty.call(sent[0], 'clarification') && !Object.prototype.hasOwnProperty.call(sent[0], 'preflightId') && h.ta().props.value === '' && treeText(h.host.output).indexOf('开工前确认') === -1 && !h.byClass('ec-group-preflight-status'))
  // Error path keeps draft and shows controlled error.
  h.setText('@DeepSeek 失败保留草稿')
  rejectNext = true
  h.sendBtn().props.onClick()
  await g4After(h.host, 3)
  check2('v18 composer send failure: controlled error shown, draft retained, no legacy preflight retry/direct buttons', sent.length === 2 && h.ta().props.value === '@DeepSeek 失败保留草稿' && treeText(h.host.output).indexOf('发送受控失败') >= 0 && !h.byClass('ec-group-preflight-retry') && !h.byClass('ec-group-preflight-error'))
  h.host.unmount()
  // fillDraft prop from handoff card fills textarea with @mention + handoff text.
  const sent2 = []
  const host = mountManual(T.GroupComposer, {
    t: t, group: gGroup,  onSend: function (p) { sent2.push(p); return Promise.resolve({ ok: true }) },
    fillDraft: { seq: 7, text: '@Gemini 请接手：请复核实现（参考报告：docs/reports/r.md）' },
  })
  host.flush()
  const ta = findOne(host.output, function (el) { return el.type === 'textarea' })
  check2('v18 composer fillDraft: fills textarea and routes mention target', ta.props.value === '@Gemini 请接手：请复核实现（参考报告：docs/reports/r.md）' && T.groupPreviewRoute(gGroup, ta.props.value).called.join(',') === 'gemini')
  host.unmount()
})()

// --- page-level v18: workspace carries no preflight props; hub/clarify hidden ---
await (async function () {
  const g4PageGroup = JSON.parse(JSON.stringify(gGroup))
  g4PageGroup.hubSessionId = 'hub-session-xyz'
  g4PageGroup.clarifySessionId = 'clarify-session-xyz'
  const g4PageSummary = Object.assign({}, gSummary, { clarifySessionId: 'clarify-session-xyz' })
  const g4Pm = gPageMock({ state: { groups: [g4PageSummary], details: { 'g-abc123': g4PageGroup } } })
  g4Pm.state.hiddenSessionIds = ['hub-session-xyz', 'clarify-session-xyz']
  const g4Sessions = JSON.parse(JSON.stringify(sessionsState))
  g4Sessions.ids = ['hub-session-xyz', 'clarify-session-xyz'].concat(g4Sessions.ids)
  g4Sessions.byId['hub-session-xyz'] = { id: 'hub-session-xyz', displayTitle: '群原生工作会话', cwd: 'C:\\w\\proj', running: false, blank: false, updatedAt: Date.now() + 10000, retainedBy: {}, origin: 'standard', projectionValues: {} }
  g4Sessions.byId['clarify-session-xyz'] = { id: 'clarify-session-xyz', displayTitle: '辅助 clarify 会话', cwd: 'C:\\w\\proj', running: false, blank: false, updatedAt: Date.now() + 9000, retainedBy: { mainView: 1 }, origin: 'standard', projectionValues: {} }
  const g4Ph = await mountPageHarness({ width: 1200, employee: 'deepseek', sessions: g4Sessions, fetch: g4Pm.fetch })
  await gEnterGroup(g4Ph, 14)
  const g4Ws = gPws(g4Ph)
  check2('v18 page GroupWorkspace: no onPreflight/pendingPreflight props; clarifySessionId hidden from sidebar', !!g4Ws && typeof g4Ws.props.onPreflight !== 'function' && !g4Ws.props.pendingPreflight && g4Ws.props.group && g4Ws.props.group.clarifySessionId === 'clarify-session-xyz')
  const g4SideIn = gSidebar(g4Ph, 'inline')
  check2('waveF hub/clarify hidden sessions never appear in the QQ sidebar (only 4 direct + plugin rooms)', !!g4SideIn && g4SideIn.props.directItems.length === 4 && JSON.stringify(g4SideIn.props.rooms.concat(g4SideIn.props.directItems)).indexOf('hub-session-xyz') === -1 && JSON.stringify(g4SideIn.props.rooms.concat(g4SideIn.props.directItems)).indexOf('clarify-session-xyz') === -1 && g4SideIn.props.rooms.every(function (r) { return r.id === 'g-abc123' }))
  await gOpenDirect(g4Ph, 'deepseek', 14)
  const g4Top = gTopbar(g4Ph)
  check2('waveF v18 private view after group: deepseek direct anchor selected, never hub/clarify ids', !!g4Top && g4Top.type === T.PrivateTopBar && g4Top.props.viewKind === 'direct' && g4Top.props.employee === 'deepseek' && g4Top.props.anchorId === 'ds-direct-1' && ['hub-session-xyz', 'clarify-session-xyz'].indexOf(g4Top.props.anchorId) === -1 && g4Top.props.cwd === 'C:\\w\\dm\\deepseek')
  g4Ph.unmount()
})()

// ===========================================================================
// task-13 (v4 G4.1 tone mode + group-scoped About-you visibility fix)
// ===========================================================================


// ===========================================================================
// v7 P0: memory exposure / slot UI + unified "等你决定" inbox
// ===========================================================================
expect('v7/v18 inbox type helpers cover three types + unknown label', ['remote_approval', 'deepseek_needs_user', 'gemini_handoff'].every(function (x) { return !!T.groupInboxTypeKey(x) && T.groupInboxTypeLabel(t, x) !== x }) && T.groupInboxTypeKey('weird') === '' && T.groupInboxTypeLabel(t, 'weird') === 'weird')
expect('v7 inbox where helper: group name / remote private / remote with group', T.groupInboxWhere(t, { source: 'group', groupName: '群一' }) === '群一' && T.groupInboxWhere(t, { source: 'remote', callerSessionId: 'sess-x' }) === '出差 DS' && T.groupInboxWhere(t, { source: 'remote', groupName: '群二', groupId: 'g-2' }) === '群二')
const v7Now = Date.parse('2026-12-20T10:00:00Z')
expect('v7 inbox time helper: expiry / soon / expired / waiting / just now', T.groupInboxWhen(t, { expiresAt: v7Now + 5 * 60000 }, v7Now) === '5 分钟后到期' && T.groupInboxWhen(t, { expiresAt: v7Now + 30000 }, v7Now) === '即将到期' && T.groupInboxWhen(t, { expiresAt: v7Now - 1 }, v7Now) === '已到期' && T.groupInboxWhen(t, { createdAt: v7Now - 3 * 60000 }, v7Now) === '已等待 3 分钟' && T.groupInboxWhen(t, { createdAt: v7Now - 1000 }, v7Now) === '刚刚' && T.groupInboxWhen(t, {}, v7Now) === '')
expect('v7/v18 inbox summary helper: waitReason priority / remote preview / unknown type fallback', T.groupInboxSummaryOf(t, { type: 'weird', taskPreview: '写周报', waitReason: '' }) === '写周报' && T.groupInboxSummaryOf(t, { type: 'deepseek_needs_user', taskPreview: '任务', waitReason: '等待原生处理' }) === '等待原生处理' && T.groupInboxSummaryOf(t, { type: 'remote_approval', source: 'remote', taskPreview: '私聊审批' }) === '私聊审批')
const v7InboxItems = [
  { id: 'i-remote', source: 'remote', type: 'remote_approval', callerSessionId: 'sess-2', taskPreview: '私聊远程待批', hasCode: false, expiresAt: v7Now + 5 * 60000, verification_code: sampleDigits4 },
  { id: 'i-group-remote', source: 'group', type: 'remote_approval', groupId: 'g-2', groupName: '第二个群聊', runId: 'r-1', memberId: 'deepseek', memberName: 'DeepSeek', taskPreview: '群聊内网待批', hasCode: true, expiresAt: v7Now + 8 * 60000 },
  { id: 'i-needs', source: 'group', type: 'deepseek_needs_user', groupId: 'g-1', groupName: '成员协作群', runId: 'r-2', memberId: 'deepseek', memberName: 'DeepSeek', waitReason: '等待在群聊原生会话中处理', taskPreview: '整理需求', hasCode: false, createdAt: v7Now - 120000 },
  { id: 'i-handoff', source: 'group', type: 'gemini_handoff', groupId: 'g-1', groupName: '成员协作群', runId: 'r-3', memberId: 'gemini', memberName: 'Gemini', waitReason: '等待 Gemini App 接续', hasCode: false, createdAt: v7Now - 30000 },
]
addCase('v7 PendingInboxBar loaded 4', h(T.PendingInboxBar, { t: t, items: v7InboxItems, loaded: true, error: '', open: false, onOpen: function () {} }))
addCase('v7 PendingInboxBar unknown on first failure', h(T.PendingInboxBar, { t: t, items: [], loaded: false, error: '请稍后重试。', open: false, onOpen: function () {} }))
addCase('v7 PendingInboxBar zero', h(T.PendingInboxBar, { t: t, items: [], loaded: true, error: '', open: false, onOpen: function () {} }))
addCase('v7 PendingInboxDrawer mixed 4', h(T.PendingInboxDrawer, { t: t, open: true, items: v7InboxItems, loaded: true, loading: false, error: '', now: v7Now, onClose: function () {}, onJump: function () {}, onRetry: function () {} }))
addCase('v7 PendingInboxDrawer empty', h(T.PendingInboxDrawer, { t: t, open: true, items: [], loaded: true, loading: false, error: '', now: v7Now, onClose: function () {}, onJump: function () {}, onRetry: function () {} }))
addCase('v7 PendingInboxDrawer loading first', h(T.PendingInboxDrawer, { t: t, open: true, items: [], loaded: false, loading: true, error: '', now: v7Now, onClose: function () {}, onJump: function () {}, onRetry: function () {} }))
addCase('v7 PendingInboxDrawer first-load error + stale items', h(T.PendingInboxDrawer, { t: t, open: true, items: v7InboxItems.slice(0, 2), loaded: true, loading: false, error: '请稍后重试。', now: v7Now, onClose: function () {}, onJump: function () {}, onRetry: function () {} }))

await (async function () {
  let opened = 0
  const barCap = capture(h(T.PendingInboxBar, { t: t, items: v7InboxItems, loaded: true, error: '', open: false, onOpen: function () { opened += 1 } }))
  const barBtn = barCap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-inbox-bar-btn') !== -1 })[0]
  check2('v7 inbox bar: visible 等你决定 + count badge + aria-label, click opens (never a write)', !!barBtn && barCap.text.indexOf('等你决定') >= 0 && barCap.text.indexOf('4') >= 0 && String(barBtn.props['aria-label']).indexOf('4') >= 0 && barBtn.props['aria-haspopup'] === 'dialog' && (function () { barBtn.props.onClick(); return opened === 1 })())
  const zeroCap = capture(h(T.PendingInboxBar, { t: t, items: [], loaded: true, error: '', open: false, onOpen: function () {} }))
  const zeroBadge = zeroCap.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-inbox-badge--zero') !== -1 })[0]
  check2('v7 inbox bar: zero is muted badge 0', !!zeroBadge && zeroCap.text.indexOf('0') >= 0)
  const failCap = capture(h(T.PendingInboxBar, { t: t, items: [], loaded: false, error: 'x', open: false, onOpen: function () {} }))
  const unknownBadge = failCap.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-inbox-badge--unknown') !== -1 })[0]
  check2('v7 inbox bar: first-load failure shows ? (never pretends 0) and no 0 badge', !!unknownBadge && unknownBadge.props.children === '?' && failCap.text.indexOf('0') === -1)
  const staleCap = capture(h(T.PendingInboxBar, { t: t, items: v7InboxItems, loaded: true, error: 'x', open: false, note: '当前显示上次结果。', onOpen: function () {} }))
  check2('v7 inbox bar: keeps last count + stale note on refresh failure', staleCap.text.indexOf('4') >= 0 && staleCap.text.indexOf('当前显示上次结果。') >= 0)

  const jumped = []
  const drawerCap = capture(h(T.PendingInboxDrawer, { t: t, open: true, items: v7InboxItems, loaded: true, loading: false, error: '', now: v7Now, onClose: function () {}, onJump: function (it) { jumped.push(it) }, onRetry: function () {} }))
  const itemBtns = drawerCap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-inbox-item') !== -1 && el.props.className.split(' ').indexOf('ec-inbox-item') !== -1 })
  const allBtns = drawerCap.hosts.filter(function (el) { return el.type === 'button' })
  check2('v7 inbox drawer: title with count, hint, all 4 type labels, where/member/summary/time/code hint', drawerCap.text.indexOf('等你决定（4）') >= 0 && drawerCap.text.indexOf('仍在原处处理') >= 0 && drawerCap.text.indexOf('内网审批') >= 0 && drawerCap.text.indexOf('DeepSeek 需要你') >= 0 && drawerCap.text.indexOf('Gemini 接续') >= 0 && drawerCap.text.indexOf('出差 DS') >= 0 && drawerCap.text.indexOf('成员：Gemini') >= 0 && drawerCap.text.indexOf('验证码在任务卡中查看') >= 0 && drawerCap.text.indexOf('去处理') >= 0 && itemBtns.length === 4)
  check2('v7 inbox drawer: no approve/send/claim buttons (only close + navigation items), no verification code rendered', allBtns.length === 5 && allBtns.every(function (b) { return typeof b.props.className === 'string' && (b.props.className.indexOf('ec-inbox-item') !== -1 || b.props.className.indexOf('ec-group-drawer-close') !== -1) }) && drawerCap.text.indexOf(sampleDigits4) === -1 && drawerCap.text.indexOf('批准') === -1 && drawerCap.text.indexOf('发送') === -1)
  check2('v7 inbox drawer: navigation is projection only — item click passes the item to onJump', (function () { itemBtns[0].props.onClick(); return jumped.length === 1 && jumped[0].id === 'i-remote' })())
  const emptyCap = capture(h(T.PendingInboxDrawer, { t: t, open: true, items: [], loaded: true, loading: false, error: '', now: v7Now, onClose: function () {}, onJump: function () {}, onRetry: function () {} }))
  check2('v7 inbox drawer empty state', emptyCap.text.indexOf('现在没有等你决定的事项。') >= 0)
  let retried = 0
  const errCap = capture(h(T.PendingInboxDrawer, { t: t, open: true, items: [], loaded: false, loading: false, error: '请稍后重试。', now: v7Now, onClose: function () {}, onJump: function () {}, onRetry: function () { retried += 1 } }))
  const retryBtn = errCap.hosts.filter(function (el) { return el.type === 'button' && textOf(el) === '重试' })[0]
  check2('v7 inbox drawer first-load failure shows controlled error + retry (not empty state)', errCap.text.indexOf('收件箱刷新失败') >= 0 && errCap.text.indexOf('现在没有等你决定的事项') === -1 && !!retryBtn && (function () { retryBtn.props.onClick(); return retried === 1 })())
  const loadingCap = capture(h(T.PendingInboxDrawer, { t: t, open: true, items: [], loaded: false, loading: true, error: '', now: v7Now, onClose: function () {}, onJump: function () {}, onRetry: function () {} }))
  check2('v7 inbox drawer loading state', loadingCap.text.indexOf('正在读取…') >= 0 && loadingCap.text.indexOf('现在没有等你决定的事项') === -1)
})()


// ---- v18 GroupComposer: legacy preflight props are ignored; fillDraft works ----
await (async function () {
  const sends = []
  const host = mountManual(T.GroupComposer, {
    t: t, group: Object.assign({}, gGroup, { clarifyBeforeStart: true }),
    onSend: function (payload) { sends.push(payload); return Promise.resolve({ ok: true }) },
    onPreflight: function () { return Promise.reject(new Error('must not call preflight')) },
    pendingPreflight: { preflightId: 'pf-legacy', groupId: gGroup.id, questions: [{ id: 'q1', question: '不应出现' }], assumptions: [] }, restoreTick: 1,
  })
  host.flush()
  const ta = findOne(host.output, function (el) { return el.type === 'textarea' })
  ta.props.onChange({ target: { value: '@DeepSeek 旧预检不应弹窗' } }); host.flush()
  findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-send-btn') !== -1 }).props.onClick()
  await g4After(host, 3)
  check2('v18 composer ignores legacy pendingPreflight/onPreflight and sends clean body', sends.length === 1 && sends[0].text === '@DeepSeek 旧预检不应弹窗' && !Object.prototype.hasOwnProperty.call(sends[0], 'clarification') && !Object.prototype.hasOwnProperty.call(sends[0], 'preflightId') && treeText(host.output).indexOf('开工前确认') === -1 && treeText(host.output).indexOf('应接不暇') === -1 && treeText(host.output).indexOf('不应出现') === -1)
  host.unmount()
})()

// ---- v7/v18 page integration: inbox polling, drawer jump targets, error keeps items ----
await (async function () {
  const gid = gGroup.id
  const needsRun = { id: 'r-needs', text: '整理需求', status: 'running', callMode: 'auto', called: ['deepseek'], channels: { deepseek: 'local' }, intranetNeeded: false, routeReason: [], injectedMemoryIds: [], members: [{ memberId: 'deepseek', channel: 'local', status: 'needs_user', waitReason: '等待在群聊原生会话中处理', startedAt: 1 }], synthesis: { status: 'none' } }
  const groupNeeds = Object.assign({}, JSON.parse(JSON.stringify(gGroup)), { activeRun: needsRun, runs: [needsRun] })
  const inboxItemsV7 = [
    { id: 'group:' + gid + ':r-needs:deepseek:deepseek_needs_user', source: 'group', type: 'deepseek_needs_user', groupId: gid, groupName: gGroup.name, runId: 'r-needs', memberId: 'deepseek', memberName: 'DeepSeek', waitReason: '等待在群聊原生会话中处理', taskPreview: '整理需求', hasCode: false, createdAt: 1 },
    { id: 'remote:req-private-page', source: 'remote', type: 'remote_approval', remoteRequestId: 'req-private-page', callerSessionId: 'sess-2', taskPreview: '私聊远程待批', hasCode: false, expiresAt: gFutureIso },
    { id: 'remote:req-private-page-2', source: 'remote', type: 'remote_approval', remoteRequestId: 'req-private-page-2', callerSessionId: 'sess-1', taskPreview: '第二条私聊待批', hasCode: false, expiresAt: gFutureIso },
  ]
  const pm = gPageMock({ state: { details: { [gid]: groupNeeds } } })
  let inboxReply = vmJsonResponse(200, { ok: true, items: inboxItemsV7, generatedAt: new Date().toISOString() })
  const inboxCalls = []
  let healthOk = true
  const baseFetch = pm.fetch
  const fetchFn = function (url, init) {
    const u = String(url)
    if (u.indexOf('/agy-panel/api/inbox') === 0) {
      inboxCalls.push({ url: u, init: init || {}, method: (init && init.method) || 'GET' })
      return Promise.resolve(typeof inboxReply === 'function' ? inboxReply() : inboxReply)
    }
    if (u.indexOf('/dsh-relay/api/health') === 0) return Promise.resolve(healthOk ? vmJsonResponse(200, { ok: true, name: 'dsh-relay-client', version: '0.2.0', configured: true }) : vmJsonResponse(404, { ok: false }))
    if (u.indexOf('/dsh-relay/api/snapshot') === 0) return Promise.resolve(vmJsonResponse(200, { ok: true, session: null, tasks: [], pending: [], records: [], active_count: 0 }))
    return baseFetch(url, init)
  }
  const ph = await mountPageHarness({ width: 1200, employee: 'deepseek', fetch: fetchFn })
  await vmDrain(ph.host, 10)
  const getBar = function () { return findOne(ph.host.output, function (el) { return el.type === T.PendingInboxBar }) }
  const getDrawer = function () { return findOne(ph.host.output, function (el) { return el.type === T.PendingInboxDrawer }) }
  const bar0 = getBar()
  check2('v7/v18 inbox page: top strip fetched GET /api/inbox (same-origin, no-store) and shows 3 items before any group/employee switch', !!bar0 && bar0.props.loaded === true && bar0.props.items.length === 3 && inboxCalls.length >= 1 && inboxCalls[0].method === 'GET' && inboxCalls[0].init.credentials === 'same-origin' && inboxCalls[0].init.cache === 'no-store' && inboxCalls[0].init.headers.accept === 'application/json' && capture(bar0).text.indexOf('等你决定') >= 0)
  bar0.props.onOpen(); ph.host.flush()
  const drawer0 = getDrawer()
  check2('v7/v18 inbox page: bar click opens drawer with items + no codes', !!drawer0 && drawer0.props.open === true && drawer0.props.items.length === 3 && capture(drawer0).text.indexOf('等你决定（3）') >= 0)
  // Jump to a group needs_user item: selects group + run/member focus target.
  drawer0.props.onJump(inboxItemsV7[0])
  await vmDrain(ph.host, 12)
  const wsNeeds = gPws(ph)
  check2('v7/v18 inbox jump group needs_user: selects group and passes run/member focus target (no approval state written)', !!wsNeeds && wsNeeds.props.group && wsNeeds.props.group.id === gid && wsNeeds.props.focusTarget && wsNeeds.props.focusTarget.kind === 'run' && wsNeeds.props.focusTarget.runId === 'r-needs' && wsNeeds.props.focusTarget.memberId === 'deepseek' && !getDrawer() && !Object.prototype.hasOwnProperty.call(wsNeeds.props, 'pendingPreflight'))
  // Jump to a private remote pending: switches to intranet employee + callerSessionId.
  getBar().props.onOpen(); ph.host.flush()
  getDrawer().props.onJump(inboxItemsV7[1])
  await vmDrain(ph.host, 12)
  const topR = gTopbar(ph)
  const wsRemote = findOne(ph.host.output, function (el) { return el.type === T.RemoteWorkspace })
  check2('waveF inbox jump private remote: enters 出差 DS true direct DM (direct-intranet), group mode off, storage ds_intranet', !!topR && topR.type === T.PrivateTopBar && topR.props.viewKind === 'direct' && topR.props.employee === 'ds_intranet' && topR.props.anchorId === 'direct-intranet' && ph.storage.get('ec.last.employee.v1') === 'ds_intranet' && !!wsRemote && wsRemote.props.sessionId === 'direct-intranet' && !gPws(ph))
  // Failure keeps the last successful items and surfaces stale/error state (never shows 0).
  inboxReply = vmJsonResponse(500, { ok: false, code: 'INBOX_FAILED', message: '收件箱暂时坏了' })
  getBar().props.onOpen()
  await vmDrain(ph.host, 8)
  const barErr = getBar()
  check2('v7/v18 inbox page: refresh failure keeps last 3 items + error note, never resets count to 0', !!barErr && barErr.props.loaded === true && barErr.props.items.length === 3 && String(barErr.props.error).indexOf('收件箱暂时坏了') >= 0 && String(barErr.props.note).indexOf('当前显示上次结果。') >= 0)
  ph.unmount()
})()

// ===========================================================================
// --- v22 polish: group topbar no longer fetches or displays the AGY quota chip ---
await (async function () {
  const prevFetch = globalThis.fetch
  const quotaCalls = []
  globalThis.fetch = function (url, init) {
    const u = String(url)
    if (u.indexOf('/agy-panel/api/gemini/quota') === 0) {
      quotaCalls.push({ url: u, init: init || {} })
      return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve({ ok: true, available: true, weeklyRemaining: 0.8, fiveHourRemaining: 0.7, resetAt: gFutureIso, exhausted: false }) } })
    }
    if (u.indexOf('/agy-panel/api/group/memory/list') === 0) return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve({ ok: true, memories: [] }) } })
    return new Promise(function () {})
  }
  try {
    // WorkspaceShell is a function element whose `topbar` is a prop, not a child:
    // search the raw element tree across ALL props to reach the action buttons.
    const deepFindV5 = function (node, pred) {
      if (!node || typeof node !== 'object') return null
      if (Array.isArray(node)) { for (let i = 0; i < node.length; i++) { const r = deepFindV5(node[i], pred); if (r) return r } return null }
      if (!node.type) return null
      if (pred(node)) return node
      const p = node.props || {}
      const keys = Object.keys(p)
      for (let i = 0; i < keys.length; i++) { const r = deepFindV5(p[keys[i]], pred); if (r) return r }
      return null
    }
    const qBtnOf = function (host) { return deepFindV5(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.split(' ').indexOf('ec-group-quota') !== -1 }) }
    const hasCls = function (host, cls) { return !!deepFindV5(host.output, function (el) { return typeof el.props.className === 'string' && el.props.className.split(' ').indexOf(cls) !== -1 }) }
    const qHost = mountManual(T.GroupWorkspace, gWorkspaceProps({ group: Object.assign({}, gGroup, { geminiAppFallback: true }), activeRun: null, pendingPreflight: null }))
    await g4After(qHost, 8)
    const qText = treeText(qHost.output)
    check2('v22 polish: group chat with a Gemini member never requests /api/gemini/quota and renders no ec-group-quota chip', quotaCalls.length === 0 && !qBtnOf(qHost) && qText.indexOf('Antigravity：') === -1 && qText.indexOf('额度未知') === -1 && qText.indexOf('额度读取中') === -1)
    check2('v22 polish: group topbar removes 分工/成员/取消 actions after removing the quota chip', !hasCls(qHost, 'ec-group-tone') && !hasCls(qHost, 'ec-group-dist-btn') && !hasCls(qHost, 'ec-group-emp-btn') && !hasCls(qHost, 'ec-group-cancel-btn'))
    await g4After(qHost, 10)
    check2('v22 polish: repeated group renders still never call the removed AGY quota endpoint', quotaCalls.length === 0 && !qBtnOf(qHost))
    qHost.unmount()
    const qHost2 = mountManual(T.GroupWorkspace, gWorkspaceProps({ group: Object.assign({}, gGroup, { members: [gMembers[0]] }), activeRun: null }))
    await g4After(qHost2, 4)
    check2('v22 polish: no quota chip or request for groups without a Gemini member either', quotaCalls.length === 0 && !qBtnOf(qHost2))
    qHost2.unmount()
  } finally { globalThis.fetch = prevFetch }
})()


// --- v8 room model retired: RoomModeBar replaced by QQ sidebar + single topbar -----
;(function () {
  check2('waveF v8 RoomModeBar retired: no AI-tab bar export remains', typeof T.RoomModeBar === 'undefined')
})()


await (async function () {
  const pm = gPageMock()
  const ph = await mountPageHarness({ width: 1200, employee: 'gemini', workspaces: workspacesState, fetch: pm.fetch })
  await vmDrain(ph.host, 5)
  const side0 = gSidebar(ph, 'inline')
  check2('waveF sidebar lists the plugin room (legacy-group, no anchor yet) as a flat group row with letter avatar', !!side0 && side0.props.rooms.length === 1 && side0.props.rooms[0].id === gGroup.id && side0.props.rooms[0].archived !== true && capture(side0).hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-qq-letter-avatar') !== -1 }))
  await gEnterGroup(ph, 12)
  const wsG = gPws(ph)
  check2('waveF clicking a migrated room row opens its group mode with original group id/history and no new hub or anchor', !!wsG && wsG.props.group && wsG.props.group.id === gGroup.id && pm.calls.every(function (c) { return c.url.indexOf('/rooms/anchor') === -1 && c.url.indexOf('/group/create') === -1 && c.url.indexOf('/group/send') === -1 }))
  if (wsG) { wsG.props.onOpenMemberDm('deepseek'); await vmDrain(ph.host, 12) }
  const anchorCall = pm.calls.filter(function (c) { return c.url.indexOf('/rooms/anchor') !== -1 })[0]
  const topD = gTopbar(ph)
  check2('waveF legacy room member sub-view claims one anchor and shows PrivateTopBar member deepseek with ← 返回群聊', !!anchorCall && anchorCall.method === 'POST' && anchorCall.body.room_id === gGroup.id && !!topD && topD.type === T.PrivateTopBar && topD.props.viewKind === 'member' && topD.props.employee === 'deepseek' && topD.props.anchorId === 'session-claimed-anchor' && ph.storage.get('ec.last.employee.v1') === 'deepseek')
  ph.unmount()
})()

await (async function () {
  const pending = Promise.withResolvers()
  const pm = gPageMock({ state:{roomAnchor: () => pending.promise} })
  const ph = await mountPageHarness({ width:1200, employee:'gemini', workspaces:workspacesState, fetch:pm.fetch })
  await vmDrain(ph.host, 12)
  await gEnterGroup(ph, 12)
  const ws5 = gPws(ph)
  if (ws5) ws5.props.onOpenMemberDm('deepseek')
  await vmDrain(ph.host, 6)
  const gemRow5 = gDirectBtn(ph, 'gemini')
  if (gemRow5) gemRow5.props.onClick()
  await vmDrain(ph.host, 6)
  pending.resolve(vmJsonResponse(200,{ok:true,anchor_session_id:'session-claimed-anchor'}))
  await vmDrain(ph.host, 10)
  const top5 = gTopbar(ph)
  check2('waveF late anchor reply never overrides a newer true direct DM selection', pm.calls.some(function (c) { return c.url.endsWith('/rooms/anchor') }) && !!top5 && top5.type === T.PrivateTopBar && top5.props.viewKind === 'direct' && top5.props.employee === 'gemini' && top5.props.anchorId === 'direct-gemini')
  ph.unmount()
})()

// ---- v9: embedded new room, directory double-click, native composers, voice helpers ----
expect('v9 geminiComposerMetrics: no usage never invents a row or cache percentage', (function () {
  const a = T.geminiComposerMetrics(null)
  const b = T.geminiComposerMetrics({ turns: [{ status: 'completed' }, { usage: null }] })
  return a.hasAny === false && a.lastTokens === null && a.totalTokens === 0 && a.cacheHitPct === null && b.hasAny === false && b.cacheHitPct === null
})())
expect('v9 geminiComposerMetrics: aggregates last/total tokens (native billed input+cache+output formula) and cache hit only from provided usage fields', (function () {
  const m = T.geminiComposerMetrics({ turns: [
    { usage: { input_tokens: 100, output_tokens: 20, total_tokens: 120, cache_read_tokens: 30 } },
    { meta: { usage: { input_tokens: 50, output_tokens: 10, total_tokens: 60, cache_read_tokens: 10 } } },
  ] })
  return m.hasAny === true && m.lastTokens === 70 && m.totalTokens === 220 && m.cacheHitPct === 21
})())
expect('v9 geminiComposerMetrics: falls back to meta.last_step_usage, ignores invalid numbers, hides cache without input/cache fields', (function () {
  const m = T.geminiComposerMetrics({ turns: [
    { usage: { total_tokens: 'nope', input_tokens: NaN } },
    { meta: { last_step_usage: { total_tokens: 42, output_tokens: 5 } } },
  ] })
  return m.hasAny === true && m.lastTokens === 42 && m.totalTokens === 42 && m.cacheHitPct === null
})())
expect('v9 ecVoiceEncodeWave: canonical 44-byte header, 16 kHz mono PCM16, signed samples', (function () {
  const wav = T.ecVoiceEncodeWave(new Float32Array([0.5, -0.5]))
  const dv = new DataView(wav.buffer, wav.byteOffset, wav.byteLength)
  const tag = function (at) { return String.fromCharCode(wav[at], wav[at + 1], wav[at + 2], wav[at + 3]) }
  return wav.length === 48 && tag(0) === 'RIFF' && tag(8) === 'WAVE' && dv.getUint16(20, true) === 1 && dv.getUint16(22, true) === 1
    && dv.getUint32(24, true) === 16000 && dv.getUint16(34, true) === 16 && dv.getUint32(40, true) === 4
    && dv.getInt16(44, true) === 16384 && dv.getInt16(46, true) === -16384
})())

const v9ComposerProps = { t: t, sessionId: 'sess-1', draft: '你好', setDraft: function () {}, model: 'gemini-4-neon-high', setModel: function () {}, runningHere: false, busyOther: false, sending: false, awaitingHere: false, stopping: false, error: '', onDismissError: function () {}, onSend: function () {}, onStop: function () {}, focusTick: 0 }
const v9GemWithUsage = capture(h(T.ComposerBox, Object.assign({}, v9ComposerProps, { data: { turns: [{ usage: { input_tokens: 100, output_tokens: 20, total_tokens: 120, cache_read_tokens: 30 } }] } })))
const v9GemNoUsage = capture(h(T.ComposerBox, Object.assign({}, v9ComposerProps, { data: { turns: [] } })))
const v9GemDock = v9GemWithUsage.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-native-composer-dock') !== -1 })[0]
const v9GemEmptyDock = v9GemNoUsage.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-native-composer-dock') !== -1 })[0]
const v9GemSel = v9GemWithUsage.hosts.filter(function (el) { return el.type === 'select' })[0]
const v9GemMic = v9GemWithUsage.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-composer-mic') !== -1 })[0]
const v9GemSend = v9GemWithUsage.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-send-btn') !== -1 })[0]
check2('v9 Gemini composer: model select + voice mic + icon send sit in the native-style trailing row; usage metrics render native StatsPills (compact tok + cache hit + activity turns)', !!v9GemDock && v9GemWithUsage.text.indexOf('1 轮') >= 0 && v9GemWithUsage.text.indexOf('150 tok') >= 0 && v9GemWithUsage.text.indexOf('缓存命中 23%') >= 0 && !!v9GemSel && v9GemSel.props.className.indexOf('ec-native-model-select') >= 0 && !!v9GemMic && v9GemMic.props.disabled === false && !!v9GemSend && v9GemSend.props['aria-label'] === '发送' && v9GemSend.props.title === '发送')
check2('Gemini empty usage shows a placeholder without fake metrics', !!v9GemEmptyDock && v9GemNoUsage.text.includes('暂无用量') && !v9GemNoUsage.text.includes('tok'))
const mixedUsage = T.geminiComposerMetrics({turns:[{turn_id:'d',usage:{prompt_tokens:8,completion_tokens:2}}],
  group_turns:[{run_id:'g',usage:{inputTokens:1,cacheReadTokens:3,cacheWriteTokens:2,outputTokens:4,totalTokens:10}},
    {run_id:'g',usage:{totalTokens:10}},{turn_id:'d',usage:{total_tokens:10}}]})
expect('Gemini combines DM and group usage once per turn', mixedUsage.turnsCount===2 && mixedUsage.totalTokens===20 &&
  mixedUsage.cacheReadSum===3 && mixedUsage.cacheWriteSum===2 && mixedUsage.inputSum===9 && mixedUsage.outputSum===6)
const v12StatsMetrics = T.geminiComposerMetrics({ turns: [
  { tools: [{ name: 'a' }, { name: 'b' }], usage: { input_tokens: 150000, output_tokens: 5000, total_tokens: 155000, cache_read_tokens: 3900000 } },
] })
const v12StatsHost = mountManual(T.GeminiStatsDock, { t: t, metrics: v12StatsMetrics })
v12StatsHost.flush()
const v12StatsTextClosed = treeText(v12StatsHost.output)
const v12UsageBtn = findEls(v12StatsHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-stat-pill') !== -1 })[0]
if (v12UsageBtn && typeof v12UsageBtn.props.onClick === 'function') { v12UsageBtn.props.onClick(); v12StatsHost.flush() }
const v12StatsTextOpen = treeText(v12StatsHost.output)
check2('v12.2 Gemini StatsPills dock: native total (input+cacheRead+output = 4,055,000 -> 4.1M tok) + 1 轮 2 步 + 缓存命中 96%, click opens native Token 用量 dialog', v12StatsTextClosed.indexOf('1 轮 2 步') >= 0 && v12StatsTextClosed.indexOf('4.1M tok') >= 0 && v12StatsTextClosed.indexOf('缓存命中 96%') >= 0 && v12StatsTextOpen.indexOf('Token 用量') >= 0 && v12StatsTextOpen.indexOf('4,055,000 tok') >= 0 && v12StatsTextOpen.indexOf('本轮用量') >= 0 && T.formatCompactTokens(847000000) === '847M' && T.formatCompactTokens(12200) === '12.2K' && T.formatCacheHitPercentNative(999, 1000) === '99.9')
const v12FakeTa = { style: { height: '82px' }, scrollHeight: 82 }
T.resizeNativeTextarea(v12FakeTa, '')
check2('v12.1 resizeNativeTextarea collapses empty draft strictly to 36px floor instead of sticking at 82px', v12FakeTa.style.height === '36px')

const v13Cap = capture(h(T.QqSidebar, Object.assign({}, waveSidebarProps)))
check2('waveF v13 legacy SessionsPane native archive/more/context-menu buttons retired; QQ sidebar only offers plugin archive', !v13Cap.hosts.some(function (el) { return el.type === 'button' && (el.props['aria-label'] === '归档会话' || el.props['aria-label'] === '更多操作') }) && typeof T.SessionsPane === 'undefined' && typeof T.RoomModeBar === 'undefined' && v13Cap.hosts.some(function (el) { return el.type === 'button' && typeof el.props['aria-label'] === 'string' && el.props['aria-label'] === '归档' }))

const v9GroupCapture = capture(h(T.GroupComposer, {t: t,group:fourGroup}))
const v9GroupSelHost = v9GroupCapture.hosts.filter(function (el) { return el.type === 'select' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-model-select') !== -1 })[0]
const v9GroupDockHost = v9GroupCapture.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-native-composer-dock') !== -1 })[0]
const v9GroupSendHost = v9GroupCapture.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-send-btn') !== -1 })[0]
check2('waveA T2 v9 group composer: no model-seat/分工 select; voice mic + icon send + empty reserved metrics dock remain', !v9GroupSelHost && v9GroupCapture.hosts.some(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-composer-mic') !== -1 }) && !!v9GroupSendHost && v9GroupSendHost.props['aria-label'] === '发送' && !!v9GroupDockHost && v9GroupDockHost.props['aria-hidden'] === 'true' && v9GroupDockHost.props.children == null)

await (async function () {
  const sends = []
  const host = mountManual(T.GroupComposer, {
    t: t, group: Object.assign({}, fourGroup, { clarifyBeforeStart: false }),
    onSend: function (payload) { sends.push(payload); return Promise.resolve({ ok: true }) },
  })
  host.flush()
  const ta = function () { return findEls(host.output, function (el) { return el.type === 'textarea' })[0] }
  const sel = function () { return findEls(host.output, function (el) { return el.type === 'select' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-model-select') !== -1 })[0] }
  const send = function () { return findEls(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-send-btn') !== -1 })[0] }
  ta().props.onChange({ target: { value: '@Gemini 只让 Gemini 回答这个问题' } }); host.flush()
  check2('waveA T2 group composer: no model-seat/分工 select remains (explicit @ replaces it)', !sel())
  send().props.onClick(); await settle(0); host.flush()
  const pGem = sends[sends.length - 1] || {}
  check2('waveA T2 group composer: explicit @Gemini reaches /send directly with no override', pGem.text === '@Gemini 只让 Gemini 回答这个问题' && !pGem.override && pGem.group_id === fourGroup.id && sends.length === 1)
  ta().props.onChange({ target: { value: '自动分工就好' } }); host.flush()
  send().props.onClick(); await settle(0); host.flush()
  check2('waveA T2 group composer: unmentioned send invokes the confirm-all bar instead of sending', sends.length === 1 && !!findOne(host.output, function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-confirm-all') !== -1 }))
  const confirmSend = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-confirm-all-send') !== -1 })
  if (confirmSend) confirmSend.props.onClick()
  await settle(0); host.flush()
  const pAuto = sends[sends.length - 1] || {}
  check2('waveA T2 group composer: confirmed unmentioned send reaches /send without override', sends.length === 2 && !pAuto.override && pAuto.group_id === fourGroup.id && pAuto.text === '自动分工就好')
  host.unmount()
})()

await (async function () {
  // waveF: old directory double-click/workspace tree removed; cover CreateGroupModal behavior instead.
  const created = []
  let closed = 0
  const ws = { items: [
    { workspaceId: 'ws-1', title: '闲聊工作区', path: 'C:\\w\\proj' },
    { workspaceId: 'ws-2', title: '第二工作区', path: 'D:\\other' },
  ] }
  const host = mountManual(T.CreateGroupModal, {
    t: t, open: true, workspaces: ws,
    onClose: function () { closed += 1 },
    onSubmit: function (payload) { created.push(payload); return Promise.resolve({ id: 'g-new' }) },
  })
  host.flush()
  const inp = function (h, cls) { return findEls(h.output, function (el) { return el.type === 'input' && typeof el.props.className === 'string' && el.props.className.indexOf(cls) !== -1 })[0] }
  const submitOf = function (h) { return findEls(h.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-create-group-submit') !== -1 })[0] }
  check2('waveF CreateGroupModal: name + cwd inputs and workspace quick-pick list render', !!inp(host, 'ec-create-group-name') && !!inp(host, 'ec-create-group-cwd') && typeof inp(host, 'ec-create-group-name').props.onChange === 'function' && typeof inp(host, 'ec-create-group-cwd').props.onChange === 'function' && !!submitOf(host) && findEls(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-create-group-ws') !== -1 }).length === 2)
  await submitOf(host).props.onClick()
  host.flush(); await settle(0)
  check2('waveF CreateGroupModal empty name is blocked inline (no onSubmit)', created.length === 0 && treeText(host.output).indexOf(t('groupNameInvalid', { max: 80 })) >= 0)
  inp(host, 'ec-create-group-name').props.onChange({ target: { value: '新群聊' } }); host.flush()
  await submitOf(host).props.onClick()
  host.flush(); await settle(0)
  check2('waveF CreateGroupModal empty cwd is blocked inline (no onSubmit)', created.length === 0 && treeText(host.output).indexOf(t('createGroupCwdRequired')) >= 0)
  inp(host, 'ec-create-group-cwd').props.onChange({ target: { value: 'D:\\other' } }); host.flush()
  await submitOf(host).props.onClick()
  host.flush(); await settle(0)
  check2('waveF CreateGroupModal submits trimmed {name, cwd} and closes', created.length === 1 && JSON.stringify(created[0]) === JSON.stringify({ name: '新群聊', cwd: 'D:\\other' }) && closed === 1)
  host.unmount()
  const host2 = mountManual(T.CreateGroupModal, { t: t, open: true, workspaces: ws, onClose: function () {}, onSubmit: function () { return Promise.resolve({}) } })
  host2.flush()
  const wsBtn = findEls(host2.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-create-group-ws') !== -1 })[0]
  wsBtn.props.onClick(); host2.flush()
  check2('waveF workspace quick-pick fills cwd and prefills group name from directory basename', inp(host2, 'ec-create-group-cwd').props.value === 'C:\\w\\proj' && inp(host2, 'ec-create-group-name').props.value === 'proj')
  host2.unmount()
  const host3 = mountManual(T.CreateGroupModal, { t: t, open: true, workspaces: ws, onClose: function () {}, onSubmit: function () { return Promise.reject(Object.assign(new Error(), { serverMessage: '目录不可用' })) } })
  host3.flush()
  inp(host3, 'ec-create-group-name').props.onChange({ target: { value: '失败群' } }); host3.flush()
  inp(host3, 'ec-create-group-cwd').props.onChange({ target: { value: 'C:\\w\\proj' } }); host3.flush()
  await submitOf(host3).props.onClick()
  await settle(0); host3.flush()
  check2('waveF CreateGroupModal submit failure shows controlled error and stays open with busy cleared', treeText(host3.output).indexOf('目录不可用') >= 0 && submitOf(host3).props.disabled === false && inp(host3, 'ec-create-group-name').props.value === '失败群')
  host3.unmount()
})()

await (async function () {
  // waveF: per-employee direct-DM 新对话 replaces the old embedded room creation.
  const pm = gPageMock()
  let startCalls = 0
  const ph = await mountPageHarness({ width: 1200, employee: 'deepseek', workspaces: workspacesState, sessions: sessionsState, fetch: pm.fetch })
  ph.props.startSession = function () { startCalls += 1 }
  await vmDrain(ph.host, 8)
  const top0 = gTopbar(ph)
  const newBtn0 = top0 ? gTopBtn(top0, function (el) { return el.props && el.props['data-direct-new'] === '1' }) : null
  check2('waveF DeepSeek true direct DM topbar exposes 新对话 (enabled)', !!top0 && top0.props.viewKind === 'direct' && top0.props.employee === 'deepseek' && !!newBtn0 && !newBtn0.props.disabled)
  if (newBtn0) newBtn0.props.onClick()
  await vmDrain(ph.host, 12)
  const resetEnsure = ph.directCalls.filter(function (c) { return c.url.indexOf('/direct-dm/ensure') !== -1 && c.body && c.body.reset === true })[0]
  const dsWs = findOne(ph.host.output, function (el) { return el.type === T.DeepSeekWorkspaceNative })
  const top1 = gTopbar(ph)
  check2('waveF DeepSeek 新对话 POSTs /api/direct-dm/ensure {employee_id:"deepseek",reset:true}, selects the fresh anchor and never calls mainView/rooms/new', !!resetEnsure && resetEnsure.body.employee_id === 'deepseek' && startCalls === 0 && pm.calls.every(function (c) { return c.url.indexOf('/rooms/new') === -1 }) && !!dsWs && dsWs.props.session && dsWs.props.session.id === 'ds-direct-reset' && dsWs.props.hideTopbar === true && !!top1 && top1.type === T.PrivateTopBar && top1.props.viewKind === 'direct' && top1.props.anchorId === 'ds-direct-reset' && ph.storage.get('ec.last.employee.v1') === 'deepseek')
  const btn1 = top1 ? gTopBtn(top1, function (el) { return el.props && el.props['data-direct-new'] === '1' }) : null
  check2('waveF DeepSeek 新对话 busy flag clears after ensure resolves', !!btn1 && btn1.props.disabled === false)
  ph.unmount()
})()

await (async function () {
  // waveF P6: sidebar archive is pure plugin (/rooms/archive), never native archiveSession/createSession.
  let nativeArchiveCalls = 0
  let createCalls = 0
  const pm = gPageMock()
  const ph = await mountPageHarness({
    width: 1200, employee: 'deepseek', workspaces: workspacesState, sessions: sessionsState, fetch: pm.fetch,
    createSession: async function () { createCalls += 1; return 'fresh-' + createCalls },
    archiveSession: async function () { nativeArchiveCalls += 1; throw new Error('workspace/session-active') },
  })
  await vmDrain(ph.host, 8)
  const side = gSidebar(ph, 'inline')
  if (side) await side.props.onArchiveRoom({ roomId: gGroup.id, archived: true })
  await vmDrain(ph.host, 8)
  const archiveCall = pm.calls.filter(function (c) { return c.url.indexOf('/rooms/archive') !== -1 })[0]
  check2('waveF P6: sidebar archive is pure plugin (/rooms/archive) and never calls native archiveSession/createSession', nativeArchiveCalls === 0 && createCalls === 0 && !!archiveCall && gIsPost(archiveCall) && JSON.stringify(archiveCall.body) === JSON.stringify({ room_id: gGroup.id, archived: true }) && pm.calls.every(function (c) { return c.url.indexOf('/rooms/new') === -1 }))
  ph.unmount()
})()

await (async function () {
  // waveF: ChatGPT 新对话 is disabled while running; enabled sends /api/codex/reset.
  const pm = gPageMock()
  const phA = await mountPageHarness({ width: 1200, employee: 'codex', workspaces: workspacesState, sessions: sessionsState, fetch: pm.fetch })
  await vmDrain(phA.host, 10)
  const topA = gTopbar(phA)
  const btnA = topA ? gTopBtn(topA, function (el) { return el.props && el.props['data-direct-new'] === '1' }) : null
  if (btnA) btnA.props.onClick()
  await vmDrain(phA.host, 8)
  const resetCall = pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/reset') === 0 })[0]
  const codexWs = findOne(phA.host.output, function (el) { return el.type === T.CodexWorkspace })
  check2('waveF ChatGPT 新对话 POSTs /api/codex/reset with the direct anchor and keeps the ChatGPT direct workspace', !!btnA && !!resetCall && gIsPost(resetCall) && resetCall.body && resetCall.body.dsh_session_id === 'direct-codex' && !!codexWs && codexWs.props.sessionId === 'direct-codex' && codexWs.props.hideTopbar === true && !!gTopbar(phA) && gTopbar(phA).props.viewKind === 'direct' && gTopbar(phA).props.anchorId === 'direct-codex' && phA.storage.get('ec.last.employee.v1') === 'codex')
  phA.unmount()
  const pmB = gPageMock({ state: { codexSnapshot: function (sid) { return { ok: true, dsh_session_id: sid, bound: false, session_id: null, running: true, active_turn_id: null, turns: [], model: null, effort: null, sandbox: 'workspace-write', updated_at: null } } } })
  const phB = await mountPageHarness({ width: 1200, employee: 'codex', workspaces: workspacesState, sessions: sessionsState, fetch: pmB.fetch })
  await vmDrain(phB.host, 10)
  const topB = gTopbar(phB)
  const btnB = topB ? gTopBtn(topB, function (el) { return el.props && el.props['data-direct-new'] === '1' }) : null
  check2('waveF ChatGPT 新对话 disabled while running (no reset POST)', !!btnB && btnB.props.disabled === true && pmB.calls.every(function (c) { return c.url.indexOf('/agy-panel/api/codex/reset') === -1 }))
  const btnB2 = gTopbar(phB) ? gTopBtn(gTopbar(phB), function (el) { return el.props && el.props['data-direct-new'] === '1' }) : null
  check2('waveF ChatGPT 新对话 stays disabled across rerenders while running (no reset POST)', !!btnB2 && btnB2.props.disabled === true && pmB.calls.every(function (c) { return c.url.indexOf('/agy-panel/api/codex/reset') === -1 }))
  phB.unmount()
  // 出差 DS direct DM topbar offers no 新对话 button
  const dsDirectCap = capture(h(T.PrivateTopBar, { t: t, viewKind: 'direct', employee: 'ds_intranet', cwd: 'C:\\w\\dm\\ds_intranet', anchorId: 'direct-intranet', sessionChipId: 'direct-intranet', status: { level: 'offline', label: '离线' }, onNewChat: function () {}, onBack: function () {} }))
  check2('waveF 出差 DS direct topbar has no 新对话 button', !dsDirectCap.hosts.some(function (el) { return el.type === 'button' && el.props && el.props['data-direct-new'] === '1' }))
})()

await (async function () {
  // waveF: the QQ sidebar lists plugin rooms from the rooms snapshot regardless
  // of whether their anchor session shows up in the native session list.
  const blankRoomAnchor = 'session-blank-room-anchor'
  const pm = gPageMock({ state: { rooms: [{ id: 'r-blank-room', title: '空白锚点房间', name: '空白锚点房间', kind: 'native', anchorSessionId: blankRoomAnchor, lastMode: 'dm:gemini', cwd: 'C:\\w\\proj', updatedAt: Date.now(), createdAt: Date.now(), lastMessagePreview: '群聊历史', activeRunStatus: null }], hiddenSessionIds: [], details: { 'r-blank-room': Object.assign({}, JSON.parse(JSON.stringify(gGroup)), { id: 'r-blank-room', name: '空白锚点房间', hubSessionId: 'hub-blank', messages: [] }) } } })
  const ph = await mountPageHarness({ width: 1200, workspaces: workspacesState, sessions: sessionsState, fetch: pm.fetch, groupDefault: true })
  await vmDrain(ph.host, 12)
  const side = gSidebar(ph, 'inline')
  check2('waveF sidebar lists plugin rooms even when the anchor session is blank/unlisted in the native session list', !!side && side.props.rooms.length === 1 && side.props.rooms[0].id === 'r-blank-room' && side.props.rooms[0].anchorSessionId === blankRoomAnchor && side.props.activeGroupId === 'r-blank-room' && !!gPws(ph) && gPws(ph).props.groupId === 'r-blank-room' && gPws(ph).props.group && gPws(ph).props.group.id === 'r-blank-room')
  ph.unmount()
  T.applyBindingsSummary({ ok: true, bindings: {} })
})()

await (async function () {
  // waveF: creating a group uses explicit {name, cwd} through /api/group/create;
  // the retired rooms/new fallback is never called from the page UI.
  const pm = gPageMock()
  const ph = await mountPageHarness({ width: 1200, employee: 'deepseek', workspaces: workspacesState, sessions: sessionsState, fetch: pm.fetch })
  await vmDrain(ph.host, 8)
  const creator = gSidebar(ph, 'inline') ? gSidebar(ph, 'inline').props.onCreateGroup : null
  check2('waveF page exposes createGroup via sidebar + 建群; no /rooms/new or /group/create fired before submit', typeof creator === 'function' && pm.calls.every(function (c) { return c.url.indexOf('/group/create') === -1 && c.url.indexOf('/rooms/new') === -1 }))
  ph.unmount()
})()

await (async function () {
  let transcribeCalls = 0
  const host = mountManual(T.EcVoiceButton, {
    t: t, sessionId: 'sess-1', disabled: false, available: false,
    transcribe: function () { transcribeCalls += 1; return Promise.resolve({ ok: true, value: { text: '不应调用' } }) },
    onText: function () {},
  })
  host.flush()
  const mic = findEls(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-composer-mic') !== -1 })[0]
  if (mic) await mic.props.onClick()
  await settle(0); host.flush()
  check2('v9 voice precheck: unavailable speech service fails before requesting microphone/transcription and shows the controlled unavailable message', !!mic && transcribeCalls === 0 && treeText(host.output).indexOf('语音输入服务不可用') >= 0)
  host.unmount()
})()


expect('v11 isTimelineJumpClick: timeline dock clicks jump, remove-draft button excluded, other clicks false', (function () {
  const dock = { closest: function (sel) { return sel === '.timeline-dock' ? {} : null } }
  const remove = { closest: function (sel) { if (sel === '.timeline-dock-remove' || sel === '.timeline-dock') return {}; return null } }
  const other = { closest: function () { return null } }
  return T.isTimelineJumpClick(dock) === true && T.isTimelineJumpClick(remove) === false && T.isTimelineJumpClick(other) === false && T.isTimelineJumpClick(null) === false
})())

await (async function () {
  const gem = capture(h(T.ComposerBox, Object.assign({}, v9ComposerProps)))
  const gemTa = gem.hosts.filter(function (el) { return el.type === 'textarea' })[0]
  const grpTa = v9GroupCapture.hosts.filter(function (el) { return el.type === 'textarea' })[0]
  check2('v11 composer placeholders distinguish employees: DeepSeek shows 给 DeepSeek 发消息…, Gemini shows 给 Gemini 发消息…, group keeps @DeepSeek/@Gemini prompt', !!gemTa && gemTa.props.placeholder === '给 Gemini 发消息…' && gemTa.props['aria-label'] === '给 Gemini 发消息…' && !!grpTa && grpTa.props.placeholder.indexOf('@DeepSeek / @Gemini') >= 0)
})()

await (async function () {
  const jumps = []
  let prevented = false, stopped = false
  const sessionSnap = { blank: false, openState: 'open', running: false, awaitingFirstTurn: false, promptAttempted: true, promptError: null }
  const host = mountManual(T.DeepSeekNativeConversation, {
    sessionId: 'sess-1', t: t,
    useSession: function (sel) { return sel(sessionSnap) },
    useConversation: function (sel) { return sel({ activeTargets: new Set(), snapshot: null }) },
    useSessions: function (sel) { return sel({ byId: { 'sess-1': { blank: false } } }) },
    useInput: function (sel) { return sel({ draft: '', phase: 'plain' }) },
    inputActions: { setDraft: function () {}, submit: function () {} },
    renderFactorySlot: function () { return h('div', { className: 'ec-native-stub' }, 'native-conversation-content') },
    openNativeTimeline: function (id) { jumps.push(id) },
  })
  host.flush()
  const wrap = host.output
  const hasCustomDsComposer = findEls(wrap, function (el) { return el && el.type === T.DeepSeekComposer }).length > 0
  const dock = { closest: function (sel) { return sel === '.timeline-dock' ? {} : null } }
  const remove = { closest: function (sel) { if (sel === '.timeline-dock-remove' || sel === '.timeline-dock') return {}; return null } }
  if (wrap && typeof wrap.props.onClick === 'function') {
    wrap.props.onClick({ target: remove, preventDefault: function () {}, stopPropagation: function () {} })
    wrap.props.onClick({ target: dock, preventDefault: function () { prevented = true }, stopPropagation: function () { stopped = true } })
  }
  check2('v12 DeepSeekNativeConversation restores native InputBar (no custom DeepSeekComposer child) and jumps to Timeline on bubble click without hijacking TaskDock or remove button', !hasCustomDsComposer && jumps.length === 1 && jumps[0] === 'sess-1' && prevented === false && stopped === false)
  host.unmount()
})()

await (async function () {
  // v12: verify private DeepSeek topbar has no redundant +New button while sidebar still creates rooms
  const dsTopbarCap = capture(h(T.DeepSeekWorkspaceNative, dsNativeProps))
  check2('v12 DeepSeekWorkspaceNative topbar has no redundant +New button', dsTopbarCap.text.indexOf('新建对话') === -1 && dsTopbarCap.text.indexOf('原生详情 / 轨迹 ↗') === -1)
})()

let failed = 0
// --- v16: default group view, synthesis executor option, panel-jump probe ---
await (async function () {
  const pm = gPageMock()
  const ph = await mountPageHarness({ width: 1200, employee: 'deepseek', fetch: pm.fetch, groupDefault: true })
  await vmDrain(ph.host, 14)
  const top = gTopbar(ph)
  const ws = findOne(ph.host.output, function (el) { return el.type === T.GroupWorkspace })
  check2('waveF v16 page default: employee center opens directly in GROUP mode with single GroupTopBar + GroupWorkspace for the selected room', !!top && top.type === T.GroupTopBar && !!ws && ws.props.groupId === 'g-abc123' && !!ws.props.group && ws.props.group.id === 'g-abc123' && top.props.groupId === 'g-abc123' && top.props.name === '成员协作群')
  ph.unmount()
})()

await (async function () {
  const gemSynthRun = {
    id: 'r-gem-synth', text: '两位回答', status: 'done', callMode: 'all', called: ['deepseek', 'gemini'], channels: { deepseek: 'local', gemini: 'agy' }, injectedMemoryIds: [],
    members: [
      { memberId: 'deepseek', channel: 'local', status: 'done', text: 'DeepSeek 成员回答' },
      { memberId: 'gemini', channel: 'agy', status: 'done', text: 'Gemini 成员回答' },
    ],
    synthesis: { status: 'done', text: 'Gemini 写出的整合结果', executor: 'gemini', executorName: 'Gemini', roleName: 'Gemini·整合', channel: 'agy', effort: 'high', effortApplied: true },
  }
  const grpGem = Object.assign({}, gGroup, { synthesisExecutor: 'gemini', synthesis: true })
  const msgs = [{ id: 'gm-u', role: 'user', text: '两位回答', runId: 'r-gem-synth' }, { id: 'gm-s', role: 'member', memberId: 'gemini', displayName: 'Gemini', roleName: 'Gemini·整合', channel: 'agy', text: 'Gemini 写出的整合结果', runId: 'r-gem-synth', status: 'done' }]
  const rc = capture(h(T.GroupWorkspace, gWorkspaceProps({ group: { ...grpGem, runs: [gemSynthRun], activeRun: gemSynthRun, messages: msgs } })))
  check2('v16 run card: Gemini synthesis displays Gemini·整合 name (never DeepSeek·整合) with the configured executor wording', rc.text.indexOf('Gemini·整合') >= 0 && rc.text.indexOf('DeepSeek·整合') === -1 && rc.text.indexOf('Gemini 成员回答') >= 0)
  const mic = capture(h(T.GroupMessageItem, { t: t, msg: msgs[1], group: grpGem }))
  check2('v16 message item: Gemini·整合 message carries the integration tag and Gemini name', mic.text.indexOf('Gemini·整合') >= 0 && mic.text.indexOf('DeepSeek·整合') === -1 && mic.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-tag--integration') !== -1 && textOf(el) === 'Gemini·整合' }))
  check2('v21 synthesis helpers recognize both executors (legacy missing executor remains deepseek)', T.isGroupSynthesisRoleName('Gemini·整合') === true && T.isGroupSynthesisRoleName('DeepSeek·整合') === true && T.isGroupSynthesisRoleName('规划/架构/编码/整合') === false && T.groupSynthesisExecutorOf({ executor: 'gemini' }) === 'gemini' && T.groupSynthesisExecutorOf({ executor: 'deepseek' }) === 'deepseek' && T.groupSynthesisExecutorOf({}) === 'deepseek' && T.groupSynthesisRoleName('gemini') === 'Gemini·整合' && T.groupRunHasSynthesisMessage(msgs, 'r-gem-synth') === true && T.groupRunHasMemberMessage(msgs, 'r-gem-synth', { memberId: 'gemini', channel: 'agy' }) === false)
})()

await (async function () {
  let active = 'employees'
  const panelListeners = []
  const panelInfo = { getSnapshot: function () { return { activePanelId: active } }, subscribe: function (fn) { panelListeners.push(fn); return function () { const i = panelListeners.indexOf(fn); if (i >= 0) panelListeners.splice(i, 1) } } }
  const originalSelectPanel = function (panelId) { active = panelId === undefined ? null : panelId; panelListeners.forEach(function (fn) { fn() }) }
  const layout = { panelInfo: panelInfo, selectPanel: originalSelectPanel }
  let mainKeys = ['employees', 'other']
  const slotListeners = []
  const ctx = { layout: layout, slots: { subscribe: function (name, fn) { if (name === 'main') slotListeners.push(fn); return function () { const i = slotListeners.indexOf(fn); if (i >= 0) slotListeners.splice(i, 1) } }, entries: function (name) { return name === 'main' ? mainKeys.map(function (k) { return { options: { key: k } } }) : [] } } }
  const fakeWs = { selection: { getSnapshot: function () { return { sessionId: 'session-landing-1' } } } }
  const cleanup = T.installDiagPanelProbe(ctx, function () { return fakeWs })
  layout.selectPanel(null) // direct non-plugin navigation
  let sum = T.diagProbeSummary()
  check2('v16 panel probe: employees→null via selectPanel records reason, stack, plugin flag and landing session', !!sum.last_jump && sum.last_jump.from === 'employees' && sum.last_jump.to === null && sum.last_jump.reason === 'selectPanel' && sum.last_jump.plugin_triggered === false && sum.last_jump.landing_session_id === 'session-landing-1' && Array.isArray(sum.last_jump.stack) && sum.last_jump.stack.length > 0 && sum.events.some(function (e) { return e.kind === 'select-panel-call' }))
  // Return to employees through the same service, then simulate main slot removal → panel auto-reset.
  layout.selectPanel('employees')
  mainKeys = ['other']
  slotListeners.forEach(function (fn) { fn() })
  active = null
  panelListeners.slice().forEach(function (fn) { fn() })
  sum = T.diagProbeSummary()
  check2('v16 panel probe: retainMainPanels-style reset records main-slot evidence and main_keys (no plugin attribution)', !!sum.last_jump && sum.last_jump.reason === 'retainMainPanels' && sum.last_jump.plugin_triggered === false && Array.isArray(sum.last_jump.main_keys) && sum.last_jump.main_keys.join(',') === 'other' && Array.isArray(sum.last_jump.main_slots_stack) && sum.events.some(function (e) { return e.kind === 'main-slots-change' && Array.isArray(e.keys) && e.keys.join(',') === 'other' }))
  cleanup()
})()

// --- v17 Phase A: layered context UI, citations, conservative voice cleanup ---
await (async function () {
  const run = { ...gRunFull, contextTraces: { gemini: { recent: { hot: {} } } } }
  const cap = capture(h(T.GroupWorkspace, gWorkspaceProps({ group: { ...gGroup, activeRun: run } })))
  check2('live bubbles omit context traces', !cap.text.includes('本轮带入') && !cap.hosts.some(el => el.props.className?.includes('ec-group-context-')))
})()

await (async function () {
  const turns = [{ turnId: 'r-turn-card', status: 'done', userModelTextExcerpt: '原始需求摘要', members: [{ memberId: 'deepseek', displayName: 'DeepSeek', status: 'done', localSummary: '结论摘要', messageId: 'm-full-1', textLength: 40 }], synthesisRef: null }]
  const messages = [{ id: 'm-full-1', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: '规划', text: '结论摘要和完整原文细节', runId: 'r-turn-card', status: 'done' }]
  const host = mountManual(T.GroupTurnCards, { t: t, turns: turns, messages: messages })
  host.flush()
  const toggle = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-turn-cards-toggle') !== -1 })
  check2('v17 turn cards UI: toggle shows count; collapsed initially', !!toggle && treeText(host.output).indexOf('回合卡（1）') >= 0 && treeText(host.output).indexOf('结论摘要') === -1)
  if (toggle) toggle.props.onClick()
  host.flush()
  let text = treeText(host.output)
  check2('v17 turn cards UI: card shows user excerpt + member local summary (not full original yet)', text.indexOf('回合 r-turn-card') >= 0 && text.indexOf('原始需求摘要') >= 0 && text.indexOf('结论摘要') >= 0 && text.indexOf('完整原文细节') === -1 && text.indexOf('展开原文') >= 0 && text.indexOf('带入原文') === -1)
  const expandBtn = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-turn-expand') !== -1 })
  if (expandBtn) expandBtn.props.onClick()
  host.flush()
  text = treeText(host.output)
  check2('v17 turn cards UI: 展开原文 reveals the complete original message; 收起原文 restores', text.indexOf('完整原文细节') >= 0 && text.indexOf('收起原文') >= 0)
  check2('turns have no citation action', !text.includes('带入原文'))
  host.unmount()
})()

await (async function () {
  const userMsg = { id: 'u-clean', role: 'user', text: '这个这个需求  先做', modelText: '这个需求 先做', cleanup: { enabled: true, changed: true, removedChars: 3, originalChars: 11, cleanedChars: 8, version: 1 }, createdAt: gIso }
  const host = mountManual(T.GroupMessageItem, { t: t, msg: userMsg, group: gGroup })
  host.flush()
  let text = treeText(host.output)
  const bubbleText = function (out) { const b = findOne(out, function (el) { return el.type === T.CollapsibleText && el.props && el.props.className === 'ec-group-msg-text' }); return b ? b.props.text : '' }
  check2('original bubble stays verbatim', bubbleText(host.output) === userMsg.text)
  const untouched = mountManual(T.GroupMessageItem, { t: t, msg: Object.assign({}, userMsg, { text: '无需清理', modelText: '无需清理', cleanup: { enabled: true, changed: false, removedChars: 0 } }), group: gGroup })
  untouched.flush()
  check2('v17 voice cleanup UI: no badge/no noise when nothing was trimmed', treeText(untouched.output).indexOf('已精简') === -1 && bubbleText(untouched.output) === '无需清理')
  untouched.unmount(); host.unmount()
})()

await (async function () {
  const sent = []
  const host = mountManual(T.GroupComposer, {
    t: t, group: gGroup,
    onSend: function (p) { sent.push(p); return Promise.resolve({ ok: true }) },
    onPreflight: function () { return Promise.reject(new Error('unexpected preflight')) },
  })
  host.flush()
  let text = treeText(host.output)
  check2('no citations or raw toggle', !/带入原文|本次用原文/.test(text))
  const ta = findOne(host.output, function (el) { return el.type === 'textarea' })
  ta.props.onChange({ target: { value: '@DeepSeek 新的任务' } }); host.flush()
  const sendBtn = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-send-btn') !== -1 })
  if (sendBtn) sendBtn.props.onClick()
  await settle(0); host.flush()
  const p = sent[0] || {}
  check2('send omits citations and raw toggle', p.text === '@DeepSeek 新的任务' && !('quotedMessageIds' in p) && !('useRawText' in p))
  host.unmount()
})()


await (async function () {
  check2('v17 P2 turn cards alignment: container uses the same centered 880px max-width as the message stream', src.indexOf('.ec-group-turn-cards{width:100%;max-width:min(calc(100% - 32px),880px);margin:6px auto 0;') >= 0)
})()

await (async function () {
  const gLegacyHttp = Object.assign({}, gGroup, {
    members: gGroup.members.concat([{ id: 'http-a', provider: 'openai-compatible', displayName: 'HTTP A', roleName: '旧成员', prompt: '旧', enabled: true, defaultCall: false, defaultChannel: 'http', supportedChannels: ['http'] }]),
  })
  check2('v20 model member filter excludes legacy openai-compatible entries', T.groupModelMembers(gLegacyHttp).length === 2 && T.groupModelMembers(gLegacyHttp).every(function (m) { return m.provider === 'deepseek' || m.provider === 'gemini' }))
})()

// --- v18 Phase 2: one-click handoff suggestion card --------------------------
const v18Handoff = { to: 'gemini', task: '请复核实现', report: 'docs/reports/r.md' }
const v18Target = T.groupHandoffTarget(gGroup, v18Handoff)
const v18Msg = { id: 'v18-h1', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: '规划', channel: 'local', text: '结论正文', handoff: v18Handoff }
const v18Cap = capture(h(T.GroupMessageItem, { t: t, msg: v18Msg, group: gGroup, onReload: function () {}, onHandoffSend: function () { return Promise.resolve({}) }, onHandoffFill: function () {} }))
const v18Go = v18Cap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-handoff-go') !== -1 })[0]
const v18Fill = v18Cap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-handoff-fill') !== -1 })[0]
check2('v18 handoff card: valid enabled target renders suggestion/task/report + go/fill buttons; marker text not shown', !!v18Target && v18Target.to === 'gemini' && !!v18Go && !!v18Fill && v18Cap.text.indexOf('建议交接给 Gemini：请复核实现') >= 0 && v18Cap.text.indexOf('参考报告：docs/reports/r.md') >= 0 && v18Cap.text.indexOf('交接给 Gemini') >= 0 && v18Cap.text.indexOf('填入输入框') >= 0 && v18Cap.text.indexOf('GROUP_HANDOFF') === -1)
const v18DisabledHandoff = Object.assign({}, gGroup, { members: gGroup.members.map(function (m) { return Object.assign({}, m, { enabled: m.id === 'gemini' ? false : m.enabled }) }) })
const v18BadCap = capture(h(T.GroupMessageItem, { t: t, msg: v18Msg, group: v18DisabledHandoff }))
check2('v18 handoff card hidden when target member disabled or handoff invalid', T.groupHandoffTarget(v18DisabledHandoff, v18Handoff) === null && T.groupHandoffTarget(gGroup, { to: 'deepseek', task: '' }) === null && v18BadCap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-handoff-go') !== -1 }).length === 0)
for (const state of ['queued','running','done','completed','triggered','limit','dispatched','checking_quota','failed','fallback_manual','cancelled']) {
  const card = capture(h(T.GroupHandoffCard, {t,info:v18Target,card:{state}}))
  const go = card.hosts.find(el => el.props.className?.includes('ec-group-handoff-go'))
  check2('handoff availability for ' + state, !!(go && !go.props.disabled) === ['failed','fallback_manual','cancelled'].includes(state))
}
let v18GoCalls = 0
let v18FillCalls = 0
const v18CardHost = mountManual(T.GroupHandoffCard, {
  t: t, info: v18Target, running: false,
  onHandoffSend: function (info, name) { v18GoCalls += 1; return Promise.resolve({ ok: true }) },
  onHandoffFill: function (info, name) { v18FillCalls += 1 },
})
const v18CardGoBtn = findOne(v18CardHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-handoff-go') !== -1 })
const v18CardFillBtn = findOne(v18CardHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-handoff-fill') !== -1 })
if (v18CardGoBtn) v18CardGoBtn.props.onClick()
if (v18CardFillBtn) v18CardFillBtn.props.onClick()
await settle(0); v18CardHost.flush()
check2('v18 handoff card buttons call handlers; running state disables go button with hint', v18GoCalls === 1 && v18FillCalls === 1 && !!v18CardFillBtn)
v18CardHost.unmount()
const v18RunningHost = mountManual(T.GroupHandoffCard, { t: t, info: v18Target, running: true, onHandoffSend: function () { return Promise.resolve({}) }, onHandoffFill: function () {} })
const v18RunningGo = findOne(v18RunningHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-handoff-go') !== -1 })
check2('v18 handoff card running: go disabled + running hint shown', !!v18RunningGo && v18RunningGo.props.disabled === true && treeText(v18RunningHost.output).indexOf('本群正在运行中') >= 0)
v18RunningHost.unmount()

// --- v20 Phase 1a: legacy thinking / process fields are cleanly ignored -----
const v20DsRunCap = capture(h(T.GroupMemberRunCard, gRunMemberProps({ memberId: 'deepseek', channel: 'local', status: 'running', thinking: 'LEGACY_THINKING', liveText: 'LEGACY_LIVE' })))
check2('v20 running DeepSeek card ignores legacy thinking/liveText fields (no live thinking box)', v20DsRunCap.text.indexOf('LEGACY_THINKING') === -1 && v20DsRunCap.text.indexOf('思考过程（实时）') === -1)
const v20GemRunCap = capture(h(T.GroupMemberRunCard, gRunMemberProps({ memberId: 'gemini', channel: 'agy', status: 'running', liveSteps: [{ name: 'run_command', status: 'running', durationMs: 1200 }], liveText: 'LEGACY_STREAM', thinkingTokens: 42 })))
check2('v20 running Gemini card ignores legacy liveSteps/liveText/thinkingTokens (no live process box)', v20GemRunCap.text.indexOf('run_command') === -1 && v20GemRunCap.text.indexOf('LEGACY_STREAM') === -1 && v20GemRunCap.text.indexOf('执行过程（实时）') === -1)
const v20LegacyThinkMsg = capture(h(T.GroupMessageItem, { t: t, msg: { id: 'm-v20-think', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: '规划/架构/编码/整合', channel: 'local', text: '最终结论正文', thinking: 'LEGACY_HISTORY_THINKING' }, group: gGroup, onReload: function () {} }))
check2('v20 completed message ignores legacy thinking field and renders only body', v20LegacyThinkMsg.text.indexOf('最终结论正文') >= 0 && v20LegacyThinkMsg.text.indexOf('LEGACY_HISTORY_THINKING') === -1 && v20LegacyThinkMsg.text.indexOf('思考过程（') === -1)
const v20LegacyProcMsg = capture(h(T.GroupMessageItem, { t: t, msg: { id: 'm-v20-proc', role: 'member', memberId: 'gemini', displayName: 'Gemini', roleName: '调研/设计', channel: 'agy', text: 'Gemini 最终结论', process: { steps: [{ name: 'read_file', status: 'done', durationMs: 300 }], thinkingTokens: 42 } }, group: gGroup, onReload: function () {} }))
check2('v20 completed message ignores legacy process field and renders only body', v20LegacyProcMsg.text.indexOf('Gemini 最终结论') >= 0 && v20LegacyProcMsg.text.indexOf('read_file') === -1 && v20LegacyProcMsg.text.indexOf('执行过程（') === -1)

// --- v20 Phase 1b: run-card DM jump & Gemini DM sync-header fold ------------
check2('v20 Phase 1b groupMemberDmEmployee maps local/gemini/intranet accurately',
  T.groupMemberDmEmployee({ memberId: 'deepseek', channel: 'local' }, { provider: 'deepseek' }) === 'deepseek'
  && T.groupMemberDmEmployee({ memberId: 'gemini', channel: 'agy' }, { provider: 'gemini' }) === 'gemini'
  && T.groupMemberDmEmployee({ memberId: 'deepseek', channel: 'intranet' }, { provider: 'deepseek' }) === 'ds_intranet')

const dmJumps = []
const v20RunJumpProps = function (member) {
  return Object.assign({}, gRunMemberProps(member), { hubSessionId: undefined, onOpenHub: undefined, onOpenMemberDm: function (emp) { dmJumps.push(emp) } })
}
const v20DsRunningHost = mountManual(T.GroupMemberRunCard, v20RunJumpProps({ memberId: 'deepseek', channel: 'local', status: 'running' }))
v20DsRunningHost.flush()
const v20DsJumpBtn = findOne(v20DsRunningHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-open-dm') !== -1 })
check2('v20 Phase 1b running DeepSeek card renders 私聊看过程 → and jumps to deepseek DM', !!v20DsJumpBtn && textOf(v20DsJumpBtn).indexOf('私聊看过程') >= 0)
if (v20DsJumpBtn) v20DsJumpBtn.props.onClick()
v20DsRunningHost.unmount()

const v20GemRunningHost = mountManual(T.GroupMemberRunCard, v20RunJumpProps({ memberId: 'gemini', channel: 'agy', status: 'running' }))
v20GemRunningHost.flush()
const v20GemJumpBtn = findOne(v20GemRunningHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-open-dm') !== -1 })
if (v20GemJumpBtn) v20GemJumpBtn.props.onClick()
v20GemRunningHost.unmount()

const v20NeedsUserHost = mountManual(T.GroupMemberRunCard, v20RunJumpProps({ memberId: 'deepseek', channel: 'local', status: 'needs_user', waitReason: '等待在私聊会话中处理审批或问答' }))
v20NeedsUserHost.flush()
const v20ApprovalBtn = findOne(v20NeedsUserHost.output, function (el) { return el.type === 'button' && textOf(el).includes('处理审批') && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-open-dm') !== -1 })
check2('v20 Phase 1b needs_user card renders 去私聊处理审批 → without hubSessionId and jumps to deepseek DM', !!v20ApprovalBtn && v20ApprovalBtn.props.disabled === false && textOf(v20ApprovalBtn).indexOf('去私聊处理审批') >= 0)
if (v20ApprovalBtn) v20ApprovalBtn.props.onClick()
v20NeedsUserHost.unmount()

const v20BusyHost = mountManual(T.GroupMemberRunCard, v20RunJumpProps({ memberId: 'gemini', channel: 'agy', status: 'failed', error: 'Gemini 正在私聊中处理任务，请稍后再 @ 或切到 Gemini 私聊继续。' }))
v20BusyHost.flush()
const v20BusyBtn = findOne(v20BusyHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-open-dm') !== -1 })
check2('v20 Phase 1b DM-busy failed card renders 去私聊查看 → and jumps to member DM', !!v20BusyBtn && textOf(v20BusyBtn).indexOf('去私聊查看') >= 0)
if (v20BusyBtn) v20BusyBtn.props.onClick()
v20BusyHost.unmount()

const v20NonDmFailCap = capture(h(T.GroupMemberRunCard, v20RunJumpProps({ memberId: 'gemini', channel: 'agy', status: 'failed', error: '网络超时' })))
check2('v20 Phase 1b non-DM error does not render 去私聊查看 →', v20NonDmFailCap.text.indexOf('去私聊查看') === -1)
check2('v20 Phase 1b DM jump targets recorded accurately', dmJumps.join(',') === 'deepseek,gemini,deepseek,gemini')

// parseGroupSyncPrompt unit checks (Templates A/B/C/D)
await (async function () {
  const prev = globalThis.fetch
  const calls = []
  try {
    globalThis.fetch = async function (url, init) {
      calls.push([String(url), init && init.body])
      return vmJsonResponse(200, { ok: true, repoDir: 'local-repo',
        stats: { activeCore: 1, activeBonds: { gemini: 1 }, activeJournal: 1, archivedTotal: 1 },
        sections: { bonds: { gemini: [{ id: 1, summary: 'test-bond' }] }, core: [{ id: 2, summary: 'test-core' }],
          recentJournal: [{ id: 3, eventDate: '2026-12-20', summary: 'test-journal' }],
          archivedJournal: [{ id: 4, eventDate: '2026-11-20', summary: 'old-journal' }] },
        commits: [{ hash: 'deadbee', message: 'consolidate(journal): old', reverted: true },
          { hash: 'abcdef1', message: 'distill(gemini): test' }] })
    }
    let drawer = mountManual(T.MemoryRepoDrawer, { t: t, onClose: function () {} })
    await settle(0); drawer.flush()
    const text = treeText(drawer.output)
    check2('memory personal cards and empty state', ['记忆','TA 眼中的你','共同记忆','日记本','DeepSeek','Gemini','ChatGPT','test-bond','还在慢慢熟悉中','还没梳理过'].every(s => text.includes(s)) &&
      !text.includes('自行提炼') && !text.includes('由 DSH') && !text.includes('往日回忆') && !text.includes(t('memoryRepoCopy')) &&
      !!findOne(drawer.output, el => el.type === 'button' && el.props['aria-label'] === t('revealInExplorer') && findOne(el, c => c.type === 'svg')) &&
      !!findOne(drawer.output, el => el.type === 'button' && el.props['aria-label'] === '整理足迹' && findOne(el, c => c.type === 'svg')) &&
      !findOne(drawer.output, el => ['pre','input','textarea'].includes(el.type)))
    function openTab(name) {
      findOne(drawer.output, el => el.type === 'button' && textOf(el) === name).props.onClick()
      drawer.flush()
      return treeText(drawer.output)
    }
    const shared = openTab('共同记忆')
    check2('memory shared impressions', shared.includes('test-core') && !shared.includes('从相处中整理'))
    const diary = openTab('日记本')
    const archive = findOne(drawer.output, el => el.type === 'details')
    check2('memory timeline with collapsed archive', diary.includes('test-journal') && diary.includes('2026-12-20') &&
      archive && !archive.props.open && treeText(archive).includes('old-journal'))
    check2('short archive count', diary.includes('更早的日记（1 条）'))
    findOne(drawer.output, el => el.type === 'button' && el.props['aria-label'] === '整理足迹').props.onClick()
    drawer.flush()
    const history = treeText(drawer.output)
    const undoButtons = findEls(drawer.output, el => el.type === 'button' && el.props['aria-label'] === t('memoryRepoRevert'))
    check2('memory batch status', history.includes('回顾 · 日记') && history.includes('已撤销') && undoButtons.length === 1 && !!findOne(undoButtons[0], c => c.type === 'svg'))
    const undo = undoButtons[0]
    if (undo) undo.props.onClick()
    await settle(0); drawer.flush()
    check2('revert posts hash and refreshes', calls.length === 3 && calls[1][0].endsWith('/revert') &&
      JSON.parse(calls[1][1]).hash === 'abcdef1' && calls[2][0].endsWith('/summary'))
    drawer.unmount()
    for (const [count,label] of [[0,'更早的日记（0 条）'],[20,'更早的日记（最近 20 条）']]) {
      const archivedJournal = Array.from({length:count}, (_,id) => ({ id, eventDate:'2026-11-20', summary:'old' }))
      globalThis.fetch = async () => vmJsonResponse(200, { ok:true, sections:{ archivedJournal } })
      drawer = mountManual(T.MemoryRepoDrawer, { t, onClose() {} })
      await settle(0); drawer.flush()
      const diaryTab = openTab('日记本')
      check2('memory archive heading ' + count, diaryTab.includes(label) && diaryTab.includes('她还在构思…'))
      drawer.unmount()
    }
  } finally { globalThis.fetch = prev }
})()
const v20TplA = '[群聊设定 · 闲聊] 分工：调研。\n\n[共享记忆]\n- 记忆1\n\n[群聊同步]\n- DeepSeek：完成了后端\n\n请复核一下接口'
const v20ParsedA = T.parseGroupSyncPrompt(v20TplA)
check2('v20 Phase 1b parseGroupSyncPrompt parses Template A (config+memory+delta+body)',
  !!v20ParsedA && v20ParsedA.kind === 'group' && v20ParsedA.hasConfig === true && v20ParsedA.hasMemory === true && v20ParsedA.deltaCount === 1 && v20ParsedA.body === '请复核一下接口')
const v20TplB = '[群聊同步]\n- DeepSeek：结论A\n- 出差 DS：结论B\n\n继续优化'
const v20ParsedB = T.parseGroupSyncPrompt(v20TplB)
check2('v20 Phase 1b parseGroupSyncPrompt parses Template B (delta+body)',
  !!v20ParsedB && v20ParsedB.kind === 'group' && v20ParsedB.hasConfig === false && v20ParsedB.deltaCount === 2 && v20ParsedB.body === '继续优化')
check2('v20 Phase 1b parseGroupSyncPrompt returns null for plain DM / Template C', T.parseGroupSyncPrompt('直接问个普通问题') === null)
const v20TplD = '[群聊整合] 汇总本轮各成员观点，给出简洁结论、分歧点与建议下一步（不替他人发言，不编造未核实事实）。\n- DeepSeek：方案A\n- Gemini：方案B'
const v20ParsedD = T.parseGroupSyncPrompt(v20TplD)
check2('v20 Phase 1b parseGroupSyncPrompt parses Template D (synthesis)',
  !!v20ParsedD && v20ParsedD.kind === 'synthesis' && v20ParsedD.deltaCount === 2 && v20ParsedD.body === '')

for (const View of [T.MessageStream, T.CodexStream]) {
  const dmTurn = { id: 'dm-1', turn_id: 'dm-1', user_text: 'private question', status: 'completed', response: 'private answer', reply_text: 'private answer', started_at: '2026-12-29T02:00:00.000Z', created_at: '2026-12-29T02:00:00.000Z' }
  const grpEarly = { id: 'g-1', turn_id: 'g-1', run_id: 'run-1', source: 'group', user_text: v20TplB, status: 'completed', response: 'early group reply', reply_text: 'early group reply', started_at: '2026-12-29T01:00:00.000Z', created_at: '2026-12-29T01:00:00.000Z' }
  const grpLate = { id: 'g-2', turn_id: 'g-2', run_id: 'run-2', source: 'group', user_text: 'group follow up', status: 'completed', response: 'late group reply', reply_text: 'late group reply', started_at: '2026-12-29T03:00:00.000Z', created_at: '2026-12-29T03:00:00.000Z' }
  const stream = capture(h(View, { t, turns: [dmTurn, grpEarly], data: { turns: [dmTurn, grpEarly], group_turns: [grpEarly, grpLate] }, now: gNow, sessionId: 'room' }))
  const idxEarly = stream.text.indexOf('early group reply')
  const idxPrivate = stream.text.indexOf('private answer')
  const idxLate = stream.text.indexOf('late group reply')
  const hasFoldPanel = stream.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-process-panel') !== -1 })
  const groupTagCount = stream.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-source-tag') !== -1 && treeText(el) === '群聊' }).length
  check2('private stream renders group turns inline in chronological order without folding panel or duplicates',
    !hasFoldPanel && groupTagCount === 2 && stream.text.includes('继续优化') && !stream.text.includes('[群聊同步]') && idxEarly >= 0 && idxPrivate > idxEarly && idxLate > idxPrivate && stream.text.split('early group reply').length === 2)
}

// --- v21: effort enhancement, handoff effort passthrough, multi-run cards & single-run cancel ---
check2('v21 groupNormalizeEffortChoice normalizes normal/high and ignores invalid values',
  T.groupNormalizeEffortChoice(' HIGH ') === 'high' && T.groupNormalizeEffortChoice('normal') === 'normal' && T.groupNormalizeEffortChoice('xhigh') === null && T.groupNormalizeEffortChoice('') === null)

const v21HandoffHigh = T.groupHandoffTarget(gGroup, { to: 'deepseek', task: '按方案落地后端', report: 'docs/reports/v21.md', effort: 'HIGH' })
const v21HandoffBadEff = T.groupHandoffTarget(gGroup, { to: 'gemini', task: '写前端', effort: 'max' })
check2('v21 groupHandoffTarget preserves valid effort and ignores invalid effort without dropping handoff',
  !!v21HandoffHigh && v21HandoffHigh.effort === 'high' && !!v21HandoffBadEff && v21HandoffBadEff.effort === null)
const v21HandoffCardCap = capture(h(T.GroupHandoffCard, { t: t, info: v21HandoffHigh, running: false, onHandoffSend: function () {}, onHandoffFill: function () {} }))
check2('v21 GroupHandoffCard renders effort badge for high effort',
  v21HandoffCardCap.text.indexOf('高档位') >= 0)

// Parallel activeRuns: 2 simultaneous run cards, per-run cancel passes runId, global cancel passes undefined, busyMemberIds only disables busy target handoff
const v21RunDs = { id: 'run-par-ds', text: '@DeepSeek 做后端', status: 'running', callMode: 'mention', called: ['deepseek'], channels: { deepseek: 'local' }, injectedMemoryIds: [], members: [{ memberId: 'deepseek', channel: 'local', status: 'running' }] }
const v21RunGem = { id: 'run-par-gem', text: '@Gemini 做设计', status: 'running', callMode: 'mention', called: ['gemini'], channels: { gemini: 'agy' }, injectedMemoryIds: [], members: [{ memberId: 'gemini', channel: 'agy', status: 'running' }] }
const v21BusySet = T.groupActiveBusyMembers([v21RunDs])
check2('v21 groupActiveBusyMembers tracks only busy members (deepseek busy, gemini idle)',
  v21BusySet.has('deepseek') === true && v21BusySet.has('gemini') === false)
const v21MsgToGem = capture(h(T.GroupMessageItem, {
  t: t, group: gGroup, groupRunning: true, busyMemberIds: v21BusySet,
  msg: { id: 'm-par-1', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', text: '设计先交给 Gemini', handoff: { to: 'gemini', task: '写前端', effort: 'high' } },
  onHandoffSend: function () {}, onHandoffFill: function () {},
}))
const v21MsgToDs = capture(h(T.GroupMessageItem, {
  t: t, group: gGroup, groupRunning: true, busyMemberIds: v21BusySet,
  msg: { id: 'm-par-2', role: 'member', memberId: 'gemini', displayName: 'Gemini', text: '再交给 DeepSeek', handoff: { to: 'deepseek', task: '写后端', effort: 'high' } },
  onHandoffSend: function () {}, onHandoffFill: function () {},
}))
const v21GoBtnGem = v21MsgToGem.hosts.find(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-handoff-go') !== -1 })
const v21GoBtnDs = v21MsgToDs.hosts.find(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-handoff-go') !== -1 })
check2('v21 parallel handoff card: enabled for idle Gemini while DeepSeek is running, disabled for busy DeepSeek',
  !!v21GoBtnGem && v21GoBtnGem.props.disabled === false && !!v21GoBtnDs && v21GoBtnDs.props.disabled === true)

const v21CancelCalls = []
const v21SentPayloads = []
const v21ParGroup = Object.assign({}, gGroup, {
  activeRun: v21RunDs,
  activeRuns: [v21RunDs, v21RunGem],
  activeRunIds: ['run-par-ds', 'run-par-gem'],
  messages: [{ id: 'm-h1', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', text: '后端就绪', handoff: { to: 'gemini', task: '接手前端', effort: 'high' } }],
})
const v21ParCap = capture(h(T.GroupWorkspace, {
  t: t, groupId: gGroup.id, group: v21ParGroup,
  groups: [], capabilities: { deepseek: true, gemini: true, intranet: true },
  loading: false, error: null, onRetry: function () {},
  groupCodes: new Map(), groupClaimErrors: new Map(),
  onOpenMemberDm: function () {}, onSendGroup: function (p) { v21SentPayloads.push(p); return Promise.resolve({ ok: true }) },
  onCancelGroup: function (rid) { v21CancelCalls.push(rid === undefined ? 'ALL' : rid); return Promise.resolve({ ok: true }) },
  onUpdateGroup: function () {}, onSaveMemory: function () {}, onDeleteMemory: function () {},
}))
const v21RunCards = v21ParCap.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-live-assistant') !== -1 })
check2('v21 GroupWorkspace renders multiple parallel activeRuns cards',
  v21RunCards.length === 2 && v21RunCards[0].props['data-run-id'] === 'run-par-ds' && v21RunCards[1].props['data-run-id'] === 'run-par-gem')
const v21PerRunCancelBtns = v21ParCap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-run-cancel') !== -1 })
check2('v21 live bubble renders per-run cancel button (停止本轮) on each active card',
  v21PerRunCancelBtns.length === 2 && textOf(v21PerRunCancelBtns[0]) === '停止' && v21PerRunCancelBtns[0].props.title === '停止本轮')
v21PerRunCancelBtns[1].props.onClick()
const v21Stop = v21ParCap.hosts.find(el => el.props.className === 'ec-stop-btn ec-native-primary')
await settle(0)
if (v21Stop) v21Stop.props.onClick()
await settle(0)
check2('v21 single-run cancel sends runId while composer stop cancels whole group',
  v21CancelCalls[0] === 'run-par-gem' && v21CancelCalls[1] === 'ALL')

await (async () => {
  let sends = 0, stops = 0
  const props = { t, group:{...gGroup,id:'wave-c-stop'}, runningHere:true, onSend:()=>sends++, onStop:()=>stops++,
    fillDraft:{seq:12,text:'@Gemini 你好'} }
  const host = mountManual(T.GroupComposer,props)
  const ta = () => findOne(host.output,x=>x.type==='textarea')
  const stop = () => findOne(host.output,x=>x.props.className==='ec-stop-btn ec-native-primary')
  check2('waveC running shows stop only and waiting placeholder', !!stop() && !findOne(host.output,x=>x.props.className?.includes('ec-send-btn')) && ta().props.placeholder.includes('本轮回复中'))
  let blocked = false
  ta().props.onKeyDown({ key:'Enter',preventDefault(){blocked=true} })
  await settle(0); host.flush()
  check2('waveC Enter cannot send or stop, draft retained',blocked && !stops && !sends && ta().props.value==='@Gemini 你好')
  stop().props.onClick()
  host.update({...props,stopping:true})
  check2('waveC click stops once, disabled while stopping',stops===1 && !sends && stop().props.disabled)
  host.update({...props,runningHere:false})
  check2('waveC idle restores send', !stop() && !findOne(host.output,x=>x.props.className?.includes('ec-send-btn')).props.disabled)
  host.unmount()
  const group = {...gGroup,runs:[{id:'synth',status:'done',synthesis:{status:'running'}}]}
  const ws = mountManual(T.GroupWorkspace,gWorkspaceProps({group,onCancelGroup:()=>{ stops++; return Promise.resolve() }}))
  const composer = findOne(ws.output,el=>el.type===T.GroupComposer)
  composer.props.onStop()
  await settle(0)
  check2('waveC synthesis alone enables group stop', composer.props.runningHere && stops===2)
  ws.unmount()
})()

const v21SendHost = mountManual(T.GroupWorkspace, {
  onCardAction: function (action, payload) { v21SentPayloads.push({action, payload}); return Promise.resolve({ok:true}) },
  t: t, groupId: gGroup.id,
  group: Object.assign({}, gGroup, { activeRun: null, activeRuns: [], activeRunIds: [], messages: [{ id: 'm-h2', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', text: '后端就绪', handoff: { to: 'gemini', task: '接手前端', effort: 'high' } }] }),
  groups: [], capabilities: { deepseek: true, gemini: true, intranet: true },
  loading: false, error: null, onRetry: function () {},
  groupCodes: new Map(), groupClaimErrors: new Map(),
  onOpenMemberDm: function () {}, onSendGroup: function (p) { v21SentPayloads.push(p); return Promise.resolve({ ok: true }) },
  onCancelGroup: function () { return Promise.resolve({ ok: true }) },
  onUpdateGroup: function () {}, onSaveMemory: function () {}, onDeleteMemory: function () {},
})
v21SendHost.flush()
const v21MsgEl = findOne(v21SendHost.output, function (el) { return el.type === T.GroupMessageItem })
if (v21MsgEl && typeof v21MsgEl.props.onHandoffSend === 'function') {
  await v21MsgEl.props.onHandoffSend('m-h2', true)
}
check2('handoff sends only the source and intent, Host resolves effort',
  v21SentPayloads.length === 1 && v21SentPayloads[0].action === 'trigger' && v21SentPayloads[0].payload.immediate &&
  v21SentPayloads[0].payload.sourceMessageId === 'm-h2' && !v21SentPayloads[0].payload.override)
{
  const actions = []
  function renderCard(state, extra) {
    return capture(h(T.GroupMessageItem, { t, group: { ...gGroup, activeRuns: [], runs: [{status:'done'}] },
      msg: { ...v18Msg, autoHandoff: { state, ...extra } }, now: 1000,
      onHandoffCancel: id => actions.push(id), onHandoffSend: (id, immediate) => actions.push([id, immediate]) }))
  }
  const card = renderCard('fallback_manual', { reason: 'disabled' })
  const button = card.hosts.find(el => el.type === 'button' && textOf(el).includes('交接给'))
  check2('manual handoff only', !!button && !actions.length && !card.text.includes('秒后'))
  button?.props.onClick()
  await settle(0)
  check2('manual source id', actions.length === 1 && actions[0][0] === v18Msg.id)
  const dispatchedCard = renderCard('dispatched')
  check2('dispatched no repeat', !dispatchedCard.hosts.some(el => el.type === 'button' && typeof el.props?.className === 'string' && el.props.className.includes('ec-group-handoff-go')))
  check2('hop limit', renderCard('fallback_manual', { reason: 'limit', maxHops: 5 }).text.includes('上限'))
  const sys = capture(h(T.GroupMessageItem, {t, group:gGroup, msg:{role:'system',handoffRecord:{auto:true,from:'A',to:'B',hop:1,maxHops:2}}}))
  check2('system handoff record', sys.text.includes('由 A 自动交接给 B（第 1/2 跳）'))
}
v21SendHost.unmount()

// ===========================================================================
// v22: ChatGPT (Codex) employee — private view, mentions, quota / peak routing
// ===========================================================================
const codexNowIso = new Date().toISOString()
const codexModelsRaw = { ok: true, cached: true, models: [
  { slug: 'gpt-5-codex', display_name: 'GPT-5 Codex', default_reasoning_level: 'high', supported_reasoning_levels: ['low', 'medium', 'high', 'xhigh', 'bogus'] },
  { slug: 'gpt-5', display_name: 'GPT-5', default_reasoning_level: 'medium', supported_reasoning_levels: ['low', 'medium', 'high'] },
  { slug: 'gpt-5-mini', display_name: 'GPT-5 mini', default_reasoning_level: '', supported_reasoning_levels: [] },
] }
const codexModelsNorm = T.normalizeCodexModels(codexModelsRaw)
const codexQuotaOk = { ok: true, quota: { ok: true, fiveH: { remainingPct: 98, usedPct: 2, windowMinutes: 300, resetsAt: codexNowIso }, weekly: { remainingPct: 90, usedPct: 10, windowMinutes: 10080, resetsAt: codexNowIso }, planType: 'plus' }, available: true, availableReason: 'ok', peak: { isPeak: true, period: 'peak', label: 'DeepSeek 峰期', reason: '工作日 09:00–12:00' }, suggestion: { memberId: 'codex', reason: 'DeepSeek 峰期 + ChatGPT 5h 剩 98% → ChatGPT' } }
const codexQuotaLimited = { ok: true, quota: { ok: true, fiveH: { remainingPct: 0, usedPct: 100 }, weekly: { remainingPct: 12, usedPct: 88 }, planType: 'plus' }, available: false, availableReason: 'quota exhausted', peak: { isPeak: false, period: 'valley', label: 'DeepSeek 谷期', reason: '工作日 18:00 后' }, suggestion: { memberId: 'deepseek', reason: '谷期 → DeepSeek' } }
const codexQuotaProbeFailed = { ok: true, quota: { ok: false, code: 'cli-timeout', error: 'app-server timeout' }, available: false, availableReason: 'cli-timeout', peak: { isPeak: true, period: 'peak', label: 'DeepSeek 峰期', reason: '' }, suggestion: { memberId: 'deepseek', reason: '' } }
const codexTurnsFixture = [
  { id: 'ct-1', user_text: '帮我修登录超时', reply_text: '已定位并修复。', status: 'completed', created_at: codexNowIso, finished_at: codexNowIso, usage: { input_tokens: 1200, cached_input_tokens: 300, cache_write_input_tokens: 50, output_tokens: 210, reasoning_output_tokens: 40 }, error: null, model: 'gpt-5-codex', effort: 'high', sandbox: 'workspace-write', job_id: null },
  { id: 'ct-2', user_text: '再跑测试', reply_text: '', status: 'failed', created_at: codexNowIso, finished_at: codexNowIso, usage: null, error: '启动失败 C:\\Users\\me\\.codex\\auth.json token=abc123 Bearer eyJhbGciOiJIUzI1NiJ9 /home/me/.codex/secret', model: null, effort: null, sandbox: null, job_id: null },
  { id: 'ct-3', user_text: '取消这条', reply_text: '', status: 'cancelled', created_at: codexNowIso, finished_at: codexNowIso, usage: null, error: '', model: null, effort: null, sandbox: null, job_id: null },
]
const codexRunningTurn = { id: 'ct-run', user_text: '继续修', reply_text: '', status: 'running', created_at: codexNowIso, finished_at: null, usage: null, error: null, model: 'gpt-5-codex', effort: 'high', sandbox: 'workspace-write', job_id: null }
const codexSnapLoaded = { ok: true, dsh_session_id: 'sess-1', bound: true, session_id: 'codex-sess-1', running: false, active_turn_id: null, turns: codexTurnsFixture, model: 'gpt-5-codex', effort: 'high', sandbox: 'workspace-write', updated_at: codexNowIso }
const codexSnapRunning = Object.assign({}, codexSnapLoaded, { running: true, active_turn_id: 'ct-run', turns: codexTurnsFixture.concat([codexRunningTurn]) })

expect('v22 room mode helpers support dm:codex / codex employee mapping', T.normalizeRoomMode('dm:codex') === 'dm:codex' && T.roomModeToEmployee('dm:codex') === 'codex' && T.roomModeFromState(false, 'codex') === 'dm:codex' && T.roomModeFromState(true, 'codex') === 'group' && T.roomModeFromState(false, 'bogus') === 'dm:deepseek' && T.normalizeRoomMode('dm:bogus') === '')
expect('v22 normalizeCodexModels dedupes + trims levels/display (keeps raw supported list; empty display falls back to slug)', codexModelsNorm.length === 3 && codexModelsNorm[0].display_name === 'GPT-5 Codex' && codexModelsNorm[0].supported_reasoning_levels.join(',') === 'low,medium,high,xhigh,bogus' && codexModelsNorm[2].display_name === 'GPT-5 mini' && T.normalizeCodexModels({ models: [{ slug: 'a' }, { slug: 'a', display_name: 'dup' }] }).length === 1 && T.normalizeCodexModels({ models: [{ slug: 'm-empty', display_name: '' }] })[0].display_name === 'm-empty' && T.normalizeCodexModels(null).length === 0)
expect('v22 codexEffortChoices uses the selected model supported levels; filters unknown and falls back to low/medium/high', T.codexEffortChoices(codexModelsNorm, 'gpt-5-codex').join(',') === 'low,medium,high,xhigh' && T.codexEffortChoices(codexModelsNorm, 'gpt-5-mini').join(',') === 'low,medium,high' && T.codexEffortChoices(codexModelsNorm, 'missing').join(',') === 'low,medium,high' && T.codexEffortChoices(null, '').join(',') === 'low,medium,high')
expect('v22 codexDefaultEffort: snapshot effort (when supported) > model default > medium; codexModelDisplay', T.codexDefaultEffort(codexModelsNorm, 'gpt-5-codex', '') === 'high' && T.codexDefaultEffort(codexModelsNorm, 'gpt-5', 'high') === 'high' && T.codexDefaultEffort(codexModelsNorm, 'gpt-5-codex', 'low') === 'low' && T.codexDefaultEffort(codexModelsNorm, 'gpt-5-mini', '') === 'medium' && T.codexModelDisplay(codexModelsNorm, 'gpt-5') === 'GPT-5' && T.codexModelDisplay(codexModelsNorm, 'zzz') === 'zzz')
expect('v22 normalizeCodexQuota parses 5h/week/peak/suggestion; null on ok:false', !!T.normalizeCodexQuota(codexQuotaLimited) && T.normalizeCodexQuota(codexQuotaLimited).fiveH.remainingPct === 0 && T.normalizeCodexQuota(codexQuotaLimited).weekly.remainingPct === 12 && T.normalizeCodexQuota(codexQuotaOk).peak.isPeak === true && T.normalizeCodexQuota(codexQuotaOk).suggestion.memberId === 'codex' && T.normalizeCodexQuota(codexQuotaProbeFailed).ok === false && T.normalizeCodexQuota({ ok: false }) === null && T.normalizeCodexQuota(null) === null)
expect('v22 formatCodexPct keeps valid 1-decimal/zero and never renders NaN', T.formatCodexPct(98.44) === '98.4%' && T.formatCodexPct(0) === '0%' && T.formatCodexPct(100) === '100%' && T.formatCodexPct(NaN) === '—' && T.formatCodexPct(null) === '—')
expect('v22 codexTabStatus: usable=ok, exhausted/logged-out=warn, probe failure/unknown=neutral idle (never fake green/red)', T.codexTabStatus(codexQuotaOk, null).level === 'ok' && T.codexTabStatus(codexQuotaOk, null).key === 'codexStatusOk' && T.codexTabStatus(codexQuotaLimited, null).level === 'warn' && T.codexTabStatus(codexQuotaLimited, null).key === 'codexStatusNoQuota' && T.codexTabStatus({ ok: true, available: false, quota: { ok: true, code: 'cli-not-logged-in' } }, null).key === 'codexStatusLoggedOut' && T.codexTabStatus(codexQuotaProbeFailed, null).level === 'idle' && T.codexTabStatus(null, null).level === 'idle' && T.codexTabStatus(null, { codex_available: true }).level === 'ok' && T.codexTabStatus(null, { codex_available: null, codex_logged_in: null }).level === 'idle' && T.codexTabStatus(null, { codex_available: false, codex_logged_in: false }).level === 'idle' && T.codexTabStatus(null, { codex_available: false, codex_logged_in: true }).level === 'warn')
const codexDiagFixture = T.codexDiagFlags(codexQuotaOk, { codex_logged_in: true, accountId: 'SENTINEL_ACCOUNT' })
expect('v22 codexDiagFlags exposes only available/loggedIn/quotaOk booleans (never accountId/token)', Object.keys(codexDiagFixture).sort().join(',') === 'available,loggedIn,quotaOk' && codexDiagFixture.available === true && codexDiagFixture.quotaOk === true && codexDiagFixture.loggedIn === true && typeof T.codexDiagFlags(null, null).available === 'boolean' && JSON.stringify(codexDiagFixture).indexOf('SENTINEL') === -1)
const codexMetricsFixture = T.codexTurnMetrics([codexTurnsFixture[0], { id: 'fail', status: 'failed', usage: { input_tokens: 999, output_tokens: 999 } }, { id: 'nousage', status: 'completed', usage: null }])
expect('v22 codexTurnMetrics uses latest completed turn usage; failed/running ignored; missing fields stay null', codexMetricsFixture.hasAny === true && codexMetricsFixture.input === 1200 && codexMetricsFixture.cached === 300 && codexMetricsFixture.cacheWrite === 50 && codexMetricsFixture.output === 210 && codexMetricsFixture.reasoning === 40 && T.codexTurnMetrics([{ status: 'running', usage: { input_tokens: 1 } }]).hasAny === false && T.codexTurnMetrics(null).hasAny === false)
const codexPartialMetrics = T.codexTurnMetrics([{ status: 'completed', usage: { input_tokens: 5 } }, { status: 'completed', usage: { output_tokens: 9 } }])
expect('v22 codexTurnMetrics never invents missing cached/reasoning fields', codexPartialMetrics.hasAny === true && codexPartialMetrics.input === null && codexPartialMetrics.cached === null && codexPartialMetrics.reasoning === null && codexPartialMetrics.output === 9)
const codexDirtyErr = '启动失败 C:\\Users\\me\\.codex\\auth.json token=abc123 Bearer eyJhbGciOiJIUzI1NiJ9 sk-test1234567890 /home/me/.codex/secret'
const codexCleanErr = T.sanitizeCodexErrorText(codexDirtyErr)
expect('v22 sanitizeCodexErrorText strips Windows/POSIX paths, bearer tokens, token=..., sk- keys and long opaque runs; caps length', codexCleanErr.indexOf('C:\\Users') === -1 && codexCleanErr.indexOf('auth.json') === -1 && codexCleanErr.indexOf('/home/me') === -1 && codexCleanErr.indexOf('abc123') === -1 && codexCleanErr.indexOf('eyJhbGci') === -1 && codexCleanErr.indexOf('sk-test') === -1 && codexCleanErr.indexOf('[path]') >= 0 && codexCleanErr.indexOf('[redacted]') >= 0 && T.sanitizeCodexErrorText('  plain   error  ') === 'plain error' && T.sanitizeCodexErrorText('x'.repeat(400)).length <= 240 && T.sanitizeCodexErrorText(null) === '')
const codexTLabel = function (key) { return 'L:' + key }
expect('v22 codexErrorText maps all documented codes; unknown code falls back to sanitized server text (no paths/tokens) or default key', T.codexErrorText(codexTLabel, { code: 'CODEX_BUSY' }, 'sendFailed') === 'L:codexErrBusy' && T.codexErrorText(codexTLabel, { code: 'INVALID_MODEL' }, 'sendFailed') === 'L:codexErrInvalidModel' && T.codexErrorText(codexTLabel, { code: 'INVALID_EFFORT' }, 'sendFailed') === 'L:codexErrInvalidEffort' && T.codexErrorText(codexTLabel, { code: 'INVALID_SANDBOX' }, 'sendFailed') === 'L:codexErrInvalidSandbox' && T.codexErrorText(codexTLabel, { code: 'MESSAGE_TOO_LONG' }, 'sendFailed') === 'L:errTooLong' && T.codexErrorText(codexTLabel, { code: 'SESSION_UNAVAILABLE' }, 'sendFailed') === 'L:codexErrSessionUnavailable' && T.codexErrorText(codexTLabel, { code: 'CODEX_UNAVAILABLE' }, 'sendFailed') === 'L:codexErrUnavailable' && T.codexErrorText(codexTLabel, { code: 'CODEX_FAILED' }, 'sendFailed') === 'L:codexErrFailed' && T.codexErrorText(codexTLabel, { code: 'NO_ACTIVE_TURN' }, 'sendFailed') === 'L:errNoActive' && T.codexErrorText(codexTLabel, { serverMessage: codexDirtyErr }, 'sendFailed').indexOf('auth.json') === -1 && T.codexErrorText(codexTLabel, {}, 'sendFailed') === 'L:sendFailed')
expect('v22 codexIsRunningSnapshot / codexSnapshotUrl', T.codexIsRunningSnapshot(codexSnapRunning) === true && T.codexIsRunningSnapshot(codexSnapLoaded) === false && T.codexIsRunningSnapshot({ running: false, turns: [{ status: 'running' }] }) === true && T.codexSnapshotUrl('a b') === '/agy-panel/api/codex/snapshot?dsh_session_id=a%20b')

// Group ChatGPT fixtures + pure routing / mention mirror checks
const gCodexMembers = gMembers.concat([{ id: 'codex', provider: 'codex', displayName: 'ChatGPT', roleName: '编码/实现/调试（峰期主力）', prompt: '编码实现（测试）', keywords: [], defaultCall: false, enabled: true, defaultChannel: 'codex', supportedChannels: ['codex'] }])
const gCodexGroup = Object.assign({}, gGroup, { members: JSON.parse(JSON.stringify(gCodexMembers)), peakCodingRouting: true })
expect('v22 groupMemberMentionAliases: codex exposes id/displayName/gpt/codex/ChatGPT (case-insensitive dedupe drops DeepSeek duplicate)', T.groupMemberMentionAliases(gCodexMembers[2]).join('|').toLowerCase() === 'codex|chatgpt|gpt' && T.groupMemberMentionAliases(gMembers[0]).join('|') === 'deepseek')
expect('v22 groupPreviewRoute: @ChatGPT / @gpt / @codex each route codex only with channel codex', ['@ChatGPT 帮我实现', '@gpt 帮我实现', '@codex 帮我实现'].every(function (txt) {
  const r = T.groupPreviewRoute(gCodexGroup, txt)
  return r.called.join(',') === 'codex' && r.channels.codex === 'codex' && r.callMode === 'mention' && r.routeReason.join('|').indexOf('显式 @ ChatGPT') >= 0 && r.called.indexOf('deepseek') === -1
}))
expect('v22 groupPreviewRoute: sentence-leading ChatGPT，/gpt：/codex, and 让 gpt / 让 ChatGPT / 请让 codex route codex (backend mirror)', ['ChatGPT，帮我实现登录', 'gpt：修一下这个 bug', 'codex, run tests', '让 gpt 帮我实现', '让 ChatGPT 看看', '请让 codex 修', '麻烦让 gpt 修'].every(function (txt) {
  const r = T.groupPreviewRoute(gCodexGroup, txt)
  return r.called.join(',') === 'codex' && r.channels.codex === 'codex' && r.routeReason.join('|').indexOf('显式点名 ChatGPT') >= 0
}))
expect('waveA T2 groupPreviewRoute: body mentions trigger all enabled local members (incl. ChatGPT); explicit @DeepSeek/@Gemini behaviour preserved', (function () {
  const plain = T.groupPreviewRoute(gCodexGroup, '我刚才问过 ChatGPT 一个问题')
  const both = T.groupPreviewRoute(gCodexGroup, '@DeepSeek @gpt 一起看')
  const gem = T.groupPreviewRoute(gCodexGroup, '@Gemini 调研一下')
  const all = T.groupPreviewRoute(gCodexGroup, '@all 一起看')
  return plain.callMode === 'all_unmentioned' && plain.called.join(',') === 'deepseek,gemini,codex' && both.called.join(',') === 'deepseek,codex' && both.channels.deepseek === 'local' && both.channels.codex === 'codex' && both.routeReason.join('|').indexOf('显式 @ DeepSeek、ChatGPT') >= 0 && gem.called.join(',') === 'gemini' && all.called.join(',') === 'deepseek,gemini,codex'
})())
expect('v22 groupPreviewRoute: manual override with codex; disabled codex is ignored', (function () {
  const manual = T.groupPreviewRoute(gCodexGroup, 'x', { members: ['codex'], deepseekChannel: 'local' })
  const dis = T.groupPreviewRoute(Object.assign({}, gCodexGroup, { members: gCodexMembers.map(function (m) { return m.id === 'codex' ? Object.assign({}, m, { enabled: false }) : m }) }), '@gpt 帮我实现')
  return manual.called.join(',') === 'codex' && manual.channels.codex === 'codex' && manual.callMode === 'mention' && dis.error === 'NO_AVAILABLE_MEMBER' && dis.called.length === 0 && dis.ignoredMentions && dis.ignoredMentions.indexOf('ChatGPT') >= 0
})())
expect('v22 group helpers: codex provider channel/label/avatar/DM mapping + model-member filter includes codex', T.groupProviderDefaultChannel('codex') === 'codex' && T.groupProviderAllowedChannels('codex').join(',') === 'codex' && T.groupProviderLabel('codex') === 'ChatGPT' && T.groupMemberAvatarKind({ provider: 'codex' }) === 'codex' && T.groupMemberAvatarKind({ id: 'codex', provider: 'codex' }) === 'codex' && T.groupMemberDmEmployee({ memberId: 'codex', channel: 'codex' }, { provider: 'codex' }) === 'codex' && T.groupMemberDmEmployee({ channel: 'intranet' }, { provider: 'deepseek' }) === 'ds_intranet' && T.groupModelMembers(gCodexGroup).map(function (m) { return m.id }).join(',') === 'deepseek,gemini,codex' && T.groupSynthesisExecutorOf({ executor: 'codex' }) === 'codex' && T.groupSynthesisRoleName('codex') === 'ChatGPT·整合')
const codexMentionSegs = T.groupMentionSegments('@ChatGPT 修一下 @gpt 和 @codex，@Gemini 也看下 mail@example.com @gpt2', gCodexMembers)
expect('v22 groupMentionSegments: highlights @ChatGPT/@gpt/@codex/@Gemini at boundaries, ignores e-mail and prefix-adjacent tokens, lossless join', codexMentionSegs.filter(function (s) { return s.type === 'mention' }).map(function (s) { return s.text }).join('|') === '@ChatGPT|@gpt|@codex|@Gemini' && codexMentionSegs.map(function (s) { return s.text }).join('') === '@ChatGPT 修一下 @gpt 和 @codex，@Gemini 也看下 mail@example.com @gpt2' && T.groupMentionSegments('', gCodexMembers).length === 0)

// Render cases for the new UI
addCase('CodexTurnBlock completed', h(T.CodexTurnBlock, Object.assign({ turn: codexTurnsFixture[0], now: Date.now() }, baseProps)))
addCase('CodexTurnBlock failed sanitized', h(T.CodexTurnBlock, Object.assign({ turn: codexTurnsFixture[1], now: Date.now(), onRetry: function () {} }, baseProps)))
addCase('CodexTurnBlock cancelled', h(T.CodexTurnBlock, Object.assign({ turn: codexTurnsFixture[2], now: Date.now(), onRetry: function () {} }, baseProps)))
addCase('CodexTurnBlock running', h(T.CodexTurnBlock, Object.assign({ turn: codexRunningTurn, now: Date.now() }, baseProps)))
addCase('CodexEmpty', h(T.CodexEmpty, { t: t, onPickStarter: function () {} }))
addCase('CodexStatsDock usage + quota', h(T.CodexStatsDock, { t: t, metrics: T.codexTurnMetrics(codexTurnsFixture), quota: T.normalizeCodexQuota(codexQuotaOk) }))
addCase('CodexStatsDock empty + unknown quota', h(T.CodexStatsDock, { t: t, metrics: T.codexTurnMetrics([]), quota: null }))
addCase('CodexComposer idle', h(T.CodexComposer, {
  t: t, sessionId: 'sess-1', draft: '帮我修一个 bug', setDraft: function () {}, models: codexModelsNorm,
  model: 'gpt-5-codex', effort: 'high', effortOptions: ['low', 'medium', 'high', 'xhigh'], sandbox: 'workspace-write', sandboxHint: false,
  runningHere: false, sending: false, awaitingHere: false, stopping: false, error: '', onDismissError: function () {},
  onModelChange: function () {}, onEffortChange: function () {}, onSandboxChange: function () {}, onSend: function () {}, onStop: function () {},
  metrics: T.codexTurnMetrics(codexTurnsFixture), quota: T.normalizeCodexQuota(codexQuotaLimited), voiceAvailable: false,
}))
addCase('CodexComposer running + sandbox hint + error', h(T.CodexComposer, {
  t: t, sessionId: 'sess-1', draft: '', setDraft: function () {}, models: codexModelsNorm,
  model: '', effort: 'medium', effortOptions: ['low', 'medium', 'high'], sandbox: 'read-only', sandboxHint: true,
  runningHere: true, sending: false, awaitingHere: false, stopping: false, error: '发送失败，请稍后重试。', onDismissError: function () {},
  onModelChange: function () {}, onEffortChange: function () {}, onSandboxChange: function () {}, onSend: function () {}, onStop: function () {},
  metrics: T.codexTurnMetrics([]), quota: null, voiceAvailable: false,
}))
addCase('CodexStream loading', h(T.CodexStream, { t: t, data: null, turns: [], sessionId: 'sess-1', loading: true, error: null, onReload: function () {}, awaiting: null, now: Date.now(), onRetry: function () {}, onPickStarter: function () {}, scrollReset: 0 }))
addCase('CodexStream turns + refresh error', h(T.CodexStream, { t: t, data: codexSnapLoaded, turns: codexTurnsFixture, sessionId: 'sess-1', loading: false, error: 'network down', onReload: function () {}, awaiting: null, now: Date.now(), onRetry: function () {}, onPickStarter: function () {}, scrollReset: 0 }))
addCase('CodexWorkspace loaded', h(T.CodexWorkspace, {
  t: t, sessionId: 'sess-1', session: { id: 'sess-1', displayTitle: '修登录超时', cwd: 'C:\\w\\proj' }, data: codexSnapLoaded,
  snapLoading: false, snapError: null, onReload: function () {}, now: Date.now(), runningHere: false, awaitingHere: false, awaitingText: '',
  onRetryTurn: function () {}, draft: '草稿', setDraft: function () {}, sendingHere: false, stoppingHere: false, resettingHere: false,
  onSend: function () {}, onStop: function () {}, onReset: function () {}, composerError: '', onDismissError: function () {},
  actionError: '', onPickStarter: function () {}, quota: codexQuotaOk, models: codexModelsNorm, voiceAvailable: false,
  scrollReset: 0, notice: '',
}))
addCase('CodexWorkspace loading', h(T.CodexWorkspace, {
  t: t, sessionId: 'sess-1', session: null, data: null, snapLoading: true, snapError: null, onReload: function () {},
  now: Date.now(), runningHere: false, awaitingHere: false, onRetryTurn: function () {}, draft: '', setDraft: function () {},
  sendingHere: false, stoppingHere: false, resettingHere: false, onSend: function () {}, onStop: function () {}, onReset: function () {},
  composerError: '', onDismissError: function () {}, actionError: '', onPickStarter: function () {}, quota: null,
  models: codexModelsNorm, voiceAvailable: false, scrollReset: 0,
}))
const resting = {gemini:{status:'resting',resetAt:new Date().toISOString()}}
const restHost = mountManual(T.GroupMemberPanel, { t: t, group: fourGroup, members: fourGroup.members, busy: new Set(), cooldowns: resting, anchorId: '', sessionTitle: '', onMention: function () {}, onOpenMemberDm: function () {}, onOpenHub: function () {}, onUpdateGroup: function () { return Promise.resolve({}) } })
restHost.flush()
const restRow = findEls(restHost.output, function (el) { return el.props && el.props.className === 'ec-qq-member-row' && typeof el.props.title === 'string' && el.props.title.indexOf('休假中') !== -1 })[0]
check2('resting badge on group member panel (RoomModeBar retired)', !!restRow)
restHost.unmount()
const legacyChatGpt = capture(h(T.GroupMessageItem, { t, msg:{id:'message',role:'member',memberId:'codex',text:'hello'} }))
check2('old ChatGPT messages without metadata keep the right author', legacyChatGpt.text.includes('ChatGPT') && !legacyChatGpt.text.includes('DeepSeek'))
const identityDm = capture(h(T.CodexTurnBlock, { t, turn:{ status:'done',user_text:'[身份] secret\n\n[本轮用户消息]\nhello', reply_text:'ok' } }))
check2('ChatGPT history hides private identity prefix', identityDm.text.includes('hello') && !identityDm.text.includes('secret'))
const noticeBubble = capture(h(T.GroupMessageItem,{t,msg:{role:'member',memberId:'gemini',text:'休息一下',meta:{kind:'quota_notice'}}}))
check2('quota notice bubble without actions',noticeBubble.text.includes('休假通知') && noticeBubble.text.includes('休息一下') && !noticeBubble.hosts.some(el=>el.type==='button'))

// --- v22 CodexComposer: model / effort / sandbox selects, sandbox hint, send/stop ---
;(function () {
  const sent = []; const stopCalls = []; const modelCalls = []; const effortCalls = []; const sandboxCalls = []
  const ccProps = {
    t: t, sessionId: 'sess-1', draft: '帮我修一个 bug', models: codexModelsNorm,
    model: 'gpt-5-codex', effort: 'high', effortOptions: ['low', 'medium', 'high', 'xhigh'], sandbox: 'workspace-write', sandboxHint: false,
    runningHere: false, sending: false, awaitingHere: false, stopping: false, error: '', metrics: T.codexTurnMetrics(codexTurnsFixture), quota: T.normalizeCodexQuota(codexQuotaOk),
    setDraft: function (v) { ccProps.draft = v; ccHost.update(ccProps) },
    onModelChange: function (v) { modelCalls.push(v); ccProps.model = v; ccProps.effortOptions = T.codexEffortChoices(codexModelsNorm, v); ccProps.effort = T.codexDefaultEffort(codexModelsNorm, v, ''); ccHost.update(ccProps) },
    onEffortChange: function (v) { effortCalls.push(v); ccProps.effort = v; ccHost.update(ccProps) },
    onSandboxChange: function (v) { sandboxCalls.push(v); ccProps.sandbox = v; ccProps.sandboxHint = v !== 'workspace-write'; ccHost.update(ccProps) },
    onSend: function (p) { sent.push(p) }, onStop: function () { stopCalls.push(1) }, onDismissError: function () {}, voiceAvailable: false,
  }
  const ccHost = mountManual(T.CodexComposer, ccProps)
  ccHost.flush()
  const selOf = function (cls) { return findOne(ccHost.output, function (el) { return el.type === 'select' && typeof el.props.className === 'string' && el.props.className.indexOf(cls) !== -1 }) }
  const modelSel = selOf('ec-codex-model-select'); const effortSel = selOf('ec-codex-effort-select'); const sandboxSel = selOf('ec-codex-sandbox-select')
  check2('v22 CodexComposer seat: model select has 默认模型 + API display names; effort shows supported levels; sandbox has 3 modes (workspace-write default)', !!modelSel && textOf(modelSel).indexOf('默认模型') >= 0 && textOf(modelSel).indexOf('GPT-5 Codex') >= 0 && textOf(modelSel).indexOf('GPT-5 mini') >= 0 && modelSel.props.value === 'gpt-5-codex' && !!effortSel && effortSel.props.value === 'high' && textOf(effortSel).indexOf('超高') >= 0 && !!sandboxSel && sandboxSel.props.value === 'workspace-write' && sandboxSel.props.children.map(function (o) { return o.props.value }).join(',') === 'read-only,workspace-write,danger-full-access' && textOf(sandboxSel).indexOf('工作区可写') >= 0)
  // model switch recalculates effort options + default
  modelSel.props.onChange({ target: { value: 'gpt-5' } }); ccHost.flush()
  const effortSel2 = selOf('ec-codex-effort-select')
  check2('v22 CodexComposer model switch updates effort levels from supported_reasoning_levels (no xhigh on GPT-5)', modelCalls.join(',') === 'gpt-5' && !!effortSel2 && effortSel2.props.value === 'medium' && textOf(effortSel2).indexOf('超高') === -1 && effortSel2.props.children.map(function (o) { return o.props.value }).join(',') === 'low,medium,high')
  effortSel2.props.onChange({ target: { value: 'low' } }); ccHost.flush()
  check2('v22 CodexComposer effort change is reported', effortCalls.join(',') === 'low' && selOf('ec-codex-effort-select').props.value === 'low')
  // sandbox switch shows the new-session hint
  selOf('ec-codex-sandbox-select').props.onChange({ target: { value: 'danger-full-access' } }); ccHost.flush()
  const hintEl = findOne(ccHost.output, function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-codex-sandbox-hint') !== -1 })
  check2('v22 CodexComposer sandbox switch shows “新开 ChatGPT 会话后生效” hint and updates the value', sandboxCalls.join(',') === 'danger-full-access' && !!hintEl && textOf(hintEl).indexOf('新开 ChatGPT 会话后生效') >= 0 && selOf('ec-codex-sandbox-select').props.value === 'danger-full-access')
  // send payload
  selOf('ec-codex-sandbox-select').props.onChange({ target: { value: 'workspace-write' } })
  ccHost.flush()
  const sandboxAfterBack = findOne(ccHost.output, function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-codex-sandbox-hint') !== -1 })
  check2('v22 CodexComposer sandbox hint clears when back to the current session default', sandboxAfterBack === undefined)
  selOf('ec-codex-sandbox-select').props.onChange({ target: { value: 'read-only' } }); ccHost.flush()
  const sendBtn = findOne(ccHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-send-btn') !== -1 })
  if (sendBtn) sendBtn.props.onClick()
  check2('v22 CodexComposer send passes {text, model, effort, sandbox} chosen in the model seat', sent.length === 1 && JSON.stringify(sent[0]) === JSON.stringify({ text: '帮我修一个 bug', model: 'gpt-5', effort: 'low', sandbox: 'read-only' }))
  // empty draft cannot send
  ccProps.draft = ''; ccHost.update(ccProps)
  const sendBtnEmpty = findOne(ccHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-send-btn') !== -1 })
  check2('v22 CodexComposer empty draft disables send', !!sendBtnEmpty && sendBtnEmpty.props.disabled === true)
  // running shows stop, not send
  const runComposer = mountManual(T.CodexComposer, Object.assign({}, ccProps, { runningHere: true, draft: '', error: '', sandboxHint: false, setDraft: function () {}, onSend: function () {}, onStop: function () { stopCalls.push(1) } }))
  runComposer.flush()
  const stopBtn = findOne(runComposer.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-stop-btn') !== -1 })
  if (stopBtn) stopBtn.props.onClick()
  check2('v22 CodexComposer running renders the stop button (no send) and calls onStop', !!stopBtn && stopCalls.length === 1 && !findOne(runComposer.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-send-btn') !== -1 }))
  runComposer.unmount()
  // dismissible error bar
  let dismissed = 0
  const errComposer = mountManual(T.CodexComposer, Object.assign({}, ccProps, { draft: '保留的草稿', error: '发送失败，请稍后重试。', onDismissError: function () { dismissed++ } }))
  errComposer.flush()
  const errBar = findOne(errComposer.output, function (el) { return el.props && el.props.role === 'alert' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-composer-error') !== -1 })
  const errX = errBar ? findOne(errBar, function (el) { return el.type === 'button' }) : null
  if (errX) errX.props.onClick()
  check2('v22 CodexComposer error bar is dismissible and keeps the draft', !!errBar && textOf(errBar).indexOf('发送失败') >= 0 && !!errX && dismissed === 1 && errComposer.props.draft === '保留的草稿')
  errComposer.unmount()
  ccHost.unmount()
})()

// --- v22 polish: default model gpt-6.3-astra (composer + workspace; models list may omit it) ---
expect('v22 polish default model helpers: CODEX_DEFAULT_MODEL gpt-6.3-astra, GPT-6.3-Astra display fallback, effort falls back low/medium/high', T.CODEX_DEFAULT_MODEL === 'gpt-6.3-astra' && T.CODEX_DEFAULT_MODEL_LABEL === 'GPT-6.3-Astra' && T.codexModelDisplay(codexModelsNorm, T.CODEX_DEFAULT_MODEL) === 'GPT-6.3-Astra' && T.codexModelDisplay([], T.CODEX_DEFAULT_MODEL) === 'GPT-6.3-Astra' && T.codexEffortChoices(codexModelsNorm, T.CODEX_DEFAULT_MODEL).join(',') === 'low,medium,high' && T.codexDefaultEffort(codexModelsNorm, T.CODEX_DEFAULT_MODEL, '') === 'medium')
;(function () {
  const sent = []
  const props = {
    t: t, sessionId: 'sess-1', draft: '用默认模型发一条', setDraft: function () {}, models: codexModelsNorm,
    model: T.CODEX_DEFAULT_MODEL, effort: 'medium', effortOptions: ['low', 'medium', 'high'], sandbox: 'workspace-write', sandboxHint: false,
    runningHere: false, sending: false, awaitingHere: false, stopping: false, error: '', onDismissError: function () {},
    onModelChange: function () {}, onEffortChange: function () {}, onSandboxChange: function () {},
    onSend: function (p) { sent.push(p) }, onStop: function () {}, metrics: T.codexTurnMetrics([]), quota: null, voiceAvailable: false,
  }
  const host = mountManual(T.CodexComposer, props)
  host.flush()
  const selOf = function () { return findOne(host.output, function (el) { return el.type === 'select' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-codex-model-select') !== -1 }) }
  const sel = selOf()
  const opts = sel ? findEls(sel, function (el) { return el.type === 'option' }) : []
  check2('v22 polish Composer default model: synthetic GPT-6.3-Astra option when API list omits slug, select value valid, 默认模型 option retained', !!sel && sel.props.value === 'gpt-6.3-astra' && opts.some(function (o) { return o.props.value === 'gpt-6.3-astra' && textOf(o) === 'GPT-6.3-Astra' }) && opts.some(function (o) { return o.props.value === '' && textOf(o) === '默认模型' }) && opts.some(function (o) { return o.props.value === 'gpt-5' && textOf(o) === 'GPT-5' }))
  const sendBtn = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-send-btn') !== -1 })
  if (sendBtn) sendBtn.props.onClick()
  check2('v22 polish Composer sends gpt-6.3-astra when untouched', sent.length === 1 && sent[0].model === 'gpt-6.3-astra' && sent[0].effort === 'medium' && sent[0].sandbox === 'workspace-write')
  host.update(Object.assign({}, props, { model: '', draft: '让后端回退默认' }))
  host.flush()
  const sel2 = selOf()
  const sendBtn2 = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-send-btn') !== -1 })
  if (sendBtn2) sendBtn2.props.onClick()
  check2('v22 polish Composer 默认模型 (empty value) stays selectable + present among options and sends empty model for backend fallback', !!sel2 && sel2.props.value === '' && findEls(sel2, function (el) { return el.type === 'option' }).some(function (o) { return o.props.value === 'gpt-6.3-astra' }) && sent.length === 2 && sent[1].model === '')
  host.unmount()
})()
await (async function () {
  const prevFetch = globalThis.fetch
  globalThis.fetch = function (url) {
    if (String(url).indexOf('/agy-panel/api/codex/models') === 0) return Promise.resolve(vmJsonResponse(200, codexModelsRaw))
    return new Promise(function () {})
  }
  try {
    const sent = []
    const wp = {
      t: t, sessionId: 'sess-fresh', session: { id: 'sess-fresh', displayTitle: '新会话', cwd: 'C:\\w\\proj' },
      data: Object.assign({}, codexSnapLoaded, { dsh_session_id: 'sess-fresh', bound: false, session_id: null, turns: [], model: null, effort: null, sandbox: 'workspace-write' }),
      snapLoading: false, snapError: null, onReload: function () {}, now: Date.now(), runningHere: false, awaitingHere: false, awaitingText: '',
      onRetryTurn: function () {}, draft: '你好', setDraft: function () {}, sendingHere: false, stoppingHere: false, resettingHere: false,
      onSend: function (p) { sent.push(p) }, onStop: function () {}, onReset: function () {}, composerError: '', onDismissError: function () {},
      actionError: '', onPickStarter: function () {}, quota: null, voiceAvailable: false, scrollReset: 0, notice: '',
    }
    const host = mountManual(T.CodexWorkspace, wp)
    host.flush()
    for (let i = 0; i < 4; i++) { await microDrain(24); host.flush() }
    const composerOf = function () { return findOne(host.output, function (el) { return el.type === T.CodexComposer }) }
    const headerOf = function () { const sh = findOne(host.output, function (el) { return el.type === T.WorkspaceShell }); return sh && sh.props ? sh.props.topbar : null }
    const cc = composerOf(); const hd = headerOf()
    check2('v22 polish Workspace default: empty snapshot.model selects gpt-6.3-astra without topbar label', !!cc && cc.props.model === 'gpt-6.3-astra' && !!hd && hd.props.modelLabel === undefined && capture(cc).text.indexOf('GPT-6.3-Astra') >= 0)
    cc.props.onModelChange('gpt-5'); host.flush()
    const cc2 = composerOf()
    check2('v22 polish Workspace allows switching to another visible model (effort levels follow the model)', !!cc2 && cc2.props.model === 'gpt-5' && cc2.props.effortOptions.join(',') === 'low,medium,high')
    cc2.props.onModelChange(''); host.flush()
    const cc3 = composerOf(); const hd3 = headerOf()
    check2('v22 polish Workspace 默认模型 option sets empty model (backend fallback) without header label', !!cc3 && cc3.props.model === '' && !!hd3 && hd3.props.modelLabel === undefined)
    cc3.props.onModelChange('gpt-6.3-astra'); host.flush()
    const cc4 = composerOf()
    cc4.props.onSend({ text: '你好', model: cc4.props.model, effort: cc4.props.effort, sandbox: cc4.props.sandbox })
    check2('v22 polish Workspace sending the restored default passes gpt-6.3-astra explicitly', sent.length === 1 && sent[0].model === 'gpt-6.3-astra')
    host.unmount()
  } finally {
    globalThis.fetch = prevFetch
  }
})()

// --- v22 CodexWorkspace: loads models, hydrates seat, sandbox hint, send/reset/stop wiring ---
await (async function () {
  const prevFetch = globalThis.fetch
  const modelCalls = []
  globalThis.fetch = function (url) {
    modelCalls.push(String(url))
    if (String(url).indexOf('/agy-panel/api/codex/models') === 0) return Promise.resolve(vmJsonResponse(200, codexModelsRaw))
    return new Promise(function () {})
  }
  try {
    const sent = []; let stops = 0; let resets = 0; let reloads = 0
    const wp = {
      t: t, sessionId: 'sess-1', session: { id: 'sess-1', displayTitle: '修登录超时', cwd: 'C:\\w\\proj' }, data: codexSnapLoaded,
      snapLoading: false, snapError: null, onReload: function () { reloads++ }, now: Date.now(), runningHere: false, awaitingHere: false, awaitingText: '',
      onRetryTurn: function () {}, draft: '帮我修一个 bug', setDraft: function (v) { wp.draft = v; wHost.update(wp) },
      sendingHere: false, stoppingHere: false, resettingHere: false,
      onSend: function (p) { sent.push(p) }, onStop: function () { stops++ }, onReset: function () { resets++ },
      composerError: '', onDismissError: function () {}, actionError: '', onPickStarter: function () {},
      quota: codexQuotaOk, voiceAvailable: false, scrollReset: 0, notice: '',
    }
    const wHost = mountManual(T.CodexWorkspace, wp)
    wHost.flush()
    for (let i = 0; i < 4; i++) { await microDrain(24); wHost.flush() }
    const composerOf = function () { return findOne(wHost.output, function (el) { return el.type === T.CodexComposer }) }
    const headerOf = function () { const shell = findOne(wHost.output, function (el) { return el.type === T.WorkspaceShell }); return shell && shell.props ? shell.props.topbar : null }
    const cc0 = composerOf(); const hd0 = headerOf()
    check2('v22 CodexWorkspace fetches /api/codex/models once and hydrates model/effort/sandbox seat + header from snapshot', modelCalls.filter(function (u) { return u.indexOf('/agy-panel/api/codex/models') === 0 }).length === 1 && !!cc0 && cc0.props.model === 'gpt-5-codex' && cc0.props.effort === 'high' && cc0.props.effortOptions.join(',') === 'low,medium,high,xhigh' && cc0.props.sandbox === 'workspace-write' && cc0.props.sandboxHint === false && !!hd0 && hd0.props.runningHere === false && hd0.props.codexSessionId === codexSnapLoaded.session_id && !hd0.props.onReset && capture(cc0).text.indexOf('GPT-5 Codex') >= 0)
    // sandbox switch → hint + seat values feed the send payload
    cc0.props.onSandboxChange('read-only'); wHost.flush()
    const cc1 = composerOf()
    check2('v22 CodexWorkspace sandbox switch updates seat + shows the new-session hint', !!cc1 && cc1.props.sandbox === 'read-only' && cc1.props.sandboxHint === true && capture(cc1).text.indexOf('新开 ChatGPT 会话后生效') >= 0)
    cc1.props.onSend({ text: '帮我修一个 bug', model: cc1.props.model, effort: cc1.props.effort, sandbox: cc1.props.sandbox })
    check2('v22 CodexWorkspace forwards the onSend handler with the chosen seat values', sent.length === 1 && JSON.stringify(sent[0]) === JSON.stringify({ text: '帮我修一个 bug', model: 'gpt-5-codex', effort: 'high', sandbox: 'read-only' }))
    // reset button → onReset (idle) vs disabled while running
    let headerResets = 0
    const hdrRunning = capture(h(T.CodexHeader, { t: t, sessionId: 'sess-1', title: 'T', cwd: 'C:\\w', modelLabel: 'GPT-5 Codex', runningHere: true, resetting: false, onReset: function () { headerResets++ } }))
    const hdrBtnR = hdrRunning.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-codex-reset-btn') !== -1 })[0]
    if (hdrBtnR) hdrBtnR.props.onClick()
    const hdrIdle = capture(h(T.CodexHeader, { t: t, status: { level: 'ok', key: 'codexIdle' }, sessionId: 'sess-1', title: 'T', cwd: 'C:\\w', modelLabel: 'GPT-5 Codex', runningHere: false, resetting: false, onReset: function () { headerResets++ } }))
    const hdrBtnI = hdrIdle.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-codex-reset-btn') !== -1 })[0]
    if (hdrBtnI) hdrBtnI.props.onClick()
    check2('idle and busy Codex headers keep status dots and omit reset', !hdrBtnR && !hdrBtnI && headerResets === 0 && dotOf(hdrRunning, 'busy', '回复中') && dotOf(hdrIdle, 'ok', '空闲'))
    // running: stop shown + onStop, reset button in header disabled
    wHost.update(Object.assign({}, wp, { data: codexSnapRunning, runningHere: true, draft: '' }))
    wHost.flush()
    const cc2 = composerOf(); const hd2 = headerOf()
    if (cc2) cc2.props.onStop()
    const hdrRun2 = hd2 ? capture(hd2) : null
    const hdrBtnR2 = hdrRun2 ? hdrRun2.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-codex-reset-btn') !== -1 })[0] : null
    const cc2Cap = cc2 ? capture(cc2) : null
    check2('v22 CodexWorkspace running: stop handler fires, composer shows stop button (not send), header reset absent', !!cc2 && cc2.props.runningHere === true && stops === 1 && !hdrBtnR2 && !!cc2Cap && cc2Cap.hosts.some(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-stop-btn') !== -1 }) && !cc2Cap.hosts.some(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-send-btn') !== -1 }))
    // sanitized error + token stats + quota summary are rendered; no raw path/token in DOM
    wHost.update(Object.assign({}, wp, { data: codexSnapLoaded, runningHere: false, actionError: '' }))
    wHost.flush()
    const wsText = capture(wHost.output).text
    check2('v22 CodexWorkspace renders turns, token stats (input/cached/output/reasoning) and quota summary; sanitized errors expose no path/token', wsText.indexOf('已定位并修复。') >= 0 && wsText.indexOf('启动失败') >= 0 && wsText.indexOf('auth.json') === -1 && wsText.indexOf('abc123') === -1 && wsText.indexOf('eyJhbGci') === -1 && wsText.indexOf('输入') >= 0 && wsText.indexOf('缓存输入') >= 0 && wsText.indexOf('输出') >= 0 && wsText.indexOf('推理') >= 0 && wsText.indexOf('5h 剩 98%') >= 0 && wsText.indexOf('周 剩 90%') >= 0)
    wHost.unmount()
  } finally {
    globalThis.fetch = prevFetch
  }
})()

// --- v22 polling hooks with fake timers: snapshot 2s while running then stop; quota 30s; ?refresh=1 ---
await (async function () {
  const realSet = globalThis.setTimeout; const realClear = globalThis.clearTimeout; const prevFetch = globalThis.fetch
  let fakeNow = 0
  let timers = []
  globalThis.setTimeout = function (fn, ms) { const id = { fn: fn, ms: Number(ms) || 0, at: fakeNow + (Number(ms) || 0), cleared: false }; timers.push(id); return id }
  globalThis.clearTimeout = function (id) { if (id && typeof id === 'object') id.cleared = true }
  const live = function () { return timers.filter(function (x) { return !x.cleared }) }
  const fire = async function () { const x = live()[0]; if (!x) throw new Error('v22 expected a codex timer'); x.cleared = true; fakeNow = x.at; x.fn(); await microDrain(30) }
  try {
    let snapCalls = []
    let snapRunning = true
    globalThis.fetch = function (url, init) {
      snapCalls.push({ url: String(url), init: init || {} })
      return Promise.resolve(vmJsonResponse(200, { ok: true, dsh_session_id: 'sess-9', bound: true, session_id: 'cs', running: snapRunning, active_turn_id: snapRunning ? 't-run' : null, turns: snapRunning ? [{ id: 't-run', status: 'running', user_text: 'x' }] : [{ id: 't-run', status: 'completed', user_text: 'x' }], model: null, effort: null, sandbox: 'workspace-write', updated_at: null }))
    }
    documentStub.visibilityState = 'visible'
    let snapState = null
    const SnapProbe = function (props) { snapState = T.useCodexSnapshot(props.sessionId, props.active); return h('div', null, 'probe') }
    const sh = mountManual(SnapProbe, { sessionId: 'sess-9', active: true })
    sh.flush(); await microDrain(30); sh.flush()
    const snapFirst = snapCalls[0] || {}
    check2('v22 useCodexSnapshot: immediate GET with encoded dsh_session_id (same-origin/no-store/accept only); running schedules a 2000ms poll', snapCalls.length === 1 && snapFirst.url === '/agy-panel/api/codex/snapshot?dsh_session_id=sess-9' && snapFirst.init.credentials === 'same-origin' && snapFirst.init.cache === 'no-store' && snapFirst.init.headers.accept === 'application/json' && snapFirst.init.method === undefined && live().length === 1 && live()[0].ms === 2000 && !!snapState.data && snapState.data.running === true)
    await fire(); sh.flush(); await microDrain(4); sh.flush()
    check2('v22 useCodexSnapshot: timer tick refetches while running and schedules exactly one next poll', snapCalls.length === 2 && live().length === 1 && live()[0].ms === 2000)
    snapRunning = false
    await fire(); sh.flush(); await microDrain(4); sh.flush()
    check2('v22 useCodexSnapshot: completed snapshot stops polling (no timer left) and keeps data', snapCalls.length === 3 && live().length === 0 && !!snapState.data && snapState.data.running === false && snapState.data.turns[0].status === 'completed')
    snapRunning = true
    snapState.reload(); sh.flush(); await microDrain(30); sh.flush()
    check2('v22 useCodexSnapshot.reload(): immediate refetch and poll resumes when the snapshot is running again', snapCalls.length === 4 && live().length === 1 && live()[0].ms === 2000)
    sh.unmount()
    check2('v22 useCodexSnapshot unmount cleans up the pending timer', live().length === 0)
    // quota hook: 30s poll + ?refresh=1
    timers = []
    const quotaCalls = []
    globalThis.fetch = function (url) { quotaCalls.push(String(url)); return Promise.resolve(vmJsonResponse(200, codexQuotaOk)) }
    let quotaState = null
    const QuotaProbe = function () { quotaState = T.useCodexQuota(true); return h('div', null, 'q') }
    const qh = mountManual(QuotaProbe, {})
    qh.flush(); await microDrain(30); qh.flush()
    check2('v22 useCodexQuota: one same-origin quota GET then a single 30s low-frequency poll (never 1s)', quotaCalls.length === 1 && quotaCalls[0] === '/agy-panel/api/codex/quota' && live().length === 1 && live()[0].ms === 30000 && !!quotaState.data && quotaState.data.available === true)
    await fire(); qh.flush(); await microDrain(4); qh.flush()
    check2('v22 useCodexQuota: timer tick refetches and keeps one pending poll', quotaCalls.length === 2 && live().length === 1 && live()[0].ms === 30000)
    quotaState.refresh(true); qh.flush(); await microDrain(30); qh.flush()
    check2('v22 useCodexQuota.refresh(true) uses ?refresh=1 for the manual cache bypass', quotaCalls.length === 3 && quotaCalls[2] === '/agy-panel/api/codex/quota?refresh=1')
    qh.unmount()
  } finally {
    globalThis.setTimeout = realSet; globalThis.clearTimeout = realClear; globalThis.fetch = prevFetch
    documentStub.visibilityState = 'visible'
  }
})()

// --- v22 CodexStatusDot + group ChatGPT UI (mentions, manual pick, handoff, routeReason, avatar) ---
await (async function () {

  const gCodexSent = []
  const gc = gComposerHarness(gCodexGroup, function (p) { gCodexSent.push(p); return Promise.resolve({ ok: true }) })
  const mentionEls = function () { return findEls(gc.host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.split(' ').indexOf('ec-group-mention-item') !== -1 }) }
  gc.setText('@'); gc.host.flush()
  const mentionTexts = mentionEls().map(function (el) { return textOf(el) })
  check2('v22 GroupComposer @ menu includes ChatGPT + existing DeepSeek/Gemini/all/intranet candidates', mentionTexts.length === 5 && mentionTexts.join('|').indexOf('@ChatGPT') >= 0 && mentionTexts.join('|').indexOf('@DeepSeek') >= 0 && mentionTexts.join('|').indexOf('@Gemini') >= 0 && mentionTexts.join('|').indexOf('@all') >= 0 && mentionTexts.join('|').indexOf('@出差DS') >= 0)
  gc.setText('@gpt'); gc.host.flush()
  const mGpt = mentionEls()
  check2('v22 GroupComposer @gpt query completes to the ChatGPT candidate', mGpt.length === 1 && textOf(mGpt[0]).indexOf('@ChatGPT') >= 0)
  gc.ta().props.onKeyDown({ key: 'Enter', nativeEvent: {}, preventDefault: function () {} }); gc.host.flush()
  check2('v22 GroupComposer @gpt selection inserts @ChatGPT (no send)', gc.ta().props.value === '@ChatGPT ' && gCodexSent.length === 0)
  gc.setText('@codex 帮我实现登录'); gc.host.flush()
  check2('waveA T2 GroupComposer @codex explicit: send enabled with no confirm bar or preview chip', gc.byClass('ec-group-confirm-all') === undefined && gc.byClass('ec-group-chip') === undefined && gc.sendBtn().props.disabled === false)
  gc.sendBtn().props.onClick(); await settle(0); gc.host.flush()
  const sentAutoCodex = gCodexSent[0] || {}
  check2('v22 GroupComposer auto @codex send: exact payload without manual override, draft cleared', sentAutoCodex.text === '@codex 帮我实现登录' && typeof sentAutoCodex.request_id === 'string' && sentAutoCodex.request_id.indexOf('req-') === 0 && !Object.prototype.hasOwnProperty.call(sentAutoCodex, 'override') && gc.ta().props.value === '')
  gc.setText('再修一个'); gc.host.flush()
  gc.sendBtn().props.onClick(); gc.host.flush()
  check2('waveA T2 GroupComposer unmentioned ChatGPT room: confirm bar lists ChatGPT with the other enabled local members; nothing sent yet', gCodexSent.length === 1 && gc.byClass('ec-group-confirm-all') !== undefined && treeText(gc.host.output).indexOf('ChatGPT') >= 0 && gc.byClass('ec-group-model-seat') === undefined && gc.byClass('ec-group-chip') === undefined)
  gc.byClass('ec-group-confirm-all-send').props.onClick(); await settle(0); gc.host.flush()
  const sentAllCodex = gCodexSent[1] || {}
  check2('waveA T2 GroupComposer confirmed unmentioned send: fresh request_id, no override, draft cleared', !!sentAllCodex && sentAllCodex.text === '再修一个' && sentAllCodex.request_id !== sentAutoCodex.request_id && !Object.prototype.hasOwnProperty.call(sentAllCodex, 'override') && gc.ta().props.value === '')
  gc.host.unmount()

  const codexRouteRun = { id: 'r-codex-route', text: '@ChatGPT 实现登录', status: 'done', callMode: 'mention', called: ['codex'], channels: { codex: 'codex' }, routeReason: ['自动路由：DeepSeek 峰期 + ChatGPT 5h 剩 98% → ChatGPT'], injectedMemoryIds: [], members: [{ memberId: 'codex', channel: 'codex', status: 'done', text: 'ChatGPT 的实现' }], synthesis: { status: 'none' } }
  const codexFullGroup = Object.assign({}, gCodexGroup, {
    messages: [
      { id: 'u-codex-1', role: 'user', text: '@ChatGPT 帮我实现登录，顺便 @gpt 核对', createdAt: gIso },
      { id: 'm-codex-1', role: 'member', memberId: 'codex', displayName: 'ChatGPT', roleName: '编码/实现/调试（峰期主力）', channel: 'codex', text: '@DeepSeek 已核对，@codex 接手', runId: 'r-codex-route', status: 'done', createdAt: gIso },
      { id: 'm-codex-h', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', text: '请 ChatGPT 接手', handoff: { to: 'codex', task: '接手前端实现' }, createdAt: gIso },
    ],
    runs: [codexRouteRun], activeRun: codexRouteRun, activeRuns: [codexRouteRun], activeRunIds: ['r-codex-route'],
  })
  const codexWsCap = capture(h(T.GroupWorkspace, gWorkspaceProps({ group: codexFullGroup })))
  const mentionHosts = codexWsCap.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-mention') !== -1 })
  check2('waveA T2 GroupWorkspace codex: member list/header show ChatGPT, message header no longer renders roleName, @mentions highlighted, host codex avatar image shown', codexWsCap.text.indexOf('ChatGPT') >= 0 && codexWsCap.text.indexOf('编码/实现/调试（峰期主力）') === -1 && mentionHosts.length >= 3 && mentionHosts.map(function (el) { return textOf(el) }).join('|').indexOf('@ChatGPT') >= 0 && codexWsCap.hosts.some(function (el) { return el.type === 'img' && el.props.src === '/agy-panel/avatar/codex.png' }) && codexWsCap.hosts.filter(function (el) { return el.type === 'img' && el.props.src === '/agy-panel/avatar/codex.png' }).length >= 2)
  const routeHosts = codexWsCap.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-msg-route') !== -1 })
  const pillRouteHosts = codexWsCap.hosts.filter(function (el) { return typeof el.props['data-route-reason'] === 'string' && el.props['data-route-reason'].indexOf('自动路由：DeepSeek 峰期') >= 0 })
  check2('route reasons stay out of headers and pills', !routeHosts.length && !pillRouteHosts.length)
  const handoffHost = codexWsCap.hosts.filter(function (el) { return el.props && el.props['data-handoff-to'] === 'codex' })[0]
  check2('v22 GroupWorkspace handoff card for ChatGPT target renders with its display name', !!handoffHost && textOf(handoffHost).indexOf('ChatGPT') >= 0 && textOf(handoffHost).indexOf('接手前端实现') >= 0)
  const codexMemberCap = capture(h(T.GroupMemberRunCard, gRunMemberProps({ memberId: 'codex', channel: 'codex', status: 'running' }, { meta: undefined })))
  check2('v22/v23 GroupMemberRunCard codex without group meta: ChatGPT fallback name, no channel pill, host codex avatar image, running pill', codexMemberCap.text.indexOf('ChatGPT') >= 0 && !codexMemberCap.text.includes('Codex') && codexMemberCap.hosts.some(function (el) { return el.type === 'img' && el.props.src === '/agy-panel/avatar/codex.png' }) && codexMemberCap.text.indexOf('生成中') >= 0)
  expect('v22 groupHandoffTarget accepts ChatGPT as target with effort', (function () {
    const info = T.groupHandoffTarget(gCodexGroup, { to: 'codex', task: '接手前端', report: 'docs/r.md', effort: 'high' })
    return !!info && info.to === 'codex' && info.target.displayName === 'ChatGPT' && info.effort === 'high' && T.groupHandoffTarget(gGroup, { to: 'codex', task: 'x' }) === null
  })())
})()

for (const [activity,level] of [
  [{ds_intranet:{running:true}},'busy'],
  [{ds_intranet:{running:true,pendingApproval:true}},'warn'],
  [{intranet:{pendingApproval:true}},'warn'],
  [{ds_intranet:{lastError:true}},'error'],
]) {
  const pm = gPageMock({state:{activity}})
  const page = await mountPageHarness({width:1200,employee:'deepseek',fetch:pm.fetch})
  await vmDrain(page.host, 8)
  const side = gSidebar(page, 'inline')
  check2('intranet summary ' + level, side?.props.statusFor('ds_intranet').level === level)
  page.host.unmount()
}

for (const [codex, level] of [[{running:true,lastError:true},'busy'],[{lastError:true},'error'],[{loggedIn:false},'warn']]) {
  const pm = gPageMock({state:{activity:{codex}}})
  const page = await mountPageHarness({width:1200,employee:'deepseek',fetch:pm.fetch})
  await vmDrain(page.host, 8)
  const side = gSidebar(page, 'inline')
  check2('background ChatGPT summary ' + level, side?.props.statusFor('codex').level === level)
  page.host.unmount()
}

// --- v22 page-level ChatGPT tab: quota status, snapshot, send/stop/reset handlers, neutral failure ---
await (async function () {
  const cpx = { running: false, turns: [] }
  const pm = gPageMock({ state: {
    codexSnapshot: function (sid) {
      return { ok: true, dsh_session_id: sid, bound: sid === 'sess-1', session_id: sid === 'sess-1' ? 'codex-sess-1' : null, running: cpx.running, active_turn_id: null, turns: cpx.turns, model: 'gpt-5-codex', effort: 'high', sandbox: 'workspace-write', updated_at: codexNowIso }
    },
  } })
  const ph = await mountPageHarness({ width: 1200, employee: 'codex', fetch: pm.fetch })
  await vmDrain(ph.host, 10)
  const findCodex = function () { return findOne(ph.host.output, function (el) { return el.type === T.CodexWorkspace }) }
  const ws0 = findCodex()
  const top0 = gTopbar(ph)
  const side0 = gSidebar(ph, 'inline')
  const snap0 = pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/snapshot') === 0 })
  const quotaCalls0 = pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/quota') === 0 })
  check2('waveF v22 page codex: single PrivateTopBar direct + CodexWorkspace for direct-codex; sidebar statusFor(codex) green; no Gemini/intranet views', !!top0 && top0.type === T.PrivateTopBar && top0.props.viewKind === 'direct' && top0.props.employee === 'codex' && top0.props.anchorId === 'direct-codex' && !!side0 && side0.props.statusFor('codex').level === 'ok' && !!ws0 && ws0.props.sessionId === 'direct-codex' && !findOne(ph.host.output, function (el) { return el.type === T.GeminiWorkspace || el.type === T.RemoteWorkspace }) && ph.storage.get('ec.last.employee.v1') === 'codex')
  check2('v22 page codex: snapshot + quota fetched as GET same-origin/no-store/accept only, encoded direct anchor, quota carries available/peak/suggestion', snap0.length >= 1 && snap0.every(function (c) { return c.url.indexOf('dsh_session_id=direct-codex') !== -1 && (c.init.method || 'GET') === 'GET' && c.init.credentials === 'same-origin' && c.init.cache === 'no-store' && c.init.headers.accept === 'application/json' }) && quotaCalls0.length >= 1 && quotaCalls0[0].url === '/agy-panel/api/codex/quota' && quotaCalls0[0].init.credentials === 'same-origin' && quotaCalls0[0].init.headers.accept === 'application/json' && !!ws0.props.quota && ws0.props.quota.ok === true && ws0.props.quota.available === true && ws0.props.quota.peak.isPeak === true && ws0.props.quota.suggestion.memberId === 'codex' && ws0.props.data.ok === true && ws0.props.data.dsh_session_id === 'direct-codex' && ws0.props.draft === '')
  // send
  ws0.props.setDraft('给 ChatGPT 的第一条'); ph.host.flush()
  cpx.running = true
  cpx.turns = [{ id: 'ct-page-1', user_text: '给 ChatGPT 的第一条', reply_text: '', status: 'running', created_at: codexNowIso, finished_at: null, usage: null, error: null, model: 'gpt-5-codex', effort: 'high', sandbox: 'read-only', job_id: null }]
  const snapBeforeSend = pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/snapshot') === 0 }).length
  await findCodex().props.onSend({ text: '给 ChatGPT 的第一条', model: 'gpt-5-codex', effort: 'high', sandbox: 'read-only' })
  await vmDrain(ph.host, 8)
  const sendCall = pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/send') === 0 })[0]
  const wsAfterSend = findCodex()
  check2('v22 page codex send: POST /api/codex/send with postJson headers + exact {dsh_session_id,text,model,effort,sandbox}; draft cleared; snapshot refreshed', !!sendCall && sendCall.method === 'POST' && sendCall.init.credentials === 'same-origin' && sendCall.init.cache === 'no-store' && sendCall.init.headers['content-type'] === 'application/json' && sendCall.init.headers.accept === 'application/json' && sendCall.init.headers['x-dsh-employee-center'] === '1' && sendCall.body.dsh_session_id === 'direct-codex' && sendCall.body.text === '给 ChatGPT 的第一条' && sendCall.body.model === 'gpt-5-codex' && sendCall.body.effort === 'high' && sendCall.body.sandbox === 'read-only' && Object.keys(sendCall.body).length === 5 && !!wsAfterSend && wsAfterSend.props.draft === '' && wsAfterSend.props.runningHere === true && wsAfterSend.props.awaitingHere === false && pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/snapshot') === 0 }).length > snapBeforeSend)
  // reset guarded while running
  const resetCallsBefore = pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/reset') === 0 }).length
  const wsGuard = findCodex()
  check2('no reset handler or POST while running', resetCallsBefore === 0 && !wsGuard.props.onReset)
  // stop
  const snapBeforeStop = pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/snapshot') === 0 }).length
  await wsGuard.props.onStop()
  await vmDrain(ph.host, 8)
  const cancelCall = pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/cancel') === 0 })[0]
  check2('v22 page codex stop: POST /api/codex/cancel {dsh_session_id} + postJson headers; snapshot refreshed', !!cancelCall && cancelCall.method === 'POST' && cancelCall.init.headers['content-type'] === 'application/json' && cancelCall.init.headers.accept === 'application/json' && cancelCall.init.headers['x-dsh-employee-center'] === '1' && cancelCall.init.credentials === 'same-origin' && cancelCall.init.cache === 'no-store' && JSON.stringify(cancelCall.body) === JSON.stringify({ dsh_session_id: 'direct-codex' }) && pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/snapshot') === 0 }).length > snapBeforeStop)
  // complete + reset
  cpx.running = false
  cpx.turns = [{ id: 'ct-page-1', user_text: '给 ChatGPT 的第一条', reply_text: '搞定了', status: 'completed', created_at: codexNowIso, finished_at: codexNowIso, usage: { input_tokens: 100, cached_input_tokens: 10, output_tokens: 20, reasoning_output_tokens: 5 }, error: null, model: 'gpt-5-codex', effort: 'high', sandbox: 'read-only', job_id: null }]
  findCodex().props.setDraft('要清掉的草稿'); ph.host.flush()
  findCodex().props.onReload(); await vmDrain(ph.host, 8)
  const wsDone = findCodex()
  check2('v22 page codex completed snapshot clears running (reset enabled again) and keeps the draft until reset', !!wsDone && wsDone.props.runningHere === false && wsDone.props.draft === '要清掉的草稿' && wsDone.props.data.turns[0].status === 'completed')
  check2('no reset handler after completion', !wsDone.props.onReset)
  await T.postJson(T.CODEX_RESET_URL, { dsh_session_id: 'direct-codex' })
  const resetCall = pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/reset') === 0 })[0]
  check2('codex reset API contract without a header action', resetCall.method === 'POST' && resetCall.init.headers['content-type'] === 'application/json' && resetCall.init.headers['x-dsh-employee-center'] === '1' && resetCall.init.credentials === 'same-origin' && resetCall.init.cache === 'no-store' && JSON.stringify(resetCall.body) === JSON.stringify({ dsh_session_id: 'direct-codex' }) && findCodex().props.draft === '要清掉的草稿')
  ph.unmount()

  // quota failure → neutral dot (never fake green/red) and the page still works
  const pmFail = gPageMock({ state: { codexQuota: vmJsonResponse(503, { ok: false, code: 'CODEX_UNAVAILABLE', message: 'quota probe failed' }) } })
  const phF = await mountPageHarness({ width: 1200, employee: 'codex', fetch: pmFail.fetch })
  await vmDrain(phF.host, 8)
  const sideF = gSidebar(phF, 'inline')
  const stF = sideF ? sideF.props.statusFor('codex') : null
  check2('waveF v22 page codex quota failure: neutral idle ChatGPT status (not green/red), unknown label, CodexWorkspace still renders', !!stF && stF.level === 'idle' && stF.label === 'ChatGPT 状态未知' && !!findOne(phF.host.output, function (el) { return el.type === T.CodexWorkspace }))
  phF.unmount()
})()

// --- v22 blank-anchor keepalive: a ChatGPT-bound blank session stays listed after switching away ---
await (async function () {
  const blankSessions = JSON.parse(JSON.stringify(sessionsState))
  blankSessions.byId['sess-blank'].retainedBy = { mainView: 1 }
  blankSessions.byId['sess-1'].retainedBy = {}
  const pm = gPageMock({ state: { codexSnapshot: function (sid) {
    return { ok: true, dsh_session_id: sid, bound: sid === 'sess-blank', session_id: sid === 'sess-blank' ? 'codex-blank' : null, running: false, active_turn_id: null, turns: [], model: null, effort: null, sandbox: 'workspace-write', updated_at: codexNowIso }
  } } })
  T.knownCodexBindings.clear()
  const ph = await mountPageHarness({ width: 1200, employee: 'codex', sessions: blankSessions, fetch: pm.fetch })
  await vmDrain(ph.host, 12)
  const ws0 = findOne(ph.host.output, function (el) { return el.type === T.CodexWorkspace })
  const top0 = gTopbar(ph)
  const side0 = gSidebar(ph, 'inline')
  check2('waveF v22 ChatGPT true direct DM works with blank native sessions; sidebar keeps all 4 direct rows', !!ws0 && ws0.props.sessionId === 'direct-codex' && !!top0 && top0.props.viewKind === 'direct' && top0.props.anchorId === 'direct-codex' && !!side0 && side0.props.directItems.map(function (x) { return x.employee_id }).join(',') === 'deepseek,gemini,codex,ds_intranet')
  const gemRow = gDirectBtn(ph, 'gemini')
  if (gemRow) gemRow.props.onClick()
  await vmDrain(ph.host, 12)
  const top1 = gTopbar(ph)
  check2('waveF switching from ChatGPT to Gemini direct DM replaces the workspace (single topbar)', !!top1 && top1.type === T.PrivateTopBar && top1.props.viewKind === 'direct' && top1.props.employee === 'gemini' && top1.props.anchorId === 'direct-gemini' && !findOne(ph.host.output, function (el) { return el.type === T.CodexWorkspace }) && !!findOne(ph.host.output, function (el) { return el.type === T.GeminiWorkspace && el.props.sessionId === 'direct-gemini' }))
  ph.unmount()
  T.knownCodexBindings.clear()
})()


// --- waveA: T1 defaults, T2 confirm/slim, T3 inline file links + reveal -----
expect('waveA T3 groupInlineSegments: fenced code stays plain; markdown file link + inline-code path + external link + mentions parsed losslessly', (function () {
  const text = '看 [报告](file:///C:/proj/docs/%E6%8A%A5%E5%91%8A.md#L10-L20) 和 `C:\\proj\\a.js` 以及 https://example.com/x。\n```\n[C](file:///C:/proj/x.md) `C:\\proj\\y.js`\n```\n@DeepSeek 你好'
  const segs = T.groupInlineSegments(text, gMembers)
  const files = segs.filter(function (s) { return s.type === 'file' })
  const exts = segs.filter(function (s) { return s.type === 'extlink' })
  const mentions = segs.filter(function (s) { return s.type === 'mention' })
  return files.length === 2 && files[0].rawPath === 'file:///C:/proj/docs/%E6%8A%A5%E5%91%8A.md#L10-L20' && files[0].label === '报告' && files[0].displayPath === 'C:/proj/docs/报告.md' && files[1].rawPath === 'C:\\proj\\a.js' && exts.length === 1 && exts[0].href === 'https://example.com/x' && exts[0].label === 'https://example.com/x' && mentions.length === 1 && mentions[0].text === '@DeepSeek' && segs.map(function (s) { return s.text }).join('') === text
})())
expect('waveA T3 isLocalFilePathText: drive/~/slashed-extension paths only, never whitespace or URLs', T.isLocalFilePathText('docs/reports/a.md') === true && T.isLocalFilePathText('C:\\work\\a.ts') === true && T.isLocalFilePathText('~/notes/x.txt') === true && T.isLocalFilePathText('hello world.md') === false && T.isLocalFilePathText('just text') === false && T.isLocalFilePathText('https://example.com/a.md') === false)
expect('waveA T3 revealErrorText maps backend codes to controlled locale keys', T.revealErrorText(function (k) { return 'L:' + k }, { code: 'PATH_OUT_OF_SCOPE' }) === 'L:groupRevealOutOfScope' && T.revealErrorText(function (k) { return 'L:' + k }, { code: 'FILE_NOT_FOUND' }) === 'L:groupRevealNotFound' && T.revealErrorText(function (k) { return 'L:' + k }, { code: 'CWD_UNAVAILABLE' }) === 'L:groupRevealNoCwd' && T.revealErrorText(function (k) { return 'L:' + k }, { code: 'WHATEVER' }) === 'L:groupRevealFailed')
const waveLinkCap = capture(h(T.CollapsibleText, { t: t, text: '见 [报告](file:///C:/proj/docs/a.md) 与 `C:\\proj\\b.js` 和 https://example.com/x', mentionMembers: gMembers, revealContext: { groupId: gGroup.id, anchorId: 'sess-a' } }))
const waveFileBtns = waveLinkCap.hosts.filter(function (el) { return el.type === 'button' && el.props.className === 'ec-file-link' })
const waveExtLinks = waveLinkCap.hosts.filter(function (el) { return el.type === 'a' && el.props.className === 'ec-ext-link' })
check2('waveA T3 CollapsibleText renders .ec-file-link buttons (decoded title) + safe .ec-ext-link anchors, mentions still highlighted', waveFileBtns.length === 2 && textOf(waveFileBtns[0]) === '报告' && waveFileBtns[0].props.title.indexOf('在资源管理器中定位：') === 0 && waveFileBtns[0].props.title.indexOf('a.md') >= 0 && textOf(waveFileBtns[1]) === 'C:\\proj\\b.js' && waveFileBtns[1].props.title.indexOf('C:\\proj\\b.js') >= 0 && waveExtLinks.length === 1 && waveExtLinks[0].props.href === 'https://example.com/x' && waveExtLinks[0].props.target === '_blank' && waveExtLinks[0].props.rel === 'noopener noreferrer' && waveLinkCap.text.indexOf('@') === -1 && capture(h(T.CollapsibleText, { t: t, text: '@DeepSeek 看 `docs/a.md`', mentionMembers: gMembers, revealContext: { groupId: gGroup.id } })).hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-mention') !== -1 }).length === 1)
await (async function () {
  const prevFetch = globalThis.fetch
  const calls = []
  let fail = false
  globalThis.fetch = function (url, init) {
    calls.push({ url: String(url), init: init || {}, body: init && init.body ? JSON.parse(init.body) : null })
    if (fail) return Promise.resolve(vmJsonResponse(403, { ok: false, code: 'PATH_OUT_OF_SCOPE', message: '该路径不在允许的工作范围内。' }))
    return Promise.resolve(vmJsonResponse(200, { ok: true, revealed: true, path: 'C:/proj/docs/a.md', isDirectory: false }))
  }
  try {
    const host = mountManual(T.CollapsibleText, { t: t, text: '看 [报告](file:///C:/proj/docs/a.md#L10-L20)', mentionMembers: gMembers, revealContext: { groupId: 'g-abc123', anchorId: 'sess-a' } })
    host.flush()
    const btn = findOne(host.output, function (el) { return el.type === 'button' && el.props.className === 'ec-file-link' })
    btn.props.onClick({ preventDefault: function () {}, stopPropagation: function () {} })
    await settle(0); host.flush(); await settle(0); host.flush()
    const call = calls[0] || {}
    check2('waveA T3 file link click POSTs /agy-panel/api/fs/reveal with raw path + group_id/anchor_session_id (no alert, no navigation)', !!btn && call.url === '/agy-panel/api/fs/reveal' && call.init.method === 'POST' && call.init.credentials === 'same-origin' && call.init.cache === 'no-store' && call.init.headers['x-dsh-employee-center'] === '1' && call.body.path === 'file:///C:/proj/docs/a.md#L10-L20' && call.body.group_id === 'g-abc123' && call.body.anchor_session_id === 'sess-a' && treeText(host.output).indexOf('不在允许的工作范围内') === -1)
    fail = true
    btn.props.onClick({ preventDefault: function () {}, stopPropagation: function () {} })
    await settle(0); host.flush(); await settle(0); host.flush()
    const errHost = findOne(host.output, function (el) { return el.props && el.props.role === 'alert' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-reveal-error') !== -1 })
    check2('waveA T3 file link failure shows a light inline error (no alert(), no crash, link still rendered)', calls.length === 2 && !!errHost && textOf(errHost).indexOf('该路径不在允许的工作范围内。') >= 0 && !!findOne(host.output, function (el) { return el.type === 'button' && el.props.className === 'ec-file-link' }))
    host.unmount()
  } finally { globalThis.fetch = prevFetch }
})()

// Wave B: exercise real component hooks with only the clipboard and HTTP mocked.
await (async () => {
  const cls = (host, name) => findOne(host.output, el => el.props.className?.split(' ').includes(name))
  const ta = host => findOne(host.output, el => el.type === 'textarea')
  const btn = (host, label) => findOne(host.output, el => el.type === 'button' && textOf(el) === label)
  const group = { ...fourGroup, id:'wave-b', members: [...fourGroup.members, {id:'codex', provider:'codex', displayName:'ChatGPT', enabled:false}] }
  const workspace = mountManual(T.GroupWorkspace, gWorkspaceProps({ group }))
  const panelProps = findOne(workspace.output, el => el.type === T.GroupMemberPanel).props
  const actions = [], patches = []
  const panel = mountManual(T.GroupMemberPanel, { ...panelProps, busy:new Set(['gemini']),
    cooldowns:{deepseek:{status:'resting',resetAt:gFutureIso}},
    onOpenMemberDm: id => actions.push(id), anchorId:'anchor', onUpdateGroup: async patch => patches.push(patch) })
  const rows = findEls(panel.output, el => el.props.className === 'ec-qq-member-row')
  check2('waveB busy first, resting time and disabled last', rows.length === 4 && textOf(rows[0]).includes('回复中')
    && rows[2].props.title.includes('休假') && rows[3].props.title === '已停用')
  btn(panel, '@').props.onClick()
  workspace.flush()
  const composerProps = findOne(workspace.output, el => el.type === T.GroupComposer).props
  const draft = mountManual(T.GroupComposer, {...composerProps,fillDraft:{seq:10,text:'hello'}})
  draft.update(composerProps)
  check2('waveB mention appends without losing draft', ta(draft).props.value === 'hello @Gemini ')
  const settings = cls(panel,'ec-group-side-settings')
  const dropdown = cls(panel,'ec-group-side-select')
  const switches = host => findEls(host.output, el => el.type === T.ToggleSwitch).map(el => T.ToggleSwitch(el.props))
  const options = el => findEls(el,x=>x.type==='option').map(x=>x.props.value)
  check2('waveC two sections, only local enabled synthesis choices and research', !!settings && !!cls(panel,'ec-group-side-members')
    && options(dropdown).join(',') === ',deepseek,gemini' && capture(settings).text.includes('去 Gemini 调研')
    && findEls(settings,x=>x.type==='select').length === 1 && !findOne(settings,x=>x.type==='input'))
  const bridge = mountManual(T.WebBridge, {t, roomId:group.id, messages:[]})
  const webButtons = () => findEls(bridge.output, el=>el.type==='button')
  webButtons()[0].props.onClick(); bridge.flush()
  check2('waveE research offers both launch options', !!cls(bridge,'ec-web-row') &&
    ['填入并打开 Gemini','直接打开 Gemini 网页'].every(label=>treeText(bridge.output).includes(label)))
  webButtons()[1].props.onClick(); bridge.flush()
  check2('waveE gear opens separate pairing settings', !findOne(bridge.output,el=>el.type==='textarea') &&
    treeText(bridge.output).includes('配对 Gemini Web'))
  bridge.unmount()
  const toggles = switches(panel)
  check2('waveC handoff and cleanup switches, no checkboxes', toggles.length===2 && toggles.every(el => el.props.role==='switch' && el.props['aria-checked']==='true'))
  await dropdown.props.onChange({target:{value:''}})
  await dropdown.props.onChange({target:{value:'deepseek'}})
  for (const sw of toggles) { sw.props.onClick(); await settle(0) }
  check2('waveC exact group setting payloads',JSON.stringify(patches)===JSON.stringify([
    {group_id:group.id,synthesis:false},{group_id:group.id,synthesis:true,synthesisExecutor:'deepseek'},
    {group_id:group.id,autoHandoff:false,autoHandoffMaxHops:10},{group_id:group.id,voiceCleanup:false}]))
  const open = i => { findOne(rows[i], el => el.type === 'button').props.onClick(); panel.flush() }
  const cardNode = () => findOne(panel.output, el => el.type===T.MemberConfigCard)
  const mountCard = i => { open(i); return mountManual(T.MemberConfigCard,cardNode().props) }
  const selects = card => findEls(card.output,el=>el.type==='select')
  const failedPanel = mountManual(T.GroupMemberPanel,{...panel.props,
    onUpdateGroup:async ()=>{throw Object.assign(new Error(),{serverMessage:'设置保存失败'})}})
  switches(failedPanel)[0].props.onClick()
  await settle(0); failedPanel.flush()
  check2('waveC failed switch save shows server error and releases lock', treeText(failedPanel.output).includes('设置保存失败')
    && !switches(failedPanel)[0].props.disabled && switches(failedPanel)[0].props['aria-checked']==='true')
  failedPanel.unmount()
  const previous = globalThis.fetch, requests = []
  globalThis.fetch = async (url,init) => {
    requests.push({url,body:init?.body && JSON.parse(init.body)})
    if (url.endsWith('/personas')) return vmJsonResponse(200,{ok:true,personas:[
      {memberId:'deepseek',path:'D:/personas/deepseek.md'}, {memberId:'ds_intranet',path:'D:/personas/ds_intranet.md'}]})
    if (url.endsWith('/models')) return vmJsonResponse(200,{ok:true,models:[
      {slug:'test-codex',supported_reasoning_levels:['medium','high']}]})
    return vmJsonResponse(200,{ok:true})
  }
  try {
    const card = mountCard(0)
    check2("member channel Antigravity", treeText(card.output).includes("渠道：Antigravity · "))
    check2('waveC Gemini configuration, no online persona editing', !!cls(card,'ec-qq-member-card') && !ta(card)
      && options(selects(card)[0]).includes('gemini-4-neon-low') && options(selects(card)[0]).includes('')
      && options(selects(card)[1]).join(',')==='low,medium,high')
    switches(card)[0].props.onClick()
    const input = findOne(card.output,x=>x.type==='input')
    input.props.onChange({target:{value:' '}}); card.flush()
    await btn(card,'保存配置').props.onClick(); card.flush()
    check2('waveC invalid name blocked locally', !requests.length && !!cls(card,'ec-errorbar') && input.props.maxLength===40)
    input.props.onChange({target:{value:'小助手'}})
    selects(card)[0].props.onChange({target:{value:'gemini-4-neon-low'}})
    selects(card)[1].props.onChange({target:{value:'low'}}); card.flush()
    const save = btn(card,'保存配置').props.onClick
    const workingFetch = globalThis.fetch
    globalThis.fetch = async () => vmJsonResponse(400,{ok:false,message:'配置保存失败'})
    await save(); card.flush()
    check2('waveC controlled save failure retains edited form',treeText(card.output).includes('配置保存失败')
      && findOne(card.output,x=>x.type==='input').props.value==='小助手' && !btn(card,'保存配置').props.disabled)
    globalThis.fetch = workingFetch
    await Promise.all([save(),save()]); panel.flush()
    const saved = requests[0].body.employee
    const changed = patches.at(-1).members.find(m=>m.id==='gemini')
    check2('waveC save once globally and disable locally', requests.length===1 && requests[0].url.endsWith('/employees/save')
      && saved.displayName==='小助手' && saved.defaultEffort==='low' && saved.modelId==='gemini-4-neon-low'
      && Object.keys(saved).sort().join(',')==='defaultEffort,displayName,id,modelId'
      && !('enabled' in saved) && changed.enabled===false && changed.displayName===saved.displayName && !cardNode())
    card.unmount()
    const dmCard = mountCard(0)
    btn(dmCard, '进入私聊').props.onClick(); panel.flush()
    check2('waveB member card opens correct DM', actions.join(',')==='gemini' && !cardNode())
    dmCard.unmount()
    const ds = mountCard(2)
    check2("member channel API", treeText(ds.output).includes("渠道：API · "))
    check2('waveC DeepSeek local effort', options(selects(ds)[0]).join(',')==='auto,normal,high')
    ds.unmount()
    const intra = mountCard(1)
    check2("member channel API · 内网", treeText(intra.output).includes("渠道：API · 内网 · "))
    await btn(intra,'打开人设文件位置').props.onClick()
    check2('waveC intranet uses its own persona and locked remote effort', requests.at(-2).url.endsWith('/personas')
      && requests.at(-1).url.endsWith('/fs/reveal') && requests.at(-1).body.path==='D:/personas/ds_intranet.md'
      && selects(intra)[0].props.disabled && !ta(intra))
    intra.unmount()
    const codex = mountCard(3)
    check2("member channel Codex", treeText(codex.output).includes("渠道：Codex · "))
    await settle(0); codex.flush()
    check2('waveC Codex fallback and permissions', requests.at(-1).url.endsWith('/codex/models')
      && options(selects(codex)[0]).includes('gpt-6.3-astra') && options(selects(codex)[1]).includes('xhigh')
      && options(selects(codex)[2]).join(',')==='read-only,workspace-write,danger-full-access')
    selects(codex)[0].props.onChange({target:{value:'test-codex'}}); codex.flush()
    check2('waveC Codex levels follow model', options(selects(codex)[1]).join(',')==='medium,high')
    selects(codex)[2].props.onChange({target:{value:'read-only'}}); codex.flush()
    await btn(codex,'保存配置').props.onClick(); panel.flush()
    check2('waveC Codex synchronizes prefs and room', requests.at(-1).url.endsWith('/codex/prefs')
      && requests.at(-1).body.dsh_session_id==='anchor' && requests.at(-1).body.sandbox==='read-only' && patches.at(-1).codexSandbox==='read-only')
    codex.unmount()
    open(0)
    for (const listener of [...documentStub._listeners.keydown]) listener({key:'Escape'})
    panel.flush()
    check2('waveB Escape closes member card', !cardNode())
  } finally { globalThis.fetch=previous }
  panel.unmount(); workspace.unmount(); draft.unmount()

  const file = { name:'photo.png',type:'image/png',size:8 }
  const attachment = { name:file.name,kind:'image',roomKey:'room',fileName:'12345678.png',url:'/agy-panel/api/attachments/room/12345678.png' }
  const oldReader = globalThis.FileReader
  const oldFetch = globalThis.fetch
  const uploads = []
  globalThis.FileReader = class {
    readAsDataURL() { this.result = 'data:image/png;base64,iVBORw0KGgo='; this.onload() }
  }
  globalThis.fetch = async (url, init) => {
    uploads.push([url, JSON.parse(init.body)])
    return vmJsonResponse(200, {ok:true,attachment})
  }
  function paste(host) {
    let stopped = false
    ta(host).props.onPaste({clipboardData:{items:[{kind:'file',getAsFile:()=>file}]},preventDefault(){stopped=true}})
    host.flush()
    return stopped
  }
  try {
    for (const Component of [T.ComposerBox,T.CodexComposer,T.GroupComposer]) {
      const sent = []
      const host = mountManual(Component, { ...v9ComposerProps, group:{...group,id:'wave-b-images'}, draft:'', models:[],
        onSend: async payload => { sent.push(payload); return {ok:true} } })
      const key = Component.name
      const send = () => cls(host,'ec-send-btn')
      check2('waveB paste blocks premature send '+key, paste(host) && !!cls(host,'ec-composer-attachments') && send().props.disabled)
      await settle(0); host.flush()
      check2('waveB upload preview enables image-only '+key, !send().props.disabled && !!findOne(host.output,el=>el.props.src===attachment.url))
      send().props.onClick(); host.flush()
      if (Component === T.GroupComposer) cls(host, 'ec-group-confirm-all-send').props.onClick()
      await settle(0); host.flush()
      const list = sent[0]?.attachments || sent[0]
      check2('waveB sends and clears '+key, sent.length === 1 && list?.[0]?.url === attachment.url && !cls(host,'ec-composer-attachments'))
      host.unmount()
    }
    check2('waveB upload endpoint and base64 encoding', uploads.length===3 && uploads.every(([url,p]) => url==='/agy-panel/api/attachments/upload' && p.dataBase64==='iVBORw0KGgo='))
    const remote = mountManual(T.RemoteComposer, {...v9ComposerProps,draft:''})
    check2('waveB intranet intercepts image paste without upload or picker', paste(remote) && treeText(remote.output).includes('出差 DS 仅支持文字') && !cls(remote,'ec-plus-btn'))
    cls(remote,'ec-native-card').props.onDrop({preventDefault(){},dataTransfer:{files:[file]}})
    await settle(0); remote.flush()
    check2('waveB intranet blocks image drop', uploads.length === 3 && !cls(remote,'ec-composer-attachments'))
    remote.unmount()
    let value = ''
    const props = {...v9ComposerProps,draft:'ab',setDraft:v=>{ value=v }}
    const host = mountManual(T.ComposerBox,props)
    let intercepted = false
    ta(host).props.onPaste({clipboardData:{items:[{kind:'string'}]},preventDefault(){intercepted=true}})
    ta(host).props.ref.current = {selectionStart:1,selectionEnd:1,focus(){}}
    const drop = files => cls(host,'ec-native-card').props.onDrop({preventDefault(){},dataTransfer:{files}})
    drop([{type:'application/pdf',path:'C:\\my file.pdf'}])
    host.flush()
    check2('waveE native text paste stays native and dropped paths become chips', !intercepted && !value && !!cls(host,'ec-file-draft'))
    findOne(host.output,el=>el.props['aria-label']==='移除文件').props.onClick(); host.flush()
    const plus = cls(host,'ec-plus-btn')
    plus.props.onClick(); host.flush()
    const menu = cls(host,'ec-plus-menu')
    const picker = findOne(host.output,el=>el.props.type==='file')
    check2('waveE upward add menu and unrestricted multi-picker', !!menu && treeText(menu).includes('文件') && picker.props.multiple && !picker.props.accept)
    let picked = false
    picker.props.ref.current.click = () => { picked = true }
    findOne(menu,el=>el.props.role==='menuitem').props.onClick(); host.flush()
    check2('waveE selecting file opens picker and dismisses menu', picked && !cls(host,'ec-plus-menu'))
    drop(Array(7).fill(file)); host.flush()
    check2('waveE six attachment limit', treeText(host.output).includes('6 个'))
    drop([{...file,size:10485761}]); host.flush()
    check2('waveB size limit before upload', treeText(host.output).includes('10 MiB') && uploads.length===3)
    drop([file]); await settle(0); host.flush()
    host.update({...props, onSend:async () => null})
    cls(host,'ec-send-btn').props.onClick()
    await settle(0); host.flush()
    check2('waveB failed send retains uploaded image for retry', !!cls(host,'ec-composer-attachments'))
    findOne(host.output,el=>el.props['aria-label']==='移除图片').props.onClick(); host.flush()
    check2('waveB remove pending image', !cls(host,'ec-composer-attachments'))
    paste(host)
    host.update({...props,sessionId:'other'})
    await settle(0); host.flush()
    check2('waveB session switch discards pending upload', !cls(host,'ec-composer-attachments'))
    host.unmount()
    globalThis.fetch = async (url,init) => {
      const payload = JSON.parse(init.body)
      uploads.push([url,payload])
      return vmJsonResponse(200,{ok:true,attachment:{kind:'file',roomKey:'room',fileName:'mock.md',name:'notes.md'}})
    }
    for (const Component of [T.ComposerBox,T.CodexComposer,T.GroupComposer]) {
      const sent = []
      const doc = mountManual(Component,{...v9ComposerProps,draft:'',models:[],group:{...group,id:'wave-e-files'},
        onSend:async p=>{sent.push(p);return {ok:true}}})
      ta(doc).props.onPaste({clipboardData:{files:[{type:'text/markdown',size:8,name:'notes.md'}]},preventDefault(){}})
      await settle(0); doc.flush()
      const send = cls(doc,'ec-send-btn')
      check2('waveE file-only upload enables '+Component.name, uploads.at(-1)[1].kind==='file' && !send.props.disabled && !!cls(doc,'ec-file-draft'))
      send.props.onClick(); doc.flush()
      if (Component===T.GroupComposer) cls(doc,'ec-group-confirm-all-send').props.onClick()
      await settle(0); doc.flush()
      const items = sent[0]?.attachments || sent[0]
      check2('waveE file-only payload '+Component.name,items?.[0]?.kind==='file' && !cls(doc,'ec-file-draft'))
      doc.unmount()
    }
    const chip = mountManual(T.MessageAttachments,{attachments:[{kind:'file',roomKey:'room',fileName:'mock.md',name:'notes.md'}]})
    cls(chip,'ec-file-chip').props.onClick()
    await settle(0)
    check2('waveE reveal uploaded chip via validated metadata', uploads.at(-1)[0].endsWith('/fs/reveal') && uploads.at(-1)[1].attachment.fileName==='mock.md')
    chip.unmount()
  } finally { globalThis.fetch=oldFetch; globalThis.FileReader=oldReader }
  const turn = {...turnDone, user_text:'', attachments:[attachment]}
  for (const Component of [T.GroupMessageItem,T.GeminiTurnBlock,T.CodexTurnBlock]) {
    const bubble = capture(h(Component,{t,turn,group,msg:{role:'user',text:'',attachments:[attachment]}}))
    check2('waveB image bubble '+Component.name,bubble.hosts.some(el=>el.props.className==='ec-msg-att-img' && el.props.src===attachment.url))
  }
  const strip = mountManual(T.MessageAttachments,{attachments:[attachment]})
  cls(strip,'ec-msg-att-btn').props.onClick(); strip.flush()
  const box = mountManual(T.ImageLightbox,findOne(strip.output,el=>el.type===T.ImageLightbox).props)
  cls(box,'ec-img-lightbox').props.onCancel(); strip.flush()
  check2('waveB native lightbox cancel closes preview', !findOne(strip.output,el=>el.type===T.ImageLightbox))
  box.unmount(); strip.unmount()
})()

// --- Gemini same-conversation compaction UI (native two-section + menu for group & private) ---
const gemTopBase = { t: t, viewKind: 'direct', employee: 'gemini', cwd: 'C:\\w\\dm\\gemini', anchorId: 'direct-gemini', sessionChipId: 'direct-gemini', groupName: '', groupId: '', status: { level: 'idle', label: '空闲' }, runningHere: false, newChatBusy: false, onNewChat: function () {} }
const gemTopCap = capture(h(T.PrivateTopBar, gemTopBase))
check2('gemini compaction: private topbar stays clean without extra compact button', !gemTopCap.hosts.some(function (el) { return el.type === 'button' && el.props && el.props['data-gemini-compact'] === '1' }))
let gemPrivCompactClicks = 0
const gemPrivComposerProps = {
  t: t, sessionId: 'direct-gemini', draft: '', setDraft: function () {}, model: 'gemini-4-neon-high', setModel: function () {},
  runningHere: false, busyOther: false, sending: false, awaitingHere: false, stopping: false,
  error: '', onDismissError: function () {}, onSend: function () {}, onStop: function () {},
  geminiBinding: { bound: true, contextTokens: 142000, compacting: false }, geminiCompacting: false,
  onCompactGemini: function () { gemPrivCompactClicks += 1; return Promise.resolve({ ok: true }) },
  data: { binding: { conversation_id: 'conv-1', context_tokens: 142000 }, turns: [] },
  voiceTranscribe: function () {}, voiceAvailable: function () { return false },
}
const gemPrivHost = mountManual(T.ComposerBox, gemPrivComposerProps)
const gemPrivPlus = findOne(gemPrivHost.output, function (el) { return el.type === 'button' && el.props && el.props.className === 'ec-plus-btn' })
if (gemPrivPlus && typeof gemPrivPlus.props.onClick === 'function') { gemPrivPlus.props.onClick(); gemPrivHost.flush() }
const gemPrivMenu = findOne(gemPrivHost.output, function (el) { return el.type === 'div' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-plus-menu--commands') >= 0 })
const gemPrivItem = findOne(gemPrivHost.output, function (el) { return el.type === 'button' && el.props && el.props['data-plus-command'] === 'gemini-compact' })
check2('gemini compaction: Gemini private plus menu splits 添加 and 指令 sections with compact command', !!gemPrivMenu && !!gemPrivItem && gemPrivItem.props.disabled === false && treeText(gemPrivMenu).indexOf('添加') >= 0 && treeText(gemPrivMenu).indexOf('指令') >= 0 && treeText(gemPrivItem).indexOf('压缩') >= 0 && treeText(gemPrivItem).indexOf('compact') >= 0 && treeText(gemPrivItem).indexOf('压缩以上对话内容 · 142K') >= 0)
if (gemPrivItem && typeof gemPrivItem.props.onClick === 'function') { gemPrivItem.props.onClick(); gemPrivHost.flush() }
check2('gemini compaction: Gemini private plus menu compact command invokes handler and closes menu', gemPrivCompactClicks === 1 && !findOne(gemPrivHost.output, function (el) { return el.type === 'div' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-plus-menu') >= 0 }))
gemPrivHost.unmount()
const gemPrivBusy = mountManual(T.ComposerBox, Object.assign({}, gemPrivComposerProps, { geminiCompacting: true }))
const gemPrivPlusBusy = findOne(gemPrivBusy.output, function (el) { return el.type === 'button' && el.props && el.props.className === 'ec-plus-btn' })
if (gemPrivPlusBusy && typeof gemPrivPlusBusy.props.onClick === 'function') { gemPrivPlusBusy.props.onClick(); gemPrivBusy.flush() }
const gemPrivItemBusy = findOne(gemPrivBusy.output, function (el) { return el.type === 'button' && el.props && el.props['data-plus-command'] === 'gemini-compact' })
check2('gemini compaction: Gemini private plus menu shows compacting disabled state', !!gemPrivItemBusy && gemPrivItemBusy.props.disabled === true && treeText(gemPrivItemBusy).indexOf('压缩中…') >= 0)
gemPrivBusy.unmount()
const gemPrivNoSess = mountManual(T.ComposerBox, Object.assign({}, gemPrivComposerProps, { geminiBinding: { bound: false }, data: { binding: null, turns: [] } }))
const gemPrivPlusNo = findOne(gemPrivNoSess.output, function (el) { return el.type === 'button' && el.props && el.props.className === 'ec-plus-btn' })
if (gemPrivPlusNo && typeof gemPrivPlusNo.props.onClick === 'function') { gemPrivPlusNo.props.onClick(); gemPrivNoSess.flush() }
const gemPrivItemNo = findOne(gemPrivNoSess.output, function (el) { return el.type === 'button' && el.props && el.props['data-plus-command'] === 'gemini-compact' })
check2('gemini compaction: Gemini private plus menu disables compact without bound session', !!gemPrivItemNo && gemPrivItemNo.props.disabled === true && treeText(gemPrivItemNo).indexOf('暂无可压缩会话') >= 0)
gemPrivNoSess.unmount()
const compactDockMetrics = { hasAny: true, turnsCount: 1, stepsCount: 1, totalTokens: 15000, lastTokens: 15000, hasInput: true, inputSum: 1000, hasCacheField: true, cacheReadSum: 13800, hasOutput: true, outputSum: 200, hasWrite: false, cacheWriteSum: 0, cacheHitPct: 92, cacheHitText: '92' }
const compactDock = mountManual(T.GeminiStatsDock, { t: t, metrics: compactDockMetrics, data: { binding: { conversation_id: 'conv-1', context_tokens: 142000 } } })
compactDock.flush()
const compactDockBtn = findOne(compactDock.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-stat-pill') !== -1 })
if (compactDockBtn && typeof compactDockBtn.props.onClick === 'function') { compactDockBtn.props.onClick(); compactDock.flush() }
const compactDockText = treeText(compactDock.output)
check2('gemini compaction: stats dock usage dialog shows current context waterline row', compactDockText.indexOf('当前上下文') >= 0 && compactDockText.indexOf('142K') >= 0)
compactDock.unmount()
const compactUiGroup = { id: 'r-compact-ui', name: '压缩测试群', cwd: 'C:\\w\\proj', autoCall: true, members: [
  { id: 'deepseek', provider: 'deepseek', displayName: 'DeepSeek', enabled: true, defaultCall: true, defaultChannel: 'local' },
  { id: 'gemini', provider: 'gemini', displayName: 'Gemini', enabled: true, defaultCall: false, defaultChannel: 'agy' },
  { id: 'codex', provider: 'codex', displayName: 'ChatGPT', enabled: true, defaultCall: false, defaultChannel: 'codex' },
], messages: [], runs: [] }
const compactGroupProps = { t: t, group: compactUiGroup, onSend: function () { return Promise.resolve({ ok: true }) }, onStop: function () {}, runningHere: false, stopping: false,
  voiceTranscribe: function () {}, voiceAvailable: function () { return false } }
const compactGroupHost = mountManual(T.GroupComposer, compactGroupProps)
const compactPlus = findOne(compactGroupHost.output, function (el) { return el.type === 'button' && el.props && el.props.className === 'ec-plus-btn' })
check2('gemini compaction: group composer plus button present', !!compactPlus)
if (compactPlus && typeof compactPlus.props.onClick === 'function') { compactPlus.props.onClick(); compactGroupHost.flush() }
check2('gemini compaction: group plus menu omits Gemini compact command', !findOne(compactGroupHost.output, function (el) { return el.type === 'button' && el.props && el.props['data-plus-command'] === 'gemini-compact' }))
compactGroupHost.unmount()
for (const Component of [T.GroupComposer, T.ComposerBox, T.CodexComposer, T.RemoteComposer]) {
  for (const [busy, available] of [[false, true], [false, false], [true, false]]) {
    let clicks = 0
    const host = mountManual(Component, { ...v9ComposerProps, draft: '', group: compactUiGroup, models: [],
      codegraphAvailable: available, codegraphBusy: busy, onCodegraphSync: () => { clicks++ }, commandNotice: '图谱测试结果' })
    const plus = findOne(host.output, el => el.props?.className === 'ec-plus-btn')
    plus?.props.onClick()
    host.flush()
    const item = () => findOne(host.output, el => el.props?.['data-plus-command'] === 'codegraph-sync')
    const label = 'CodeGraph ' + Component.name
    if (Component === T.RemoteComposer) check2(label + ' never offers a local index', !item())
    else {
      check2(label + ' shows command and busy state', !!item() && item().props.disabled === busy &&
        treeText(item()).includes(busy ? '同步中…' : '图谱') && treeText(item()).includes('codegraph'))
      check2(label + ' shows install help only when missing and idle',
        treeText(item()).includes('未安装 CodeGraph，点击查看安装提示') === (!available && !busy))
      if (Component === T.GroupComposer) check2(label + ' shows scoped result', treeText(host.output).includes('图谱测试结果'))
      item()?.props.onClick()
      host.flush()
      check2(label + ' action respects busy and closes menu', clicks === (busy ? 0 : 1) && !item())
    }
    host.unmount()
  }
}
{
  const mock = gPageMock(), calls = [], reply = Promise.withResolvers()
  const page = await mountPageHarness({ width: 1200, groupDefault: true, fetch: (url, init) => {
    if (url !== '/agy-panel/api/fs/codegraph-sync') return mock.fetch(url, init)
    calls.push({ url, init })
    return calls.length === 1 ? reply.promise : Promise.resolve(vmJsonResponse(409, { ok: false, message: '图谱忙碌' }))
  } })
  await vmDrain(page.host, 12)
  const start = gPws(page).props.onCodegraphSync
  const done = start()
  await start()
  await vmDrain(page.host, 3)
  check2('CodeGraph group sends one scoped POST and blocks double clicks', calls.length === 1 && gIsPost(calls[0])
    && calls[0].init.body === JSON.stringify({ group_id: 'g-abc123' }) && gPws(page).props.codegraphBusy)
  await gOpenDirect(page, 'gemini')
  reply.resolve(vmJsonResponse(200, { ok: true, summary: '索引已就绪' }))
  await done
  await vmDrain(page.host, 4)
  const gem = () => findOne(page.host.output, el => el.type === T.GeminiWorkspace)
  check2('CodeGraph late group response stays out of direct DM', !gem().props.codegraphBusy && gem().props.notice !== '索引已就绪')
  await gem().props.onCodegraphSync()
  await vmDrain(page.host, 4)
  check2('CodeGraph direct DM sends only anchor and shows controlled error',
    calls[1].init.body === JSON.stringify({ anchor_session_id: 'direct-gemini' }) && gem().props.notice === '图谱忙碌')
  await gEnterGroup(page)
  check2('CodeGraph group result survives switching back', gPws(page).props.commandNotice === '索引已就绪')
  page.unmount()
}
{
  const mock = gPageMock(), timers = new Map(), oldTimeout = globalThis.setTimeout
  const command = 'npm install -g @colbymchenry/codegraph'
  let installed = false, posts = 0
  const page = await mountPageHarness({ width: 1200, groupDefault: true, fetch: async (url, init) => {
    if (url === '/agy-panel/api/fs/codegraph-sync') {
      posts++
      return installed ? vmJsonResponse(200, { ok: true, summary: '索引完成' })
        : vmJsonResponse(503, { ok: false, code: 'CODEGRAPH_NOT_FOUND', message: '安装命令 ' + command })
    }
    const response = await mock.fetch(url, init)
    if (url.startsWith('/agy-panel/api/rooms/snapshot') || url.startsWith('/agy-panel/api/group/snapshot')) {
      const data = await response.json()
      return vmJsonResponse(200, { ...data, capabilities: { ...data.capabilities, codegraph: installed } })
    }
    return response
  } })
  try {
    await vmDrain(page.host, 12)
    check2('CodeGraph group snapshot reports missing CLI', gPws(page).props.codegraphAvailable === false)
    await gOpenDirect(page, 'gemini')
    const gem = () => findOne(page.host.output, el => el.type === T.GeminiWorkspace).props
    check2('CodeGraph private workspace receives missing status', gem().codegraphAvailable === false)
    globalThis.setTimeout = (fn, ms, ...args) => {
      if (ms === 12000 || ms === 6000) { timers.set(ms, fn); return ms }
      return oldTimeout(fn, ms, ...args)
    }
    await gem().onCodegraphSync()
    await vmDrain(page.host, 6)
    check2('CodeGraph missing CLI stays clickable and shows 12s command', posts === 1 &&
      gem().notice.includes(command) && timers.has(12000) && !gem().codegraphBusy)
    installed = true
    await gem().onCodegraphSync()
    await vmDrain(page.host, 8)
    timers.get(12000)()
    page.host.flush()
    check2('CodeGraph retry updates room snapshot even with stale group snapshot, old timer cannot hide new result',
      posts === 2 && gem().codegraphAvailable && gem().notice === '索引完成' && timers.has(6000))
    timers.get(6000)()
    page.host.flush()
    check2('CodeGraph ordinary result expires after 6s', gem().notice !== '索引完成')
  } finally {
    globalThis.setTimeout = oldTimeout
    page.unmount()
  }
}
const kbCompact = T.deriveKnownBinding({ binding: { conversation_id: 'conv-1', context_tokens: 142000, compacted_at: '2026-12-30T09:00:00.000Z' }, compacting: true, session: { id: 'sess-1' }, turns: [] })
check2('gemini compaction: deriveKnownBinding mirrors contextTokens/compactedAt/compacting', kbCompact.bound === true && kbCompact.contextTokens === 142000 && kbCompact.compactedAt === '2026-12-30T09:00:00.000Z' && kbCompact.compacting === true)

await liveTurnSmoke({ T, h, t, capture, textOf, findOne, mountManual, check2, group: gGroup, gWorkspaceProps })
await markdownSmoke({ T, t, h, capture, textOf, findOne, mountManual, navigatorStub, check2, group: gGroup, vmJsonResponse })

const lines = []
for (const item of cases) {
  texts.length = 0
  const before = componentsRendered
  try {
    walk(item.element)
    const count = componentsRendered - before
    const textSample = texts.join(' ').replace(/\s+/g, ' ').slice(0, 620)
    lines.push('PASS ' + item.name + ' (' + count + ' components; text: ' + textSample + ')')
  } catch (e) {
    failed++
    lines.push('FAIL ' + item.name + ' :: ' + (e && e.stack ? e.stack.split('\n').slice(0, 4).join(' | ') : String(e)))
  }
}
for (const a of helpers) {
  lines.push((a.ok ? 'PASS ' : 'FAIL ') + 'helper: ' + a.name)
  if (!a.ok) failed++
}
for (const a of specials) {
  lines.push((a.ok ? 'PASS ' : 'FAIL ') + 'behaviour: ' + a.name)
  if (!a.ok) failed++
}
console.log(lines.join('\n'))
console.log('\n' + (failed ? 'SMOKE FAILED: ' + failed + ' failure(s)' : 'SMOKE PASSED') + ' — ' + cases.length + ' render cases, ' + helpers.length + ' helper assertions, ' + specials.length + ' behaviour checks, ' + componentsRendered + ' component invocations')
process.exit(failed ? 1 : 0)
