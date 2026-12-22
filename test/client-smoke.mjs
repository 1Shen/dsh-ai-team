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
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const srcPath = path.resolve(here, '..', 'client.js')
// Normalize CRLF -> LF: all anchors / slices below are written with "\n".
// client.js keeps its original line endings (no whole-file rewrite).
let src = fs.readFileSync(srcPath, 'utf8').replace(/\r\n/g, '\n')

const exportNames = [
  'EmployeeCenterPage', 'EmployeeRail', 'MobileStrip', 'RoomModeBar', 'roomIdForAnchor', 'normalizeRoomMode', 'SessionsPane', 'ChatHeader', 'BusyBanner',
  'ToolDetail', 'ToolGroup', 'GeminiTurnBlock', 'GeminiEmpty', 'StreamSkeleton', 'MessageStream',
  'ComposerBox', 'DeepSeekWorkspace', 'ProcessDrawer', 'GeminiWorkspace', 'NoSessionPlaceholder',
  'ThreadTurn', 'ThreadPanel', 'JobsSection', 'JobCard', 'TimelineItem', 'StatusBar', 'StatusPill',
  'LegacyPanel', 'RightPaneView', 'OpenButton', 'EmployeesGlyph', 'Avatar', 'StatusDot',
  'deriveKnownBinding', 'aggregateGemini', 'aggregateDeepSeek', 'dsCodeOfStatus', 'relatedJobIdsOf',
  'buildRows', 'modelDisplay', 'fmtSecs', 'useSessionSnapshot',
  'EmployeeCenterRoot', 'WorkspaceTopBar', 'WorkspaceShell', 'HandoffNotice', 'DeepSeekStatePill',
  'DeepSeekWorkspaceNative', 'DeepSeekNativeHost', 'DeepSeekNativeConversation', 'EcErrorBoundary',
  'folderPathOf', 'owningParentFolderOf', 'buildWorkspaceTree', 'sortSessionRows', 'filterVisibleSessions',
  'normalizeGroupBy', 'parseStoredGroupBy', 'parseSessionViewPrefs', 'handoffTextFromGemini', 'mergeDraftText',
  'applyBindingsSummary', 'rememberBinding', 'knownBindings', 'anyKnownRunning', 'FolderGlyph', 'GeminiStatePill',
  'fillDeepSeekDraftWith', 'readNativeDraft', 'excerptOf', 'nonBlankClipboardText',
  'workspaceBranchIdsForSession', 'resetBindingSummaryClock', 'bindingSummaryIsFresh', 'knownBindingListeners',
  'RemoteWorkspace', 'RemotePendingBar', 'RemotePendingItem', 'RemoteTask', 'RemoteApprovalCard', 'RemoteComposer',
  'RemoteRecordsDrawer', 'RemoteRecordsDrawerInner', 'RemoteRecordCard', 'RemoteStatePill', 'RemoteTaskPill', 'CollapsibleText',
  'useRemoteHealth', 'useRemoteSnapshot', 'aggregateRemote', 'remotePollDelay', 'remoteConnectivityPill',
  'remoteRowSummary', 'remoteRowBusy', 'remoteRemainingMinutes', 'remoteCodeRemainingMs', 'formatRemoteCountdown',
  'remoteNeedsFold', 'remoteFoldPreview', 'pruneRemoteCodes', 'postJsonRemote', 'remoteErrorText',
  'remoteLastTask', 'remoteStateKey', 'remoteTypeKey',
  'readStoredEmployee', 'EMPLOYEES', 'employeeById',
  'useBindingsSummary',
  'mergeRemoteKnown', 'remoteErrorNeedsRefresh',
  'GroupListPane', 'GroupCreateDialog', 'GroupRunPill', 'GroupRunCard', 'GroupMemberRunCard', 'GroupMessageItem',
  'GroupComposer', 'GroupDistributionDrawer', 'GroupMemoryDrawer', 'GroupWorkspace', 'groupPreviewRoute',
  'groupRouteReasonArray', 'groupStatusKey', 'groupCallModeKey', 'groupRouteErrorKey', 'groupModelMembers',
  'groupRunHasMemberMessage', 'groupRunHasSynthesisMessage', 'groupParseList', 'groupTitleFromMessage',
  'groupContentFromMessage', 'groupMakeRequestId', 'groupMemoryScopeAllowed', 'getJsonSameOrigin',
  'useGroupSnapshot', 'groupDistributionForm', 'groupMemoryKindKey',
  'zhNative',
  'GroupListPaneInner', 'GroupCreateDialogInner', 'GroupDistributionDrawerInner', 'GroupMemoryDrawerInner',
  'GroupMessageActions',
  'groupHandoffTarget', 'groupHandoffInstruction', 'GroupHandoffCard', 'groupMemoryConfidence', 'groupMemoryKindIsProfile', 'groupMemoryOriginKey',
  'groupToneModeOf', 'Spinner',
  'groupEffortPreview', 'groupEffortStripQuoted', 'groupEffortKeywordHits', 'groupEffortReasonSummary',
  'groupEffortForMember', 'groupEffortSynthesisValue', 'groupEffortMemberBadgeText', 'groupEffortSynthesisBadgeText',
  'groupEffortPlanText', 'groupEffortPreviewHeadline', 'groupEffortPlanForRun', 'GROUP_EFFORT_COMPLEX_KEYWORDS',
  'PendingInboxBar', 'PendingInboxDrawer', 'groupMemoryExposureOf', 'groupMemorySlotOf', 'groupMemoryExposureLabel',
  'groupInboxTypeKey', 'groupInboxTypeLabel', 'groupInboxWhere', 'groupInboxWhen', 'groupInboxSummaryOf',
  'enBase',
  'geminiComposerMetrics', 'GeminiStatsDock', 'formatCompactTokens', 'formatCacheHitPercentNative', 'resizeNativeTextarea', 'ecVoiceEncodeWave', 'ecVoiceAudioBase64', 'EcVoiceButton',
  'DeepSeekComposer', 'deepSeekModelChoices',
  'isTimelineJumpClick', 'isGroupSynthesisRoleName', 'groupSynthesisExecutorOf', 'groupSynthesisRoleName',
  'installDiagPanelProbe', 'diagProbeSummary', 'GroupTurnCards', 'groupUpdateCitations', 'EmployeeManagerDrawerInner', 'GroupMemoryDrawerInner',
  'groupMemberDmEmployee', 'parseGroupSyncPrompt',
  'GroupDmProgressCard', 'GroupDmProgressSection', 'useGroupDmProgress',
  'groupNormalizeEffortChoice', 'groupActiveRunsOf', 'groupActiveBusyMembers',
  'PanelStatusDot', 'CodexStatusDot', 'CodexHeader', 'CodexTurnBlock', 'CodexEmpty', 'CodexStatsDock', 'CodexComposer', 'CodexStream',
  'CodexWorkspace', 'codexTabStatus', 'codexDiagFlags', 'normalizeCodexModels', 'codexEffortChoices', 'codexDefaultEffort',
  'codexModelDisplay', 'normalizeCodexQuota', 'formatCodexPct', 'codexTurnMetrics', 'sanitizeCodexErrorText', 'codexErrorText',
  'codexIsRunningSnapshot', 'codexSnapshotUrl', 'useCodexSnapshot', 'useCodexQuota', 'knownCodexBindings',
  'rememberCodexBinding', 'CODEX_SANDBOX_MODES', 'CODEX_EFFORT_VALUES', 'CODEX_DEFAULT_SANDBOX',
  'groupMemberMentionAliases', 'groupExplicitLeadMention', 'groupMentionSegments',
  'roomModeToEmployee', 'roomModeFromState', 'groupMemberAvatarKind', 'groupProviderDefaultChannel',
  'groupProviderAllowedChannels', 'groupProviderLabel',
  'CODEX_DEFAULT_MODEL', 'CODEX_DEFAULT_MODEL_LABEL',
]
const anchor = "    return {\n      inject: ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs', 'uiWorkspace', 'sessions', 'layout'],"
if (!src.includes(anchor)) throw new Error('plugin return anchor not found')
src = src.replace(anchor, '    globalThis.__ecTest = { ' + exportNames.map(n => n + ': ' + n).join(', ') + ' }\n' + anchor)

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
    process: '过程', openOriginal: '原会话 ↗', openOriginalTitle: '进入原生 DeepSeek 会话', bindingNone: '未绑定',
    modelUnset: '模型未定', goView: '去查看', busyOther: 'Gemini 正在回复「{title}」', busyOtherUnknown: 'Gemini 正在回复另一个会话',
    stopBeforeNew: '先停止当前轮次再新开对话。', sourceCommand: '/gemini', retrySend: '重试', cancelledNote: '已停止',
    turnErrorFallback: 'Gemini 调用失败，请稍后重试。', emptyReply: '（Gemini 没有返回文本）', refreshFailed: '刷新失败，显示的是上次数据。',
    loadFailed: '读取 Gemini 数据失败：{msg}', backToLatest: '回到最新', awaiting: '已发送，等待 Gemini 开始…', thinking: 'Gemini 正在思考…',
    toolsCalled: '✓ 已调用 {n} 个工具', toolsCalledSomeFailed: '⚠ 已调用 {n} 个工具（{f} 个出错）', placeholder: '给 Gemini 发消息…',
    placeholderBusy: 'Gemini 正忙，可以先写草稿…', placeholderNoSession: '请先选择一个会话', geminiComposerPlaceholder: '给 Gemini 发消息…', deepSeekComposerPlaceholder: '给 DeepSeek 发消息…', send: '发送', stop: '停止', stopping: '正在停止…',
    sending: '发送中…', modelLabel: '模型', hintEnter: 'Enter 发送 · Shift+Enter 换行', tooLong: '消息过长（超过 30000 字符），请拆段发送或放到文件里。',
    charCount: '{n} / 30000 字', busySendDisabled: 'Gemini 正忙，等当前一轮结束后再发送。', dismiss: '关闭', close: '关闭', loading: '正在加载…',
    statusRunning: '运行中', statusCompleted: '已完成', statusFailed: '失败', statusCancelled: '已取消', statusUnknown: '未知',
    toolLabel: '工具', toolRunning: '运行中', toolDone: '完成', toolError: '错误', argsLabel: '参数', outputLabel: '输出（{n} 字符）', outputEmpty: '（无输出）',
    jobLink: '查看任务 {id}', truncated: '内容过长，已截断', errorStep: '错误步骤', jobsTitle: 'DSH 任务', jobsCount: '{total} 个任务 · {running} 个运行中',
    jobsScopeNew: '关联当前会话轮次的任务已置顶，其余任务收在「其他任务」里。', jobsEmpty: '还没有任务。', jobsTruncated: '只显示 {shown} / {total}',
    relatedTasks: '关联任务', otherTasks: '其他任务（{n}）', userLabel: '用户', agyLabel: 'Gemini', finalBadge: '最终答复', streaming: '生成中…',
    jobAnswerChars: '最终答复（{n} 字符）', jobSession: 'DSH 会话', jobNoSession: '尚未创建会话', openSession: '打开 DSH 会话', copyId: '复制 ID',
    jobError: '错误', jobNoAnswer: '（无答复文本）', permission: '权限 {mode}', cwdLabel: '目录 {name}', eventCount: '{n} 条事件',
    updatedAt: '更新于 {time}', footer: '只读 · 规则', rightTitle: 'Gemini 过程', rightTabTitle: 'Gemini 过程', rightThreadSub: '只读线程',
    rightNoBinding: '未绑定 Gemini 对话', rightEmptyTitle: '还没有 Gemini 过程', rightEmptyHint: '提示', turnLabelShort: '轮次 {n}',
    turnLabel: '轮次', latestTurnN: '最新 / 当前轮次（共 {n} 轮）', lookupFailed: '读取面板数据失败：{msg}', noTurn: '还没有 Gemini 对话记录',
    noTurnHint: '提示', noTimeline: '本轮暂无事件', timelineTruncated: '只显示最近 {n} 条', latestTurn: '最新 / 当前轮次', jobsScope: '全部任务',
    open: 'Gemini', openTitle: '打开 Gemini 过程面板', guideDesc: '说明', readOnly: '只读', panelLabel: 'AI们', employeesLabel: '成员切换',
    sessionsTitle: '会话', sessionsCollapse: '收起会话列表', sessionsExpand: '展开会话列表', sessionsBack: '← 会话列表', sessionsEmpty: '还没有可显示的会话',
    sessionsEmptyHint: '提示', otherSessions: '其他会话', noGeminiYet: '尚未与 Gemini 对话', boundGemini: '已绑定 Gemini 对话', sessionMenuTitle: '切换会话',
    noSessionSelected: '未选择会话', pickSession: '请先在会话列表中选择一个会话。', newing: '正在新开…', loadingThread: '正在加载 Gemini 对话…',
    emptyTitle: '还没有和 Gemini 对话', emptyHint: '提示', starter1: '起手词一', starter2: '起手词二', awaitingTimeout: '超时',
    sendFailed: '发送失败，请稍后重试。', stopFailed: '停止失败，请稍后重试。', newFailed: '新开对话失败，请稍后重试。', errRelayBusy: '忙',
    errTooLong: '过长', errUnavailable: '找不到目录', errRelayUnavailable: '通道不可用', errEmpty: '空', errNoActive: '无运行轮次', errNotOwner: '不属于',
    errGeneric: '失败', dsWorkbench: 'DeepSeek 工作台', dsEnterNative: '进入原生 DeepSeek 对话', dsNewChat: '新建对话', dsEmptyTitle: '还没有本地 DeepSeek 会话',
    dsEmptyHint: '提示', dsCwd: '工作目录', dsWorkspace: '工作区', dsModel: '模型', dsLastActive: '最近活跃', dsState: '状态', dsModelNative: '由原生会话设置',
    dsNote: '说明', dsNoCwd: '（未记录）', dsNoWorkspace: '（未匹配到工作区）', dsOpenFailed: '打不开', dsNewFailed: '新建失败', dsPreset: '预设',
    drawerTitle: '过程与任务', drawerHint: '只读 · 当前会话', processSection: 'Gemini 过程', noProcess: '暂无过程', jobsScope: '全部任务',
    viewTree: '目录树', viewWorkspace: '工作区', viewFlat: '平铺', viewModeLabel: '会话分组方式', ungrouped: '未分组',
    workspaceCollapse: '折叠这个工作区', workspaceExpand: '展开这个工作区', workspaceRunning: '该工作区有会话正在运行',
    turnCountTotal: '共 {n} 轮', openNativeDetail: '原生详情 / 轨迹 ↗', newBlockedBusy: 'Gemini 正忙，等当前一轮结束后再新开对话。',
    handoffToDeepSeek: '转交给 DeepSeek（填入草稿）', handoffFilled: '已填入 DeepSeek 草稿（未发送）',
    handoffMerged: '已追加到 DeepSeek 草稿（未发送）', handoffAlready: 'DeepSeek 草稿已包含这段内容（未重复写入，未发送）',
    handoffCopied: '无法直接填入草稿，已复制到剪贴板，请在输入框粘贴', handoffFailedBoth: '无法直接填入草稿，也无法写入剪贴板，请手动复制。',
    toGemini: '带剪贴板内容到 Gemini', toGeminiHint: '切到 Gemini，并把剪贴板文本填入该会话草稿（仅点击时读取剪贴板）',
    toGeminiFilled: '已切到 Gemini，并把剪贴板内容填入草稿（未发送）',
    toGeminiSwitchedNoClipboard: '已切到 Gemini；剪贴板为空或未读到内容，请手动粘贴',
    pageErrorTitle: 'AI们出错了', pageErrorHint: '界面组件发生异常，已拦截本次渲染错误，不影响 DSH 的其他功能。',
    reloadPage: '重新加载页面', sessionsError: '会话列表出错了：{msg}', geminiError: 'Gemini 工作区出错了：{msg}',
    dsWorkspaceError: 'DeepSeek 原生工作区出错了：{msg}', drawerError: '过程抽屉出错了：{msg}', rightPaneError: 'Gemini 过程面板出错了：{msg}',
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
    remoteRecords: '外派记录', remoteRecordsTitle: '外派记录', remoteRecordsSubtitle: '最近 30 条（含工具发起的请求）· 只读',
    remoteRecordsEmpty: '暂无外派记录', remoteRecordsEmptyHint: '通过AI们或 DeepSeek 工具发出的请求会显示在这里。',
    remoteRecordsError: '读取外派记录失败：{msg}', remoteRecordsLoading: '正在读取外派记录…',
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
const kb = T.deriveKnownBinding(snapshot)
expect('deriveKnownBinding bound + excerpt', kb.bound === true && kb.excerpt === '继续')
expect('deriveKnownBinding prefers response', T.deriveKnownBinding(Object.assign({}, snapshot, { turns: [turnDone] })).excerpt.indexOf('方案整体可行') === 0)
expect('deriveKnownBinding unbound', T.deriveKnownBinding({ binding: null, turns: [] }).bound === false)
expect('relatedJobIdsOf', JSON.stringify(T.relatedJobIdsOf(snapshot)) === JSON.stringify(['job-1', 'job-2']))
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
addCase('StatusPill', h(T.StatusPill, Object.assign({ status: 'completed' }, baseProps)))
addCase('StatusBar', h(T.StatusBar, Object.assign({ meta: { status: 'running', started_at: startedIso, model: 'gemini-4-neon-high', usage: { total_tokens: 123 } }, now: Date.now() }, baseProps)))
addCase('TimelineItem assistant', h(T.TimelineItem, Object.assign({ item: turnDone.timeline[3] }, baseProps)))
addCase('TimelineItem tool done', h(T.TimelineItem, Object.assign({ item: turnDone.timeline[1] }, baseProps)))
addCase('TimelineItem tool error', h(T.TimelineItem, Object.assign({ item: { kind: 'tool', state: 'error', display_name: 'bad', error: '失败', args_text: '{}' } }, baseProps)))
addCase('TimelineItem error', h(T.TimelineItem, Object.assign({ item: { kind: 'error', text: '错误步骤文本' } }, baseProps)))
addCase('TimelineItem unknown', h(T.TimelineItem, Object.assign({ item: { kind: 'wat' } }, baseProps)))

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
const treeMode = T.buildWorkspaceTree('workspace-tree', treeWorkspaces, rows, pinnedIdsFixture, {}, t)
const workspaceMode = T.buildWorkspaceTree('workspace', treeWorkspaces, rows, pinnedIdsFixture, {}, t)
const flatMode = T.buildWorkspaceTree('flat', treeWorkspaces, rows, pinnedIdsFixture, {}, t)
const rowProps = { t: t, viewMode: 'workspace-tree', tree: treeMode, selectedId: 'sess-1', onSelect: function () {}, onToggleWorkspace: function () {}, onViewModeChange: function () {} }
addCase('SessionsPane wide inline', h(T.SessionsPane, Object.assign({ variant: 'inline', onCollapse: function () {} }, rowProps)))
addCase('SessionsPane mid dropdown', h(T.SessionsPane, Object.assign({ variant: 'drop', onCollapse: function () {} }, rowProps)))
addCase('SessionsPane narrow full', h(T.SessionsPane, Object.assign({ variant: 'full' }, rowProps)))
addCase('SessionsPane empty', h(T.SessionsPane, Object.assign({ variant: 'inline', onCollapse: function () {}, tree: T.buildWorkspaceTree('workspace-tree', { items: [], archivedSessionIds: [], pinnedSessionIds: [] }, [], [], {}, t) }, rowProps)))
addCase('SessionsPane workspace mode', h(T.SessionsPane, Object.assign({}, rowProps, { variant: 'inline', onCollapse: function () {}, viewMode: 'workspace', tree: workspaceMode })))
addCase('SessionsPane flat mode', h(T.SessionsPane, Object.assign({}, rowProps, { variant: 'inline', onCollapse: function () {}, viewMode: 'flat', tree: flatMode })))
addCase('SessionsPane collapsed branch', h(T.SessionsPane, Object.assign({}, rowProps, { variant: 'inline', onCollapse: function () {}, viewMode: 'workspace-tree', tree: T.buildWorkspaceTree('workspace-tree', treeWorkspaces, rows, pinnedIdsFixture, { 'ws-1': true }, t) })))
addCase('EmployeeRail', h(T.EmployeeRail, { t: t, employee: 'gemini', onChange: function () {}, narrowRail: true, statusFor: function (id) { return id === 'gemini' ? { level: 'busy', label: '调用工具' } : { level: 'warn', label: '待审批' } } }))
addCase('MobileStrip', h(T.MobileStrip, { t: t, employee: 'deepseek', onChange: function () {}, statusFor: function () { return { level: 'idle', label: '空闲' } } }))
addCase('ChatHeader busy', h(T.ChatHeader, Object.assign({ data: snapshot, status: snapshot.status, binding: snapshot.binding, session: { displayTitle: '方案评审讨论' }, fallbackModel: 'gemini-4-neon-high', runningHere: true, busyOther: false, newDisabled: true, newing: false, onNew: function () {}, onOpenProcess: function () {}, onEnterNative: function () {} }, baseProps)))
addCase('ChatHeader no binding', h(T.ChatHeader, Object.assign({ data: { session: { title: '没有绑定' } }, status: { state: 'idle' }, binding: null, session: null, newDisabled: false, onNew: function () {}, onOpenProcess: function () {}, onEnterNative: function () {} }, baseProps)))
addCase('BusyBanner with title', h(T.BusyBanner, { t: t, title: '修登录超时 bug', canGo: true, onGo: function () {} }))
addCase('BusyBanner unknown', h(T.BusyBanner, { t: t, title: '', canGo: false, onGo: function () {} }))
addCase('ToolDetail done', h(T.ToolDetail, Object.assign({ tool: turnDone.timeline[1], onOpenJob: function () {} }, baseProps)))
addCase('ToolDetail error', h(T.ToolDetail, Object.assign({ tool: { display_name: 'bad', state: 'error', error: '炸了', args_text: '{}', output_truncated: true }, onOpenJob: function () {} }, baseProps)))
addCase('ToolGroup finished collapsed', h(T.ToolGroup, Object.assign({ tools: [turnDone.timeline[1], turnDone.timeline[2]], turn: turnDone, now: Date.now(), onOpenJob: function () {} }, baseProps)))
addCase('ToolGroup running', h(T.ToolGroup, Object.assign({ tools: [turnDone.timeline[1], turnRunning.timeline[1]], turn: turnRunning, now: Date.now(), onOpenJob: function () {} }, baseProps)))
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
addCase('MessageStream loading', h(T.MessageStream, { t: t, data: null, turns: [], sessionId: 'sess-1', loading: true, error: null, onReload: function () {}, awaitingHere: false, now: Date.now(), onRetryTurn: function () {}, onOpenJob: function () {}, onPickStarter: function () {}, scrollReset: 0 }))
addCase('MessageStream load error', h(T.MessageStream, { t: t, data: null, turns: [], sessionId: 'sess-1', loading: false, error: 'HTTP 500', onReload: function () {}, awaitingHere: false, now: Date.now(), onRetryTurn: function () {}, onOpenJob: function () {}, onPickStarter: function () {}, scrollReset: 0 }))
addCase('MessageStream empty', h(T.MessageStream, { t: t, data: snapshotIdle, turns: [], sessionId: 'sess-1', loading: false, error: null, onReload: function () {}, awaitingHere: false, now: Date.now(), onRetryTurn: function () {}, onOpenJob: function () {}, onPickStarter: function () {}, scrollReset: 0 }))
addCase('MessageStream turns + refresh error', h(T.MessageStream, { t: t, data: snapshotIdle, turns: snapshotIdle.turns, sessionId: 'sess-1', loading: false, error: 'network down', onReload: function () {}, awaitingHere: false, now: Date.now(), onRetryTurn: function () {}, onOpenJob: function () {}, onPickStarter: function () {}, scrollReset: 0 }))
addCase('MessageStream awaiting', h(T.MessageStream, { t: t, data: snapshotIdle, turns: [], sessionId: 'sess-1', loading: false, error: null, onReload: function () {}, awaitingHere: true, now: Date.now(), onRetryTurn: function () {}, onOpenJob: function () {}, onPickStarter: function () {}, scrollReset: 0 }))
addCase('ComposerBox normal', h(T.ComposerBox, { t: t, sessionId: 'sess-1', draft: '你好', setDraft: function () {}, model: 'gemini-4-neon-high', setModel: function () {}, runningHere: false, busyOther: false, sending: false, awaitingHere: false, stopping: false, error: '', onDismissError: function () {}, onSend: function () {}, onStop: function () {}, focusTick: 0 }))
addCase('ComposerBox running', h(T.ComposerBox, { t: t, sessionId: 'sess-1', draft: '', setDraft: function () {}, model: 'gemini-4-neon-high', setModel: function () {}, runningHere: true, busyOther: false, sending: false, awaitingHere: false, stopping: false, error: null, onDismissError: function () {}, onSend: function () {}, onStop: function () {}, focusTick: 0 }))
addCase('ComposerBox busy other + error + over limit', h(T.ComposerBox, { t: t, sessionId: 'sess-1', draft: 'x'.repeat(30001), setDraft: function () {}, model: 'gemini-4-neon-low', setModel: function () {}, runningHere: false, busyOther: true, sending: false, awaitingHere: false, stopping: false, error: '发送失败，请稍后重试。', onDismissError: function () {}, onSend: function () {}, onStop: function () {}, focusTick: 2 }))
addCase('ComposerBox no session', h(T.ComposerBox, { t: t, sessionId: '', draft: '', setDraft: function () {}, model: 'gemini-4-neon-high', setModel: function () {}, runningHere: false, busyOther: false, sending: false, awaitingHere: false, stopping: false }))
addCase('GeminiWorkspace loaded running', h(T.GeminiWorkspace, {
  t: t, sessionId: 'sess-1', session: { id: 'sess-1', displayTitle: '方案评审讨论' }, data: snapshot, snapLoading: false, snapError: null,
  onReload: function () {}, now: Date.now(), busyOther: false, busyTitle: '', occupiedVisible: false, onGoOccupied: function () {},
  runningHere: true, awaitingHere: false, onRetryTurn: function () {}, onOpenJob: function () {}, draft: '草稿', setDraft: function () {}, model: 'gemini-4-neon-high', setModel: function () {},
  sendingHere: false, stoppingHere: false, onSend: function () {}, onStop: function () {}, onNew: function () {}, newingHere: false, newDisabled: true,
  onOpenProcess: function () {}, onEnterNative: function () {}, actionError: '', onPickStarter: function () {}, composerError: '', onDismissError: function () {}, scrollReset: 0, focusTick: 0,
  notice: '', onHandoffToDeepSeek: function () {},
}))
addCase('GeminiWorkspace busy other', h(T.GeminiWorkspace, {
  t: t, sessionId: 'sess-2', session: { id: 'sess-2', displayTitle: '修登录超时 bug' }, data: snapshotOtherBusy, snapLoading: false, snapError: null,
  onReload: function () {}, now: Date.now(), busyOther: true, busyTitle: '方案评审讨论', occupiedVisible: true, onGoOccupied: function () {},
  runningHere: false, awaitingHere: false, onRetryTurn: function () {}, onOpenJob: function () {}, draft: '保留的草稿', setDraft: function () {}, model: 'gemini-4-neon-high', setModel: function () {},
  sendingHere: false, stoppingHere: false, onSend: function () {}, onStop: function () {}, onNew: function () {}, newingHere: false, newDisabled: true,
  onOpenProcess: function () {}, onEnterNative: function () {}, actionError: '新开失败', onPickStarter: function () {}, composerError: '', onDismissError: function () {}, scrollReset: 0, focusTick: 0,
  notice: '提示文本', onHandoffToDeepSeek: function () {},
}))
addCase('GeminiWorkspace loading', h(T.GeminiWorkspace, {
  t: t, sessionId: 'sess-1', session: null, data: null, snapLoading: true, snapError: null, onReload: function () {}, now: Date.now(),
  busyOther: false, busyTitle: '', occupiedVisible: false, onGoOccupied: function () {}, runningHere: false, awaitingHere: false, onRetryTurn: function () {}, onOpenJob: function () {},
  draft: '', setDraft: function () {}, model: 'gemini-4-neon-high', setModel: function () {}, sendingHere: false, stoppingHere: false, onSend: function () {}, onStop: function () {}, onNew: function () {},
  newingHere: false, newDisabled: false, onOpenProcess: function () {}, onEnterNative: function () {}, actionError: '', onPickStarter: function () {}, composerError: '', onDismissError: function () {}, scrollReset: 0, focusTick: 0,
}))
addCase('DeepSeekWorkspace with session', h(T.DeepSeekWorkspace, { t: t, session: { id: 'sess-1', displayTitle: '方案评审讨论', cwd: 'C:\\w\\proj', updatedAt: Date.now(), projectionValues: { agentPreset: 'default' } }, dsStatus: { level: 'busy', key: 'dsWorking' }, workspaces: { items: [{ workspaceId: 'ws-1', path: 'C:\\w\\proj', title: '闲聊工作区' }] }, onEnter: function () {}, onNew: function () {}, error: '' }))
addCase('DeepSeekWorkspace warn + model', h(T.DeepSeekWorkspace, { t: t, session: { id: 'sess-1', displayTitle: 'x', cwd: '', updatedAt: Date.now(), projectionValues: { model: 'deepseek-chat' } }, dsStatus: { level: 'warn', key: 'dsApproval' }, workspaces: null, onEnter: function () {}, onNew: function () {}, error: '打不开' }))
addCase('DeepSeekWorkspace empty', h(T.DeepSeekWorkspace, { t: t, session: null, dsStatus: { level: 'idle', key: 'dsIdle' }, workspaces: null, onEnter: function () {}, onNew: function () {}, error: '' }))
addCase('NoSessionPlaceholder', h(T.NoSessionPlaceholder, { t: t }))
addCase('ProcessDrawer loaded', h(T.ProcessDrawer, Object.assign({ data: snapshot, loading: false, error: null, onClose: function () {}, onReload: function () {}, now: Date.now(), openSession: function () {}, jumpJobId: 'job-2', sessionTitle: '方案评审讨论' }, baseProps)))
addCase('ProcessDrawer loading', h(T.ProcessDrawer, Object.assign({ data: null, loading: true, error: null, onClose: function () {}, onReload: function () {}, now: Date.now(), openSession: function () {}, jumpJobId: '', sessionTitle: '' }, baseProps)))
addCase('ProcessDrawer error', h(T.ProcessDrawer, Object.assign({ data: null, loading: false, error: 'HTTP 500', onClose: function () {}, onReload: function () {}, now: Date.now(), openSession: function () {}, jumpJobId: '', sessionTitle: '' }, baseProps)))
addCase('ProcessDrawer empty', h(T.ProcessDrawer, Object.assign({ data: Object.assign({}, snapshot, { turns: [], binding: null, jobs: [] }), loading: false, error: null, onClose: function () {}, onReload: function () {}, now: Date.now(), openSession: function () {}, jumpJobId: '', sessionTitle: '' }, baseProps)))
addCase('JobsSection agy variant', h(T.JobsSection, Object.assign({ jobs: jobs, relatedIds: ['job-1'], total: 2, truncated: false, now: Date.now(), openSession: function () {}, variant: 'agy' }, baseProps)))
addCase('JobsSection ec variant', h(T.JobsSection, Object.assign({ jobs: jobs, relatedIds: [], total: 2, truncated: true, now: Date.now(), openSession: function () {}, variant: 'ec', idPrefix: 'ec-job-' }, baseProps)))
addCase('ThreadTurn completed', h(T.ThreadTurn, Object.assign({ turn: turnDone, index: 0, now: Date.now(), onJump: function () {} }, baseProps)))
addCase('ThreadTurn running', h(T.ThreadTurn, Object.assign({ turn: turnRunning, index: 1, now: Date.now(), onJump: function () {} }, baseProps)))
addCase('ThreadTurn failed', h(T.ThreadTurn, Object.assign({ turn: turnFailed, index: 2, now: Date.now(), onJump: function () {} }, baseProps)))
addCase('ThreadPanel loading', h(T.ThreadPanel, Object.assign({ sessionId: 'sess-1', openSession: function () {} }, baseProps)))
addCase('LegacyPanel loading', h(T.LegacyPanel, Object.assign({ openSession: function () {} }, baseProps)))
addCase('RightPaneView thread loading', h(T.RightPaneView, Object.assign({ sessionId: 'sess-1', openSession: function () {} }, baseProps)))
addCase('RightPaneView legacy loading', h(T.RightPaneView, Object.assign({ openSession: function () {} }, baseProps)))
addCase('OpenButton', h(T.OpenButton, Object.assign({ openPanel: function () {} }, baseProps)))
addCase('ChatHeader no data', h(T.ChatHeader, Object.assign({ data: null, status: null, binding: null, session: null, newDisabled: false, onNew: function () {}, onOpenProcess: function () {} }, baseProps)))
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
expect('folderPathOf windows drive', T.folderPathOf('C:\\foo\\bar\\') === 'C:/foo/bar')
expect('folderPathOf UNC', T.folderPathOf('\\\\server\\share\\dir\\') === '//server/share/dir')
expect('folderPathOf POSIX keeps backslashes', T.folderPathOf('/a/b/') === '/a/b' && T.folderPathOf('/a\\b') === '/a\\b')
expect('owningParentFolder longest strict parent', T.owningParentFolderOf('C:\\proj\\sub\\deep', ['C:\\proj', 'C:\\proj\\sub', 'C:\\other']) === 'C:\\proj\\sub')
expect('owningParentFolder not sibling prefix', T.owningParentFolderOf('C:\\foobar', ['C:\\foo']) === undefined)
expect('owningParentFolder not itself', T.owningParentFolderOf('C:\\proj', ['C:\\proj']) === undefined)
expect('owningParentFolder case-sensitive', T.owningParentFolderOf('c:\\proj\\sub', ['C:\\proj']) === undefined && T.owningParentFolderOf('C:\\proj\\sub', ['c:\\proj']) === undefined)
expect('owningParentFolder mixed slashes + trailing', T.owningParentFolderOf('C:/proj/sub/', ['C:\\proj\\']) === 'C:\\proj\\')
expect('owningParentFolder UNC', T.owningParentFolderOf('\\\\srv\\share\\a\\b', ['\\\\srv\\share\\a']) === '\\\\srv\\share\\a')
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
expect('sortSessionRows pinned order then updatedAt', T.sortSessionRows(rows, ['sess-4', 'sess-2']).map(function (r) { return r.session.id }).join(',') === 'sess-4,sess-2,sess-1,sess-5,sess-3')
const treeSections = treeMode.sections
const ungroupedSection = treeSections[treeSections.length - 1]
expect('buildWorkspaceTree nests child under parent', treeSections.length === 3 && treeSections[0].workspaceId === 'ws-1' && treeSections[1].workspaceId === 'ws-3' && treeSections[0].children.length === 1 && treeSections[0].children[0].workspaceId === 'ws-2')
expect('buildWorkspaceTree counts self+children', treeSections[0].ownCount === 2 && treeSections[0].children[0].count === 1 && treeSections[0].count === 3)
expect('buildWorkspaceTree own rows pinned+updatedAt', treeSections[0].rows.map(function (r) { return r.session.id }).join(',') === 'sess-2,sess-1' && treeSections[0].children[0].rows.map(function (r) { return r.session.id }).join(',') === 'sess-4')
expect('buildWorkspaceTree keeps items order', treeSections.map(function (s) { return s.key }).join(',') === 'ws-ws-1,ws-ws-3,ungrouped')
expect('buildWorkspaceTree ungrouped at end', ungroupedSection.type === 'ungrouped' && ungroupedSection.title === '未分组' && ungroupedSection.rows.map(function (r) { return r.session.id }).join(',') === 'sess-5' && ungroupedSection.count === 1)
expect('buildWorkspaceTree running from rows', treeSections[0].running === true && treeSections[0].children[0].running === false && treeSections[1].running === false)
expect('workspace mode single-level items order', workspaceMode.sections.map(function (s) { return s.key }).join(',') === 'ws-ws-1,ws-ws-2,ws-ws-3,ungrouped' && workspaceMode.sections.every(function (s) { return s.children.length === 0 }) && workspaceMode.sections[0].count === 2 && workspaceMode.sections[1].count === 1)
expect('flat mode pinned then updatedAt', flatMode.flat.map(function (r) { return r.session.id }).join(',') === 'sess-2,sess-1,sess-5,sess-4,sess-3')
expect('flat mode has no sections', flatMode.sections.length === 0)
const collapsedTree = T.buildWorkspaceTree('workspace-tree', treeWorkspaces, rows, pinnedIdsFixture, { 'ws-1': true }, t)
expect('collapsed flag passed through, rows kept in data', collapsedTree.sections[0].collapsed === true && collapsedTree.sections[0].rows.length === 2)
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
function treeSig(view) {
  return JSON.stringify(view.sections.map(function (s) {
    return [s.key, s.type, s.count, s.collapsed, s.rows.map(function (r) { return r.session.id }), s.children.map(function (c) { return [c.key, c.count, c.rows.map(function (r) { return r.session.id })] })]
  }))
}
expect('employee switch keeps tree structure (data layer)', treeSig(T.buildWorkspaceTree('workspace-tree', treeWorkspaces, gemRows, pinnedIdsFixture, {}, t)) === treeSig(T.buildWorkspaceTree('workspace-tree', treeWorkspaces, dsRows, pinnedIdsFixture, {}, t)))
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
const pdCap = capture(h(T.ProcessDrawer, Object.assign({ data: snapshot, loading: false, error: null, onClose: function () {}, onReload: function () {}, now: Date.now(), openSession: function () {}, jumpJobId: '', sessionTitle: '方案评审讨论' }, baseProps)))
check2('ProcessDrawer summary uses 共 N 轮', pdCap.text.indexOf('共 2 轮') >= 0 && pdCap.text.indexOf('轮次 1') >= 0 && pdCap.text.indexOf('轮次 2') >= 0)
const inlineTreeCap = capture(h(T.SessionsPane, Object.assign({ variant: 'inline', onCollapse: function () {} }, rowProps)))
check2('SessionsPane tree shows parent/child/ungrouped + mode switch', inlineTreeCap.text.indexOf('闲聊工作区') >= 0 && inlineTreeCap.text.indexOf('子项目') >= 0 && inlineTreeCap.text.indexOf('其他工作区') >= 0 && inlineTreeCap.text.indexOf('未分组') >= 0 && inlineTreeCap.text.indexOf('未分组会话') >= 0 && inlineTreeCap.text.indexOf('目录树') >= 0 && inlineTreeCap.text.indexOf('平铺') >= 0)
const dropTreeCap = capture(h(T.SessionsPane, Object.assign({ variant: 'drop', onCollapse: function () {} }, rowProps)))
check2('SessionsPane drop variant consumes onCollapse', dropTreeCap.hosts.some(function (el) { return el.props.title === '收起会话列表' }))
const flatCap = capture(h(T.SessionsPane, Object.assign({ variant: 'inline', onCollapse: function () {} }, rowProps, { viewMode: 'flat', tree: flatMode })))
check2('SessionsPane flat drops group heads', flatCap.text.indexOf('闲聊工作区') === -1 && flatCap.hosts.every(function (el) { return typeof el.props.className !== 'string' || el.props.className.indexOf('ec-ws-group') === -1 }) && flatCap.text.indexOf('未分组会话') >= 0 && flatCap.text.indexOf('子项目会话') >= 0)
const collapsedCap = capture(h(T.SessionsPane, Object.assign({ variant: 'inline', onCollapse: function () {} }, rowProps, { viewMode: 'workspace-tree', tree: collapsedTree })))
check2('SessionsPane collapsed branch hides rows', collapsedCap.text.indexOf('闲聊工作区') >= 0 && collapsedCap.text.indexOf('方案评审讨论') === -1 && collapsedCap.text.indexOf('子项目会话') === -1 && collapsedCap.text.indexOf('未分组会话') >= 0)
let handoffGot = ''
const handoffTurnCap = capture(h(T.GeminiTurnBlock, Object.assign({ turn: turnDone, now: Date.now(), onHandoffToDeepSeek: function (text) { handoffGot = text } }, baseProps)))
const handoffBtn = handoffTurnCap.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-handoff-btn') !== -1 })[0]
check2('completed turn renders handoff button', !!handoffBtn && handoffTurnCap.text.indexOf('转交给 DeepSeek（填入草稿）') >= 0)
if (handoffBtn) handoffBtn.props.onClick()
check2('handoff button passes final reply text', !!handoffBtn && handoffGot === turnDone.response)
const runningTurnCap = capture(h(T.GeminiTurnBlock, Object.assign({ turn: turnRunning, now: Date.now(), onHandoffToDeepSeek: function () {} }, baseProps)))
check2('running turn has no handoff button', runningTurnCap.hosts.every(function (el) { return !(typeof el.props.className === 'string' && el.props.className.indexOf('ec-handoff-btn') !== -1) }))
const busyHeaderCap = capture(h(T.ChatHeader, Object.assign({ data: snapshotIdle, status: snapshotIdle.status, binding: snapshotIdle.binding, session: null, fallbackModel: 'gemini-4-neon-high', runningHere: false, busyOther: true, newDisabled: true, newing: false, onNew: function () {}, onOpenProcess: function () {}, onEnterNative: function () {} }, baseProps)))
const newBtn = busyHeaderCap.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-btn--new') !== -1 })[0]
check2('v12 ChatHeader omits topbar new-chat button (single sidebar entry) + keeps unified native action label', !newBtn && busyHeaderCap.text.indexOf('原生详情 / 轨迹 ↗') >= 0)
check2('ChatHeader shows model/cwd/title', busyHeaderCap.text.indexOf('Neon High') >= 0 && busyHeaderCap.text.indexOf('C:\\w\\proj') >= 0 && busyHeaderCap.text.indexOf('方案评审讨论') >= 0)
const gemThinkCap = capture(h(T.ChatHeader, Object.assign({ data: Object.assign({}, snapshotIdle, { status: { state: 'thinking' } }), status: { state: 'thinking' }, binding: snapshotIdle.binding, session: null, fallbackModel: 'gemini-4-neon-high', runningHere: true, busyOther: false, newDisabled: false, newing: false, onNew: function () {}, onOpenProcess: function () {}, onEnterNative: function () {} }, baseProps)))
const gemFailCap = capture(h(T.ChatHeader, Object.assign({ data: Object.assign({}, snapshotIdle, { status: { state: 'failed' } }), status: { state: 'failed' }, binding: snapshotIdle.binding, session: null, fallbackModel: 'gemini-4-neon-high', runningHere: false, busyOther: false, newDisabled: false, newing: false, onNew: function () {}, onOpenProcess: function () {}, onEnterNative: function () {} }, baseProps)))
const gemIdleCap = capture(h(T.ChatHeader, Object.assign({ data: snapshotIdle, status: snapshotIdle.status, binding: snapshotIdle.binding, session: null, fallbackModel: 'gemini-4-neon-high', runningHere: false, busyOther: false, newDisabled: false, newing: false, onNew: function () {}, onOpenProcess: function () {}, onEnterNative: function () {} }, baseProps)))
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
check2('DeepSeek unified WorkspaceShell topbar + embedded host (shared busy dot instead of visible 工作中 pill)', dsNativeCap.text.indexOf('DeepSeek') >= 0 && dsNativeCap.text.indexOf('工作中') === -1 && dotOf(dsNativeCap, 'busy', '工作中') && dsNativeCap.text.indexOf('方案评审讨论') >= 0 && dsNativeCap.text.indexOf('C:\\w\\proj') >= 0 && dsNativeCap.text.indexOf('带剪贴板内容到 Gemini') >= 0 && dsNativeCap.text.indexOf('原生详情 / 轨迹 ↗') >= 0 && dsNativeCap.text.indexOf('native:employeeCenter.deepseek.host:sess-1') >= 0)
check2('handoff notice rendered in shell', dsNativeCap.text.indexOf('已填入 DeepSeek 草稿（未发送）') >= 0)
const dsFallbackCap = capture(h(T.DeepSeekWorkspaceNative, Object.assign({}, dsNativeProps, { renderFactorySlot: undefined })))
check2('native fallback keeps shell + old workbench card', dsFallbackCap.text.indexOf('DeepSeek 工作台') >= 0 && dsFallbackCap.text.indexOf('原生详情 / 轨迹 ↗') >= 0)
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
const tabEntry = reg.slots.filter(function (x) { return x[0].name === 'sidebar.right.pane.tab' })[0]
check2('right tab + header action kept', !!tabEntry && tabEntry[0].key === '@local/dsh-ai-team' && tabEntry[1] === T.RightPaneView
  && reg.slots.some(function (x) { return x[0].name === 'conversation.session.header.actions' && x[0].id === 'agy-panel-open' && x[1] === T.OpenButton }))
const hostFactory = reg.factories.filter(function (x) { return x[0].name === 'employeeCenter.deepseek.host' })[0]
const hostInject = hostFactory && typeof hostFactory[0].inject === 'function' ? hostFactory[0].inject() : null
check2('root factory employeeCenter.deepseek.host declared with session child', !!hostFactory && hostFactory[0].scope === 'root' && hostFactory[1] === T.DeepSeekNativeHost
  && !!hostFactory[0].children && !!hostFactory[0].children['employeeCenter.deepseek.conversation'] && hostFactory[0].children['employeeCenter.deepseek.conversation'].scope === 'session'
  && !!hostInject && typeof hostInject.retain === 'function' && typeof hostInject.connectWorkspace === 'function')
check2('session child slot employeeCenter.deepseek.conversation registered', reg.slots.some(function (x) { return x[0].name === 'employeeCenter.deepseek.conversation' && x[1] === T.DeepSeekNativeConversation }))
const tabType = reg.tabs[0]
check2('sidebarRightTabs type keeps id/kind + Gemini 过程 title', !!tabType && tabType.id === '@local/dsh-ai-team' && tabType.kind === 'agy-panel' && typeof tabType.title === 'function' && tabType.title() === 'Gemini 过程')
const dictEntry = reg.dicts[0]
check2('locale dictionary registers zh + en with turnCountTotal', !!dictEntry && dictEntry[0] === 'agyPanel' && !!dictEntry[1].zh['turnCountTotal'] && /turn/.test(dictEntry[1].en['turnCountTotal']))
check2('apply registers a style element effect', src.indexOf("el.setAttribute('data-dsh-agy-panel', 'style')") >= 0)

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
const flatGemTree = T.buildWorkspaceTree('flat', treeWorkspaces, rowsGeminiView, [], {}, t)
const flatDsTree = T.buildWorkspaceTree('flat', treeWorkspaces, rowsDeepSeekView, [], {}, t)
const countRowSpinners = function (tree) {
  const cap = capture(h(T.SessionsPane, Object.assign({}, rowProps, { variant: 'inline', onCollapse: function () {}, viewMode: 'flat', tree: tree })))
  return cap.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-spin') === 0 }).length
}
check2('fix1 rendered row spinners: Gemini view 1 (g-running) vs DeepSeek view 2 (ds-running+ds-pending)', countRowSpinners(flatGemTree) === 1 && countRowSpinners(flatDsTree) === 2)

// --- fix4: two-phase branch computation ------------------------------------
const wsTwoPhase = {
  items: [
    { workspaceId: 'parent', path: 'C:\\a', title: 'A', sessionIds: ['child-sess'] },
    { workspaceId: 'child', path: 'C:\\a\\b', title: 'B', sessionIds: ['target-1'] },
  ],
}
expect('fix4 branch helper returns null while workspaces empty', T.workspaceBranchIdsForSession('target-1', { items: [] }) === null && T.workspaceBranchIdsForSession('target-1', null) === null)
const twoPhaseBranch = T.workspaceBranchIdsForSession('target-1', wsTwoPhase)
expect('fix4 branch helper finds direct + ancestor after workspaces arrive', Array.isArray(twoPhaseBranch) && twoPhaseBranch.length === 2 && twoPhaseBranch.indexOf('child') !== -1 && twoPhaseBranch.indexOf('parent') !== -1)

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
  globalThis.fetch = typeof options.fetch === 'function' ? options.fetch : function () { return new Promise(function () {}) }
  const host = mountManual(T.EmployeeCenterPage, props)
  host.flush()
  // v16: product default is the room's GROUP view. Existing page-level tests
  // below exercise the private DeepSeek/Gemini/intranet workspaces, so this
  // harness opts them back into the requested private room mode unless a test
  // explicitly passes groupDefault:true to assert the new default.
  if (!options.groupDefault) {
    let bar = findOne(host.output, function (el) { return el.type === T.RoomModeBar })
    if (options.employee === 'intranet') {
      // Wait for the remote health probe to settle so dm:intranet is allowed
      // when available; otherwise fall back to dm:deepseek as before.
      for (let i = 0; i < 8; i++) { await Promise.resolve(); host.flush(); bar = findOne(host.output, function (el) { return el.type === T.RoomModeBar }); if (bar && bar.props && bar.props.healthAvailable === true) break }
    }
    if (bar && bar.props && bar.props.mode === 'group' && typeof bar.props.onMode === 'function') {
      const target = options.employee === 'gemini' ? 'dm:gemini' : (options.employee === 'intranet' ? (bar.props.healthAvailable === true ? 'dm:intranet' : 'dm:deepseek') : (options.employee === 'codex' ? 'dm:codex' : 'dm:deepseek'))
      bar.props.onMode(target)
      host.flush()
    }
  }
  return {
    host: host,
    props: props,
    storage: storageMap,
    deferredFills: deferredFills,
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
const midTitleBtn = findOne(ph1.host.output, function (el) { return el.type === 'button' && el.props && typeof el.props.className === 'string' && el.props.className.indexOf('ec-ws-title-btn') !== -1 })
check2('fix6 mid harness renders title dropdown button', !!midTitleBtn)
if (midTitleBtn) midTitleBtn.props.onClick()
ph1.host.flush()
const dropPane = findOne(ph1.host.output, function (el) { return el.type === T.SessionsPane && el.props && el.props.variant === 'drop' })
check2('fix6 mid dropdown opens with SessionsPane drop', !!dropPane && typeof dropPane.props.onCollapse === 'function')
const collapsedBeforeMid = ph1.storage.get('ec.panel.collapsed')
if (dropPane) dropPane.props.onCollapse()
ph1.host.flush()
const collapsedAfterMid = ph1.storage.get('ec.panel.collapsed')
check2('fix6 mid dropdown onCollapse closes only: no ec.panel.collapsed write / no collapse state change', collapsedBeforeMid === undefined && collapsedAfterMid === undefined && !findOne(ph1.host.output, function (el) { return el.type === T.SessionsPane && el.props && el.props.variant === 'drop' }))
ph1.resizeTo(1200)
const inlinePane = findOne(ph1.host.output, function (el) { return el.type === T.SessionsPane && el.props && el.props.variant === 'inline' })
check2('fix6 wide harness shows inline SessionsPane', !!inlinePane && typeof inlinePane.props.onCollapse === 'function')
if (inlinePane) inlinePane.props.onCollapse()
ph1.host.flush()
check2('fix6 wide manual collapse still writes ec.panel.collapsed=1 and hides inline pane', ph1.storage.get('ec.panel.collapsed') === '1' && !findOne(ph1.host.output, function (el) { return el.type === T.SessionsPane && el.props && el.props.variant === 'inline' }))
ph1.unmount()

// fix4 two-phase page harness: workspaces empty at mount, populated on the next render
const autoSessions = {
  ids: ['sess-1', 'sess-2'],
  byId: {
    'sess-1': { id: 'sess-1', displayTitle: '选中的子工作区会话', cwd: 'C:\\w\\parent\\child', running: false, blank: false, updatedAt: Date.now(), retainedBy: { mainView: 1 }, projectionValues: {} },
    'sess-2': { id: 'sess-2', displayTitle: '父工作区会话', cwd: 'C:\\w\\parent', running: false, blank: false, updatedAt: Date.now() - 1000, retainedBy: {}, projectionValues: {} },
  },
  phase: 'ready',
}
const wsParent = { workspaceId: 'wsp', path: 'C:\\w\\parent', title: '父工作区', sessionIds: ['sess-2'] }
const wsChild = { workspaceId: 'wsc', path: 'C:\\w\\parent\\child', title: '子工作区', sessionIds: ['sess-1'] }
const ph2 = await mountPageHarness({
  width: 1200, employee: 'deepseek', sessions: autoSessions,
  workspaces: { items: [], archivedSessionIds: [], pinnedSessionIds: [] },
  viewPrefs: { groupBy: 'workspace-tree', collapsed: { wsp: true, wsc: true } },
})
const prefsBeforeWs = JSON.parse(ph2.storage.get('ec.sessions.view.v1'))
check2('fix4 phase1 (workspaces empty): selected branch stays collapsed, not marked handled', prefsBeforeWs.collapsed.wsp === true && prefsBeforeWs.collapsed.wsc === true)
ph2.setWorkspaces({ items: [wsParent, wsChild], archivedSessionIds: [], pinnedSessionIds: [] })
const prefsAfterWs = JSON.parse(ph2.storage.get('ec.sessions.view.v1'))
check2('fix4 phase2 (workspaces arrive later): selected branch auto-expands and persists', !prefsAfterWs.collapsed.wsp && !prefsAfterWs.collapsed.wsc && prefsAfterWs.groupBy === 'workspace-tree')
ph2.unmount()

// fix3b page harness: new handoff aborts old; aborted result shows no notice; merged notice wording
const ph3 = await mountPageHarness({ width: 1200, employee: 'gemini' })
const gemEl3 = findOne(ph3.host.output, function (el) { return el.type === T.GeminiWorkspace })
check2('fix3b page harness exposes Gemini handoff handler', !!gemEl3 && typeof gemEl3.props.onHandoffToDeepSeek === 'function')
const handler3 = gemEl3 ? gemEl3.props.onHandoffToDeepSeek : function () {}
handler3('第一条回复')
ph3.host.flush()
check2('fix3b first handoff: DeepSeek selected with live AbortSignal', ph3.deferredFills.length === 1 && !!ph3.deferredFills[0].signal && ph3.deferredFills[0].signal.aborted === false && !!findOne(ph3.host.output, function (el) { return el.type === T.DeepSeekWorkspaceNative }))
handler3('第二条回复')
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
ph4.host.flush()
const sig4 = ph4.deferredFills[0] ? ph4.deferredFills[0].signal : null
const bar4 = findOne(ph4.host.output, function (el) { return el.type === T.RoomModeBar })
check2('fix3b harness has RoomModeBar + pending fill', !!bar4 && !!sig4 && sig4.aborted === false)
if (bar4) bar4.props.onMode('dm:gemini')
ph4.host.flush()
check2('fix3b switching employee away from DeepSeek aborts pending handoff', !!sig4 && sig4.aborted === true && !!findOne(ph4.host.output, function (el) { return el.type === T.GeminiWorkspace }))
if (ph4.deferredFills[0]) ph4.deferredFills[0].resolve({ status: 'filled' })
await settle()
ph4.host.flush()
const gemAfterLeave = findOne(ph4.host.output, function (el) { return el.type === T.GeminiWorkspace })
check2('fix3b aborted-on-leave fill produces no notice', !!gemAfterLeave && gemAfterLeave.props.notice === '')
ph4.unmount()

// fix3b changing selected session aborts; unmount aborts
const ph5 = await mountPageHarness({ width: 1200, employee: 'gemini' })
const gemEl5 = findOne(ph5.host.output, function (el) { return el.type === T.GeminiWorkspace })
if (gemEl5) gemEl5.props.onHandoffToDeepSeek('回复')
ph5.host.flush()
const sig5 = ph5.deferredFills[0] ? ph5.deferredFills[0].signal : null
const pane5 = findOne(ph5.host.output, function (el) { return el.type === T.SessionsPane && el.props && el.props.variant === 'inline' })
check2('fix3b harness has inline SessionsPane + pending fill', !!pane5 && !!sig5 && sig5.aborted === false)
if (pane5) pane5.props.onSelect('sess-2')
ph5.host.flush()
check2('fix3b changing selected session aborts pending handoff', !!sig5 && sig5.aborted === true)
if (ph5.deferredFills[0]) ph5.deferredFills[0].resolve({ status: 'filled' })
await settle()
ph5.host.flush()
const dsAfterSessionChange = findOne(ph5.host.output, function (el) { return el.type === T.DeepSeekWorkspaceNative })
check2('fix3b aborted-on-session-change fill produces no notice', !!dsAfterSessionChange && dsAfterSessionChange.props.notice === '')
ph5.unmount()
const ph6 = await mountPageHarness({ width: 1200, employee: 'gemini' })
const gemEl6 = findOne(ph6.host.output, function (el) { return el.type === T.GeminiWorkspace })
if (gemEl6) gemEl6.props.onHandoffToDeepSeek('回复')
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
expect('v21 remotePollDelay: selected intranet active 2000ms / idle 4500ms', T.remotePollDelay('intranet', 2, true) === 2000 && T.remotePollDelay('intranet', 0, true) === 4500 && T.remotePollDelay('intranet', 2, false) === null)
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
const vmIntranetRows = T.buildRows(vmIntranetVisible, new Map(), new Map(), 'intranet', t, '', vmRemoteKnown)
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
check2('v21/v12 RemoteWorkspace shows third employee, topbar, workspace, remote short id, actions (no topbar new-chat button)', vmWsText.indexOf('出差 DS') >= 0 && vmWsText.indexOf('在线') >= 0 && vmWsText.indexOf('remote-s') >= 0 && vmWsText.indexOf('alpha') >= 0 && vmWsText.indexOf('新对话') === -1 && vmWsText.indexOf('外派记录') >= 0 && vmWsText.indexOf('刷新') >= 0 && vmWsText.indexOf('原会话') >= 0 && vmWsText.indexOf('本地会话 sess-1') >= 0)
check2('v21 RemoteWorkspace pending bar: count/types/titles/workspace/remaining minutes/hints', vmWsText.indexOf('待审批 3 项') >= 0 && vmWsText.indexOf('核对部署清单') >= 0 && vmWsText.indexOf('拉取报表') >= 0 && vmWsText.indexOf('保存内网凭据') >= 0 && vmWsText.indexOf('任务') >= 0 && vmWsText.indexOf('文件拉取') >= 0 && vmWsText.indexOf('凭据保存') >= 0 && vmWsText.indexOf('剩余 5 分钟') >= 0 && vmWsText.indexOf('剩余 2 分钟') >= 0 && vmWsText.indexOf('剩余 1 分钟') >= 0 && vmWsText.indexOf('请到内网执行 /relay pending 查看并批准') >= 0 && vmWsText.indexOf('本页刚发送的验证码见下方任务卡（仅本次显示）') >= 0)
check2('v21 RemoteWorkspace task stream: right user text/via DeepSeek/pending code+countdown/progress/result/error', vmWsText.indexOf('请核对内网部署清单') >= 0 && vmWsText.indexOf('由工具发起的指令') >= 0 && vmWsText.indexOf('via DeepSeek') >= 0 && vmWsText.indexOf('内网批准验证码') >= 0 && vmWsText.indexOf(sampleDigits2) >= 0 && vmWsText.indexOf('复制 /relay 命令') >= 0 && vmWsText.indexOf('还有 5:00 过期') >= 0 && vmWsText.indexOf('步骤 2/3 正在同步文件') >= 0 && vmWsText.indexOf('暂不支持远程停止') >= 0 && vmWsText.indexOf('结果第一行') >= 0 && vmWsText.indexOf('结果第二行 <b>不是 HTML</b>') >= 0 && vmWsText.indexOf('失败') >= 0 && vmWsText.indexOf('远端命令退出码 2') >= 0)
check2('v21 RemoteWorkspace never renders unknown/sensitive fixture fields or verification codes from pending/records/tasks', vmForbidden.every(function (x) { return vmWsText.indexOf(x) === -1 }))
check2('v21 RemoteWorkspace pending bar itself never shows the in-memory code', (function () {
  const pb = capture(h(T.RemotePendingBar, { t: t, sessionId: 'sess-1', data: vmSnap, error: null, loading: false, now: vmNow, codes: vmCodes, onReload: function () {} }))
  return pb.text.indexOf(sampleDigits2) === -1 && pb.text.indexOf('SENTINEL_PENDING_CODE') === -1 && pb.text.indexOf('SENTINEL_PENDING_SECRET') === -1 && pb.text.indexOf('SENTINEL_PULL_CODE') === -1 && pb.text.indexOf('本页刚发送的验证码见下方任务卡') >= 0
})())
check2('v21 RemoteWorkspace exposes history/drawer trigger and no model select', vmWsText.indexOf('外派记录') >= 0 && !vmWsCap.hosts.some(function (el) { return el.type === 'select' }))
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
const vmResultHost = vmWsCap.hosts.filter(function (el) { return el.type === 'div' && el.props.className === 'ec-remote-result' })[0]
check2('v21 completed result is plain React text with pre-wrap, newline preserved, HTML not parsed', !!vmResultHost && vmResultHost.props.style && vmResultHost.props.style.whiteSpace === 'pre-wrap' && typeof vmResultHost.props.children === 'string' && vmResultHost.props.children.indexOf('\n') >= 0 && vmResultHost.props.children.indexOf('<b>不是 HTML</b>') >= 0 && !vmWsCap.hosts.some(function (el) { return el.type === 'b' || el.type === 'script' }))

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
check2('v21 pending bar empty/offline states', capture(h(T.RemotePendingBar, { t: t, data: Object.assign({}, vmSnap, { pending: [] }), error: null, loading: false, now: vmNow, codes: vmCodes, onReload: function () {} })).text.indexOf('暂无待审批事项') >= 0 && capture(h(T.RemotePendingBar, { t: t, data: Object.assign({}, vmSnap, { pending: [], connectivity: { state: 'offline' } }), error: null, loading: false, now: vmNow, codes: vmCodes, onReload: function () {} })).text.indexOf('暂无待审批事项 · 当前离线') >= 0)
const vmPendingErrCap = capture(h(T.RemotePendingBar, { t: t, data: null, error: '读取炸了', loading: false, now: vmNow, codes: vmCodes, onReload: function () {} }))
check2('v21 pending bar error keeps controlled message + retry', vmPendingErrCap.text.indexOf('读取待审批信息失败：读取炸了') >= 0 && vmPendingErrCap.hosts.some(function (el) { return el.type === 'button' && typeof el.props.onClick === 'function' }))

// --- direct render: records drawer ------------------------------------------
let vmDrawerClosed = 0
const vmDrawerCap = capture(h(T.RemoteRecordsDrawer, { t: t, data: vmSnap, error: null, loading: false, now: vmNow, onReload: function () {}, onClose: function () { vmDrawerClosed++ } }))
check2('v21 records drawer: title/subtitle/role dialog/all types/tool via DeepSeek/result/error', vmDrawerCap.text.indexOf('外派记录') >= 0 && vmDrawerCap.text.indexOf('最近 30 条（含工具发起的请求）· 只读') >= 0 && vmDrawerCap.text.indexOf('via DeepSeek') >= 0 && vmDrawerCap.text.indexOf('文件拉取') >= 0 && vmDrawerCap.text.indexOf('凭据保存') >= 0 && vmDrawerCap.text.indexOf('已完成') >= 0 && vmDrawerCap.text.indexOf('已拒绝') >= 0 && vmDrawerCap.text.indexOf('工具结果 ✓') >= 0 && vmDrawerCap.text.indexOf('无权限') >= 0 && vmDrawerCap.text.indexOf('alpha') >= 0 && vmDrawerCap.text.indexOf('beta') >= 0)
check2('v21 records drawer hides all sensitive/unknown fields and codes', vmDrawerCap.text.indexOf(sampleDigits2) === -1 && vmDrawerCap.text.indexOf('SENTINEL_RECORD_CODE') === -1 && vmDrawerCap.text.indexOf('SENTINEL_RECORD_TOKEN') === -1 && vmDrawerCap.text.indexOf('SENTINEL_RECORD_UNKNOWN') === -1 && vmDrawerCap.text.indexOf('SENTINEL_RECORD_SECRET_VALUE') === -1)
const vmDialog = vmDrawerCap.hosts.filter(function (el) { return el.props.role === 'dialog' && el.props['aria-modal'] === 'true' })[0]
check2('v21 records drawer has dialog/mask/X close handlers', !!vmDialog && vmDrawerCap.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-drawer-mask') !== -1 && typeof el.props.onClick === 'function' }) && vmDrawerCap.hosts.some(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-remote-drawer-close') !== -1 && typeof el.props.onClick === 'function' }))
const vmMask = vmDrawerCap.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-drawer-mask') !== -1 && typeof el.props.onClick === 'function' })[0]
if (vmMask) vmMask.props.onClick()
check2('v21 records drawer mask close callback works', vmDrawerClosed === 1)
const vmDrawerEmpty = capture(h(T.RemoteRecordsDrawer, { t: t, data: Object.assign({}, vmSnap, { records: [] }), error: null, loading: false, now: vmNow, onReload: function () {}, onClose: function () {} }))
check2('v21 records drawer empty state', vmDrawerEmpty.text.indexOf('暂无外派记录') >= 0 && vmDrawerEmpty.text.indexOf('通过AI们或 DeepSeek 工具发出的请求会显示在这里。') >= 0)
const vmDrawerErr = capture(h(T.RemoteRecordsDrawer, { t: t, data: null, error: '网络错误', loading: false, now: vmNow, onReload: function () {}, onClose: function () {} }))
check2('v21 records drawer error state with retry', vmDrawerErr.text.indexOf('读取外派记录失败：网络错误') >= 0 && vmDrawerErr.hosts.some(function (el) { return el.type === 'button' && el.props.children === '重试' }))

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
storageMap.set('ec.last.employee.v1', 'intranet')
const vmStoredIntranet = T.readStoredEmployee()
storageMap.set('ec.last.employee.v1', 'gemini')
const vmStoredGemini = T.readStoredEmployee()
storageMap.set('ec.last.employee.v1', 'bogus')
const vmStoredBogus = T.readStoredEmployee()
storageMap.clear()
storageMap.set('ec.last.employee.v1', 'codex')
const vmStoredCodex = T.readStoredEmployee()
storageMap.clear()
expect('v21/v22 readStoredEmployee allows intranet/gemini/deepseek/codex and defaults deepseek for unknown', vmStoredIntranet === 'intranet' && vmStoredGemini === 'gemini' && vmStoredCodex === 'codex' && T.readStoredEmployee() === 'deepseek' && vmStoredBogus === 'deepseek')
expect('v21/v22 EMPLOYEES order + ChatGPT(codex) + third(intranet) employee definition', T.EMPLOYEES.length === 4 && T.EMPLOYEES[0].id === 'gemini' && T.EMPLOYEES[1].id === 'deepseek' && T.EMPLOYEES[2].id === 'codex' && T.EMPLOYEES[2].name === 'ChatGPT' && T.EMPLOYEES[2].initial === 'C' && T.EMPLOYEES[2].avatar === '/agy-panel/avatar/codex.png' && T.employeeById('codex').name === 'ChatGPT' && T.EMPLOYEES[3].id === 'intranet' && T.EMPLOYEES[3].name === '出差 DS' && T.EMPLOYEES[3].initial === '内' && T.EMPLOYEES[3].avatar === '/agy-panel/avatar/intranet.png' && T.EMPLOYEES[3].accent === 'var(--dsw-alias-brand-primary)' && T.EMPLOYEES[3].badge === 'globe' && T.employeeById('intranet').id === 'intranet')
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
const vmRailCap = capture(h(T.EmployeeRail, { t: t, employees: T.EMPLOYEES, employee: 'intranet', onChange: function () {}, statusFor: function (id) { return id === 'intranet' ? { level: 'busy', label: '运行中', spinning: true } : { level: 'idle', label: '在线' } } }))
check2('v21 EmployeeRail lists 3 employees, third with title hint + spinning dot', vmRailCap.hosts.filter(function (el) { return el.type === 'button' }).length >= 3 && vmRailCap.hosts.some(function (el) { return typeof el.props.title === 'string' && el.props.title === '出差 DS（内网 DS） · 运行中' }) && vmRailCap.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-statusdot--busy') !== -1 }))
const vmStripCap = capture(h(T.MobileStrip, { t: t, employees: T.EMPLOYEES, employee: 'intranet', onChange: function () {}, statusFor: function (id) { return id === 'intranet' ? { level: 'busy', label: '运行中', spinning: true } : { level: 'idle', label: '在线' } } }))
check2('v21/v22 MobileStrip shows 出差 DS + ChatGPT + spinning busy dot in narrow mode', vmStripCap.text.indexOf('出差 DS') >= 0 && vmStripCap.text.indexOf('ChatGPT') >= 0 && vmStripCap.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-statusdot--busy') !== -1 }) && vmStripCap.hosts.filter(function (el) { return el.type === 'button' }).length === 4)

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
const vpH = await mountPageHarness({ width: 1200, employee: 'intranet', fetch: vmMock.fetch })
await vmDrain(vpH.host, 8)
const vpRail = findOne(vpH.host.output, function (el) { return el.type === T.RoomModeBar })
const vpWs = function () { return findOne(vpH.host.output, function (el) { return el.type === T.RemoteWorkspace }) }
const vpPane = function () { return findOne(vpH.host.output, function (el) { return el.type === T.SessionsPane && el.props && el.props.variant === 'inline' }) }
check2('v21 page: health 200 true shows intranet mode in room bar and intranet workspace', !!vpRail && vpRail.props.mode === 'dm:intranet' && vpRail.props.healthAvailable === true && !!vpWs() && vpWs().props.sessionId === 'sess-1' && !!vpWs().props.health && vpWs().props.health.available === true)
const vpHealthCall = vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/health') === 0 })[0]
const vpSnapCall = vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/snapshot') === 0 })[0]
check2('v21 page: health fetch uses GET same-origin/no-store/accept only', !!vpHealthCall && vpHealthCall.method === 'GET' && vpHealthCall.init.credentials === 'same-origin' && vpHealthCall.init.cache === 'no-store' && vpHealthCall.init.headers.accept === 'application/json')
check2('v21 page: initial snapshot fetch immediately for intranet selected session', !!vpSnapCall && vpSnapCall.sessionId === 'sess-1' && vpSnapCall.method === 'GET' && vpSnapCall.init.credentials === 'same-origin' && vpSnapCall.init.cache === 'no-store' && vpSnapCall.init.headers.accept === 'application/json')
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
check2('v21 page send(local): POST /dsh-relay/api/send with double headers, exact text, approval local', !!vpSendCall1 && vpSendCall1.url === '/dsh-relay/api/send' && vpSendCall1.method === 'POST' && vpSendCall1.init.headers['content-type'] === 'application/json' && vpSendCall1.init.headers['x-dsh-employee-center'] === '1' && vpSendCall1.init.credentials === 'same-origin' && vpSendCall1.init.cache === 'no-store' && !!vpSendBody1 && vpSendBody1.dsh_session_id === 'sess-1' && vpSendBody1.text === '检查磁盘' && vpSendBody1.approval === 'local' && Object.keys(vpSendBody1).length === 3)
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
// new conversation: optimistic marker scoped by session, warning notice, clear on next send success
vmMock.state.newReply = vmJsonResponse(200, { ok: true, pending_new_session: true, reset_at: vmFuture, warning: '新对话提示：远端已提交。' })
vmMock.state.snapshot.session.pending_new_session = false
const vpNewCount = vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/new') === 0 }).length
if (vpWs()) vpWs().props.onNew()
await vmDrain(vpH.host, 8)
const vpNewCall = vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/new') === 0 })[vpNewCount]
check2('v21 page new: POST /dsh-relay/api/new with dsh_session_id and double headers; optimistic marker + warning notice', !!vpNewCall && vpNewCall.method === 'POST' && vpNewCall.init.headers['content-type'] === 'application/json' && vpNewCall.init.headers['x-dsh-employee-center'] === '1' && JSON.parse(vpNewCall.init.body).dsh_session_id === 'sess-1' && !!vpWs() && vpWs().props.pendingNew && vpWs().props.pendingNew.sessionId === 'sess-1' && vpWs().props.pendingNew.reset_at === vmFuture && vpWs().props.notice === '新对话提示：远端已提交。')
// switch session via SessionsPane -> marker is not shown for another S
if (vpPane()) vpPane().props.onSelect('sess-2')
vpH.host.flush()
await vmDrain(vpH.host, 8)
check2('v21 page new marker is scoped per session (sess-2 has no optimistic marker)', !!vpWs() && vpWs().props.sessionId === 'sess-2' && vpWs().props.pendingNew === null)
if (vpPane()) vpPane().props.onSelect('sess-1')
vpH.host.flush()
await vmDrain(vpH.host, 8)
check2('v21 page new marker persists when returning to the same session', !!vpWs() && vpWs().props.sessionId === 'sess-1' && vpWs().props.pendingNew && vpWs().props.pendingNew.sessionId === 'sess-1')
// next send success clears that session's optimistic marker (and refreshes snapshot)
if (vpWs()) vpWs().props.onDraftChange('开启新会话后的第一条')
vpH.host.flush()
vmMock.state.send = vmJsonResponse(200, { ok: true, request: { id: 'req-after-new', state: 'queued' }, warning: '' })
if (vpWs()) vpWs().props.onSend()
await vmDrain(vpH.host, 8)
check2('v21 page send success clears that session pending-new marker and refreshes', !!vpWs() && vpWs().props.pendingNew === null && vpWs().props.draft === '')
// new failure leaves old tasks / no marker / controlled error
if (vpWs()) vpWs().props.onDraftChange('')
vpH.host.flush()
vmMock.state.newReply = vmJsonResponse(500, { ok: false, error: 'NEW_ERR', message: '受控新对话失败' })
if (vpWs()) vpWs().props.onNew()
await vmDrain(vpH.host, 8)
check2('v21 page new failure shows controlled error and sets no marker', !!vpWs() && vpWs().props.actionError === '受控新对话失败' && vpWs().props.pendingNew === null && vpWs().props.data.tasks.length === 4)
// refresh: offline connectivity applied then immediate snapshot; no send when offline; 3s front-end debounce
vmMock.state.refresh = vmJsonResponse(200, { ok: true, connectivity: { state: 'offline', last_checked_at: vmIso, error: '内网隧道离线' }, debounced: false })
vmMock.state.snapshot = JSON.parse(JSON.stringify(vmSnap))
vmMock.state.snapshot.connectivity = { state: 'offline', last_checked_at: vmIso, error: '内网隧道离线' }
const vpRefreshCount = vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/refresh') === 0 }).length
const vpSnapBeforeRefresh = vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/snapshot') === 0 }).length
if (vpWs()) vpWs().props.onRefresh()
await vmDrain(vpH.host, 8)
const vpRefreshCall = vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/refresh') === 0 })[vpRefreshCount]
check2('v21 page refresh: POST body dsh_session_id + double headers; connectivity offline applied; immediate snapshot fetch follows', !!vpRefreshCall && vpRefreshCall.method === 'POST' && vpRefreshCall.init.headers['content-type'] === 'application/json' && vpRefreshCall.init.headers['x-dsh-employee-center'] === '1' && JSON.parse(vpRefreshCall.init.body).dsh_session_id === 'sess-1' && !!vpWs() && vpWs().props.data.connectivity.state === 'offline' && vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/snapshot') === 0 }).length > vpSnapBeforeRefresh)
check2('v21 page offline: send disabled with connectivity.error as reason + offline placeholder', !!vpWs() && vpWs().props.disabledReason === '内网隧道离线' && vpWs().props.placeholder === '内网离线，暂时无法发送…' && vpWs().props.sending === false)
if (vpWs()) vpWs().props.onDraftChange('离线时不应发送')
vpH.host.flush()
const vpSendBeforeOffline = vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/send') === 0 }).length
if (vpWs()) vpWs().props.onSend()
await vmDrain(vpH.host, 4)
check2('v21 page offline send click issues no send request and keeps draft', vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/send') === 0 }).length === vpSendBeforeOffline && !!vpWs() && vpWs().props.draft === '离线时不应发送')
const vpRefreshBeforeSecond = vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/refresh') === 0 }).length
if (vpWs()) vpWs().props.onRefresh()
await vmDrain(vpH.host, 4)
check2('v21 page refresh 3s front-end debounce ignores second immediate click with notice', vmMock.calls.filter(function (c) { return c.url.indexOf('/dsh-relay/api/refresh') === 0 }).length === vpRefreshBeforeSecond && !!vpWs() && vpWs().props.notice === '刷新过于频繁，请 3 秒后再试')
vpH.unmount()

// --- health failure hides third employee; stored intranet falls back ----------
const vm404Mock = vmRemotePageMock()
vm404Mock.state.health = vmJsonResponse(404, { ok: false })
const vh404 = await mountPageHarness({ width: 1200, employee: 'intranet', fetch: vm404Mock.fetch })
await vmDrain(vh404.host, 8)
const vh404Rail = findOne(vh404.host.output, function (el) { return el.type === T.RoomModeBar })
check2('v21 health 404: intranet hidden from room bar, stored intranet falls back to deepseek and persists', !!vh404Rail && vh404Rail.props.healthAvailable === false && vh404Rail.props.mode === 'dm:deepseek' && vh404.storage.get('ec.last.employee.v1') === 'deepseek' && !findOne(vh404.host.output, function (el) { return el.type === T.RemoteWorkspace }) && vm404Mock.calls.every(function (c) { return c.url.indexOf('/dsh-relay/api/snapshot') !== 0 }))
vh404.unmount()
const vmRejectHealth = function (url, init) { const u = String(url); if (u.indexOf('/dsh-relay/api/health') === 0) return Promise.reject(new Error('offline')); return new Promise(function () {}) }
const vhNet = await mountPageHarness({ width: 1200, employee: 'intranet', fetch: vmRejectHealth })
await vmDrain(vhNet.host, 6)
const vhNetRail = findOne(vhNet.host.output, function (el) { return el.type === T.RoomModeBar })
check2('v21 health network failure: intranet hidden from room bar and fallback deepseek', !!vhNetRail && vhNetRail.props.healthAvailable === false && vhNetRail.props.mode === 'dm:deepseek' && vhNet.storage.get('ec.last.employee.v1') === 'deepseek')
vhNet.unmount()

// --- health 200 configured=false: visible third employee, unconfigured, read-only data still renders
const vmUnconfMock = vmRemotePageMock()
vmUnconfMock.state.health = vmJsonResponse(200, { ok: true, name: 'dsh-relay-client', version: '0.2.0', configured: false })
const vhUnconf = await mountPageHarness({ width: 1200, employee: 'intranet', fetch: vmUnconfMock.fetch })
await vmDrain(vhUnconf.host, 8)
const vhUnconfRail = findOne(vhUnconf.host.output, function (el) { return el.type === T.RoomModeBar })
const vhUnconfWs = findOne(vhUnconf.host.output, function (el) { return el.type === T.RemoteWorkspace })
check2('v21 health configured=false: intranet still available in room bar; remote workspace shown with health configured false', !!vhUnconfRail && vhUnconfRail.props.healthAvailable === true && vhUnconfRail.props.mode === 'dm:intranet' && !!vhUnconfWs && vhUnconfWs.props.health.configured === false && vhUnconfWs.props.health.available === true)
check2('v21 configured=false: send disabled with unconfigured hint + placeholder; history still readable', !!vhUnconfWs && vhUnconfWs.props.disabledReason === '出差 DS 尚未配置，暂时无法发送。' && vhUnconfWs.props.placeholder === '出差 DS 尚未配置，暂时无法发送…' && vhUnconfWs.props.data.tasks.length === 4)
const vhUnconfCap = vhUnconfWs ? capture(h(T.RemoteWorkspace, vhUnconfWs.props)) : { text: '' }
check2('v21 configured=false: RemoteWorkspace top pill 未配置 while tasks/pending/records remain visible', vhUnconfCap.text.indexOf('未配置') >= 0 && vhUnconfCap.text.indexOf('待审批 3 项') >= 0 && vhUnconfCap.text.indexOf('远端命令退出码 2') >= 0)
vhUnconf.unmount()

// --- health 200 true, default deepseek: third employee available; switch keeps selectedId
const vmAvailMock = vmRemotePageMock()
const vhAvail = await mountPageHarness({ width: 1200, employee: 'deepseek', fetch: vmAvailMock.fetch })
await vmDrain(vhAvail.host, 8)
const vhRail0 = findOne(vhAvail.host.output, function (el) { return el.type === T.RoomModeBar })
const vhPane0 = findOne(vhAvail.host.output, function (el) { return el.type === T.SessionsPane && el.props && el.props.variant === 'inline' })
const vhSelBefore = vhPane0 ? vhPane0.props.selectedId : ''
check2('v21 health available: intranet offered in room bar while default mode remains dm:deepseek', !!vhRail0 && vhRail0.props.healthAvailable === true && vhRail0.props.mode === 'dm:deepseek' && vhSelBefore === 'sess-1' && !findOne(vhAvail.host.output, function (el) { return el.type === T.RemoteWorkspace }))
if (vhRail0) vhRail0.props.onMode('dm:intranet')
vhAvail.host.flush()
await vmDrain(vhAvail.host, 8)
const vhRail1 = findOne(vhAvail.host.output, function (el) { return el.type === T.RoomModeBar })
const vhWs1 = findOne(vhAvail.host.output, function (el) { return el.type === T.RemoteWorkspace })
const vhPane1 = findOne(vhAvail.host.output, function (el) { return el.type === T.SessionsPane && el.props && el.props.variant === 'inline' })
check2('v21 room mode dm:intranet keeps selectedId and shows RemoteWorkspace for same S', !!vhRail1 && vhRail1.props.mode === 'dm:intranet' && !!vhWs1 && vhWs1.props.sessionId === 'sess-1' && !!vhPane1 && vhPane1.props.selectedId === vhSelBefore && vhAvail.storage.get('ec.last.employee.v1') === 'intranet')
check2('v21 switching to intranet immediately fetches snapshot for selectedId', vmAvailMock.calls.some(function (c) { return c.url.indexOf('/dsh-relay/api/snapshot') === 0 && c.sessionId === 'sess-1' }))
vhAvail.unmount()
storageMap.clear()

// --- task-8 fix6: send failures/offline guard refresh the snapshot without losing draft/error ---
const t8Mock = vmRemotePageMock()
const t8Page = await mountPageHarness({ width: 1200, employee: 'intranet', fetch: t8Mock.fetch })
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
const p1 = mountManual(PollProbe, { sessionId: 'sess-1', employee: 'intranet', available: true })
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
p1.update({ sessionId: 'sess-1', employee: 'intranet', available: true })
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
const p2 = mountManual(PollProbe, { sessionId: 'sess-1', employee: 'intranet', available: true })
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
const pActive = mountManual(PollProbe, { sessionId: 'sess-1', employee: 'intranet', available: true })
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
const t8IdleRows = T.buildRows(t8Visible, new Map(), new Map(), 'intranet', t, '', t8KnownIdle)
const t8FlatIdle = T.buildWorkspaceTree('flat', treeWorkspaces, t8IdleRows, [], {}, t)
const t8WsIdleTree = T.buildWorkspaceTree('workspace', treeWorkspaces, t8IdleRows, [], {}, t)
check2('task8 fix1 idle rows flat + workspace nodes do not spin; summary stays completed', t8IdleRows.every(function (r) { return r.employeeRunning === false }) && t8FlatIdle.flat.every(function (r) { return r.employeeRunning === false }) && !JSON.stringify(t8WsIdleTree).includes('"running":true') && t8IdleRows[0].summary === '已完成 · 结果一')
const t8SnapEarlier = { active_count: 0, tasks: [{ id: 'a1', state: 'running', title: '早先任务', created_at: t8At(1) }, { id: 'a2', state: 'completed', title: '末条任务', result: '末条结果', created_at: t8At(2) }], pending: [] }
const t8KnownEarlier = new Map([['sess-1', { snapshot: t8SnapEarlier, busy: T.remoteRowBusy(t8SnapEarlier, 'sess-1') }]])
const t8EarlierRows = T.buildRows(t8Visible, new Map(), new Map(), 'intranet', t, '', t8KnownEarlier)
const t8WsEarlierTree = T.buildWorkspaceTree('workspace', treeWorkspaces, t8EarlierRows, [], {}, t)
check2('task8 fix1 earlier running task keeps row busy + workspace node spinning even when last task completed', t8EarlierRows[0].employeeRunning === true && JSON.stringify(t8WsEarlierTree).includes('"running":true'))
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
], new Map(), new Map(), 'intranet', t, '', t8Known)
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

// --- pure routing (mirror G1 resolveRoute) ---------------------------------
expect('task9 groupPreviewRoute: no @ autoCall default deepseek local', (function () {
  const r = T.groupPreviewRoute(gGroup, '你好，帮我看下')
  return r.callMode === 'fallback' && r.called.join(',') === 'deepseek' && r.channels.deepseek === 'local' && r.intranetNeeded === false && !r.error
})())
expect('task9 groupPreviewRoute: capability keyword no longer auto-calls Gemini; no @ -> default DeepSeek local', (function () {
  const r = T.groupPreviewRoute(gGroup, '帮我设计一个交互页面')
  return r.callMode === 'fallback' && r.called.join(',') === 'deepseek' && r.channels.deepseek === 'local' && r.channels.gemini === undefined && r.intranetNeeded === false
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
  const r = T.groupPreviewRoute(gGroup, txt)
  return r.called.join(',') === 'deepseek' && r.channels.deepseek === 'intranet' && r.intranetNeeded === true && r.callMode === 'channel'
}))
expect('task9 groupPreviewRoute: @出差DS + @Gemini calls both, DS intranet, Gemini agy, mention mode', (function () {
  const r = T.groupPreviewRoute(gGroup, '@Gemini @出差DS 一起设计内网页面')
  return r.called.join(',') === 'deepseek,gemini' && r.channels.deepseek === 'intranet' && r.channels.gemini === 'agy' && r.intranetNeeded === true && r.callMode === 'mention'
})())
expect('task9 groupPreviewRoute: @all / @全员 calls all enabled, local unless intranet hits/mention', (function () {
  const a = T.groupPreviewRoute(gGroup, '@all 一起看下')
  const b = T.groupPreviewRoute(gGroup, '@全员 内网部署')
  return a.called.join(',') === 'deepseek,gemini' && a.channels.deepseek === 'local' && a.intranetNeeded === false && a.callMode === 'all'
    && b.called.join(',') === 'deepseek,gemini' && b.channels.deepseek === 'intranet' && b.intranetNeeded === true && b.callMode === 'all'
})())
expect('task9 groupPreviewRoute: keyword text no @ -> ONLY default DeepSeek; intranet keyword switches only its channel', (function () {
  const r1 = T.groupPreviewRoute(gGroup, '帮我设计并实现这个模块')
  const r2 = T.groupPreviewRoute(gGroup, '设计一个内网页面')
  return r1.called.join(',') === 'deepseek' && r1.channels.deepseek === 'local' && r1.callMode === 'fallback'
    && r2.called.join(',') === 'deepseek' && r2.channels.deepseek === 'intranet' && r2.intranetNeeded === true && r2.callMode === 'fallback'
})())
expect('task9 groupPreviewRoute: pure intranet text calls only DeepSeek intranet', (function () {
  const r = T.groupPreviewRoute(gGroup, '去内网部署一下')
  return r.called.join(',') === 'deepseek' && r.channels.deepseek === 'intranet' && r.intranetNeeded === true && r.callMode === 'fallback'
})())
const gNoAuto = Object.assign({}, gGroup, { autoCall: false, members: gMembers.map(function (m) { return Object.assign({}, m, { defaultCall: false }) }) })
expect('task9 groupPreviewRoute: no defaultCall -> falls back to first enabled member (DeepSeek); explicit @ still works', (function () {
  const r1 = T.groupPreviewRoute(gNoAuto, '随便聊聊')
  const r2 = T.groupPreviewRoute(gNoAuto, '@Gemini 调研一下')
  return !r1.error && r1.callMode === 'fallback' && r1.called.join(',') === 'deepseek' && r2.called.join(',') === 'gemini' && !r2.error
})())
expect('task9 groupPreviewRoute: autoCall=false with default calls default member, ignores capability keyword', (function () {
  const r = T.groupPreviewRoute(Object.assign({}, gGroup, { autoCall: false }), '帮我设计')
  return r.callMode === 'fallback' && r.called.join(',') === 'deepseek' && r.channels.deepseek === 'local' && !r.error
})())
expect('task9 groupPreviewRoute: all disabled -> NO_AVAILABLE_MEMBER', (function () {
  const r = T.groupPreviewRoute(Object.assign({}, gGroup, { members: gMembers.map(function (m) { return Object.assign({}, m, { enabled: false }) }) }), '设计')
  return r.error === 'NO_AVAILABLE_MEMBER' && r.called.length === 0
})())
expect('task9 groupPreviewRoute: override Gemini only local (no DS), override DS intranet channel mode, DS+Gemini mention, invalid empty', (function () {
  const g1 = T.groupPreviewRoute(gGroup, 'x', { members: ['gemini'], deepseekChannel: 'local' })
  const d1 = T.groupPreviewRoute(gGroup, 'x', { members: ['deepseek'], deepseekChannel: 'intranet' })
  const both = T.groupPreviewRoute(gGroup, 'x', { members: ['gemini', 'deepseek'], deepseekChannel: 'intranet' })
  const bad = T.groupPreviewRoute(gGroup, 'x', { members: [] })
  return g1.called.join(',') === 'gemini' && g1.channels.gemini === 'agy' && g1.intranetNeeded === false
    && d1.called.join(',') === 'deepseek' && d1.channels.deepseek === 'intranet' && d1.callMode === 'channel' && d1.intranetNeeded === true
    && both.called.join(',') === 'gemini,deepseek' && both.channels.deepseek === 'intranet' && both.callMode === 'mention'
    && bad.error === 'INVALID_OVERRIDE'
})())
expect('v22 groupPreviewRoute: explicit review phrases call DeepSeek + ChatGPT together (or coding main + Gemini without codex); explicit @ is untouched', (function () {
  const gCodex = Object.assign({}, gGroup, { members: gMembers.concat([{ id: 'codex', provider: 'codex', displayName: 'ChatGPT', roleName: '编码', prompt: '编码', keywords: [], defaultCall: false, enabled: true, defaultChannel: 'codex', supportedChannels: ['codex'] }]) })
  const r1 = T.groupPreviewRoute(gCodex, '帮我实现这个排序函数，然后交叉验证一下')
  const r2 = T.groupPreviewRoute(gCodex, '@Gemini 复核一下这个改动')
  const r3 = T.groupPreviewRoute(gGroup, '请帮我实现这个排序函数，然后交叉验证一下')
  return r1.callMode === 'fallback' && r1.called.join(',') === 'deepseek,codex' && r1.channels.codex === 'codex' && r1.routeReason.join(' ').indexOf('复核/交叉验证') >= 0
    && r2.called.join(',') === 'gemini'
    && r3.called.join(',') === 'deepseek,gemini' && r3.channels.gemini === 'agy'
})())
expect('task9 group helpers: list parse/title/content/id/status keys/routeReason compatibility', (function () {
  const l = T.groupParseList('a, b，c\n d , a')
  return l.join(',') === 'a,b,c,d'
    && T.groupTitleFromMessage('第一行标题\n第二行') === '第一行标题'
    && T.groupTitleFromMessage('x'.repeat(100)) === 'x'.repeat(80)
    && T.groupContentFromMessage('y'.repeat(5000)).length === 4000
    && T.groupStatusKey('pending_approval') === 'groupStatusPendingApproval'
    && T.groupCallModeKey('channel') === 'groupCallModeChannel'
    && T.groupRouteErrorKey('NO_AVAILABLE_MEMBER') === 'groupRouteNoAvailable'
    && T.groupRouteReasonArray(['a', ' b ', '']).join('|') === 'a|b' && T.groupRouteReasonArray('single').join('|') === 'single' && T.groupRouteReasonArray(null).length === 0
    && T.groupMakeRequestId().indexOf('req-') === 0 && T.groupMakeRequestId() !== T.groupMakeRequestId()
    && T.groupModelMembers({ members: gMembers.concat([{ id: 'intranet', provider: 'intranet', displayName: '出差 DS' }]) }).map(function (m) { return m.id }).join(',') === 'deepseek,gemini'
})())

// --- group entry in EmployeeRail / MobileStrip ------------------------------
let t9GroupClicks = 0
const gRailCap = capture(h(T.EmployeeRail, { t: t, employees: T.EMPLOYEES, employee: '', onChange: function () {}, statusFor: function () { return { level: 'idle', label: '在线' } }, showGroup: true, groupMode: true, groupRunning: true, onGroup: function () { t9GroupClicks++ } }))
const gRailBtn = gRailCap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-emp--group') !== -1 })[0]
check2('task9 EmployeeRail group entry: divider + group glyph button, active class, running spinner, title/aria, click', !!gRailBtn && gRailBtn.props.title === t('groupEntryTitle') && gRailBtn.props['aria-label'].indexOf('群聊') === 0 && gRailBtn.props['aria-label'].indexOf('运行中') >= 0 && gRailBtn.props['aria-pressed'] === true && gRailBtn.props.className.indexOf('ec-emp--active') !== -1 && gRailCap.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className === 'ec-rail-sep' }) && gRailCap.hosts.some(function (el) { return el.type === 'svg' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-glyph') !== -1 }) && gRailCap.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className === 'ec-spin ec-spin--sm' }))
if (gRailBtn) gRailBtn.props.onClick()
check2('task9 EmployeeRail group button calls onGroup', t9GroupClicks === 1)
const gStripCap = capture(h(T.MobileStrip, { t: t, employees: T.EMPLOYEES, employee: '', onChange: function () {}, statusFor: function () { return { level: 'idle', label: '在线' } }, showGroup: true, groupMode: false, groupRunning: false, onGroup: function () { t9GroupClicks++ } }))
const gStripBtn = gStripCap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-mstrip-item--group') !== -1 })[0]
check2('task9 MobileStrip narrow group entry has label + clickable tab', !!gStripBtn && textOf(gStripBtn).indexOf('群聊') >= 0 && gStripCap.text.indexOf('群聊') >= 0)
if (gStripBtn) gStripBtn.props.onClick()
check2('task9 MobileStrip group tab calls onGroup', t9GroupClicks === 2)

// --- group list pane --------------------------------------------------------
let t9SelectedGroup = ''
let t9ListCreate = 0
const gSummary2 = Object.assign({}, gSummary, { id: 'g-def456', name: '第二个群', lastMessagePreview: '第二条消息', activeRunStatus: 'running' })
const gListCap = capture(h(T.GroupListPane, { t: t, variant: 'inline', groups: [gSummary, gSummary2], selectedGroupId: gSummary.id, onSelectGroup: function (id) { t9SelectedGroup = id }, onCreate: function () { t9ListCreate++ }, loading: false, error: null, onRetry: function () {} }))
const gListRows = gListCap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-row') === 0 })
check2('task9 GroupListPane renders title/new + rows + active highlight + member avatars + preview + running state', gListCap.text.indexOf('群聊') >= 0 && gListCap.text.indexOf('成员协作群') >= 0 && gListCap.text.indexOf('DeepSeek 的回复') >= 0 && gListCap.text.indexOf('新建群聊') >= 0 && gListRows.length === 2 && gListRows[0].props.className.indexOf('ec-group-row--active') !== -1 && gListCap.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-row-run') !== -1 }) && gListCap.hosts.filter(function (el) { return el.type === 'img' }).every(function (el) { return el.props.src === '/agy-panel/avatar/deepseek.png' || el.props.src === '/agy-panel/avatar/gemini.png' }))
if (gListRows[1]) gListRows[1].props.onClick()
const gNewBtn = gListCap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-new-btn') !== -1 })[0]
if (gNewBtn) gNewBtn.props.onClick()
check2('task9 GroupListPane row select + new group callbacks', t9SelectedGroup === 'g-def456' && t9ListCreate === 1)
const gListErrCap = capture(h(T.GroupListPane, { t: t, variant: 'drop', groups: [], selectedGroupId: '', onSelectGroup: function () {}, onCreate: function () {}, loading: false, error: '群聊目录读取失败', onRetry: function () {} }))
check2('task9 GroupListPane error state controlled + retry', gListErrCap.text.indexOf('读取群聊失败：群聊目录读取失败') >= 0 && gListErrCap.hosts.some(function (el) { return el.type === 'button' && textOf(el) === '重试' }))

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
check2('task9 GroupWorkspace timeline: topbar group/model names/channels + user/member/synthesis/system messages', gWsText.indexOf('成员协作群') >= 0 && gWsText.indexOf('DeepSeek') >= 0 && gWsText.indexOf('Gemini') >= 0 && gWsText.indexOf('本地 / 需内网时经出差 DS') >= 0 && gWsText.indexOf('帮我设计并实现登录') >= 0 && gWsText.indexOf('Gemini 的设计方案') >= 0 && gWsText.indexOf('DeepSeek 的实现方案') >= 0 && gWsText.indexOf('整合后的最终方案') >= 0 && gWsText.indexOf('经出差 DS·内网') >= 0 && gWsText.indexOf('内网执行结果') >= 0 && gWsText.indexOf('已忽略未启用的成员：Gemini') >= 0 && gWsText.indexOf('DeepSeek·整合') >= 0)
check2('task9 GroupWorkspace header model member rows are only DeepSeek/Gemini (no 出差 DS member row)', (function () {
  const names = gWsCap.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className === 'ec-group-head-member-name' }).map(function (el) { return textOf(el) })
  return names.length === 2 && names.join(',') === 'DeepSeek,Gemini'
})())
check2('task9/v18 GroupWorkspace actions: 分工/成员/取消本轮 present, duplicate shared-memory button removed (only topbar ec-room-mem-btn)', (function () {
  const btns = gWsCap.hosts.filter(function (el) { return el.type === 'button' })
  const dist = btns.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-dist-btn') !== -1 })[0]
  const emp = btns.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-emp-btn') !== -1 })[0]
  const mem = btns.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-mem-btn') !== -1 })[0]
  const cancel = btns.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-cancel-btn') !== -1 })[0]
  const roomBar = capture(h(T.RoomModeBar, { t: t, mode: 'group', roomId: gGroup.id, healthAvailable: true, groupRunning: false, onMode: function () {}, sharedMemoryAction: h('button', { type: 'button', className: 'ec-btn ec-room-mem-btn' }, t('groupMemoryBtn')) }))
  const roomMemBtns = roomBar.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-room-mem-btn') !== -1 })
  return !!dist && !!emp && !mem && !!cancel && cancel.props.disabled === true && roomMemBtns.length === 1 && textOf(roomMemBtns[0]) === '共享记忆'
})())
const gWsEmptyCap = capture(h(T.GroupWorkspace, gWorkspaceProps({ group: Object.assign({}, gGroup, { messages: [] }) })))
check2('task9 GroupWorkspace empty room state', gWsEmptyCap.text.indexOf('选择一个群聊开始协作') >= 0 && gWsEmptyCap.text.indexOf('群里只有 DeepSeek 和 Gemini 两个模型成员') >= 0)
const gWsNoGroupCap = capture(h(T.GroupWorkspace, gWorkspaceProps({ group: null, loading: false, error: null })))
check2('task9 GroupWorkspace no-group placeholder', gWsNoGroupCap.text.indexOf('选择一个群聊开始协作') >= 0)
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
const gMsgCap = capture(h(T.GroupMessageItem, { t: t, msg: gMessages[0], group: gGroupWithMessages, onRemember: function () { t9Remembered++ } }))
const gMsgHost = mountManual(T.GroupMessageActions, { t: t, text: gMessages[0].text, onRemember: function () { t9Remembered++ } })
const gMsgCopyBtn = findOne(gMsgHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-msg-action') !== -1 })
if (gMsgCopyBtn) gMsgCopyBtn.props.onClick()
await settle(0)
gMsgHost.flush()
const gMsgActionBtns = findEls(gMsgHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-msg-action') !== -1 })
check2('task9 GroupMessageActions copy feedback + GroupMessageItem user bubble renders', treeText(gMsgHost.output).indexOf('已复制') >= 0 && gMsgActionBtns.length === 2 && gMsgCap.text.indexOf('帮我设计并实现登录') >= 0)
if (gMsgActionBtns[1]) gMsgActionBtns[1].props.onClick()
check2('task9 GroupMessageItem remember button calls onRemember', t9Remembered === 1)
gMsgHost.unmount()
navigatorStub.clipboard = undefined

// --- run state cards: statuses / channel / no duplicate text / needs_user ---
const gMemberMeta = { deepseek: gMembers[0], gemini: gMembers[1] }
const gRunMemberProps = function (member, over) {
  return Object.assign({ t: t, run: { id: 'r-status' }, member: member, meta: gMemberMeta[member.memberId], hubSessionId: gGroup.hubSessionId, codes: new Map(), claimErrors: new Map(), now: gNow, hasMessage: false, onOpenHub: function () {} }, over || {})
}
const gMsQueued = capture(h(T.GroupMemberRunCard, gRunMemberProps({ memberId: 'gemini', channel: 'agy', status: 'queued', waitReason: 'Gemini 正忙，排队中' })))
check2('task9 member card queued + waitReason', gMsQueued.text.indexOf('排队中') >= 0 && gMsQueued.text.indexOf('Gemini 正忙，排队中') >= 0 && gMsQueued.text.indexOf('Gemini') >= 0 && gMsQueued.text.indexOf('Gemini 通道') >= 0)
const gMsRunning = capture(h(T.GroupMemberRunCard, gRunMemberProps({ memberId: 'deepseek', channel: 'local', status: 'running' })))
check2('task9 member card running spinner + 生成中', gMsRunning.text.indexOf('生成中') >= 0 && gMsRunning.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-spin') !== -1 }))
let t9HubOpened = ''
const gMsNeeds = capture(h(T.GroupMemberRunCard, gRunMemberProps({ memberId: 'deepseek', channel: 'local', status: 'needs_user', waitReason: '等待处理' }, { onOpenHub: function (id) { t9HubOpened = id } })))
const gNeedsBtn = gMsNeeds.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-open-hub') !== -1 })[0]
if (gNeedsBtn) gNeedsBtn.props.onClick()
check2('task9 member card needs_user: text + 去处理 button opens hubSessionId', gMsNeeds.text.indexOf('DeepSeek 需要你处理') >= 0 && !!gNeedsBtn && gNeedsBtn.props.disabled === false && t9HubOpened === 'hub-session-xyz')
const gMsFailed = capture(h(T.GroupMemberRunCard, gRunMemberProps({ memberId: 'gemini', channel: 'agy', status: 'failed', error: '受控模型错误' })))
check2('task9 member card failed red bar controlled error', gMsFailed.text.indexOf('受控模型错误') >= 0 && gMsFailed.hosts.some(function (el) { return el.props.role === 'alert' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-member-error') !== -1 }))
const gMsTimeout = capture(h(T.GroupMemberRunCard, gRunMemberProps({ memberId: 'gemini', channel: 'agy', status: 'timeout', error: '' })))
check2('task9 member card timeout fallback', gMsTimeout.text.indexOf('超时') >= 0 && gMsTimeout.text.indexOf('执行超时。') >= 0)
const gMsCancelled = capture(h(T.GroupMemberRunCard, gRunMemberProps({ memberId: 'deepseek', channel: 'intranet', status: 'cancelled', error: '已停止等待，远端可能仍在执行。' })))
check2('task9 member card cancelled gray note + intranet channel badge', gMsCancelled.text.indexOf('已取消') >= 0 && gMsCancelled.text.indexOf('已停止等待，远端可能仍在执行。') >= 0 && gMsCancelled.text.indexOf('经出差 DS·内网') >= 0)
const gMsDoneNoMsg = capture(h(T.GroupMemberRunCard, gRunMemberProps({ memberId: 'gemini', channel: 'agy', status: 'done', text: '尚未入消息的结果文本' })))
check2('task9 member card done without message falls back to member.text', gMsDoneNoMsg.text.indexOf('尚未入消息的结果文本') >= 0 && gMsDoneNoMsg.text.indexOf('尚未入消息的结果文本') === gMsDoneNoMsg.text.lastIndexOf('尚未入消息的结果文本'))
const gMsDoneWithMsg = capture(h(T.GroupMemberRunCard, gRunMemberProps({ memberId: 'gemini', channel: 'agy', status: 'done', text: '已经在 messages 的长文本' }, { hasMessage: true })))
check2('task9 member card done with message does not repeat text', gMsDoneWithMsg.text.indexOf('已经在 messages 的长文本') === -1 && gMsDoneWithMsg.text.indexOf('已完成') >= 0)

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
check2('task9 active run card: run pill/current title/route reasons/callMode/pending_approval code+countdown/running spinner', gActiveText.indexOf('本轮运行') >= 0 && gActiveText.indexOf('自动呼叫') >= 0 && gActiveText.indexOf('呼叫原因：Gemini 命中能力词：设计') >= 0 && gActiveText.indexOf('命中内网关键词（内网），DeepSeek 走内网通道') >= 0 && gActiveText.indexOf('待内网验证码批准') >= 0 && gActiveText.indexOf(sampleDigits2) >= 0 && gActiveText.indexOf('复制 /relay 命令') >= 0 && gActiveText.indexOf('还有 5:00 过期') >= 0 && gActiveText.indexOf('生成中') >= 0 && gActiveWsCap.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-spin') !== -1 }) && gActiveText.indexOf('排队中') >= 0)
check2('task9 active run card: injected memory button shows count, no invented member 出差 DS', gActiveText.indexOf('本轮带入的共享记忆（3）') >= 0 && gActiveWsCap.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className === 'ec-group-head-member-name' }).length === 2)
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
check2('task9 done member/synthesis already in messages is not duplicated; missing-member text shown once; string routeReason rendered', gDoneMemberCap.text.indexOf('DeepSeek 的实现方案') >= 0 && gDoneCount(gDoneMemberCap.text, 'DeepSeek 的实现方案') === 1 && gDoneCount(gDoneMemberCap.text, '整合后的最终方案') === 1 && gDoneCount(gDoneMemberCap.text, 'Gemini 暂时没有写入消息的异常结果') === 1 && gDoneMemberCap.text.indexOf('用户手动指定本轮成员') >= 0 && gDoneMemberCap.text.indexOf('DeepSeek·整合') >= 0)
const gSynthFailRun = Object.assign({}, gRunDoneMember, { id: 'r-synth-fail', status: 'partial', members: [], synthesis: { status: 'failed', error: '受控整合失败' } })
const gSynthFailCap = capture(h(T.GroupRunCard, { t: t, group: Object.assign({}, gGroup, { runs: [gSynthFailRun] }), run: gSynthFailRun, messages: [], codes: new Map(), claimErrors: new Map(), now: gNow, onOpenHub: function () {}, onLoadMemories: function () {} }))
check2('task9 synthesis failed displays controlled error', gSynthFailCap.text.indexOf('受控整合失败') >= 0 && gSynthFailCap.hosts.some(function (el) { return el.props.role === 'alert' }))

// injected-memory expand: only loaded, current-group/global titles are shown
let t9LookupCalls = 0
const gLookupList = [
  { id: 'gmem-1', title: '项目约定', scope: 'group:g-abc123', kind: 'fact', content: 'x', tags: [] },
  { id: 'gmem-2', title: '全局规范', scope: 'global', kind: 'fact', content: 'x', tags: [] },
  { id: 'gmem-other', title: '其他群秘密', scope: 'group:g-other', kind: 'fact', content: 'x', tags: [] },
]
const gLookupRun = Object.assign({}, gRunDoneMember, { id: 'r-lookup', injectedMemoryIds: ['gmem-1', 'gmem-2', 'gmem-other', 'gmem-missing'], members: [], synthesis: null })
const gLookupHost = mountManual(T.GroupRunCard, { t: t, group: gGroup, run: gLookupRun, messages: [], codes: new Map(), claimErrors: new Map(), now: gNow, memories: gLookupList, memoriesLoading: false, memoriesError: '', onLoadMemories: function () { t9LookupCalls++ }, onOpenHub: function () {}, onReload: function () {} })
const gLookupBtn = findOne(gLookupHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-injected-btn') !== -1 })
if (gLookupBtn) gLookupBtn.props.onClick()
gLookupHost.flush()
const gLookupText = treeText(gLookupHost.output)
check2('task9 injected memories expand: loaded ids only, no missing/other group titles; onLoadMemories called once', !!gLookupBtn && t9LookupCalls === 1 && gLookupText.indexOf('项目约定') >= 0 && gLookupText.indexOf('全局规范') >= 0 && gLookupText.indexOf('其他群秘密') === -1 && gLookupText.indexOf('gmem-missing') === -1 && gLookupText.indexOf('本轮带入的共享记忆（4）') >= 0)
gLookupHost.unmount()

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
const gC = gComposerHarness(gGroup, function (p) { gCSent.push(p); return Promise.resolve({ ok: true, run: { id: 'r-c' } }) })
check2('task9 Composer initial: slim single-line bar shows default DS chip with local channel toggle + label; tip/tone/effort rows removed; placeholder kept', gC.chipTexts().length === 1 && gC.chipTexts()[0].indexOf('DeepSeek') >= 0 && gC.chipTexts()[0].indexOf('本地') >= 0 && treeText(gC.host.output).indexOf('本轮呼叫：') >= 0 && gC.byClass('ec-group-composer-tip') === undefined && gC.byClass('ec-group-composer-top') === undefined && gC.byClass('ec-group-effort-preview') === undefined && gC.ta().props.placeholder.indexOf('@DeepSeek / @Gemini') >= 0 && gC.sendBtn().props.disabled === true)
gC.setText('@Gemini 帮我设计一个页面')
check2('task9 Composer @Gemini only: one Gemini chip, no DeepSeek chip, send enabled', gC.chipTexts().length === 1 && gC.chipTexts()[0].indexOf('Gemini') >= 0 && gC.chipTexts()[0].indexOf('DeepSeek') === -1 && gC.sendBtn().props.disabled === false)
gC.sendBtn().props.onClick()
await settle(0)
gC.host.flush()
const gSend1 = gCSent[0] || {}
check2('task9 Composer auto send: exact POST body group_id/text/request_id; NO override key; draft cleared on success', !!gSend1 && gSend1.group_id === gGroup.id && gSend1.text === '@Gemini 帮我设计一个页面' && typeof gSend1.request_id === 'string' && gSend1.request_id.indexOf('req-') === 0 && !Object.prototype.hasOwnProperty.call(gSend1, 'override') && gC.ta().props.value === '')
const gReq1 = gSend1.request_id
gC.setText('请回答')
gC.byClass('ec-group-chip-x').props.onClick()
gC.host.flush()
check2('task9 Composer removing last auto chip enters manual with empty selection + controlled error + disabled send', gC.chips().length === 0 && gC.byClass('ec-group-manual-tag') && gC.sendBtn().props.disabled === true && treeText(gC.host.output).indexOf('至少选择一个启用的模型。') >= 0)
const gAddGemini = findOne(gC.host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.split(' ').indexOf('ec-group-chip-add') !== -1 && textOf(el).indexOf('Gemini') >= 0 })
if (gAddGemini) gAddGemini.props.onClick()
gC.host.flush()
check2('task9 Composer manual mode can add enabled Gemini back', gC.chips().length === 1 && gC.chipTexts()[0].indexOf('Gemini') >= 0 && gC.byClass('ec-group-manual-tag') !== undefined && gC.sendBtn().props.disabled === false)
gC.sendBtn().props.onClick()
await settle(0)
gC.host.flush()
const gSend2 = gCSent[1] || {}
check2('task9 Composer manual send: override {members:[gemini],deepseekChannel:local}; new request_id; manual selection retained after success', !!gSend2 && gSend2.override && gSend2.override.members.join(',') === 'gemini' && gSend2.override.deepseekChannel === 'local' && gSend2.request_id !== gReq1 && gC.chips().length === 1 && gC.byClass('ec-group-manual-tag') !== undefined)
gC.setText('新的问题')
check2('task9 Composer draft edit keeps manual selection', gC.chips().length === 1 && gC.chipTexts()[0].indexOf('Gemini') >= 0 && gC.byClass('ec-group-manual-tag') !== undefined)
gC.byClass('ec-group-restore-auto').props.onClick()
gC.host.flush()
check2('task9 Composer restore auto recomputes preview and removes manual tag', gC.byClass('ec-group-manual-tag') === undefined && gC.chipTexts().length === 1 && gC.chipTexts()[0].indexOf('DeepSeek') >= 0)
gC.sendBtn().props.onClick()
await settle(0)
gC.host.flush()
const gSend3 = gCSent[2] || {}
check2('task9 Composer restored auto send omits override', !!gSend3 && !Object.prototype.hasOwnProperty.call(gSend3, 'override') && gSend3.text === '新的问题')
gC.setText('帮我实现登录')
check2('task9 Composer keyword routes DeepSeek local initially', gC.chips().length === 1 && gC.chipTexts()[0].indexOf('DeepSeek') >= 0 && gC.chipTexts()[0].indexOf('本地') >= 0)
gC.byClass('ec-group-ds-toggle').props.onClick()
gC.host.flush()
check2('task9 Composer DeepSeek local/intranet toggle enters manual and shows intranet suffix', gC.byClass('ec-group-manual-tag') !== undefined && gC.chipTexts().length === 1 && gC.chipTexts()[0].indexOf('经出差 DS·内网') >= 0)
gC.sendBtn().props.onClick()
await settle(0)
gC.host.flush()
const gSend4 = gCSent[3] || {}
check2('task9 Composer DS channel override {members:[deepseek],deepseekChannel:intranet}', !!gSend4.override && gSend4.override.members.join(',') === 'deepseek' && gSend4.override.deepseekChannel === 'intranet')
gC.setText('失败消息')
gC.setHandler(function (p) { gCSent.push(p); const e = new Error('fail'); e.serverMessage = '后端发送失败受控'; return Promise.reject(e) })
gC.sendBtn().props.onClick()
await settle(0)
gC.host.flush()
const gSend5 = gCSent[4] || {}
check2('task9 Composer send failure: controlled message, draft + manual chips retained, button usable again', treeText(gC.host.output).indexOf('后端发送失败受控') >= 0 && gC.ta().props.value === '失败消息' && gC.chips().length === 1 && gC.sendBtn().props.disabled === false && gSend5.text === '失败消息')
gC.setHandler(function (p) { gCSent.push(p); return Promise.resolve({ ok: true }) })
gC.sendBtn().props.onClick()
await settle(0)
gC.host.flush()
const gSend6 = gCSent[5] || {}
check2('task9 Composer retry after failure uses fresh request_id and clears draft on success', !!gSend6 && gSend6.request_id !== gSend5.request_id && gC.ta().props.value === '')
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
check2('task9 Composer no defaultCall: falls back to first enabled member (DeepSeek); empty draft keeps send disabled', gCNoAuto.chips().length === 1 && gCNoAuto.chipTexts()[0].indexOf('DeepSeek') >= 0 && gCNoAuto.sendBtn().props.disabled === true && treeText(gCNoAuto.host.output).indexOf('已关闭自动呼叫且没有默认成员') === -1)
gCNoAuto.setText('@Gemini 调研一下')
check2('task9 Composer explicit @Gemini still available when autoCall=false without defaults', gCNoAuto.chips().length === 1 && gCNoAuto.chipTexts()[0].indexOf('Gemini') >= 0 && gCNoAuto.sendBtn().props.disabled === false)
gCNoAuto.sendBtn().props.onClick()
await settle(0)
gCNoAuto.host.flush()
check2('task9 Composer autoCall=false explicit @ send has no override and clears draft', gCNoAutoSent.length === 1 && !Object.prototype.hasOwnProperty.call(gCNoAutoSent[0], 'override') && gCNoAuto.ta().props.value === '')
gCNoAuto.host.unmount()

const gCDisabled = gComposerHarness(Object.assign({}, gGroup, { members: gMembers.map(function (m) { return Object.assign({}, m, { enabled: false }) }) }))
check2('task9 Composer all disabled: NO_AVAILABLE controlled error + disabled send', gCDisabled.sendBtn().props.disabled === true && treeText(gCDisabled.host.output).indexOf('当前群没有可用的启用成员') >= 0 && gCDisabled.chips().length === 0)
gCDisabled.host.unmount()

const gCImeSent = []
const gCIme = gComposerHarness(gGroup, function (p) { gCImeSent.push(p); return Promise.resolve({ ok: true }) })
gCIme.setText('回车测试')
let gCImePrevented = 0
gCIme.ta().props.onKeyDown({ key: 'Enter', nativeEvent: { isComposing: true }, preventDefault: function () { gCImePrevented++ } })
await settle(0)
gCIme.host.flush()
check2('task9 Composer IME composing Enter does not send/preventDefault', gCImeSent.length === 0 && gCImePrevented === 0 && gCIme.ta().props.value === '回车测试')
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

// --- Distribution drawer: payload, editable rows, validation, errors, reset -
const gDistCalls = []
let gDistBehavior = null
const gDistUpdated = function (patch) {
  const p = patch || {}
  return Object.assign({}, gGroup, p, { members: Array.isArray(p.members) ? p.members.map(function (m) { return Object.assign({}, m) }) : JSON.parse(JSON.stringify(gGroup.members || gMembers)) })
}
const gDistHost = mountManual(T.GroupDistributionDrawerInner, { t: t, open: true, group: gGroup, onClose: function () {}, onSave: function (payload) { gDistCalls.push(payload); if (gDistBehavior) return gDistBehavior(payload); return Promise.resolve(gDistUpdated(payload)) } })
gDistHost.flush()
const gDistRowsHost = function () { return findEls(gDistHost.output, function (el) { return typeof el.props.className === 'string' && el.props.className.split(' ').indexOf('ec-group-dist-member') !== -1 }) }
const gDistNamesHost = function () { return findEls(gDistHost.output, function (el) { return typeof el.props.className === 'string' && el.props.className === 'ec-group-dist-member-name' }).map(function (el) { return textOf(el) }) }
const gDistBtnByText = function (txt) { return findEls(gDistHost.output, function (el) { return el.type === 'button' && textOf(el) === txt })[0] }
check2('task9 Distribution drawer: only DeepSeek/Gemini model rows; no intranet member row', gDistRowsHost().length === 2 && gDistNamesHost().join(',') === 'DeepSeek,Gemini' && treeText(gDistHost.output).indexOf('仅对之后的任务生效') >= 0)
gDistBtnByText('保存分工').props.onClick()
await settle(0)
gDistHost.flush()
const gDistP1 = gDistCalls[0] || {}
check2('task9 Distribution save payload: authorized fields only, preserves provider/channel/members, no hub/cwd/name', !!gDistP1 && gDistP1.group_id === gGroup.id && gDistP1.autoCall === true && gDistP1.synthesis === true && gDistP1.autoMemory === true && gDistP1.approval === 'local' && gDistP1.memberTimeoutSec === 600 && Array.isArray(gDistP1.intranetKeywords) && gDistP1.intranetKeywords.indexOf('内网') >= 0 && Array.isArray(gDistP1.members) && gDistP1.members.length === 2 && gDistP1.members[0].id === 'deepseek' && gDistP1.members[0].provider === 'deepseek' && gDistP1.members[0].defaultChannel === 'local' && gDistP1.members[0].supportedChannels.join(',') === 'local,intranet' && gDistP1.members[0].enabled === true && gDistP1.members[0].defaultCall === true && gDistP1.members[1].provider === 'gemini' && gDistP1.members[1].defaultChannel === 'agy' && !Object.prototype.hasOwnProperty.call(gDistP1, 'hubSessionId') && !Object.prototype.hasOwnProperty.call(gDistP1, 'cwd') && !Object.prototype.hasOwnProperty.call(gDistP1, 'name') && JSON.stringify(gDistP1).indexOf('hub-session-xyz') === -1 && treeText(gDistHost.output).indexOf('分工已保存，仅对之后的任务生效。') >= 0)
const gDistTimeoutInput = function () { return findEls(gDistHost.output, function (el) { return el.type === 'input' && el.props.type === 'number' })[0] }
const gDistRoleInput = function () { return findEls(gDistHost.output, function (el) { return el.type === 'input' && el.props.type === 'text' && el.props.value === gMembers[0].roleName })[0] }
const gDistSaveCount = gDistCalls.length
gDistTimeoutInput().props.onChange({ target: { value: '5' } })
gDistHost.flush()
gDistBtnByText('保存分工').props.onClick()
await settle(0)
gDistHost.flush()
check2('task9 Distribution local basic validation: timeout 30–1800 controlled error, preserves form, no save', gDistCalls.length === gDistSaveCount && treeText(gDistHost.output).indexOf('成员超时需为 30–1800 秒。') >= 0 && gDistTimeoutInput().props.value === '5')
gDistTimeoutInput().props.onChange({ target: { value: '600' } })
gDistRoleInput().props.onChange({ target: { value: '新角色名' } })
gDistHost.flush()
gDistBehavior = function () { const e = new Error('fail'); e.serverMessage = '后端受控：角色不合法'; return Promise.reject(e) }
gDistBtnByText('保存分工').props.onClick()
await settle(0)
gDistHost.flush()
check2('task9 Distribution save error: controlled backend message, edited role input preserved', treeText(gDistHost.output).indexOf('后端受控：角色不合法') >= 0 && findEls(gDistHost.output, function (el) { return el.type === 'input' && el.props.value === '新角色名' }).length === 1)
gDistBehavior = null
gDistBtnByText('保存分工').props.onClick()
await settle(0)
gDistHost.flush()
const gDistP2 = gDistCalls[gDistCalls.length - 1] || {}
  check2('task9 Distribution edited member saves roleName and preserves whitelisted fields', gDistP2.members[0].roleName === '新角色名' && gDistP2.members[1].roleName === gMembers[1].roleName && Object.keys(gDistP2.members[0]).sort().join(',') === 'assignmentCustom,defaultCall,defaultChannel,displayName,enabled,id,keywords,prompt,provider,roleName,supportedChannels')
gDistBtnByText('恢复默认').props.onClick()
await settle(0)
gDistHost.flush()
const gDistP3 = gDistCalls[gDistCalls.length - 1] || {}
check2('task9 Distribution resetDefaults sends only {group_id, resetDefaults:true} and shows success', Object.keys(gDistP3).sort().join(',') === 'group_id,resetDefaults' && gDistP3.group_id === gGroup.id && gDistP3.resetDefaults === true && treeText(gDistHost.output).indexOf('已恢复默认分工。') >= 0 && gDistRoleInput() && gDistRoleInput().props.value === gMembers[0].roleName)
gDistHost.unmount()

// --- Memory drawer: scope isolation, search, tabs, pin/edit/delete, sensitive ---
const gMemFetchPrev = globalThis.fetch
const gMemFetchCalls = []
const gMemList = [
  { id: 'mem-group-1', scope: 'group:g-abc123', kind: 'fact', title: '本群约定一', content: '只在本群使用的约定内容', tags: ['约定', '项目'], source: { groupId: 'g-abc123', memberId: 'deepseek', channel: 'local', createdAt: gIso }, auto: false, pinned: true, createdAt: gIso, updatedAt: gIso },
  { id: 'mem-group-auto', scope: 'group:g-abc123', kind: 'task', title: '自动记忆', content: '自动沉淀内容', tags: ['自动'], source: { groupId: 'g-abc123' }, auto: true, pinned: false, createdAt: gIso, updatedAt: gIso },
  { id: 'mem-global', scope: 'global', kind: 'preference', title: '全局偏好', content: '全局内容', tags: ['偏好'], source: { groupId: 'g-abc123' }, auto: false, pinned: false, createdAt: gIso, updatedAt: gIso },
  { id: 'mem-other', scope: 'group:g-other', kind: 'note', title: '其他群秘密', content: '不能显示', tags: [], auto: false, pinned: false, createdAt: gIso, updatedAt: gIso },
]
globalThis.fetch = function (url, init) {
  gMemFetchCalls.push({ url: String(url), init: init })
  return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve({ ok: true, memories: JSON.parse(JSON.stringify(gMemList)) }) } })
}
const gMemSaveCalls = []
const gMemDeleteCalls = []
let gMemSaveBehavior = null
let gMemChanged = 0
const gMemNew = function (over) {
  return mountManual(T.GroupMemoryDrawerInner, Object.assign({
    t: t, open: true, groupId: gGroup.id, group: gGroup, seed: null, onClose: function () {},
    onSaveMemory: function (payload) { gMemSaveCalls.push(payload); if (gMemSaveBehavior) return gMemSaveBehavior(payload); return Promise.resolve({ ok: true, memory: payload }) },
    onDeleteMemory: function (id) { gMemDeleteCalls.push(id); return Promise.resolve({ ok: true, deleted: true }) },
    onChanged: function () { gMemChanged++ },
  }, over || {}))
}
await (async function () {
  const host = gMemNew()
  host.flush()
  await settle(0)
  host.flush()
  const cards = function () { return findEls(host.output, function (el) { return typeof el.props.className === 'string' && el.props.className.split(' ').indexOf('ec-group-memory-card') !== -1 }) }
  const btnIn = function (cardPred, txt) {
    const card = cards().filter(cardPred)[0]
    return card ? findEls(card, function (el) { return el.type === 'button' && textOf(el) === txt })[0] : null
  }
  check2('task9 Memory drawer GET only once with group_id; default tab only current group, other-group entries never rendered, auto/pinned badges & source', gMemFetchCalls.length === 1 && gMemFetchCalls[0].url.indexOf('/group/memory/list?group_id=g-abc123') >= 0 && cards().length === 2 && treeText(host.output).indexOf('本群约定一') >= 0 && treeText(host.output).indexOf('自动记忆') >= 0 && treeText(host.output).indexOf('全局偏好') === -1 && treeText(host.output).indexOf('其他群秘密') === -1 && treeText(host.output).indexOf('自动') >= 0 && treeText(host.output).indexOf('置顶') >= 0 && treeText(host.output).indexOf('仅保存在本机，不保存密钥/验证码。') >= 0 && treeText(host.output).indexOf('来源：本群 · DeepSeek · 本地通道') >= 0)
  const searchInput = findOne(host.output, function (el) { return el.type === 'input' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-memory-search') !== -1 })
  searchInput.props.onChange({ target: { value: '项目' } })
  host.flush()
  check2('task9 Memory drawer local search filters title/content/tags', cards().length === 1 && cards()[0] && textOf(cards()[0]).indexOf('本群约定一') >= 0)
  searchInput.props.onChange({ target: { value: '' } })
  host.flush()
  const globalTab = findEls(host.output, function (el) { return el.type === 'button' && el.props.role === 'tab' && textOf(el) === '全局' })[0]
  globalTab.props.onClick()
  host.flush()
  check2('task9 Memory drawer tabs: global tab shows only global scope', cards().length === 1 && cards()[0] && textOf(cards()[0]).indexOf('全局偏好') >= 0)
  const groupTab = findEls(host.output, function (el) { return el.type === 'button' && el.props.role === 'tab' && textOf(el) === '本群' })[0]
  groupTab.props.onClick()
  host.flush()
  check2('task9 Memory drawer tabs: current-group tab excludes global', cards().length === 2 && cards().every(function (c) { return textOf(c).indexOf('全局偏好') === -1 }))
  const unpin = btnIn(function (c) { return textOf(c).indexOf('本群约定一') >= 0 }, '取消置顶')
  check2('task9 Memory drawer card actions pin/edit/delete present', !!unpin && !!btnIn(function (c) { return textOf(c).indexOf('本群约定一') >= 0 }, '编辑') && !!btnIn(function (c) { return textOf(c).indexOf('本群约定一') >= 0 }, '删除'))
  if (unpin) unpin.props.onClick()
  await settle(0)
  host.flush()
  const gPin1 = gMemSaveCalls[gMemSaveCalls.length - 1] || {}
  check2('task9 Memory pin toggle uses memory/save with id + full original fields + flipped pinned; reloads list + onChanged', gPin1.id === 'mem-group-1' && gPin1.group_id === gGroup.id && gPin1.scope === 'group:g-abc123' && gPin1.kind === 'fact' && gPin1.title === '本群约定一' && gPin1.content === '只在本群使用的约定内容' && Array.isArray(gPin1.tags) && gPin1.tags.join(',') === '约定,项目' && gPin1.pinned === false && gMemFetchCalls.length === 2 && gMemChanged === 1 && treeText(host.output).indexOf('已取消置顶。') >= 0)
  const editBtn = btnIn(function (c) { return textOf(c).indexOf('本群约定一') >= 0 }, '编辑')
  if (editBtn) editBtn.props.onClick()
  host.flush()
  const editorTexts = function () { return findEls(host.output, function (el) { return el.type === 'textarea' }) }
  const editorTitle = function () { return findEls(host.output, function (el) { return el.type === 'input' && el.props.type === 'text' && el.props.maxLength === 120 })[0] }
  check2('task9 Memory editor prefilled from existing; scope options only this group/global', editorTexts().length === 1 && editorTexts()[0].props.value === '只在本群使用的约定内容' && editorTitle() && editorTitle().props.value === '本群约定一' && findEls(host.output, function (el) { return el.type === 'option' }).map(function (o) { return o.props.value }).indexOf('group:g-other') === -1)
  editorTexts()[0].props.onChange({ target: { value: '包含疑似密钥的内容' } })
  host.flush()
  gMemSaveBehavior = function () { const e = new Error('sens'); e.code = 'SENSITIVE_CONTENT'; e.serverMessage = '内容疑似包含密钥或验证码，未保存；请删除后重试'; return Promise.reject(e) }
  const saveCountBefore = gMemSaveCalls.length
  findEls(host.output, function (el) { return el.type === 'button' && textOf(el) === '保存' })[0].props.onClick()
  await settle(0)
  host.flush()
  check2('task9 Memory sensitive rejection: backend controlled message shown and editor content retained', treeText(host.output).indexOf('内容疑似包含密钥或验证码，未保存；请删除后重试') >= 0 && editorTexts()[0].props.value === '包含疑似密钥的内容' && gMemSaveCalls.length === saveCountBefore + 1)
  gMemSaveBehavior = null
  findEls(host.output, function (el) { return el.type === 'button' && textOf(el) === '保存' })[0].props.onClick()
  await settle(0)
  host.flush()
  const gEditPayload = gMemSaveCalls[gMemSaveCalls.length - 1] || {}
  check2('task9 Memory edit save payload: id + group_id + scope/kind/title/content/tags/pinned full; success notice + editor closes', gEditPayload.id === 'mem-group-1' && gEditPayload.group_id === gGroup.id && gEditPayload.scope === 'group:g-abc123' && gEditPayload.kind === 'fact' && gEditPayload.title === '本群约定一' && gEditPayload.content === '包含疑似密钥的内容' && gEditPayload.tags.join(',') === '约定,项目' && gEditPayload.pinned === true && treeText(host.output).indexOf('记忆已保存。') >= 0 && editorTexts().length === 0)
  const delBtn = btnIn(function (c) { return textOf(c).indexOf('自动记忆') >= 0 }, '删除')
  if (delBtn) delBtn.props.onClick()
  await settle(0)
  host.flush()
  check2('task9 Memory delete calls memory/delete id, reloads list + onChanged, shows deleted notice', gMemDeleteCalls.length === 1 && gMemDeleteCalls[0] === 'mem-group-auto' && gMemFetchCalls.length >= 4 && treeText(host.output).indexOf('记忆已删除。') >= 0)
  const newBtn = findEls(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-memory-new') !== -1 })[0]
  newBtn.props.onClick()
  host.flush()
  check2('task9 Memory new editor defaults: group scope, kind note, empty title/content; saving empty title is locally rejected', (function () {
    const scopeSelects = findEls(host.output, function (el) { return el.type === 'select' }).filter(function (s) { return (s.props.children || []).some && [].concat.apply([], [s.props.children || []]).some(function (o) { return o && o.props && o.props.value === 'global' }) })
    const before = gMemSaveCalls.length
    findEls(host.output, function (el) { return el.type === 'button' && textOf(el) === '保存' })[0].props.onClick()
    host.flush()
    return scopeSelects.length >= 1 && scopeSelects[0].props.value === 'group:g-abc123' && treeText(host.output).indexOf('记忆标题需为 1–120 字。') >= 0 && gMemSaveCalls.length === before
  })())
  editorTitle().props.onChange({ target: { value: '新增测试记忆' } })
  editorTexts()[0].props.onChange({ target: { value: '新增测试内容' } })
  host.flush()
  const tagsInput = findEls(host.output, function (el) { return el.type === 'input' && el.props.type === 'text' && typeof el.props.placeholder === 'string' && el.props.placeholder.indexOf('10') >= 0 })[0]
  tagsInput.props.onChange({ target: { value: '标签一, 标签二' } })
  host.flush()
  findEls(host.output, function (el) { return el.type === 'button' && textOf(el) === '保存' })[0].props.onClick()
  await settle(0)
  host.flush()
  const gNewPayload = gMemSaveCalls[gMemSaveCalls.length - 1] || {}
  check2('task9 Memory new save payload: no id, group_id + group scope + kind/title/content/tags; notice', !Object.prototype.hasOwnProperty.call(gNewPayload, 'id') && gNewPayload.group_id === gGroup.id && gNewPayload.scope === 'group:g-abc123' && gNewPayload.kind === 'note' && gNewPayload.title === '新增测试记忆' && gNewPayload.content === '新增测试内容' && gNewPayload.tags.join(',') === '标签一,标签二' && treeText(host.output).indexOf('记忆已保存。') >= 0)
  host.unmount()
})()
await (async function () {
  gMemSaveCalls.length = 0
  const seedHost = gMemNew({ seed: { __key: 'seed-1', title: '从消息记住', content: '从消息记住的正文', kind: 'task', scope: 'group:g-abc123' } })
  seedHost.flush()
  await settle(0)
  seedHost.flush()
  const titleSeed = findEls(seedHost.output, function (el) { return el.type === 'input' && el.props.type === 'text' && el.props.maxLength === 120 })[0]
  const contentSeed = findEls(seedHost.output, function (el) { return el.type === 'textarea' })[0]
  check2('task9 Memory remember seed prefills editor but never auto-saves', titleSeed && titleSeed.props.value === '从消息记住' && contentSeed && contentSeed.props.value === '从消息记住的正文' && gMemSaveCalls.length === 0)
  seedHost.unmount()
})()
globalThis.fetch = gMemFetchPrev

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
    memorySave: vmJsonResponse(200, { ok: true, memory: { id: 'mem-new', title: '测试' } }),
    memoryDelete: vmJsonResponse(200, { ok: true, deleted: true }),
    memoryList: vmJsonResponse(200, { ok: true, memories: [] }),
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
    if (u === '/agy-panel/api/group/handoff/trigger' || u === '/agy-panel/api/group/handoff/cancel-auto') return Promise.resolve(vmJsonResponse(200, { ok: true }))
    if (u.indexOf('/agy-panel/api/group/send') === 0) return reply(state.send, rec.body)
    if (u.indexOf('/agy-panel/api/group/preflight') === 0) return reply(state.preflight, rec.body)
    if (u.indexOf('/agy-panel/api/group/cancel') === 0) return reply(state.cancel, rec.body)
    if (u.indexOf('/agy-panel/api/group/effort-lock') === 0) return reply(state.effortLock, rec.body)
    if (u.indexOf('/agy-panel/api/group/update') === 0) return reply(state.update, rec.body)
    if (u.indexOf('/agy-panel/api/group/memory/save') === 0) return reply(state.memorySave, rec.body)
    if (u.indexOf('/agy-panel/api/group/memory/delete') === 0) return reply(state.memoryDelete, rec.body)
    if (u.indexOf('/agy-panel/api/group/memory/list') === 0) return reply(state.memoryList, rec.body)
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
const gPageEnterGroup = async function (ph, rounds) {
  await vmDrain(ph.host, 3)
  const bar = gRoomBar(ph)
  if (bar) bar.props.onMode('group')
  await vmDrain(ph.host, rounds || 10)
}
const gRoomBar = function (ph) { return findOne(ph.host.output, function (el) { return el.type === T.RoomModeBar }) }
const gPws = function (ph) { return findOne(ph.host.output, function (el) { return el.type === T.GroupWorkspace }) }
const gPList = function (ph, variant) { return findOne(ph.host.output, function (el) { return el.type === T.GroupListPane && el.props && el.props.variant === (variant || 'inline') }) }
const gIsPost = function (call) { return call.init && call.init.method === 'POST' && call.init.credentials === 'same-origin' && call.init.cache === 'no-store' && call.init.headers && call.init.headers['content-type'] === 'application/json' && call.init.headers.accept === 'application/json' && call.init.headers['x-dsh-employee-center'] === '1' }

// page: entry/group list, preserved employee/selection, group API handlers
const gPm1 = gPageMock()
const gPh1 = await mountPageHarness({ width: 1200, employee: 'gemini', fetch: gPm1.fetch })
await vmDrain(gPh1.host, 3)
const gPh1Bar0 = gRoomBar(gPh1)
const gPh1Pane0 = findOne(gPh1.host.output, function (el) { return el.type === T.SessionsPane && el.props.variant === 'inline' })
const gPh1Sel0 = gPh1Pane0 ? gPh1Pane0.props.selectedId : ''
check2('v8 page entry: unified list + room mode bar starts in dm:gemini; no global EmployeeRail / GroupListPane', !!gPh1Bar0 && gPh1Bar0.props.mode === 'dm:gemini' && gPh1Bar0.props.roomId && gPh1Pane0 && gPh1Sel0.length > 0 && !findOne(gPh1.host.output, function (el) { return el.type === T.EmployeeRail || el.type === T.GroupListPane || el.type === T.GroupCreateDialog }))
const gPh1Storage0 = JSON.stringify(Array.from(gPh1.storage.entries()))
gPh1Bar0.props.onMode('group')
await vmDrain(gPh1.host, 14)
const gPh1Bar1 = gRoomBar(gPh1)
const gPh1Ws = gPws(gPh1)
const gPh1RoomId = gPh1Bar1 ? gPh1Bar1.props.roomId : ''
check2('v8 page room group mode: same room row, mode bar active group, no separate group list, GroupWorkspace loaded for this room', !!gPh1Bar1 && gPh1Bar1.props.mode === 'group' && gPh1Bar1.props.roomId === gPh1Bar0.props.roomId && gPh1RoomId.indexOf('r-') === 0 && !gPList(gPh1, 'inline') && !!gPh1Ws && gPh1Ws.props.group && gPh1Ws.props.group.id === gPh1RoomId && gPh1Ws.props.group.messages)
check2('task9 page group entry does not persist employee=group or modify last employee storage', gPh1.storage.get('ec.last.employee.v1') === 'gemini' && gPh1.storage.get('ec.last.employee.v1') !== 'group')
const gSnapDetail = gPm1.calls.filter(function (c) { return c.url.indexOf('/group/snapshot?group_id=' + gPh1RoomId) !== -1 && c.url.indexOf('source_session_id=' + encodeURIComponent(gPh1Sel0)) !== -1 })[0]
const gModeCall = gPm1.calls.filter(function (c) { return c.url.indexOf('/rooms/mode') !== -1 && c.body && c.body.mode === 'group' })[0]
check2('v8 page group snapshot GET by encoded room_id + anchor_session_id; room mode POST carries room + mode', !!gSnapDetail && gSnapDetail.method === 'GET' && gSnapDetail.init.credentials === 'same-origin' && gSnapDetail.init.cache === 'no-store' && gSnapDetail.init.headers.accept === 'application/json' && gSnapDetail.url.indexOf('source_session_id=' + encodeURIComponent(gPh1Sel0)) !== -1 && !!gModeCall && gModeCall.method === 'POST' && gModeCall.body && gModeCall.body.room_id === gPh1RoomId && gModeCall.body.mode === 'group')
// return to private: selection preserved
gPh1Bar1.props.onMode('dm:gemini')
await vmDrain(gPh1.host, 4)
const gPh1Pane1 = findOne(gPh1.host.output, function (el) { return el.type === T.SessionsPane && el.props.variant === 'inline' })
const gPh1Bar2 = gRoomBar(gPh1)
check2('v8 page return to dm:gemini inside same room preserves selection & employee; group flag cleared', !!gPh1Pane1 && gPh1Pane1.props.selectedId === gPh1Sel0 && gPh1Bar2 && gPh1Bar2.props.mode === 'dm:gemini' && gPh1Bar2.props.roomId === gPh1RoomId && gPh1.storage.get('ec.last.employee.v1') === 'gemini')
// re-enter for handlers
gPh1Bar2.props.onMode('group')
await vmDrain(gPh1.host, 10)
let gHandlerWs = gPws(gPh1)
if (gHandlerWs) {
  const gSendPayload = { group_id: gGroup.id, text: '手动发一条', request_id: 'req-manual-1', override: { members: ['gemini'], deepseekChannel: 'local' } }
  const gSendPromise = gHandlerWs.props.onSendGroup(gSendPayload)
  await vmDrain(gPh1.host, 5)
  const gSendCall = gPm1.calls.filter(function (c) { return c.url.indexOf('/group/send') !== -1 })[0]
  check2('task9 page onSendGroup: POST same-origin/no-store JSON + DSH header, exact payload (override preserved), reloads snapshot', !!gSendCall && gIsPost(gSendCall) && JSON.stringify(gSendCall.body) === JSON.stringify(gSendPayload) && gPh1.storage.get('ec.last.employee.v1') === 'gemini')
  for (const action of ['trigger', 'cancel-auto']) {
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
  const gMemPayload = { id: 'mem-1', group_id: gGroup.id, scope: 'group:g-abc123', kind: 'task', title: '标题', content: '正文', tags: ['a'], pinned: true }
  gHandlerWs.props.onSaveMemory(gMemPayload)
  await vmDrain(gPh1.host, 5)
  const gMemSaveCall = gPm1.calls.filter(function (c) { return c.url.indexOf('/group/memory/save') !== -1 })[0]
  const gMemDelPayload = gHandlerWs.props.onDeleteMemory('mem-1')
  await vmDrain(gPh1.host, 5)
  const gMemDelCall = gPm1.calls.filter(function (c) { return c.url.indexOf('/group/memory/delete') !== -1 })[0]
  check2('task9 page onSaveMemory/onDeleteMemory: exact POST payloads {payload} / {id}; headers; reload snapshots', !!gMemSaveCall && gIsPost(gMemSaveCall) && JSON.stringify(gMemSaveCall.body) === JSON.stringify(gMemPayload) && !!gMemDelCall && gIsPost(gMemDelCall) && JSON.stringify(gMemDelCall.body) === JSON.stringify({ id: 'mem-1' }))
  // v8: no "new group" dialog or entry is rendered in the unified room list.
  check2('v8 page has no separate new-group dialog / group create entry', !findOne(gPh1.host.output, function (el) { return el.type === T.GroupCreateDialog || el.type === T.GroupListPane }) && !gPm1.calls.some(function (c) { return c.url.indexOf('/group/create') !== -1 }))
}
gPh1.unmount()

// page: claim-code success once, in-memory only, prune on terminal/switch group
const gClaimRun = { id: 'r-claim', text: '去内网部署', status: 'running', callMode: 'auto', called: ['deepseek'], channels: { deepseek: 'intranet' }, intranetNeeded: true, routeReason: ['命中内网关键词（内网）'], injectedMemoryIds: [], members: [{ memberId: 'deepseek', channel: 'intranet', status: 'pending_approval', waitReason: '等待内网验证码' }], synthesis: { status: 'none' } }
const gClaimGroup = Object.assign({}, JSON.parse(JSON.stringify(gGroup)), { activeRun: JSON.parse(JSON.stringify(gClaimRun)), runs: [JSON.parse(JSON.stringify(gClaimRun))], messages: [{ id: 'gc-u1', role: 'user', text: '去内网部署', createdAt: gIso }] })
const gClaimGroup2 = Object.assign({}, JSON.parse(JSON.stringify(gGroup)), { id: 'g-second', name: '第二群', hubSessionId: 'hub-second', activeRun: null, runs: [], messages: [] })
const gPmClaim = gPageMock({ state: { groups: [JSON.parse(JSON.stringify(gSummary)), Object.assign({}, gSummary, { id: 'g-second', name: '第二群', activeRunStatus: null })], details: { 'g-abc123': gClaimGroup, 'g-second': gClaimGroup2 } } })
const gPhClaim = await mountPageHarness({ width: 1200, employee: 'deepseek', fetch: gPmClaim.fetch })
await gPageEnterGroup(gPhClaim, 14)
const gClaimWs1 = gPws(gPhClaim)
const gClaimRoomId = gRoomBar(gPhClaim) ? gRoomBar(gPhClaim).props.roomId : ''
const gClaimCalls1 = gPmClaim.calls.filter(function (c) { return c.url.indexOf('/group/claim-code') !== -1 })
const gClaimBody = gClaimCalls1[0] ? gClaimCalls1[0].body : null
check2('v8 page auto claim-code: POST exactly once after selected room snapshot has pending_approval, body room/run/member, controlled headers', gClaimCalls1.length === 1 && gIsPost(gClaimCalls1[0]) && gClaimBody && gClaimRoomId.indexOf('r-') === 0 && gClaimBody.group_id === gClaimRoomId && gClaimBody.run_id === 'r-claim' && gClaimBody.member_id === 'deepseek' && Object.keys(gClaimBody).sort().join(',') === 'group_id,member_id,run_id')
const gClaimEntry = gClaimWs1 && gClaimWs1.props.groupCodes ? gClaimWs1.props.groupCodes.get('r-claim|deepseek') : null
check2('task9 page claim-code success stored in memory Map ref (code+expiry), no code/request persisted to localStorage', !!gClaimEntry && gClaimEntry.code === sampleDigits3 && gClaimEntry.expiresAt === gFutureIso && gClaimWs1.props.groupCodes.size === 1 && JSON.parse(JSON.stringify(Array.from(gClaimWs1.props.groupCodes.entries()))).length === 1 && JSON.stringify(Array.from(gPhClaim.storage.entries())).indexOf(sampleDigits3) === -1 && JSON.stringify(Array.from(gPhClaim.storage.entries())).indexOf('r-claim|deepseek') === -1)
if (gClaimWs1) {
  gClaimWs1.props.onRetry()
  gClaimWs1.props.onRetry()
  await vmDrain(gPhClaim.host, 10)
}
check2('task9 page claim-code not retried on reload while same pending run stays (attempted guard), map retained', gPmClaim.calls.filter(function (c) { return c.url.indexOf('/group/claim-code') !== -1 }).length === 1 && gPws(gPhClaim).props.groupCodes.size === 1)
// leaving the room's group mode clears the code map (effect on groupMode)
if (gRoomBar(gPhClaim)) gRoomBar(gPhClaim).props.onMode('dm:deepseek')
await vmDrain(gPhClaim.host, 12)
const gClaimBarPrivate = gRoomBar(gPhClaim)
check2('v8 page leaving group mode prunes old claim code/errors; private mode shows no GroupWorkspace', !gPws(gPhClaim) && !!gClaimBarPrivate && gClaimBarPrivate.props.mode === 'dm:deepseek' && gPmClaim.calls.filter(function (c) { return c.url.indexOf('/group/claim-code') !== -1 }).length === 1)
// back to the same room's group mode: already attempted; no code (pruned) and no re-claim loop
if (gClaimBarPrivate) gClaimBarPrivate.props.onMode('group')
await vmDrain(gPhClaim.host, 12)
check2('v8 page re-entering same room group mode after prune does not auto-claim again (attempted memory only)', gPmClaim.calls.filter(function (c) { return c.url.indexOf('/group/claim-code') !== -1 }).length === 1 && gPws(gPhClaim) && gPws(gPhClaim).props.groupCodes.size === 0)
gPhClaim.unmount()

// page: claim 410 error once, controlled text in map, no retry; terminal snapshot cleanup
const gPmClaimErr = gPageMock({ state: { details: { 'g-abc123': gClaimGroup }, claim: vmJsonResponse(410, { ok: false, error: 'CODE_UNAVAILABLE', message: '验证码已被领取或已失效，请到内网 /relay pending 查看' }) } })
const gPhClaimErr = await mountPageHarness({ width: 1200, employee: 'deepseek', fetch: gPmClaimErr.fetch })
await gPageEnterGroup(gPhClaimErr, 14)
const gClaimErrRoomId = gRoomBar(gPhClaimErr) ? gRoomBar(gPhClaimErr).props.roomId : ''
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

// page: hub session excluded from private visible; selection never stays on hub after returning
const gHubSessions = JSON.parse(JSON.stringify(sessionsState))
gHubSessions.ids = ['hub-session-xyz'].concat(gHubSessions.ids)
gHubSessions.byId['hub-session-xyz'] = { id: 'hub-session-xyz', displayTitle: '群原生工作会话', title: '群原生工作会话', cwd: 'C:\\w\\proj', running: false, blank: false, updatedAt: Date.now() + 10000, retainedBy: { mainView: 1 }, origin: 'standard', projectionValues: {} }
const gPmHub = gPageMock()
// Host's rooms snapshot exposes all internal hub/clarify ids, including ones
// this window has never opened (the old lazy client collection missed some).
gPmHub.state.hiddenSessionIds = ['hub-session-xyz', 'session-clarify-hidden']
const gPhHub = await mountPageHarness({ width: 1200, employee: 'gemini', sessions: gHubSessions, fetch: gPmHub.fetch })
await vmDrain(gPhHub.host, 3)
const gHubPane0 = findOne(gPhHub.host.output, function (el) { return el.type === T.SessionsPane && el.props.variant === 'inline' })
const gHubBaselineHas = gHubPane0 ? JSON.stringify(gHubPane0.props.tree).indexOf('hub-session-xyz') !== -1 : false
const gHubBar0 = gRoomBar(gPhHub)
const gHubRaw0 = gHubPane0 ? JSON.stringify(gHubPane0.props.tree) : ''
check2('v8 hub exclusion baseline: Host hiddenSessionIds filters internal hub from the unified room list even before opening the room', gHubBaselineHas === false && gHubRaw0.indexOf('hub-session-xyz') === -1 && !!gHubBar0 && gHubBar0.props.mode === 'dm:gemini')
await gPageEnterGroup(gPhHub, 12)
const gHubBar1 = gRoomBar(gPhHub)
const gHubWs1 = gPws(gPhHub)
check2('v8 room group mode works for a native room even with hidden hub ids', !!gHubWs1 && gHubBar1 && gHubBar1.props.mode === 'group')
if (gHubBar1) gHubBar1.props.onMode('dm:gemini')
await vmDrain(gPhHub.host, 6)
const gHubPane1 = findOne(gPhHub.host.output, function (el) { return el.type === T.SessionsPane && el.props.variant === 'inline' })
const gHubAfterRaw = gHubPane1 ? JSON.stringify(gHubPane1.props.tree) : ''
check2('v8 page keeps hidden hub/clarify ids out of the room list in both modes; private selection never lands on an internal hub', !!gHubPane1 && gHubAfterRaw.indexOf('hub-session-xyz') === -1 && gHubPane1.props.selectedId && gHubPane1.props.selectedId !== 'hub-session-xyz' && gHubAfterRaw.indexOf(gHubPane1.props.selectedId) !== -1 && gPhHub.storage.get('ec.last.employee.v1') === 'gemini')
gPhHub.unmount()

// --- group snapshot hook: 1s recursive polling, visibility, in-flight, errors -
function GroupPollProbe(props) {
  const st = T.useGroupSnapshot(props.active, props.groupId, props.refreshKey)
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
globalThis.setTimeout = gpRealSetTimeout
globalThis.clearTimeout = gpRealClearTimeout
globalThis.fetch = gpPrevFetch
documentStub.visibilityState = 'visible'

// ===========================================================================
// task-11 (v4 G4.0 "About you" memory + preflight clarify-before-start)
// ===========================================================================
expect('task11/v18 memory confidence/profile origin helpers + distribution form has no legacy preflight/habit fields', (function () {
  const fMissing = T.groupDistributionForm({})
  const fLegacy = T.groupDistributionForm({ clarifyBeforeStart: true, preflightExecutor: 'deepseek', habitFeedback: false })
  return T.groupMemoryConfidence({}) === 'confirmed' && T.groupMemoryConfidence({ confidence: 'inferred' }) === 'inferred' && T.groupMemoryConfidence({ confidence: 'confirmed' }) === 'confirmed'
    && T.groupMemoryKindIsProfile('profile') && T.groupMemoryKindIsProfile('habit') && T.groupMemoryKindIsProfile('rule') && !T.groupMemoryKindIsProfile('fact')
    && T.groupMemoryOriginKey('manual') === 'groupMemoryOriginManual' && T.groupMemoryOriginKey('auto') === 'groupMemoryOriginAuto' && T.groupMemoryOriginKey('preflight') === 'groupMemoryOriginPreflight' && T.groupMemoryOriginKey('bot') === 'groupMemoryOriginBot' && T.groupMemoryOriginKey('unknown') === ''
    && T.groupMemoryKindKey('profile') === 'groupMemoryKindProfile' && T.groupMemoryKindKey('habit') === 'groupMemoryKindHabit' && T.groupMemoryKindKey('rule') === 'groupMemoryKindRule'
    && fMissing.clarifyBeforeStart === undefined && fMissing.preflightExecutor === undefined && fMissing.habitFeedback === undefined && fMissing.synthesis === false
    && fLegacy.clarifyBeforeStart === undefined && fLegacy.preflightExecutor === undefined && fLegacy.habitFeedback === undefined
})())

// --- About-you memory drawer (separate fetch mock with dynamic list) --------
const g4MemPrevFetch = globalThis.fetch
const g4FetchCalls = []
const g4SaveCalls = []
const g4DeleteCalls = []
let g4MemFail = null
let g4Changed = 0
const g4MemList = [
  { id: 'g4-group-fact', scope: 'group:g-abc123', kind: 'fact', title: '本群事实', content: '本群内容', tags: ['本群'], auto: false, pinned: false, source: { groupId: 'g-abc123' }, createdAt: gIso, updatedAt: gIso },
  { id: 'g4-global-pref', scope: 'global', kind: 'preference', title: '全局偏好普通', content: '全局普通内容', tags: ['偏好'], auto: false, pinned: false, source: { groupId: 'g-abc123' }, createdAt: gIso, updatedAt: gIso },
  { id: 'g4-profile-inferred', scope: 'global', kind: 'profile', title: '关于你的事实推断', content: '常用交付格式是中文 Markdown', tags: ['习惯', '交付'], auto: true, pinned: false, confidence: 'inferred', source: { origin: 'preflight', groupId: 'g-abc123' }, createdAt: gIso, updatedAt: gIso },
  { id: 'g4-rule-confirmed', scope: 'global', kind: 'rule', title: '交付规则', content: '文档默认中文且可直接交付外部', tags: ['规则'], auto: false, pinned: true, confidence: 'confirmed', source: { origin: 'manual', groupId: 'g-abc123' }, createdAt: gIso, updatedAt: gIso },
  { id: 'g4-habit-inferred', scope: 'global', kind: 'habit', title: '用语习惯推断', content: '“继续”通常表示自主推进', tags: ['习惯'], auto: true, pinned: false, confidence: 'inferred', source: { origin: 'preflight', groupId: 'g-abc123' }, createdAt: gIso, updatedAt: gIso },
  { id: 'g4-bot-rule', scope: 'global', kind: 'rule', title: 'BOT 旧规则', content: '历史导入规则', tags: ['导入'], auto: false, pinned: false, confidence: 'confirmed', source: { origin: 'bot', botId: 'bot-42' }, createdAt: gIso, updatedAt: gIso },
  { id: 'g4-profile-group', scope: 'group:g-abc123', kind: 'profile', title: '群级画像隐藏', content: '不应在本群或关于你出现', tags: [], auto: false, pinned: false, confidence: 'confirmed', source: { groupId: 'g-abc123' }, createdAt: gIso, updatedAt: gIso },
  { id: 'g4-rule-other', scope: 'group:g-other', kind: 'rule', title: '其他群规则隐藏', content: '其他群内容', tags: [], auto: false, pinned: false, confidence: 'confirmed', source: { groupId: 'g-other' }, createdAt: gIso, updatedAt: gIso },
]
globalThis.fetch = function (url, init) {
  g4FetchCalls.push({ url: String(url), init: init || {} })
  return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve({ ok: true, memories: JSON.parse(JSON.stringify(g4MemList)) }) } })
}
const g4MemMount = function (over) {
  return mountManual(T.GroupMemoryDrawerInner, Object.assign({
    t: t, open: true, groupId: gGroup.id, group: gGroup, seed: null, onClose: function () {},
    onSaveMemory: function (payload) {
      g4SaveCalls.push(payload)
      if (g4MemFail) return g4MemFail(payload)
      if (payload.id && Object.keys(payload).length === 2 && payload.confidence === 'confirmed') {
        const it = g4MemList.find(function (m) { return m.id === payload.id })
        if (it) it.confidence = 'confirmed'
        return Promise.resolve({ ok: true, memory: it || payload })
      }
      if (payload.id) {
        const it = g4MemList.find(function (m) { return m.id === payload.id })
        if (it) Object.assign(it, payload)
        return Promise.resolve({ ok: true, memory: it || payload })
      }
      return Promise.resolve({ ok: true, memory: payload })
    },
    onDeleteMemory: function (id) {
      g4DeleteCalls.push(id)
      const idx = g4MemList.findIndex(function (m) { return m.id === id })
      if (idx >= 0) g4MemList.splice(idx, 1)
      return Promise.resolve({ ok: true, deleted: true })
    },
    onChanged: function () { g4Changed++ },
  }, over || {}))
}
await (async function () {
  const host = g4MemMount()
  host.flush(); await settle(0); host.flush()
  const cards = function () { return findEls(host.output, function (el) { return typeof el.props.className === 'string' && el.props.className.split(' ').indexOf('ec-group-memory-card') !== -1 }) }
  const tabByText = function (txt) { return findEls(host.output, function (el) { return el.type === 'button' && el.props.role === 'tab' && textOf(el) === txt })[0] }
  const btnIn = function (cardPred, txt) {
    const card = cards().filter(cardPred)[0]
    return card ? findEls(card, function (el) { return el.type === 'button' && textOf(el) === txt })[0] : null
  }
  const optionValues = function (sel) { return [].concat(sel.props.children || []).filter(Boolean).map(function (o) { return o.props && o.props.value }) }
  const selects = function () { return findEls(host.output, function (el) { return el.type === 'select' }) }
  const kindSelect = function () { return selects().filter(function (s) { return optionValues(s).indexOf('task') !== -1 })[0] }
  const scopeSelect = function () { return selects().filter(function (s) { return optionValues(s).indexOf('global') !== -1 && optionValues(s).indexOf('task') === -1 })[0] }
  const titleInput = function () { return findEls(host.output, function (el) { return el.type === 'input' && el.props.type === 'text' && el.props.maxLength === 120 })[0] }
  const contentInput = function () { return findEls(host.output, function (el) { return el.type === 'textarea' })[0] }
  const tagsInput = function () { return findEls(host.output, function (el) { return el.type === 'input' && el.props.type === 'text' && typeof el.props.placeholder === 'string' && el.props.placeholder.indexOf('10') >= 0 })[0] }
  const saveBtn = function () { return findEls(host.output, function (el) { return el.type === 'button' && textOf(el) === '保存' })[0] }
  check2('task11 About-you tab exists alongside 本群/全局; default 本群 shows current-group all kinds incl group-scoped About-you, not global entries', (function () {
    const tabs = findEls(host.output, function (el) { return el.type === 'button' && el.props.role === 'tab' }).map(function (el) { return textOf(el) })
    return tabs.join(',') === '本群,全局,关于你' && cards().length === 2 && cards().some(function (c) { return textOf(c).indexOf('本群事实') >= 0 }) && cards().some(function (c) { return textOf(c).indexOf('群级画像隐藏') >= 0 }) && treeText(host.output).indexOf('全局偏好普通') === -1 && treeText(host.output).indexOf('关于你的事实推断') === -1
  })())
  tabByText('关于你').props.onClick()
  host.flush()
  check2('task11 About-you tab filters only global profile/habit/rule; normal global, group-scoped, other-group entries excluded; description shown', cards().length === 4 && cards().every(function (c) { const s = textOf(c); return s.indexOf('关于你的事实推断') >= 0 || s.indexOf('交付规则') >= 0 || s.indexOf('用语习惯推断') >= 0 || s.indexOf('BOT 旧规则') >= 0 }) && treeText(host.output).indexOf('全局偏好普通') === -1 && treeText(host.output).indexOf('群级画像隐藏') === -1 && treeText(host.output).indexOf('其他群规则隐藏') === -1 && treeText(host.output).indexOf('用于所有群聊任务；推断项不会当硬规则。') >= 0)
  check2('task11 About-you cards show confirmed/inferred badges + origin/botId source + auto tag', (function () {
    const text = treeText(host.output)
    const inferredCard = cards().filter(function (c) { return textOf(c).indexOf('关于你的事实推断') >= 0 })[0]
    const confirmedCard = cards().filter(function (c) { return textOf(c).indexOf('交付规则') >= 0 })[0]
    const botCard = cards().filter(function (c) { return textOf(c).indexOf('BOT 旧规则') >= 0 })[0]
    const b = textOf(inferredCard)
    const c = textOf(confirmedCard)
    const d = textOf(botCard)
    return b.indexOf('待确认（推断）') >= 0 && b.indexOf('已确认') === -1 && b.indexOf('来源：历史推断') >= 0 && b.indexOf('自动') >= 0 && c.indexOf('已确认') >= 0 && c.indexOf('待确认（推断）') === -1 && c.indexOf('来源：手动') >= 0 && d.indexOf('BOT bot-42') >= 0 && d.indexOf('来源：BOT 导入') >= 0
  })())
  const searchInput = findOne(host.output, function (el) { return el.type === 'input' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-memory-search') !== -1 })
  searchInput.props.onChange({ target: { value: '交付' } })
  host.flush()
  check2('task11 About-you local search matches title/content/tags', cards().length === 2 && cards().every(function (c) { const s = textOf(c); return s.indexOf('关于你的事实推断') >= 0 || s.indexOf('交付规则') >= 0 || s.indexOf('BOT 旧规则') >= 0 }))
  searchInput.props.onChange({ target: { value: '' } })
  host.flush()
  // Confirm inferred: only id + confidence on the wire; badge flips after refresh.
  const g4ConfirmBefore = g4SaveCalls.length
  const confirmBtn = btnIn(function (c) { return textOf(c).indexOf('关于你的事实推断') >= 0 }, '确认')
  if (confirmBtn) confirmBtn.props.onClick()
  await settle(0); host.flush()
  const g4ConfirmPayload = g4SaveCalls[g4ConfirmBefore]
  check2('task11 Confirm inferred sends ONLY {id,confidence:"confirmed"}; refreshes list/snapshot hook; notice + badge -> confirmed', !!g4ConfirmPayload && Object.keys(g4ConfirmPayload).sort().join(',') === 'confidence,id' && g4ConfirmPayload.id === 'g4-profile-inferred' && g4ConfirmPayload.confidence === 'confirmed' && g4SaveCalls.length === g4ConfirmBefore + 1 && g4FetchCalls.length >= 2 && g4Changed >= 1 && treeText(host.output).indexOf('已确认这条关于你。') >= 0 && (function () {
    const card = cards().filter(function (c) { return textOf(c).indexOf('关于你的事实推断') >= 0 })[0]
    return card && textOf(card).indexOf('已确认') >= 0 && textOf(card).indexOf('待确认（推断）') === -1 && !findEls(card, function (el) { return el.type === 'button' && textOf(el) === '确认' }).length
  })())
  // Confirm failure keeps card + controlled error.
  g4MemFail = function () { const e = new Error('confirm'); e.serverMessage = '确认失败受控'; return Promise.reject(e) }
  const failConfirm = btnIn(function (c) { return textOf(c).indexOf('用语习惯推断') >= 0 }, '确认')
  if (failConfirm) failConfirm.props.onClick()
  await settle(0); host.flush()
  check2('task11 Confirm failure shows controlled message and keeps the inferred card', treeText(host.output).indexOf('确认失败受控') >= 0 && !!cards().filter(function (c) { return textOf(c).indexOf('用语习惯推断') >= 0 && textOf(c).indexOf('待确认（推断）') >= 0 }).length)
  g4MemFail = null
  // Edit inferred: confidence omitted so backend keeps inferred.
  const editHabit = btnIn(function (c) { return textOf(c).indexOf('用语习惯推断') >= 0 }, '编辑')
  if (editHabit) editHabit.props.onClick()
  host.flush()
  check2('task11 Edit inferred habit prefills kind=habit/scope=global and shows keep-inferred hint', !!kindSelect() && kindSelect().props.value === 'habit' && !!scopeSelect() && scopeSelect().props.value === 'global' && treeText(host.output).indexOf('保存编辑不会自动确认') >= 0)
  contentInput().props.onChange({ target: { value: '编辑后的习惯内容' } })
  host.flush()
  const g4EditBefore = g4SaveCalls.length
  saveBtn().props.onClick()
  await settle(0); host.flush(); await settle(0); host.flush()
  const g4EditPayload = g4SaveCalls[g4EditBefore]
  check2('task11 Edit save keeps original confidence (omits confidence, preserves inferred) and updates content', !!g4EditPayload && g4EditPayload.id === 'g4-habit-inferred' && g4EditPayload.kind === 'habit' && g4EditPayload.scope === 'global' && g4EditPayload.title === '用语习惯推断' && g4EditPayload.content === '编辑后的习惯内容' && !Object.prototype.hasOwnProperty.call(g4EditPayload, 'confidence') && (function () {
    const card = cards().filter(function (c) { return textOf(c).indexOf('用语习惯推断') >= 0 })[0]
    return card && textOf(card).indexOf('待确认（推断）') >= 0 && findEls(host.output, function (el) { return el.type === T.CollapsibleText && el.props.text === '编辑后的习惯内容' }).length === 1
  })())
  // New in About-you: defaults to profile/global; changing kind to profile kind auto-switches scope to global; new manual entries are confirmed.
  const newBtn = findEls(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-memory-new') !== -1 })[0]
  newBtn.props.onClick()
  host.flush()
  check2('task11 About-you new editor defaults kind=profile/scope=global; kind options include new and legacy; hint shown', !!kindSelect() && kindSelect().props.value === 'profile' && !!scopeSelect() && scopeSelect().props.value === 'global' && ['task', 'fact', 'decision', 'preference', 'note', 'profile', 'habit', 'rule'].every(function (k) { return optionValues(kindSelect()).indexOf(k) !== -1 }) && treeText(host.output).indexOf('关于你将用于所有群聊任务；推断项不会当硬规则。') >= 0 && scopeSelect() && optionValues(scopeSelect()).join(',') === 'group:g-abc123,global')
  scopeSelect().props.onChange({ target: { value: 'group:g-abc123' } })
  host.flush()
  kindSelect().props.onChange({ target: { value: 'rule' } })
  host.flush()
  check2('task11 Choosing profile/habit/rule kind auto-sets scope to global (still manually switchable later)', kindSelect().props.value === 'rule' && scopeSelect().props.value === 'global')
  titleInput().props.onChange({ target: { value: '新增关于你规则' } })
  contentInput().props.onChange({ target: { value: '对外文档默认中文' } })
  tagsInput().props.onChange({ target: { value: '交付, 规则' } })
  host.flush()
  const g4NewBefore = g4SaveCalls.length
  saveBtn().props.onClick()
  await settle(0); host.flush()
  const g4NewPayload = g4SaveCalls[g4NewBefore]
  check2('task11 New manual About-you save payload includes confidence=confirmed, kind=rule, scope=global, no id, group_id', !!g4NewPayload && !Object.prototype.hasOwnProperty.call(g4NewPayload, 'id') && g4NewPayload.group_id === gGroup.id && g4NewPayload.kind === 'rule' && g4NewPayload.scope === 'global' && g4NewPayload.title === '新增关于你规则' && g4NewPayload.content === '对外文档默认中文' && g4NewPayload.tags.join(',') === '交付,规则' && g4NewPayload.confidence === 'confirmed' && treeText(host.output).indexOf('记忆已保存。') >= 0)
  // Pin / unpin in About-you preserves full original fields + flips pinned.
  const pinBtn = btnIn(function (c) { return textOf(c).indexOf('交付规则') >= 0 }, '取消置顶')
  if (pinBtn) pinBtn.props.onClick()
  await settle(0); host.flush()
  const g4PinPayload = g4SaveCalls[g4SaveCalls.length - 1]
  check2('task11 About-you pin/unpin sends full original fields + flipped pinned (no confidence field)', !!g4PinPayload && g4PinPayload.id === 'g4-rule-confirmed' && g4PinPayload.kind === 'rule' && g4PinPayload.scope === 'global' && g4PinPayload.title === '交付规则' && g4PinPayload.content === '文档默认中文且可直接交付外部' && g4PinPayload.tags.join(',') === '规则' && g4PinPayload.pinned === false && !Object.prototype.hasOwnProperty.call(g4PinPayload, 'confidence') && treeText(host.output).indexOf('已取消置顶。') >= 0)
  // Delete in About-you.
  const delBot = btnIn(function (c) { return textOf(c).indexOf('BOT 旧规则') >= 0 }, '删除')
  if (delBot) delBot.props.onClick()
  await settle(0); host.flush(); await settle(0); host.flush()
  check2('task11 About-you delete calls memory/delete id and refreshes list', g4DeleteCalls.indexOf('g4-bot-rule') >= 0 && textOf(host.output).indexOf('BOT 旧规则') === -1 && cards().length === 3 && treeText(host.output).indexOf('记忆已删除。') >= 0)
  // Sensitive rejection in About-you keeps editor content.
  const editRule = btnIn(function (c) { return textOf(c).indexOf('交付规则') >= 0 }, '编辑')
  if (editRule) editRule.props.onClick()
  host.flush()
  contentInput().props.onChange({ target: { value: '包含密钥的内容' } })
  host.flush()
  g4MemFail = function () { const e = new Error('sens'); e.code = 'SENSITIVE_CONTENT'; e.serverMessage = '内容疑似包含密钥或验证码，未保存；请删除后重试'; return Promise.reject(e) }
  saveBtn().props.onClick()
  await settle(0); host.flush()
  check2('task11 About-you sensitive rejection shows controlled message and preserves editor content', treeText(host.output).indexOf('内容疑似包含密钥或验证码，未保存；请删除后重试') >= 0 && contentInput() && contentInput().props.value === '包含密钥的内容')
  findEls(host.output, function (el) { return el.type === 'button' && textOf(el) === '取消' })[0].props.onClick()
  host.flush()
  g4MemFail = null
  host.unmount()
})()
await (async function () {
  g4SaveCalls.length = 0; g4MemFail = null
  const seedHost = g4MemMount({ seed: { __key: 'g4seed', title: '从消息记住', content: '正文内容', kind: 'note', scope: 'group:g-abc123' } })
  seedHost.flush(); await settle(0); seedHost.flush()
  const selects = function () { return findEls(seedHost.output, function (el) { return el.type === 'select' }) }
  const optionValues = function (sel) { return [].concat(sel.props.children || []).filter(Boolean).map(function (o) { return o.props && o.props.value }) }
  const kind = selects().filter(function (s) { return optionValues(s).indexOf('task') !== -1 })[0]
  const scope = selects().filter(function (s) { return optionValues(s).indexOf('global') !== -1 && optionValues(s).indexOf('task') === -1 })[0]
  check2('task11 Remember seed can be changed to About-you kind; selecting rule auto-switches scope to global without saving', !!kind && !!scope && scope.props.value === 'group:g-abc123' && g4SaveCalls.length === 0)
  kind.props.onChange({ target: { value: 'rule' } })
  seedHost.flush()
  check2('task11 Remember seed kind=rule -> scope global, still not auto-saved', selects().filter(function (s) { return optionValues(s).indexOf('global') !== -1 && optionValues(s).indexOf('task') === -1 })[0].props.value === 'global' && g4SaveCalls.length === 0)
  seedHost.unmount()
})()
globalThis.fetch = g4MemPrevFetch

// --- v18 Distribution: legacy preflight/habit controls removed ----------------
await (async function () {
  const calls = []
  const host = mountManual(T.GroupDistributionDrawerInner, {
    t: t, open: true, group: gGroup, onClose: function () {},
    onSave: function (payload) { calls.push(payload); return Promise.resolve(Object.assign({}, gGroup, payload, { members: payload.members || gGroup.members })) },
  })
  host.flush()
  const text = treeText(host.output)
  check2('v18 Distribution drawer: no 开工前确认 / 交流习惯 / 预检执行者 controls', text.indexOf('开工前先确认') === -1 && text.indexOf('交流习惯反馈') === -1 && text.indexOf('开工前确认执行者') === -1)
  findEls(host.output, function (el) { return el.type === 'button' && textOf(el) === '保存分工' })[0].props.onClick()
  await settle(0); host.flush()
  const payload = calls[calls.length - 1] || {}
  check2('v18 Distribution save payload omits legacy clarify/preflight/habit fields; authorized fields remain', !Object.prototype.hasOwnProperty.call(payload, 'clarifyBeforeStart') && !Object.prototype.hasOwnProperty.call(payload, 'preflightExecutor') && !Object.prototype.hasOwnProperty.call(payload, 'habitFeedback') && payload.group_id === gGroup.id && payload.autoCall === true && payload.synthesis === true && Array.isArray(payload.members) && payload.members.length === 2 && !Object.prototype.hasOwnProperty.call(payload, 'hubSessionId') && !Object.prototype.hasOwnProperty.call(payload, 'cwd') && !Object.prototype.hasOwnProperty.call(payload, 'name'))
  host.unmount()
})()

// --- v18 memory drawer: pinned hint + Skill 3-line template -------------------
await (async function () {
  const prevFetch = globalThis.fetch
  globalThis.fetch = function () { return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve({ ok: true, memories: [] }) } }) }
  const host = mountManual(T.GroupMemoryDrawerInner, {
    t: t, open: true, groupId: gGroup.id, group: gGroup, seed: { __key: 'v18-seed', title: '记住测试', content: '内容', kind: 'note', scope: 'group:g-abc123' },
    onClose: function () {}, onSaveMemory: function () { return Promise.resolve({}) }, onDeleteMemory: function () { return Promise.resolve({}) }, onChanged: function () {},
  })
  await settle(0); host.flush(); await settle(0); host.flush()
  const tplBtn = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-memory-skill-template') !== -1 })
  check2('v18 memory editor: pinned hint + Skill template button present in remember popup', !!tplBtn && treeText(host.output).indexOf('置顶（常驻生效）') >= 0 && treeText(host.output).indexOf('置顶的全局记忆每轮都会带入提示词') >= 0 && treeText(host.output).indexOf('不要贴入整篇 SKILL.md') >= 0)
  if (tplBtn) tplBtn.props.onClick()
  host.flush()
  const kind = findOne(host.output, function (el) { return el.type === 'select' && Array.isArray(el.props.children) && el.props.children.some(function (o) { return o && o.props && o.props.value === 'task' }) })
  const scope = findOne(host.output, function (el) { return el.type === 'select' && Array.isArray(el.props.children) && el.props.children.some(function (o) { return o && o.props && o.props.value === 'global' }) && !el.props.children.some(function (o) { return o && o.props && o.props.value === 'task' }) })
  const content = findOne(host.output, function (el) { return el.type === 'textarea' })
  const titleInput = findOne(host.output, function (el) { return el.type === 'input' && el.props.type === 'text' && el.props.maxLength === 120 })
  const pinBoxes = findEls(host.output, function (el) { return el.type === 'input' && el.props.type === 'checkbox' })
  const pinnedBox = pinBoxes[pinBoxes.length - 1]
  check2('v18 Skill template prefills scope=global kind=note pinned=true + 3-line skeleton + title', kind && kind.props.value === 'note' && scope && scope.props.value === 'global' && pinnedBox && pinnedBox.props.checked === true && content && content.props.value.indexOf('技能名：<name>') === 0 && content.props.value.indexOf('适用场景：<何时触发>') >= 0 && content.props.value.indexOf('入口路径：<SKILL.md 绝对或工作区路径>') >= 0 && titleInput && titleInput.props.value === '技能索引')
  host.unmount()
  globalThis.fetch = prevFetch
})()

// --- Unlimited member timeout (null) in the distribution drawer -------------
const g4DistGroup = Object.assign({}, gGroup, { memberTimeoutSec: 600, intranetKeywords: ['内网', '出差DS'] })
await (async function () {
  const saveCalls = []
  const baseGroup = Object.assign({}, g4DistGroup, { memberTimeoutSec: 120 })
  const byText = function (host, txt) { return findEls(host.output, function (el) { return el.type === 'button' && textOf(el) === txt })[0] }
  const unlimitedLabel = function (host) { return findEls(host.output, function (el) { return el.type === 'label' && textOf(el).indexOf('不限时间（不自动超时）') >= 0 })[0] }
  const unlimitedCheck = function (host) { const l = unlimitedLabel(host); return l ? findOne(l, function (el) { return el.type === 'input' && el.props.type === 'checkbox' }) : null }
  const timeoutInput = function (host) { return findOne(host.output, function (el) { return el.type === 'input' && el.props.type === 'number' }) }
  const mountDist = function (grp) {
    const calls = []
    const host = mountManual(T.GroupDistributionDrawerInner, {
      t: t, open: true, group: grp, onClose: function () {},
      onSave: function (payload) {
        calls.push(payload)
        if (payload && payload.resetDefaults) return Promise.resolve(Object.assign({}, grp, { memberTimeoutSec: null }))
        return Promise.resolve(Object.assign({}, grp, payload, { members: payload.members || grp.members }))
      },
    })
    host.flush()
    return { host: host, calls: calls }
  }
  const d1 = mountDist(baseGroup)
  check2('unlimited timeout: finite room shows unchecked 不限时间, numeric input enabled with 120 and hint present', !!unlimitedCheck(d1.host) && unlimitedCheck(d1.host).props.checked === false && timeoutInput(d1.host).props.value === '120' && timeoutInput(d1.host).props.disabled === false && treeText(d1.host.output).indexOf('开启后成员任务不会自动超时，可能长期占用本群队列') >= 0)
  byText(d1.host, '保存分工').props.onClick()
  await settle(0); d1.host.flush()
  check2('unlimited timeout: finite room saves numeric memberTimeoutSec (120)', d1.calls.length === 1 && d1.calls[0].memberTimeoutSec === 120)
  unlimitedCheck(d1.host).props.onChange({ target: { checked: true } })
  d1.host.flush()
  check2('unlimited timeout: checking 不限时间 disables and clears numeric input (placeholder 不限时)', unlimitedCheck(d1.host).props.checked === true && timeoutInput(d1.host).props.disabled === true && timeoutInput(d1.host).props.value === '' && timeoutInput(d1.host).props.placeholder === '不限时')
  byText(d1.host, '保存分工').props.onClick()
  await settle(0); d1.host.flush()
  check2('unlimited timeout: saving an unlimited room sends memberTimeoutSec: null', d1.calls.length === 2 && d1.calls[1].memberTimeoutSec === null)
  unlimitedCheck(d1.host).props.onChange({ target: { checked: false } })
  d1.host.flush()
  check2('unlimited timeout: unchecking re-enables numeric input with the finite default 600', unlimitedCheck(d1.host).props.checked === false && timeoutInput(d1.host).props.disabled === false && timeoutInput(d1.host).props.value === '600')
  timeoutInput(d1.host).props.onChange({ target: { value: '120' } })
  d1.host.flush()
  byText(d1.host, '保存分工').props.onClick()
  await settle(0); d1.host.flush()
  check2('unlimited timeout: switching back to finite saves 120 again', d1.calls.length === 3 && d1.calls[2].memberTimeoutSec === 120)
  d1.host.unmount()

  // Load an existing unlimited room (null) → checked, input disabled, reset keeps v21 unlimited default.
  const d2 = mountDist(Object.assign({}, g4DistGroup, { memberTimeoutSec: null }))
  check2('unlimited timeout: a room stored with null loads checked + disabled numeric input', unlimitedCheck(d2.host).props.checked === true && timeoutInput(d2.host).props.disabled === true && timeoutInput(d2.host).props.value === '')
  byText(d2.host, '保存分工').props.onClick()
  await settle(0); d2.host.flush()
  check2('unlimited timeout: saving an unchanged unlimited room keeps memberTimeoutSec: null', d2.calls.length === 1 && d2.calls[0].memberTimeoutSec === null)
  byText(d2.host, '恢复默认').props.onClick()
  await settle(0); d2.host.flush()
  check2('unlimited timeout: resetDefaults restores v21 unlimited default (null) and keeps 不限时间 checked', d2.calls.length === 2 && Object.keys(d2.calls[1]).sort().join(',') === 'group_id,resetDefaults' && unlimitedCheck(d2.host).props.checked === true && timeoutInput(d2.host).props.disabled === true && timeoutInput(d2.host).props.value === '')
  d2.host.unmount()
})()

// --- v18 Composer: direct send, no preflight, fillDraft ------------------------
await (async function () {
  const sent = []
  let rejectNext = false
  const h = gComposerHarness(gGroup, function (p) { sent.push(p); if (rejectNext) { const e = new Error('fail'); e.serverMessage = '发送受控失败'; return Promise.reject(e) } return Promise.resolve({ ok: true }) }, {})
  h.setText('直接发送，不走开工前确认')
  h.sendBtn().props.onClick()
  await g4After(h.host, 3)
  check2('v18 composer direct send: no preflight state, cleans payload without clarification/preflightId, clears draft on success', sent.length === 1 && sent[0].text === '直接发送，不走开工前确认' && sent[0].group_id === gGroup.id && sent[0].request_id.indexOf('req-') === 0 && !Object.prototype.hasOwnProperty.call(sent[0], 'clarification') && !Object.prototype.hasOwnProperty.call(sent[0], 'preflightId') && h.ta().props.value === '' && treeText(h.host.output).indexOf('开工前确认') === -1 && !h.byClass('ec-group-preflight-status'))
  // Error path keeps draft and shows controlled error.
  h.setText('失败保留草稿')
  rejectNext = true
  h.sendBtn().props.onClick()
  await g4After(h.host, 3)
  check2('v18 composer send failure: controlled error shown, draft retained, no legacy preflight retry/direct buttons', sent.length === 2 && h.ta().props.value === '失败保留草稿' && treeText(h.host.output).indexOf('发送受控失败') >= 0 && !h.byClass('ec-group-preflight-retry') && !h.byClass('ec-group-preflight-error'))
  h.host.unmount()
  // fillDraft prop from handoff card fills textarea with @mention + handoff text.
  const sent2 = []
  const host = mountManual(T.GroupComposer, {
    t: t, group: gGroup, toneMode: 'work', onSend: function (p) { sent2.push(p); return Promise.resolve({ ok: true }) },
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
  await gPageEnterGroup(g4Ph, 14)
  const g4Ws = gPws(g4Ph)
  check2('v18 page GroupWorkspace: no onPreflight/pendingPreflight props; clarifySessionId hidden from sidebar', !!g4Ws && typeof g4Ws.props.onPreflight !== 'function' && !g4Ws.props.pendingPreflight && g4Ws.props.group && g4Ws.props.group.clarifySessionId === 'clarify-session-xyz')
  const g4Rail = findOne(g4Ph.host.output, function (el) { return el.type === T.RoomModeBar })
  if (g4Rail) g4Rail.props.onMode('dm:deepseek')
  await vmDrain(g4Ph.host, 6)
  const g4Pane = findOne(g4Ph.host.output, function (el) { return el.type === T.SessionsPane && el.props.variant === 'inline' })
  const g4TreeRaw = g4Pane ? JSON.stringify(g4Pane.props.tree) : ''
  check2('task11/v18 private visible sessions filter BOTH hubSessionId and clarifySessionId; selection resets off clarify/hub', !!g4Pane && g4TreeRaw.indexOf('hub-session-xyz') === -1 && g4TreeRaw.indexOf('clarify-session-xyz') === -1 && g4Pane.props.selectedId && g4Pane.props.selectedId !== 'hub-session-xyz' && g4Pane.props.selectedId !== 'clarify-session-xyz' && g4TreeRaw.indexOf(g4Pane.props.selectedId) !== -1)
  g4Ph.unmount()
})()

// ===========================================================================
// task-13 (v4 G4.1 tone mode + group-scoped About-you visibility fix)
// ===========================================================================
expect('task13 groupToneModeOf defaults missing/unknown to work and preserves casual', T.groupToneModeOf({}) === 'work' && T.groupToneModeOf(null) === 'work' && T.groupToneModeOf({ toneMode: 'weird' }) === 'work' && T.groupToneModeOf({ toneMode: 'work' }) === 'work' && T.groupToneModeOf({ toneMode: 'casual' }) === 'casual')

// --- GroupWorkspace tone control -------------------------------------------
const gToneWorkGroup = Object.assign({}, gGroup, { toneMode: 'work', messages: gMessages })
const gToneMissingGroup = JSON.parse(JSON.stringify(gToneWorkGroup))
delete gToneMissingGroup.toneMode
const gToneTopBtn = function (host, label) { return findEls(host.output.props.topbar, function (el) { return el.type === 'button' && textOf(el) === label })[0] }
const gToneTopBtnByClass = function (host, cls) { return findEls(host.output.props.topbar, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.split(' ').indexOf(cls) !== -1 })[0] }
const gToneSegment = function (host) { return findEls(host.output.props.topbar, function (el) { return el.props && el.props.role === 'group' && typeof el.props.className === 'string' && el.props.className.split(' ').indexOf('ec-group-tone') !== -1 })[0] }
const gToneBody = function (host) { return host.output.props.children }
const gToneBoundaryCount = function (host) { return findEls(host.output.props.children, function (el) { return el.type === T.EcErrorBoundary }).length }
const gToneBodyText = function (host) { return treeText(host.output.props.children) }
const gToneCaptureMissing = capture(h(T.GroupWorkspace, gWorkspaceProps({ group: gToneMissingGroup })))
const gToneMissingWorkBtn = findEls(gToneCaptureMissing.hosts, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-tone-btn') !== -1 && textOf(el) === '工作' })[0]
const gToneMissingCasualBtn = findEls(gToneCaptureMissing.hosts, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-tone-btn') !== -1 && textOf(el) === '闲聊' })[0]
check2('task13 tone control renders 工作/闲聊 segmented buttons with missing toneMode defaulting to work active', !!gToneMissingWorkBtn && !!gToneMissingCasualBtn && gToneMissingWorkBtn.props['aria-pressed'] === true && gToneMissingCasualBtn.props['aria-pressed'] === false && gToneCaptureMissing.text.indexOf('工作') >= 0 && gToneCaptureMissing.text.indexOf('闲聊') >= 0)

await (async function () {
  const calls = []
  let behavior = null
  const onUpdate = function (payload) { calls.push(payload); return behavior ? behavior(payload) : Promise.resolve({ ok: true, group: { toneMode: 'casual' } }) }
  const host = mountManual(T.GroupWorkspace, gWorkspaceProps({ group: gToneWorkGroup, onUpdateGroup: onUpdate }))
  await g4After(host, 2)
  const seg = gToneSegment(host)
  const workBtn = gToneTopBtn(host, '工作')
  const casualBtn = gToneTopBtn(host, '闲聊')
  check2('task13 tone control: role=group/aria-label/title hint; work active aria-pressed + active class; work/casual switch labels + aria names; no persona prompt leaked in UI', !!seg && seg.props.role === 'group' && seg.props['aria-label'] === '群聊语气模式' && seg.props.title === t('groupToneHint') && !!workBtn && !!casualBtn && workBtn.props['aria-pressed'] === true && casualBtn.props['aria-pressed'] === false && workBtn.props.className.indexOf('ec-group-tone-btn--active') !== -1 && casualBtn.props.className.indexOf('ec-group-tone-btn--active') === -1 && workBtn.props['aria-label'] === '切换到工作模式' && casualBtn.props['aria-label'] === '切换到闲聊模式' && workBtn.props.title.indexOf('工作模式：输出干净可直接交付') >= 0 && casualBtn.props.title.indexOf('闲聊模式：大肥鱼/哈基米轻松聊天') >= 0 && JSON.stringify(host.output).indexOf('systemPrompt') === -1 && JSON.stringify(host.output).indexOf('嘴硬心软') === -1)
  const boundariesBefore = gToneBoundaryCount(host)
  // Clicking active mode is a no-op.
  if (workBtn) workBtn.props.onClick()
  await g4After(host, 1)
  check2('task13 clicking currently active work mode does not call update', calls.length === 0)
  // Start work -> casual with a deferred update.
  const def = g4Deferred()
  behavior = function () { return def.promise }
  if (casualBtn) casualBtn.props.onClick()
  await g4After(host, 2)
  check2('task13 clicking 闲聊 sends partial payload {group_id,toneMode:"casual"} ONLY, loading state visible (disabled buttons/spinner/aria-busy), old work stays active until response', calls.length === 1 && Object.keys(calls[0]).sort().join(',') === 'group_id,toneMode' && calls[0].group_id === gGroup.id && calls[0].toneMode === 'casual' && gToneTopBtn(host, '工作').props['aria-pressed'] === true && gToneTopBtn(host, '闲聊').props['aria-pressed'] === false && gToneTopBtn(host, '工作').props.disabled === true && gToneTopBtn(host, '闲聊').props.disabled === true && gToneSegment(host).props['aria-busy'] === true && gToneSegment(host).props['aria-label'] === '正在切换语气模式…' && findEls(host.output.props.topbar, function (el) { return el.type === T.Spinner }).length >= 1 && gToneBodyText(host).indexOf('已切换到') === -1)
  // Duplicate clicks while switching are ignored.
  if (gToneTopBtn(host, '闲聊')) gToneTopBtn(host, '闲聊').props.onClick()
  if (gToneTopBtn(host, '工作')) gToneTopBtn(host, '工作').props.onClick()
  await g4After(host, 1)
  check2('task13 duplicate clicks during tone switch send only one update request', calls.length === 1 && gToneBoundaryCount(host) === boundariesBefore)
  def.resolve({ ok: true, group: { toneMode: 'casual' } })
  await g4After(host, 3)
  check2('task13 tone switch success: casual active, work inactive, buttons re-enabled, success notice, messages/activeRun boundaries preserved', gToneTopBtn(host, '闲聊').props['aria-pressed'] === true && gToneTopBtn(host, '工作').props['aria-pressed'] === false && gToneTopBtn(host, '闲聊').props.disabled === false && gToneSegment(host).props['aria-busy'] === false && gToneBodyText(host).indexOf('已切换到闲聊模式，仅对之后的任务生效。') >= 0 && gToneBoundaryCount(host) === boundariesBefore && host.props.group.messages === gMessages)
  // A stale old snapshot (work) must not visually roll the successful override back.
  host.update(Object.assign({}, host.props, { group: Object.assign({}, gToneWorkGroup, { toneMode: 'work' }) }))
  host.flush()
  check2('task13 stale old snapshot after success does not roll active mode back (override wins until fresh snapshot)', gToneTopBtn(host, '闲聊').props['aria-pressed'] === true && gToneTopBtn(host, '工作').props['aria-pressed'] === false)
  // Fresh snapshot matching target clears the bridge and stays casual.
  host.update(Object.assign({}, host.props, { group: Object.assign({}, gToneWorkGroup, { toneMode: 'casual' }) }))
  await g4After(host, 2)
  check2('task13 fresh snapshot casual keeps casual active after override sync', gToneTopBtn(host, '闲聊').props['aria-pressed'] === true && gToneTopBtn(host, '工作').props['aria-pressed'] === false)
  // Switch back to work and verify notice/payload.
  const def2 = g4Deferred()
  behavior = function () { return def2.promise }
  if (gToneTopBtn(host, '工作')) gToneTopBtn(host, '工作').props.onClick()
  await g4After(host, 2)
  check2('task13 clicking 工作 sends ONLY {group_id,toneMode:"work"}', calls.length === 2 && Object.keys(calls[1]).sort().join(',') === 'group_id,toneMode' && calls[1].group_id === gGroup.id && calls[1].toneMode === 'work')
  def2.resolve({ ok: true, group: { toneMode: 'work' } })
  await g4After(host, 3)
  check2('task13 switch back to work succeeds with work active + work notice', gToneTopBtn(host, '工作').props['aria-pressed'] === true && gToneTopBtn(host, '闲聊').props['aria-pressed'] === false && gToneBodyText(host).indexOf('已切换到工作模式，仅对之后的任务生效。') >= 0)
  host.unmount()
})()

await (async function () {
  // Failure keeps old mode, releases loading, shows controlled error; dismiss works.
  const calls = []
  const failGroup = Object.assign({}, gToneWorkGroup, { toneMode: 'casual' })
  const host = mountManual(T.GroupWorkspace, gWorkspaceProps({ group: failGroup, onUpdateGroup: function (p) { calls.push(p); const e = new Error('fail'); e.serverMessage = '语气模式切换受控失败'; return Promise.reject(e) } }))
  await g4After(host, 2)
  check2('task13 failure setup: initial casual is active', gToneTopBtn(host, '闲聊').props['aria-pressed'] === true && gToneTopBtn(host, '工作').props['aria-pressed'] === false)
  const boundariesBefore = gToneBoundaryCount(host)
  gToneTopBtn(host, '工作').props.onClick()
  await g4After(host, 3)
  const errEl = findEls(gToneBody(host), function (el) { return el.props && el.props.role === 'alert' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-errorbar') !== -1 && textOf(el).indexOf('语气模式切换受控失败') >= 0 })[0]
  check2('task13 tone switch failure: old casual stays active, loading released, controlled error shown, no success notice/message loss', calls.length === 1 && gToneTopBtn(host, '闲聊').props['aria-pressed'] === true && gToneTopBtn(host, '工作').props['aria-pressed'] === false && gToneTopBtn(host, '工作').props.disabled === false && gToneSegment(host).props['aria-busy'] === false && !!errEl && gToneBodyText(host).indexOf('已切换到') === -1 && gToneBoundaryCount(host) === boundariesBefore)
  const dismiss = errEl ? findEls(errEl, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-link') !== -1 })[0] : null
  if (dismiss) dismiss.props.onClick()
  host.flush()
  check2('task13 tone failure error can be dismissed', !findEls(gToneBody(host), function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-errorbar') !== -1 && textOf(el).indexOf('语气模式切换受控失败') >= 0 }).length)
  host.unmount()
})()

await (async function () {
  // Group switch while tone switch is pending: stale response ignored.
  let calls = 0
  const def = g4Deferred()
  const host = mountManual(T.GroupWorkspace, gWorkspaceProps({ group: gToneWorkGroup, onUpdateGroup: function () { calls++; return def.promise } }))
  await g4After(host, 2)
  gToneTopBtn(host, '闲聊').props.onClick()
  await g4After(host, 2)
  const otherGroup = Object.assign({}, gToneWorkGroup, { id: 'g-tone-other', name: '另一个语气群', toneMode: 'work' })
  host.update(Object.assign({}, host.props, { group: otherGroup }))
  await g4After(host, 2)
  def.resolve({ ok: true, group: { toneMode: 'casual' } })
  await g4After(host, 3)
  check2('task13 group switch while switching ignores old response: new group stays work, no stale notice/spinner', calls === 1 && gToneTopBtn(host, '工作').props['aria-pressed'] === true && gToneTopBtn(host, '闲聊').props['aria-pressed'] === false && gToneTopBtn(host, '工作').props.disabled === false && gToneBodyText(host).indexOf('已切换到') === -1 && gToneSegment(host).props['aria-busy'] === false)
  host.unmount()
  // Unmount while pending: old response ignored and no state update/throw.
  let umCalls = 0
  const umDef = g4Deferred()
  const umHost = mountManual(T.GroupWorkspace, gWorkspaceProps({ group: gToneWorkGroup, onUpdateGroup: function () { umCalls++; return umDef.promise } }))
  await g4After(umHost, 2)
  gToneTopBtn(umHost, '闲聊').props.onClick()
  await g4After(umHost, 2)
  umHost.unmount()
  umDef.resolve({ ok: true, group: { toneMode: 'casual' } })
  await settle(0)
  check2('task13 unmount while tone switch pending ignores old response (no throw/state flip)', umCalls === 1 && gToneTopBtn(umHost, '工作').props['aria-pressed'] === true && gToneBodyText(umHost).indexOf('已切换到') === -1)
})()

await (async function () {
  // resetDefaults from distribution drawer must sync topbar to work, even before snapshot prop catches up.
  const resetGroup = Object.assign({}, gToneWorkGroup, { toneMode: 'casual' })
  const calls = []
  const host = mountManual(T.GroupWorkspace, gWorkspaceProps({ group: resetGroup, onUpdateGroup: function (payload) {
    calls.push(payload)
    if (payload && payload.resetDefaults) return Promise.resolve({ ok: true, group: Object.assign({}, gGroup, { toneMode: 'work', members: gGroup.members }) })
    return Promise.resolve({ ok: true, group: resetGroup })
  } }))
  await g4After(host, 2)
  check2('task13 reset-defaults sync setup: initial casual active', gToneTopBtn(host, '闲聊').props['aria-pressed'] === true && gToneTopBtn(host, '工作').props['aria-pressed'] === false)
  const distBtn = gToneTopBtnByClass(host, 'ec-group-dist-btn')
  if (distBtn) distBtn.props.onClick()
  await g4After(host, 2)
  const drawerEl = findOne(gToneBody(host), function (el) { return el.type === T.GroupDistributionDrawer })
  check2('task13 distribution drawer opens with its onSave wrapper', !!drawerEl && typeof drawerEl.props.onSave === 'function')
  if (drawerEl) await drawerEl.props.onSave({ group_id: gGroup.id, resetDefaults: true })
  await g4After(host, 3)
  check2('task13 resetDefaults response restores work in topbar immediately; reset payload unchanged (group_id+resetDefaults only)', calls.length === 1 && Object.keys(calls[0]).sort().join(',') === 'group_id,resetDefaults' && calls[0].resetDefaults === true && gToneTopBtn(host, '工作').props['aria-pressed'] === true && gToneTopBtn(host, '闲聊').props['aria-pressed'] === false)
  host.update(Object.assign({}, host.props, { group: Object.assign({}, resetGroup, { toneMode: 'work' }) }))
  await g4After(host, 2)
  check2('task13 after reset and fresh snapshot prop work stays active', gToneTopBtn(host, '工作').props['aria-pressed'] === true && gToneTopBtn(host, '闲聊').props['aria-pressed'] === false)
  host.unmount()
})()

// Composer short mode hint (no persona prompt).
const gToneCompWorkProps = { t: t, group: gToneWorkGroup, onSend: function () { return Promise.resolve({ ok: true }) }, onPreflight: function () { return Promise.resolve({ ok: true, needsClarification: false, questions: [], assumptions: [] }) } }
const gToneCompWork = capture(h(T.GroupComposer, gToneCompWorkProps))
const gToneCompCasual = capture(h(T.GroupComposer, Object.assign({}, gToneCompWorkProps, { group: Object.assign({}, gToneWorkGroup, { toneMode: 'casual' }) })))
const gToneCompMissing = capture(h(T.GroupComposer, Object.assign({}, gToneCompWorkProps, { group: gToneMissingGroup })))
check2('task13 Composer slim bar hides tone hints (tone stays in topbar); no persona prompt text, single-line preview remains', gToneCompWork.text.indexOf('当前：') === -1 && gToneCompCasual.text.indexOf('当前：') === -1 && gToneCompMissing.text.indexOf('当前：') === -1 && gToneCompWork.text.indexOf('本轮呼叫：') >= 0 && gToneCompCasual.text.indexOf('本轮呼叫：') >= 0 && gToneCompWork.text.indexOf('systemPrompt') === -1 && gToneCompCasual.text.indexOf('嘴硬心软') === -1)

// --- Page-level tone mode POST {group_id,toneMode} + snapshot refresh -------
await (async function () {
  const pageGroup = JSON.parse(JSON.stringify(gGroup))
  pageGroup.toneMode = 'work'
  pageGroup.clarifyBeforeStart = true
  const pm = gPageMock({ state: { groups: [Object.assign({}, gSummary, { toneMode: 'work' })], details: { 'g-abc123': pageGroup } } })
  pm.state.update = function (body) {
    if (body && (body.toneMode === 'work' || body.toneMode === 'casual')) {
      if (Object.keys(body).sort().join(',') !== 'anchor_session_id,group_id,title,toneMode') return vmJsonResponse(400, { ok: false, error: 'BAD_TEST_PAYLOAD', message: 'bad payload' })
      const gid = body.group_id
      if (!pm.state.details[gid]) pm.state.details[gid] = Object.assign({}, pm.state.details['g-abc123'], { id: gid })
      pm.state.details[gid].toneMode = body.toneMode
      pm.state.groups[0].toneMode = body.toneMode
      return vmJsonResponse(200, { ok: true, group: Object.assign({}, pm.state.details[gid], { toneMode: body.toneMode }) })
    }
    return vmJsonResponse(200, { ok: true, group: JSON.parse(JSON.stringify(pm.state.details['g-abc123'])) })
  }
  const ph = await mountPageHarness({ width: 1200, employee: 'deepseek', fetch: pm.fetch })
  await gPageEnterGroup(ph, 14)
  const ws = gPws(ph)
  const roomId = gRoomBar(ph) ? gRoomBar(ph).props.roomId : ''
  const snapBefore = pm.calls.filter(function (c) { return c.url.indexOf('/group/snapshot') !== -1 }).length
  if (ws) await ws.props.onUpdateGroup({ group_id: roomId, toneMode: 'casual' })
  await vmDrain(ph.host, 5)
  const updCall = pm.calls.filter(function (c) { return c.url.indexOf('/group/update') !== -1 })[0]
  const wsAfter = gPws(ph)
  check2('v8 page tone update: POST anchored tone update with JSON+DSH headers; snapshot reloaded; selected room toneMode updated', !!roomId && updCall && gIsPost(updCall) && Object.keys(updCall.body).sort().join(',') === 'anchor_session_id,group_id,title,toneMode' && !!updCall.body.anchor_session_id && updCall.body.group_id === roomId && updCall.body.toneMode === 'casual' && pm.calls.filter(function (c) { return c.url.indexOf('/group/snapshot') !== -1 }).length > snapBefore && !!wsAfter && wsAfter.props.group && wsAfter.props.group.toneMode === 'casual')
  if (wsAfter) await wsAfter.props.onUpdateGroup({ group_id: roomId, memberId: 'deepseek', level: 'high' })
  await vmDrain(ph.host, 5)
  const lockPost = pm.calls.find(c => c.url.endsWith('/group/effort-lock'))
  check2('manual lock uses anchored, authenticated POST for this room and member', !!lockPost && gIsPost(lockPost) &&
    lockPost.body.group_id === roomId && !!lockPost.body.anchor_session_id && lockPost.body.memberId === 'deepseek' && lockPost.body.level === 'high')
  ph.unmount()
})()

// --- Group-scoped About-you entries visible in 本群 (G4.1 fix) --------------
const g41PrevFetch = globalThis.fetch
const g41FetchCalls = []
const g41SaveCalls = []
const g41DeleteCalls = []
let g41Changed = 0
let g41NewSeq = 0
const g41MemList = [
  { id: 'g41-group-profile', scope: 'group:g-abc123', kind: 'profile', title: '本群画像推断', content: '本群里的关于你推断', tags: ['本群画像'], auto: true, pinned: false, confidence: 'inferred', source: { origin: 'preflight', groupId: 'g-abc123' }, createdAt: gIso, updatedAt: gIso },
  { id: 'g41-group-habit', scope: 'group:g-abc123', kind: 'habit', title: '本群习惯', content: '本群内习惯', tags: ['本群习惯'], auto: false, pinned: false, confidence: 'confirmed', source: { origin: 'manual', groupId: 'g-abc123' }, createdAt: gIso, updatedAt: gIso },
  { id: 'g41-group-rule', scope: 'group:g-abc123', kind: 'rule', title: '本群规则', content: '本群内规则', tags: ['本群规则'], auto: false, pinned: true, confidence: 'confirmed', source: { origin: 'manual', groupId: 'g-abc123' }, createdAt: gIso, updatedAt: gIso },
  { id: 'g41-group-fact', scope: 'group:g-abc123', kind: 'fact', title: '本群旧事实', content: '本群事实', tags: ['事实'], auto: false, pinned: false, source: { groupId: 'g-abc123' }, createdAt: gIso, updatedAt: gIso },
  { id: 'g41-global-profile', scope: 'global', kind: 'profile', title: '全局画像', content: '全局关于你', tags: ['全局'], auto: false, pinned: false, confidence: 'confirmed', source: { origin: 'manual' }, createdAt: gIso, updatedAt: gIso },
  { id: 'g41-global-pref', scope: 'global', kind: 'preference', title: '全局普通偏好', content: '全局普通', tags: ['偏好'], auto: false, pinned: false, source: { origin: 'manual' }, createdAt: gIso, updatedAt: gIso },
  { id: 'g41-other-profile', scope: 'group:g-other', kind: 'rule', title: '其他群画像', content: '其他群', tags: [], auto: false, pinned: false, confidence: 'confirmed', source: { origin: 'manual', groupId: 'g-other' }, createdAt: gIso, updatedAt: gIso },
]
globalThis.fetch = function (url, init) {
  g41FetchCalls.push({ url: String(url), init: init || {} })
  return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve({ ok: true, memories: JSON.parse(JSON.stringify(g41MemList)) }) } })
}
const g41Mount = function () {
  return mountManual(T.GroupMemoryDrawerInner, {
    t: t, open: true, groupId: gGroup.id, group: gGroup, seed: null, onClose: function () {},
    onSaveMemory: function (payload) {
      g41SaveCalls.push(payload)
      if (payload.id && Object.keys(payload).length === 2 && payload.confidence === 'confirmed') {
        const it = g41MemList.find(function (m) { return m.id === payload.id })
        if (it) it.confidence = 'confirmed'
        return Promise.resolve({ ok: true, memory: it || payload })
      }
      if (payload.id) {
        const it = g41MemList.find(function (m) { return m.id === payload.id })
        if (it) Object.assign(it, payload)
        return Promise.resolve({ ok: true, memory: it || payload })
      }
      const created = Object.assign({ id: 'g41-new-' + (++g41NewSeq), confidence: 'confirmed', auto: false, pinned: false }, payload)
      g41MemList.push(created)
      return Promise.resolve({ ok: true, memory: created })
    },
    onDeleteMemory: function (id) {
      g41DeleteCalls.push(id)
      const idx = g41MemList.findIndex(function (m) { return m.id === id })
      if (idx >= 0) g41MemList.splice(idx, 1)
      return Promise.resolve({ ok: true, deleted: true })
    },
    onChanged: function () { g41Changed++ },
  })
}
await (async function () {
  const host = g41Mount()
  host.flush(); await settle(0); host.flush()
  const cards = function () { return findEls(host.output, function (el) { return typeof el.props.className === 'string' && el.props.className.split(' ').indexOf('ec-group-memory-card') !== -1 }) }
  const tabByText = function (txt) { return findEls(host.output, function (el) { return el.type === 'button' && el.props.role === 'tab' && textOf(el) === txt })[0] }
  const btnIn = function (cardPred, txt) { const card = cards().filter(cardPred)[0]; return card ? findEls(card, function (el) { return el.type === 'button' && textOf(el) === txt })[0] : null }
  const optionValues = function (sel) { return [].concat(sel.props.children || []).filter(Boolean).map(function (o) { return o.props && o.props.value }) }
  const selects = function () { return findEls(host.output, function (el) { return el.type === 'select' }) }
  const kindSelect = function () { return selects().filter(function (s) { return optionValues(s).indexOf('task') !== -1 })[0] }
  const scopeSelect = function () { return selects().filter(function (s) { return optionValues(s).indexOf('global') !== -1 && optionValues(s).indexOf('task') === -1 })[0] }
  const titleInput = function () { return findEls(host.output, function (el) { return el.type === 'input' && el.props.type === 'text' && el.props.maxLength === 120 })[0] }
  const contentInput = function () { return findEls(host.output, function (el) { return el.type === 'textarea' })[0] }
  const tagsInput = function () { return findEls(host.output, function (el) { return el.type === 'input' && el.props.type === 'text' && typeof el.props.placeholder === 'string' && el.props.placeholder.indexOf('10') >= 0 })[0] }
  const saveBtn = function () { return findEls(host.output, function (el) { return el.type === 'button' && textOf(el) === '保存' })[0] }
  const searchInput = findOne(host.output, function (el) { return el.type === 'input' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-memory-search') !== -1 })
  check2('task13 本群 Tab now shows ALL current-group kinds including group-scoped profile/habit/rule; excludes global/other-group entries', cards().length === 4 && cards().some(function (c) { return textOf(c).indexOf('本群画像推断') >= 0 }) && cards().some(function (c) { return textOf(c).indexOf('本群习惯') >= 0 }) && cards().some(function (c) { return textOf(c).indexOf('本群规则') >= 0 }) && cards().some(function (c) { return textOf(c).indexOf('本群旧事实') >= 0 }) && treeText(host.output).indexOf('全局画像') === -1 && treeText(host.output).indexOf('全局普通偏好') === -1 && treeText(host.output).indexOf('其他群画像') === -1)
  const groupProfileCard = cards().filter(function (c) { return textOf(c).indexOf('本群画像推断') >= 0 })[0]
  check2('task13 group-scoped inferred About-you card shows inferred badge + 确认 button + source origin in 本群 Tab', !!groupProfileCard && textOf(groupProfileCard).indexOf('待确认（推断）') >= 0 && textOf(groupProfileCard).indexOf('已确认') === -1 && textOf(groupProfileCard).indexOf('来源：历史推断') >= 0 && !!findEls(groupProfileCard, function (el) { return el.type === 'button' && textOf(el) === '确认' })[0])
  const confirmBtn = btnIn(function (c) { return textOf(c).indexOf('本群画像推断') >= 0 }, '确认')
  if (confirmBtn) confirmBtn.props.onClick()
  await g4After(host, 3)
  const g41Confirm = g41SaveCalls[g41SaveCalls.length - 1] || {}
  check2('task13 group-scoped inferred Confirm sends ONLY {id,confidence:"confirmed"} and refreshes list/changed; badge flips in 本群', Object.keys(g41Confirm).sort().join(',') === 'confidence,id' && g41Confirm.id === 'g41-group-profile' && g41Confirm.confidence === 'confirmed' && g41Changed >= 1 && g41FetchCalls.length >= 2 && treeText(host.output).indexOf('已确认这条关于你。') >= 0 && (function () { const card = cards().filter(function (c) { return textOf(c).indexOf('本群画像推断') >= 0 })[0]; return card && textOf(card).indexOf('已确认') >= 0 && textOf(card).indexOf('待确认（推断）') === -1 && !findEls(card, function (el) { return el.type === 'button' && textOf(el) === '确认' }).length })())
  // Mutually exclusive tabs: global only normal global; About you only global profile kinds.
  tabByText('全局').props.onClick(); host.flush()
  check2('task13 全局 Tab shows only global non-About-you memory (excludes global profile + group-scoped entries)', cards().length === 1 && textOf(cards()[0]).indexOf('全局普通偏好') >= 0 && treeText(host.output).indexOf('全局画像') === -1 && treeText(host.output).indexOf('本群画像推断') === -1)
  tabByText('关于你').props.onClick(); host.flush()
  check2('task13 关于你 Tab shows only global profile/habit/rule (excludes group-scoped profile/habit/rule; no duplicate)', cards().length === 1 && textOf(cards()[0]).indexOf('全局画像') >= 0 && treeText(host.output).indexOf('本群画像推断') === -1 && treeText(host.output).indexOf('本群习惯') === -1 && treeText(host.output).indexOf('本群规则') === -1 && treeText(host.output).indexOf('本群旧事实') === -1)
  tabByText('本群').props.onClick(); host.flush()
  // Search works in 本群 for group-scoped rule.
  searchInput.props.onChange({ target: { value: '本群规则' } }); host.flush()
  check2('task13 本群 search still works with group-scoped profiles included', cards().length === 1 && textOf(cards()[0]).indexOf('本群规则') >= 0)
  searchInput.props.onChange({ target: { value: '' } }); host.flush()
  // Edit group-scoped rule; payload keeps group scope and omits confidence (stays confirmed).
  const editRule = btnIn(function (c) { return textOf(c).indexOf('本群规则') >= 0 }, '编辑')
  if (editRule) editRule.props.onClick()
  host.flush()
  contentInput().props.onChange({ target: { value: '编辑后的本群规则' } }); host.flush()
  const beforeEditSave = g41SaveCalls.length
  saveBtn().props.onClick(); await g4After(host, 3)
  const g41EditPayload = g41SaveCalls[beforeEditSave] || {}
  check2('task13 editing group-scoped rule sends id+group_id+scope group+kind rule/content, no confidence; stays in 本群', g41EditPayload.id === 'g41-group-rule' && g41EditPayload.group_id === gGroup.id && g41EditPayload.scope === 'group:g-abc123' && g41EditPayload.kind === 'rule' && g41EditPayload.content === '编辑后的本群规则' && !Object.prototype.hasOwnProperty.call(g41EditPayload, 'confidence') && findEls(host.output, function (el) { return el.type === T.CollapsibleText && el.props.text === '编辑后的本群规则' }).length === 1 && treeText(host.output).indexOf('记忆已保存。') >= 0)
  // Pin group-scoped habit (full original fields + flipped pinned, no confidence).
  const pinHabit = btnIn(function (c) { return textOf(c).indexOf('本群习惯') >= 0 }, '置顶')
  if (pinHabit) pinHabit.props.onClick()
  await g4After(host, 3)
  const g41Pin = g41SaveCalls[g41SaveCalls.length - 1] || {}
  check2('task13 pinning group-scoped habit sends full fields + pinned flipped; card remains in 本群', g41Pin.id === 'g41-group-habit' && g41Pin.scope === 'group:g-abc123' && g41Pin.kind === 'habit' && g41Pin.title === '本群习惯' && g41Pin.content === '本群内习惯' && g41Pin.tags.join(',') === '本群习惯' && g41Pin.pinned === true && !Object.prototype.hasOwnProperty.call(g41Pin, 'confidence') && treeText(host.output).indexOf('已置顶。') >= 0 && cards().some(function (c) { return textOf(c).indexOf('本群习惯') >= 0 }))
  // Delete a group-scoped entry.
  const delFact = btnIn(function (c) { return textOf(c).indexOf('本群旧事实') >= 0 }, '删除')
  if (delFact) delFact.props.onClick()
  await g4After(host, 3)
  check2('task13 deleting group-scoped entry removes it from 本群 after refresh', g41DeleteCalls.indexOf('g41-group-fact') >= 0 && treeText(host.output).indexOf('本群旧事实') === -1 && cards().length === 3)
  // New with About-you kind: auto global, manually switch back to this group, save -> appears in 本群 only.
  const newBtn = findEls(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-memory-new') !== -1 })[0]
  newBtn.props.onClick(); host.flush()
  kindSelect().props.onChange({ target: { value: 'rule' } }); host.flush()
  check2('task13 new editor: choosing rule auto-switches scope global', kindSelect().props.value === 'rule' && scopeSelect().props.value === 'global')
  scopeSelect().props.onChange({ target: { value: 'group:g-abc123' } }); host.flush()
  titleInput().props.onChange({ target: { value: '本群新增规则' } }); host.flush()
  contentInput().props.onChange({ target: { value: '保存到当前群的新规则' } }); host.flush()
  tagsInput().props.onChange({ target: { value: '本群规则' } }); host.flush()
  const beforeNewSave = g41SaveCalls.length
  saveBtn().props.onClick(); await g4After(host, 4)
  const g41New = g41SaveCalls[beforeNewSave] || {}
  check2('task13 new group-scoped About-you entry saves scope group/kind rule/confidence confirmed and appears in 本群 after refresh', !Object.prototype.hasOwnProperty.call(g41New, 'id') && g41New.group_id === gGroup.id && g41New.scope === 'group:g-abc123' && g41New.kind === 'rule' && g41New.title === '本群新增规则' && g41New.confidence === 'confirmed' && cards().length === 4 && cards().some(function (c) { return textOf(c).indexOf('本群新增规则') >= 0 }))
  tabByText('关于你').props.onClick(); host.flush()
  check2('task13 newly saved group-scoped rule does not appear in 关于你 Tab (only global entries there)', cards().length === 1 && textOf(cards()[0]).indexOf('全局画像') >= 0 && treeText(host.output).indexOf('本群新增规则') === -1)
  tabByText('全局').props.onClick(); host.flush()
  check2('task13 newly saved group-scoped rule does not appear in 全局 Tab', cards().length === 1 && textOf(cards()[0]).indexOf('全局普通偏好') >= 0 && treeText(host.output).indexOf('本群新增规则') === -1)
  host.unmount()
})()
globalThis.fetch = g41PrevFetch

// ===========================================================================
// task-15 (v4 G4.2 auto effort policy: preview, run/member badges, drawer)
// ===========================================================================
const g42GroupOn = Object.assign({}, gGroup, { autoEffort: true, synthesis: true })
const g42GroupOff = Object.assign({}, g42GroupOn, { autoEffort: false })
expect('task15 effort preview normal/low defaults, quoted literal exclusion, quote styles and length threshold (whitespace-insensitive)', (function () {
  const r0 = T.groupEffortPreview(g42GroupOn, '')
  const rShort = T.groupEffortPreview(g42GroupOn, '只回复「档位 low 测试 OK」，不要调用工具')
  const stripped = T.groupEffortStripQuoted('只回复「测试」、『迁移』、“架构”、"debug"、\'refactor\' OK')
  const rQuotes = T.groupEffortPreview(g42GroupOn, '只回复「测试」、『迁移』、“架构”、"debug"、\'refactor\' OK')
  const rLong = T.groupEffortPreview(g42GroupOn, '     ' + '甲'.repeat(180) + '   ')
  const r179 = T.groupEffortPreview(g42GroupOn, '甲'.repeat(179))
  const rQuotedLength = T.groupEffortPreview(g42GroupOn, '「测试」' + '甲'.repeat(176))
  return r0.autoEffort === true && r0.level === 'low' && r0.reasons.length === 0 && r0.plan.deepseek === 'low' && r0.plan.gemini === 'medium' && r0.plan.synthesis === 'high' && r0.plan.intranet === 'uncontrolled' && r0.members.length === 1 && r0.members[0].id === 'deepseek' && r0.members[0].effort === 'low'
    && rShort.level === 'low' && rShort.reasons.length === 0 && T.groupEffortKeywordHits(stripped.toLowerCase()).length === 0 && rQuotes.level === 'low'
    && rLong.level === 'high' && rLong.reasonDetails.some(function (d) { return d.type === 'long' && d.chars === 180 }) && r179.level === 'low' && rQuotedLength.level === 'high' && T.groupEffortKeywordHits(T.groupEffortStripQuoted('「测试」').toLowerCase()).length === 0
})())
expect('task15 effort preview: every complex keyword triggers high (case-insensitive English) and non-complex words do not', (function () {
  const all = T.GROUP_EFFORT_COMPLEX_KEYWORDS.every(function (kw) {
    return T.groupEffortPreview(g42GroupOn, '请 ' + kw.toUpperCase() + ' 一下', { called: ['deepseek'] }).level === 'high'
  })
  const bare = T.groupEffortPreview(g42GroupOn, '帮我做一个方案，给点建议，帮我整理一下，列个清单，code design plan help scheme', { called: ['deepseek'] })
  return T.GROUP_EFFORT_COMPLEX_KEYWORDS.length >= 40 && all && bare.level === 'low' && bare.reasons.length === 0
})())
expect('task15 effort preview complex example + multi-member/synthesis + manual override called count + autoEffort=false null plans/uncontrolled intranet', (function () {
  const rComplex = T.groupEffortPreview(g42GroupOn, '请分析并详细设计一个多步迁移方案：先给 3 条要点，不要调用工具、不改文件', { override: { members: ['deepseek', 'gemini'], deepseekChannel: 'local' } })
  const g42GroupPlain = Object.assign({}, g42GroupOn, { synthesis: false })
  const rTwo = T.groupEffortPreview(g42GroupPlain, '你好', { called: ['deepseek', 'gemini'] })
  const rTwoSynth = T.groupEffortPreview(g42GroupOn, '你好', { called: ['deepseek', 'gemini'] })
  const rSynth = T.groupEffortPreview(g42GroupOn, '你好', { called: ['deepseek'], synthesisExpected: true })
  const rOverrideOne = T.groupEffortPreview(g42GroupOn, '@all 你好', { override: { members: ['deepseek'], deepseekChannel: 'local' } })
  const rOverrideTwo = T.groupEffortPreview(g42GroupPlain, '@all 你好', { override: { members: ['deepseek', 'gemini'], deepseekChannel: 'local' } })
  const rOff = T.groupEffortPreview(g42GroupOff, '请详细设计一个迁移方案', { called: ['deepseek', 'gemini'] })
  const rOffIntra = T.groupEffortPreview(g42GroupOff, '@出差DS 帮我看看')
  const rIntra = T.groupEffortPreview(g42GroupOn, '@出差DS 帮我看看')
  const rIntraHigh = T.groupEffortPreview(g42GroupOn, '@出差DS 详细设计迁移')
  const rOffJson = JSON.stringify(rOff) + JSON.stringify(rOffIntra) + JSON.stringify(rIntra) + JSON.stringify(rIntraHigh) + JSON.stringify(rComplex)
  return rComplex.level === 'high' && rComplex.deepseek === 'high' && rComplex.gemini === 'high' && rComplex.reasons.join('|').indexOf('详细设计') >= 0 && rComplex.reasons.join('|').indexOf('多步') >= 0 && rComplex.reasons.join('|').indexOf('迁移') >= 0 && rComplex.members.some(function (m) { return m.id === 'gemini' && m.effort === 'high' })
    && rTwo.level === 'low' && rTwo.synthesisExpected === false && rTwo.reasons.length === 0 && rTwo.members.find(function (m) { return m.id === 'deepseek' }).effort === 'low' && rTwo.members.find(function (m) { return m.id === 'gemini' }).effort === 'medium'
    && rTwoSynth.level === 'high' && rTwoSynth.synthesisExpected === true && rTwoSynth.reasons.join('|').indexOf('预计多成员整合') >= 0 && rTwoSynth.members.every(function (m) { return m.effort === 'high' })
    && rSynth.level === 'high' && rSynth.reasonDetails.some(function (d) { return d.type === 'synthesis' })
    && rOverrideOne.level === 'low' && rOverrideOne.called.join(',') === 'deepseek' && rOverrideOne.members.length === 1
    && rOverrideTwo.level === 'low' && rOverrideTwo.called.join(',') === 'deepseek,gemini' && rOverrideTwo.members.length === 2 && rOverrideTwo.members.find(function (m) { return m.id === 'deepseek' }).effort === 'low' && rOverrideTwo.members.find(function (m) { return m.id === 'gemini' }).effort === 'medium'
    && rOff.autoEffort === false && rOff.level === 'high' && rOff.deepseek === null && rOff.gemini === null && rOff.synthesis === null && rOff.intranet === 'uncontrolled' && rOff.members.every(function (m) { return m.effort === '' })
    && rOffIntra.autoEffort === false && rOffIntra.members.find(function (m) { return m.id === 'deepseek' }).effort === 'uncontrolled'
    && rIntra.plan.deepseek === 'low' && rIntra.plan.intranet === 'uncontrolled' && rIntra.members.find(function (m) { return m.id === 'deepseek' }).effort === 'uncontrolled'
    && rIntraHigh.plan.deepseek === 'high' && rIntraHigh.members.find(function (m) { return m.id === 'deepseek' }).effort === 'uncontrolled' && rOffJson.indexOf('max') === -1 && rOffJson.indexOf('xhigh') === -1
})())
expect('task15 effort helpers: member/synthesis badges, inherit/uncontrolled, plan summary and preview headline, no max/xhigh token ever', (function () {
  const planHigh = { autoEffort: true, level: 'high', reasons: ['关键词：迁移'], deepseek: 'high', gemini: 'high', synthesis: 'high', intranet: 'uncontrolled' }
  const planLow = { autoEffort: true, level: 'low', reasons: [], deepseek: 'low', gemini: 'medium', synthesis: 'high', intranet: 'uncontrolled' }
  const planOff = { autoEffort: false, level: 'high', reasons: ['关键词：迁移'], deepseek: null, gemini: null, synthesis: null, intranet: 'uncontrolled' }
  const dsMeta = { id: 'deepseek', provider: 'deepseek', displayName: 'DeepSeek' }
  const gmMeta = { id: 'gemini', provider: 'gemini', displayName: 'Gemini' }
  const highHeadline = T.groupEffortPreviewHeadline(t, T.groupEffortPreview(g42GroupOn, '详细设计迁移', { called: ['deepseek'] }))
  const offPreview = T.groupEffortPreview(g42GroupOff, '详细设计迁移', { called: ['deepseek', 'gemini'] })
  return T.groupEffortForMember({ memberId: 'deepseek', channel: 'local', effort: 'low' }, dsMeta, planHigh) === 'low' && T.groupEffortForMember({ memberId: 'deepseek', channel: 'local' }, dsMeta, planLow) === 'low' && T.groupEffortForMember({ memberId: 'gemini', channel: 'agy' }, gmMeta, planLow) === 'medium' && T.groupEffortForMember({ memberId: 'gemini', channel: 'agy' }, gmMeta, planHigh) === 'high' && T.groupEffortForMember({ memberId: 'deepseek', channel: 'intranet', effort: 'high' }, dsMeta, planHigh) === 'uncontrolled' && T.groupEffortForMember({ memberId: 'deepseek', channel: 'local', effort: 'low' }, dsMeta, planOff) === 'inherit' && T.groupEffortForMember({ memberId: 'deepseek', channel: 'local' }, dsMeta, null) === '' && T.groupEffortForMember({ memberId: 'gemini', channel: 'agy', effort: 'xhigh' }, gmMeta, planHigh) === 'high'
    && T.groupEffortForMember({ memberId: 'deepseek', channel: 'intranet' }, dsMeta, planOff) === 'uncontrolled' && T.groupEffortSynthesisValue({ effort: 'high' }, planHigh) === 'high' && T.groupEffortSynthesisValue(null, planHigh) === 'high' && T.groupEffortSynthesisValue({ effort: 'high' }, planOff) === 'inherit' && T.groupEffortSynthesisValue(null, null) === ''
    && T.groupEffortMemberBadgeText(t, 'DeepSeek', 'local', 'low') === 'DeepSeek · low' && T.groupEffortMemberBadgeText(t, 'Gemini', 'agy', 'medium') === 'Gemini · medium' && T.groupEffortMemberBadgeText(t, 'DeepSeek', 'intranet', 'uncontrolled') === 'DeepSeek · 内网默认（不控档位）' && T.groupEffortMemberBadgeText(t, 'DeepSeek', 'local', 'inherit') === 'DeepSeek · 沿用默认' && T.groupEffortSynthesisBadgeText(t, 'high') === '整合 · high' && T.groupEffortSynthesisBadgeText(t, 'inherit') === '整合 · 沿用默认'
    && T.groupEffortPlanText(t, planLow) === '档位：普通（DeepSeek low / Gemini medium）' && T.groupEffortPlanText(t, planHigh) === '档位：复杂（DeepSeek high / Gemini high）' && T.groupEffortPlanText(t, { ...planLow, codex: 'low' }, [{ provider: 'codex' }, { provider: 'deepseek', enabled: false }]) === '档位：普通（ChatGPT low）' && T.groupEffortPlanText(t, planOff) === '档位：自动已关闭（沿用默认）' && T.groupEffortPlanText(t, null) === ''
    && highHeadline === '预计档位：复杂' && T.groupEffortPreviewHeadline(t, offPreview) === '预计档位：自动档位已关闭，沿用通道默认' && [T.groupEffortMemberBadgeText(t, 'DeepSeek', 'local', 'low'), T.groupEffortMemberBadgeText(t, 'Gemini', 'agy', 'medium'), T.groupEffortSynthesisBadgeText(t, 'high')].every(function (s) { return s.indexOf('max') === -1 && s.indexOf('xhigh') === -1 })
})())

// --- Composer slim bar: effort preview row removed --------------------------
const g42EffText = function (h) { const el = h.byClass('ec-group-effort-preview'); return el ? treeText(el) : '' }
const g42Composer = gComposerHarness({...g42GroupOn,id:"effort-draft"}, function () { return Promise.resolve({ ok: true }) }, {})
check2('task15 Composer slim bar: no effort preview row; shows only who is called + controls', g42EffText(g42Composer) === '' && g42Composer.byClass('ec-group-effort-preview') === undefined && g42Composer.byClass('ec-group-preview') !== undefined && treeText(g42Composer.byClass('ec-group-preview')).indexOf('本轮呼叫：') >= 0 && g42Composer.chipTexts().length === 1 && g42Composer.chipTexts()[0].indexOf('DeepSeek') >= 0)
g42Composer.setText('请分析并详细设计一个多步迁移方案：先给 3 条要点，不要调用工具、不改文件')
g42Composer.host.flush()
check2('task15 Composer slim bar: complex keywords no longer render effort reasons/tags, and no @ still calls only default DeepSeek', g42EffText(g42Composer) === '' && g42Composer.chips().length === 1 && g42Composer.chipTexts()[0].indexOf('DeepSeek') >= 0 && g42EffText(g42Composer).indexOf('预计档位') === -1)
g42Composer.setText('@all 你好')
g42Composer.host.flush()
check2('task15 Composer slim bar: @all shows only both member chips; no effort numbers, no auto-整合 tag in composer', g42Composer.chips().length === 2 && g42Composer.chipTexts().join('|').indexOf('DeepSeek') >= 0 && g42Composer.chipTexts().join('|').indexOf('Gemini') >= 0 && g42EffText(g42Composer) === '' && treeText(g42Composer.host.output).indexOf('整合 · high') === -1)
g42Composer.host.unmount()
const g42ComposerManual = gComposerHarness({...g42GroupOn,id:"effort-draft"}, function () { return Promise.resolve({ ok: true }) }, {})
g42ComposerManual.setText('帮我看看')
g42ComposerManual.byClass('ec-group-ds-toggle').props.onClick()
g42ComposerManual.host.flush()
check2('task15 Composer slim bar: manual DeepSeek local->intranet toggle still shows intranet chip; no effort preview', g42EffText(g42ComposerManual) === '' && g42ComposerManual.chipTexts().length === 1 && g42ComposerManual.chipTexts()[0].indexOf('经出差 DS·内网') >= 0)
g42ComposerManual.host.unmount()
const g42ComposerOff = gComposerHarness(g42GroupOff, function () { return Promise.resolve({ ok: true }) }, {})
g42ComposerOff.setText('@all 请详细设计迁移')
g42ComposerOff.host.flush()
check2('task15 Composer slim bar autoEffort=false: same slim bar; no effort preview or channel-default tokens rendered', g42EffText(g42ComposerOff) === '' && g42ComposerOff.chips().length === 2 && treeText(g42ComposerOff.host.output).indexOf('预计档位') === -1 && treeText(g42ComposerOff.host.output).indexOf('沿用通道默认') === -1)
g42ComposerOff.host.unmount()

// --- On-demand "整合本轮" button (slim default synthesis OFF) ----------------
await (async function () {
  const calls = []; let reloads = 0
  const runBothDone = { id: 'r-int-1', text: '你好', status: 'done', callMode: 'mention', called: ['deepseek', 'gemini'], channels: { deepseek: 'local', gemini: 'agy' }, members: [
    { memberId: 'deepseek', channel: 'local', status: 'done', text: 'DeepSeek 成员回答' },
    { memberId: 'gemini', channel: 'agy', status: 'done', text: 'Gemini 成员回答' },
  ], synthesis: { status: 'none' }, injectedMemoryIds: [] }
  const grp = Object.assign({}, g42GroupOn, { synthesis: false })
  const host = mountManual(T.GroupRunCard, { t: t, group: grp, run: runBothDone, messages: [], codes: new Map(), claimErrors: new Map(), now: gNow, terminal: true, onOpenHub: function () {}, onLoadMemories: function () {}, onReload: function () { reloads++ }, onIntegrate: function (p) { calls.push(p); return Promise.resolve({ ok: true }) } })
  host.flush()
  const intBtn = findEls(host.output, function (el) { return el.type === 'button' && textOf(el) === '整合本轮' })[0]
  check2('slim run card: 整合本轮 button shown for a finished multi-member run; no auto DeepSeek·整合 card', !!intBtn && treeText(host.output).indexOf('整合中…') === -1 && treeText(host.output).indexOf('DeepSeek·整合') === -1)
  if (intBtn) intBtn.props.onClick()
  await settle(0); host.flush(); await settle(0); host.flush()
  check2('slim run card: clicking 整合本轮 calls onIntegrate with {group_id, run_id} and triggers a refresh', calls.length === 1 && calls[0].group_id === grp.id && calls[0].run_id === runBothDone.id && reloads >= 1)
  host.unmount()
  // Once synthesis exists (done), no button is offered.
  const doneRun = Object.assign({}, runBothDone, { synthesis: { status: 'done', text: '已整合', effort: 'high', effortApplied: true } })
  const host2 = mountManual(T.GroupRunCard, { t: t, group: grp, run: doneRun, messages: [], codes: new Map(), claimErrors: new Map(), now: gNow, terminal: true, onOpenHub: function () {}, onLoadMemories: function () {}, onReload: function () {}, onIntegrate: function () { calls.push('unexpected'); return Promise.resolve({ ok: true }) } })
  host2.flush()
  check2('slim run card: no 整合本轮 button once synthesis is done', !findEls(host2.output, function (el) { return el.type === 'button' && textOf(el) === '整合本轮' })[0] && treeText(host2.output).indexOf('DeepSeek·整合') >= 0)
  host2.unmount()
  // Full workspace: a finished multi-member run (status done, no activeRun) must stay reachable so the button is visible.
  const gIntGroup = Object.assign({}, grp, { messages: [], runs: [runBothDone], activeRun: null })
  const gIntWs = capture(h(T.GroupWorkspace, gWorkspaceProps({ group: gIntGroup, onIntegrate: function () { return Promise.resolve({ ok: true }) } })))
  const gIntCancelIdle = gIntWs.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-cancel-btn') !== -1 })[0]
  check2('slim workspace: finished multi-member run stays visible with 整合本轮; 取消本轮 disabled when idle', gIntWs.text.indexOf('整合本轮') >= 0 && gIntCancelIdle.props.disabled === true)
  const synthRunningRun = Object.assign({}, runBothDone, { synthesis: { status: 'running', effort: 'high', effortRequested: 'high', effortApplied: null } })
  const cancelCalls = []
  const gIntWsRun = capture(h(T.GroupWorkspace, gWorkspaceProps({ group: Object.assign({}, grp, { messages: [], runs: [synthRunningRun], activeRun: null }), onIntegrate: function () { return Promise.resolve({ ok: true }) }, onCancelGroup: function () { cancelCalls.push(1); return Promise.resolve({}) } })))
  const gIntCancelSynth = gIntWsRun.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-cancel-btn') !== -1 })[0]
  check2('slim workspace: 取消本轮 enabled while on-demand synthesis is running; no duplicate 整合本轮 button, synthesis card visible', !!gIntCancelSynth && gIntCancelSynth.props.disabled === false && !gIntWsRun.hosts.some(function (el) { return el.type === 'button' && textOf(el) === '整合本轮' }) && gIntWsRun.text.indexOf('生成中') >= 0)
  if (gIntCancelSynth) gIntCancelSynth.props.onClick()
  await settle(0)
  check2('slim workspace: clicking 取消本轮 during manual synthesis calls onCancelGroup', cancelCalls.length === 1)
})()

// --- Run summary / member & synthesis badges / warnings / old run ----------
const g42PlanHigh = { autoEffort: true, level: 'high', reasons: ['关键词：迁移', '多成员协作（受叫 2 人）'], deepseek: 'high', gemini: 'high', synthesis: 'high', intranet: 'uncontrolled' }
const g42PlanLow = { autoEffort: true, level: 'low', reasons: [], deepseek: 'low', gemini: 'medium', synthesis: 'high', intranet: 'uncontrolled' }
const g42PlanOff = { autoEffort: false, level: 'high', reasons: ['关键词：迁移'], deepseek: null, gemini: null, synthesis: null, intranet: 'uncontrolled' }
const g42RunCard = function (run, grp) { return capture(h(T.GroupRunCard, { t: t, group: grp || g42GroupOn, run: run, messages: [], codes: new Map(), claimErrors: new Map(), now: gNow, onOpenHub: function () {}, onLoadMemories: function () {}, onReload: function () {} })) }
const g42RunHigh = { id: 'r-g42-high', text: '详细设计迁移', status: 'running', callMode: 'auto', called: ['deepseek', 'gemini'], channels: { deepseek: 'local', gemini: 'agy' }, routeReason: ['详细设计迁移'], effortPlan: g42PlanHigh, members: [
  { memberId: 'deepseek', channel: 'local', status: 'running', effort: 'high', effortApplied: false, effortWarning: '本地档位未生效，继续默认（受控）' },
  { memberId: 'gemini', channel: 'agy', status: 'queued', effort: 'high', effortApplied: true },
], synthesis: { status: 'running', effort: 'high', effortApplied: true }, injectedMemoryIds: [] }
const g42CapHigh = g42RunCard(g42RunHigh)
check2('task15 run card: complex summary + reasons + DeepSeek high + Gemini high + 整合 high badges; effortApplied=false still shows badge but warns', g42CapHigh.text.indexOf('档位：复杂（DeepSeek high / Gemini high）') >= 0 && g42CapHigh.text.indexOf('复杂原因：关键词：迁移；多成员协作（受叫 2 人）') >= 0 && g42CapHigh.text.indexOf('DeepSeek · high') >= 0 && g42CapHigh.text.indexOf('Gemini · high') >= 0 && g42CapHigh.text.indexOf('整合 · high') >= 0 && g42CapHigh.text.indexOf('档位未生效，已按当前档位继续') >= 0 && g42CapHigh.hosts.some(function (el) { return el.props && el.props.title === '本地档位未生效，继续默认（受控）' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-effort-warning') !== -1 }))
const g42RunLow = { id: 'r-g42-low', text: '你好', status: 'running', callMode: 'fallback', called: ['deepseek'], channels: { deepseek: 'local' }, effortPlan: g42PlanLow, members: [{ memberId: 'deepseek', channel: 'local', status: 'running', effort: 'low', effortApplied: true }], synthesis: null, injectedMemoryIds: [] }
const g42CapLow = g42RunCard(g42RunLow)
check2('task15 run card normal/low: 档位：普通（DeepSeek low） + member DeepSeek low; no Gemini member badge invented', g42CapLow.text.indexOf('档位：普通（DeepSeek low）') >= 0 && g42CapLow.text.indexOf('DeepSeek · low') >= 0 && g42CapLow.text.indexOf('Gemini · medium') === -1 && g42CapLow.text.indexOf('整合 ·') === -1 && g42CapLow.text.indexOf('复杂原因') === -1)
const g42RunLowBoth = { id: 'r-g42-low2', text: '你好', status: 'done', callMode: 'auto', called: ['deepseek', 'gemini'], channels: { deepseek: 'local', gemini: 'agy' }, effortPlan: g42PlanLow, members: [
  { memberId: 'deepseek', channel: 'local', status: 'done', effort: 'low', effortApplied: true },
  { memberId: 'gemini', channel: 'agy', status: 'done', effort: 'medium', effortApplied: true },
], synthesis: { status: 'done', effort: 'high', effortApplied: true }, injectedMemoryIds: [] }
const g42CapLowBoth = g42RunCard(g42RunLowBoth)
check2('task15 run card normal with both members: 档位：普通（DeepSeek low / Gemini medium） + DeepSeek low + Gemini medium + 整合 high', g42CapLowBoth.text.indexOf('档位：普通（DeepSeek low / Gemini medium）') >= 0 && g42CapLowBoth.text.indexOf('DeepSeek · low') >= 0 && g42CapLowBoth.text.indexOf('Gemini · medium') >= 0 && g42CapLowBoth.text.indexOf('整合 · high') >= 0 && g42CapLowBoth.text.indexOf('复杂原因') === -1)
const g42RunNoOwnPlan = Object.assign({}, g42RunLow); delete g42RunNoOwnPlan.effortPlan
const g42GroupWithRunPlan = Object.assign({}, g42GroupOn, { runs: [g42RunLow] })
const g42CapRunFallback = g42RunCard(g42RunNoOwnPlan, g42GroupWithRunPlan)
check2('task15 run card falls back to group.runs same-id effortPlan when activeRun snapshot omits effortPlan', g42CapRunFallback.text.indexOf('档位：普通（DeepSeek low）') >= 0 && g42CapRunFallback.text.indexOf('DeepSeek · low') >= 0)
const g42RunIntra = { id: 'r-g42-intra', text: '@出差DS 详细设计', status: 'running', callMode: 'channel', called: ['deepseek'], channels: { deepseek: 'intranet' }, effortPlan: g42PlanHigh, members: [{ memberId: 'deepseek', channel: 'intranet', status: 'pending_approval', effort: 'uncontrolled', effortApplied: true }], synthesis: null, injectedMemoryIds: [] }
const g42CapIntra = g42RunCard(g42RunIntra)
check2('task15 run card intranet: DeepSeek 内网默认（不控档位）, never low/high for intranet member', g42CapIntra.text.indexOf('DeepSeek · 内网默认（不控档位）') >= 0 && g42CapIntra.text.indexOf('DeepSeek · high') === -1 && g42CapIntra.text.indexOf('DeepSeek · low') === -1)
const g42RunOff = { id: 'r-g42-off', text: '详细设计迁移', status: 'running', callMode: 'auto', called: ['deepseek', 'gemini'], channels: { deepseek: 'local', gemini: 'agy' }, effortPlan: g42PlanOff, members: [
  { memberId: 'deepseek', channel: 'local', status: 'running', effort: null, effortApplied: null },
  { memberId: 'gemini', channel: 'agy', status: 'running', effort: null, effortApplied: null },
], synthesis: { status: 'running', effort: null, effortApplied: null }, injectedMemoryIds: [] }
const g42CapOff = g42RunCard(g42RunOff)
check2('task15 run card autoEffort=false: summary 自动已关闭（沿用默认）; members/synthesis show 沿用默认, no low/medium/high actual tokens, no reasons line', g42CapOff.text.indexOf('档位：自动已关闭（沿用默认）') >= 0 && g42CapOff.text.indexOf('DeepSeek · 沿用默认') >= 0 && g42CapOff.text.indexOf('Gemini · 沿用默认') >= 0 && g42CapOff.text.indexOf('整合 · 沿用默认') >= 0 && g42CapOff.text.indexOf('DeepSeek · low') === -1 && g42CapOff.text.indexOf('DeepSeek · high') === -1 && g42CapOff.text.indexOf('Gemini · medium') === -1 && g42CapOff.text.indexOf('Gemini · high') === -1 && g42CapOff.text.indexOf('整合 · high') === -1 && g42CapOff.text.indexOf('复杂原因') === -1)
const g42RunWarnSynth = Object.assign({}, g42RunLow, { id: 'r-g42-warn', synthesis: { status: 'running', effort: 'high', effortApplied: false, effortWarning: '整合档位未生效，继续默认' }, members: [{ memberId: 'deepseek', channel: 'local', status: 'done', effort: 'low', effortApplied: true }] })
const g42CapWarnSynth = g42RunCard(g42RunWarnSynth)
check2('task15 run card synthesis effortWarning/effortApplied=false shows fixed controlled warning and title, not raw text in body', g42CapWarnSynth.text.indexOf('整合 · high') >= 0 && g42CapWarnSynth.text.indexOf('档位未生效，已按当前档位继续') >= 0 && g42CapWarnSynth.hosts.some(function (el) { return el.props && el.props.title === '整合档位未生效，继续默认' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-effort-warning') !== -1 }) && g42CapWarnSynth.text.indexOf('整合档位未生效，继续默认') === -1)
const g42OldRun = { id: 'r-g42-old', text: '旧任务', status: 'done', callMode: 'auto', called: ['deepseek'], channels: { deepseek: 'local' }, members: [{ memberId: 'deepseek', channel: 'local', status: 'done', text: '旧结果' }], synthesis: null, injectedMemoryIds: [] }
const g42CapOld = g42RunCard(g42OldRun)
check2('task15 old run without effortPlan: no effort summary/tag/warning rendered, still renders normal run/member', g42CapOld.text.indexOf('档位：') === -1 && !g42CapOld.hosts.some(function (el) { return typeof el.props.className === 'string' && (el.props.className.indexOf('ec-group-effort-tag') !== -1 || el.props.className.indexOf('ec-group-effort-warning') !== -1) }) && g42CapOld.text.indexOf('旧任务') === -1 && g42CapOld.text.indexOf('旧结果') >= 0 && g42CapOld.text.indexOf('DeepSeek') >= 0)

// --- Historical completed messages with run.effortPlan ---------------------
const g42HistOldRun = { id: 'r-hist-old', text: '旧历史任务', effortPlan: null, members: [{ memberId: 'deepseek', channel: 'local', status: 'done' }], synthesis: { status: 'done' } }
const g42HistHighRun = { id: 'r-hist-high', text: '详细设计迁移', effortPlan: g42PlanHigh, members: [
  { memberId: 'deepseek', channel: 'local', status: 'done', effort: 'high', effortApplied: false, effortWarning: '本地历史档位未生效' },
  { memberId: 'gemini', channel: 'agy', status: 'done', effort: 'high', effortApplied: true },
], synthesis: { status: 'done', effort: 'high', effortApplied: true } }
const g42HistOffRun = { id: 'r-hist-off', text: '关闭自动档位', effortPlan: g42PlanOff, members: [
  { memberId: 'deepseek', channel: 'local', status: 'done', effort: null, effortApplied: null },
  { memberId: 'gemini', channel: 'agy', status: 'done', effort: null, effortApplied: null },
], synthesis: { status: 'done', effort: null, effortApplied: null } }
const g42HistGroupOn = Object.assign({}, g42GroupOn, { runs: [g42HistHighRun, g42HistOffRun, g42HistOldRun] })
const g42HistGroupOff = Object.assign({}, g42GroupOff, { runs: [g42HistOffRun] })
const g42HistCapture = function (msg, grp) { return capture(h(T.GroupMessageItem, { t: t, msg: msg, group: grp || g42HistGroupOn, onRemember: function () {}, onReload: function () {} })) }
const g42HistTags = function (cap) { return findEls(cap.hosts, function (el) { return typeof el.props.className === 'string' && el.props.className.split(' ').indexOf('ec-group-effort-tag') !== -1 }).map(function (el) { return textOf(el) }) }
const g42HistDS = g42HistCapture({ id: 'hm-ds', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: '规划/架构/编码/整合', channel: 'local', text: '历史本地结果', runId: 'r-hist-high', status: 'done' })
const g42HistGem = g42HistCapture({ id: 'hm-gem', role: 'member', memberId: 'gemini', displayName: 'Gemini', roleName: '调研/设计/文案/长文档', channel: 'agy', text: '历史 Gemini 结果', runId: 'r-hist-high', status: 'done' })
const g42HistSynth = g42HistCapture({ id: 'hm-syn', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: 'DeepSeek·整合', channel: 'local', text: '历史整合结果', runId: 'r-hist-high', status: 'done' })
const g42HistIntra = g42HistCapture({ id: 'hm-intra', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: '规划/架构/编码/整合', channel: 'intranet', text: '历史内网结果', runId: 'r-hist-high', status: 'done' })
const g42HistOld = g42HistCapture({ id: 'hm-old', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: '规划/架构/编码/整合', channel: 'local', text: '旧历史结果', runId: 'r-hist-old', status: 'done' })
const g42HistOffDS = g42HistCapture({ id: 'hm-off-ds', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: '规划/架构/编码/整合', channel: 'local', text: '关闭时历史结果', runId: 'r-hist-off', status: 'done' }, g42HistGroupOff)
const g42HistOffSynth = g42HistCapture({ id: 'hm-off-syn', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: 'DeepSeek·整合', channel: 'local', text: '关闭时整合结果', runId: 'r-hist-off', status: 'done' }, g42HistGroupOff)
check2('task15 historical messages with run.effortPlan show effort tags: DeepSeek high, Gemini high, 整合 high; local warning shown on member message', g42HistTags(g42HistDS).join('|').indexOf('DeepSeek · high') >= 0 && g42HistTags(g42HistGem).join('|').indexOf('Gemini · high') >= 0 && g42HistTags(g42HistSynth).join('|').indexOf('整合 · high') >= 0 && g42HistDS.text.indexOf('档位未生效，已按当前档位继续') >= 0 && g42HistDS.hosts.some(function (el) { return el.props && el.props.title === '本地历史档位未生效' }))
check2('task15 historical intranet message shows 内网默认（不控档位）, never low/high; old run without effortPlan shows no effort tags/warnings', g42HistTags(g42HistIntra).join('|').indexOf('DeepSeek · 内网默认（不控档位）') >= 0 && g42HistTags(g42HistIntra).join('|').indexOf('high') === -1 && !g42HistIntra.text.includes('档位未生效，已按当前档位继续') && g42HistTags(g42HistOld).length === 0 && !g42HistOld.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-effort-') !== -1 }) && g42HistOld.text.indexOf('旧历史结果') >= 0)
check2('task15 historical messages autoEffort=false show 沿用默认 for member/synthesis, no low/medium/high tokens', g42HistTags(g42HistOffDS).join('|').indexOf('DeepSeek · 沿用默认') >= 0 && g42HistTags(g42HistOffSynth).join('|').indexOf('整合 · 沿用默认') >= 0 && g42HistTags(g42HistOffDS).join('|').indexOf('low') === -1 && g42HistTags(g42HistOffSynth).join('|').indexOf('high') === -1)

// --- Distribution drawer autoEffort switch ----------------------------------
const g42DistCalls = []
let g42DistBehavior = null
const g42DistGroup = Object.assign({}, g42GroupOn, { autoEffort: true, toneMode: 'casual' })
const g42DistHost = mountManual(T.GroupDistributionDrawerInner, { t: t, open: true, group: g42DistGroup, onClose: function () {}, onSave: function (payload) { g42DistCalls.push(payload); if (g42DistBehavior) return g42DistBehavior(payload); return Promise.resolve(Object.assign({}, g42DistGroup, payload, { members: payload.members || g42DistGroup.members })) } })
g42DistHost.flush()
const g42DistByText = function (txt) { return findEls(g42DistHost.output, function (el) { return el.type === 'button' && textOf(el) === txt })[0] }
const g42AutoLabel = function () { return findEls(g42DistHost.output, function (el) { return el.type === 'label' && textOf(el).indexOf('自动档位') >= 0 })[0] }
const g42Mode = function () { const l = g42AutoLabel(); return l ? findOne(l, function (el) { return el.type === 'select' }) : null }
check2('task15 Distribution drawer renders 自动档位 sticky by default + exact policy hint', !!g42Mode() && g42Mode().props.value === 'sticky' && treeText(g42DistHost.output).indexOf('档位：普通（DeepSeek low / Gemini medium） · 档位：复杂（DeepSeek high / Gemini high），不自动开 max/xhigh') >= 0)
g42DistByText('保存分工').props.onClick(); await g4After(g42DistHost, 2)
const g42DistP1 = g42DistCalls[g42DistCalls.length - 1] || {}
check2('task15 Distribution save payload includes autoEffort:true (bool) with authorized fields only; no toneMode/hub/cwd/name', g42DistP1.autoEffort === true && g42DistP1.group_id === g42DistGroup.id && !Object.prototype.hasOwnProperty.call(g42DistP1, "clarifyBeforeStart") && g42DistP1.autoCall === true && g42DistP1.approval === 'local' && g42DistP1.memberTimeoutSec === 600 && Array.isArray(g42DistP1.intranetKeywords) && Array.isArray(g42DistP1.members) && g42DistP1.members.length === 2 && !Object.prototype.hasOwnProperty.call(g42DistP1, 'toneMode') && !Object.prototype.hasOwnProperty.call(g42DistP1, 'hubSessionId') && !Object.prototype.hasOwnProperty.call(g42DistP1, 'cwd') && !Object.prototype.hasOwnProperty.call(g42DistP1, 'name') && JSON.stringify(g42DistP1).indexOf('casual') === -1)
g42Mode().props.onChange({ target: { value: 'off' } }); g42DistHost.flush()
g42DistByText('保存分工').props.onClick(); await g4After(g42DistHost, 2)
const g42DistP2 = g42DistCalls[g42DistCalls.length - 1] || {}
check2('task15 Distribution unchecking autoEffort saves autoEffort:false, preserves clarifyBeforeStart/other fields, still no toneMode', g42DistP2.effortMode === 'off' && g42DistP2.autoEffort === false && !Object.prototype.hasOwnProperty.call(g42DistP2, "clarifyBeforeStart") && g42DistP2.group_id === g42DistGroup.id && !Object.prototype.hasOwnProperty.call(g42DistP2, 'toneMode') && Array.isArray(g42DistP2.members) && g42DistP2.members.length === 2)
g42DistBehavior = function () { const e = new Error('fail'); e.serverMessage = '自动档位保存受控失败'; return Promise.reject(e) }
g42DistByText('保存分工').props.onClick(); await g4After(g42DistHost, 2)
check2('task15 Distribution autoEffort save failure keeps off mode and controlled error', treeText(g42DistHost.output).indexOf('自动档位保存受控失败') >= 0 && g42Mode() && g42Mode().props.value === 'off')
g42DistBehavior = function (payload) {
  if (payload && payload.resetDefaults) return Promise.resolve(Object.assign({}, g42DistGroup, { autoEffort: true, toneMode: 'work', members: g42DistGroup.members }))
  return Promise.resolve(Object.assign({}, g42DistGroup, payload, { members: payload.members || g42DistGroup.members }))
}
g42DistByText('恢复默认').props.onClick(); await g4After(g42DistHost, 2)
const g42DistP3 = g42DistCalls[g42DistCalls.length - 1] || {}
check2('task15 Distribution resetDefaults still only {group_id,resetDefaults:true}; autoEffort mode returns sticky', Object.keys(g42DistP3).sort().join(',') === 'group_id,resetDefaults' && g42DistP3.resetDefaults === true && g42Mode() && g42Mode().props.value === 'sticky')
const g42MemberSelect = findEls(g42DistHost.output, el => el.type === 'select' && textOf(el).includes('手动 · low'))[0]
g42MemberSelect.props.onChange({ target: { value: 'manual:low' } })
await g4After(g42DistHost, 2)
check2('sticky drawer sends a manual member lock independent of form edits', g42DistCalls.at(-1).memberId === 'deepseek' && g42DistCalls.at(-1).level === 'low')
g42DistByText('解除全部锁定').props.onClick()
await g4After(g42DistHost, 2)
check2('sticky drawer clears room locks', g42DistCalls.at(-1).memberId === '*' && g42DistCalls.at(-1).level === null)
const lockedGroup = { ...g42GroupOn, effortMode: 'sticky', effortLocks: { deepseek: { source: 'manual', level: 'low' } } }
const lockedPreview = T.groupEffortPreview(lockedGroup, '详细设计迁移', { called: ['deepseek'] })
check2('manual low preview survives high classification', lockedPreview.members[0].sticky && lockedPreview.members[0].effort === 'low')
check2('sticky badge on reused member card', g42HistCapture && capture(h(T.GroupRunCard, {
  t, group: lockedGroup, run: { ...g42RunLow, members: [{ ...g42RunLow.members[0], effortSticky: true }] }
})).text.includes('沿用锁定·保缓存'))
g42DistHost.unmount()

// --- Tone topbar switch never sends/changes autoEffort ----------------------
await (async function () {
  const pageGroup = Object.assign({}, g42GroupOn, { id: gGroup.id, name: gGroup.name, autoEffort: false, toneMode: 'work' })
  const pm = gPageMock({ state: { groups: [Object.assign({}, gSummary, { autoEffort: false, toneMode: 'work' })], details: { 'g-abc123': pageGroup } } })
  pm.state.update = function (body) {
    if (Object.keys(body).sort().join(',') !== 'anchor_session_id,group_id,title,toneMode') return vmJsonResponse(400, { ok: false, error: 'BAD_TONE_PAYLOAD', message: 'bad payload' })
    const gid = body.group_id
    if (!pm.state.details[gid]) pm.state.details[gid] = Object.assign({}, pm.state.details['g-abc123'], { id: gid })
    pm.state.details[gid].toneMode = body.toneMode
    pm.state.groups[0].toneMode = body.toneMode
    return vmJsonResponse(200, { ok: true, group: { toneMode: body.toneMode } })
  }
  const ph = await mountPageHarness({ width: 1200, employee: 'deepseek', fetch: pm.fetch })
  await gPageEnterGroup(ph, 14)
  const ws = gPws(ph)
  const roomId = gRoomBar(ph) ? gRoomBar(ph).props.roomId : ''
  if (ws) await ws.props.onUpdateGroup({ group_id: roomId, toneMode: 'casual' })
  await vmDrain(ph.host, 5)
  const updCall = pm.calls.filter(function (c) { return c.url.indexOf('/group/update') !== -1 })[0]
  const wsAfter = gPws(ph)
  check2('v8 tone topbar update sends only {group_id:roomId,toneMode} and leaves autoEffort=false untouched in selected room', !!roomId && updCall && gIsPost(updCall) && Object.keys(updCall.body).sort().join(',') === 'anchor_session_id,group_id,title,toneMode' && !!updCall.body.anchor_session_id && updCall.body.group_id === roomId && !Object.prototype.hasOwnProperty.call(updCall.body, 'autoEffort') && !!wsAfter && wsAfter.props.group.toneMode === 'casual' && wsAfter.props.group.autoEffort === false)
  ph.unmount()
})()

// ===========================================================================
// v7 P0: memory exposure / slot UI + unified "等你决定" inbox
// ===========================================================================
expect('v7 memory exposure/slot helpers', T.groupMemoryExposureOf({}) === 'allow' && T.groupMemoryExposureOf({ groupExposure: 'block' }) === 'block' && T.groupMemorySlotOf({ slot: ' Output_Style ' }) === 'output_style' && T.groupMemorySlotOf({}) === '' && T.groupMemoryExposureLabel(t, { groupExposure: 'block' }) === '仅自己可见' && T.groupMemoryExposureLabel(t, {}) === '可进群聊')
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

// ---- v7 memory drawer UI: exposure/slot badges + editor switch + honest forget ----
await (async function () {
  const v7MemList = [
    { id: 'v7-allow', scope: 'global', kind: 'rule', title: '公开规则', content: '交付文档默认中文', tags: ['规则'], auto: false, pinned: false, confidence: 'confirmed', groupExposure: 'allow', slot: 'output_style', grounding: 'manual', source: { origin: 'manual', groupId: gGroup.id }, createdAt: gIso, updatedAt: gIso },
    { id: 'v7-block', scope: 'global', kind: 'profile', title: '健康私密', content: '最近体检报告异常', tags: [], auto: true, pinned: false, confidence: 'inferred', groupExposure: 'block', slot: null, privacyCategory: 'health', grounding: 'verified', source: { origin: 'preflight', groupId: gGroup.id }, createdAt: gIso, updatedAt: gIso },
    { id: 'v7-slot', scope: 'global', kind: 'rule', title: '简短回复', content: '回复尽量简短', tags: [], auto: false, pinned: false, confidence: 'confirmed', groupExposure: 'allow', slot: 'reply_length', source: { origin: 'manual' }, createdAt: gIso, updatedAt: gIso },
  ]
  const prevFetchV7 = globalThis.fetch
  globalThis.fetch = function () { return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve({ ok: true, memories: JSON.parse(JSON.stringify(v7MemList)) }) } }) }
  const v7SaveCalls = []
  const v7DeleteCalls = []
  let v7ForceBlockResponse = false
  let v7Changed = 0
  const v7Host = mountManual(T.GroupMemoryDrawerInner, {
    t: t, open: true, groupId: gGroup.id, group: gGroup, seed: null, onClose: function () {},
    onSaveMemory: function (payload) {
      v7SaveCalls.push(payload)
      const saved = Object.assign({}, payload, payload.id ? {} : { id: 'v7-new-' + v7SaveCalls.length })
      if (v7ForceBlockResponse) saved.groupExposure = 'block'
      return Promise.resolve(saved)
    },
    onDeleteMemory: function (id) { v7DeleteCalls.push(id); return Promise.resolve({ ok: true, deleted: true }) },
    onChanged: function () { v7Changed += 1 },
  })
  v7Host.flush(); await settle(0); v7Host.flush()
  const v7Cards = function () { return findEls(v7Host.output, function (el) { return typeof el.props.className === 'string' && el.props.className.split(' ').indexOf('ec-group-memory-card') !== -1 }) }
  const v7SaveBtn = function () { return findEls(v7Host.output, function (el) { return el.type === 'button' && textOf(el) === '保存' })[0] }
  const v7Checkboxes = function () { return findEls(v7Host.output, function (el) { return el.type === 'input' && el.props.type === 'checkbox' }) }
  const v7SlotInput = function () { return findEls(v7Host.output, function (el) { return el.type === 'input' && el.props.type === 'text' && el.props.maxLength === 64 })[0] }
  const aboutTab0 = findEls(v7Host.output, function (el) { return el.type === 'button' && el.props.role === 'tab' && textOf(el) === '关于你' })[0]
  aboutTab0.props.onClick(); v7Host.flush()
  check2('v7 memory UI: About-you cards show exposure badges (仅自己可见 / 可进群聊) + slot tag', v7Cards().length === 3 && treeText(v7Host.output).indexOf('仅自己可见') >= 0 && treeText(v7Host.output).indexOf('可进群聊') >= 0 && treeText(v7Host.output).indexOf('槽位：reply_length') >= 0 && treeText(v7Host.output).indexOf('槽位：output_style') >= 0 && treeText(v7Host.output).indexOf('健康私密') >= 0)
  // Edit blocked inferred entry: exposure checkbox is OFF; toggle ON → save sends explicit allow.
  const blockedCard = v7Cards().filter(function (c) { return textOf(c).indexOf('健康私密') >= 0 })[0]
  findEls(blockedCard, function (el) { return el.type === 'button' && textOf(el) === '编辑' })[0].props.onClick(); v7Host.flush()
  check2('v7 memory editor: blocked entry shows unchecked 允许在群聊中使用 + hint; slot empty', v7Checkboxes().length === 2 && v7Checkboxes()[0].props.checked === false && treeText(v7Host.output).indexOf('允许在群聊中使用') >= 0 && treeText(v7Host.output).indexOf('敏感内容默认关闭') >= 0 && v7SlotInput() && v7SlotInput().props.value === '')
  v7Checkboxes()[0].props.onChange({ target: { checked: true } }); v7Host.flush()
  const v7Before1 = v7SaveCalls.length
  v7SaveBtn().props.onClick(); await settle(0); v7Host.flush(); await settle(0); v7Host.flush()
  const v7EditPayload = v7SaveCalls[v7Before1] || {}
  check2('v7 memory editor: toggling allow sends explicit groupExposure=allow (+slot "" for existing), keeps confidence omitted; refresh + changed', v7EditPayload.id === 'v7-block' && v7EditPayload.groupExposure === 'allow' && v7EditPayload.slot === '' && !Object.prototype.hasOwnProperty.call(v7EditPayload, 'confidence') && v7Changed >= 1)
  // Edit an allowed entry without touching the switch → payload omits groupExposure (server default rules apply).
  const ruleCard = v7Cards().filter(function (c) { return textOf(c).indexOf('公开规则') >= 0 })[0]
  findEls(ruleCard, function (el) { return el.type === 'button' && textOf(el) === '编辑' })[0].props.onClick(); v7Host.flush()
  check2('v7 memory editor: existing allowed entry prefilled checked + slot output_style', v7Checkboxes()[0].props.checked === true && v7SlotInput() && v7SlotInput().props.value === 'output_style')
  findEls(v7Host.output, function (el) { return el.type === 'textarea' })[0].props.onChange({ target: { value: '交付文档默认中文，结论先行' } }); v7Host.flush()
  const v7Before2 = v7SaveCalls.length
  v7SaveBtn().props.onClick(); await settle(0); v7Host.flush(); await settle(0); v7Host.flush()
  const v7EditPayload2 = v7SaveCalls[v7Before2] || {}
  check2('v7 memory editor: untouched visibility omits groupExposure (does not silently carry allow forward); slot preserved', v7EditPayload2.id === 'v7-allow' && v7EditPayload2.slot === 'output_style' && !Object.prototype.hasOwnProperty.call(v7EditPayload2, 'groupExposure'))
  // New entry: default switch ON but untouched → payload omits groupExposure; invalid slot is rejected locally.
  const newBtn = findEls(v7Host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-memory-new') !== -1 })[0]
  newBtn.props.onClick(); v7Host.flush()
  check2('v7 memory new editor: slot input + exposure checkbox default ON + hint', !!v7SlotInput() && v7Checkboxes().length === 2 && v7Checkboxes()[0].props.checked === true)
  findEls(v7Host.output, function (el) { return el.type === 'input' && el.props.type === 'text' && el.props.maxLength === 120 })[0].props.onChange({ target: { value: '新槽位规则' } }); v7Host.flush()
  findEls(v7Host.output, function (el) { return el.type === 'textarea' })[0].props.onChange({ target: { value: '新槽位内容' } }); v7Host.flush()
  v7SlotInput().props.onChange({ target: { value: 'bad/slot' } }); v7Host.flush()
  const v7Before3 = v7SaveCalls.length
  v7SaveBtn().props.onClick(); v7Host.flush()
  check2('v7 memory new editor: invalid slot rejected locally with controlled message, nothing sent', treeText(v7Host.output).indexOf('槽位只能使用字母、数字、下划线、点和连字符（最多 64 字符）。') >= 0 && v7SaveCalls.length === v7Before3)
  v7SlotInput().props.onChange({ target: { value: '  Reply Length  ' } }); v7Host.flush()
  // Explicit allow toggle off→on marks visibility dirty so it IS sent; normalized slot key.
  v7Checkboxes()[0].props.onChange({ target: { checked: false } }); v7Host.flush()
  v7Checkboxes()[0].props.onChange({ target: { checked: true } }); v7Host.flush()
  const v7Before4 = v7SaveCalls.length
  v7SaveBtn().props.onClick(); await settle(0); v7Host.flush(); await settle(0); v7Host.flush()
  const v7NewPayload = v7SaveCalls[v7Before4] || {}
  check2('v7 memory new save: explicit allow sent + slot normalized (reply-length), confidence confirmed; notice shown', v7NewPayload.groupExposure === 'allow' && v7NewPayload.slot === 'reply-length' && v7NewPayload.confidence === 'confirmed' && !Object.prototype.hasOwnProperty.call(v7NewPayload, 'id') && treeText(v7Host.output).indexOf('记忆已保存。') >= 0)
  // Blocked save response shows the honest "only visible to me" notice.
  const newBtn2 = findEls(v7Host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-memory-new') !== -1 })[0]
  newBtn2.props.onClick(); v7Host.flush()
  findEls(v7Host.output, function (el) { return el.type === 'input' && el.props.type === 'text' && el.props.maxLength === 120 })[0].props.onChange({ target: { value: '健康记录' } }); v7Host.flush()
  findEls(v7Host.output, function (el) { return el.type === 'textarea' })[0].props.onChange({ target: { value: '最近体检报告异常' } }); v7Host.flush()
  v7ForceBlockResponse = true
  v7SaveBtn().props.onClick(); await settle(0); v7Host.flush(); await settle(0); v7Host.flush()
  v7ForceBlockResponse = false
  check2('v7 memory save: blocked response shows "saved as only visible to me" notice (default-off sensitive), old saved text intact elsewhere', treeText(v7Host.output).indexOf('已保存为仅自己可见') >= 0 && treeText(v7Host.output).indexOf('默认不进群聊') >= 0)
  // Delete: honest toast ("long-term memory deleted, original chat messages remain") + delete hint on button.
  const delCard = v7Cards().filter(function (c) { return textOf(c).indexOf('健康私密') >= 0 })[0]
  const delBtn = findEls(delCard, function (el) { return el.type === 'button' && textOf(el) === '删除' })[0]
  check2('v7 memory delete button carries honest hint title (forget scope + chat history retained)', !!delBtn && String(delBtn.props.title || '').indexOf('历史聊天记录中的原消息仍保留') >= 0)
  delBtn.props.onClick(); await settle(0); v7Host.flush(); await settle(0); v7Host.flush()
  check2('v7 memory delete toast honestly states long-term memory removed + chat history stays', v7DeleteCalls.indexOf('v7-block') >= 0 && treeText(v7Host.output).indexOf('记忆已删除。') >= 0 && treeText(v7Host.output).indexOf('历史聊天消息仍保留') >= 0)
  v7Host.unmount()
  globalThis.fetch = prevFetchV7
})()

// ---- v18 GroupComposer: legacy preflight props are ignored; fillDraft works ----
await (async function () {
  const sends = []
  const host = mountManual(T.GroupComposer, {
    t: t, group: Object.assign({}, gGroup, { clarifyBeforeStart: true }), toneMode: 'work',
    onSend: function (payload) { sends.push(payload); return Promise.resolve({ ok: true }) },
    onPreflight: function () { return Promise.reject(new Error('must not call preflight')) },
    pendingPreflight: { preflightId: 'pf-legacy', groupId: gGroup.id, questions: [{ id: 'q1', question: '不应出现' }], assumptions: [] }, restoreTick: 1,
  })
  host.flush()
  const ta = findOne(host.output, function (el) { return el.type === 'textarea' })
  ta.props.onChange({ target: { value: '旧预检不应弹窗' } }); host.flush()
  findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-send-btn') !== -1 }).props.onClick()
  await g4After(host, 3)
  check2('v18 composer ignores legacy pendingPreflight/onPreflight and sends clean body', sends.length === 1 && sends[0].text === '旧预检不应弹窗' && !Object.prototype.hasOwnProperty.call(sends[0], 'clarification') && !Object.prototype.hasOwnProperty.call(sends[0], 'preflightId') && treeText(host.output).indexOf('开工前确认') === -1 && treeText(host.output).indexOf('应接不暇') === -1 && treeText(host.output).indexOf('不应出现') === -1)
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
  const railR = findOne(ph.host.output, function (el) { return el.type === T.RoomModeBar })
  const wsRemote = findOne(ph.host.output, function (el) { return el.type === T.RemoteWorkspace })
  check2('v8 inbox jump private remote: switches that room to dm:intranet + selects callerSessionId, group mode off', !!railR && railR.props.mode === 'dm:intranet' && railR.props.roomId === T.roomIdForAnchor('sess-2') && ph.storage.get('ec.last.employee.v1') === 'intranet' && !!wsRemote && wsRemote.props.sessionId === 'sess-2')
  // Failure keeps the last successful items and surfaces stale/error state (never shows 0).
  inboxReply = vmJsonResponse(500, { ok: false, code: 'INBOX_FAILED', message: '收件箱暂时坏了' })
  getBar().props.onOpen()
  await vmDrain(ph.host, 8)
  const barErr = getBar()
  check2('v7/v18 inbox page: refresh failure keeps last 3 items + error note, never resets count to 0', !!barErr && barErr.props.loaded === true && barErr.props.items.length === 3 && String(barErr.props.error).indexOf('收件箱暂时坏了') >= 0 && String(barErr.props.note).indexOf('当前显示上次结果。') >= 0)
  ph.unmount()
})()

// ===========================================================================
// v5 Gemini App manual handoff (browser mode; group Gemini member only)
// ===========================================================================
const v5MemberMeta = gMembers[1]
const v5Now = Date.now()
const v5Prompt = '【角色】你是群聊「成员协作群」的 Gemini，分工：调研/设计/文案/长文档。\n\n【规则】严禁输出密钥、token 或验证码。\n\n【本轮任务】\n请评审这个方案。'
const v5Handoff = {
  reason: 'quota_exhausted', prompt: v5Prompt, createdAt: v5Now, retryCount: 1,
  quota: { weeklyRemaining: 0, fiveHourRemaining: 0.42, weeklyResetAt: gFutureIso, fiveHourResetAt: gFutureIso },
  lastError: { code: 'retry_failed', message: '上次重试失败提示', at: v5Now },
}
const v5HandoffMember = { memberId: 'gemini', channel: 'agy', status: 'needs_handoff', attempts: 0, effort: 'medium', effortRequested: 'medium', effortApplied: null, waitReason: '等待 Gemini App 接续', handoff: v5Handoff }
const v5DoneDsMember = { memberId: 'deepseek', channel: 'local', status: 'done', text: 'DeepSeek 已完成的结果', effort: 'low', effortRequested: 'low', effortApplied: null }
const v5WaitingRun = { id: 'r-handoff', status: 'waiting_handoff', callMode: 'auto', called: ['deepseek', 'gemini'], channels: { deepseek: 'local', gemini: 'agy' }, routeReason: [], injectedMemoryIds: [], members: [v5DoneDsMember, v5HandoffMember], synthesis: { status: 'none' }, effortPlan: { autoEffort: true, level: 'normal', reasons: [], deepseek: 'low', gemini: 'medium', synthesis: 'high', intranet: 'uncontrolled' }, handoff: { state: 'waiting', memberId: 'gemini', reason: 'quota_exhausted', createdAt: v5Now } }
const v5WaitingGroup = Object.assign({}, gGroup, { geminiAppFallback: true, activeRunStatus: 'waiting_handoff', activeRun: v5WaitingRun, runs: [v5WaitingRun] })
const v5EnAll = Object.assign({}, T.zhNative, T.enBase)
const tEn = function (key, vars) { let s = v5EnAll[key] !== undefined ? v5EnAll[key] : key; if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? String(vars[k]) : m }); return s }

expect('v5 polish: legacy Gemini quota helpers removed from client exports (UI/fetch removed; Gemini App handoff kept)', typeof T.normalizeGeminiQuota === 'undefined' && typeof T.geminiQuotaPct === 'undefined')
expect('v5 status keys: waiting_handoff / needs_handoff / skipped (done unchanged)', T.groupStatusKey('waiting_handoff') === 'groupStatusWaitingHandoff' && T.groupStatusKey('needs_handoff') === 'groupStatusNeedsHandoff' && T.groupStatusKey('skipped') === 'groupStatusSkipped' && T.groupStatusKey('done') === 'groupStatusDone')
expect('v5 locale en/zh: handoff + fallback keys exist in BOTH blocks and are translated (no zh fallback in en); removed groupQuota* keys absent from both', ['groupDistGeminiAppFallback', 'groupDistGeminiAppFallbackHint', 'groupHandoffTitle', 'groupHandoffExplain', 'groupHandoffCopyAndOpen', 'groupHandoffCopyPrompt', 'groupHandoffOpenApp', 'groupHandoffPastePlaceholder', 'groupHandoffImportBtn', 'groupHandoffRetryBtn', 'groupHandoffSkipBtn', 'groupHandoffSkipConfirmBtn', 'groupHandoffWaitSynthesisMulti', 'groupChannelGeminiApp', 'groupChannelGeminiAppShort', 'groupStatusWaitingHandoff', 'groupStatusNeedsHandoff', 'groupStatusSkipped'].every(function (k) { return typeof T.zhNative[k] === 'string' && typeof T.enBase[k] === 'string' && T.zhNative[k] !== T.enBase[k] }) && ['groupQuotaAria', 'groupQuotaLoading', 'groupQuotaUnknown', 'groupQuotaLabel', 'groupQuotaExhaustedSuffix', 'groupQuotaResetsLine', 'groupQuotaRefreshTitle'].every(function (k) { return T.zhNative[k] === undefined && T.enBase[k] === undefined }) && v5EnAll.groupHandoffCopyAndOpen === 'Copy prompt & open Gemini App' && v5EnAll.groupHandoffPastePlaceholder === 'Paste the reply from Gemini App here' && v5EnAll.groupChannelGeminiApp === 'Gemini · via Gemini App (manual)' && T.zhNative.groupHandoffCopyAndOpen === '复制提示词并打开 Gemini App' && T.zhNative.groupChannelGeminiApp === 'Gemini · 经 Gemini App（手动）' && T.zhNative.groupDistGeminiAppFallbackHint.indexOf('默认开启') >= 0)
expect('v5 distribution form: missing geminiAppFallback defaults true; explicit false kept; other fields untouched', T.groupDistributionForm({}).geminiAppFallback === true && T.groupDistributionForm({ geminiAppFallback: false }).geminiAppFallback === false && T.groupDistributionForm({ autoEffort: false, toneMode: 'casual', geminiAppFallback: false }).geminiAppFallback === false)

// --- render cases: handoff card / waiting & skipped run cards / imported message ---
const v5CardProps = { t: t, groupId: gGroup.id, run: v5WaitingRun, meta: v5MemberMeta, effortPlan: v5WaitingRun.effortPlan, hubSessionId: gGroup.hubSessionId, now: v5Now, codes: new Map(), claimErrors: new Map(), onReload: function () {}, onCancel: function () {}, canceling: false, onHandoffImport: function () { return Promise.resolve({}) }, onHandoffSkip: function () { return Promise.resolve({}) }, onHandoffRetry: function () { return Promise.resolve({}) } }
addCase('v5 GroupMemberRunCard needs_handoff', h(T.GroupMemberRunCard, Object.assign({}, v5CardProps, { member: v5HandoffMember })))
addCase('v5 GroupMemberRunCard needs_handoff without prompt/error', h(T.GroupMemberRunCard, Object.assign({}, v5CardProps, { member: Object.assign({}, v5HandoffMember, { handoff: { reason: 'quota_exhausted', prompt: '', createdAt: v5Now } }) })))
addCase('v5 GroupMemberRunCard cancelled handoff', h(T.GroupMemberRunCard, Object.assign({}, v5CardProps, { member: { memberId: 'gemini', channel: 'agy', status: 'cancelled', error: '已取消。', handoff: { reason: 'quota_exhausted', cancelledAt: v5Now } } })))
addCase('v5 GroupRunCard waiting_handoff', h(T.GroupRunCard, { t: t, group: v5WaitingGroup, run: v5WaitingRun, messages: [], now: v5Now, onReload: function () {} }))
const v5SkippedRun = Object.assign({}, v5WaitingRun, { status: 'partial', synthesis: { status: 'done', text: '整合：仅基于 DeepSeek。' }, members: [v5DoneDsMember, { memberId: 'gemini', channel: 'agy', status: 'skipped', error: '已跳过（额度不足，未用 Gemini App 接续）' }] })
addCase('v5 GroupRunCard skipped member', h(T.GroupRunCard, { t: t, group: v5WaitingGroup, run: v5SkippedRun, messages: [], now: v5Now, terminal: true }))
addCase('v5 GroupMessageItem gemini-app', h(T.GroupMessageItem, { t: t, group: gGroup, msg: { id: 'm-v5', role: 'member', memberId: 'gemini', displayName: 'Gemini', roleName: '调研/设计/文案/长文档', channel: 'gemini-app', text: 'Gemini App 导入的纯文本回复。\n<script>alert(1)</script>', runId: 'r-handoff', status: 'done' }, onReload: function () {}, onRemember: function () {} }))

// --- handoff member card behaviour (manual runtime; clipboard/window are user-click only) ---
await (async function () {
  const opens = []
  const writes = []
  windowStub.open = function (url, target, features) { opens.push([url, target, features]); return {} }
  navigatorStub.clipboard = { writeText: function (txt) { writes.push(txt); return Promise.resolve() } }
  const v5Pasted = '   Gemini App 回复：建议先做 A 再做 B。   '
  const v5ImportCalls = []
  const v5SkipCalls = []
  const v5RetryCalls = []
  let v5CancelCalls = 0
  const v5Resolvers = {}
  const mk = function (kind) { return new Promise(function (resolve, reject) { v5Resolvers[kind] = { resolve: resolve, reject: reject } }) }
  const host = mountManual(T.GroupMemberRunCard, Object.assign({}, v5CardProps, {
    member: v5HandoffMember,
    onHandoffImport: function (p) { v5ImportCalls.push(p); return mk('import') },
    onHandoffSkip: function (p) { v5SkipCalls.push(p); return mk('skip') },
    onHandoffRetry: function (p) { v5RetryCalls.push(p); return mk('retry') },
    onCancel: function () { v5CancelCalls += 1; return Promise.resolve({ ok: true }) },
  }))
  await g4After(host, 2)
  const byCls = function (cls) { return findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.split(' ').indexOf(cls) !== -1 }) }
  const txt = function () { return treeText(host.output) }
  const ta = function () { return findOne(host.output, function (el) { return el.type === 'textarea' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-handoff-paste') !== -1 }) }
  const preEl = function () { return findOne(host.output, function (el) { return el.type === 'pre' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-handoff-prompt') !== -1 }) }
  const cardEl = findOne(host.output, function (el) { return el.type === 'div' && el.props && el.props['data-handoff-card'] === '1' })
  check2('v5 card: amber waiting header/explain/reason/reset/pill + lastError; not a generic failure; no spinner', !!cardEl && txt().indexOf('Gemini · 等待接续') >= 0 && txt().indexOf('Antigravity 额度已用完，暂时无法直接调用 Gemini') >= 0 && txt().indexOf('原因：Antigravity 额度已用完') >= 0 && txt().indexOf('重置时间：周额度') >= 0 && txt().indexOf('上次重试未成功：上次重试失败提示') >= 0 && !findOne(host.output, function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-spin') !== -1 }) && txt().indexOf('生成中') === -1)
  check2('v5 card: controls + textarea placeholder/maxLength/aria; prompt hidden by default; app hint shown', txt().indexOf('复制提示词并打开 Gemini App') >= 0 && txt().indexOf('打开 Gemini App') >= 0 && txt().indexOf('查看提示词') >= 0 && txt().indexOf('导入并继续') >= 0 && txt().indexOf('重试 Antigravity') >= 0 && txt().indexOf('跳过 Gemini，继续整合/结束') >= 0 && txt().indexOf('取消本轮') >= 0 && !!ta() && ta().props.placeholder === '把 Gemini App 里的回复粘贴到这里' && ta().props.maxLength === 20000 && ta().props['aria-label'] === '粘贴 Gemini App 的回复' && ta().props.value === '' && !preEl() && txt().indexOf('【角色】') === -1 && txt().indexOf('在 Gemini App 里可自行选择') >= 0)
  check2('v5 card: mount triggers NO window.open / clipboard write (user-click only)', opens.length === 0 && writes.length === 0)
  byCls('ec-handoff-toggle').props.onClick(); host.flush()
  const pre1 = preEl()
  check2('v5 card: 查看提示词 expands read-only <pre> with exact prompt; aria-expanded/controls wired; no textarea/auto-select', !!pre1 && pre1.props.children === v5Prompt && pre1.props.tabIndex === 0 && byCls('ec-handoff-toggle').props['aria-expanded'] === 'true' && String(byCls('ec-handoff-toggle').props['aria-controls']).indexOf('ec-handoff-prompt-') === 0 && pre1.props.contentEditable === undefined)
  byCls('ec-handoff-toggle').props.onClick(); host.flush()
  check2('v5 card: 收起提示词 hides the prompt again', !preEl())
  byCls('ec-handoff-copy').props.onClick(); await g4After(host, 2)
  check2('v5 card: 复制提示词 writes exact prompt, no window.open, shows copied notice', writes.length === 1 && writes[0] === v5Prompt && opens.length === 0 && txt().indexOf('提示词已复制到剪贴板。') >= 0)
  byCls('ec-handoff-copy-open').props.onClick(); await g4After(host, 2)
  check2('v5 card: 复制提示词并打开 → clipboard write + one window.open(public URL, _blank, noopener,noreferrer)', writes.length === 2 && writes[1] === v5Prompt && opens.length === 1 && opens[0][0] === 'https://gemini.google.com/app' && opens[0][1] === '_blank' && opens[0][2] === 'noopener,noreferrer')
  byCls('ec-handoff-open').props.onClick(); await g4After(host, 2)
  check2('v5 card: 打开 Gemini App only opens the public page (no clipboard write)', opens.length === 2 && opens[1][0] === 'https://gemini.google.com/app' && writes.length === 2 && txt().indexOf('请手动粘贴提示词') >= 0)
  navigatorStub.clipboard = { writeText: function () { return Promise.reject(new Error('denied')) } }
  byCls('ec-handoff-copy').props.onClick(); await g4After(host, 2)
  check2('v5 card: clipboard failure never claims success — controlled error + prompt auto-expanded for manual copy', txt().indexOf('复制失败，请展开提示词后手动选中复制。') >= 0 && txt().indexOf('提示词已复制到剪贴板。') === -1 && !!preEl())
  navigatorStub.clipboard = { writeText: function (x) { writes.push(x); return Promise.resolve() } }
  const beforeCalls = v5ImportCalls.length
  byCls('ec-handoff-import').props.onClick(); await g4After(host, 1)
  check2('v5 card: import disabled for empty paste + handler rejects empty locally with controlled text', byCls('ec-handoff-import').props.disabled === true && txt().indexOf('请先粘贴 Gemini App 里的回复。') >= 0 && v5ImportCalls.length === beforeCalls)
  ta().props.onChange({ target: { value: 'x'.repeat(20001) } }); host.flush()
  byCls('ec-handoff-import').props.onClick(); host.flush()
  check2('v5 card: >20000 chars rejected locally, nothing submitted', txt().indexOf('回复过长（最多 20000 字），请精简后再粘贴。') >= 0 && v5ImportCalls.length === beforeCalls)
  ta().props.onChange({ target: { value: v5Pasted } }); host.flush()
  check2('v5 card: valid paste enables import + shows char counter', byCls('ec-handoff-import').props.disabled === false && txt().indexOf(String(v5Pasted.length) + ' / 20000') >= 0)
  byCls('ec-handoff-import').props.onClick(); await g4After(host, 1)
  check2('v5 card: import payload {group_id, run_id, member_id, trimmed text}; loading text/disabled/textarea disabled', v5ImportCalls.length === beforeCalls + 1 && JSON.stringify(v5ImportCalls[v5ImportCalls.length - 1]) === JSON.stringify({ group_id: gGroup.id, run_id: 'r-handoff', member_id: 'gemini', text: 'Gemini App 回复：建议先做 A 再做 B。' }) && byCls('ec-handoff-import').props.disabled === true && textOf(byCls('ec-handoff-import')) === '正在导入…' && ta().props.disabled === true)
  byCls('ec-handoff-import').props.onClick(); host.flush()
  check2('v5 card: double-click during import does not submit twice', v5ImportCalls.length === beforeCalls + 1)
  v5Resolvers.import.reject(Object.assign(new Error('import failed'), { serverMessage: '回复里疑似包含验证码，未导入；请删除后重试。' }))
  await g4After(host, 2)
  check2('v5 card: import failure keeps pasted text + card and shows the controlled server message', ta().props.value === v5Pasted && txt().indexOf('回复里疑似包含验证码，未导入；请删除后重试。') >= 0 && byCls('ec-handoff-import').props.disabled === false && !!ta())
  byCls('ec-handoff-retry').props.onClick(); await g4After(host, 1)
  check2('v5 card: 重试 Antigravity exact payload + loading text/disabled', v5RetryCalls.length === 1 && JSON.stringify(v5RetryCalls[0]) === JSON.stringify({ group_id: gGroup.id, run_id: 'r-handoff', member_id: 'gemini' }) && textOf(byCls('ec-handoff-retry')) === '正在重试 Antigravity…' && byCls('ec-handoff-retry').props.disabled === true)
  v5Resolvers.retry.reject(Object.assign(new Error('retry failed'), { serverMessage: 'Antigravity 额度仍已用完，暂时无法重试。可继续用 Gemini App 接续，或跳过 Gemini。' }))
  await g4After(host, 2)
  check2('v5 card: retry still-exhausted shows controlled error, keeps pasted input + card, busy resets', txt().indexOf('Antigravity 额度仍已用完，暂时无法重试') >= 0 && ta().props.value === v5Pasted && byCls('ec-handoff-retry').props.disabled === false && textOf(byCls('ec-handoff-retry')) === '重试 Antigravity')
  byCls('ec-handoff-skip').props.onClick(); host.flush()
  check2('v5 card: skip opens inline disclosure (synthesize existing results; only Gemini → no reply), NO request before confirm', !!byCls('ec-handoff-skip-confirm-btn') && txt().indexOf('将跳过 Gemini，由 DeepSeek 基于已有成员结果整合。如果本轮只有 Gemini 一名成员，将没有可用回复。') >= 0 && v5SkipCalls.length === 0)
  byCls('ec-handoff-skip-back').props.onClick(); host.flush()
  check2('v5 card: 先不跳过 closes disclosure without submitting', !byCls('ec-handoff-skip-confirm-btn') && v5SkipCalls.length === 0)
  byCls('ec-handoff-skip').props.onClick(); host.flush()
  byCls('ec-handoff-skip-confirm-btn').props.onClick(); await g4After(host, 1)
  check2('v5 card: confirm skip exact payload + loading text', v5SkipCalls.length === 1 && JSON.stringify(v5SkipCalls[0]) === JSON.stringify({ group_id: gGroup.id, run_id: 'r-handoff', member_id: 'gemini' }) && textOf(byCls('ec-handoff-skip-confirm-btn')) === '正在跳过…')
  v5Resolvers.skip.reject(Object.assign(new Error('skip failed'), { serverMessage: '跳过 Gemini 失败，请稍后重试。' }))
  await g4After(host, 2)
  check2('v5 card: skip failure keeps confirmation/input/card and shows controlled error', txt().indexOf('跳过 Gemini 失败，请稍后重试。') >= 0 && !!byCls('ec-handoff-skip-confirm-btn') && ta().props.value === v5Pasted)
  byCls('ec-handoff-skip-confirm-btn').props.onClick(); await g4After(host, 1)
  v5Resolvers.skip.resolve({ ok: true, outcome: 'skipped' }); await g4After(host, 2)
  check2('v5 card: skip success clears busy + closes confirmation', !byCls('ec-handoff-skip-confirm-btn') && byCls('ec-handoff-retry').props.disabled === false)
  byCls('ec-handoff-import').props.onClick(); await g4After(host, 1)
  v5Resolvers.import.resolve({ ok: true, outcome: 'imported' }); await g4After(host, 2)
  check2('v5 card: import success clears the textarea + shows imported notice (card lives until snapshot refresh)', ta().props.value === '' && txt().indexOf('已导入 Gemini App 回复，正在继续。') >= 0 && byCls('ec-handoff-import').props.disabled === true)
  byCls('ec-handoff-cancel').props.onClick(); host.flush()
  check2('v5 card: 取消本轮 calls the workspace cancel handler (existing /group/cancel path)', v5CancelCalls === 1)
  host.unmount()
  // Refresh / re-enter: a fresh mount built from the refreshed snapshot state restores the card and prompt.
  const restoreHost = mountManual(T.GroupMemberRunCard, Object.assign({}, v5CardProps, { member: JSON.parse(JSON.stringify(v5HandoffMember)) }))
  await g4After(restoreHost, 1)
  const restoreToggle = findOne(restoreHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-handoff-toggle') !== -1 })
  restoreToggle.props.onClick(); restoreHost.flush()
  const restorePre = findOne(restoreHost.output, function (el) { return el.type === 'pre' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-handoff-prompt') !== -1 })
  const restoreTa = findOne(restoreHost.output, function (el) { return el.type === 'textarea' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-handoff-paste') !== -1 })
  check2('v5 card restore: a fresh mount from the refreshed snapshot state shows the card again with the prompt re-copyable and an empty paste box', !!restorePre && restorePre.props.children === v5Prompt && !!restoreTa && restoreTa.props.value === '' && treeText(restoreHost.output).indexOf('【角色】') >= 0)
  restoreHost.unmount()
  const enCap = capture(h(T.GroupMemberRunCard, Object.assign({}, v5CardProps, { t: tEn, member: v5HandoffMember })))
  check2('v5 card English: waiting title, buttons, placeholder, app hint are localized', enCap.text.indexOf('Gemini · waiting for handoff') >= 0 && enCap.text.indexOf('Copy prompt & open Gemini App') >= 0 && enCap.text.indexOf('Retry Antigravity') >= 0 && enCap.text.indexOf('Skip Gemini, continue/finish') >= 0 && enCap.text.indexOf('Import and continue') >= 0 && enCap.text.indexOf('Paste the reply from Gemini App here') >= 0 && enCap.text.indexOf('Gemini channel') >= 0)
  windowStub.open = undefined
  navigatorStub.clipboard = undefined
})()

// --- waiting run card / skipped member / message source badge / group list status -----
const v5WaitCap = capture(h(T.GroupRunCard, { t: t, group: v5WaitingGroup, run: v5WaitingRun, messages: [], now: v5Now }))
check2('v5 waiting run card: waiting pill + waiting-synthesis text for multi-member run; no fake spinner', v5WaitCap.text.indexOf('等待 Gemini App 接续') >= 0 && v5WaitCap.text.indexOf('等待 Gemini 用 Gemini App 接续后整合') >= 0 && !v5WaitCap.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-spin') !== -1 }))
check2('v5 waiting run card: inbox anchors intact (data-run-id on run card + data-member-id on handoff member card)', v5WaitCap.hosts.some(function (el) { return el.props['data-run-id'] === 'r-handoff' }) && v5WaitCap.hosts.some(function (el) { return el.props['data-member-id'] === 'gemini' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-member-run') !== -1 }))
const v5SingleWaitingRun = Object.assign({}, v5WaitingRun, { called: ['gemini'], members: [v5HandoffMember] })
const v5SingleCap = capture(h(T.GroupRunCard, { t: t, group: v5WaitingGroup, run: v5SingleWaitingRun, messages: [], now: v5Now }))
check2('v5 single-member waiting run: synthesis note is simply 等待接续', v5SingleCap.text.indexOf('等待接续') >= 0 && v5SingleCap.text.indexOf('接续后整合') === -1)
const v5SkipCap = capture(h(T.GroupRunCard, { t: t, group: v5WaitingGroup, run: v5SkippedRun, messages: [], now: v5Now, terminal: true }))
check2('v5 skipped member card: explicit skipped note (no fake Gemini reply) + DeepSeek synthesis still shown', v5SkipCap.text.indexOf('Gemini 已跳过（额度不足，未用 Gemini App 接续）') >= 0 && v5SkipCap.text.indexOf('DeepSeek·整合') >= 0 && v5SkipCap.text.indexOf('整合：仅基于 DeepSeek。') >= 0)
const v5ImportedMsg = { id: 'm-v5-app', role: 'member', memberId: 'gemini', displayName: 'Gemini', roleName: '调研/设计/文案/长文档', channel: 'gemini-app', text: 'Gemini App 导入的纯文本回复。\n<script>alert(1)</script>', runId: 'r-handoff', status: 'done' }
const v5MsgCap = capture(h(T.GroupMessageItem, { t: t, group: gGroup, msg: v5ImportedMsg, onReload: function () {}, onRemember: function () {} }))
check2('v5 imported message: visible source badge Gemini · 经 Gemini App（手动）, channel attr, roleName kept, no normal Gemini 通道 tag', v5MsgCap.text.indexOf('Gemini · 经 Gemini App（手动）') >= 0 && v5MsgCap.hosts.some(function (el) { return el.props['data-channel'] === 'gemini-app' }) && v5MsgCap.text.indexOf('调研/设计/文案/长文档') >= 0 && v5MsgCap.text.indexOf('Gemini 通道') === -1)
check2('v5 imported message is plain text (script tag literal, no script DOM element)', v5MsgCap.text.indexOf('<script>alert(1)</script>') >= 0 && !v5MsgCap.hosts.some(function (el) { return el.type === 'script' }))
const v5NormalMsgCap = capture(h(T.GroupMessageItem, { t: t, group: gGroup, msg: { id: 'm-ordinary', role: 'member', memberId: 'gemini', displayName: 'Gemini', roleName: '调研/设计/文案/长文档', channel: 'agy', text: '普通 Gemini 直连回复', runId: 'r-ordinary', status: 'done' }, onReload: function () {}, onRemember: function () {} }))
check2('v5 ordinary Antigravity reply keeps old header (Gemini channel agy, no manual badge)', v5NormalMsgCap.text.indexOf('普通 Gemini 直连回复') >= 0 && v5NormalMsgCap.text.indexOf('Gemini') >= 0 && v5NormalMsgCap.hosts.some(function (el) { return el.props && el.props['data-channel'] === 'agy' }) && v5NormalMsgCap.text.indexOf('经 Gemini App') === -1)
const v5ListCap = capture(h(T.GroupListPaneInner, { t: t, groups: [Object.assign({}, gSummary, { activeRunStatus: 'waiting_handoff' })], selectedGroupId: gGroup.id, onSelectGroup: function () {}, onCreate: function () {} }))
check2('v5 group list: waiting_handoff shows 等待 Gemini App 接续 with amber wait dot and no spinner', v5ListCap.text.indexOf('等待 Gemini App 接续') >= 0 && !v5ListCap.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-spin') !== -1 }) && v5ListCap.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-row-waitdot') !== -1 }))

// --- Distribution drawer: Gemini App fallback switch -------------------------
await (async function () {
  const calls = []
  let behavior = null
  const groupOn = Object.assign({}, gGroup, { geminiAppFallback: true, toneMode: 'casual', autoEffort: false })
  const host = mountManual(T.GroupDistributionDrawerInner, { t: t, open: true, group: groupOn, onClose: function () {}, onSave: function (payload) { calls.push(payload); if (behavior) return behavior(payload); return Promise.resolve(Object.assign({}, groupOn, payload, { members: payload.members || groupOn.members })) } })
  host.flush()
  const saveBtn = function () { return findEls(host.output, function (el) { return el.type === 'button' && textOf(el) === '保存分工' })[0] }
  const fbLabel = function () { return findEls(host.output, function (el) { return el.type === 'label' && textOf(el).indexOf('Gemini App 兜底') >= 0 })[0] }
  const fbCheck = function () { const l = fbLabel(); return l ? findOne(l, function (el) { return el.type === 'input' && el.props.type === 'checkbox' }) : null }
  check2('v5 drawer: Gemini App 兜底 toggle (checked default) + exact hint, near autoEffort', !!fbCheck() && fbCheck().props.checked === true && treeText(host.output).indexOf('Antigravity 额度用完时，Gemini 成员改为手动用 Gemini App 接续；默认开启。') >= 0 && treeText(host.output).indexOf('自动档位') >= 0)
  saveBtn().props.onClick(); await g4After(host, 2)
  const p1 = calls[calls.length - 1] || {}
  check2('v5 drawer save: payload geminiAppFallback:true bool, other fields kept, never toneMode', p1.geminiAppFallback === true && p1.autoEffort === false && !Object.prototype.hasOwnProperty.call(p1, 'clarifyBeforeStart') && p1.group_id === groupOn.id && !Object.prototype.hasOwnProperty.call(p1, 'toneMode') && Array.isArray(p1.members) && p1.members.length === 2)
  fbCheck().props.onChange({ target: { checked: false } }); host.flush()
  saveBtn().props.onClick(); await g4After(host, 2)
  const p2 = calls[calls.length - 1] || {}
  check2('v5 drawer save: unchecking sends geminiAppFallback:false without touching autoEffort/clarify', p2.geminiAppFallback === false && p2.autoEffort === false && !Object.prototype.hasOwnProperty.call(p2, 'clarifyBeforeStart'))
  behavior = function () { const e = new Error('fail'); e.serverMessage = 'Gemini App 兜底保存受控失败'; return Promise.reject(e) }
  saveBtn().props.onClick(); await g4After(host, 2)
  check2('v5 drawer save failure keeps form unchecked + controlled error', treeText(host.output).indexOf('Gemini App 兜底保存受控失败') >= 0 && fbCheck() && fbCheck().props.checked === false)
  behavior = function (payload) { if (payload && payload.resetDefaults) return Promise.resolve(Object.assign({}, groupOn, { geminiAppFallback: true, toneMode: 'work', autoEffort: true, members: groupOn.members })); return Promise.resolve(Object.assign({}, groupOn, payload, { members: payload.members || groupOn.members })) }
  findEls(host.output, function (el) { return el.type === 'button' && textOf(el) === '恢复默认' })[0].props.onClick(); await g4After(host, 2)
  const p3 = calls[calls.length - 1] || {}
  check2('v5 drawer reset: only {group_id,resetDefaults}; checkbox falls back to true', Object.keys(p3).sort().join(',') === 'group_id,resetDefaults' && fbCheck() && fbCheck().props.checked === true)
  host.unmount()
})()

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
    check2('v22 polish: group topbar keeps tone/分工/成员/取消 actions after removing the quota chip', hasCls(qHost, 'ec-group-tone') && hasCls(qHost, 'ec-group-dist-btn') && hasCls(qHost, 'ec-group-emp-btn') && hasCls(qHost, 'ec-group-cancel-btn'))
    await g4After(qHost, 10)
    check2('v22 polish: repeated group renders still never call the removed AGY quota endpoint', quotaCalls.length === 0 && !qBtnOf(qHost))
    qHost.unmount()
    const qHost2 = mountManual(T.GroupWorkspace, gWorkspaceProps({ group: Object.assign({}, gGroup, { members: [gMembers[0]] }), activeRun: null }))
    await g4After(qHost2, 4)
    check2('v22 polish: no quota chip or request for groups without a Gemini member either', quotaCalls.length === 0 && !qBtnOf(qHost2))
    qHost2.unmount()
  } finally { globalThis.fetch = prevFetch }
})()

// --- page integration: inbox jump to a gemini_handoff item + handoff POST handlers + refresh ---
await (async function () {
  const v5InboxItems = [{ id: 'group:' + gGroup.id + ':r-handoff:gemini:gemini_handoff', source: 'group', type: 'gemini_handoff', groupId: gGroup.id, groupName: gGroup.name, runId: 'r-handoff', memberId: 'gemini', memberName: 'Gemini', state: 'needs_handoff', waitReason: '等待 Gemini App 接续', taskPreview: '帮我评审这个方案', hasCode: false, createdAt: v5Now }]
  const pm = gPageMock({ state: { groups: [Object.assign({}, gSummary, { activeRunStatus: 'waiting_handoff' })], details: { [gGroup.id]: v5WaitingGroup } } })
  const handoffCalls = []
  const inboxCalls = []
  const legacyQuotaCalls = []
  const baseFetch = pm.fetch
  const fetchFn = function (url, init) {
    const u = String(url)
    const method = (init && init.method) || 'GET'
    if (u.indexOf('/agy-panel/api/group/handoff/') === 0) {
      const rec = { url: u, init: init || {}, method: method, body: init && init.body ? JSON.parse(init.body) : null }
      handoffCalls.push(rec)
      if (u.indexOf('/handoff/retry') >= 0) return Promise.resolve(vmJsonResponse(409, { ok: false, code: 'HANDOFF_STILL_EXHAUSTED', message: 'Antigravity 额度仍已用完，暂时无法重试。' }))
      return Promise.resolve(vmJsonResponse(200, { ok: true, outcome: u.indexOf('/skip') >= 0 ? 'skipped' : 'imported', run: { id: 'r-handoff', status: u.indexOf('/skip') >= 0 ? 'partial' : 'done' } }))
    }
    if (u.indexOf('/agy-panel/api/inbox') === 0) { inboxCalls.push({ url: u, init: init || {} }); return Promise.resolve(vmJsonResponse(200, { ok: true, items: v5InboxItems, generatedAt: new Date().toISOString() })) }
    if (u.indexOf('/agy-panel/api/gemini/quota') === 0) { legacyQuotaCalls.push(u); return Promise.resolve(vmJsonResponse(200, { ok: true, available: true, weeklyRemaining: 0.8, fiveHourRemaining: 0.7, exhausted: false })) }
    return baseFetch(url, init)
  }
  const ph = await mountPageHarness({ width: 1200, employee: 'deepseek', fetch: fetchFn })
  await vmDrain(ph.host, 6)
  const bar = findOne(ph.host.output, function (el) { return el.type === T.PendingInboxBar })
  check2('v5 page: inbox bar counts the projected gemini_handoff item', !!bar && bar.props.loaded === true && bar.props.items.length === 1 && bar.props.items[0].type === 'gemini_handoff')
  bar.props.onOpen(); ph.host.flush()
  const drawer = findOne(ph.host.output, function (el) { return el.type === T.PendingInboxDrawer })
  drawer.props.onJump(v5InboxItems[0]); await vmDrain(ph.host, 10)
  const ws = gPws(ph)
  check2('v5 page: gemini_handoff jump → group mode + focusTarget runId/memberId (handoff card anchors) + handoff handlers wired', !!ws && ws.props.group && ws.props.group.id === gGroup.id && ws.props.focusTarget && ws.props.focusTarget.kind === 'run' && ws.props.focusTarget.runId === 'r-handoff' && ws.props.focusTarget.memberId === 'gemini' && typeof ws.props.onHandoffImport === 'function' && typeof ws.props.onHandoffSkip === 'function' && typeof ws.props.onHandoffRetry === 'function')
  check2('v22 polish: page-level group view makes no /api/gemini/quota request (removed AGY quota chip; handoff flow intact)', legacyQuotaCalls.length === 0)
  const beforeInbox = inboxCalls.length
  await ws.props.onHandoffImport({ group_id: gGroup.id, run_id: 'r-handoff', member_id: 'gemini', text: '导入的回复' })
  await vmDrain(ph.host, 4)
  await ws.props.onHandoffSkip({ group_id: gGroup.id, run_id: 'r-handoff', member_id: 'gemini' })
  await vmDrain(ph.host, 4)
  let retryRejected = false
  try { await ws.props.onHandoffRetry({ group_id: gGroup.id, run_id: 'r-handoff', member_id: 'gemini' }) } catch (e) { retryRejected = true }
  await vmDrain(ph.host, 4)
  check2('v5 page: import/skip/retry POST exact endpoints, same-origin JSON + x-dsh-employee-center, exact body, all refresh inbox', handoffCalls.length === 3 && handoffCalls[0].url === '/agy-panel/api/group/handoff/import' && handoffCalls[1].url === '/agy-panel/api/group/handoff/skip' && handoffCalls[2].url === '/agy-panel/api/group/handoff/retry' && handoffCalls.every(function (c) { return c.method === 'POST' && c.init.credentials === 'same-origin' && c.init.cache === 'no-store' && c.init.headers['content-type'] === 'application/json' && c.init.headers['x-dsh-employee-center'] === '1' && c.body.group_id === gGroup.id && c.body.run_id === 'r-handoff' && c.body.member_id === 'gemini' }) && handoffCalls[0].body.text === '导入的回复' && !Object.prototype.hasOwnProperty.call(handoffCalls[1].body, 'text') && retryRejected === true && inboxCalls.length >= beforeInbox + 3)
  const wsAfter = gPws(ph)
  check2('v5 page: failed retry does not fabricate success — waiting run/card state intact', !!wsAfter && wsAfter.props.group && wsAfter.props.group.activeRun && wsAfter.props.group.activeRun.status === 'waiting_handoff')
  ph.unmount()
})()

// --- v8 room model: fixed mode bar, room-level shared memory, legacy room -----
;(function () {
  const picked = []
  const rb1 = capture(h(T.RoomModeBar, { t: t, mode: 'dm:gemini', roomId: 'r-test', healthAvailable: true, groupRunning: false, onMode: function (m) { picked.push(m) }, sharedMemoryAction: h('button', { type: 'button' }, '共享记忆') }))
  const rbBtns1 = rb1.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-room-mode') !== -1 })
  const rbGroup = rbBtns1.filter(function (el) { return el.props.className.indexOf('ec-room-mode--group') !== -1 })[0]
  const rbGem = rbBtns1.filter(function (el) { return textOf(el) === 'Gemini' })[0]
  const rbCodex = rbBtns1.filter(function (el) { return textOf(el) === 'ChatGPT' })[0]
  const rbCodexDot = rbCodex ? findOne(rbCodex, function (el) { return el.type === T.PanelStatusDot }) : null
  if (rbGroup) rbGroup.props.onClick()
  check2('v8/v22 RoomModeBar: group + DeepSeek + Gemini + ChatGPT + 出差 DS (health on), neutral status dot when quota unknown, active pressed state, shared-memory action visible, click switches mode', rbBtns1.length === 5 && rb1.text.indexOf('群聊·全员') >= 0 && rb1.text.indexOf('ChatGPT') >= 0 && rb1.text.indexOf('出差 DS') >= 0 && rb1.text.indexOf('共享记忆') >= 0 && !!rbGem && rbGem.props['aria-pressed'] === 'true' && !!rbCodex && !!rbCodexDot && rbCodexDot.props.level === 'idle' && rbCodexDot.props.label === t('codexStatusUnknown') && picked.length === 1 && picked[0] === 'group')
  const rb2 = capture(h(T.RoomModeBar, { t: t, mode: 'dm:deepseek', roomId: 'r-test', healthAvailable: false, onMode: function () {}, sharedMemoryAction: null }))
  const rbBtns2 = rb2.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-room-mode') !== -1 })
  check2('v8/v22 RoomModeBar: unavailable 出差 DS is hidden (group+DS+Gemini+ChatGPT remain); no separate group-list/rail buttons embedded', rbBtns2.length === 4 && rb2.text.indexOf('出差 DS') === -1 && rb2.text.indexOf('ChatGPT') >= 0 && rb2.text.indexOf('共享记忆') === -1)
  // v22.2: the same status dot as the ChatGPT tab is now shown on DeepSeek and Gemini tabs too.
  const rb3 = capture(h(T.RoomModeBar, { t: t, mode: 'dm:gemini', roomId: 'r-test', healthAvailable: true, codexStatus: { level: 'ok', key: 'codexStatusOk' }, deepseekStatus: { level: 'busy', label: '工作中' }, geminiStatus: { level: 'idle', label: '空闲' }, onMode: function () {}, sharedMemoryAction: null }))
  const rb3Btns = rb3.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-room-mode') !== -1 })
  const rb3Ds = rb3Btns.filter(function (el) { return el.props.title === 'DeepSeek · 工作中' })[0] || null
  const rb3Gem = rb3Btns.filter(function (el) { return el.props.title === 'Gemini · 空闲' })[0] || null
  const rb3HostDot = function (level, label) { return rb3.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-codex-dot--' + level) !== -1 && el.props.title === label && el.props['aria-label'] === label && el.props['data-panel-status'] === level }) }
  const rb3CodexDot = rb3.hosts.filter(function (el) { return el.props['data-codex-status'] === 'ok' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-codex-dot--ok') !== -1 })[0] || null
  check2('v22 unified RoomModeBar dots: DeepSeek + Gemini tabs show the same ec-codex-dot as ChatGPT (busy pulse / green idle, tooltip carries state); all three tabs keep their dots',
    rb3Btns.length === 5 && !!rb3Ds && !!rb3Gem && textOf(rb3Ds) === 'DeepSeek' && textOf(rb3Gem) === 'Gemini'
    && rb3HostDot('busy', '工作中') && rb3HostDot('ok', '空闲') && !!rb3CodexDot)
})()

await (async function () {
  const pm = gPageMock()
  const ph = await mountPageHarness({ width: 1200, employee: 'deepseek', fetch: pm.fetch })
  await vmDrain(ph.host, 5)
  const bar0 = gRoomBar(ph)
  const pane0 = findOne(ph.host.output, function (el) { return el.type === T.SessionsPane && el.props.variant === 'inline' })
  const rid = bar0 ? bar0.props.roomId : ''
  const anchor = pane0 ? pane0.props.selectedId : ''
  const setupModeCallCount = pm.calls.filter(function (c) { return c.url.indexOf('/rooms/mode') !== -1 }).length
  check2('v8 native room switched to private dm:deepseek without creating hub/messages; group reads stay read-only GET', !!bar0 && bar0.props.mode === 'dm:deepseek' && !!rid && rid.indexOf('r-') === 0 && !!anchor && pm.calls.every(function (c) { return c.url.indexOf('/group/send') === -1 && c.url.indexOf('/group/create') === -1 && c.url.indexOf('/rooms/anchor') === -1 && (c.url.indexOf('/group/snapshot') === -1 || String((c.init && c.init.method) || c.method || 'GET').toUpperCase() === 'GET') }) && setupModeCallCount <= 1)
  if (bar0 && bar0.props.sharedMemoryAction) bar0.props.sharedMemoryAction.props.onClick()
  await vmDrain(ph.host, 10)
  const modeCall = pm.calls.filter(function (c) { return c.url.indexOf('/rooms/mode') !== -1 }).slice(-1)[0]
  const memDrawer = findOne(ph.host.output, function (el) { return el.type === T.GroupMemoryDrawer })
  check2('v8 room-level shared memory opens in dm mode: materializes only room metadata (no hub/anchor creation), drawer scoped to this room with save/delete handlers', !!modeCall && modeCall.method === 'POST' && modeCall.body.room_id === rid && modeCall.body.anchor_session_id === anchor && modeCall.body.mode === 'dm:deepseek' && !!memDrawer && memDrawer.props.open === true && memDrawer.props.groupId === rid && typeof memDrawer.props.onSaveMemory === 'function' && typeof memDrawer.props.onDeleteMemory === 'function' && pm.calls.every(function (c) { return c.url.indexOf('/group/send') === -1 && c.url.indexOf('/rooms/anchor') === -1 }))
  if (memDrawer) memDrawer.props.onClose()
  ph.unmount()
})()

await (async function () {
  const pm = gPageMock()
  const ph = await mountPageHarness({ width: 1200, employee: 'gemini', workspaces: workspacesState, fetch: pm.fetch })
  await vmDrain(ph.host, 5)
  const pane0 = findOne(ph.host.output, function (el) { return el.type === T.SessionsPane && el.props.variant === 'inline' })
  const treeRaw = pane0 ? JSON.stringify(pane0.props.tree) : ''
  const treeSections = pane0 && pane0.props.tree && Array.isArray(pane0.props.tree.sections) ? pane0.props.tree.sections : []
  const wsOwner = treeSections.filter(function (s) { return s && s.type === 'workspace' && Array.isArray(s.rows) && s.rows.some(function (r) { return r && r.session && r.session.id === 'room:' + gGroup.id }) })[0]
  const ungroupedSec = treeSections.filter(function (s) { return s && s.type === 'ungrouped' })[0]
  const inUngrouped = !!(ungroupedSec && Array.isArray(ungroupedSec.rows) && ungroupedSec.rows.some(function (r) { return r && r.session && r.session.id === 'room:' + gGroup.id }))
  check2('v8 migrated legacy room appears in the unified session tree by its cwd workspace (one room row, not in ungrouped)', !!pane0 && !!wsOwner && wsOwner.path === 'C:\\w\\proj' && treeRaw.indexOf(gGroup.name) !== -1 && inUngrouped === false)
  if (pane0) pane0.props.onSelect('room:' + gGroup.id)
  await vmDrain(ph.host, 12)
  const barG = gRoomBar(ph)
  const wsG = gPws(ph)
  check2('v8 selecting migrated room opens its group mode with original group id/history and no new hub or anchor', !!barG && barG.props.mode === 'group' && barG.props.roomId === gGroup.id && !!wsG && wsG.props.group && wsG.props.group.id === gGroup.id && pm.calls.every(function (c) { return c.url.indexOf('/rooms/anchor') === -1 && c.url.indexOf('/group/create') === -1 && c.url.indexOf('/group/send') === -1 }))
  if (barG) barG.props.onMode('dm:deepseek')
  await vmDrain(ph.host, 12)
  const anchorCall = pm.calls.filter(function (c) { return c.url.indexOf('/rooms/anchor') !== -1 })[0]
  const barD = gRoomBar(ph)
  const paneD = findOne(ph.host.output, function (el) { return el.type === T.SessionsPane && el.props.variant === 'inline' })
  const anchorId = paneD ? paneD.props.selectedId : ''
  check2('v8 legacy room first private use claims one anchor (idempotent request) and stays one room row while entering dm:deepseek', !!anchorCall && anchorCall.method === 'POST' && anchorCall.body.room_id === gGroup.id && !!barD && barD.props.mode === 'dm:deepseek' && barD.props.roomId === gGroup.id && anchorId === 'session-claimed-anchor' && ph.storage.get('ec.last.employee.v1') === 'deepseek')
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
check2('v9 Gemini composer: without usage the dock still renders reserved empty row (aria-hidden) and shows no fake metrics', !!v9GemEmptyDock && v9GemEmptyDock.props['aria-hidden'] === 'true' && v9GemEmptyDock.props.children === null && v9GemNoUsage.text.indexOf('tok') === -1 && v9GemNoUsage.text.indexOf('缓存命中') === -1)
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

const v13ArchivedCalls = []
const v13MenuCalls = []
const v13Cap = capture(h(T.SessionsPane, Object.assign({}, rowProps, {
  variant: 'inline',
  onCollapse: function () {},
  onArchiveSession: function (s) { v13ArchivedCalls.push(s.id) },
  onOpenSessionMenu: function (id, title, pt) { v13MenuCalls.push({ id: id, title: title, pt: pt }); return true },
})))
const v13ArcBtns = v13Cap.hosts.filter(function (el) { return el.type === 'button' && el.props['aria-label'] === '归档会话' })
const v13MoreBtns = v13Cap.hosts.filter(function (el) { return el.type === 'button' && el.props['aria-label'] === '更多操作' })
const v13RowDivs = v13Cap.hosts.filter(function (el) { return el.type === 'div' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-session ') === 0 })
if (v13ArcBtns[0]) v13ArcBtns[0].props.onClick({ stopPropagation: function () {} })
if (v13MoreBtns[0]) v13MoreBtns[0].props.onClick({ stopPropagation: function () {}, clientX: 120, clientY: 220 })
if (v13RowDivs[0] && typeof v13RowDivs[0].props.onContextMenu === 'function') v13RowDivs[0].props.onContextMenu({ clientX: 88, clientY: 166, preventDefault: function () {} })
check2('v13 SessionsPane archive + more (...) buttons + right-click native session context menu', v13ArcBtns.length > 0 && v13MoreBtns.length > 0 && v13ArchivedCalls.length === 1 && v13MenuCalls.length === 2 && v13MenuCalls[1].pt.x === 88 && v13MenuCalls[1].pt.y === 166)

const v9GroupCapture = capture(h(T.GroupComposer, gToneCompWorkProps))
const v9GroupSelHost = v9GroupCapture.hosts.filter(function (el) { return el.type === 'select' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-model-select') !== -1 })[0]
const v9GroupDockHost = v9GroupCapture.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-native-composer-dock') !== -1 })[0]
const v9GroupSendHost = v9GroupCapture.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-send-btn') !== -1 })[0]
const v9GroupOptions = v9GroupSelHost && v9GroupSelHost.props.children ? v9GroupSelHost.props.children.filter(Boolean).map(function (o) { return o.props && o.props.value }) : []
check2('v9 group composer: bottom-right model seat offers auto/DeepSeek/intranet/Gemini, has voice mic + icon send, and an empty reserved metrics dock', !!v9GroupSelHost && v9GroupSelHost.props.value === 'auto' && v9GroupOptions.indexOf('auto') >= 0 && v9GroupOptions.indexOf('deepseek') >= 0 && v9GroupOptions.indexOf('intranet') >= 0 && v9GroupOptions.indexOf('gemini') >= 0 && v9GroupCapture.hosts.some(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-composer-mic') !== -1 }) && !!v9GroupSendHost && v9GroupSendHost.props['aria-label'] === '发送' && !!v9GroupDockHost && v9GroupDockHost.props['aria-hidden'] === 'true' && v9GroupDockHost.props.children == null)

await (async function () {
  const sends = []
  const host = mountManual(T.GroupComposer, {
    t: t, group: Object.assign({}, gGroup, { clarifyBeforeStart: false }), toneMode: 'work',
    onSend: function (payload) { sends.push(payload); return Promise.resolve({ ok: true }) },
    onPreflight: function () { return Promise.resolve({ ok: true, needsClarification: false, questions: [], assumptions: [] }) },
    onPreflightDone: function () {}, onDismissPreflight: function () { return Promise.resolve({ ok: true }) }, pendingPreflight: null, restoreTick: 0,
  })
  host.flush()
  const ta = function () { return findEls(host.output, function (el) { return el.type === 'textarea' })[0] }
  const sel = function () { return findEls(host.output, function (el) { return el.type === 'select' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-model-select') !== -1 })[0] }
  const send = function () { return findEls(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-send-btn') !== -1 })[0] }
  ta().props.onChange({ target: { value: '只让 Gemini 回答这个问题' } }); host.flush()
  sel().props.onChange({ target: { value: 'gemini' } }); host.flush()
  check2('v9 group model seat: choosing Gemini enters manual single-member mode (route preview no longer auto)', sel().props.value === 'gemini' && treeText(host.output).indexOf('手动指定') >= 0)
  send().props.onClick(); await settle(0); host.flush()
  const pGem = sends[sends.length - 1] || {}
  check2('v9 group model seat: Gemini choice reaches /send as override {members:[gemini], deepseekChannel:local}', !!pGem.override && pGem.override.members.join(',') === 'gemini' && pGem.override.deepseekChannel === 'local' && pGem.group_id === gGroup.id)
  ta().props.onChange({ target: { value: '只让出差 DS 查这个' } }); host.flush()
  sel().props.onChange({ target: { value: 'intranet' } }); host.flush()
  send().props.onClick(); await settle(0); host.flush()
  const pIntra = sends[sends.length - 1] || {}
  check2('v9 group model seat: intranet choice reaches /send as DeepSeek override with deepseekChannel intranet', !!pIntra.override && pIntra.override.members.join(',') === 'deepseek' && pIntra.override.deepseekChannel === 'intranet')
  ta().props.onChange({ target: { value: '自动分工就好' } }); host.flush()
  sel().props.onChange({ target: { value: 'auto' } }); host.flush()
  send().props.onClick(); await settle(0); host.flush()
  const pAuto = sends[sends.length - 1] || {}
  check2('v9 group model seat: choosing Auto clears manual override again; /send carries no override', sel().props.value === 'auto' && !pAuto.override && pAuto.group_id === gGroup.id && pAuto.text === '自动分工就好')
  host.unmount()
})()

await (async function () {
  const pm = gPageMock()
  const ph = await mountPageHarness({ width: 1200, employee: 'deepseek', workspaces: workspacesState, fetch: pm.fetch })
  await vmDrain(ph.host, 5)
  const pane = findOne(ph.host.output, function (el) { return el.type === T.SessionsPane && el.props.variant === 'inline' })
  if (pane) {
    const cap = capture(h(T.SessionsPane, pane.props))
    const heads = cap.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-ws-group-head') !== -1 })
    const head = heads[0]
    const toggle = head && findOne(head, function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-ws-toggle') !== -1 })
    const calls = []
    const origToggle = pane.props.onToggleWorkspace
    pane.props.onToggleWorkspace = function (id) { calls.push(id) }
    // capture again with the spy installed
    const cap2 = capture(h(T.SessionsPane, pane.props))
    const head2 = cap2.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-ws-group-head') !== -1 })[0]
    let prevented = false
    if (head2 && typeof head2.props.onDoubleClick === 'function') head2.props.onDoubleClick({ preventDefault: function () { prevented = true } })
    let stopped = false
    const toggle2 = cap2.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-ws-toggle') !== -1 })[0]
    if (toggle2 && typeof toggle2.props.onDoubleClick === 'function') toggle2.props.onDoubleClick({ stopPropagation: function () { stopped = true } })
    pane.props.onToggleWorkspace = origToggle
    check2('v9 directory double-click: workspace header dblclick calls onToggleWorkspace once (no text selection) while triangle dblclick only stops propagation', !!head && !!toggle && calls.length === 1 && prevented === true && stopped === true)
    check2('v9 directory double-click helper edges: head handler guards missing toggle and triangle handler calls stopPropagation', prevented === true && stopped === true && calls.length === 1)
  } else { check2('v9 directory double-click: workspace pane present', false); check2('v9 directory double-click helper edges', false) }
  ph.unmount()
})()

await (async function () {
  const freshSessions = JSON.parse(JSON.stringify(sessionsState))
  let newSeq = 0
  let startCalls = 0
  const pm = gPageMock({ state: { newRoom: function (body) {
    newSeq += 1
    const sid = 'session-new-room-' + newSeq
    freshSessions.ids.push(sid)
    freshSessions.byId[sid] = { id: sid, displayTitle: '', title: '', cwd: 'C:\\w\\proj', running: false, blank: true, updatedAt: Date.now(), retainedBy: {}, origin: 'standard', projectionValues: {} }
    return vmJsonResponse(200, { ok: true, anchor_session_id: sid, session_id: sid, cwd: 'C:\\w\\proj' })
  } } })
  const ph = await mountPageHarness({ width: 1200, employee: 'deepseek', workspaces: workspacesState, sessions: freshSessions, fetch: pm.fetch })
  ph.props.startSession = function () { startCalls += 1 }
  await vmDrain(ph.host, 5)
  const pane0 = findOne(ph.host.output, function (el) { return el.type === T.SessionsPane && el.props.variant === 'inline' })
  const bar0 = gRoomBar(ph)
  check2('v9 embedded new conversation: sessions pane exposes the New conversation action', !!pane0 && typeof pane0.props.onNewRoom === 'function' && pane0.props.newRoomBusy === false)
  if (pane0) pane0.props.onNewRoom()
  await vmDrain(ph.host, 15)
  const newCall = pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/rooms/new') !== -1 })[0]
  const pane1 = findOne(ph.host.output, function (el) { return el.type === T.SessionsPane && el.props.variant === 'inline' })
  const bar1 = gRoomBar(ph)
  const sid1 = pane1 ? pane1.props.selectedId : ''
  check2('v9 embedded new conversation: POST /rooms/new carries current room context and credentials, selects the fresh native session inside the employee center, never calls uiWorkspace.startSession', !!newCall && newCall.method === 'POST' && newCall.init.credentials === 'same-origin' && newCall.init.cache === 'no-store' && newCall.init.headers['x-dsh-employee-center'] === '1' && newCall.body.source_session_id === 'sess-1' && startCalls === 0 && sid1 === 'session-new-room-1' && !!bar1 && bar1.props.roomId === T.roomIdForAnchor('session-new-room-1') && bar1.props.mode === 'dm:deepseek' && ph.storage.get('ec.last.employee.v1') === 'deepseek')
  // New room from group mode keeps the unified room's group mode and lazily materializes only its metadata.
  if (bar1) bar1.props.onMode('group')
  await vmDrain(ph.host, 14)
  const paneG = findOne(ph.host.output, function (el) { return el.type === T.SessionsPane && el.props.variant === 'inline' })
  if (paneG) paneG.props.onNewRoom()
  await vmDrain(ph.host, 16)
  const pane2 = findOne(ph.host.output, function (el) { return el.type === T.SessionsPane && el.props.variant === 'inline' })
  const bar2 = gRoomBar(ph)
  const sid2 = pane2 ? pane2.props.selectedId : ''
  const newCalls = pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/rooms/new') !== -1 })
  check2('v9 embedded new conversation in group mode: stays in group mode on the fresh room, carries anchor context, and never jumps to native new page', newCalls.length === 2 && sid2 === 'session-new-room-2' && !!bar2 && bar2.props.mode === 'group' && bar2.props.roomId === T.roomIdForAnchor('session-new-room-2') && startCalls === 0 && newCalls[1].body.source_session_id === 'session-new-room-1')
  ph.unmount()
})()

await (async function () {
  const created = []
  const workspaces = { ...workspacesState, items: [
    { ...workspacesState.items[0], sessionIds: ['sess-1'] },
    { workspaceId: 'ws-2', title: 'Second', path: 'D:/second', sessionIds: ['sess-2'] },
  ] }
  const ph = await mountPageHarness({
    width: 1200, employee: 'deepseek', workspaces, sessions: sessionsState, fetch: gPageMock().fetch,
    createSession: async opts => { created.push(opts.workspaceId); return 'fresh-' + created.length },
    archiveSession: async (sid, opts) => {
      if (!opts?.stopActivity) throw new Error('workspace/session-active')
    },
  })
  const pane = () => findOne(ph.host.output, el => el.type === T.SessionsPane && el.props.variant === 'inline').props
  await vmDrain(ph.host, 5)
  pane().onArchiveSession({ id: 'sess-2' })
  await vmDrain(ph.host, 5)
  check2('P6 active session confirmation does not mint a room', created.length === 0)
  pane().onArchiveSession({ id: 'sess-2' }, { stopActivity: true })
  await vmDrain(ph.host, 10)
  check2('P6 last archive creates and selects in same workspace', created.join() === 'ws-2' && pane().selectedId === 'fresh-1')
  await pane().onNewRoom({ workspaceId: 'ws-1' })
  await vmDrain(ph.host, 10)
  check2('P6 explicit workspace overrides current workspace', created.join() === 'ws-2,ws-1')
  ph.unmount()
})()

await (async function () {
  const freshSessions = JSON.parse(JSON.stringify(sessionsState))
  const createCalls = []
  let startCalls = 0
  const pm = gPageMock()
  const ph = await mountPageHarness({
    width: 1200, employee: 'deepseek', workspaces: workspacesState, sessions: freshSessions, fetch: pm.fetch,
    createSession: async function (opts) {
      createCalls.push(opts)
      const sid = 'session-native-created'
      freshSessions.ids.push(sid)
      freshSessions.byId[sid] = { id: sid, displayTitle: '', title: '', cwd: 'C:\\w\\proj', running: false, blank: true, updatedAt: Date.now(), retainedBy: {}, origin: 'standard', projectionValues: {} }
      return sid
    },
  })
  ph.props.startSession = function () { startCalls += 1 }
  await vmDrain(ph.host, 5)
  const pane0 = findOne(ph.host.output, function (el) { return el.type === T.SessionsPane && el.props.variant === 'inline' })
  if (pane0) pane0.props.onNewRoom()
  await vmDrain(ph.host, 16)
  const pane1 = findOne(ph.host.output, function (el) { return el.type === T.SessionsPane && el.props.variant === 'inline' })
  const bar1 = gRoomBar(ph)
  const sid1 = pane1 ? pane1.props.selectedId : ''
  check2('v9 embedded new conversation prefers injected ISessions.create({workspaceId}) without fallback route or openSession/startSession, keeps employee center in dm:deepseek', createCalls.length === 1 && createCalls[0].workspaceId === 'ws-1' && startCalls === 0 && pm.calls.every(function (c) { return c.url.indexOf('/rooms/new') === -1 }) && sid1 === 'session-native-created' && !!bar1 && bar1.props.roomId === T.roomIdForAnchor('session-native-created') && bar1.props.mode === 'dm:deepseek')
  ph.unmount()
})()

await (async function () {
  // Blocker regression (Gemini review): a native anchor that stays blank because
  // the room only has Gemini/group/intranet history must remain in the unified
  // sidebar after the user selects another session.
  const shared = JSON.parse(JSON.stringify(sessionsState))
  const ws = JSON.parse(JSON.stringify(workspacesState))
  const blankRoomAnchor = 'session-blank-room-anchor'
  const blankBoundAnchor = 'session-blank-bound-anchor'
  for (const id of [blankRoomAnchor, blankBoundAnchor]) {
    shared.ids.push(id)
    shared.byId[id] = { id: id, displayTitle: '', title: '', cwd: 'C:\\w\\proj', running: false, blank: true, updatedAt: Date.now(), retainedBy: {}, origin: 'standard', projectionValues: {} }
    ws.items[0].sessionIds.push(id)
  }
  const nowIso2 = new Date().toISOString()
  T.applyBindingsSummary({ ok: true, bindings: { [blankBoundAnchor]: { bound: true, excerpt: 'Gemini 仅单聊历史', running: false, active_turn_id: null, model: 'gemini-4-neon-high', updated_at: nowIso2, conversation_id: 'c-blank' } } })
  const roomIdBlank = T.roomIdForAnchor(blankRoomAnchor)
  const pm = gPageMock({ state: { rooms: [{ id: roomIdBlank, title: 'Gemini 活跃房间', name: 'Gemini 活跃房间', kind: 'native', anchorSessionId: blankRoomAnchor, lastMode: 'dm:gemini', cwd: 'C:\\w\\proj', updatedAt: Date.now(), createdAt: Date.now(), lastMessagePreview: '群聊历史', activeRunStatus: null }], hiddenSessionIds: [] } })
  const ph = await mountPageHarness({ width: 1200, employee: 'deepseek', workspaces: ws, sessions: shared, fetch: pm.fetch })
  await vmDrain(ph.host, 6)
  const pane = findOne(ph.host.output, function (el) { return el.type === T.SessionsPane && el.props.variant === 'inline' })
  const treeRaw = pane ? JSON.stringify(pane.props.tree) : ''
  check2('v9 blank-anchor keepalive: blank anchors with a room record or Gemini binding stay in the sidebar even while another session is selected', !!pane && pane.props.selectedId === 'sess-1' && treeRaw.indexOf(blankRoomAnchor) >= 0 && treeRaw.indexOf(blankBoundAnchor) >= 0)
  ph.unmount()
  T.applyBindingsSummary({ ok: true, bindings: {} })
})()

await (async function () {
  // If a future/different create implementation ever returns the current or an
  // already-occupied anchor, newRoom must bypass reuse with /api/rooms/new.
  const freshSessions = JSON.parse(JSON.stringify(sessionsState))
  const pm = gPageMock({ state: { newRoom: function () {
    const sid = 'session-fresh-fallback'
    freshSessions.ids.push(sid)
    freshSessions.byId[sid] = { id: sid, displayTitle: '', title: '', cwd: 'C:\\w\\proj', running: false, blank: true, updatedAt: Date.now(), retainedBy: {}, origin: 'standard', projectionValues: {} }
    return vmJsonResponse(200, { ok: true, anchor_session_id: sid, session_id: sid, cwd: 'C:\\w\\proj' })
  } } })
  const ph = await mountPageHarness({
    width: 1200, employee: 'deepseek', workspaces: workspacesState, sessions: freshSessions, fetch: pm.fetch,
    createSession: async function () { return 'sess-1' },
  })
  await vmDrain(ph.host, 5)
  const pane0 = findOne(ph.host.output, function (el) { return el.type === T.SessionsPane && el.props.variant === 'inline' })
  if (pane0) pane0.props.onNewRoom()
  await vmDrain(ph.host, 16)
  const pane1 = findOne(ph.host.output, function (el) { return el.type === T.SessionsPane && el.props.variant === 'inline' })
  const bar1 = gRoomBar(ph)
  const fallbackCall = pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/rooms/new') !== -1 })[0]
  check2('v9 new conversation defensive fallback: if native create returns the current/occupied anchor, Host /rooms/new mints a fresh session and the old room is not adopted or overwritten', !!fallbackCall && fallbackCall.method === 'POST' && !!pane1 && pane1.props.selectedId === 'session-fresh-fallback' && !!bar1 && bar1.props.roomId === T.roomIdForAnchor('session-fresh-fallback') && bar1.props.mode === 'dm:deepseek')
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

expect('v10 deepSeekModelChoices: provider optgroups, model+effort options, current value resolves default effort, empty catalog safe', (function () {
  const state = { current: { provider: 'deepseek-account', model: 'deepseek-flash' }, groups: [{ id: 'deepseek-account', name: 'DeepSeek', models: [{ id: 'deepseek-flash', name: 'DeepSeek Flash', reasoning: { defaultEffort: 'high', efforts: [{ id: 'high', name: 'High' }, { id: 'medium', name: 'Medium' }] } }] }] }
  const c = T.deepSeekModelChoices(state)
  const empty = T.deepSeekModelChoices(null)
  const sep = '\u0001'
  return c.groups.length === 1 && c.groups[0].label === 'DeepSeek' && c.groups[0].options.length === 2 && c.groups[0].options[0].label === 'DeepSeek Flash · High' && c.groups[0].options[1].label === 'DeepSeek Flash · Medium' && c.currentValue === 'deepseek-account' + sep + 'deepseek-flash' + sep + 'high' && empty.groups.length === 0 && empty.currentValue === ''
})())

await (async function () {
  const selectCalls = []
  const setDraftCalls = []
  let submitCalls = 0
  const stopCalls = []
  const snap = { current: { provider: 'deepseek-account', model: 'deepseek-flash' }, groups: [{ id: 'deepseek-account', name: 'DeepSeek', models: [{ id: 'deepseek-flash', name: 'DeepSeek Flash', reasoning: { defaultEffort: 'high', efforts: [{ id: 'high', name: 'High' }, { id: 'medium', name: 'Medium' }] } }] }] }
  let selectFail = false
  const directory = { store: { getSnapshot: function () { return snap }, subscribe: function () { return function () {} } }, load: function () { return Promise.resolve() }, select: function (sel) { selectCalls.push(sel); return Promise.resolve(selectFail ? { ok: false, error: { message: '会话正在运行，暂时不能切模型' } } : { ok: true }) } }
  const baseProps = {
    t: t, sessionId: 'sess-1', inputState: { draft: '你好', phase: 'plain' },
    inputActions: { setDraft: function (v) { setDraftCalls.push(v) }, submit: function () { submitCalls += 1 } },
    running: false, stopSession: function (id) { stopCalls.push(id); return Promise.resolve() },
    getModelDirectory: function () { return directory }, voiceAvailable: function () { return false }, voiceTranscribe: function () { return Promise.resolve({ ok: true, value: { text: '' } }) },
  }
  const host = mountManual(T.DeepSeekComposer, baseProps)
  host.flush(); await settle(0); host.flush()
  const ta = function () { return findEls(host.output, function (el) { return el.type === 'textarea' })[0] }
  const sel = function () { return findEls(host.output, function (el) { return el.type === 'select' })[0] }
  const btn = function (cls) { return findEls(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf(cls) !== -1 })[0] }
  const sep = '\u0001'
  check2('v10 DeepSeek composer: same native-like card/dock DOM as Gemini/group, controlled by DSH input state, catalog select shows provider optgroups and real default effort', !!ta() && ta().props.value === '你好' && !!sel() && sel().props.value === 'deepseek-account' + sep + 'deepseek-flash' + sep + 'high' && treeText(host.output).indexOf('DeepSeek Flash · High') >= 0 && host.output.props.children.length === 2 && host.output.props.children[0].props.className.indexOf('ec-composer ec-native-card') !== -1)
  ta().props.onChange({ target: { value: '改成这样' } })
  check2('v10 DeepSeek composer: typing writes through inputActions.setDraft (DSH input machine is source of truth)', setDraftCalls.length === 1 && setDraftCalls[0] === '改成这样')
  btn('ec-send-btn').props.onClick()
  let prevented = false, stopped = false
  ta().props.onKeyDown({ key: 'Enter', shiftKey: false, preventDefault: function () { prevented = true }, stopPropagation: function () { stopped = true } })
  ta().props.onKeyDown({ key: 'Enter', shiftKey: true })
  check2('v10 DeepSeek composer: click and plain Enter submit through inputActions.submit once each; Shift+Enter does not submit; Enter prevents native/default shortcut double send', submitCalls === 2 && prevented === true && stopped === true)
  const mediumValue = 'deepseek-account' + sep + 'deepseek-flash' + sep + 'medium'
  sel().props.onChange({ target: { value: mediumValue } })
  await settle(0)
  check2('v10 DeepSeek composer: model/effort choice calls the real per-session ModelDirectory.select with provider/model/reasoningEffort', selectCalls.length === 1 && selectCalls[0].provider === 'deepseek-account' && selectCalls[0].model === 'deepseek-flash' && selectCalls[0].reasoningEffort === 'medium')
  selectFail = true
  sel().props.onChange({ target: { value: mediumValue } })
  await settle(0); host.flush()
  check2('v10 DeepSeek composer: resolved {ok:false} from ModelDirectory.select is shown as a controlled model error, not silently swallowed', selectCalls.length === 2 && treeText(host.output).indexOf('会话正在运行，暂时不能切模型') >= 0)
  host.update(Object.assign({}, baseProps, { inputState: { draft: '/model', phase: 'claimed' }, running: false }))
  host.flush()
  const claimedSend = btn('ec-send-btn')
  check2('v10 DeepSeek composer: claimed command state is NOT treated as submitting; send stays enabled and not aria-busy', !!claimedSend && claimedSend.props.disabled === false && claimedSend.props['aria-busy'] === undefined)
  host.update(Object.assign({}, baseProps, { inputState: { draft: '', phase: 'plain' }, running: true }))
  host.flush()
  const stopBtn = btn('ec-stop-btn')
  if (stopBtn) stopBtn.props.onClick()
  await settle(0)
  check2('v10 DeepSeek composer: running with an empty draft shows our round Stop button and stops through the session conversation.cancel bridge', !!stopBtn && stopBtn.props['aria-label'] === '停止' && stopCalls.length === 1 && stopCalls[0] === 'sess-1')
  host.update(Object.assign({}, baseProps, { inputState: { draft: '发送中', phase: 'sending' }, running: false }))
  host.flush()
  const busySend = btn('ec-send-btn')
  check2('v10 DeepSeek composer: DSH submitting/sending phase disables Send and marks aria-busy', !!busySend && busySend.props.disabled === true && busySend.props['aria-busy'] === 'true')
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
  const dsHost = mountManual(T.DeepSeekComposer, {
    t: t, sessionId: 'sess-1', inputState: { draft: '', phase: 'plain' }, inputActions: { setDraft: function () {}, submit: function () {} },
    running: false, getModelDirectory: function () { return null }, voiceAvailable: function () { return false }, voiceTranscribe: function () { return Promise.resolve({ ok: true, value: { text: '' } }) },
  })
  dsHost.flush()
  const dsTa = findEls(dsHost.output, function (el) { return el.type === 'textarea' })[0]
  const grpTa = v9GroupCapture.hosts.filter(function (el) { return el.type === 'textarea' })[0]
  check2('v11 composer placeholders distinguish employees: DeepSeek shows 给 DeepSeek 发消息…, Gemini shows 给 Gemini 发消息…, group keeps @DeepSeek/@Gemini prompt', !!gemTa && gemTa.props.placeholder === '给 Gemini 发消息…' && gemTa.props['aria-label'] === '给 Gemini 发消息…' && !!dsTa && dsTa.props.placeholder === '给 DeepSeek 发消息…' && dsTa.props['aria-label'] === '给 DeepSeek 发消息…' && !!grpTa && grpTa.props.placeholder.indexOf('@DeepSeek / @Gemini') >= 0)
  dsHost.unmount()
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
  check2('v12 DeepSeekWorkspaceNative topbar has no redundant +New button', dsTopbarCap.text.indexOf('新建对话') === -1 && dsTopbarCap.text.indexOf('原生详情 / 轨迹 ↗') >= 0)
})()

let failed = 0
// --- v16: default group view, synthesis executor option, panel-jump probe ---
await (async function () {
  const pm = gPageMock()
  const ph = await mountPageHarness({ width: 1200, employee: 'deepseek', fetch: pm.fetch, groupDefault: true })
  await vmDrain(ph.host, 14)
  const bar = findOne(ph.host.output, function (el) { return el.type === T.RoomModeBar })
  const ws = findOne(ph.host.output, function (el) { return el.type === T.GroupWorkspace })
  check2('v16 page default: employee center opens directly in GROUP mode (no private-tab click, room selected)', !!bar && bar.props.mode === 'group' && !!ws && !!bar.props.roomId && bar.props.roomId.indexOf('r-') === 0 && !!ws.props.group && ws.props.group.id === bar.props.roomId)
  ph.unmount()
})()

await (async function () {
  const fDefault = T.groupDistributionForm({})
  const fDs = T.groupDistributionForm({ synthesisExecutor: 'deepseek' })
  check2('v21 synthesis executor & timeout form: defaults to gemini + unlimited, deepseek preserved, invalid falls back gemini', fDefault.synthesisExecutor === 'gemini' && fDefault.memberTimeoutUnlimited === true && fDs.synthesisExecutor === 'deepseek' && T.groupDistributionForm({ synthesisExecutor: 'other' }).synthesisExecutor === 'gemini')
  const calls = []
  const base = Object.assign({}, gGroup, { synthesis: true, synthesisExecutor: 'gemini', memberTimeoutSec: 600 })
  const host = mountManual(T.GroupDistributionDrawerInner, {
    t: t, open: true, group: base, onClose: function () {},
    onSave: function (p) {
      calls.push(p)
      if (p && p.resetDefaults) return Promise.resolve(Object.assign({}, gGroup, { synthesisExecutor: 'gemini', memberTimeoutSec: null }))
      return Promise.resolve(Object.assign({}, base, p, { members: p.members || base.members }))
    },
  })
  host.flush()
  const btnByText = function (txt) { return findEls(host.output, function (el) { return el.type === 'button' && textOf(el) === txt })[0] }
  const execSelect = function () { return findEls(host.output, function (el) { return el.type === 'select' && Array.isArray(el.props.children) && el.props.children.some(function (o) { return o && o.props && (o.props.value === 'deepseek' || o.props.value === 'gemini') }) })[0] }
  check2('v16 distribution drawer: shows 整合执行者 selector with both DeepSeek/Gemini options, Gemini selected + hint', !!execSelect() && execSelect().props.value === 'gemini' && execSelect().props.children.some(function (o) { return o.props.value === 'deepseek' && textOf(o) === 'DeepSeek' }) && execSelect().props.children.some(function (o) { return o.props.value === 'gemini' && textOf(o) === 'Gemini' }) && treeText(host.output).indexOf('整合执行者') >= 0 && treeText(host.output).indexOf('自动整合和「整合本轮」都由所选成员执行') >= 0)
  execSelect().props.onChange({ target: { value: 'deepseek' } })
  host.flush()
  btnByText('保存分工').props.onClick()
  await settle(0); host.flush()
  check2('v16 distribution save: synthesisExecutor=deepseek sent alongside authorized fields', calls.length === 1 && calls[0].synthesisExecutor === 'deepseek' && calls[0].synthesis === true && !Object.prototype.hasOwnProperty.call(calls[0], 'hubSessionId') && !Object.prototype.hasOwnProperty.call(calls[0], 'cwd'))
  btnByText('恢复默认').props.onClick()
  await settle(0); host.flush()
  check2('v21 distribution resetDefaults: restores synthesisExecutor=gemini in the form; reset payload stays {group_id,resetDefaults}', calls.length === 2 && Object.keys(calls[1]).sort().join(',') === 'group_id,resetDefaults' && execSelect().props.value === 'gemini')
  host.unmount()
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
  const rc = capture(h(T.GroupRunCard, { t: t, group: grpGem, run: gemSynthRun, messages: msgs, codes: new Map(), claimErrors: new Map(), now: gNow, terminal: true, onOpenHub: function () {}, onLoadMemories: function () {} }))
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
  const runTrace = Object.assign({}, gRunDoneMember, {
    id: 'r-v17-trace',
    contextTraces: {
      deepseek: {
        version: 1, channel: 'intranet',
        memory: { ids: ['gmem-1'], snapshots: [{ id: 'gmem-1', title: '项目约定', scope: 'group:g-abc123', chars: 12 }], chars: 20 },
        recent: { hot: { turnIds: ['r-a'], messageIds: ['m-a', 'm-b'], truncatedMessageIds: ['m-b'], omittedCount: 1, chars: 100 }, cards: { turnIds: ['r-old1', 'r-old2'], omittedCount: 2, chars: 80 }, expanded: [{ messageId: 'm-old', reason: 'cited' }], chars: 200 },
        profile: { confirmed: 2, inferred: 0, rulesOnly: true }, taskChars: 12, totalChars: 250,
      },
      gemini: {
        version: 1, channel: 'agy',
        memory: { ids: ['gmem-1', 'gmem-2'], snapshots: [{ id: 'gmem-1', title: '项目约定', scope: 'group:g-abc123', chars: 12 }, { id: 'gmem-2', title: '全局规范', scope: 'global', chars: 8 }], chars: 30 },
        recent: { hot: { turnIds: ['r-a'], messageIds: ['m-a'], truncatedMessageIds: [], omittedCount: 0, chars: 60 }, cards: { turnIds: [], omittedCount: 0, chars: 0 }, expanded: [], chars: 60 },
        profile: { confirmed: 3, inferred: 0, rulesOnly: false }, taskChars: 12, totalChars: 100,
      },
    },
  })
  const host = mountManual(T.GroupRunCard, { t: t, group: gGroup, run: runTrace, messages: [], codes: new Map(), claimErrors: new Map(), now: gNow, onOpenHub: function () {}, onLoadMemories: function () {}, onReload: function () {} })
  host.flush()
  const traceBtn = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-context-btn') !== -1 })
  check2('v17 run card: per-member context trace button present; old 本轮记忆 label removed', !!traceBtn && treeText(host.output).indexOf('本轮带入（按成员）') >= 0 && treeText(host.output).indexOf('本轮记忆（') === -1)
  if (traceBtn) traceBtn.props.onClick()
  host.flush()
  const openText = treeText(host.output)
  const dsNode = findOne(host.output, function (el) { return el.props && el.props['data-member-id'] === 'deepseek' })
  const gmNode = findOne(host.output, function (el) { return el.props && el.props['data-member-id'] === 'gemini' })
  const dsText = dsNode ? treeText(dsNode) : ''
  const gmText = gmNode ? treeText(gmNode) : ''
  check2('v17 context trace: per-member shared memory totals, hot-original truncation/omission, profile counts rendered', openText.indexOf('共享记忆 1 条 · 回合卡 2 张 · 原文 1 条') >= 0 && openText.indexOf('最近原文 2 条（截断 1 条）') >= 0 && openText.indexOf('省略 3 条') >= 0 && openText.indexOf('关于你：已确认 2 条') >= 0 && openText.indexOf('项目约定') >= 0)
  check2('v17 context trace: mixed-channel members show their own memory snapshots (intranet DeepSeek lacks global memory; Gemini has it)', dsText.indexOf('项目约定') >= 0 && dsText.indexOf('全局规范') === -1 && gmText.indexOf('全局规范') >= 0 && gmText.indexOf('项目约定') >= 0 && gmText.indexOf('关于你：已确认 3 条') >= 0)
  host.unmount()
})()

await (async function () {
  let cited = null
  const turns = [{ turnId: 'r-turn-card', status: 'done', userModelTextExcerpt: '原始需求摘要', members: [{ memberId: 'deepseek', displayName: 'DeepSeek', status: 'done', localSummary: '结论摘要', messageId: 'm-full-1', textLength: 40 }], synthesisRef: null }]
  const messages = [{ id: 'm-full-1', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: '规划', text: '结论摘要和完整原文细节', runId: 'r-turn-card', status: 'done' }]
  const host = mountManual(T.GroupTurnCards, { t: t, turns: turns, messages: messages, citedIds: [], onCite: function (ref) { cited = ref } })
  host.flush()
  const toggle = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-turn-cards-toggle') !== -1 })
  check2('v17 turn cards UI: toggle shows count; collapsed initially', !!toggle && treeText(host.output).indexOf('回合卡（1）') >= 0 && treeText(host.output).indexOf('结论摘要') === -1)
  if (toggle) toggle.props.onClick()
  host.flush()
  let text = treeText(host.output)
  check2('v17 turn cards UI: card shows user excerpt + member local summary (not full original yet)', text.indexOf('回合 r-turn-card') >= 0 && text.indexOf('原始需求摘要') >= 0 && text.indexOf('结论摘要') >= 0 && text.indexOf('完整原文细节') === -1 && text.indexOf('展开原文') >= 0 && text.indexOf('带入原文') >= 0)
  const expandBtn = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-turn-expand') !== -1 })
  if (expandBtn) expandBtn.props.onClick()
  host.flush()
  text = treeText(host.output)
  check2('v17 turn cards UI: 展开原文 reveals the complete original message; 收起原文 restores', text.indexOf('完整原文细节') >= 0 && text.indexOf('收起原文') >= 0)
  const citeBtn = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-turn-cite') !== -1 })
  if (citeBtn) citeBtn.props.onClick()
  check2('v17 turn cards UI: 带入原文 emits message id/label/summary for the next message citation', !!cited && cited.id === 'm-full-1' && cited.displayName === 'DeepSeek' && cited.excerpt === '结论摘要')
  host.unmount()
})()

await (async function () {
  const userMsg = { id: 'u-clean', role: 'user', text: '这个这个需求  先做', modelText: '这个需求 先做', cleanup: { enabled: true, changed: true, removedChars: 3, originalChars: 11, cleanedChars: 8, version: 1 }, createdAt: gIso }
  const host = mountManual(T.GroupMessageItem, { t: t, msg: userMsg, group: gGroup })
  host.flush()
  let text = treeText(host.output)
  const bubbleText = function (out) { const b = findOne(out, function (el) { return el.type === T.CollapsibleText && el.props && el.props.className === 'ec-group-msg-text' }); return b ? b.props.text : '' }
  check2('v17 voice cleanup UI: original bubble stays verbatim; trimmed badge appears only when changed', bubbleText(host.output) === userMsg.text && text.indexOf('已精简 3 字（对比原文）') >= 0 && text.indexOf('实际发送给模型的精简文本') === -1 && text.indexOf('这个需求 先做') === -1)
  const badge = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-cleanup-badge') !== -1 })
  if (badge) badge.props.onClick()
  host.flush()
  text = treeText(host.output)
  check2('v17 voice cleanup UI: compare-original expands modelText actually sent + label; original remains', text.indexOf('实际发送给模型的精简文本') >= 0 && text.indexOf('这个需求 先做') >= 0 && bubbleText(host.output) === userMsg.text && text.indexOf('收起对比') >= 0)
  const badgeOpen = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-cleanup-badge') !== -1 })
  if (badgeOpen) badgeOpen.props.onClick()
  host.flush()
  check2('v17 voice cleanup UI: collapsing hides the sent-text comparison', treeText(host.output).indexOf('实际发送给模型的精简文本') === -1)
  const untouched = mountManual(T.GroupMessageItem, { t: t, msg: Object.assign({}, userMsg, { text: '无需清理', modelText: '无需清理', cleanup: { enabled: true, changed: false, removedChars: 0 } }), group: gGroup })
  untouched.flush()
  check2('v17 voice cleanup UI: no badge/no noise when nothing was trimmed', treeText(untouched.output).indexOf('已精简') === -1 && bubbleText(untouched.output) === '无需清理')
  untouched.unmount(); host.unmount()
})()

await (async function () {
  const sent = []
  let cleared = 0
  const host = mountManual(T.GroupComposer, {
    t: t, group: gGroup, toneMode: 'work',
    onSend: function (p) { sent.push(p); return Promise.resolve({ ok: true }) },
    onPreflight: function () { return Promise.reject(new Error('unexpected preflight')) },
    citedMessages: [{ id: 'm-old', displayName: 'DeepSeek', excerpt: '旧结论摘要' }],
    onRemoveCitation: function () {}, onClearCitations: function () { cleared += 1 },
  })
  host.flush()
  let text = treeText(host.output)
  check2('v17 composer: cited-original chip shows pending quote + hint + clear control', text.indexOf('旧结论摘要') >= 0 && text.indexOf('将随下一条消息带入原文') >= 0 && text.indexOf('清空引用') >= 0)
  const ta = findOne(host.output, function (el) { return el.type === 'textarea' })
  ta.props.onChange({ target: { value: '@DeepSeek 新的任务' } }); host.flush()
  const rawInput = findOne(host.output, function (el) { return el.type === 'input' && el.props && el.props.type === 'checkbox' && el.props.checked === false && typeof el.props.onChange === 'function' })
  // The raw-text checkbox is inside the explicit label; find it by its wrapper class to avoid hitting unrelated checkboxes.
  const rawLabel = findOne(host.output, function (el) { return el.type === 'label' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-raw-toggle') !== -1 })
  const rawBox = rawLabel ? findOne(rawLabel, function (el) { return el.type === 'input' && el.props.type === 'checkbox' }) : null
  if (rawBox) rawBox.props.onChange({ target: { checked: true } }); host.flush()
  check2('v17 composer: 本次用原文 toggle is present and can be checked', !!rawBox && treeText(host.output).indexOf('本次用原文') >= 0)
  const sendBtn = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-send-btn') !== -1 })
  if (sendBtn) sendBtn.props.onClick()
  await settle(0); host.flush()
  const p = sent[0] || {}
  check2('v17 composer: send payload carries quotedMessageIds + useRawText; success clears citations via callback', p.text === '@DeepSeek 新的任务' && Array.isArray(p.quotedMessageIds) && p.quotedMessageIds.join(',') === 'm-old' && p.useRawText === true && cleared === 1)
  host.unmount()
})()

await (async function () {
  const calls = []
  const base = Object.assign({}, gGroup, { voiceCleanup: true })
  const host = mountManual(T.GroupDistributionDrawerInner, {
    t: t, open: true, group: base, onClose: function () {},
    onSave: function (p) { calls.push(p); return Promise.resolve(Object.assign({}, base, p, { members: p.members || base.members })) },
  })
  host.flush()
  const voiceLabel = findOne(host.output, function (el) { return el.type === 'label' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-check') !== -1 && treeText(el).indexOf('语音清理（去语气词与口吃重复）') >= 0 })
  const voiceBox = voiceLabel ? findOne(voiceLabel, function (el) { return el.type === 'input' && el.props.type === 'checkbox' }) : null
  check2('v17 distribution drawer: voice cleanup switch is ON by default with conservative hint', !!voiceBox && voiceBox.props.checked === true && treeText(host.output).indexOf('只在发给模型前保守清理') >= 0)
  if (voiceBox) voiceBox.props.onChange({ target: { checked: false } }); host.flush()
  const saveBtn = findOne(host.output, function (el) { return el.type === 'button' && textOf(el) === '保存分工' })
  if (saveBtn) saveBtn.props.onClick()
  await settle(0); host.flush()
  check2('v17 distribution drawer: toggling voice cleanup off saves voiceCleanup=false', calls.length === 1 && calls[0].voiceCleanup === false && calls[0].group_id === gGroup.id)
host.unmount()
})()

await (async function () {
  check2('v17 P2 turn cards alignment: container uses the same centered 880px max-width as the message stream', src.indexOf('.ec-group-turn-cards{width:100%;max-width:min(calc(100% - 32px),880px);margin:6px auto 0;') >= 0)
  let list = []
  for (let i = 0; i < 8; i++) list = T.groupUpdateCitations(list, { id: 'lim-' + i, role: 'member', displayName: 'DeepSeek', text: '结论 ' + i }, 8).items
  const ninth = T.groupUpdateCitations(list, { id: 'lim-8', role: 'member', displayName: 'DeepSeek', text: '第九条' }, 8)
  const removed = T.groupUpdateCitations(list, { id: 'lim-0', role: 'member', displayName: 'DeepSeek', text: '结论 0' }, 8)
  const addedFromMessage = T.groupUpdateCitations([], { id: 'm-1', role: 'user', text: '  用户原文  摘要  ' }, 8)
  check2('v17 P2 citation cap: pure list helper allows 8 quoted messages, rejects the 9th with action=limit, removes on second click', list.length === 8 && ninth.action === 'limit' && ninth.items.length === 8 && removed.action === 'removed' && removed.items.length === 7 && addedFromMessage.action === 'added' && addedFromMessage.items[0].displayName === '用户' && addedFromMessage.items[0].excerpt === '用户原文 摘要')
  check2('v17 P2 citation cap UI wiring: max constant 8, limit toast text wired to ec-group-cite-notice', src.indexOf('const GROUP_CITED_MAX = 8') >= 0 && src.indexOf("setCiteNotice(t('groupCiteMax', { max: GROUP_CITED_MAX }))") >= 0 && src.indexOf("className: 'ec-note ec-group-cite-notice'") >= 0 && src.indexOf("groupCiteMax: '最多引用 {max} 条原文'") >= 0)
})()

// --- v20 Phase 1a: built-in employee manager (DeepSeek/Gemini only, no HTTP employee UI) ---
await (async function () {
  const prevFetch = globalThis.fetch
  const employees = [
    { id: 'deepseek', displayName: 'DeepSeek', provider: 'deepseek', builtin: true, enabled: true, modelId: '', defaultChannel: 'local', supportedChannels: ['local', 'intranet'], defaultRoleName: '规划/架构/编码/整合', defaultPrompt: '负责规划与编码。' },
    { id: 'gemini', displayName: 'Gemini', provider: 'gemini', builtin: true, enabled: true, modelId: '', defaultChannel: 'agy', supportedChannels: ['agy'], defaultRoleName: '调研/设计', defaultPrompt: '负责调研。' },
  ]
  const calls = []
  let changed = 0
  globalThis.fetch = async function (url, init) {
    const u = String(url); const method = (init && init.method) || 'GET'; let body = null
    try { body = init && init.body ? JSON.parse(init.body) : null } catch (e) { body = null }
    calls.push({ url: u, method: method, body: body })
    const json = function (obj) { return new Response(JSON.stringify(obj), { status: 200, headers: { 'content-type': 'application/json' } }) }
    if (u.indexOf('/agy-panel/api/employees/save') !== -1) {
      const idx = employees.findIndex(function (e) { return e.id === body.employee.id })
      const emp = Object.assign({}, idx >= 0 ? employees[idx] : {}, body.employee, { builtin: true })
      if (idx >= 0) employees[idx] = emp
      return json({ ok: true, employee: emp })
    }
    if (u.indexOf('/agy-panel/api/employees') !== -1) return json({ ok: true, employees: employees.slice() })
    return json({ ok: true })
  }
  const host = mountManual(T.EmployeeManagerDrawerInner, { t: t, open: true, onClose: function () {}, onChanged: function () { changed += 1 } })
  await settle(0); host.flush(); await settle(0); host.flush()
  const text = treeText(host.output)
  check2('v20 employee manager: lists built-in DeepSeek/Gemini with readonly hint and no HTTP add/test/delete buttons',
    text.indexOf('DeepSeek') >= 0 && text.indexOf('Gemini') >= 0
    && !findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && (el.props.className.indexOf('ec-employee-add') !== -1 || el.props.className.indexOf('ec-employee-test') !== -1 || el.props.className.indexOf('ec-employee-delete') !== -1) }))
  const editBtn = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-employee-edit') !== -1 })
  if (editBtn) editBtn.props.onClick()
  host.flush()
  const inputs = findEls(host.output, function (el) { return el.type === 'input' && el.props && el.props.type === 'text' })
  if (inputs[1]) inputs[1].props.onChange({ target: { value: 'DeepSeek 主程' } })
  host.flush()
  check2('v20 employee manager: edit form has no Base URL / test-connection controls',
    treeText(host.output).indexOf('Base URL') === -1
    && !findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-employee-test-draft') !== -1 }))
  const saveBtn = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-employee-save') !== -1 })
  if (saveBtn) saveBtn.props.onClick()
  await settle(0); host.flush(); await settle(0); host.flush()
  const saveCall = calls.find(function (c) { return c.url.indexOf('/employees/save') !== -1 })
  check2('v20 employee manager: save posts built-in profile without http field and notifies parent',
    !!saveCall && saveCall.body.employee.id === 'deepseek' && saveCall.body.employee.displayName === 'DeepSeek 主程'
    && !Object.prototype.hasOwnProperty.call(saveCall.body.employee, 'http') && changed === 1)
  host.unmount()
  globalThis.fetch = prevFetch
})()

await (async function () {
  const gLegacyHttp = Object.assign({}, gGroup, {
    members: gGroup.members.concat([{ id: 'http-a', provider: 'openai-compatible', displayName: 'HTTP A', roleName: '旧成员', prompt: '旧', enabled: true, defaultCall: false, defaultChannel: 'http', supportedChannels: ['http'] }]),
  })
  check2('v20 model member filter excludes legacy openai-compatible entries', T.groupModelMembers(gLegacyHttp).length === 2 && T.groupModelMembers(gLegacyHttp).every(function (m) { return m.provider === 'deepseek' || m.provider === 'gemini' }))
})()

// --- v17 Phase C: persona library/binding, assignment templates/generation, habit feedback ---
await (async function () {
  const prevFetch = globalThis.fetch
  const calls = []
  const personas = [
    { id: 'deepseek-work', name: 'DeepSeek · 工作模式', nickname: '大肥鱼', toneMode: 'work', systemPrompt: 'BUILTIN_WORK_PROMPT', description: '内置工作', builtin: true, enabled: true },
    { id: 'deepseek-casual', name: 'DeepSeek · 闲聊模式', toneMode: 'casual', systemPrompt: 'BUILTIN_CASUAL_PROMPT', description: '内置闲聊', builtin: true, enabled: true },
    { id: 'generic-work', name: '通用成员 · 工作模式', toneMode: 'work', systemPrompt: 'GENERIC_WORK_PROMPT', description: '通用', builtin: true, enabled: true },
    { id: 'generic-casual', name: '通用成员 · 闲聊模式', toneMode: 'casual', systemPrompt: 'GENERIC_CASUAL_PROMPT', description: '通用', builtin: true, enabled: true },
    { id: 'custom-work', name: '自定义工作卡', toneMode: 'work', systemPrompt: 'CUSTOM_WORK_BODY', description: '自定义', builtin: false, enabled: true },
  ]
  const employees = [
    { id: 'deepseek', displayName: 'DeepSeek', provider: 'deepseek', builtin: true, enabled: true, modelId: '', defaultRoleName: '规划/架构/编码/整合', defaultPrompt: '负责规划与编码。', personaIds: { work: 'deepseek-work', casual: 'deepseek-casual' } },
    { id: 'gemini', displayName: 'Gemini', provider: 'gemini', builtin: true, enabled: true, modelId: '', defaultRoleName: '调研/设计/文案/长文档', defaultPrompt: '负责调研。', personaIds: { work: 'generic-work', casual: 'generic-casual' } },
  ]
  let changed = 0
  globalThis.fetch = async function (url, init) {
    const u = String(url); const method = (init && init.method) || 'GET'; let body = null
    try { body = init && init.body ? JSON.parse(init.body) : null } catch (e) { body = null }
    calls.push({ url: u, method: method, body: body })
    const json = function (obj) { return new Response(JSON.stringify(obj), { status: 200, headers: { 'content-type': 'application/json' } }) }
    if (u.indexOf('/agy-panel/api/employees/save') !== -1) {
      const emp = Object.assign({}, body.employee, { builtin: false })
      const i = employees.findIndex(function (e) { return e.id === emp.id })
      if (i >= 0) employees[i] = Object.assign({}, employees[i], emp); else employees.push(emp)
      return json({ ok: true, employee: i >= 0 ? employees[i] : emp })
    }
    if (u.indexOf('/agy-panel/api/personas/save') !== -1) {
      const p = body.persona || {}
      if (p.id) {
        const i = personas.findIndex(function (x) { return x.id === p.id })
        if (i >= 0) personas[i] = Object.assign({}, personas[i], p); else personas.push(Object.assign({ id: p.id, builtin: false }, p))
        return json({ ok: true, persona: personas.find(function (x) { return x.id === p.id }) })
      }
      const created = Object.assign({ id: 'custom-new', builtin: false, enabled: true }, p)
      personas.push(created)
      return json({ ok: true, persona: created })
    }
    if (u.indexOf('/agy-panel/api/personas/restore') !== -1) {
      const p = personas.find(function (x) { return x.id === body.id })
      if (p && body.id === 'deepseek-work') { p.systemPrompt = 'BUILTIN_WORK_PROMPT'; p.name = 'DeepSeek · 工作模式' }
      return json({ ok: true, persona: p })
    }
    if (u.indexOf('/agy-panel/api/personas/delete') !== -1) {
      const i = personas.findIndex(function (x) { return x.id === body.id }); if (i >= 0) personas.splice(i, 1)
      return json({ ok: true, id: body.id })
    }
    if (u.indexOf('/agy-panel/api/employees') !== -1) return json({ ok: true, employees: employees.slice() })
    if (u.indexOf('/agy-panel/api/personas') !== -1) return json({ ok: true, personas: personas.slice() })
    return json({ ok: true })
  }
  const host = mountManual(T.EmployeeManagerDrawerInner, { t: t, open: true, onClose: function () {}, onChanged: function () { changed += 1 } })
  await settle(0); host.flush(); await settle(0); host.flush()
  const tabs = findEls(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-employee-tab') !== -1 })
  check2('v17C employee manager: 成员/人设卡 tabs and persona tab lists builtin/custom cards with prompt preview', tabs.length === 2)
  if (tabs[1]) tabs[1].props.onClick()
  host.flush()
  let text = treeText(host.output)
  check2('v17C persona tab: shows builtin/custom badges, full prompt preview, copy/restore/delete actions', text.indexOf('自定义工作卡') >= 0 && text.indexOf('CUSTOM_WORK_BODY') >= 0 && text.indexOf('内置') >= 0 && text.indexOf('恢复默认') >= 0 && findEls(host.output, function (el) { return el.type === 'button' && el.props.className === 'ec-btn ec-persona-copy' }).length >= 4)
  const addPersona = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-persona-add') !== -1 })
  check2('v17C persona tab: has 新建人设卡 button', !!addPersona)
  if (addPersona) addPersona.props.onClick()
  host.flush()
  const setPersonaText = function (index, value) {
    const inputs = findEls(host.output, function (el) { return el.type === 'input' && el.props && el.props.type === 'text' })
    if (inputs[index]) inputs[index].props.onChange({ target: { value: value } })
    host.flush()
  }
  setPersonaText(0, '新测试卡')
  setPersonaText(1, '小测')
  setPersonaText(2, '测试用说明')
  const toneSelect = findOne(host.output, function (el) { return el.type === 'select' && Array.isArray(el.props.children) && el.props.children.some(function (o) { return o && o.props && o.props.value === 'casual' }) })
  if (toneSelect) toneSelect.props.onChange({ target: { value: 'casual' } })
  host.flush()
  const pTextarea = findOne(host.output, function (el) { return el.type === 'textarea' })
  if (pTextarea) pTextarea.props.onChange({ target: { value: 'NEW_PERSONA_PROMPT_BODY' } })
  host.flush()
  const savePersona = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-persona-save') !== -1 })
  if (savePersona) savePersona.props.onClick()
  await settle(0); host.flush(); await settle(0); host.flush()
  const savePersonaCall = calls.find(function (c) { return c.url.indexOf('/personas/save') !== -1 })
  check2('v17C persona save: posts name/nickname/toneMode/description/systemPrompt; custom card appears after reload and parent notified', !!savePersonaCall && savePersonaCall.body.persona.name === '新测试卡' && savePersonaCall.body.persona.nickname === '小测' && savePersonaCall.body.persona.toneMode === 'casual' && savePersonaCall.body.persona.description === '测试用说明' && savePersonaCall.body.persona.systemPrompt === 'NEW_PERSONA_PROMPT_BODY' && savePersonaCall.body.persona.builtin === undefined && changed === 1 && treeText(host.output).indexOf('新测试卡') >= 0)
  const copyBtn = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-persona-copy') !== -1 })
  if (copyBtn) copyBtn.props.onClick()
  host.flush()
  const nameInputs = findEls(host.output, function (el) { return el.type === 'input' && el.props && el.props.type === 'text' })
  check2('v17C persona copy: creates editable custom draft named 副本 with copied prompt, not yet persisted', !!nameInputs[0] && String(nameInputs[0].props.value).indexOf('副本') >= 0 && treeText(host.output).indexOf('已复制为自定义卡') >= 0 && calls.filter(function (c) { return c.url.indexOf('/personas/save') !== -1 }).length === 1)
  const cancelPersona = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-persona-cancel') !== -1 })
  if (cancelPersona) cancelPersona.props.onClick()
  host.flush()
  const restoreBtn = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-persona-restore') !== -1 })
  if (restoreBtn) restoreBtn.props.onClick()
  await settle(0); host.flush(); await settle(0); host.flush()
  check2('v17C persona restore: posts builtin id and announces restored default', calls.some(function (c) { return c.url.indexOf('/personas/restore') !== -1 && c.body.id === 'deepseek-work' }) && treeText(host.output).indexOf('已恢复内置默认') >= 0)
  const deleteBtn = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-persona-delete') !== -1 })
  if (deleteBtn) deleteBtn.props.onClick()
  await settle(0); host.flush(); await settle(0); host.flush()
  check2('v17C persona delete: custom card delete posts id and explains fallback; builtin cards have no delete button', calls.some(function (c) { return c.url.indexOf('/personas/delete') !== -1 && c.body.id === 'custom-work' }) && treeText(host.output).indexOf('人设卡已删除') >= 0)
  // Switch back to employees and bind custom work persona to DeepSeek.
  const tabs2 = findEls(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-employee-tab') !== -1 })
  if (tabs2[0]) tabs2[0].props.onClick()
  host.flush()
  const editEmpBtn = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-employee-edit') !== -1 })
  if (editEmpBtn) editEmpBtn.props.onClick()
  host.flush()
  check2('v0.22.1 builtin employee edit shows model ID hint: blank follows native model and automatic effort selection', treeText(host.output).indexOf('留空即跟随原生模型与自动强度切换，一般无需填写') >= 0)
  const workSelect = findOne(host.output, function (el) { return el.type === 'select' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-persona-select-work') !== -1 })
  const casualSelect = findOne(host.output, function (el) { return el.type === 'select' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-persona-select-casual') !== -1 })
  check2('v17C employee edit: work/casual persona selectors list cards by mode with generic fallback option', !!workSelect && workSelect.props.children.some(function (o) { return o.props.value === 'generic-work' }) && workSelect.props.children.some(function (o) { return o.props.value === '' }) && !!casualSelect && casualSelect.props.children.some(function (o) { return o.props.value === 'generic-casual' }))
  if (workSelect) workSelect.props.onChange({ target: { value: 'generic-work' } })
  host.flush()
  const casualSelect2 = findOne(host.output, function (el) { return el.type === 'select' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-persona-select-casual') !== -1 })
  if (casualSelect2) casualSelect2.props.onChange({ target: { value: 'generic-casual' } })
  host.flush()
  const saveEmpBtn = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-employee-save') !== -1 })
  if (saveEmpBtn) saveEmpBtn.props.onClick()
  await settle(0); host.flush(); await settle(0); host.flush()
  const empSaveCall = calls.filter(function (c) { return c.url.indexOf('/employees/save') !== -1 }).slice(-1)[0]
  check2('v17C employee save: sends employee-level personaIds work/casual bindings with employee profile', !!empSaveCall && empSaveCall.body.employee.personaIds && empSaveCall.body.employee.personaIds.work === 'generic-work' && empSaveCall.body.employee.personaIds.casual === 'generic-casual' && empSaveCall.body.employee.id === 'deepseek')
  host.unmount()
  globalThis.fetch = prevFetch
})()

await (async function () {
  const prevFetch = globalThis.fetch
  const calls = []
  const saved = []
  let reloaded = 0
  const employees = [
    { id: 'deepseek', displayName: 'DeepSeek', provider: 'deepseek', enabled: true, defaultChannel: 'local', supportedChannels: ['local', 'intranet'], defaultRoleName: '规划/架构/编码/整合', defaultPrompt: '负责规划与编码。' },
    { id: 'gemini', displayName: 'Gemini', provider: 'gemini', enabled: true, defaultChannel: 'agy', supportedChannels: ['agy'], defaultRoleName: '调研/设计/文案/长文档', defaultPrompt: '负责调研。' },
    { id: 'http-c', displayName: 'HTTP C', provider: 'openai-compatible', enabled: true, defaultChannel: 'http', supportedChannels: ['http'], defaultRoleName: 'HTTP 角色', defaultPrompt: 'HTTP 职责', modelId: 'm-c' },
  ]
  const groupC = Object.assign({}, gGroup, {
    habitFeedback: true,
    members: gGroup.members.map(function (m) {
      if (m.id === 'deepseek') return Object.assign({}, m, { roleName: '规划/架构/编码/整合', prompt: '负责规划与编码。', assignmentCustom: false })
      if (m.id === 'gemini') return Object.assign({}, m, { roleName: '本房Gemini自定义', prompt: '本房Gemini职责', assignmentCustom: true })
      return m
    }).concat([{ id: 'http-c', provider: 'openai-compatible', displayName: 'HTTP C', roleName: 'HTTP 角色', prompt: 'HTTP 职责', keywords: [], defaultCall: false, enabled: true, defaultChannel: 'http', supportedChannels: ['http'], assignmentCustom: false }]),
  })
  const templates = [{ id: 'classic-pair', name: '经典协作', description: '两角色模板', roles: [{ employeeId: 'deepseek', roleName: '模板DS角色', prompt: '模板DS职责' }, { provider: 'openai-compatible', roleName: '模板HTTP角色', prompt: '模板HTTP职责' }] }]
  let genCalls = 0
  globalThis.fetch = async function (url, init) {
    const u = String(url); const method = (init && init.method) || 'GET'; let body = null
    try { body = init && init.body ? JSON.parse(init.body) : null } catch (e) { body = null }
    calls.push({ url: u, method: method, body: body })
    const json = function (obj) { return new Response(JSON.stringify(obj), { status: 200, headers: { 'content-type': 'application/json' } }) }
    if (u.indexOf('/agy-panel/api/role-templates/apply') !== -1) {
      if (body.scope === 'room') {
        const updated = Object.assign({}, groupC, { members: groupC.members.map(function (m) {
          if (m.id === 'deepseek') return Object.assign({}, m, { roleName: '模板DS角色', prompt: '模板DS职责', assignmentCustom: true })
          if (m.id === 'http-c') return Object.assign({}, m, { roleName: '模板HTTP角色', prompt: '模板HTTP职责', assignmentCustom: true })
          return m
        }) })
        return json({ ok: true, scope: 'room', templateId: body.templateId, applied: [{ targetId: 'deepseek', roleName: '模板DS角色' }, { targetId: 'http-c', roleName: '模板HTTP角色' }], skipped: [], group: updated })
      }
      return json({ ok: true, scope: 'global', templateId: body.templateId, applied: [], skipped: [] })
    }
    if (u.indexOf('/agy-panel/api/group/assignment/generate') !== -1) {
      genCalls += 1
      return json({ ok: true, executor: { id: 'deepseek', displayName: 'DeepSeek', provider: 'deepseek' }, draft: { summary: '生成摘要', assignments: [
        { index: 0, employeeId: 'gemini', displayName: 'Gemini', roleName: '建议评审', prompt: '建议职责', matchStatus: 'explicit', matchNote: '按模型指定成员匹配。' },
        { index: 1, employeeId: '', displayName: '', roleName: '未知岗位', prompt: '未知职责', matchStatus: 'unmatched', matchNote: '没有剩余可用成员可匹配。' },
        { index: 2, employeeId: 'deepseek', displayName: 'DeepSeek', roleName: '建议实现', prompt: '实现职责', matchStatus: 'explicit', matchNote: '按模型指定成员匹配。' },
      ] } })
    }
    if (u.indexOf('/agy-panel/api/role-templates') !== -1) return json({ ok: true, templates: templates.slice() })
    if (u.indexOf('/agy-panel/api/employees') !== -1) return json({ ok: true, employees: employees.slice() })
    return json({ ok: true })
  }
  const host = mountManual(T.GroupDistributionDrawerInner, {
    t: t, open: true, group: groupC, onClose: function () {},
    onSave: function (p) { saved.push(p); return Promise.resolve(Object.assign({}, groupC, p, { members: p.members || groupC.members })) },
    onReload: function () { reloaded += 1 },
  })
  await settle(0); host.flush(); await settle(0); host.flush()
  let text = treeText(host.output)
  check2('v17C distribution drawer: member rows show 继承全局默认 / 本房已自定义 badges and restore button for custom only', text.indexOf('继承全局默认') >= 0 && text.indexOf('本房已自定义') >= 0 && findEls(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-restore-default') !== -1 }).length === 1)
  const restoreMember = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-restore-default') !== -1 })
  if (restoreMember) restoreMember.props.onClick()
  host.flush()
  check2('v17C distribution drawer: restore global default clears room override using global employee role/prompt', treeText(host.output).indexOf('本房已自定义') === -1 && treeText(host.output).indexOf('继承全局默认') >= 0 && calls[saved.length ? 0 : 0] && saved.length === 0)
  const templateSelect = findOne(host.output, function (el) { return el.type === 'select' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-dist-template-select') !== -1 })
  check2('v17C distribution drawer: template selector loaded from role-templates API', !!templateSelect && templateSelect.props.children.some(function (o) { return o.props.value === 'classic-pair' }))
  if (templateSelect) templateSelect.props.onChange({ target: { value: 'classic-pair' } })
  host.flush()
  text = treeText(host.output)
  check2('v17C distribution drawer: template selection shows preview of matched members/roles before applying', text.indexOf('模板预览') >= 0 && text.indexOf('模板DS角色') >= 0 && text.indexOf('模板HTTP角色') >= 0)
  const applyRoomBtn = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-dist-template-room') !== -1 })
  if (applyRoomBtn) applyRoomBtn.props.onClick()
  await settle(0); host.flush(); await settle(0); host.flush()
  const applyCall = calls.find(function (c) { return c.url.indexOf('/role-templates/apply') !== -1 })
  check2('v17C distribution drawer: 应用到当前房间 posts templateId/scope/group_id and reloads form with applied roles', !!applyCall && applyCall.body.templateId === 'classic-pair' && applyCall.body.scope === 'room' && applyCall.body.group_id === groupC.id && treeText(host.output).indexOf('模板已应用到当前房间') >= 0)
  // One-click assignment generation: no call/post until user clicks, preview only, apply saves.
  check2('v17C assignment generation: no model route call before explicit click and no auto-save', genCalls === 0 && saved.length === 0)
  const genPromptEl = findOne(host.output, function (el) { return el.type === 'textarea' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-assign-gen-prompt') !== -1 })
  if (genPromptEl) genPromptEl.props.onChange({ target: { value: '做开发与审查' } })
  host.flush()
  const genBtn = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-assign-gen-btn') !== -1 })
  if (genBtn) genBtn.props.onClick()
  await settle(0); host.flush(); await settle(0); host.flush()
  const genCall = calls.find(function (c) { return c.url.indexOf('/group/assignment/generate') !== -1 })
  text = treeText(host.output)
  const genRoleInputsPreview = findEls(host.output, function (el) { return el.type === 'input' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-assign-gen-role') !== -1 })
  check2('v17C assignment generation: clicking calls route once with group_id/prompt and shows editable preview (summary, match notes, unmatched disabled)', genCalls === 1 && !!genCall && genCall.body.group_id === groupC.id && genCall.body.prompt === '做开发与审查' && text.indexOf('生成摘要') >= 0 && text.indexOf('未匹配') >= 0 && !!genRoleInputsPreview[0] && genRoleInputsPreview[0].props.value === '建议评审' && saved.length === 0)
  const genRoleInputs = findEls(host.output, function (el) { return el.type === 'input' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-assign-gen-role') !== -1 })
  if (genRoleInputs[0]) genRoleInputs[0].props.onChange({ target: { value: '修改后的评审' } })
  host.flush()
  const applyGenBtn = findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-assign-gen-apply') !== -1 })
  if (applyGenBtn) applyGenBtn.props.onClick()
  await settle(0); host.flush(); await settle(0); host.flush()
  const genSave = saved.slice(-1)[0] || {}
  const genMembers = Array.isArray(genSave.members) ? genSave.members : []
  const gm = genMembers.find(function (m) { return m.id === 'gemini' })
  const ds = genMembers.find(function (m) { return m.id === 'deepseek' })
  check2('v17C assignment apply: only after confirming 应用分工 saves edited role/prompt into room members as custom overrides; unmatched ignored; still one generation call', saved.length === 1 && !!gm && gm.roleName === '修改后的评审' && gm.prompt === '建议职责' && gm.assignmentCustom === true && !!ds && ds.roleName === '建议实现' && ds.prompt === '实现职责' && ds.assignmentCustom === true && genCalls === 1 && treeText(host.output).indexOf('分工建议已应用并保存') >= 0)
  // v18: legacy habit feedback switch removed from distribution settings; save payload omits it.
  const habitBox = findOne(host.output, function (el) { return el.type === 'input' && el.props.type === 'checkbox' && el.props['aria-label'] === t('groupDistHabitFeedback') })
  check2('v18 distribution drawer: legacy 交流习惯反馈 checkbox removed', !habitBox && treeText(host.output).indexOf('交流习惯反馈') === -1)
  const saveDistBtn = findOne(host.output, function (el) { return el.type === 'button' && textOf(el) === t('groupDistSaveBtn') })
  if (saveDistBtn) saveDistBtn.props.onClick()
  await settle(0); host.flush(); await settle(0); host.flush()
  const distSave = saved.slice(-1)[0] || {}
  check2('v18 distribution save: no habitFeedback/clarify/preflight fields; toneMode never sent; no extra reload while editing', !Object.prototype.hasOwnProperty.call(distSave, 'habitFeedback') && !Object.prototype.hasOwnProperty.call(distSave, 'clarifyBeforeStart') && !Object.prototype.hasOwnProperty.call(distSave, 'preflightExecutor') && distSave.toneMode === undefined && reloaded === 0)
  host.unmount()
  globalThis.fetch = prevFetch
})()

await (async function () {
  const prevFetch = globalThis.fetch
  const calls = []
  const memories = [
    { id: 'm-habit-pending', scope: 'global', kind: 'habit', title: '语音输入习惯', content: '观察到常用语音输入，可以考虑发前扫一眼', confidence: 'inferred', auto: true, pinned: false, source: { origin: 'preflight' }, tags: [] },
    { id: 'm-habit-confirmed', scope: 'global', kind: 'habit', title: '已确认习惯', content: '用户喜欢先给结论', confidence: 'confirmed', pinned: false, source: { origin: 'manual' }, tags: [] },
    { id: 'm-profile', scope: 'global', kind: 'profile', title: '稳定事实', content: '用户做方案评审', confidence: 'confirmed', pinned: false, source: { origin: 'manual' }, tags: [] },
  ]
  globalThis.fetch = async function (url) {
    const u = String(url)
    calls.push(u)
    const json = function (obj) { return new Response(JSON.stringify(obj), { status: 200, headers: { 'content-type': 'application/json' } }) }
    if (u.indexOf('/agy-panel/api/group/memory/list') !== -1) return json({ ok: true, memories: memories.map(function (m) { return Object.assign({}, m) }) })
    return json({ ok: true })
  }
  const host = mountManual(T.GroupMemoryDrawerInner, {
    t: t, open: true, groupId: gGroup.id, group: gGroup, seed: null,
    onClose: function () {}, onSaveMemory: function () { return Promise.resolve({}) }, onDeleteMemory: function () { return Promise.resolve({}) },
    onChanged: function () {},
  })
  await settle(0); host.flush(); await settle(0); host.flush()
  const profileTab = findOne(host.output, function (el) { return el.type === 'button' && el.props.role === 'tab' && textOf(el) === t('groupMemoryTabProfile') })
  if (profileTab) profileTab.props.onClick()
  host.flush()
  const text = treeText(host.output)
  check2('v18 memory drawer: 关于你 tab shows historical inferred/confirmed habit entries like normal items, no habit section/toggle/stats', !!profileTab && text.indexOf('语音输入习惯') >= 0 && text.indexOf('已确认习惯') >= 0 && text.indexOf('待确认（推断）') >= 0 && text.indexOf('交流习惯') === -1 && !findOne(host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-habit-toggle') !== -1 }) && text.indexOf('本地轻量观察') === -1 && calls.filter(function (u) { return u.indexOf('/memory/list') !== -1 }).length === 1 && calls.length === 1)
  host.unmount()
  globalThis.fetch = prevFetch
})()

// --- v18 Phase 2: one-click handoff suggestion card --------------------------
const v18Handoff = { to: 'gemini', task: '请复核实现', report: 'docs/reports/r.md' }
const v18Target = T.groupHandoffTarget(gGroup, v18Handoff)
const v18Msg = { id: 'v18-h1', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: '规划', channel: 'local', text: '结论正文', handoff: v18Handoff }
const v18Cap = capture(h(T.GroupMessageItem, { t: t, msg: v18Msg, group: gGroup, onRemember: function () {}, onReload: function () {}, onHandoffSend: function () { return Promise.resolve({}) }, onHandoffFill: function () {} }))
const v18Go = v18Cap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-handoff-go') !== -1 })[0]
const v18Fill = v18Cap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-handoff-fill') !== -1 })[0]
check2('v18 handoff card: valid enabled target renders suggestion/task/report + go/fill buttons; marker text not shown', !!v18Target && v18Target.to === 'gemini' && !!v18Go && !!v18Fill && v18Cap.text.indexOf('建议交接给 Gemini：请复核实现') >= 0 && v18Cap.text.indexOf('参考报告：docs/reports/r.md') >= 0 && v18Cap.text.indexOf('交接给 Gemini') >= 0 && v18Cap.text.indexOf('填入输入框') >= 0 && v18Cap.text.indexOf('GROUP_HANDOFF') === -1)
const v18DisabledHandoff = Object.assign({}, gGroup, { members: gGroup.members.map(function (m) { return Object.assign({}, m, { enabled: m.id === 'gemini' ? false : m.enabled }) }) })
const v18BadCap = capture(h(T.GroupMessageItem, { t: t, msg: v18Msg, group: v18DisabledHandoff, onRemember: function () {} }))
check2('v18 handoff card hidden when target member disabled or handoff invalid', T.groupHandoffTarget(v18DisabledHandoff, v18Handoff) === null && T.groupHandoffTarget(gGroup, { to: 'deepseek', task: '' }) === null && v18BadCap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-handoff-go') !== -1 }).length === 0)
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
const v20LegacyThinkMsg = capture(h(T.GroupMessageItem, { t: t, msg: { id: 'm-v20-think', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: '规划/架构/编码/整合', channel: 'local', text: '最终结论正文', thinking: 'LEGACY_HISTORY_THINKING' }, group: gGroup, onRemember: function () {}, onReload: function () {} }))
check2('v20 completed message ignores legacy thinking field and renders only body', v20LegacyThinkMsg.text.indexOf('最终结论正文') >= 0 && v20LegacyThinkMsg.text.indexOf('LEGACY_HISTORY_THINKING') === -1 && v20LegacyThinkMsg.text.indexOf('思考过程（') === -1)
const v20LegacyProcMsg = capture(h(T.GroupMessageItem, { t: t, msg: { id: 'm-v20-proc', role: 'member', memberId: 'gemini', displayName: 'Gemini', roleName: '调研/设计', channel: 'agy', text: 'Gemini 最终结论', process: { steps: [{ name: 'read_file', status: 'done', durationMs: 300 }], thinkingTokens: 42 } }, group: gGroup, onRemember: function () {}, onReload: function () {} }))
check2('v20 completed message ignores legacy process field and renders only body', v20LegacyProcMsg.text.indexOf('Gemini 最终结论') >= 0 && v20LegacyProcMsg.text.indexOf('read_file') === -1 && v20LegacyProcMsg.text.indexOf('执行过程（') === -1)

// --- v20 Phase 1b: run-card DM jump & Gemini DM sync-header fold ------------
check2('v20 Phase 1b groupMemberDmEmployee maps local/gemini/intranet accurately',
  T.groupMemberDmEmployee({ memberId: 'deepseek', channel: 'local' }, { provider: 'deepseek' }) === 'deepseek'
  && T.groupMemberDmEmployee({ memberId: 'gemini', channel: 'agy' }, { provider: 'gemini' }) === 'gemini'
  && T.groupMemberDmEmployee({ memberId: 'deepseek', channel: 'intranet' }, { provider: 'deepseek' }) === 'intranet')

const dmJumps = []
const v20RunJumpProps = function (member) {
  return Object.assign({}, gRunMemberProps(member), { hubSessionId: undefined, onOpenHub: undefined, onOpenMemberDm: function (emp) { dmJumps.push(emp) } })
}
const v20DsRunningHost = mountManual(T.GroupMemberRunCard, v20RunJumpProps({ memberId: 'deepseek', channel: 'local', status: 'running' }))
v20DsRunningHost.flush()
const v20DsJumpBtn = findOne(v20DsRunningHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-open-dm') !== -1 })
check2('v20 Phase 1b running DeepSeek card renders 去私聊看过程 → and jumps to deepseek DM', !!v20DsJumpBtn && textOf(v20DsJumpBtn).indexOf('去私聊看过程') >= 0)
if (v20DsJumpBtn) v20DsJumpBtn.props.onClick()
v20DsRunningHost.unmount()

const v20GemRunningHost = mountManual(T.GroupMemberRunCard, v20RunJumpProps({ memberId: 'gemini', channel: 'agy', status: 'running' }))
v20GemRunningHost.flush()
const v20GemJumpBtn = findOne(v20GemRunningHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-open-dm') !== -1 })
if (v20GemJumpBtn) v20GemJumpBtn.props.onClick()
v20GemRunningHost.unmount()

const v20NeedsUserHost = mountManual(T.GroupMemberRunCard, v20RunJumpProps({ memberId: 'deepseek', channel: 'local', status: 'needs_user', waitReason: '等待在私聊会话中处理审批或问答' }))
v20NeedsUserHost.flush()
const v20ApprovalBtn = findOne(v20NeedsUserHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-open-dm') !== -1 })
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

// GeminiTurnBlock UI fold behavior + clean retry payload
const v20Retries = []
const v20SyncHost = mountManual(T.GeminiTurnBlock, {
  t: t, now: gNow,
  turn: { status: 'failed', user_text: v20TplA, error: '临时错误', timeline: [] },
  onRetryTurn: function (txt) { v20Retries.push(txt) },
})
v20SyncHost.flush()
let v20SyncText = treeText(v20SyncHost.output)
const liveStart = Date.now()
const liveProps = { t, turn: { status: 'running', user_text: v20TplA, source: 'group', created_at: new Date(liveStart).toISOString(), duration_seconds: 0 }, now: liveStart + 3000 }
const liveHost = mountManual(T.CodexTurnBlock, liveProps)
liveHost.flush()
const liveToggle = findOne(liveHost.output, el => el.props?.className === 'ec-sync-fold-btn')
check2('Codex uses Gemini sync label and live time', !!liveToggle && textOf(liveToggle).includes('来自群聊 · 含设定与 1 条同步') && treeText(liveHost.output).includes('3s'))
liveToggle.props.onClick()
liveHost.update({ ...liveProps, now: liveStart + 5000 })
liveHost.flush()
check2('Codex time advances without closing sync', treeText(liveHost.output).includes('5s') && treeText(liveHost.output).includes('[群聊设定'))
let v20SyncBtn = findOne(v20SyncHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-sync-fold-btn') !== -1 })
check2('v20 Phase 1b GeminiTurnBlock folds Template A header by default and shows clean user body',
  !!v20SyncBtn && v20SyncBtn.props['aria-expanded'] === 'false' && textOf(v20SyncBtn).indexOf('来自群聊 · 含设定与 1 条同步') >= 0
  && v20SyncText.indexOf('请复核一下接口') >= 0 && v20SyncText.indexOf('[群聊设定') === -1)
if (v20SyncBtn) v20SyncBtn.props.onClick()
v20SyncHost.flush()
v20SyncText = treeText(v20SyncHost.output)
v20SyncBtn = findOne(v20SyncHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-sync-fold-btn') !== -1 })
check2('v20 Phase 1b GeminiTurnBlock expands sync header on click',
  !!v20SyncBtn && v20SyncBtn.props['aria-expanded'] === 'true' && v20SyncText.indexOf('[群聊设定 · 闲聊]') >= 0 && v20SyncText.indexOf('完成了后端') >= 0)
const v20RetryBtn = findOne(v20SyncHost.output, function (el) { return el.type === 'button' && textOf(el) === t('retrySend') })
if (v20RetryBtn) v20RetryBtn.props.onClick()
check2('v20 Phase 1b GeminiTurnBlock retry passes clean user body without sync header', v20Retries.length === 1 && v20Retries[0] === '请复核一下接口')
v20SyncHost.unmount()

const v20SynthTurnCap = capture(h(T.GeminiTurnBlock, { t: t, now: gNow, turn: { status: 'completed', user_text: v20TplD, response: '整合结论', timeline: [] } }))
check2('v20 Phase 1b GeminiTurnBlock folds Template D synthesis prompt cleanly',
  v20SynthTurnCap.text.indexOf('来自群聊 · 整合本轮（2 位成员）') >= 0 && v20SynthTurnCap.text.indexOf('[群聊整合]') === -1)

// --- v20 Phase 2: GroupDmProgressSection / GroupDmProgressCard ---
const v20DmEmptyCap = capture(h(T.GroupDmProgressSection, { t: t, dmProgress: { items: [], partial: false, loading: false }, onRefresh: function () {}, onOpenMemberDm: function () {} }))
check2('v20 Phase 2 GroupDmProgressSection returns null when items is empty', v20DmEmptyCap.text === '')

const v20DmJumps = []
let v20DmRefreshCalls = 0
const v20DmSample = {
  groupId: 'r-p2',
  partial: true,
  loading: false,
  sinceMs: gNow - 60000,
  items: [
    {
      employee: 'deepseek',
      memberId: 'deepseek',
      displayName: 'DeepSeek',
      turnCount: 2,
      latestAt: gNow - 5000,
      latestSummary: '已完成接口排查，根因是超时配置偏小。',
      running: true,
      turns: [
        { id: 't1', userText: '帮我看下这个报错', replyText: '正在定位日志', finishedAt: gNow - 20000 },
        { id: 't2', userText: '根因确认了吗', replyText: '已完成接口排查，根因是超时配置偏小。', finishedAt: gNow - 5000 },
      ],
    },
    {
      employee: 'intranet',
      memberId: 'intranet',
      displayName: '出差 DS',
      turnCount: 1,
      latestAt: gNow - 3000,
      latestSummary: '内网 Redis key 核实存在。',
      running: false,
      turns: [
        { id: 'r1', userText: '查下内网 key', replyText: '内网 Redis key 核实存在。', finishedAt: gNow - 3000 },
      ],
    },
  ],
}
const v20DmSecCap = capture(h(T.GroupDmProgressSection, {
  t: t,
  dmProgress: v20DmSample,
  onRefresh: function () { v20DmRefreshCalls += 1 },
  onOpenMemberDm: function (emp) { v20DmJumps.push(emp) },
}))
check2('v20 Phase 2 GroupDmProgressSection renders title, partial warning, badges, running hint and collapsed summary',
  v20DmSecCap.text.indexOf('私聊进展') >= 0
  && v20DmSecCap.text.indexOf('部分来源暂不可用') >= 0
  && v20DmSecCap.text.indexOf('私聊 2 轮') >= 0
  && v20DmSecCap.text.indexOf('私聊进行中') >= 0
  && v20DmSecCap.text.indexOf('已完成接口排查，根因是超时配置偏小。') >= 0
  && v20DmSecCap.text.indexOf('问：帮我看下这个报错') === -1)
const v20DmSecHost = mountManual(T.GroupDmProgressSection, {
  t: t,
  dmProgress: v20DmSample,
  onRefresh: function () { v20DmRefreshCalls += 1 },
  onOpenMemberDm: function (emp) { v20DmJumps.push(emp) },
})
v20DmSecHost.flush()
const v20DmRefreshBtn = findOne(v20DmSecHost.output, function (el) { return el.type === 'button' && textOf(el) === '刷新' })
if (v20DmRefreshBtn) v20DmRefreshBtn.props.onClick()
check2('v20 Phase 2 GroupDmProgressSection refresh button triggers onRefresh', v20DmRefreshCalls === 1)
v20DmSecHost.unmount()

const v20DmCardHost = mountManual(T.GroupDmProgressCard, {
  t: t,
  item: v20DmSample.items[0],
  onOpenMemberDm: function (emp) { v20DmJumps.push(emp) },
})
v20DmCardHost.flush()
const v20DmOpenBtn1 = findOne(v20DmCardHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-open-dm') !== -1 })
if (v20DmOpenBtn1) v20DmOpenBtn1.props.onClick()
const v20DmToggle1 = findOne(v20DmCardHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-dm-progress-toggle') !== -1 })
check2('v20 Phase 2 GroupDmProgressCard toggle starts collapsed', !!v20DmToggle1 && v20DmToggle1.props['aria-expanded'] === 'false')
if (v20DmToggle1) v20DmToggle1.props.onClick()
v20DmCardHost.flush()
const v20DmCardExpandedText = treeText(v20DmCardHost.output)
check2('v20 Phase 2 GroupDmProgressCard expands Q&A turns on click',
  v20DmCardExpandedText.indexOf('问：帮我看下这个报错') >= 0 && v20DmCardExpandedText.indexOf('答：正在定位日志') >= 0)
const v20DmToggle2 = findOne(v20DmCardHost.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-dm-progress-toggle') !== -1 })
check2('v20 Phase 2 GroupDmProgressCard toggle aria-expanded flips to true', !!v20DmToggle2 && v20DmToggle2.props['aria-expanded'] === 'true')
if (v20DmToggle2) v20DmToggle2.props.onClick()
v20DmCardHost.flush()
check2('v20 Phase 2 GroupDmProgressCard collapses Q&A turns on second click', treeText(v20DmCardHost.output).indexOf('问：帮我看下这个报错') === -1)
v20DmCardHost.unmount()

const v20DmCardHost2 = mountManual(T.GroupDmProgressCard, {
  t: t,
  item: v20DmSample.items[1],
  onOpenMemberDm: function (emp) { v20DmJumps.push(emp) },
})
v20DmCardHost2.flush()
const v20DmOpenBtn2 = findOne(v20DmCardHost2.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-open-dm') !== -1 })
if (v20DmOpenBtn2) v20DmOpenBtn2.props.onClick()
check2('v20 Phase 2 GroupDmProgressCard jump buttons invoke onOpenMemberDm with employee id', v20DmJumps.join(',') === 'deepseek,intranet')
v20DmCardHost2.unmount()

// GroupWorkspace hides empty-room placeholder when dmProgress has items
const v20WsEmptyDmCap = capture(h(T.GroupWorkspace, {
  t: t, groupId: gGroup.id,
  group: Object.assign({}, gGroup, { messages: [], runs: [], activeRun: null }),
  groups: [], capabilities: { deepseek: true, gemini: true, intranet: true },
  loading: false, error: null, onRetry: function () {},
  groupCodes: new Map(), groupClaimErrors: new Map(),
  onOpenMemberDm: function () {}, onSendGroup: function () {}, onCancelGroup: function () {},
  onUpdateGroup: function () {}, onSaveMemory: function () {}, onDeleteMemory: function () {},
  dmProgress: v20DmSample, onRefreshDmProgress: function () {},
}))
check2('v20 Phase 2 GroupWorkspace shows DM progress section instead of empty placeholder when room has DM turns',
  v20WsEmptyDmCap.text.indexOf('私聊进展') >= 0 && v20WsEmptyDmCap.text.indexOf('已完成接口排查') >= 0 && v20WsEmptyDmCap.text.indexOf(t('groupEmptyRoomTitle')) === -1)

// --- v21: effort enhancement, handoff effort passthrough, multi-run cards & single-run cancel ---
check2('v21 groupNormalizeEffortChoice normalizes normal/high and ignores invalid values',
  T.groupNormalizeEffortChoice(' HIGH ') === 'high' && T.groupNormalizeEffortChoice('normal') === 'normal' && T.groupNormalizeEffortChoice('xhigh') === null && T.groupNormalizeEffortChoice('') === null)
const v21EffReport = T.groupEffortPreview(gGroup, '请按 docs/reports/2026-12-21-v21.md 接手')
check2('v21 groupEffortPreview raises effort to high for docs/reports / .md reference',
  v21EffReport.level === 'high' && v21EffReport.deepseek === 'high' && v21EffReport.gemini === 'high' && v21EffReport.reasons.indexOf('引用设计/报告文件') >= 0)
const v21EffPhrase = T.groupEffortPreview(gGroup, '请按方案落地')
check2('v21 groupEffortPreview raises effort to high for handoff phrase 按方案',
  v21EffPhrase.level === 'high' && v21EffPhrase.reasons.indexOf('引用设计/报告文件') >= 0)
const v21EffQuoted = T.groupEffortPreview(gGroup, '只需输出「按报告」三个字')
check2('v21 groupEffortPreview ignores quoted report phrase literal',
  v21EffQuoted.level === 'low')
const v21EffExplicitNormal = T.groupEffortPreview(gGroup, '请按 docs/reports/spec.md 重构架构并排查根因', { explicitEffort: 'normal' })
check2('v21 groupEffortPreview explicit normal overrides complex/report heuristics',
  v21EffExplicitNormal.level === 'low' && v21EffExplicitNormal.deepseek === 'low' && v21EffExplicitNormal.gemini === 'medium' && v21EffExplicitNormal.reasons.indexOf('交接/显式指定常规档位') >= 0)
const v21EffExplicitHigh = T.groupEffortPreview(gGroup, '短任务', { override: { members: ['deepseek'], effort: 'high' } })
check2('v21 groupEffortPreview explicit high via override.effort locks high',
  v21EffExplicitHigh.level === 'high' && v21EffExplicitHigh.deepseek === 'high' && v21EffExplicitHigh.reasons.indexOf('交接/显式指定高档位') >= 0)
const v21EffDisabled = T.groupEffortPreview(Object.assign({}, gGroup, { autoEffort: false }), '短任务', { explicitEffort: 'high' })
check2('v21 groupEffortPreview respects autoEffort=false even with explicitEffort',
  v21EffDisabled.deepseek === null && v21EffDisabled.gemini === null)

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
const v21RunCards = v21ParCap.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-run-card') !== -1 })
check2('v21 GroupWorkspace renders multiple parallel activeRuns cards',
  v21RunCards.length === 2 && v21RunCards[0].props['data-run-id'] === 'run-par-ds' && v21RunCards[1].props['data-run-id'] === 'run-par-gem')
const v21PerRunCancelBtns = v21ParCap.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-run-cancel') !== -1 })
check2('v21 GroupRunCard renders per-run cancel button (停止本轮) on each active card',
  v21PerRunCancelBtns.length === 2 && textOf(v21PerRunCancelBtns[0]) === '停止本轮')
v21PerRunCancelBtns[1].props.onClick()
const v21TopCancelBtn = v21ParCap.hosts.find(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-cancel-btn') !== -1 })
await settle(0)
if (v21TopCancelBtn) v21TopCancelBtn.props.onClick()
await settle(0)
check2('v21 single-run cancel sends runId while topbar stop cancels whole group',
  v21CancelCalls[0] === 'run-par-gem' && v21CancelCalls[1] === 'ALL')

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
  await v21MsgEl.props.onHandoffCancel('m-h2')
}
check2('handoff sends only the source and intent, Host resolves effort',
  v21SentPayloads.length === 2 && v21SentPayloads[0].action === 'trigger' && v21SentPayloads[0].payload.immediate &&
  v21SentPayloads[0].payload.sourceMessageId === 'm-h2' && !v21SentPayloads[0].payload.override && v21SentPayloads[1].action === 'cancel-auto')
{
  const actions = []
  function renderCard(state, extra) {
    return capture(h(T.GroupMessageItem, { t, group: { ...gGroup, activeRuns: [], runs: [{status:'done'}] },
      msg: { ...v18Msg, autoHandoff: { state, ...extra } }, now: 1000,
      onHandoffCancel: id => actions.push(id), onHandoffSend: (id, immediate) => actions.push([id, immediate]) }))
  }
  const count = renderCard('countdown', {dueAt:4000, hop:1, maxHops:2})
  const checking = renderCard('checking_quota')
  const btn = (cap, label) => cap.hosts.find(el => el.type === 'button' && textOf(el) === label)
  check2('completed parent keeps countdown and both actions', count.text.includes('3 秒后自动交接') && !!btn(count,'立即执行') && !!btn(count,'取消'))
  check2('quota check can still be cancelled', checking.text.includes('正在检查额度') && !!btn(checking,'取消') && !btn(checking,'立即执行'))
  btn(count,'立即执行')?.props.onClick()
  btn(checking,'取消')?.props.onClick()
  await settle(0)
  check2('card passes correct source and countdown intent', JSON.stringify(actions) === JSON.stringify([[v18Msg.id,true],v18Msg.id]))
  const sent = renderCard('dispatched', {auto:true})
  check2('dispatched card has no repeat action', sent.text.includes('已自动交接') && !btn(sent, '立即执行') && !btn(sent, '交接给 Gemini'))
  check2('manual fallback reason', renderCard('fallback_manual', {reason:'unknown'}).text.includes('额度未知'))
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
expect('v22 groupPreviewRoute: body mentions never auto-call ChatGPT; explicit @DeepSeek/@Gemini behaviour preserved', (function () {
  const plain = T.groupPreviewRoute(gCodexGroup, '我刚才问过 ChatGPT 一个问题')
  const both = T.groupPreviewRoute(gCodexGroup, '@DeepSeek @gpt 一起看')
  const gem = T.groupPreviewRoute(gCodexGroup, '@Gemini 调研一下')
  const all = T.groupPreviewRoute(gCodexGroup, '@all 一起看')
  return plain.callMode === 'fallback' && plain.called.join(',') === 'deepseek' && both.called.join(',') === 'deepseek,codex' && both.channels.deepseek === 'local' && both.channels.codex === 'codex' && both.routeReason.join('|').indexOf('显式 @ DeepSeek、ChatGPT') >= 0 && gem.called.join(',') === 'gemini' && all.called.join(',') === 'deepseek,gemini,codex'
})())
expect('v22 groupPreviewRoute: manual override with codex; disabled codex is ignored', (function () {
  const manual = T.groupPreviewRoute(gCodexGroup, 'x', { members: ['codex'], deepseekChannel: 'local' })
  const dis = T.groupPreviewRoute(Object.assign({}, gCodexGroup, { members: gCodexMembers.map(function (m) { return m.id === 'codex' ? Object.assign({}, m, { enabled: false }) : m }) }), '@gpt 帮我实现')
  return manual.called.join(',') === 'codex' && manual.channels.codex === 'codex' && manual.callMode === 'mention' && dis.error === 'NO_AVAILABLE_MEMBER' && dis.called.length === 0 && dis.ignoredMentions && dis.ignoredMentions.indexOf('ChatGPT') >= 0
})())
expect('v22 group helpers: codex provider channel/label/avatar/DM mapping + model-member filter includes codex', T.groupProviderDefaultChannel('codex') === 'codex' && T.groupProviderAllowedChannels('codex').join(',') === 'codex' && T.groupProviderLabel('codex') === 'ChatGPT' && T.groupMemberAvatarKind({ provider: 'codex' }) === 'codex' && T.groupMemberAvatarKind({ id: 'codex', provider: 'codex' }) === 'codex' && T.groupMemberDmEmployee({ memberId: 'codex', channel: 'codex' }, { provider: 'codex' }) === 'codex' && T.groupMemberDmEmployee({ channel: 'intranet' }, { provider: 'deepseek' }) === 'intranet' && T.groupModelMembers(gCodexGroup).map(function (m) { return m.id }).join(',') === 'deepseek,gemini,codex' && T.groupSynthesisExecutorOf({ executor: 'codex' }) === 'codex' && T.groupSynthesisRoleName('codex') === 'ChatGPT·整合')
const codexMentionSegs = T.groupMentionSegments('@ChatGPT 修一下 @gpt 和 @codex，@Gemini 也看下 mail@example.com @gpt2', gCodexMembers)
expect('v22 groupMentionSegments: highlights @ChatGPT/@gpt/@codex/@Gemini at boundaries, ignores e-mail and prefix-adjacent tokens, lossless join', codexMentionSegs.filter(function (s) { return s.type === 'mention' }).map(function (s) { return s.text }).join('|') === '@ChatGPT|@gpt|@codex|@Gemini' && codexMentionSegs.map(function (s) { return s.text }).join('') === '@ChatGPT 修一下 @gpt 和 @codex，@Gemini 也看下 mail@example.com @gpt2' && T.groupMentionSegments('', gCodexMembers).length === 0)
expect('v22 groupDistributionForm: peakCodingRouting defaults ON and preserves explicit false', T.groupDistributionForm(gCodexGroup).peakCodingRouting === true && T.groupDistributionForm(Object.assign({}, gCodexGroup, { peakCodingRouting: false })).peakCodingRouting === false)

// Render cases for the new UI
addCase('CodexStatusDot ok/warn/idle', h('div', null,
  h(T.CodexStatusDot, { t: t, status: { level: 'ok', key: 'codexStatusOk' } }),
  h(T.CodexStatusDot, { t: t, status: { level: 'warn', key: 'codexStatusNoQuota' } }),
  h(T.CodexStatusDot, { t: t, status: { level: 'idle', key: 'codexStatusUnknown' } })))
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
addCase('RoomModeBar ChatGPT ok quota', h(T.RoomModeBar, { t: t, mode: 'dm:codex', roomId: 'r-codex', healthAvailable: false, codexQuota: codexQuotaOk, onMode: function () {}, sharedMemoryAction: null }))
addCase('RoomModeBar ChatGPT probe failed neutral', h(T.RoomModeBar, { t: t, mode: 'dm:codex', roomId: 'r-codex', healthAvailable: false, codexQuota: codexQuotaProbeFailed, onMode: function () {}, sharedMemoryAction: null }))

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
    check2('v22 polish Workspace default: empty snapshot.model selects gpt-6.3-astra and topbar modelLabel shows GPT-6.3-Astra', !!cc && cc.props.model === 'gpt-6.3-astra' && !!hd && hd.props.modelLabel === 'GPT-6.3-Astra' && capture(cc).text.indexOf('GPT-6.3-Astra') >= 0)
    cc.props.onModelChange('gpt-5'); host.flush()
    const cc2 = composerOf()
    check2('v22 polish Workspace allows switching to another visible model (effort levels follow the model)', !!cc2 && cc2.props.model === 'gpt-5' && cc2.props.effortOptions.join(',') === 'low,medium,high')
    cc2.props.onModelChange(''); host.flush()
    const cc3 = composerOf(); const hd3 = headerOf()
    check2('v22 polish Workspace 默认模型 option sets empty model (backend fallback) and label 默认模型', !!cc3 && cc3.props.model === '' && !!hd3 && hd3.props.modelLabel === '默认模型')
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
    check2('v22 CodexWorkspace fetches /api/codex/models once and hydrates model/effort/sandbox seat + header from snapshot', modelCalls.filter(function (u) { return u.indexOf('/agy-panel/api/codex/models') === 0 }).length === 1 && !!cc0 && cc0.props.model === 'gpt-5-codex' && cc0.props.effort === 'high' && cc0.props.effortOptions.join(',') === 'low,medium,high,xhigh' && cc0.props.sandbox === 'workspace-write' && cc0.props.sandboxHint === false && !!hd0 && hd0.props.runningHere === false && typeof hd0.props.onReset === 'function' && capture(cc0).text.indexOf('GPT-5 Codex') >= 0)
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
    check2('v22 CodexHeader reset button is disabled while running (hint title + pulsing dot labelled 回复中, no visible pill text) and idle shows green dot; calls onReset when idle', !!hdrBtnR && hdrBtnR.props.disabled === true && typeof hdrBtnR.props.title === 'string' && hdrBtnR.props.title.indexOf('先停止') >= 0 && dotOf(hdrRunning, 'busy', '回复中') && hdrRunning.text.indexOf('回复中') === -1 && dotOf(hdrIdle, 'ok', '空闲') && hdrIdle.text.indexOf('空闲') === -1 && !!hdrBtnI && hdrBtnI.props.disabled === false && headerResets === 1)
    // running: stop shown + onStop, reset button in header disabled
    wHost.update(Object.assign({}, wp, { data: codexSnapRunning, runningHere: true, draft: '' }))
    wHost.flush()
    const cc2 = composerOf(); const hd2 = headerOf()
    if (cc2) cc2.props.onStop()
    const hdrRun2 = hd2 ? capture(hd2) : null
    const hdrBtnR2 = hdrRun2 ? hdrRun2.hosts.filter(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-codex-reset-btn') !== -1 })[0] : null
    const cc2Cap = cc2 ? capture(cc2) : null
    check2('v22 CodexWorkspace running: stop handler fires, composer shows stop button (not send), header reset disabled', !!cc2 && cc2.props.runningHere === true && stops === 1 && !!hdrBtnR2 && hdrBtnR2.props.disabled === true && !!cc2Cap && cc2Cap.hosts.some(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-stop-btn') !== -1 }) && !cc2Cap.hosts.some(function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-send-btn') !== -1 }))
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
  const okDot = capture(h(T.CodexStatusDot, { t: t, status: { level: 'ok', key: 'codexStatusOk' } }))
  check2('v22 CodexStatusDot renders an accessible status class/label (ok)', okDot.hosts.length === 1 && okDot.hosts[0].props.className.indexOf('ec-codex-dot--ok') >= 0 && okDot.hosts[0].props['aria-label'] === 'ChatGPT 可用' && okDot.hosts[0].props.title === 'ChatGPT 可用' && okDot.hosts[0].props['data-codex-status'] === 'ok')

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
  check2('v22 GroupComposer @codex predicts one ChatGPT chip and enables send', gc.chips().length === 1 && gc.chipTexts()[0].indexOf('ChatGPT') >= 0 && gc.sendBtn().props.disabled === false)
  gc.sendBtn().props.onClick(); await settle(0); gc.host.flush()
  const sentAutoCodex = gCodexSent[0] || {}
  check2('v22 GroupComposer auto @codex send: exact payload without manual override, draft cleared', sentAutoCodex.text === '@codex 帮我实现登录' && typeof sentAutoCodex.request_id === 'string' && sentAutoCodex.request_id.indexOf('req-') === 0 && !Object.prototype.hasOwnProperty.call(sentAutoCodex, 'override') && gc.ta().props.value === '')
  gc.setText('再修一个'); gc.host.flush()
  const seatSel = findOne(gc.host.output, function (el) { return el.type === 'select' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-model-select') !== -1 })
  const seatText = seatSel ? textOf(seatSel) : ''
  if (seatSel) seatSel.props.onChange({ target: { value: 'codex' } }); gc.host.flush()
  check2('v22 GroupComposer model seat lists ChatGPT and selects it as one manual member', !!seatSel && seatText.indexOf('ChatGPT') >= 0 && gc.byClass('ec-group-manual-tag') !== undefined && gc.chips().length === 1 && gc.chipTexts()[0].indexOf('ChatGPT') >= 0)
  gc.sendBtn().props.onClick(); await settle(0); gc.host.flush()
  const sentManualCodex = gCodexSent[1] || {}
  check2('v22 GroupComposer manual ChatGPT send: override {members:[codex],deepseekChannel:local} + fresh request_id', !!sentManualCodex.override && sentManualCodex.override.members.join(',') === 'codex' && sentManualCodex.override.deepseekChannel === 'local' && sentManualCodex.request_id !== sentAutoCodex.request_id)
  // manual add-member buttons include ChatGPT
  gc.byClass('ec-group-restore-auto').props.onClick(); gc.host.flush()
  gc.byClass('ec-group-chip-x').props.onClick(); gc.host.flush()
  const addCodexBtn = findOne(gc.host.output, function (el) { return el.type === 'button' && typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-chip-add') !== -1 && textOf(el).indexOf('ChatGPT') >= 0 })
  if (addCodexBtn) addCodexBtn.props.onClick(); gc.host.flush()
  check2('v22 GroupComposer manual add-member buttons include ChatGPT', !!addCodexBtn && gc.chipTexts().length === 1 && gc.chipTexts()[0].indexOf('ChatGPT') >= 0)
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
  check2('v22/v23 GroupWorkspace codex: member list/header/message show ChatGPT + roleName, @mentions highlighted, host codex avatar image shown', codexWsCap.text.indexOf('ChatGPT') >= 0 && codexWsCap.text.indexOf('编码/实现/调试（峰期主力）') >= 0 && mentionHosts.length >= 3 && mentionHosts.map(function (el) { return textOf(el) }).join('|').indexOf('@ChatGPT') >= 0 && codexWsCap.hosts.some(function (el) { return el.type === 'img' && el.props.src === '/agy-panel/avatar/codex.png' }) && codexWsCap.hosts.filter(function (el) { return el.type === 'img' && el.props.src === '/agy-panel/avatar/codex.png' }).length >= 2)
  const routeHosts = codexWsCap.hosts.filter(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-msg-route') !== -1 })
  const pillRouteHosts = codexWsCap.hosts.filter(function (el) { return typeof el.props['data-route-reason'] === 'string' && el.props['data-route-reason'].indexOf('自动路由：DeepSeek 峰期') >= 0 })
  check2('v22 GroupWorkspace routeReason: message header visibly shows it + run/route pill carries it (title/data-route-reason)', routeHosts.length >= 1 && routeHosts.some(function (el) { return textOf(el).indexOf('自动路由：DeepSeek 峰期 + ChatGPT 5h 剩 98% → ChatGPT') >= 0 }) && pillRouteHosts.length >= 1 && pillRouteHosts.some(function (el) { return typeof el.props.title === 'string' && el.props.title.indexOf('→ ChatGPT') >= 0 }))
  const handoffHost = codexWsCap.hosts.filter(function (el) { return el.props && el.props['data-handoff-to'] === 'codex' })[0]
  check2('v22 GroupWorkspace handoff card for ChatGPT target renders with its display name', !!handoffHost && textOf(handoffHost).indexOf('ChatGPT') >= 0 && textOf(handoffHost).indexOf('接手前端实现') >= 0)
  const pillCap = capture(h(T.GroupRunPill, { t: t, status: 'running', reason: '自动路由：DeepSeek 峰期 + ChatGPT 5h 剩 98% → ChatGPT', showReason: true }))
  check2('v22 GroupRunPill reason prop: title + data-route-reason, visible when showReason=true', pillCap.hosts[0].props.title.indexOf('自动路由') === 0 && pillCap.hosts[0].props['data-route-reason'].indexOf('→ ChatGPT') > 0 && pillCap.text.indexOf('自动路由：DeepSeek 峰期') >= 0)
  const codexMemberCap = capture(h(T.GroupMemberRunCard, gRunMemberProps({ memberId: 'codex', channel: 'codex', status: 'running' }, { meta: undefined })))
  check2('v22/v23 GroupMemberRunCard codex without group meta: ChatGPT fallback name, Codex channel, host codex avatar image, running pill', codexMemberCap.text.indexOf('ChatGPT') >= 0 && codexMemberCap.text.indexOf('Codex') >= 0 && codexMemberCap.hosts.some(function (el) { return el.type === 'img' && el.props.src === '/agy-panel/avatar/codex.png' }) && codexMemberCap.text.indexOf('生成中') >= 0)
  expect('v22 groupHandoffTarget accepts ChatGPT as target with effort', (function () {
    const info = T.groupHandoffTarget(gCodexGroup, { to: 'codex', task: '接手前端', report: 'docs/r.md', effort: 'high' })
    return !!info && info.to === 'codex' && info.target.displayName === 'ChatGPT' && info.effort === 'high' && T.groupHandoffTarget(gGroup, { to: 'codex', task: 'x' }) === null
  })())
})()

for (const [codex, level] of [[{running:true,lastError:true},'busy'],[{lastError:true},'error'],[{loggedIn:false},'warn']]) {
  const pm = gPageMock({state:{activity:{codex}}})
  const page = await mountPageHarness({width:1200,employee:'deepseek',fetch:pm.fetch})
  await vmDrain(page.host, 8)
  const bar = findOne(page.host.output, el => el.type === T.RoomModeBar)
  check2('background ChatGPT summary ' + level, bar?.props.codexStatus.level === level)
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
  const findBar = function () { return findOne(ph.host.output, function (el) { return el.type === T.RoomModeBar }) }
  const bar0 = findBar()
  const ws0 = findCodex()
  const bar0Cap = bar0 ? capture(bar0) : { hosts: [] }
  const codexDot0 = bar0Cap.hosts.filter(function (el) { return typeof el.props['data-codex-status'] === 'string' })[0]
  const snap0 = pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/snapshot') === 0 })
  const quotaCalls0 = pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/quota') === 0 })
  check2('v22 page codex: RoomModeBar dm:codex + green dot when quota usable; CodexWorkspace replaces Gemini/intranet views', !!bar0 && bar0.props.mode === 'dm:codex' && !!codexDot0 && codexDot0.props['data-codex-status'] === 'ok' && !!ws0 && ws0.props.sessionId === 'sess-1' && !findOne(ph.host.output, function (el) { return el.type === T.GeminiWorkspace || el.type === T.RemoteWorkspace }) && ph.storage.get('ec.last.employee.v1') === 'codex')
  check2('v22 page codex: snapshot + quota fetched as GET same-origin/no-store/accept only, encoded session id, quota carries available/peak/suggestion', snap0.length >= 1 && snap0.every(function (c) { return c.url.indexOf('dsh_session_id=sess-1') !== -1 && (c.init.method || 'GET') === 'GET' && c.init.credentials === 'same-origin' && c.init.cache === 'no-store' && c.init.headers.accept === 'application/json' }) && quotaCalls0.length >= 1 && quotaCalls0[0].url === '/agy-panel/api/codex/quota' && quotaCalls0[0].init.credentials === 'same-origin' && quotaCalls0[0].init.headers.accept === 'application/json' && !!ws0.props.quota && ws0.props.quota.ok === true && ws0.props.quota.available === true && ws0.props.quota.peak.isPeak === true && ws0.props.quota.suggestion.memberId === 'codex' && ws0.props.data.ok === true && ws0.props.data.dsh_session_id === 'sess-1' && ws0.props.draft === '')
  // send
  ws0.props.setDraft('给 ChatGPT 的第一条'); ph.host.flush()
  cpx.running = true
  cpx.turns = [{ id: 'ct-page-1', user_text: '给 ChatGPT 的第一条', reply_text: '', status: 'running', created_at: codexNowIso, finished_at: null, usage: null, error: null, model: 'gpt-5-codex', effort: 'high', sandbox: 'read-only', job_id: null }]
  const snapBeforeSend = pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/snapshot') === 0 }).length
  await findCodex().props.onSend({ text: '给 ChatGPT 的第一条', model: 'gpt-5-codex', effort: 'high', sandbox: 'read-only' })
  await vmDrain(ph.host, 8)
  const sendCall = pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/send') === 0 })[0]
  const wsAfterSend = findCodex()
  check2('v22 page codex send: POST /api/codex/send with postJson headers + exact {dsh_session_id,text,model,effort,sandbox}; draft cleared; snapshot refreshed', !!sendCall && sendCall.method === 'POST' && sendCall.init.credentials === 'same-origin' && sendCall.init.cache === 'no-store' && sendCall.init.headers['content-type'] === 'application/json' && sendCall.init.headers.accept === 'application/json' && sendCall.init.headers['x-dsh-employee-center'] === '1' && sendCall.body.dsh_session_id === 'sess-1' && sendCall.body.text === '给 ChatGPT 的第一条' && sendCall.body.model === 'gpt-5-codex' && sendCall.body.effort === 'high' && sendCall.body.sandbox === 'read-only' && Object.keys(sendCall.body).length === 5 && !!wsAfterSend && wsAfterSend.props.draft === '' && wsAfterSend.props.runningHere === true && wsAfterSend.props.awaitingHere === false && pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/snapshot') === 0 }).length > snapBeforeSend)
  // reset guarded while running
  const resetCallsBefore = pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/reset') === 0 }).length
  await wsAfterSend.props.onReset()
  await vmDrain(ph.host, 3)
  const wsGuard = findCodex()
  check2('v22 page codex reset while running: no POST, controlled action error shown by CodexWorkspace', resetCallsBefore === 0 && pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/reset') === 0 }).length === 0 && !!wsGuard && wsGuard.props.actionError.indexOf('先停止当前轮次') >= 0)
  // stop
  const snapBeforeStop = pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/snapshot') === 0 }).length
  await wsGuard.props.onStop()
  await vmDrain(ph.host, 8)
  const cancelCall = pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/cancel') === 0 })[0]
  check2('v22 page codex stop: POST /api/codex/cancel {dsh_session_id} + postJson headers; snapshot refreshed', !!cancelCall && cancelCall.method === 'POST' && cancelCall.init.headers['content-type'] === 'application/json' && cancelCall.init.headers.accept === 'application/json' && cancelCall.init.headers['x-dsh-employee-center'] === '1' && cancelCall.init.credentials === 'same-origin' && cancelCall.init.cache === 'no-store' && JSON.stringify(cancelCall.body) === JSON.stringify({ dsh_session_id: 'sess-1' }) && pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/snapshot') === 0 }).length > snapBeforeStop)
  // complete + reset
  cpx.running = false
  cpx.turns = [{ id: 'ct-page-1', user_text: '给 ChatGPT 的第一条', reply_text: '搞定了', status: 'completed', created_at: codexNowIso, finished_at: codexNowIso, usage: { input_tokens: 100, cached_input_tokens: 10, output_tokens: 20, reasoning_output_tokens: 5 }, error: null, model: 'gpt-5-codex', effort: 'high', sandbox: 'read-only', job_id: null }]
  findCodex().props.setDraft('要清掉的草稿'); ph.host.flush()
  findCodex().props.onReload(); await vmDrain(ph.host, 8)
  const wsDone = findCodex()
  check2('v22 page codex completed snapshot clears running (reset enabled again) and keeps the draft until reset', !!wsDone && wsDone.props.runningHere === false && wsDone.props.draft === '要清掉的草稿' && wsDone.props.data.turns[0].status === 'completed')
  await wsDone.props.onReset(); await vmDrain(ph.host, 8)
  const resetCall = pm.calls.filter(function (c) { return c.url.indexOf('/agy-panel/api/codex/reset') === 0 })[0]
  const wsReset = findCodex()
  check2('v22 page codex reset: POST /api/codex/reset {dsh_session_id} + postJson headers; draft cleared; snapshot refreshed', !!resetCall && resetCall.method === 'POST' && resetCall.init.headers['content-type'] === 'application/json' && resetCall.init.headers['x-dsh-employee-center'] === '1' && resetCall.init.credentials === 'same-origin' && resetCall.init.cache === 'no-store' && JSON.stringify(resetCall.body) === JSON.stringify({ dsh_session_id: 'sess-1' }) && !!wsReset && wsReset.props.draft === '' && wsReset.props.resettingHere === false)
  ph.unmount()

  // quota failure → neutral dot (never fake green/red) and the page still works
  const pmFail = gPageMock({ state: { codexQuota: vmJsonResponse(503, { ok: false, code: 'CODEX_UNAVAILABLE', message: 'quota probe failed' }) } })
  const phF = await mountPageHarness({ width: 1200, employee: 'codex', fetch: pmFail.fetch })
  await vmDrain(phF.host, 8)
  const barF = findOne(phF.host.output, function (el) { return el.type === T.RoomModeBar })
  const barFCap = barF ? capture(barF) : { hosts: [] }
  const dotF = barFCap.hosts.filter(function (el) { return typeof el.props['data-codex-status'] === 'string' })[0]
  check2('v22 page codex quota failure: neutral idle ChatGPT dot (not green/red), unknown label, CodexWorkspace still renders', !!barF && barF.props.codexQuota === null && !!dotF && dotF.props['data-codex-status'] === 'idle' && dotF.props['aria-label'] === 'ChatGPT 状态未知' && !!findOne(phF.host.output, function (el) { return el.type === T.CodexWorkspace }))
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
  const pane0 = findOne(ph.host.output, function (el) { return el.type === T.SessionsPane && el.props.variant === 'inline' })
  const ws0 = findOne(ph.host.output, function (el) { return el.type === T.CodexWorkspace })
  const bound0 = T.knownCodexBindings.get('sess-blank') === true
  if (pane0) pane0.props.onSelect('sess-1')
  await vmDrain(ph.host, 12)
  const pane1 = findOne(ph.host.output, function (el) { return el.type === T.SessionsPane && el.props.variant === 'inline' })
  const treeRaw = pane1 ? JSON.stringify(pane1.props.tree) : ''
  check2('v22 blank-anchor keepalive: ChatGPT-bound blank anchor remembered then kept in the room list after selecting another session', !!pane0 && !!ws0 && pane0.props.selectedId === 'sess-blank' && ws0.props.sessionId === 'sess-blank' && bound0 && !!pane1 && pane1.props.selectedId === 'sess-1' && treeRaw.indexOf('sess-blank') !== -1 && T.knownCodexBindings.get('sess-blank') === true)
  ph.unmount()
  T.knownCodexBindings.clear()
})()

// --- v22 GroupDistributionDrawer: peakCodingRouting toggle + live peak/suggestion + payload + neutral failure ---
await (async function () {
  const prevFetch = globalThis.fetch
  let quotaCalls = 0
  let quotaFail = false
  let lastQuotaInit = null
  globalThis.fetch = function (url, init) {
    const u = String(url)
    if (u.indexOf('/agy-panel/api/codex/quota') === 0) {
      quotaCalls++; lastQuotaInit = init || {}
      return Promise.resolve(quotaFail
        ? vmJsonResponse(503, { ok: false, code: 'CODEX_UNAVAILABLE', message: 'probe failed' })
        : vmJsonResponse(200, { ok: true, quota: { ok: true, fiveH: { remainingPct: 98, usedPct: 2 }, weekly: { remainingPct: 90, usedPct: 10 } }, available: true, availableReason: 'ok', peak: { isPeak: true, period: 'peak', label: 'DeepSeek 峰期', reason: '工作日 09:00–12:00' }, suggestion: { memberId: 'codex', reason: 'DeepSeek 峰期 + ChatGPT 5h 剩 98% → ChatGPT' } }))
    }
    if (u.indexOf('/agy-panel/api/employees') === 0) return Promise.resolve(vmJsonResponse(200, { ok: true, employees: [] }))
    if (u.indexOf('/agy-panel/api/role-templates') === 0) return Promise.resolve(vmJsonResponse(200, { ok: true, templates: [] }))
    return Promise.resolve(vmJsonResponse(200, { ok: true }))
  }
  try {
    const distPayloads = []
    const distGroup = Object.assign({}, gCodexGroup, { peakCodingRouting: true })
    const dh = mountManual(T.GroupDistributionDrawerInner, { t: t, open: true, group: distGroup, onClose: function () {}, onSave: function (payload) { distPayloads.push(payload); return Promise.resolve(Object.assign({}, distGroup, payload)) } })
    dh.flush(); await g4After(dh, 4)
    const autoToggle = findOne(dh.output, el => el.props && el.props['data-auto-handoff'] === '1')
    check2('auto handoff default off', !!autoToggle && !autoToggle.props.checked)
    autoToggle.props.onChange({target:{checked:true}})
    dh.flush()
    const hops = findOne(dh.output, el => el.props && el.props['data-handoff-limit'] === '1')
    check2('auto handoff defaults to five hops', !!hops && hops.props.value === 5)
    hops.props.onChange({target:{value:'3'}})
    dh.flush()
    const textOn = treeText(dh.output)
    const toggle = findOne(dh.output, function (el) { return el.props && el.props['data-peak-coding-toggle'] === '1' })
    check2('v22 distribution: peak routing toggle default ON + hint + live DeepSeek peak / ChatGPT suggestion from /api/codex/quota', !!toggle && toggle.props.type === 'checkbox' && toggle.props.checked === true && textOn.indexOf('按 DeepSeek 峰谷与 ChatGPT 配额自动选编码主力') >= 0 && textOn.indexOf('DeepSeek 峰期') >= 0 && textOn.indexOf('DeepSeek 峰期 + ChatGPT 5h 剩 98% → ChatGPT') >= 0 && quotaCalls >= 1 && !!lastQuotaInit && lastQuotaInit.credentials === 'same-origin' && lastQuotaInit.cache === 'no-store' && lastQuotaInit.headers.accept === 'application/json' && quotaCalls <= 2)
    toggle.props.onChange({ target: { checked: false } }); dh.flush()
    check2('v22 distribution: turning peak routing off shows the neutral off note and hides the suggestion rows', treeText(dh.output).indexOf('自动按峰谷选主力已关闭') >= 0 && !findOne(dh.output, function (el) { return el.props && el.props['data-peak-coding-suggestion'] === '1' }))
    const saveBtn = findEls(dh.output, function (el) { return el.type === 'button' && textOf(el) === '保存分工' })[0]
    if (saveBtn) saveBtn.props.onClick()
    await g4After(dh, 4)
    const dp = distPayloads[distPayloads.length - 1] || {}
    check2('auto handoff settings included on save', dp.autoHandoff === true && dp.autoHandoffMaxHops === 3)
    check2('v22 distribution save: peakCodingRouting false travels via existing onSave payload with members/codex + existing fields, no toneMode/hub/cwd', dp.peakCodingRouting === false && dp.group_id === gCodexGroup.id && Array.isArray(dp.members) && dp.members.length === 3 && dp.members[2].id === 'codex' && dp.members[2].provider === 'codex' && dp.members[2].defaultChannel === 'codex' && !Object.prototype.hasOwnProperty.call(dp, 'toneMode') && !Object.prototype.hasOwnProperty.call(dp, 'hubSessionId') && !Object.prototype.hasOwnProperty.call(dp, 'cwd'))
    dh.unmount()
    // quota probe failure → neutral unknown, no suggestion name, no throw
    quotaFail = true
    const dh2 = mountManual(T.GroupDistributionDrawerInner, { t: t, open: true, group: Object.assign({}, gCodexGroup, { peakCodingRouting: true }), onClose: function () {}, onSave: function () { return Promise.resolve(gCodexGroup) } })
    dh2.flush(); await g4After(dh2, 4)
    const textFail = treeText(dh2.output)
    const dh2Cap = capture(dh2.output)
    check2('v22 distribution quota failure degrades neutral: 状态未知 note, no fake suggested lead', textFail.indexOf('状态未知，暂不建议切换主力') >= 0 && !dh2Cap.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-peak-value--codex') !== -1 }) && !dh2Cap.hosts.some(function (el) { return typeof el.props.className === 'string' && el.props.className.indexOf('ec-group-peak-row--sug') !== -1 }))
    dh2.unmount()
  } finally {
    globalThis.fetch = prevFetch
  }
})()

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
