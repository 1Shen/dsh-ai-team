// Client half of the employee center + Gemini process panel.
// - main key `employees` (sidebar.panellist id `employees`, order 20): QQNT-style
//   employee center for the DeepSeek and Gemini employees.
// - right-sidebar tab (kind `agy-panel`): read-only Gemini process view bound to
//   the current local DSH session (falls back to the legacy global snapshot when
//   no sessionId is passed).
// - conversation header button: opens the right-sidebar tab (the only place that
//   opens the right sidebar; the employee center never does).
// All data comes from the same-origin Host route /agy-panel/api/* (authenticated
// by the host). Plain browser ESM-style module: no JSX, no build step.
window.__ModuleLoader__.load({
  id: '@local/dsh-ai-team',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const useState = React.useState
    const useEffect = React.useEffect
    const useRef = React.useRef

    const ID = '@local/dsh-ai-team'
    const KIND = 'agy-panel'
    const NS = 'agyPanel'
    const POLL_RUNNING_MS = 1000
    const POLL_IDLE_MS = 2500
    const MAX_TIMELINE_ITEMS = 200
    const MAX_MESSAGE_CHARS = 30000
    const LS_COLLAPSED = 'ec.panel.collapsed'
    const LS_MODEL = 'dsh-employee-center.v1.model'
    const LS_LAST_SESSION = 'dsh-employee-center.v1.lastSession'
const LS_LAST_EMPLOYEE = 'ec.last.employee.v1'
const LS_SESSIONS_VIEW = 'ec.sessions.view.v1'
const LS_NATIVE_WORKSPACE_VIEW = 'dsh.workspace.view.v5' // read-only seed; never written here
const LS_ROOM_MODES = 'ec.room.modes.v1'
    const VIEW_MODES = ['workspace-tree', 'workspace', 'flat']
    const DEFAULT_VIEW_MODE = 'workspace-tree'
    const SUMMARY_POLL_MS = 5000
    const SUMMARY_FRESH_MS = 15000
    const BINDINGS_SUMMARY_URL = '/agy-panel/api/bindings_summary'
    const HANDOFF_GEMINI_HEADER = '来自 Gemini 的回复（请核对后发送）：'
    const FILL_DRAFT_RETRY_MS = 220
    const FILL_DRAFT_TIMEOUT_MS = 5000
    // --- v2.1 third employee: 「出差 DS」 remote DSH (same-origin /dsh-relay/api/*) ---
    const REMOTE_HEALTH_URL = '/dsh-relay/api/health'
    const REMOTE_SNAPSHOT_URL = '/dsh-relay/api/snapshot'
    const REMOTE_SEND_URL = '/dsh-relay/api/send'
    const REMOTE_NEW_URL = '/dsh-relay/api/new'
    const REMOTE_REFRESH_URL = '/dsh-relay/api/refresh'
    const REMOTE_POLL_ACTIVE_MS = 2000
    const REMOTE_POLL_IDLE_MS = 4500
    const REMOTE_POLL_BACKGROUND_MS = 8000
    const REMOTE_REFRESH_DEBOUNCE_MS = 3000
    const REMOTE_ACTIVE_STATES = ['pending', 'queued', 'approved', 'running', 'uploading', 'downloading']
    const REMOTE_FAILED_STATES = ['failed', 'denied', 'expired']
    const REMOTE_FOLD_CHARS = 1200
    const REMOTE_FOLD_LINES = 14
    const REMOTE_NOTICE_MS = 8000
    // --- v3 G2 group chat (shared memory / auto-call / DeepSeek+Gemini models) ---
    const GROUP_SNAPSHOT_URL = '/agy-panel/api/group/snapshot'
    const GROUP_DM_PROGRESS_URL = '/agy-panel/api/group/dm-progress'
    const GROUP_MEMORY_LIST_URL = '/agy-panel/api/group/memory/list'
    const GROUP_CREATE_URL = '/agy-panel/api/group/create'
    const GROUP_UPDATE_URL = '/agy-panel/api/group/update'
    const GROUP_SEND_URL = '/agy-panel/api/group/send'
    const GROUP_CANCEL_URL = '/agy-panel/api/group/cancel'
    const GROUP_CLAIM_CODE_URL = '/agy-panel/api/group/claim-code'
    const GROUP_SYNTHESIZE_URL = '/agy-panel/api/group/synthesize'
    const GROUP_MEMORY_SAVE_URL = '/agy-panel/api/group/memory/save'
const GROUP_MEMORY_DELETE_URL = '/agy-panel/api/group/memory/delete'
const EMPLOYEE_LIST_URL = '/agy-panel/api/employees'
const EMPLOYEE_SAVE_URL = '/agy-panel/api/employees/save'
const PERSONA_LIST_URL = '/agy-panel/api/personas'
const PERSONA_SAVE_URL = '/agy-panel/api/personas/save'
const PERSONA_RESTORE_URL = '/agy-panel/api/personas/restore'
const PERSONA_DELETE_URL = '/agy-panel/api/personas/delete'
const ROLE_TEMPLATE_LIST_URL = '/agy-panel/api/role-templates'
const ROLE_TEMPLATE_APPLY_URL = '/agy-panel/api/role-templates/apply'
const GROUP_ASSIGNMENT_GENERATE_URL = '/agy-panel/api/group/assignment/generate'
    // --- v5 Gemini App manual handoff (browser mode; group Gemini member only) ---
    const GROUP_HANDOFF_IMPORT_URL = '/agy-panel/api/group/handoff/import'
    const GROUP_HANDOFF_SKIP_URL = '/agy-panel/api/group/handoff/skip'
const GROUP_HANDOFF_RETRY_URL = '/agy-panel/api/group/handoff/retry'
const ROOMS_SNAPSHOT_URL = '/agy-panel/api/rooms/snapshot'
const ROOM_MODE_URL = '/agy-panel/api/rooms/mode'
const ROOM_ANCHOR_URL = '/agy-panel/api/rooms/anchor'
const ROOM_NEW_URL = '/agy-panel/api/rooms/new'
const ROOM_ARCHIVE_URL = '/agy-panel/api/rooms/archive'
const DIAG_REPORT_URL = '/agy-panel/api/diag/report'
    // --- v22 ChatGPT (Codex) private chat + peak/quota routing ---
    const CODEX_SNAPSHOT_URL = '/agy-panel/api/codex/snapshot'
    const CODEX_MODELS_URL = '/agy-panel/api/codex/models'
    const CODEX_QUOTA_URL = '/agy-panel/api/codex/quota'
    const CODEX_SEND_URL = '/agy-panel/api/codex/send'
    const CODEX_CANCEL_URL = '/agy-panel/api/codex/cancel'
    const CODEX_RESET_URL = '/agy-panel/api/codex/reset'
    const CODEX_POLL_RUNNING_MS = 2000
    const CODEX_QUOTA_POLL_MS = 30000
    const CODEX_DEFAULT_MODEL = 'gpt-6.3-astra'
    const CODEX_DEFAULT_MODEL_LABEL = 'GPT-6.3-Astra'
    const CODEX_DEFAULT_SANDBOX = 'workspace-write'
    const CODEX_SANDBOX_MODES = ['read-only', 'workspace-write', 'danger-full-access']
    const CODEX_EFFORT_VALUES = ['low', 'medium', 'high', 'xhigh', 'max', 'ultra', 'persistent']
    const CODEX_EFFORT_FALLBACK = ['low', 'medium', 'high']
    const CODEX_EFFORT_LABEL_KEYS = {
      low: 'codexEffortLow', medium: 'codexEffortMedium', high: 'codexEffortHigh',
      xhigh: 'codexEffortXHigh', max: 'codexEffortMax', ultra: 'codexEffortUltra', persistent: 'codexEffortPersistent',
    }
    const CODEX_SANDBOX_LABEL_KEYS = {
      'read-only': 'codexSandboxReadOnly', 'workspace-write': 'codexSandboxWorkspaceWrite', 'danger-full-access': 'codexSandboxFullAccess',
    }
    // Public, user-click-only entry page; never auto-opened, never driven.
    const GEMINI_APP_URL = 'https://gemini.google.com/app'
    const GROUP_HANDOFF_MAX_TEXT_CHARS = 20000
    const INBOX_URL = '/agy-panel/api/inbox'
    const INBOX_POLL_MS = 4000
    const INBOX_HIDDEN_POLL_MS = 30000
    const GROUP_POLL_MS = 1000
const GROUP_MAX_TEXT_CHARS = 20000
const GROUP_CITED_MAX = 8
    const GROUP_NAME_MAX = 40
    const GROUP_MEMORY_KINDS = ['task', 'fact', 'decision', 'preference', 'note', 'profile', 'habit', 'rule']
    const GROUP_PROFILE_KINDS = ['profile', 'habit', 'rule']
    const GROUP_MEMORY_CONFIDENCES = ['confirmed', 'inferred']
    const GROUP_DEFAULT_INTRANET_KEYWORDS = ['内网', '内网库', '内网服务器', '内网数据库', '线上环境', '测试服', '跳板机', '发版', '部署到内网', '远程验证', '出差DS', '出差 DS', '内网DS', '内网 DS']
const GROUP_ACTIVE_MODEL_PROVIDERS = ['deepseek', 'gemini', 'codex']
    const GROUP_TONE_MODES = ['work', 'casual']
    const GROUP_EFFORT_COMPLEX_KEYWORDS = ['架构', '重构', '调试', '排障', '根因', '疑难', '多步', '长程', '审计', '安全评估', '并发', '性能', '迁移', '跨文件', '多文件', '完整实现', '完整方案', '详细设计', '方案设计', '评审', '测试', '排查', '优化', '部署', '复杂', '深入', '详细', '全面', 'architect', 'refactor', 'debug', 'troubleshoot', 'root cause', 'audit', 'security', 'concurren', 'performance', 'migrat', 'cross-file', 'multi-file', 'review', 'test', 'optimi', 'deploy', 'complex', 'detailed', 'comprehensive']
    const DEFAULT_MODEL = 'gemini-4-neon-high'
    const MODEL_OPTIONS = [
      { id: 'gemini-4-neon-xhigh', label: 'Neon XHigh' },
      { id: 'gemini-4-neon-high', label: 'Neon High' },
      { id: 'gemini-4-neon-medium', label: 'Neon Medium' },
      { id: 'gemini-4-neon-low', label: 'Neon Low' },
    ]
    // Data-driven employee roster. The third employee (出差 DS / remote DSH) is
    // only rendered while its /dsh-relay/api/health probe succeeds.
    const EMPLOYEES = [
      { id: 'gemini', name: 'Gemini', initial: 'G', avatar: '/agy-panel/avatar/gemini.png', accent: 'var(--ec-gemini-accent)' },
      { id: 'deepseek', name: 'DeepSeek', initial: 'D', avatar: '/agy-panel/avatar/deepseek.png', accent: 'var(--dsw-alias-brand-primary)' },
      { id: 'codex', name: 'ChatGPT', initial: 'C', avatar: '/agy-panel/avatar/codex.png', accent: 'var(--dsw-alias-brand-primary)' },
      { id: 'intranet', name: '出差 DS', title: '出差 DS（内网 DS）', initial: '内', avatar: '/agy-panel/avatar/intranet.png', accent: 'var(--dsw-alias-brand-primary)', badge: 'globe' },
    ]
    const STARTERS = ['starter1', 'starter2']

    const zhNative = {
      panelLabel: 'AI们',
      employeesLabel: '成员切换',
      open: 'Gemini',
      openTitle: '打开 Gemini 过程面板',
      guideDesc: '查看 Gemini 对话过程与 DSH 任务',
      readOnly: '只读',
      refresh: '刷新',
      retry: '重试',
      loading: '正在加载…',
      statusRunning: '运行中',
      statusCompleted: '已完成',
      statusFailed: '失败',
      statusCancelled: '已取消',
      statusUnknown: '未知',
      noTurn: '还没有 Gemini 对话记录',
      noTurnHint: '通过 AI们的 Gemini 私聊中 发送一条消息后，这里会显示用户原文、回答、工具步骤和 token 用量。',
      turnLabel: '轮次',
      latestTurn: '最新 / 当前轮次',
      latestTurnN: '最新 / 当前轮次（共 {n} 轮）',
      lookupFailed: '读取面板数据失败：{msg}',
      tokens: 'tokens {n}',
      tokensLive: '最近步骤 tokens {n}',
      duration: '耗时',
      userLabel: '用户',
      agyLabel: 'Gemini',
      finalBadge: '最终答复',
      streaming: '生成中…',
      toolLabel: '工具',
      toolRunning: '运行中',
      toolDone: '完成',
      toolError: '错误',
      argsLabel: '参数',
      outputLabel: '输出（{n} 字符）',
      outputEmpty: '（无输出）',
      jobLink: '查看任务 {id}',
      truncated: '内容过长，已截断',
      timelineTruncated: '时间线过长，只显示最近 {n} 条',
      noTimeline: '本轮暂无事件',
      errorStep: '错误步骤',
      jobsTitle: 'DSH 任务',
      jobsScope: '全部任务，不随上方轮次筛选',
      jobsCount: '{total} 个任务 · {running} 个运行中',
      jobsEmpty: '还没有通过 agy-dsh MCP 创建的 DSH 任务。',
      jobsTruncated: '只显示最近 {shown} 个，共 {total} 个任务。',
      jobTask: '任务',
      jobAnswer: '最终答复',
      jobAnswerChars: '最终答复（{n} 字符）',
      jobError: '错误',
      jobSession: 'DSH 会话',
      jobNoSession: '尚未创建会话',
      openSession: '打开 DSH 会话',
      copyId: '复制 ID',
      copied: '已复制',
      copyFailed: '复制失败，请手动选中 ID 复制',
      openFailed: '无法打开该会话，可复制 ID 手动查找',
      jobNoAnswer: '（无答复文本）',
      permission: '权限 {mode}',
      cwdLabel: '目录 {name}',
      turnNotFound: '找不到所选轮次，已显示最新轮次',
      footer: '只读 · 仅页面可见时刷新：运行中每 1 秒，空闲每 2.5 秒',
      updatedAt: '更新于 {time}',
      eventCount: '{n} 条事件',
      // --- employee center ---
      dsIdle: '空闲',
      dsWorking: '工作中',
      dsApproval: '待审批',
      dsAnswer: '待回答',
      gsIdle: '空闲',
      gsThinking: '思考中',
      gsTool: '调用工具',
      gsFailed: '失败',
      gsBusy: '正在回复',
      sessionsTitle: '会话',
      sessionsCollapse: '收起会话列表',
      sessionsExpand: '展开会话列表',
      sessionsBack: '← 会话列表',
      sessionsEmpty: '还没有可显示的会话',
      sessionsEmptyHint: '在 DSH 中新建或打开一个会话后，会出现在这里。',
      otherSessions: '其他会话',
      noGeminiYet: '尚未与 Gemini 对话',
      boundGemini: '已绑定 Gemini 对话',
      sessionMenuTitle: '切换会话',
      noSessionSelected: '未选择会话',
      pickSession: '请先在会话列表中选择一个会话。',
      newChat: '新对话',
      newing: '正在新开…',
      process: '过程',
      openOriginal: '原会话 ↗',
      openOriginalTitle: '进入原生 DeepSeek 会话',
      copyBinding: '复制绑定 ID',
      bindingNone: '未绑定',
      modelUnset: '模型未定',
      stopBeforeNew: '先停止当前轮次再新开对话。',
      busyOther: 'Gemini 正在回复「{title}」',
      busyOtherUnknown: 'Gemini 正在回复另一个会话',
      goView: '去查看',
      loadingThread: '正在加载 Gemini 对话…',
      emptyTitle: '还没有和 Gemini 对话',
      emptyHint: '在下面输入消息，开始和 Gemini 成员对话。',
      starter1: '帮我看看当前工作区的结构',
      starter2: '总结一下最近的改动',
      today: '今天',
      yesterday: '昨天',
      awaiting: '已发送，等待 Gemini 开始…',
      thinking: 'Gemini 正在思考…',
      sourceCommand: '/gemini',
      retrySend: '重试',
      cancelledNote: '已停止',
      turnErrorFallback: 'Gemini 调用失败，请稍后重试。',
      emptyReply: '（Gemini 没有返回文本）',
      refreshFailed: '刷新失败，显示的是上次数据。',
      loadFailed: '读取 Gemini 数据失败：{msg}',
      backToLatest: '回到最新',
      toolsCalled: '✓ 已调用 {n} 个工具',
      toolsCalledSomeFailed: '⚠ 已调用 {n} 个工具（{f} 个出错）',
      awaitingTimeout: '还没有看到新的轮次，请稍后刷新看看。',
      placeholder: '给 Gemini 发消息…',
      placeholderBusy: 'Gemini 正忙，可以先写草稿…',
      geminiComposerPlaceholder: '给 Gemini 发消息…',
      deepSeekComposerPlaceholder: '给 DeepSeek 发消息…',
      placeholderNoSession: '请先选择一个会话',
      send: '发送',
      stop: '停止',
      stopping: '正在停止…',
      sending: '发送中…',
      modelLabel: '模型',
      hintEnter: 'Enter 发送 · Shift+Enter 换行',
      tooLong: '消息过长（超过 30000 字符），请拆段发送或放到文件里。',
      charCount: '{n} / 30000 字',
      busySendDisabled: 'Gemini 正忙，等当前一轮结束后再发送。',
      dismiss: '关闭',
      sendFailed: '发送失败，请稍后重试。',
      stopFailed: '停止失败，请稍后重试。',
      newFailed: '新开对话失败，请稍后重试。',
      errRelayBusy: 'Gemini 上一轮还没结束，等它跑完再发。',
      errTooLong: '消息过长（超过 30000 字符），请拆段发送或放到文件里。',
      errUnavailable: '找不到该会话的工作目录，无法发送。',
      errRelayUnavailable: '无法启动 Gemini 通道，请检查 Python 环境。',
      errEmpty: '消息不能为空。',
      errNoActive: '当前没有正在运行的 Gemini 轮次。',
      errNotOwner: '正在运行的是另一个会话的 Gemini 轮次。',
      errGeneric: '操作失败，请稍后重试。',
      dsWorkbench: 'DeepSeek 工作台',
      dsEnterNative: '进入原生 DeepSeek 对话',
      dsNewChat: '新建对话',
      dsEmptyTitle: '还没有本地 DeepSeek 会话',
      dsEmptyHint: '新建一个对话，或先在 DSH 中打开一个会话。',
      dsCwd: '工作目录',
      dsWorkspace: '工作区',
      dsModel: '模型',
      dsLastActive: '最近活跃',
      dsState: '状态',
      dsModelNative: '由原生会话设置',
      dsNote: 'DeepSeek 的完整聊天仍在原生对话中进行；这里只展示状态并跳到原生会话。',
      dsNoCwd: '（未记录）',
      dsNoWorkspace: '（未匹配到工作区）',
      dsOpenFailed: '无法打开该会话，请在左侧会话树中重试。',
      dsNewFailed: '新建对话失败，请稍后重试。',
      dsPreset: '预设',
      drawerTitle: '过程与任务',
      drawerHint: '只读 · 当前会话',
      processSection: 'Gemini 过程',
      noProcess: '当前会话还没有 Gemini 过程记录。',
      relatedTasks: '关联任务',
      otherTasks: '其他任务（{n}）',
      jobsScopeNew: '关联当前会话轮次的任务已置顶，其余任务收在「其他任务」里。',
      turnLabelShort: '轮次 {n}',
      rightTitle: 'Gemini 过程',
      rightTabTitle: 'Gemini 过程',
      rightEmptyTitle: '还没有 Gemini 过程',
      rightEmptyHint: '这个本地会话还没有绑定 Gemini 对话。在 AI们的 Gemini 私聊中 发送第一条消息后，这里会显示过程与任务。',
      rightThreadSub: '当前本地会话的 Gemini 绑定线程 · 只读',
      rightNoBinding: '未绑定 Gemini 对话',
      // --- v2: workspace tree / shell / handoff / boundaries ---
      viewTree: '目录树',
      viewWorkspace: '工作区',
      viewFlat: '平铺',
      viewModeLabel: '会话分组方式',
      ungrouped: '未分组',
      workspaceCollapse: '折叠这个工作区',
      workspaceExpand: '展开这个工作区',
      workspaceRunning: '该工作区有会话正在运行',
      turnCountTotal: '共 {n} 轮',
      openNativeDetail: '原生详情 / 轨迹 ↗',
      newBlockedBusy: 'Gemini 正忙，等当前一轮结束后再新开对话。',
      handoffToDeepSeek: '转交给 DeepSeek（填入草稿）',
      handoffFilled: '已填入 DeepSeek 草稿（未发送）',
      handoffMerged: '已追加到 DeepSeek 草稿（未发送）',
      handoffAlready: 'DeepSeek 草稿已包含这段内容（未重复写入，未发送）',
      handoffCopied: '无法直接填入草稿，已复制到剪贴板，请在输入框粘贴',
      handoffFailedBoth: '无法直接填入草稿，也无法写入剪贴板，请手动复制。',
      toGemini: '带剪贴板内容到 Gemini',
      toGeminiHint: '切到 Gemini，并把剪贴板文本填入该会话草稿（仅点击时读取剪贴板）',
      toGeminiFilled: '已切到 Gemini，并把剪贴板内容填入草稿（未发送）',
      toGeminiSwitchedNoClipboard: '已切到 Gemini；剪贴板为空或未读到内容，请手动粘贴',
      pageErrorTitle: 'AI们出错了',
      pageErrorHint: '界面组件发生异常，已拦截本次渲染错误，不影响 DSH 的其他功能。',
      reloadPage: '重新加载页面',
      sessionsError: '会话列表出错了：{msg}',
      geminiError: 'Gemini 工作区出错了：{msg}',
      dsWorkspaceError: 'DeepSeek 原生工作区出错了：{msg}',
      drawerError: '过程抽屉出错了：{msg}',
      rightPaneError: 'Gemini 过程面板出错了：{msg}',
      componentError: '组件异常：{msg}',
      clipboardFailed: '无法写入剪贴板，请手动复制。',
      // --- v2.1: 出差 DS (remote DSH) ---
      remoteEmployeeName: '出差 DS',
      remoteEmployeeHint: '出差 DS（内网 DS）',
      remoteStatusPending: '待审批',
      remoteStatusActive: '运行中',
      remoteStatusFailed: '失败',
      remoteStatusOnline: '在线空闲',
      remoteStatusOffline: '离线',
      remoteStatusUnconfigured: '未配置',
      remoteStatusUnchecked: '未检测',
      remoteStatusUnknown: '未知',
      remotePillOnline: '在线',
      remotePillOffline: '离线',
      remotePillUnconfigured: '未配置',
      remotePillUnknown: '未知',
      remoteWorkspaceFallbackTitle: '出差 DS 工作区',
      remoteNoRemoteSession: '未绑定远端会话',
      remoteLocalSessionShort: '本地会话 {id}',
      remoteCopyRemoteSession: '复制远端会话 ID',
      remoteRefreshing: '刷新中…',
      remoteRefreshTooSoon: '刷新过于频繁，请 3 秒后再试',
      remoteRefreshDebounced: '刷新请求已合并，稍后显示最新结果',
      remoteRefreshFailed: '刷新失败，请稍后重试。',
      remoteUnconfiguredHint: '出差 DS 尚未配置，暂时无法发送。',
      remoteOfflineGeneric: '内网当前离线，暂时无法发送。',
      remotePendingTitle: '待审批 {n} 项',
      remotePendingNone: '暂无待审批事项',
      remotePendingNoneOffline: '暂无待审批事项 · 当前离线',
      remotePendingHint: '请到内网执行 /relay pending 查看并批准',
      remotePendingTaskCodeHint: '本页刚发送的验证码见下方任务卡（仅本次显示）',
      remotePendingLoading: '正在读取待审批…',
      remotePendingError: '读取待审批信息失败：{msg}',
      remoteTypeTask: '任务',
      remoteTypePull: '文件拉取',
      remoteTypePush: '文件推送',
      remoteTypeSecret: '凭据保存',
      remoteTypeOther: '其他',
      remoteRemainingMinutes: '剩余 {n} 分钟',
      remoteExpired: '已过期',
      remoteFoldExpand: '展开',
      remoteFoldCollapse: '收起',
      remoteWorkspaceTag: '工作区 {name}',
      remoteApprovalIntranetTag: '需内网批准',
      remoteApprovalLocalTag: '本机确认',
      remoteStatePending: '待审批',
      remoteStateQueued: '排队中',
      remoteStateApproved: '已批准',
      remoteStateRunning: '运行中',
      remoteStateUploading: '上传中',
      remoteStateDownloading: '下载中',
      remoteStateCompleted: '已完成',
      remoteStateFailed: '失败',
      remoteStateDenied: '已拒绝',
      remoteStateExpired: '已过期',
      remoteStateCancelled: '已取消',
      remoteStateUnknown: '未知状态',
      remoteViaDeepSeek: 'via DeepSeek',
      remoteEmptyTitle: '还没有外派任务',
      remoteEmptyHint: '在下方输入指令，直接交给正在出差的 DeepSeek。',
      remotePendingNoCode: '等待内网批准，可在内网 /relay pending 查看',
      remoteCodeLabel: '内网批准验证码',
      remoteCopyRelay: '复制 /relay 命令',
      remoteCopyFailed: '复制失败，请手动复制。',
      remoteCodeExpired: '验证码已过期',
      remoteCodeExpiresIn: '还有 {time} 过期',
      remoteStopUnsupported: '暂不支持远程停止',
      remoteProgressLabel: '进度',
      remoteNoResult: '（没有结果文本）',
      remoteTaskFailedFallback: '任务失败，未返回错误详情。',
      remoteTaskDeniedFallback: '内网拒绝了该任务。',
      remoteTaskExpiredFallback: '审批已过期，请重新发送。',
      remoteUnknownStateNote: '未知状态（{state}）',
      remoteNewMarker: '下次发送将开启新远端子会话',
      remoteNewResetAt: '重置时间 {time}',
      remoteNewFailed: '新对话标记失败，请稍后重试。',
      remoteSendFailed: '发送失败，请稍后重试。',
      remotePlaceholder: '给出差 DS 发消息…',
      remotePlaceholderOffline: '内网离线，暂时无法发送…',
      remotePlaceholderUnconfigured: '出差 DS 尚未配置，暂时无法发送…',
      remotePlaceholderSending: '发送中…',
      remoteApprovalToggle: '需内网验证码批准',
      remoteComposerWorkspace: '工作区: {name}',
      remoteComposerNoWorkspace: '未命名工作区',
      remoteRecords: '外派记录',
      remoteRecordsTitle: '外派记录',
      remoteRecordsSubtitle: '最近 30 条（含工具发起的请求）· 只读',
      remoteRecordsEmpty: '暂无外派记录',
      remoteRecordsEmptyHint: '通过AI们或 DeepSeek 工具发出的请求会显示在这里。',
      remoteRecordsError: '读取外派记录失败：{msg}',
      remoteRecordsLoading: '正在读取外派记录…',
      remoteSnapshotFailed: '读取出差 DS 数据失败：{msg}',
      remoteTaskCardError: '这条外派任务显示失败：{msg}',
      remotePendingBarError: '待审批条显示失败：{msg}',
      remoteComposerError: '远程输入框显示失败：{msg}',
      remoteWorkspaceError: '出差 DS 工作区出错了：{msg}',
      remoteLoading: '正在读取出差 DS 数据…',
      remoteNoTasks: '尚未外派任务',
      remoteSummaryPendingNew: '待开启新会话',
      remoteSummaryPending: '待审批 · {text}',
      remoteSummaryQueued: '排队中 · {text}',
      remoteSummaryRunning: '运行中 · {text}',
      remoteSummaryCompleted: '已完成 · {text}',
      remoteSummaryFailed: '失败 · {text}',
      remoteSummaryDenied: '已拒绝 · {text}',
      remoteSummaryExpired: '已过期 · {text}',
      remoteSummaryUnknown: '未知状态 · {text}',
      cancel: '取消',
      copy: '复制',
      groupEntry: '群聊',
      groupEntryTitle: '群聊（DeepSeek 与 Gemini 协作）',
      groupRunning: '运行中',
      groupNoPreview: '还没有消息',
      groupUnnamed: '未命名群聊',
      groupListTitle: '群聊',
      groupListLoading: '正在加载群聊…',
      groupListError: '群聊列表出错了：{msg}',
      groupLoadFailed: '读取群聊失败：{msg}',
      groupLoadErrorGeneric: '请稍后重试。',
      groupEmptyListTitle: '还没有群聊',
      groupEmptyListHint: '新建一个群聊，让 DeepSeek 与 Gemini 一起协作。',
      groupNewChat: '新建群聊',
      roomModeGroup: '群聊·全员',
      roomModeGroupTitle: '全员协作：路由、开工前确认、并行成员与整合',
      roomModeLabel: '房间模式',
      roomAnchorFailed: '创建房间私聊会话失败，请稍后重试。',
      roomModeFailed: '切换房间模式失败，请稍后重试。',
      roomNewConversation: '新建会话',
      roomNewCreating: '正在新建…',
      roomNewFailed: '新建会话失败，请稍后重试。',
      voiceInputTitle: '语音输入',
      voiceInput: '语音输入',
      voiceRequesting: '正在请求麦克风…',
      voiceRecording: '正在录音…',
      voiceTranscribing: '正在识别…',
      voiceStop: '停止录音',
      voiceUnavailable: '语音输入服务不可用。',
      voiceTooLarge: '录音太长了（超过 4 MB），请缩短后再试。',
      voiceStartFailed: '无法开始录音，请检查麦克风权限。',
      voiceFailed: '语音识别失败，请稍后重试。',
      voiceEmpty: '没有识别到文字。',
      composerUsageTitle: '本轮 {round} tok · 总计 {total} tok',
      composerRoundTokens: '本轮 {n} tok',
      composerTotalTokens: '总计 {n} tok',
      composerCacheHit: '缓存命中 {n}%',
      composerStatsTurns: '{turns} 轮',
      composerStatsCounts: '{turns} 轮 {steps} 步',
      composerTokCount: '{count} tok',
      composerUsageDialogTitle: 'Token 用量',
      composerUsageRoundRow: '本轮用量',
      composerUsageCacheHitRow: '缓存命中',
      composerUsageInputRow: '未缓存输入',
      composerUsageCacheReadRow: '缓存读取',
      composerUsageOutputRow: '输出',
      archiveSession: '归档会话',
      sessionMoreActions: '更多操作',
      archiveSuccess: '已归档会话。',
      archiveFailed: '归档会话失败，请稍后重试。',
      archiveConfirmTitle: '停止任务并归档？',
      archiveConfirmDesc: '会话「{title}」还有任务在运行，确认停止并归档吗？',
      archiveConfirmAction: '停止并归档',
      composerModelLoading: '加载模型…',
      composerModelEmpty: '选择模型',
      composerModelSelectFailed: '切换模型失败，请稍后重试。',
      groupModelSeat: '本轮模型',
      groupModelAuto: '自动分工',
      groupModelIntranet: '出差 DS（内网）',
      groupModelMulti: '自定义分工',
      groupNameLabel: '群聊名称',
      groupNamePlaceholder: '例如：成员协作群',
      groupNameHint: '1–{max} 个字。',
      groupNameInvalid: '群聊名称需为 1–{max} 个字。',
      groupCreating: '正在创建…',
      groupCreateBtn: '创建',
      groupCreateFailed: '创建群聊失败，请稍后重试。',
      groupCreateError: '新建群聊出错了：{msg}',
      groupLoading: '正在加载群聊…',
      groupIdle: '空闲',
      webPair: '配对 Gemini Web',
      webInstall: '在 chrome://extensions 开启开发者模式，加载 gemini-web-bridge，再到扩展中粘贴配对口令。端口',
      webCopy: '复制配对口令',
      webRotate: '轮换并复制口令',
      webCopied: '已复制',
      webResearch: '去 Gemini 调研',
      webFill: '打开并填入，手动发送',
      webClose: '关闭',
      webReport: 'Gemini Web 外部报告',
      webFailed: '桥接请求失败，请检查服务状态',
      webRoomError: '房间或工作目录不可用，请重新选择会话',
      webQueueFull: '待填提示词已满，请先在 Gemini 领取或等待五分钟',
      webCopyError: '复制失败，请检查剪贴板权限',
      webChrome: '无法启动 Chrome，请手动打开 Gemini 网页',
      groupMemberDisabled: '已停用',
      groupDeepSeekChannelHint: '本地 / 需内网时经出差 DS',
      groupQueueCount: '排队 {n}',
      groupDistributionBtn: '分工',
      groupDistributionTitle: '模型分工',
      groupDistHint: '仅对之后的任务生效。',
      groupDistGroupSettings: '群级设置',
      groupDistAutoCall: '自动按能力呼叫',
      groupDistSynthesis: '多成员成功后自动整合',
      groupDistSynthesisExecutor: '整合执行者',
      groupRelayAuto: '自动交接（5 秒后执行，切换房间仍继续）',
      groupRelayHops: '最多自动交接次数',
      groupRelayNow: '立即执行',
      groupRelayChecking: '正在检查额度…',
      groupRelayCountdown: '{n} 秒后自动交接 · 第 {hop}/{maxHops} 跳',
      groupRelaySent: '已自动交接',
      groupRelayManual: '已手动交接',
      groupRelayCancelled: '已取消自动交接，可手动接手',
      groupRelayRecord: '由 {from} 自动交接给 {to}（第 {hop}/{maxHops} 跳）',
      groupRelayConfirm: '由 {from} 手动交接给 {to}',
      groupRelayQueue: '已排队，等待执行',
      groupRelayDisabled: '未开启自动交接',
      groupRelayToggle: '自动交接',
      groupRelayLimit: '已达 {maxHops} 跳上限，请手动确认',
      groupRelayVisited: '目标已在本链发言，请手动确认',
      groupRelayUnknown: '额度未知，请手动确认',
      groupRelayExhausted: '额度已用完，已停止自动交接',
      groupRelayRestart: '服务重启，请手动确认',
      groupRelayObsolete: '任务已更新，请手动确认',
      groupRelaySingle: '仅单人成功回复可自动交接',
      groupRelayIntranet: '内网通道仅支持手动交接',
      groupRelayTarget: '目标不可用',
      groupRelayFailed: '自动交接失败，请手动确认',
      groupDistAutoMemory: '自动沉淀任务记忆',
      groupDistAutoEffort: '自动档位',
      groupEffortSticky: '会话锁定（推荐·保缓存）',
      groupEffortPerTurn: '逐轮自动',
      groupEffortDisabled: '关闭（沿用默认）',
      groupEffortReused: '沿用锁定·保缓存',
      groupEffortAuto: '自动',
      groupEffortManual: '手动',
      groupEffortClear: '解除全部锁定',
      groupEffortInstant: '成员档位（立即生效）',
      groupDistAutoEffortHint: '{normal} · {complex}，不自动开 max/xhigh',
      groupDistApproval: '默认内网审批',
      groupDistApprovalLocal: '本机确认（local）',
      groupDistApprovalIntranet: '需内网验证码批准（intranet）',
      groupDistTimeoutLabel: '成员超时（秒）',
      groupDistTimeoutUnlimited: '不限时间（不自动超时）',
      groupDistTimeoutUnlimitedShort: '不限时',
      groupDistTimeoutUnlimitedHint: '开启后成员任务不会自动超时，可能长期占用本群队列，需要手动点「取消本轮」。',
      groupDistIntranetKeywords: '内网关键词（逗号分隔）',
      groupDistMembersTitle: '模型成员',
      groupDistMembersHint: '成员来自全局成员；出差 DS 只是 DeepSeek 的内网通道，不是成员。房间内可启停成员、调整默认呼叫与职责。',
      groupDistAddMember: '添加成员',
      groupDistAvailableMembers: '可添加的全局成员',
      groupDistNoAvailableMembers: '没有可添加的全局成员',
      groupDistSynthesisExecutorHint: '自动整合和「整合本轮」都由所选成员执行；候选为本房间已启用且支持文本生成的成员。',
      groupEmployeesBtn: 'AI们',
      groupEmployeesTitle: '成员管理',
      groupEmployeesHint: '全局成员定义：管理 DeepSeek、Gemini 和 ChatGPT 的显示名、默认分工、人设卡绑定与启用状态。',
      groupEmployeesEmpty: '暂无成员',
      groupEmployeesEdit: '编辑',
      groupEmployeesSave: '保存成员',
      groupEmployeesCancel: '取消',
      groupEmployeesId: '成员标识',
      groupEmployeesIdHint: '小写字母开头，只含小写字母、数字和短横线',
      groupEmployeesName: '显示名',
      groupEmployeesProvider: '提供方',
      groupEmployeesModel: '模型 ID',
      groupEmployeesModelBuiltinHint: '留空即跟随原生模型与自动强度切换，一般无需填写。',
      groupEmployeesRole: '全局默认角色名',
      groupEmployeesPrompt: '全局默认职责说明',
      groupEmployeesEnabled: '启用',
      groupEmployeesReadonly: '内置成员的提供方与通道类型只读',
      groupEmployeesSaved: '成员配置已保存',
      groupEmployeesLoadFailed: '读取成员配置失败',
      groupEmployeesSaveFailed: '保存成员配置失败',
      groupEmployeesTabEmployees: 'AI们',
      groupEmployeesTabPersonas: '人设卡',
      groupEmployeesPersonasHint: '全局人设卡：工作/闲聊各一张，按成员级绑定；整合、代码/审批等强制工作场景优先工作卡。修改下一轮生效。',
      groupPersonaAdd: '新建人设卡',
      groupPersonaEdit: '编辑',
      groupPersonaCopy: '复制',
      groupPersonaRestore: '恢复默认',
      groupPersonaDelete: '删除',
      groupPersonaSave: '保存人设卡',
      groupPersonaCancel: '取消',
      groupPersonaBuiltin: '内置',
      groupPersonaCustom: '自定义',
      groupPersonaWork: '工作模式',
      groupPersonaCasual: '闲聊模式',
      groupPersonaDisabled: '已停用',
      groupPersonaEnabled: '启用',
      groupPersonaName: '卡片名称',
      groupPersonaNickname: '称呼（可选）',
      groupPersonaTone: '模式',
      groupPersonaDescription: '说明（可选）',
      groupPersonaSystemPrompt: '完整人设提示词',
      groupPersonaSystemPromptHint: '只注入当前命中的一张卡；安全规则、工具规则与成员职责分开组装，优先于表达风格。',
      groupPersonaSaved: '人设卡已保存',
      groupPersonaCopied: '已复制为自定义卡，可继续编辑后保存',
      groupPersonaRestored: '已恢复内置默认',
      groupPersonaDeleted: '人设卡已删除',
      groupPersonaDeletedHint: '引用已删除卡的成员会自动回退到通用内置卡',
      groupPersonaLoadFailed: '读取人设卡失败',
      groupPersonaSaveFailed: '保存人设卡失败',
      groupPersonaRestoreFailed: '恢复默认失败',
      groupPersonaDeleteFailed: '删除人设卡失败',
      groupPersonaBuiltinNoDelete: '内置人设卡不可删除，可恢复默认',
      groupPersonaBuiltinToneReadonly: '内置卡模式只读，复制后可调整',
      groupPersonaPromptRequired: '请填写完整人设提示词。',
      groupPersonaNameRequired: '请填写卡片名称。',
      groupPersonaMissing: '已停用或不存在',
      groupPersonaEmpty: '还没有人设卡。',
      groupEmployeesWorkPersona: '工作人设卡',
      groupEmployeesCasualPersona: '闲聊人设卡',
      groupEmployeesPersonaAuto: '跟随通用回退',
      groupEmployeesPersonaHint: '第一版仅成员级绑定，不做房间级覆盖。',
      groupDistAssignmentBadgeInherited: '继承全局默认',
      groupDistAssignmentBadgeCustom: '本房已自定义',
      groupDistRestoreGlobal: '恢复全局默认',
      groupDistRestoreGlobalHint: '清空本房覆盖，重新继承该成员的全局默认分工。',
      groupDistTemplatesTitle: '分工模板',
      groupDistTemplatesHint: '套用模板只调整匹配成员的角色名与职责，不增删成员、不改启用/默认呼叫与通道。',
      groupDistTemplateSelect: '选择模板',
      groupDistTemplateNone: '不套用模板',
      groupDistTemplatePreview: '模板预览',
      groupDistTemplateApplied: '将应用',
      groupDistTemplateSkipped: '未匹配（跳过）',
      groupDistTemplateApplyRoom: '应用到当前房间',
      groupDistTemplateApplyGlobal: '设为全局默认',
      groupDistTemplateAppliedRoom: '模板已应用到当前房间',
      groupDistTemplateAppliedGlobal: '模板已设为全局默认',
      groupDistTemplateFailed: '套用模板失败',
      groupDistTemplateEmpty: '暂无模板',
      groupDistAssignmentGenTitle: '一键生成分工建议',
      groupDistAssignmentGenHint: '只在你点击时调用一次当前房间默认成员；结果先预览，不会自动写入，确认「应用分工」才保存。',
      groupDistAssignmentGenPlaceholder: '例如：两个人配合做代码审查和发布检查',
      groupDistAssignmentGenBtn: '生成分工建议',
      groupDistAssignmentGenBusy: '正在生成…',
      groupDistAssignmentGenRegenerate: '重新生成',
      groupDistAssignmentGenApply: '应用分工',
      groupDistAssignmentGenApplied: '分工建议已应用并保存',
      groupDistAssignmentGenSummary: '建议摘要',
      groupDistAssignmentGenMatchExplicit: '按指定成员匹配',
      groupDistAssignmentGenMatchAuto: '自动匹配',
      groupDistAssignmentGenMatchUnmatched: '未匹配',
      groupDistAssignmentGenMatchDuplicate: '重复分配',
      groupDistAssignmentGenIgnore: '忽略这条',
      groupDistAssignmentGenRole: '角色名',
      groupDistAssignmentGenPrompt: '职责说明',
      groupDistAssignmentGenEmpty: '请先填写团队目标或提示词。',
      groupDistAssignmentGenFailed: '生成分工建议失败',
      groupDistNoMembers: '没有可编辑的模型成员。',
      groupDistEnabled: '启用',
      groupDistDefaultCall: '默认成员',
      groupDistEnableAria: '启用 {name}',
      groupDistDefaultAria: '将 {name} 设为默认',
      groupDistDeepSeekChannelNote: 'DeepSeek 本地通道；命中内网关键词或 @出差DS 时经出差 DS 内网通道执行。',
      groupDistRoleName: '角色名',
      groupDistPrompt: '职责说明',
      groupDistKeywords: '能力关键词',
      groupDistKeywordsPlaceholder: '逗号或中文逗号分隔',
      groupDistResetDefaults: '恢复默认',
      groupDistSaveBtn: '保存分工',
      groupDistSaving: '正在保存…',
      groupDistSaved: '分工已保存，仅对之后的任务生效。',
      groupDistSaveFailed: '保存分工失败，请稍后重试。',
      groupDistResetDone: '已恢复默认分工。',
      groupDistResetFailed: '恢复默认失败，请稍后重试。',
      groupDistError: '分工抽屉出错了：{msg}',
      groupDistTimeoutInvalid: '成员超时需为 30–1800 秒。',
      groupDistKeywordsTooMany: '关键词最多 {max} 个。',
      groupDistKeywordTooLong: '单个关键词不能超过 {max} 字。',
      groupDistRoleTooLong: '角色名不能超过 {max} 字。',
      groupDistPromptTooLong: '职责说明不能超过 {max} 字。',
      groupEmptyRoomTitle: '选择一个群聊开始协作',
      groupEmptyRoomHint: '在左侧新建或选择群聊；群里只有 DeepSeek 和 Gemini 两个模型成员。',
      groupMessageRenderFailed: '这条消息显示失败：{msg}',
      groupRunRenderFailed: '运行状态卡显示失败：{msg}',
      groupRefreshFailed: '刷新群聊失败：{msg}',
      groupComposerError: '群聊输入框显示失败：{msg}',
      groupWorkspaceError: '群聊房间出错了：{msg}',
      groupCallModeAll: '@全体',
      groupCallModeAuto: '自动呼叫',
      groupCallModeChannel: '出差 DS 内网通道',
      groupCallModeFallback: '默认成员',
      groupCallModeMention: '@ 指定',
      groupStatusQueued: '排队中',
      groupStatusRunning: '生成中',
      groupStatusPendingApproval: '待内网验证码批准',
      groupStatusNeedsUser: '需要你处理',
      groupStatusFailed: '失败',
      groupStatusTimeout: '超时',
      groupStatusCancelled: '已取消',
      groupStatusDone: '完成',
      groupStatusPartial: '部分完成',
      groupStatusUnknown: '未知状态',
      groupRouteNoAvailable: '当前群没有可用的启用成员，请到「分工」启用 DeepSeek 或 Gemini。',
      groupRouteNoDefault: '已关闭自动呼叫且没有默认成员，请用 @DeepSeek 或 @Gemini 指定。',
      groupRouteInvalidOverride: '手动指定的成员不合法，请恢复自动或重新选择。',
      groupRouteErrorUnknown: '当前无法确定受叫模型。',
      groupSelectAtLeastOne: '至少选择一个启用的模型。',
      groupRouteReasonLabel: '呼叫原因',
      groupChannelIntranet: '经出差 DS·内网',
      groupChannelAgy: 'Gemini 通道',
      groupChannelLocal: '本地通道',
      groupIntegrationTag: 'DeepSeek·整合',
      groupIntegrateBtn: '整合本轮',
      groupIntegrateRunning: '整合中…',
      groupIntegrateHint: '按需调用一次所选整合成员（可在分工抽屉切换 DeepSeek / Gemini），把本轮成员回复汇总成一份答复',
      groupIntegrateFailed: '整合失败，已保留各成员原始回复。',
      groupMentionMenuLabel: '@ 点名候选',
      groupMentionAll: '全员',
      groupMentionAllHint: '@all',
      groupMentionIntranet: '出差 DS（内网）',
      groupMentionIntranetHint: 'DeepSeek 内网通道',
      groupQueuedText: '排队中',
      groupRunningText: '生成中…',
      groupNeedsUserText: 'DeepSeek 需要你处理',
      groupOpenInHub: '去处理 ↗',
      groupClaimingCode: '正在领取验证码…',
      groupClaimUnavailable: '验证码已被领取或已失效，请到内网 /relay pending 查看',
      groupDoneInMessages: '已完成（结果见下方消息）',
      groupMemberFailedFallback: '模型调用失败，请稍后重试。',
      groupMemberTimeoutFallback: '执行超时。',
      groupSynthesisFailedFallback: '整合失败，已保留各模型原始结果。',
      groupSynthesisCancelledFallback: '整合已取消。',
      groupCurrentRunTitle: '本轮运行',
      groupLastRunTitle: '上轮运行',
      groupInjectedMemoriesBtn: '本轮带入的共享记忆（{n}）',
      groupContextTraceBtn: '本轮带入（按成员）',
      groupContextTraceSummary: '共享记忆 {memory} 条 · 回合卡 {cards} 张 · 原文 {expand} 条',
      groupContextTraceHot: '最近原文 {hot} 条（截断 {trunc} 条）',
      groupContextTraceMemoryTitle: '共享记忆',
      groupContextTraceMemoryNone: '未命中共享记忆',
      groupContextTraceProfile: '关于你：已确认 {confirmed} 条',
      groupContextTraceOmitted: '省略 {n} 条',
      groupDistVoiceCleanup: '语音清理（去语气词与口吃重复）',
      groupDistVoiceCleanupHint: '默认开启：只在发给模型前保守清理句首填充词、紧邻口吃重复和多余空白；聊天记录保留原文，可查看对比。',
      groupVoiceCleanupBadge: '已精简 {n} 字（对比原文）',
      groupVoiceCleanupHide: '收起对比',
      groupVoiceCleanupSent: '实际发送给模型的精简文本',
      groupVoiceRawToggle: '本次用原文',
      groupVoiceRawHint: '本次发送不做语音清理',
      groupCitationChipLabel: '引用原文',
      groupCitationRemove: '移除引用',
      groupCitationClear: '清空引用',
      groupCitationHint: '将随下一条消息带入原文',
      groupCiteAction: '带入原文',
      groupCitedAction: '已带入',
      groupCiteMax: '最多引用 {max} 条原文',
      groupTurnCardsToggle: '回合卡（{n}）',
      groupTurnCardsHide: '收起回合卡',
      groupTurnCardTitle: '回合 {id}',
      groupTurnUserLabel: '用户：',
      groupTurnExpand: '展开原文',
      groupTurnCollapse: '收起原文',
      groupTurnOriginalMissing: '原文不在当前消息窗口内',
      groupTurnNoText: '（无文本）',
      groupInjectedMemoriesNone: '本轮没有匹配到已加载的记忆词条。',
      groupMemoriesLoading: '正在加载记忆…',
      groupMemoryScopeLabel: '{scope}',
      groupMemoryScopeField: '保存范围',
      groupMemoryGlobal: '全局',
      groupMemoryThisGroup: '本群',
      groupCopyFailed: '复制失败，请手动复制。',
      groupRemember: '记住',
      groupSendFailed: '发送失败，请稍后重试。',
      groupChipIntranetSuffix: '（经出差 DS·内网）',
      groupRemoveChipTitle: '移除 {name}',
      groupToggleDsChannel: '切换 DeepSeek 通道（本地 / 内网）',
      groupDsIntranet: '内网',
      groupDsLocal: '本地',
      groupManualSpecified: '手动指定',
      groupTextTooLong: '消息过长（超过 {max} 字符），请拆段发送。',
      groupComposerHint: 'Enter 发送 · Shift+Enter 换行',
      groupComposerTip: '未点名默认 DeepSeek；用 @ 或右下角下拉指定成员',
      groupToneAria: '群聊语气模式',
      groupToneWork: '工作',
      groupToneCasual: '闲聊',
      groupToneSwitchWork: '切换到工作模式',
      groupToneSwitchCasual: '切换到闲聊模式',
      groupToneHint: '工作模式：输出干净可直接交付；闲聊模式：大肥鱼/哈基米轻松聊天，正式产出仍自动切回专业口吻',
      groupToneSwitching: '正在切换语气模式…',
      groupToneSwitchedWork: '已切换到工作模式，仅对之后的任务生效。',
      groupToneSwitchedCasual: '已切换到闲聊模式，仅对之后的任务生效。',
      groupToneSwitchFailed: '切换语气模式失败，请稍后重试。',
      groupToneCurrent: '当前：{mode}模式',
      groupEffortPlanNormal: '档位：普通（{members}）',
      groupEffortPlanComplex: '档位：复杂（{members}）',
      groupEffortPlanOff: '档位：自动已关闭（沿用默认）',
      groupEffortPreviewNormal: '预计档位：普通',
      groupEffortPreviewComplex: '预计档位：复杂',
      groupEffortPreviewOff: '预计档位：自动档位已关闭，沿用通道默认',
      groupEffortInherit: '沿用默认',
      groupEffortUncontrolled: '不控档位',
      groupEffortIntranetDefault: '内网默认（不控档位）',
      groupEffortUncontrolled: '档位未控制',
      groupEffortIntranetChannel: '内网通道：不控档位',
      groupEffortSynthesis: '整合',
      groupEffortWarningShort: '档位未生效，已按当前档位继续',
      groupEffortReasonsLine: '复杂原因：{text}',
      groupEffortReasonKeywords: '关键词：{list}',
      groupEffortReasonLong: '长文本（去空白 {n} 字）',
      groupEffortReasonMulti: '多成员协作（受叫 {n} 人）',
      groupEffortReasonSynthesis: '预计多成员整合',
      groupEffortReasonReport: '引用设计/报告文件',
      groupEffortReasonExplicitHigh: '交接/显式指定高档位',
      groupEffortReasonExplicitNormal: '交接/显式指定常规档位',
      groupPreviewLabel: '本轮呼叫：',
      groupRestoreAuto: '恢复自动',
      groupComposerPlaceholder: '@DeepSeek / @Gemini / @ChatGPT，或直接描述任务…',
      groupCancelBtn: '取消本轮',
      groupCancelling: '正在取消…',
      groupCancelFailed: '取消本轮失败，请稍后重试。',
      groupDistGeminiAppFallback: 'Gemini App 兜底',
      groupDistGeminiAppFallbackHint: 'Antigravity 额度用完时，Gemini 成员改为手动用 Gemini App 接续；默认开启。',
      groupStatusWaitingHandoff: '等待 Gemini App 接续',
      groupStatusNeedsHandoff: '等待接续',
      groupStatusSkipped: '已跳过',
      groupHandoffTitle: 'Gemini · 等待接续',
      groupHandoffWaitSynthesisMulti: '等待 Gemini 用 Gemini App 接续后整合',
      groupHandoffWaitSynthesisSingle: '等待接续',
      groupHandoffExplain: 'Antigravity 额度已用完，暂时无法直接调用 Gemini。可复制提示词到 Gemini App 继续，或跳过/取消。',
      groupHandoffReason: '原因：Antigravity 额度已用完',
      groupHandoffResetLine: '重置时间：周额度 {weekly} · 5h {five}',
      groupHandoffCopyAndOpen: '复制提示词并打开 Gemini App',
      groupHandoffCopyPrompt: '复制提示词',
      groupHandoffOpenApp: '打开 Gemini App',
      groupHandoffShowPrompt: '查看提示词',
      groupHandoffHidePrompt: '收起提示词',
      groupHandoffPromptLabel: '只读提示词（可手动选中复制）',
      groupHandoffPromptEmpty: '提示词暂不可用，请刷新群聊后重试。',
      groupHandoffCopied: '提示词已复制到剪贴板。',
      groupOpenMemberDm: '去私聊看过程 →',
      groupOpenMemberDmView: '去私聊查看 →',
      groupOpenInDmApproval: '去私聊处理审批 →',
      groupSyncFoldBoth: '来自群聊 · 含设定与 {n} 条同步',
      groupSyncFoldConfig: '来自群聊 · 含设定',
      groupSyncFoldDelta: '来自群聊 · 同步 {n} 条动态',
      groupSyncFoldPlain: '来自群聊',
      groupSyncFoldSynth: '来自群聊 · 整合本轮（{n} 位成员）',
      groupSyncFoldSynthPlain: '来自群聊 · 整合本轮',
      groupDmProgressTitle: '私聊进展',
      groupDmProgressRefresh: '刷新',
      groupDmProgressRefreshing: '刷新中…',
      groupDmProgressPartial: '部分来源暂不可用',
      groupDmProgressTurns: '私聊 {n} 轮',
      groupDmProgressRunning: '私聊进行中',
      groupDmProgressExpand: '展开最近问答',
      groupDmProgressCollapse: '收起最近问答',
      groupDmProgressQ: '问：',
      groupDmProgressA: '答：',
      groupRunCancelBtn: '停止本轮',
      groupHandoffEffortHigh: '高档位',
      groupHandoffEffortNormal: '常规档位',
      groupHandoffCopyFailed: '复制失败，请展开提示词后手动选中复制。',
      groupHandoffAppOpened: '已尝试打开 Gemini App；请手动粘贴提示词。',
      groupHandoffAppHint: '在 Gemini App 里可自行选择 Gemini Neon High（复杂任务）或 Medium（日常）。',
      groupHandoffPastePlaceholder: '把 Gemini App 里的回复粘贴到这里',
      groupHandoffPasteAria: '粘贴 Gemini App 的回复',
      groupHandoffImportBtn: '导入并继续',
      groupHandoffImporting: '正在导入…',
      groupHandoffImported: '已导入 Gemini App 回复，正在继续。',
      groupHandoffImportFailed: '导入 Gemini App 回复失败，请稍后重试。',
      groupHandoffRetryBtn: '重试 Antigravity',
      groupHandoffRetrying: '正在重试 Antigravity…',
      groupHandoffRetryFailedFallback: '重试 Antigravity 失败，请稍后重试。',
      groupHandoffSkipBtn: '跳过 Gemini，继续整合/结束',
      groupHandoffSkipConfirmText: '将跳过 Gemini，由 DeepSeek 基于已有成员结果整合。如果本轮只有 Gemini 一名成员，将没有可用回复。',
      groupHandoffSkipConfirmBtn: '确认跳过 Gemini',
      groupHandoffSkipCancel: '先不跳过',
      groupHandoffSkipping: '正在跳过…',
      groupHandoffSkipFailed: '跳过 Gemini 失败，请稍后重试。',
      groupHandoffEmptyText: '请先粘贴 Gemini App 里的回复。',
      groupHandoffTooLong: '回复过长（最多 20000 字），请精简后再粘贴。',
      groupHandoffLastError: '上次重试未成功：{msg}',
      groupHandoffSkippedNote: 'Gemini 已跳过（额度不足，未用 Gemini App 接续）',
      groupChannelGeminiApp: 'Gemini · 经 Gemini App（手动）',
      groupChannelGeminiAppShort: '经 Gemini App（手动）',
      groupMemoryBtn: '共享记忆',
      groupMemoryTitle: '共享记忆',
      groupMemoryHint: '只能看到本群与全局记忆；仅保存在本机。',
      groupMemoryTabGroup: '本群',
      groupMemoryTabGlobal: '全局',
      groupMemoryTabProfile: '关于你',
      groupMemoryNew: '新增记忆',
      groupMemoryProfileNote: '用于所有群聊任务；推断项不会当硬规则。',
      groupMemoryProfileEditorHint: '关于你将用于所有群聊任务；推断项不会当硬规则。',
      groupMemoryInferredEditHint: '这是待确认的推断；保存编辑不会自动确认，仍可点卡片上的「确认」。',
      groupMemorySearchPlaceholder: '搜索标题 / 内容 / 标签',
      groupMemoryFooter: '仅保存在本机，不保存密钥/验证码。',
      groupMemoryError: '记忆抽屉出错了：{msg}',
      groupMemoryLoadFailed: '加载记忆失败，请稍后重试。',
      groupMemoryTitleInvalid: '记忆标题需为 1–{max} 字。',
      groupMemoryContentInvalid: '记忆内容需为 1–{max} 字。',
      groupMemoryKindInvalid: '记忆类型不合法。',
      groupMemoryTagsTooMany: '标签最多 {max} 个。',
      groupMemoryTagTooLong: '单个标签不能超过 {max} 字。',
      groupMemoryScopeInvalid: '只允许保存到本群或全局。',
      groupMemorySaved: '记忆已保存。',
      groupMemorySaveFailed: '保存记忆失败，请稍后重试。',
      groupMemoryPinned: '已置顶。',
      groupMemoryUnpinned: '已取消置顶。',
      groupMemoryPinFailed: '更新置顶失败，请稍后重试。',
      groupMemoryDeleted: '记忆已删除。',
      groupMemoryDeleteFailed: '删除记忆失败，请稍后重试。',
      groupMemoryAuto: '自动',
      groupMemoryConfidenceConfirmed: '已确认',
      groupMemoryConfidenceInferred: '待确认（推断）',
      groupMemoryConfirm: '确认',
      groupMemoryConfirming: '确认中…',
      groupMemoryConfirmed: '已确认这条关于你。',
      groupMemoryConfirmFailed: '确认失败，请稍后重试。',
      groupMemoryOriginManual: '手动',
      groupMemoryOriginAuto: '模型提取',
      groupMemoryOriginPreflight: '历史推断',
      groupMemoryOriginBot: 'BOT 导入',
      groupMemoryPinnedTag: '置顶',
      groupMemorySourceLabel: '来源',
      groupMemoryPin: '置顶',
      groupMemoryUnpin: '取消置顶',
      groupMemoryEdit: '编辑',
      groupMemoryDeleting: '正在删除…',
      groupMemoryDelete: '删除',
      groupMemoryEmpty: '暂无记忆',
      groupMemoryEmptyHint: '新增一条手动记忆，或在消息上点「记住」。',
      groupMemoryEditTitle: '编辑记忆',
      groupMemoryNewTitle: '新增记忆',
      groupMemoryKindLabel: '类型',
      groupMemoryTitleLabel: '标题',
      groupMemoryContentLabel: '内容',
      groupMemoryTagsLabel: '标签',
      groupMemoryTagsPlaceholder: '逗号分隔，最多 10 个',
      groupMemoryPinnedEditor: '置顶（常驻生效）',
      groupMemoryPinnedHint: '置顶的全局记忆每轮都会带入提示词，非置顶按关键词召回。',
      groupMemorySkillTemplate: '技能索引（Skill）',
      groupMemorySkillTemplateHint: '只写 2–3 行轻索引即可，不要贴入整篇 SKILL.md，避免每轮多占提示词预算。',
      groupMemorySaving: '正在保存…',
      groupMemorySave: '保存',
      groupMemoryKindTask: '任务',
      groupMemoryKindFact: '事实',
      groupMemoryKindDecision: '决策',
      groupMemoryKindPreference: '偏好',
      groupMemoryKindNote: '笔记',
      groupMemoryKindProfile: '关于你 · 事实',
      groupMemoryKindHabit: '关于你 · 用语习惯',
      groupMemoryKindRule: '关于你 · 工作规则',
      // v7 P0 unified inbox ("等你决定")
      groupInboxTitle: '等你决定',
      groupInboxTitleN: '等你决定（{n}）',
      groupInboxHint: '汇总内网审批、DeepSeek 需要你处理、Gemini App 接续；仍在原处处理。',
      groupInboxEmpty: '现在没有等你决定的事项。',
      groupInboxLoading: '正在读取…',
      groupInboxLoadFailed: '收件箱刷新失败：{msg}',
      groupInboxLoadFailedShort: '请稍后重试。',
      groupInboxStaleNotice: '当前显示上次结果。',
      groupInboxRetry: '重试',
      groupInboxOpenAria: '打开「等你决定」收件箱，共 {n} 项',
      groupInboxCountUnknown: '?',
      groupInboxTypeRemote: '内网审批',
      groupInboxTypeNeedsUser: 'DeepSeek 需要你',
      groupInboxTypeHandoff: 'Gemini 接续',
      groupInboxWhereRemote: '出差 DS',
      groupInboxWhereGroup: '{name}',
      groupInboxMember: '成员：{name}',
      groupInboxCodeHint: '验证码在任务卡中查看',
      groupInboxWaitMinutes: '已等待 {n} 分钟',
      groupInboxWaitUnderMinute: '刚刚',
      groupInboxExpiresIn: '{n} 分钟后到期',
      groupInboxExpired: '已到期',
      groupInboxExpiresSoon: '即将到期',
      groupInboxGo: '去处理',
      groupInboxJumpMissing: '找不到对应的事项，可能已处理或已过期。',
      groupInboxRemoteOffline: '出差 DS 暂时不可用，无法打开该项。',
      groupInboxRemoteNoSession: '找不到对应的出差 DS 会话。',
      // v7 P0 memory exposure / slot / honest forget copy
      groupMemoryExposureAllow: '可进群聊',
      groupMemoryExposureBlock: '仅自己可见',
      groupMemoryExposureLabel: '允许在群聊中使用',
      groupMemoryExposureHint: '关闭后仅自己可见，不进成员、整合与共享记忆召回；敏感内容默认关闭，手动可再打开。',
      groupMemorySlotLabel: '槽位（可选，单值键）',
      groupMemorySlotPlaceholder: '例如 output_style、reply_length；留空不参与槽位取代',
      groupMemorySlotTag: '槽位：{slot}',
      groupMemorySlotInvalid: '槽位只能使用字母、数字、下划线、点和连字符（最多 64 字符）。',
      groupMemoryDeleteHint: '彻底忘掉这条长期记忆：删除同槽位旧版本与后续召回；历史聊天记录中的原消息仍保留。',
      groupMemoryDeleted: '记忆已删除。长期记忆和后续召回中不再包含；历史聊天消息仍保留。',
      groupMemorySavedBlocked: '已保存为仅自己可见（默认不进群聊）；需要时可在编辑里打开“允许在群聊中使用”。',
      groupHandoffSuggestion: '建议交接给 {name}：{task}',
      groupHandoffBadge: '交接建议',
      groupHandoffReport: '参考报告：{path}',
      groupHandoffGo: '交接给 {name}',
      groupHandoffSending: '正在交接…',
      groupHandoffFill: '填入输入框',
      groupHandoffRunningHint: '本群正在运行中，结束后可一键交接',
      groupHandoffFailed: '交接失败，请稍后重试。',
      // --- v22 ChatGPT (Codex) employee + peak/quota routing ---
      codexStatusOk: 'ChatGPT 可用',
      codexStatusNoQuota: 'ChatGPT 配额不足',
      codexStatusLoggedOut: 'ChatGPT 未登录',
      codexStatusUnknown: 'ChatGPT 状态未知',
      codexComposerPlaceholder: '给 ChatGPT 发消息…',
      codexPlaceholderBusy: 'ChatGPT 正在回复，可以先写草稿…',
      codexEmptyTitle: '还没有和 ChatGPT 对话',
      codexEmptyHint: '在下面输入消息，开始和 ChatGPT 成员对话。',
      codexLoadingThread: '正在加载 ChatGPT 对话…',
      codexLoadFailed: '读取 ChatGPT 数据失败：{msg}',
      codexRefreshFailed: '刷新失败，显示的是上次数据。',
      codexAwaiting: '已发送，等待 ChatGPT 开始…',
      codexThinking: 'ChatGPT 正在思考…',
      codexEmptyReply: '（ChatGPT 没有返回文本）',
      codexTurnErrorFallback: 'ChatGPT 调用失败，请稍后重试。',
      codexRunning: '回复中',
      codexIdle: '空闲',
      codexModelDefault: '默认模型',
      codexEffortLabel: '推理档位',
      codexSandboxLabel: '沙箱',
      codexEffortLow: '低',
      codexEffortMedium: '中',
      codexEffortHigh: '高',
      codexEffortXHigh: '超高',
      codexEffortMax: '最高',
      codexEffortUltra: '极限',
      codexEffortPersistent: '持久',
      codexSandboxReadOnly: '只读 read-only',
      codexSandboxWorkspaceWrite: '工作区可写 workspace-write',
      codexSandboxFullAccess: '完全访问 danger-full-access',
      codexSandboxHint: '新开 ChatGPT 会话后生效',
      codexEffortTag: '档位 {level}',
      codexReset: '新对话',
      codexResetting: '正在新开…',
      codexResetRunningHint: 'ChatGPT 正在回复，先停止或等它结束后再新开对话。',
      codexStopBeforeNew: 'ChatGPT 正在回复，先停止当前轮次再新开对话。',
      codexModelsFailed: '模型列表读取失败，将使用默认模型。',
      codexStreamLabel: 'ChatGPT 对话',
      codexWorkspaceError: 'ChatGPT 工作区出错了：{msg}',
      codexUsageInput: '输入',
      codexUsageCached: '缓存输入',
      codexUsageCacheWrite: '缓存写入',
      codexUsageOutput: '输出',
      codexUsageReasoning: '推理',
      codexUsageNone: '暂无用量数据',
      codexQuotaLabel: 'ChatGPT 配额',
      codexQuotaUnknown: '配额未知',
      codexQuotaEmpty: '配额已用完',
      codexQuotaFiveShort: '5h 剩 {pct}',
      codexQuotaWeeklyShort: '周 剩 {pct}',
      codexQuotaResetsShort: '重置：5h {five} · 周 {weekly}',
      codexQuotaStale: '（缓存数据，仅供参考）',
      codexErrInvalidModel: '模型不可用，请重新选择模型。',
      codexErrInvalidEffort: '推理档位不合法，请重新选择。',
      codexErrInvalidSandbox: '沙箱模式不合法，请重新选择。',
      codexErrBusy: 'ChatGPT 正在回复，等本轮结束或先停止。',
      codexErrSessionUnavailable: '当前本地会话不可用，无法发送给 ChatGPT。',
      codexErrUnavailable: 'ChatGPT 通道暂不可用，请稍后重试。',
      codexErrFailed: 'ChatGPT 调用失败，请稍后重试。',
      groupChannelCodex: 'Codex',
      groupDistPeakCoding: '按 DeepSeek 峰谷与 ChatGPT 配额自动选编码主力',
      groupDistPeakCodingHint: '开启后，未点名的编码/实现/调试任务：DeepSeek 峰期且 ChatGPT 配额可用 → ChatGPT 单人承接；否则 DeepSeek。显式点名、手动选人与交接卡始终优先。',
      groupDistPeakStatusTitle: '当前编码主力建议',
      groupDistPeakStatusHint: '实时读取 DeepSeek 峰谷与 ChatGPT 配额；失败时保持中性，不影响派活。',
      groupDistPeakLabel: 'DeepSeek 峰谷',
      groupDistPeakSuggestionLabel: '建议主力',
      groupDistPeakReasonLabel: '依据',
      groupDistPeakUnknown: '状态未知，暂不建议切换主力',
      groupDistPeakLoading: '正在读取峰谷与配额状态…',
      groupDistPeakOff: '自动按峰谷选主力已关闭（显式点名、手动选人与交接卡仍生效）',
      groupDistPeakPeak: '高峰时段',
      groupDistPeakValley: '谷价时段',
      groupDistPeakRefresh: '刷新状态',
    }

    const enBase = {
      panelLabel: 'AI Team',
      open: 'Gemini',
      openTitle: 'Open the Gemini process panel',
      guideDesc: 'View Gemini conversations and DSH jobs',
      readOnly: 'Read-only',
      geminiComposerPlaceholder: 'Message Gemini…',
      deepSeekComposerPlaceholder: 'Message DeepSeek…',
      refresh: 'Refresh',
      retry: 'Retry',
      loading: 'Loading…',
      statusRunning: 'Running',
      statusCompleted: 'Completed',
      statusFailed: 'Failed',
      statusCancelled: 'Cancelled',
      statusUnknown: 'Unknown',
      noTurn: 'No Gemini conversation recorded yet',
      noTurnHint: 'Send a message from AI Team’s Gemini tab and the prompt, reply, tool steps and token usage will appear here.',
      turnLabel: 'Turn',
      latestTurn: 'Latest / current turn',
      latestTurnN: 'Latest / current turn ({n} turns)',
      lookupFailed: 'Failed to load panel data: {msg}',
      tokens: 'tokens {n}',
      tokensLive: 'last-step tokens {n}',
      duration: 'Duration',
      userLabel: 'User',
      agyLabel: 'Gemini',
      finalBadge: 'Final answer',
      streaming: 'Generating…',
      toolLabel: 'Tool',
      toolRunning: 'Running',
      toolDone: 'Done',
      toolError: 'Error',
      argsLabel: 'Arguments',
      outputLabel: 'Output ({n} chars)',
      outputEmpty: '(no output)',
      jobLink: 'View job {id}',
      truncated: 'Content was truncated',
      timelineTruncated: 'Timeline too long; showing the latest {n} items',
      noTimeline: 'No events in this turn yet',
      errorStep: 'Error step',
      jobsTitle: 'DSH jobs',
      jobsScope: 'All jobs; the selected turn above does not filter them',
      jobsCount: '{total} jobs · {running} running',
      jobsEmpty: 'No DSH jobs created through the agy-dsh MCP server yet.',
      jobsTruncated: 'Showing the latest {shown} of {total} jobs.',
      jobTask: 'Task',
      jobAnswer: 'Final answer',
      jobAnswerChars: 'Final answer ({n} chars)',
      jobError: 'Error',
      jobSession: 'DSH session',
      jobNoSession: 'No session yet',
      openSession: 'Open DSH session',
      copyId: 'Copy ID',
      copied: 'Copied',
      copyFailed: 'Copy failed; select the ID and copy it manually',
      openFailed: 'Could not open this session; copy the ID to find it manually',
      jobNoAnswer: '(no answer text)',
      permission: 'Permission {mode}',
      cwdLabel: 'Folder {name}',
      turnNotFound: 'The selected turn was not found; showing the latest turn',
      footer: 'Read-only · polls only while visible: every 1s running, every 2.5s idle',
      updatedAt: 'Updated {time}',
      eventCount: '{n} events',
      // --- v2 ---
      viewTree: 'Tree',
      viewWorkspace: 'Workspaces',
      viewFlat: 'Flat',
      viewModeLabel: 'Session grouping',
      ungrouped: 'Ungrouped',
      workspaceCollapse: 'Collapse this workspace',
      workspaceExpand: 'Expand this workspace',
      workspaceRunning: 'A session in this workspace is running',
      turnCountTotal: 'Total: {n} turn(s)',
      openNativeDetail: 'Native detail / trajectory ↗',
      newBlockedBusy: 'Gemini is busy; start a new conversation after the current turn ends.',
      handoffToDeepSeek: 'Hand off to DeepSeek (fill draft)',
      handoffFilled: 'Filled the DeepSeek draft (not sent)',
      handoffMerged: 'Appended to the DeepSeek draft (not sent)',
      handoffAlready: 'The DeepSeek draft already contains this text (not duplicated, not sent)',
      handoffCopied: 'Could not fill the draft directly; copied to clipboard — paste it into the input',
      handoffFailedBoth: 'Could not fill the draft or copy to clipboard; please copy it manually.',
      toGemini: 'Bring clipboard to Gemini',
      toGeminiHint: 'Switch to Gemini and put clipboard text into that session draft (clipboard is read only on click)',
      toGeminiFilled: 'Switched to Gemini and filled the draft from the clipboard (not sent)',
      toGeminiSwitchedNoClipboard: 'Switched to Gemini; the clipboard was empty or unreadable — please paste manually',
      pageErrorTitle: 'AI Team hit an error',
      pageErrorHint: 'A UI component failed; the error was contained and DSH keeps working.',
      reloadPage: 'Reload page',
      sessionsError: 'Session list failed: {msg}',
      geminiError: 'Gemini workspace failed: {msg}',
      dsWorkspaceError: 'DeepSeek native workspace failed: {msg}',
      drawerError: 'Process drawer failed: {msg}',
      rightPaneError: 'Gemini process panel failed: {msg}',
      componentError: 'Component error: {msg}',
      clipboardFailed: 'Could not write to the clipboard; please copy manually.',
      // --- v2.1: 出差 DS (remote DSH) ---
      remoteEmployeeName: 'On-site DS',
      remoteEmployeeHint: 'On-site DS (intranet DS)',
      remoteStatusPending: 'Awaiting approval',
      remoteStatusActive: 'Running',
      remoteStatusFailed: 'Failed',
      remoteStatusOnline: 'Online idle',
      remoteStatusOffline: 'Offline',
      remoteStatusUnconfigured: 'Not configured',
      remoteStatusUnchecked: 'Not checked',
      remoteStatusUnknown: 'Unknown',
      remotePillOnline: 'Online',
      remotePillOffline: 'Offline',
      remotePillUnconfigured: 'Not configured',
      remotePillUnknown: 'Unknown',
      remoteWorkspaceFallbackTitle: 'On-site DS workspace',
      remoteNoRemoteSession: 'No remote session bound',
      remoteLocalSessionShort: 'Local session {id}',
      remoteCopyRemoteSession: 'Copy remote session ID',
      remoteRefreshing: 'Refreshing…',
      remoteRefreshTooSoon: 'Too frequent; try again in 3 seconds',
      remoteRefreshDebounced: 'Refresh request was coalesced; the latest result will appear shortly',
      remoteRefreshFailed: 'Refresh failed; please try again.',
      remoteUnconfiguredHint: 'On-site DS is not configured; sending is disabled.',
      remoteOfflineGeneric: 'The intranet is currently offline; sending is disabled.',
      remotePendingTitle: '{n} item(s) awaiting approval',
      remotePendingNone: 'Nothing awaiting approval',
      remotePendingNoneOffline: 'Nothing awaiting approval · currently offline',
      remotePendingHint: 'Run /relay pending on the intranet to review and approve',
      remotePendingTaskCodeHint: 'The code for the task just sent here is shown in the task card below (this page only)',
      remotePendingLoading: 'Loading pending approvals…',
      remotePendingError: 'Failed to load pending approvals: {msg}',
      remoteTypeTask: 'Task',
      remoteTypePull: 'File pull',
      remoteTypePush: 'File push',
      remoteTypeSecret: 'Credential save',
      remoteTypeOther: 'Other',
      remoteRemainingMinutes: '{n} min remaining',
      remoteExpired: 'Expired',
      remoteFoldExpand: 'Expand',
      remoteFoldCollapse: 'Collapse',
      remoteWorkspaceTag: 'Workspace {name}',
      remoteApprovalIntranetTag: 'Intranet approval required',
      remoteApprovalLocalTag: 'Local confirmation',
      remoteStatePending: 'Awaiting approval',
      remoteStateQueued: 'Queued',
      remoteStateApproved: 'Approved',
      remoteStateRunning: 'Running',
      remoteStateUploading: 'Uploading',
      remoteStateDownloading: 'Downloading',
      remoteStateCompleted: 'Completed',
      remoteStateFailed: 'Failed',
      remoteStateDenied: 'Denied',
      remoteStateExpired: 'Expired',
      remoteStateCancelled: 'Cancelled',
      remoteStateUnknown: 'Unknown state',
      remoteViaDeepSeek: 'via DeepSeek',
      remoteEmptyTitle: 'No remote tasks yet',
      remoteEmptyHint: 'Type below to give an instruction directly to the remote DeepSeek.',
      remotePendingNoCode: 'Waiting for intranet approval; check /relay pending on the intranet',
      remoteCodeLabel: 'Intranet approval code',
      remoteCopyRelay: 'Copy /relay command',
      remoteCopyFailed: 'Copy failed; please copy manually.',
      remoteCodeExpired: 'Code expired',
      remoteCodeExpiresIn: 'expires in {time}',
      remoteStopUnsupported: 'Remote stop is not supported yet',
      remoteProgressLabel: 'Progress',
      remoteNoResult: '(no result text)',
      remoteTaskFailedFallback: 'The task failed without error detail.',
      remoteTaskDeniedFallback: 'The intranet denied this task.',
      remoteTaskExpiredFallback: 'The approval expired; please send again.',
      remoteUnknownStateNote: 'Unknown state ({state})',
      remoteNewMarker: 'The next send will start a new remote sub-session',
      remoteNewResetAt: 'Reset at {time}',
      remoteNewFailed: 'Could not mark a new conversation; please try again.',
      remoteSendFailed: 'Sending failed; please try again.',
      remotePlaceholder: 'Message On-site DS…',
      remotePlaceholderOffline: 'Intranet offline — sending is unavailable…',
      remotePlaceholderUnconfigured: 'On-site DS is not configured…',
      remotePlaceholderSending: 'Sending…',
      remoteApprovalToggle: 'Require intranet approval code',
      remoteComposerWorkspace: 'Workspace: {name}',
      remoteComposerNoWorkspace: 'Unnamed workspace',
      remoteRecords: 'Remote records',
      remoteRecordsTitle: 'Remote records',
      remoteRecordsSubtitle: 'Latest 30 (including tool-initiated requests) · read-only',
      remoteRecordsEmpty: 'No remote records yet',
      remoteRecordsEmptyHint: 'Requests sent from the employee center or DeepSeek tools will appear here.',
      remoteRecordsError: 'Failed to load remote records: {msg}',
      remoteRecordsLoading: 'Loading remote records…',
      remoteSnapshotFailed: 'Failed to load On-site DS data: {msg}',
      remoteTaskCardError: 'This remote task failed to render: {msg}',
      remotePendingBarError: 'The pending-approval bar failed to render: {msg}',
      remoteComposerError: 'The remote composer failed to render: {msg}',
      remoteWorkspaceError: 'The On-site DS workspace failed: {msg}',
      remoteLoading: 'Loading On-site DS data…',
      remoteNoTasks: 'No remote tasks yet',
      remoteSummaryPendingNew: 'New session pending',
      remoteSummaryPending: 'Approval pending · {text}',
      remoteSummaryQueued: 'Queued · {text}',
      remoteSummaryRunning: 'Running · {text}',
      remoteSummaryCompleted: 'Completed · {text}',
      remoteSummaryFailed: 'Failed · {text}',
      remoteSummaryDenied: 'Denied · {text}',
      remoteSummaryExpired: 'Expired · {text}',
      remoteSummaryUnknown: 'Unknown state · {text}',
      cancel: 'Cancel',
      copy: 'Copy',
      groupEntry: 'Group',
      groupEntryTitle: 'Group chat (DeepSeek + Gemini)',
      groupRunning: 'Running',
      groupNoPreview: 'No messages yet',
      groupUnnamed: 'Untitled group',
      groupListTitle: 'Groups',
      groupListLoading: 'Loading groups…',
      groupListError: 'Group list failed: {msg}',
      groupLoadFailed: 'Failed to load groups: {msg}',
      groupLoadErrorGeneric: 'Please try again.',
      groupEmptyListTitle: 'No groups yet',
      groupEmptyListHint: 'Create a group and let DeepSeek and Gemini collaborate.',
      groupNewChat: 'New group',
      roomModeGroup: 'Group · all',
      roomModeGroupTitle: 'All employees collaborate: routing, parallel members and synthesis',
      roomModeLabel: 'Room mode',
      roomAnchorFailed: 'Failed to create the room private chat. Please try again.',
      roomModeFailed: 'Failed to switch room mode. Please try again.',
      roomNewConversation: 'New conversation',
      roomNewCreating: 'Creating…',
      roomNewFailed: 'Failed to create a new conversation. Please try again.',
      voiceInputTitle: 'Voice input',
      voiceInput: 'Voice input',
      voiceRequesting: 'Requesting microphone…',
      voiceRecording: 'Recording…',
      voiceTranscribing: 'Transcribing…',
      voiceStop: 'Stop recording',
      voiceUnavailable: 'Voice input is unavailable.',
      voiceTooLarge: 'Recording is too large (over 4 MB). Please record a shorter message.',
      voiceStartFailed: 'Could not start recording. Check microphone permission.',
      voiceFailed: 'Voice transcription failed. Please try again.',
      voiceEmpty: 'No speech was recognized.',
      composerUsageTitle: 'This turn {round} tok · Total {total} tok',
      composerRoundTokens: 'Turn {n} tok',
      composerTotalTokens: 'Total {n} tok',
      composerCacheHit: 'Cache hit {n}%',
      composerStatsTurns: '{turns} turns',
      composerStatsCounts: '{turns} turns {steps} steps',
      composerTokCount: '{count} tok',
      composerUsageDialogTitle: 'Token usage',
      composerUsageRoundRow: 'This turn',
      composerUsageCacheHitRow: 'Cache hit',
      composerUsageInputRow: 'Uncached input',
      composerUsageCacheReadRow: 'Cache read',
      composerUsageOutputRow: 'Output',
      archiveSession: 'Archive conversation',
      sessionMoreActions: 'More actions',
      archiveSuccess: 'Conversation archived.',
      archiveFailed: 'Failed to archive conversation. Please try again.',
      archiveConfirmTitle: 'Stop running work and archive?',
      archiveConfirmDesc: 'Conversation "{title}" still has running work. Stop it and archive?',
      archiveConfirmAction: 'Stop and archive',
      composerModelLoading: 'Loading models…',
      composerModelEmpty: 'Select model',
      composerModelSelectFailed: 'Failed to switch model. Please try again.',
      groupModelSeat: 'Model for this turn',
      groupModelAuto: 'Auto routing',
      groupModelIntranet: '出差 DS (intranet)',
      groupModelMulti: 'Custom split',
      groupNameLabel: 'Group name',
      groupNamePlaceholder: 'e.g. Team collaboration',
      groupNameHint: '1–{max} characters.',
      groupNameInvalid: 'Group name must be 1–{max} characters.',
      groupCreating: 'Creating…',
      groupCreateBtn: 'Create',
      groupCreateFailed: 'Could not create the group; please try again.',
      groupCreateError: 'New group dialog failed: {msg}',
      groupLoading: 'Loading group…',
      groupIdle: 'Idle',
      webPair: 'Pair Gemini Web',
      webInstall: 'Enable developer mode in chrome://extensions, load gemini-web-bridge and paste the pairing code in the extension. Port',
      webCopy: 'Copy pairing code',
      webRotate: 'Rotate and copy code',
      webCopied: 'Copied',
      webResearch: 'Research in Gemini',
      webFill: 'Open and fill for manual sending',
      webClose: 'Close',
      webReport: 'Gemini Web external report',
      webFailed: 'Bridge request failed. Check the service.',
      webRoomError: 'Room or workspace unavailable. Reselect the session.',
      webQueueFull: 'Prompt queue full. Open Gemini or wait five minutes.',
      webCopyError: 'Copy failed. Check clipboard permissions.',
      webChrome: 'Could not start Chrome. Open Gemini manually.',
      groupMemberDisabled: 'disabled',
      groupDeepSeekChannelHint: 'local / intranet via On-site DS when needed',
      groupQueueCount: 'queued {n}',
      groupDistributionBtn: 'Roles',
      groupDistributionTitle: 'Model roles',
      groupDistHint: 'Applies to future runs only.',
      groupDistGroupSettings: 'Group settings',
      groupDistAutoCall: 'Auto-call by capability',
      groupDistSynthesis: 'Auto-synthesize when multiple succeed',
      groupDistSynthesisExecutor: 'Synthesis executor',
      groupRelayAuto: 'Auto handoff after 5s, even in the background',
      groupRelayHops: 'Maximum automatic hops',
      groupRelayNow: 'Run now',
      groupRelayChecking: 'Checking quota…',
      groupRelayCountdown: 'Auto handoff in {n}s · Hop {hop}/{maxHops}',
      groupRelaySent: 'Handed off automatically',
      groupRelayManual: 'Handed off manually',
      groupRelayCancelled: 'Auto handoff cancelled. Manual handoff available.',
      groupRelayRecord: '{from} automatically handed off to {to} (hop {hop}/{maxHops})',
      groupRelayConfirm: 'Manual handoff from {from} to {to}',
      groupRelayQueue: 'Queued for execution',
      groupRelayDisabled: 'Auto handoff off',
      groupRelayToggle: 'Auto handoff',
      groupRelayLimit: 'Limit of {maxHops} hops reached. Confirm manually.',
      groupRelayVisited: 'Already involved in this chain. Confirm manually.',
      groupRelayUnknown: 'Quota unknown. Confirm manually.',
      groupRelayExhausted: 'Quota exhausted. Auto handoff stopped.',
      groupRelayRestart: 'Service restarted. Confirm manually.',
      groupRelayObsolete: 'Task changed. Confirm manually.',
      groupRelaySingle: 'Only successful single-member replies qualify.',
      groupRelayIntranet: 'Intranet handoffs require confirmation.',
      groupRelayTarget: 'Target unavailable',
      groupRelayFailed: 'Auto handoff failed. Confirm manually.',
      groupDistAutoMemory: 'Auto task memory',
      groupDistAutoEffort: 'Auto effort',
      groupEffortSticky: 'Session lock (recommended)',
      groupEffortPerTurn: 'Per turn',
      groupEffortDisabled: 'Off (defaults)',
      groupEffortReused: 'Reusing locked effort',
      groupEffortAuto: 'Auto',
      groupEffortManual: 'Manual',
      groupEffortClear: 'Unlock all',
      groupEffortInstant: 'Member effort (applies immediately)',
      groupDistAutoEffortHint: '{normal} · {complex}. Never auto-enables max/xhigh.',
      groupDistApproval: 'Default intranet approval',
      groupDistApprovalLocal: 'Local approval (local)',
      groupDistApprovalIntranet: 'Intranet approval code (intranet)',
      groupDistTimeoutLabel: 'Member timeout (sec)',
      groupDistTimeoutUnlimited: 'No time limit (never auto-timeout)',
      groupDistTimeoutUnlimitedShort: 'Unlimited',
      groupDistTimeoutUnlimitedHint: 'When on, member tasks never time out automatically and may occupy this group’s queue until you click “Cancel run”.',
      groupDistIntranetKeywords: 'Intranet keywords (comma separated)',
      groupDistMembersTitle: 'Model members',
      groupDistMembersHint: 'Members come from global employees. On-site DS is DeepSeek’s intranet channel, not a member. Enable/disable employees and adjust default calls or roles per room.',
      groupDistAddMember: 'Add employee',
      groupDistAvailableMembers: 'Global employees available to add',
      groupDistNoAvailableMembers: 'No global employees left to add',
      groupDistSynthesisExecutorHint: 'Both automatic synthesis and Synthesize this run use the selected member. Candidates are enabled text-capable members in this room.',
      groupEmployeesBtn: 'Employees',
      groupEmployeesTitle: 'Employees',
      groupEmployeesHint: 'Global employee profiles for built-in DeepSeek and Gemini (display name, default role, persona bindings and enabled state).',
      groupEmployeesEmpty: 'No employees yet',
      groupEmployeesEdit: 'Edit',
      groupEmployeesSave: 'Save employee',
      groupEmployeesCancel: 'Cancel',
      groupEmployeesId: 'Employee ID',
      groupEmployeesIdHint: 'Starts with a lower-case letter; lower-case letters, digits and hyphens only',
      groupEmployeesName: 'Display name',
      groupEmployeesProvider: 'Provider',
      groupEmployeesModel: 'Model ID',
      groupEmployeesModelBuiltinHint: 'Leave empty to follow the native model and automatic effort selection; normally no need to fill this in.',
      groupEmployeesRole: 'Global default role name',
      groupEmployeesPrompt: 'Global default responsibility prompt',
      groupEmployeesEnabled: 'Enabled',
      groupEmployeesReadonly: 'Provider and channel topology of built-in employees are read-only',
      groupEmployeesSaved: 'Employee saved',
      groupEmployeesLoadFailed: 'Failed to load employees',
      groupEmployeesSaveFailed: 'Failed to save employee',
      groupEmployeesTabEmployees: 'Employees',
      groupEmployeesTabPersonas: 'Persona cards',
      groupEmployeesPersonasHint: 'Global persona cards (one work + one casual per employee binding); synthesis, code and approval contexts always use the work card. Changes apply from the next run.',
      groupPersonaAdd: 'New persona card',
      groupPersonaEdit: 'Edit',
      groupPersonaCopy: 'Duplicate',
      groupPersonaRestore: 'Restore default',
      groupPersonaDelete: 'Delete',
      groupPersonaSave: 'Save persona',
      groupPersonaCancel: 'Cancel',
      groupPersonaBuiltin: 'Built-in',
      groupPersonaCustom: 'Custom',
      groupPersonaWork: 'Work',
      groupPersonaCasual: 'Casual',
      groupPersonaDisabled: 'Disabled',
      groupPersonaEnabled: 'Enabled',
      groupPersonaName: 'Card name',
      groupPersonaNickname: 'Nickname (optional)',
      groupPersonaTone: 'Mode',
      groupPersonaDescription: 'Description (optional)',
      groupPersonaSystemPrompt: 'Full persona prompt',
      groupPersonaSystemPromptHint: 'Only the single matched card is injected; safety, tool and member-role rules are assembled separately and take precedence.',
      groupPersonaSaved: 'Persona saved',
      groupPersonaCopied: 'Copied as a custom card; edit it and save',
      groupPersonaRestored: 'Built-in default restored',
      groupPersonaDeleted: 'Persona deleted',
      groupPersonaDeletedHint: 'Employees referencing a deleted card fall back to the generic built-in card',
      groupPersonaLoadFailed: 'Failed to load personas',
      groupPersonaSaveFailed: 'Failed to save persona',
      groupPersonaRestoreFailed: 'Failed to restore default',
      groupPersonaDeleteFailed: 'Failed to delete persona',
      groupPersonaBuiltinNoDelete: 'Built-in personas cannot be deleted; restore default instead',
      groupPersonaBuiltinToneReadonly: 'Built-in card mode is read-only; duplicate it to change mode',
      groupPersonaPromptRequired: 'Please fill in the full persona prompt.',
      groupPersonaNameRequired: 'Please fill in the card name.',
      groupPersonaMissing: 'disabled or missing',
      groupPersonaEmpty: 'No persona cards yet.',
      groupEmployeesWorkPersona: 'Work persona card',
      groupEmployeesCasualPersona: 'Casual persona card',
      groupEmployeesPersonaAuto: 'Use generic fallback',
      groupEmployeesPersonaHint: 'Employee-level binding only in v1; no room-level override.',
      groupDistAssignmentBadgeInherited: 'Inheriting global default',
      groupDistAssignmentBadgeCustom: 'Custom in this room',
      groupDistRestoreGlobal: 'Restore global default',
      groupDistRestoreGlobalHint: 'Clear the local override and inherit this employee’s global default assignment again.',
      groupDistTemplatesTitle: 'Assignment templates',
      groupDistTemplatesHint: 'Applying a template only changes matched members’ role names/prompts; it never adds/removes members or changes enabled/default-call/channel settings.',
      groupDistTemplateSelect: 'Template',
      groupDistTemplateNone: 'No template',
      groupDistTemplatePreview: 'Template preview',
      groupDistTemplateApplied: 'Will apply',
      groupDistTemplateSkipped: 'No match (skipped)',
      groupDistTemplateApplyRoom: 'Apply to this room',
      groupDistTemplateApplyGlobal: 'Set as global default',
      groupDistTemplateAppliedRoom: 'Template applied to this room',
      groupDistTemplateAppliedGlobal: 'Template set as global default',
      groupDistTemplateFailed: 'Failed to apply template',
      groupDistTemplateEmpty: 'No templates',
      groupDistAssignmentGenTitle: 'Generate assignment draft',
      groupDistAssignmentGenHint: 'Calls the room’s current default member once only when you click; the result is a preview and is saved only after you click Apply.',
      groupDistAssignmentGenPlaceholder: 'e.g. two people collaborate on code review and release checks',
      groupDistAssignmentGenBtn: 'Generate draft',
      groupDistAssignmentGenBusy: 'Generating…',
      groupDistAssignmentGenRegenerate: 'Regenerate',
      groupDistAssignmentGenApply: 'Apply assignments',
      groupDistAssignmentGenApplied: 'Assignments applied and saved',
      groupDistAssignmentGenSummary: 'Summary',
      groupDistAssignmentGenMatchExplicit: 'Matched by explicit employee',
      groupDistAssignmentGenMatchAuto: 'Auto matched',
      groupDistAssignmentGenMatchUnmatched: 'Unmatched',
      groupDistAssignmentGenMatchDuplicate: 'Duplicate assignment',
      groupDistAssignmentGenIgnore: 'Ignore this item',
      groupDistAssignmentGenRole: 'Role name',
      groupDistAssignmentGenPrompt: 'Responsibility prompt',
      groupDistAssignmentGenEmpty: 'Please enter a team goal or prompt first.',
      groupDistAssignmentGenFailed: 'Failed to generate assignment draft',
      groupDistNoMembers: 'No editable model members.',
      groupDistEnabled: 'Enabled',
      groupDistDefaultCall: 'Default member',
      groupDistEnableAria: 'Enable {name}',
      groupDistDefaultAria: 'Make {name} a default member',
      groupDistDeepSeekChannelNote: 'DeepSeek runs locally; intranet keywords or @出差DS route it through On-site DS (intranet).',
      groupDistRoleName: 'Role name',
      groupDistPrompt: 'Responsibility prompt',
      groupDistKeywords: 'Capability keywords',
      groupDistKeywordsPlaceholder: 'Comma or Chinese comma separated',
      groupDistResetDefaults: 'Restore defaults',
      groupDistSaveBtn: 'Save roles',
      groupDistSaving: 'Saving…',
      groupDistSaved: 'Roles saved; applies to future runs only.',
      groupDistSaveFailed: 'Could not save roles; please try again.',
      groupDistResetDone: 'Default roles restored.',
      groupDistResetFailed: 'Could not restore defaults; please try again.',
      groupDistError: 'Roles drawer failed: {msg}',
      groupDistTimeoutInvalid: 'Member timeout must be 30–1800 seconds.',
      groupDistKeywordsTooMany: 'At most {max} keywords.',
      groupDistKeywordTooLong: 'Each keyword must be at most {max} characters.',
      groupDistRoleTooLong: 'Role name must be at most {max} characters.',
      groupDistPromptTooLong: 'Prompt must be at most {max} characters.',
      groupEmptyRoomTitle: 'Pick a group to start collaborating',
      groupEmptyRoomHint: 'Create or select a group on the left. Only DeepSeek and Gemini are model members.',
      groupMessageRenderFailed: 'This message failed to render: {msg}',
      groupRunRenderFailed: 'The run card failed to render: {msg}',
      groupRefreshFailed: 'Group refresh failed: {msg}',
      groupComposerError: 'Group composer failed to render: {msg}',
      groupWorkspaceError: 'Group room failed: {msg}',
      groupCallModeAll: '@all',
      groupCallModeAuto: 'Auto call',
      groupCallModeChannel: 'On-site DS intranet channel',
      groupCallModeFallback: 'Default member',
      groupCallModeMention: '@ mention',
      groupStatusQueued: 'Queued',
      groupStatusRunning: 'Generating',
      groupStatusPendingApproval: 'Awaiting intranet code',
      groupStatusNeedsUser: 'Needs your input',
      groupStatusFailed: 'Failed',
      groupStatusTimeout: 'Timed out',
      groupStatusCancelled: 'Cancelled',
      groupStatusDone: 'Done',
      groupStatusPartial: 'Partially done',
      groupStatusUnknown: 'Unknown state',
      groupRouteNoAvailable: 'No enabled members are available. Enable DeepSeek or Gemini in Roles.',
      groupRouteNoDefault: 'Auto-call is off and no default member is set. Use @DeepSeek or @Gemini.',
      groupRouteInvalidOverride: 'The manually selected members are invalid. Restore auto or choose again.',
      groupRouteErrorUnknown: 'Could not determine which models to call.',
      groupSelectAtLeastOne: 'Select at least one enabled model.',
      groupRouteReasonLabel: 'Why called',
      groupChannelIntranet: 'via On-site DS · intranet',
      groupChannelAgy: 'Gemini channel',
      groupChannelLocal: 'Local channel',
      groupIntegrationTag: 'DeepSeek synthesis',
      groupIntegrateBtn: 'Synthesize this run',
      groupIntegrateRunning: 'Synthesizing…',
      groupIntegrateHint: 'Spend one call to the selected synthesis member (switch DeepSeek / Gemini in Roles) to merge this run’s member replies into one answer',
      groupIntegrateFailed: 'Synthesis failed; the original member replies are kept.',
      groupMentionMenuLabel: '@ mention candidates',
      groupMentionAll: 'Everyone',
      groupMentionAllHint: '@all',
      groupMentionIntranet: 'On-site DS (intranet)',
      groupMentionIntranetHint: 'DeepSeek intranet channel',
      groupQueuedText: 'Queued',
      groupRunningText: 'Generating…',
      groupNeedsUserText: 'DeepSeek needs you to handle something',
      groupOpenInHub: 'Handle ↗',
      groupClaimingCode: 'Claiming code…',
      groupClaimUnavailable: 'The code was already claimed or has expired. Check /relay pending on the intranet.',
      groupDoneInMessages: 'Done (see the message below)',
      groupMemberFailedFallback: 'The model call failed. Please try again.',
      groupMemberTimeoutFallback: 'The run timed out.',
      groupSynthesisFailedFallback: 'Synthesis failed; the original model results are kept.',
      groupSynthesisCancelledFallback: 'Synthesis was cancelled.',
      groupCurrentRunTitle: 'Current run',
      groupLastRunTitle: 'Last run',
      groupInjectedMemoriesBtn: 'Shared memories brought in ({n})',
      groupContextTraceBtn: 'Context brought in (by member)',
      groupContextTraceSummary: 'Shared memories {memory} · Turn cards {cards} · Originals {expand}',
      groupContextTraceHot: 'Recent originals {hot} (truncated {trunc})',
      groupContextTraceMemoryTitle: 'Shared memories',
      groupContextTraceMemoryNone: 'No shared memory matched',
      groupContextTraceProfile: 'About you: {confirmed} confirmed',
      groupContextTraceOmitted: 'Omitted {n}',
      groupDistVoiceCleanup: 'Voice cleanup (fillers and stutters)',
      groupDistVoiceCleanupHint: 'On by default: conservatively removes sentence-initial fillers, immediate stutters and extra spaces only before sending to models. Chat keeps originals and offers a comparison.',
      groupVoiceCleanupBadge: 'Trimmed {n} chars (compare original)',
      groupVoiceCleanupHide: 'Hide comparison',
      groupVoiceCleanupSent: 'Text actually sent to models',
      groupVoiceRawToggle: 'Use original this time',
      groupVoiceRawHint: 'Skip voice cleanup for this message',
      groupCitationChipLabel: 'Quoted original',
      groupCitationRemove: 'Remove quote',
      groupCitationClear: 'Clear quotes',
      groupCitationHint: 'Included as original text with the next message',
      groupCiteAction: 'Quote original',
      groupCitedAction: 'Quoted',
      groupCiteMax: 'At most {max} quoted originals',
      groupTurnCardsToggle: 'Turn cards ({n})',
      groupTurnCardsHide: 'Hide turn cards',
      groupTurnCardTitle: 'Turn {id}',
      groupTurnUserLabel: 'User: ',
      groupTurnExpand: 'Show original',
      groupTurnCollapse: 'Hide original',
      groupTurnOriginalMissing: 'Original is outside the loaded message window',
      groupTurnNoText: '(no text)',
      groupInjectedMemoriesNone: 'No loaded memory entries matched this run.',
      groupMemoriesLoading: 'Loading memories…',
      groupMemoryScopeLabel: '{scope}',
      groupMemoryScopeField: 'Save scope',
      groupMemoryGlobal: 'Global',
      groupMemoryThisGroup: 'This group',
      groupCopyFailed: 'Copy failed; please copy manually.',
      groupRemember: 'Remember',
      groupSendFailed: 'Sending failed; please try again.',
      groupChipIntranetSuffix: ' (via On-site DS · intranet)',
      groupRemoveChipTitle: 'Remove {name}',
      groupToggleDsChannel: 'Toggle DeepSeek channel (local / intranet)',
      groupDsIntranet: 'Intranet',
      groupDsLocal: 'Local',
      groupManualSpecified: 'Manual selection',
      groupTextTooLong: 'Message too long (over {max} characters); split it into parts.',
      groupComposerHint: 'Enter to send · Shift+Enter for a new line',
      groupComposerTip: 'Without @ the default member (DeepSeek) runs; use @ or the model menu to pick members',
      groupToneAria: 'Group tone mode',
      groupToneWork: 'Work',
      groupToneCasual: 'Casual',
      groupToneSwitchWork: 'Switch to work mode',
      groupToneSwitchCasual: 'Switch to casual mode',
      groupToneHint: 'Work mode: clean, delivery-ready output; Casual mode: relaxed chat with 大肥鱼 / 哈基米 — formal deliverables automatically return to a professional tone',
      groupToneSwitching: 'Switching tone mode…',
      groupToneSwitchedWork: 'Switched to Work mode; applies to new tasks only.',
      groupToneSwitchedCasual: 'Switched to Casual mode; applies to new tasks only.',
      groupToneSwitchFailed: 'Could not switch tone mode; please try again.',
      groupToneCurrent: 'Current: {mode} mode',
      groupEffortPlanNormal: 'Effort: Normal ({members})',
      groupEffortPlanComplex: 'Effort: Complex ({members})',
      groupEffortPlanOff: 'Effort: Auto off (channel defaults)',
      groupEffortPreviewNormal: 'Predicted effort: Normal',
      groupEffortPreviewComplex: 'Predicted effort: Complex',
      groupEffortPreviewOff: 'Predicted effort: Auto effort is off; using channel defaults',
      groupEffortInherit: 'Channel default',
      groupEffortUncontrolled: 'Uncontrolled',
      groupEffortIntranetDefault: 'Intranet default (uncontrolled)',
      groupEffortUncontrolled: 'Effort uncontrolled',
      groupEffortIntranetChannel: 'Intranet channel: uncontrolled',
      groupEffortSynthesis: 'Synthesis',
      groupEffortWarningShort: 'Effort was not applied; continuing at the current effort',
      groupEffortReasonsLine: 'Complexity reasons: {text}',
      groupEffortReasonKeywords: 'Keywords: {list}',
      groupEffortReasonLong: 'Long text ({n} non-space chars)',
      groupEffortReasonMulti: 'Multi-member collaboration ({n} called)',
      groupEffortReasonSynthesis: 'Multi-member synthesis expected',
      groupEffortReasonReport: 'Design/report file referenced',
      groupEffortReasonExplicitHigh: 'Explicit high effort',
      groupEffortReasonExplicitNormal: 'Explicit normal effort',
      groupPreviewLabel: 'Calling:',
      groupRestoreAuto: 'Restore auto',
      groupComposerPlaceholder: '@DeepSeek / @Gemini / @ChatGPT, or describe the task…',
      groupCancelBtn: 'Cancel run',
      groupCancelling: 'Cancelling…',
      groupCancelFailed: 'Could not cancel the run; please try again.',
      groupDistGeminiAppFallback: 'Gemini App fallback',
      groupDistGeminiAppFallbackHint: 'When Antigravity quota runs out, the Gemini member waits for you to continue manually in Gemini App. Default: on.',
      groupStatusWaitingHandoff: 'Waiting for Gemini App',
      groupStatusNeedsHandoff: 'Waiting for handoff',
      groupStatusSkipped: 'Skipped',
      groupHandoffTitle: 'Gemini · waiting for handoff',
      groupHandoffWaitSynthesisMulti: 'Waiting for Gemini to continue in Gemini App before synthesis',
      groupHandoffWaitSynthesisSingle: 'Waiting for handoff',
      groupHandoffExplain: 'Antigravity quota is used up, so Gemini cannot be called directly. Copy the prompt into Gemini App to continue, or skip/cancel.',
      groupHandoffReason: 'Reason: Antigravity quota used up',
      groupHandoffResetLine: 'Resets: weekly {weekly} · 5h {five}',
      groupHandoffCopyAndOpen: 'Copy prompt & open Gemini App',
      groupHandoffCopyPrompt: 'Copy prompt',
      groupHandoffOpenApp: 'Open Gemini App',
      groupHandoffShowPrompt: 'Show prompt',
      groupHandoffHidePrompt: 'Hide prompt',
      groupHandoffPromptLabel: 'Read-only prompt (select to copy manually)',
      groupHandoffPromptEmpty: 'Prompt unavailable; refresh the group and try again.',
      groupHandoffCopied: 'Prompt copied to the clipboard.',
      groupOpenMemberDm: 'View process in DM →',
      groupOpenMemberDmView: 'Open in DM →',
      groupOpenInDmApproval: 'Handle approval in DM →',
      groupSyncFoldBoth: 'From group · setup & {n} sync updates',
      groupSyncFoldConfig: 'From group · setup',
      groupSyncFoldDelta: 'From group · {n} sync updates',
      groupSyncFoldPlain: 'From group',
      groupSyncFoldSynth: 'From group · synthesis ({n} members)',
      groupSyncFoldSynthPlain: 'From group · synthesis',
      groupDmProgressTitle: 'DM Progress',
      groupDmProgressRefresh: 'Refresh',
      groupDmProgressRefreshing: 'Refreshing…',
      groupDmProgressPartial: 'Some sources unavailable',
      groupDmProgressTurns: '{n} DM turns',
      groupDmProgressRunning: 'DM running',
      groupDmProgressExpand: 'Expand recent Q&A',
      groupDmProgressCollapse: 'Collapse recent Q&A',
      groupDmProgressQ: 'Q: ',
      groupDmProgressA: 'A: ',
      groupRunCancelBtn: 'Stop run',
      groupHandoffEffortHigh: 'High effort',
      groupHandoffEffortNormal: 'Normal effort',
      groupHandoffCopyFailed: 'Copy failed; expand the prompt and copy it manually.',
      groupHandoffAppOpened: 'Tried to open Gemini App in a new tag; paste the prompt manually.',
      groupHandoffAppHint: 'In Gemini App you can pick Gemini Neon High (complex tasks) or Medium (everyday) yourself.',
      groupHandoffPastePlaceholder: 'Paste the reply from Gemini App here',
      groupHandoffPasteAria: 'Paste the Gemini App reply',
      groupHandoffImportBtn: 'Import and continue',
      groupHandoffImporting: 'Importing…',
      groupHandoffImported: 'Gemini App reply imported; continuing.',
      groupHandoffImportFailed: 'Could not import the Gemini App reply; please try again.',
      groupHandoffRetryBtn: 'Retry Antigravity',
      groupHandoffRetrying: 'Retrying Antigravity…',
      groupHandoffRetryFailedFallback: 'Retrying Antigravity failed; please try again.',
      groupHandoffSkipBtn: 'Skip Gemini, continue/finish',
      groupHandoffSkipConfirmText: 'Gemini will be skipped and DeepSeek will synthesize the remaining member results. If Gemini was the only member, there will be no usable reply.',
      groupHandoffSkipConfirmBtn: 'Skip Gemini',
      groupHandoffSkipCancel: 'Not now',
      groupHandoffSkipping: 'Skipping…',
      groupHandoffSkipFailed: 'Could not skip Gemini; please try again.',
      groupHandoffEmptyText: 'Paste the reply from Gemini App first.',
      groupHandoffTooLong: 'Reply too long (max 20000 characters); shorten it and paste again.',
      groupHandoffLastError: 'Last retry failed: {msg}',
      groupHandoffSkippedNote: 'Gemini skipped (quota used up; no manual Gemini App reply)',
      groupChannelGeminiApp: 'Gemini · via Gemini App (manual)',
      groupChannelGeminiAppShort: 'via Gemini App (manual)',
      groupMemoryBtn: 'Shared memory',
      groupMemoryTitle: 'Shared memory',
      groupMemoryHint: 'Only this group and global memories are visible; stored locally only.',
      groupMemoryTabGroup: 'This group',
      groupMemoryTabGlobal: 'Global',
      groupMemoryTabProfile: 'About you',
      groupMemoryNew: 'New memory',
      groupMemoryProfileNote: 'Used for all group tasks; inferred items are never treated as hard rules.',
      groupMemoryProfileEditorHint: 'About you applies to all group tasks; inferred items are never hard rules.',
      groupMemoryInferredEditHint: 'This is an inferred item awaiting confirmation. Editing and saving keeps it inferred; use Confirm on the card.',
      groupMemorySearchPlaceholder: 'Search title / content / tags',
      groupMemoryFooter: 'Stored locally only; never save keys or verification codes.',
      groupMemoryError: 'Memory drawer failed: {msg}',
      groupMemoryLoadFailed: 'Could not load memories; please try again.',
      groupMemoryTitleInvalid: 'Memory title must be 1–{max} characters.',
      groupMemoryContentInvalid: 'Memory content must be 1–{max} characters.',
      groupMemoryKindInvalid: 'Invalid memory kind.',
      groupMemoryTagsTooMany: 'At most {max} tags.',
      groupMemoryTagTooLong: 'Each tag must be at most {max} characters.',
      groupMemoryScopeInvalid: 'Only this group or global scope is allowed.',
      groupMemorySaved: 'Memory saved.',
      groupMemorySaveFailed: 'Could not save the memory; please try again.',
      groupMemoryPinned: 'Pinned.',
      groupMemoryUnpinned: 'Unpinned.',
      groupMemoryPinFailed: 'Could not update the pin; please try again.',
      groupMemoryDeleted: 'Memory deleted.',
      groupMemoryDeleteFailed: 'Could not delete the memory; please try again.',
      groupMemoryAuto: 'Auto',
      groupMemoryConfidenceConfirmed: 'Confirmed',
      groupMemoryConfidenceInferred: 'Needs confirmation (inferred)',
      groupMemoryConfirm: 'Confirm',
      groupMemoryConfirming: 'Confirming…',
      groupMemoryConfirmed: 'About-you item confirmed.',
      groupMemoryConfirmFailed: 'Could not confirm; please try again.',
      groupMemoryOriginManual: 'Manual',
      groupMemoryOriginAuto: 'Model-extracted',
      groupMemoryOriginPreflight: 'Legacy inferred',
      groupMemoryOriginBot: 'BOT import',
      groupMemoryPinnedTag: 'Pinned',
      groupMemorySourceLabel: 'Source',
      groupMemoryPin: 'Pin',
      groupMemoryUnpin: 'Unpin',
      groupMemoryEdit: 'Edit',
      groupMemoryDeleting: 'Deleting…',
      groupMemoryDelete: 'Delete',
      groupMemoryEmpty: 'No memories yet',
      groupMemoryEmptyHint: 'Add a manual memory, or use "Remember" on a message.',
      groupMemoryEditTitle: 'Edit memory',
      groupMemoryNewTitle: 'New memory',
      groupMemoryKindLabel: 'Kind',
      groupMemoryTitleLabel: 'Title',
      groupMemoryContentLabel: 'Content',
      groupMemoryTagsLabel: 'Tags',
      groupMemoryTagsPlaceholder: 'Comma separated, up to 10',
      groupMemoryPinnedEditor: 'Pinned (always on)',
      groupMemoryPinnedHint: 'Pinned global memories are injected every turn; unpinned memories are recalled by keywords.',
      groupMemorySkillTemplate: 'Skill index',
      groupMemorySkillTemplateHint: 'Keep it to a 2–3 line light index; do not paste the whole SKILL.md, which spends prompt budget every turn.',
      groupMemorySaving: 'Saving…',
      groupMemorySave: 'Save',
      groupMemoryKindTask: 'Task',
      groupMemoryKindFact: 'Fact',
      groupMemoryKindDecision: 'Decision',
      groupMemoryKindPreference: 'Preference',
      groupMemoryKindNote: 'Note',
      groupMemoryKindProfile: 'About you · Fact',
      groupMemoryKindHabit: 'About you · Habit',
      groupMemoryKindRule: 'About you · Rule',
      // v7 P0 unified inbox ("Waiting for you")
      groupInboxTitle: 'Waiting for you',
      groupInboxTitleN: 'Waiting for you ({n})',
      groupInboxHint: 'Aggregates intranet approvals, DeepSeek items needing you, and Gemini App handoffs. Handle them where they live.',
      groupInboxEmpty: 'Nothing is waiting for your decision.',
      groupInboxLoading: 'Loading…',
      groupInboxLoadFailed: 'Could not refresh the inbox: {msg}',
      groupInboxLoadFailedShort: 'Please try again.',
      groupInboxStaleNotice: 'Showing the last successful result.',
      groupInboxRetry: 'Retry',
      groupInboxOpenAria: 'Open the waiting-for-you inbox, {n} item(s)',
      groupInboxCountUnknown: '?',
      groupInboxTypeRemote: 'Intranet approval',
      groupInboxTypeNeedsUser: 'DeepSeek needs you',
      groupInboxTypeHandoff: 'Gemini handoff',
      groupInboxWhereRemote: 'Out-of-office DS',
      groupInboxWhereGroup: '{name}',
      groupInboxMember: 'Member: {name}',
      groupInboxCodeHint: 'View the code on the task card',
      groupInboxWaitMinutes: 'Waiting {n} min',
      groupInboxWaitUnderMinute: 'Just now',
      groupInboxExpiresIn: 'Expires in {n} min',
      groupInboxExpired: 'Expired',
      groupInboxExpiresSoon: 'Expiring soon',
      groupInboxGo: 'Go handle it',
      groupInboxJumpMissing: 'Could not find that item — it may already be handled or expired.',
      groupInboxRemoteOffline: 'Out-of-office DS is unavailable right now.',
      groupInboxRemoteNoSession: 'Could not find the matching Out-of-office DS session.',
      groupMemoryExposureAllow: 'Usable in groups',
      groupMemoryExposureBlock: 'Only visible to me',
      groupMemoryExposureLabel: 'Allow use in group chats',
      groupMemoryExposureHint: 'When off, this memory stays private: it is not injected into members, synthesis or shared-memory recall. Sensitive content defaults to off; you can turn it on manually.',
      groupMemorySlotLabel: 'Slot (optional single-value key)',
      groupMemorySlotPlaceholder: 'e.g. output_style, reply_length; leave empty to skip slot replacement',
      groupMemorySlotTag: 'Slot: {slot}',
      groupMemorySlotInvalid: 'Slot may only use letters, digits, underscore, dot and hyphen (max 64 chars).',
      groupMemoryDeleteHint: 'Forget this long-term memory: removes older versions of the same slot and future recall; original messages in chat history stay.',
      groupMemoryDeleted: 'Memory deleted. Removed from long-term memory and future recall; original chat messages remain.',
      groupMemorySavedBlocked: 'Saved as visible only to you (excluded from group chats by default). You can enable "Allow use in group chats" when editing.',
      groupHandoffSuggestion: 'Suggest handing off to {name}: {task}',
      groupHandoffBadge: 'Handoff',
      groupHandoffReport: 'Report: {path}',
      groupHandoffGo: 'Hand off to {name}',
      groupHandoffSending: 'Handing off…',
      groupHandoffFill: 'Fill composer',
      groupHandoffRunningHint: 'This group is running; handoff is available after it finishes',
      groupHandoffFailed: 'Could not hand off; please try again.',
      // --- v22 ChatGPT (Codex) employee + peak/quota routing ---
      codexStatusOk: 'ChatGPT available',
      codexStatusNoQuota: 'ChatGPT quota low',
      codexStatusLoggedOut: 'ChatGPT not signed in',
      codexStatusUnknown: 'ChatGPT status unknown',
      codexComposerPlaceholder: 'Message ChatGPT…',
      codexPlaceholderBusy: 'ChatGPT is replying — you can keep typing…',
      codexEmptyTitle: 'No ChatGPT conversation yet',
      codexEmptyHint: 'Type below to start a conversation with the ChatGPT employee.',
      codexLoadingThread: 'Loading the ChatGPT conversation…',
      codexLoadFailed: 'Failed to load ChatGPT data: {msg}',
      codexRefreshFailed: 'Refresh failed; showing the previous data.',
      codexAwaiting: 'Sent, waiting for ChatGPT to start…',
      codexThinking: 'ChatGPT is thinking…',
      codexEmptyReply: '(ChatGPT returned no text)',
      codexTurnErrorFallback: 'The ChatGPT call failed; please try again.',
      codexRunning: 'Replying',
      codexIdle: 'Idle',
      codexModelDefault: 'Default model',
      codexEffortLabel: 'Reasoning effort',
      codexSandboxLabel: 'Sandbox',
      codexEffortLow: 'Low',
      codexEffortMedium: 'Medium',
      codexEffortHigh: 'High',
      codexEffortXHigh: 'Extra high',
      codexEffortMax: 'Max',
      codexEffortUltra: 'Ultra',
      codexEffortPersistent: 'Persistent',
      codexSandboxReadOnly: 'Read-only',
      codexSandboxWorkspaceWrite: 'Workspace write',
      codexSandboxFullAccess: 'Full access',
      codexSandboxHint: 'Takes effect in a new ChatGPT session',
      codexEffortTag: 'effort {level}',
      codexReset: 'New chat',
      codexResetting: 'Starting…',
      codexResetRunningHint: 'ChatGPT is replying; stop the current turn or wait before starting a new chat.',
      codexStopBeforeNew: 'ChatGPT is replying; stop the current turn before starting a new chat.',
      codexModelsFailed: 'Could not load the model list; using the default model.',
      codexStreamLabel: 'ChatGPT conversation',
      codexWorkspaceError: 'ChatGPT workspace error: {msg}',
      codexUsageInput: 'Input',
      codexUsageCached: 'Cached',
      codexUsageCacheWrite: 'Cache write',
      codexUsageOutput: 'Output',
      codexUsageReasoning: 'Reasoning',
      codexUsageNone: 'No usage data yet',
      codexQuotaLabel: 'ChatGPT quota',
      codexQuotaUnknown: 'quota unknown',
      codexQuotaEmpty: 'quota exhausted',
      codexQuotaFiveShort: '5h {pct} left',
      codexQuotaWeeklyShort: 'week {pct} left',
      codexQuotaResetsShort: 'resets: 5h {five} · week {weekly}',
      codexQuotaStale: '(cached, for reference only)',
      codexErrInvalidModel: 'That model is unavailable; please pick another.',
      codexErrInvalidEffort: 'Invalid reasoning effort; please pick another.',
      codexErrInvalidSandbox: 'Invalid sandbox mode; please pick another.',
      codexErrBusy: 'ChatGPT is replying; wait for this turn to finish or stop it first.',
      codexErrSessionUnavailable: 'The current local session is unavailable; cannot send to ChatGPT.',
      codexErrUnavailable: 'ChatGPT is unavailable right now; please try again later.',
      codexErrFailed: 'The ChatGPT call failed; please try again.',
      groupChannelCodex: 'Codex',
      groupDistPeakCoding: 'Pick the lead coding model from DeepSeek peak/valley and ChatGPT quota',
      groupDistPeakCodingHint: 'When on and nobody is named, coding/implementation/debugging tasks go to ChatGPT alone during DeepSeek peak hours with usable ChatGPT quota; otherwise DeepSeek. Explicit mentions, manual picks and handoff cards still win.',
      groupDistPeakStatusTitle: 'Lead coding model suggestion',
      groupDistPeakStatusHint: 'Reads DeepSeek peak/valley and ChatGPT quota live; failures stay neutral and never block work.',
      groupDistPeakLabel: 'DeepSeek pricing window',
      groupDistPeakSuggestionLabel: 'Suggested lead',
      groupDistPeakReasonLabel: 'Why',
      groupDistPeakUnknown: 'Status unknown; no lead switch suggested',
      groupDistPeakLoading: 'Reading peak/quota status…',
      groupDistPeakOff: 'Peak-based lead selection is off (explicit mentions, manual picks and handoff cards still work)',
      groupDistPeakPeak: 'Peak hours',
      groupDistPeakValley: 'Valley hours',
      groupDistPeakRefresh: 'Refresh status',
    }
    // New keys fall back to the Chinese dictionary when no English copy exists.
    const en = Object.assign({}, zhNative, enBase)

    const CSS = `
.ec-root{--ec-gemini-accent:#6d4fd6;position:relative;display:flex;flex-direction:column;width:100%;height:100%;flex:1 1 auto;min-width:0;min-height:0;overflow:hidden;box-sizing:border-box;container-type:inline-size;container-name:ec;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.5;text-align:left;font-family:inherit}
body[data-ds-dark-theme] .ec-root:not(.ec-light),.ec-root.ec-dark{--ec-gemini-accent:#b39bff}
.agy-panel{--ec-gemini-accent:#6d4fd6}
body[data-ds-dark-theme] .agy-panel{--ec-gemini-accent:#b39bff}
.ec-root *,.ec-root *::before,.ec-root *::after{box-sizing:border-box}
.ec-root button,.ec-root select,.ec-root textarea{font-family:inherit}
.ec-root button:focus-visible,.ec-root select:focus-visible,.ec-root textarea:focus-visible{outline:2px solid var(--ec-gemini-accent);outline-offset:1px}
@keyframes ec-spin{to{transform:rotate(360deg)}}
@keyframes ec-shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
@keyframes ec-slide-in{from{transform:translateX(28px);opacity:0}to{transform:translateX(0);opacity:1}}
@keyframes ec-dot-pulse{0%,100%{opacity:1}50%{opacity:.3}}
@media (prefers-reduced-motion: reduce){.ec-spin,.ec-skel,.ec-statusdot--busy{animation-duration:3s}.ec-codex-dot--busy{animation:none}.ec-drawer{animation:none}}
.ec-spin{width:13px;height:13px;border-radius:50%;border:1.8px solid currentColor;border-right-color:transparent;display:inline-block;flex:none;animation:ec-spin .8s linear infinite}
.ec-spin--sm{width:10px;height:10px;border-width:1.6px}
.ec-note{font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.ec-muted{font-size:12px;color:var(--dsw-alias-label-secondary)}
.ec-mobile-strip{display:flex;align-items:center;gap:6px;height:48px;flex:none;padding:0 10px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);overflow-x:auto;scrollbar-width:none}
.ec-mstrip-item{position:relative;display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 10px 0 5px;border:1px solid transparent;border-radius:10px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;cursor:pointer;flex:none}
.ec-mstrip-item:hover{background:var(--dsw-alias-interactive-bg-hover)}
.ec-mstrip-item--active{color:var(--dsw-alias-label-primary);font-weight:600;background:color-mix(in srgb,var(--ec-emp-accent) 12%,var(--dsw-alias-bg-layer-1));border-color:color-mix(in srgb,var(--ec-emp-accent) 30%,var(--dsw-alias-border-l1))}
.ec-mstrip-name{white-space:nowrap}
.ec-body{display:flex;flex:1 1 auto;min-width:0;min-height:0;overflow:hidden}
.ec-rail{width:64px;flex:none;display:flex;flex-direction:column;align-items:center;gap:10px;padding:14px 0;background:var(--dsw-alias-bg-layer-1);border-right:1px solid var(--dsw-alias-border-l1);overflow-y:auto;scrollbar-width:none}
.ec-rail--mid{width:56px}
.ec-emp{position:relative;display:flex;align-items:center;justify-content:center;width:48px;height:48px;flex:none;padding:0;border:0;border-radius:14px;background:transparent;color:var(--dsw-alias-label-primary);cursor:pointer}
.ec-emp:hover{background:var(--dsw-alias-interactive-bg-hover)}
.ec-emp--active{background:color-mix(in srgb,var(--ec-emp-accent) 13%,var(--dsw-alias-bg-layer-1))}
.ec-emp-ind{display:none;position:absolute;left:-8px;top:50%;transform:translateY(-50%);width:3px;height:20px;border-radius:0 2px 2px 0;background:var(--ec-emp-accent)}
.ec-emp--active .ec-emp-ind{display:block}
.ec-rail--mid .ec-emp-ind{left:-4px}
.ec-avatar{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:none;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-weight:700;line-height:1;user-select:none}
.ec-avatar-img{display:block;width:100%;height:100%;object-fit:cover}
.ec-avatar-fallback{display:flex;align-items:center;justify-content:center;width:100%;height:100%;background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary);font-weight:700}
.ec-statusdot{position:absolute;right:-3px;bottom:-3px;display:block;border:2px solid var(--dsw-alias-bg-layer-1);border-radius:50%;background:var(--dsw-alias-state-success-primary)}
.ec-statusdot--busy{background:transparent;border-color:var(--dsw-alias-bg-layer-1);border-right-color:var(--ec-emp-accent);border-bottom-color:var(--ec-emp-accent);animation:ec-spin .8s linear infinite}
.ec-statusdot--warn{background:var(--dsw-alias-state-warn-primary)}
.ec-statusdot--error{background:var(--dsw-alias-state-error-primary)}
.ec-statusdot--idle{background:var(--dsw-alias-state-success-primary)}
.ec-sessions{width:224px;flex:none;min-width:0;min-height:0;display:flex;flex-direction:column;background:var(--dsw-alias-bg-layer-1);border-right:1px solid var(--dsw-alias-border-l1)}
.ec-sessions--full{width:100%;flex:1 1 auto;border-right:0}
.ec-sessions-head{display:flex;align-items:center;justify-content:space-between;gap:6px;height:40px;padding:0 8px 0 14px;flex:none;min-width:0}
.ec-sessions-title{font-size:12px;font-weight:700;letter-spacing:.02em;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ec-sessions-new{appearance:none;flex:none;height:24px;padding:0 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;line-height:1.2;white-space:nowrap;cursor:pointer}
.ec-sessions-new:hover:not(:disabled){color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover)}
.ec-sessions-new:disabled{opacity:.5;cursor:default}
.ec-sessions-new--busy{opacity:.6;cursor:default}
.ec-sessions-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:2px 8px 14px;scrollbar-width:thin}
.ec-icon-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;flex:none;padding:0;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:1;cursor:pointer}
.ec-icon-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.ec-session{position:relative;box-sizing:border-box;display:flex;flex-direction:column;gap:3px;width:100%;min-width:0;padding:8px 10px;margin:0 0 1px;border:0;border-radius:9px;background:transparent;color:var(--dsw-alias-label-primary);text-align:left;font:inherit;cursor:pointer;user-select:none}
.ec-session:hover{background:var(--dsw-alias-interactive-bg-hover)}
.ec-session--active{background:color-mix(in srgb,var(--ec-gemini-accent) 12%,var(--dsw-alias-bg-layer-2))}
.ec-session-top{display:flex;align-items:center;gap:6px;min-width:0}
.ec-session-name{flex:1 1 auto;min-width:0;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ec-session-trail{display:inline-flex;align-items:center;justify-content:flex-end;flex:none;min-height:20px}
.ec-session-time{flex:none;font-size:11px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.ec-session-actions{display:none;align-items:center;gap:2px;flex:none}
.ec-session:hover .ec-session-actions,.ec-session:focus-within .ec-session-actions{display:inline-flex}
.ec-session--has-actions:hover .ec-session-time,.ec-session--has-actions:focus-within .ec-session-time{display:none}
.ec-session-act{appearance:none;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;flex:none}
.ec-session-act:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.ec-session-act:disabled{opacity:.45;cursor:default}
.ec-session-menu{position:fixed;z-index:1100;min-width:140px;padding:4px;border:0;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));backdrop-filter:var(--dsw-menu-backdrop-filter,none);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent,var(--dsw-elevation-soft,none));display:flex;flex-direction:column;gap:2px}
.ec-session-menu-item{appearance:none;display:flex;align-items:center;gap:8px;width:100%;padding:6px 10px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;line-height:18px;text-align:left;cursor:pointer;white-space:nowrap}
.ec-session-menu-item:hover{background:var(--dsw-alias-interactive-bg-hover)}
.ec-session-menu-item svg{width:14px;height:14px;flex:none;color:var(--dsw-alias-label-secondary)}
.ec-archive-confirm-modal{width:min(380px,calc(100% - 32px))}
.ec-archive-confirm-desc{font-size:12.5px;line-height:1.55;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.ec-session-sub{display:flex;align-items:center;gap:5px;min-width:0;font-size:11.5px;line-height:1.4;color:var(--dsw-alias-label-secondary)}
.ec-session-summary{flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ec-session-bound{flex:none;color:var(--ec-gemini-accent);font-size:10px;line-height:1}
.ec-session-divider{display:flex;align-items:center;gap:8px;margin:8px 4px 5px;font-size:11px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.ec-session-divider::before,.ec-session-divider::after{content:"";flex:1 1 auto;height:1px;background:var(--dsw-alias-border-l1)}
.ec-sessions-empty{padding:18px 10px;text-align:center;font-size:12px;color:var(--dsw-alias-label-secondary);display:flex;flex-direction:column;gap:4px}
.ec-ws{flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column;position:relative;background:var(--dsw-alias-bg-base)}
.ec-root--wide .ec-ws{min-width:420px}
.ec-ws-topbar{display:flex;align-items:center;gap:8px;height:44px;flex:none;min-width:0;padding:0 10px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);position:relative;z-index:24}
.ec-ws-title-btn{display:inline-flex;align-items:center;gap:6px;min-width:0;max-width:100%;height:30px;padding:0 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.ec-ws-title-btn:hover{background:var(--dsw-alias-bg-layer-2)}
.ec-ws-title-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ec-ws-caret{flex:none;color:var(--dsw-alias-label-secondary);font-size:11px}
.ec-ws-topbar-spacer{flex:1 1 auto}
.ec-back-btn{appearance:none;display:inline-flex;align-items:center;gap:5px;height:30px;flex:none;padding:0 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;cursor:pointer}
.ec-back-btn:hover{background:var(--dsw-alias-bg-layer-2)}
.ec-ws-topbar-title{flex:1 1 auto;min-width:0;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ec-drop-mask{position:absolute;left:0;right:0;top:44px;bottom:0;z-index:26;background:transparent}
.ec-session-drop{position:absolute;left:10px;top:42px;z-index:28;width:320px;max-width:calc(100% - 20px);max-height:min(70%,520px);display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1);box-shadow:0 14px 36px color-mix(in srgb,var(--dsw-alias-label-primary) 18%,transparent)}
.ec-session-drop .ec-sessions{width:100%;flex:1 1 auto;border-right:0;background:transparent;max-height:100%;min-height:0}
.ec-gem{flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column;position:relative}
.ec-chat-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;min-width:0;flex:none;padding:10px 16px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base)}
.ec-chat-id{display:flex;align-items:center;gap:10px;min-width:0;flex:1 1 220px}
.ec-chat-idcol{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 auto}
.ec-chat-line{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.ec-chat-name{font-size:14px;font-weight:700;letter-spacing:.01em}
.ec-chat-sub{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.ec-chat-title{min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ec-chat-detail{min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-tertiary)}
.ec-chat-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;flex:none}
.ec-model-chip{display:inline-block;font-size:11px;font-weight:600;line-height:18px;padding:0 7px;border-radius:999px;border:1px solid color-mix(in srgb,var(--ec-gemini-accent) 30%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--ec-gemini-accent) 10%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);white-space:nowrap;max-width:150px;overflow:hidden;text-overflow:ellipsis}
.ec-pill{display:inline-flex;align-items:center;gap:5px;border-radius:999px;padding:1px 8px 1px 7px;font-size:11.5px;font-weight:600;line-height:20px;border:1px solid transparent;white-space:nowrap}
.ec-pill--running{color:var(--ec-gemini-accent);background:color-mix(in srgb,var(--ec-gemini-accent) 13%,transparent);border-color:color-mix(in srgb,var(--ec-gemini-accent) 30%,transparent)}
.ec-pill--failed{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 12%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 30%,transparent)}
.ec-pill--idle{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l1)}
.ec-pill--warn{color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 30%,transparent)}
.ec-pill-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--dsw-alias-state-success-primary);flex:none}
.ec-conv-chip{appearance:none;display:inline-flex;align-items:center;gap:4px;max-width:140px;height:20px;padding:0 7px;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-family:ui-monospace,SFMono-Regular,Consolas,"Cascadia Mono",monospace;font-size:10.5px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ec-conv-chip:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2)}
.ec-conv-none{font-size:11px;color:var(--dsw-alias-label-tertiary)}
.ec-btn{appearance:none;display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:1.2;cursor:pointer;white-space:nowrap}
.ec-btn:hover{background:var(--dsw-alias-bg-layer-2)}
.ec-btn:disabled{opacity:.5;cursor:default}
.ec-btn--new{border-color:color-mix(in srgb,var(--ec-gemini-accent) 38%,var(--dsw-alias-border-l1));color:var(--ec-gemini-accent);background:color-mix(in srgb,var(--ec-gemini-accent) 9%,var(--dsw-alias-bg-layer-1))}
.ec-btn--primary{height:34px;padding:0 14px;border-color:transparent;background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);font-size:13px;font-weight:600}
.ec-btn--primary:hover{background:var(--dsw-alias-brand-primary);filter:brightness(1.06)}
.ec-link-btn{appearance:none;padding:0;border:0;background:transparent;color:var(--dsw-alias-brand-primary);font:inherit;font-size:12px;cursor:pointer;text-decoration:underline;text-underline-offset:2px}
.ec-busy{display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:none;padding:7px 16px;border-bottom:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);font-size:12px}
.ec-busy-icon{color:var(--dsw-alias-state-warn-primary);font-size:13px;line-height:1}
.ec-errorbar{display:flex;align-items:flex-start;gap:8px;flex-wrap:wrap;padding:7px 10px;border-left:3px solid var(--dsw-alias-state-error-primary);border-radius:6px;background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 8%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);font-size:12px;overflow-wrap:anywhere}
.ec-errorbar .ec-link{margin-left:auto;flex:none}
.ec-link{appearance:none;border:0;background:transparent;padding:0;color:var(--dsw-alias-brand-primary);font:inherit;font-size:12px;cursor:pointer;text-align:left;text-decoration:underline;text-underline-offset:2px;overflow-wrap:anywhere}
.ec-stream-wrap{position:relative;flex:1 1 auto;min-height:0;min-width:0;display:flex}
.ec-stream{flex:1 1 auto;min-height:0;min-width:0;margin-right:2px;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-gutter:stable;padding:16px 16px 8px;display:flex;flex-direction:column;scrollbar-width:thin}
.ec-stream-inner{flex:1 1 auto;width:100%;max-width:min(calc(100% - 32px),880px);margin:0 auto;display:flex;flex-direction:column;gap:14px;min-width:0}
.ec-empty{flex:1 1 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:32px 12px;text-align:center;min-height:240px}
.ec-empty-title{font-size:15px;font-weight:700;color:var(--dsw-alias-label-primary)}
.ec-empty-hint{font-size:12.5px;color:var(--dsw-alias-label-secondary);max-width:360px}
.ec-starters{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:4px}
.ec-starter{appearance:none;padding:5px 12px;border:1px solid color-mix(in srgb,var(--ec-gemini-accent) 30%,var(--dsw-alias-border-l1));border-radius:999px;background:color-mix(in srgb,var(--ec-gemini-accent) 8%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer}
.ec-starter:hover{background:color-mix(in srgb,var(--ec-gemini-accent) 15%,var(--dsw-alias-bg-layer-1))}
.ec-skeleton{display:flex;flex-direction:column;gap:10px;padding:20px 4px}
.ec-skel{height:14px;border-radius:7px;background:linear-gradient(90deg,var(--dsw-alias-bg-layer-2),var(--dsw-alias-bg-layer-3),var(--dsw-alias-bg-layer-2));background-size:200% 100%;animation:ec-shimmer 1.4s linear infinite}
.ec-skel--title{width:34%;height:18px}
.ec-skel--line{width:82%}
.ec-skel--line2{width:64%}
.ec-skel--line3{width:73%}
.ec-skel--bubble{width:46%;height:34px;align-self:flex-end;border-radius:12px}
.ec-day{display:flex;align-items:center;gap:10px;font-size:11px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;padding:2px 0}
.ec-day::before,.ec-day::after{content:"";flex:1 1 auto;height:1px;background:var(--dsw-alias-border-l1)}
.ec-user-row{display:flex;justify-content:flex-end;padding-left:38px;min-width:0}
.ec-user-bubble{max-width:min(80%,560px);padding:9px 12px;border-radius:14px 14px 4px 14px;background:color-mix(in srgb,var(--ec-gemini-accent) 11%,var(--dsw-alias-bg-layer-2));border:1px solid color-mix(in srgb,var(--ec-gemini-accent) 20%,var(--dsw-alias-border-l1));color:var(--dsw-alias-label-primary);white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;font-size:13.5px;line-height:1.6;min-width:0}
.ec-source-tag{display:inline-block;margin-right:6px;padding:0 4px;border:1px solid var(--dsw-alias-border-l2);border-radius:4px;font-family:ui-monospace,SFMono-Regular,Consolas,"Cascadia Mono",monospace;font-size:10px;line-height:16px;color:var(--dsw-alias-label-secondary);vertical-align:1px}
.ec-assistant{display:flex;align-items:flex-start;gap:10px;min-width:0}
.ec-assistant-av{flex:none;padding-top:1px}
.ec-assistant-body{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:6px}
.ec-reply-text{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;font:inherit;font-size:13.5px;line-height:1.65;color:var(--dsw-alias-label-primary);min-width:0}
.ec-thinking{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.ec-toolgroup{display:flex;flex-direction:column;gap:6px;align-items:flex-start;min-width:0;max-width:100%}
.ec-tool-run{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;line-height:22px;color:var(--dsw-alias-label-secondary);min-width:0}
.ec-tool-run .ec-spin{color:var(--ec-gemini-accent)}
.ec-tool-run-name{font-family:ui-monospace,SFMono-Regular,Consolas,"Cascadia Mono",monospace;font-weight:600;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.ec-tool-run-time{font-size:11px;color:var(--dsw-alias-label-tertiary)}
.ec-tools-capsule{appearance:none;display:inline-flex;align-items:center;align-self:flex-start;max-width:100%;padding:4px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:1.4;text-align:left;cursor:pointer;overflow-wrap:anywhere}
.ec-tools-capsule:hover{color:var(--dsw-alias-label-primary)}
.ec-tools-capsule--error{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 35%,var(--dsw-alias-border-l1))}
.ec-tools-expanded{display:flex;flex-direction:column;gap:8px;min-width:0;width:100%}
.ec-tool-card{display:flex;flex-direction:column;gap:6px;min-width:0;padding:8px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1)}
.ec-tool-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.ec-tool-name{font-family:ui-monospace,SFMono-Regular,Consolas,"Cascadia Mono",monospace;font-size:12px;font-weight:600;overflow-wrap:anywhere;min-width:0}
.ec-tool-state{margin-left:auto;display:inline-flex;align-items:center;gap:4px;font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.ec-tool-state--error{color:var(--dsw-alias-state-error-primary)}
.ec-k{font-size:11px;color:var(--dsw-alias-label-secondary);margin-bottom:2px}
.ec-code{margin:0;padding:6px 7px;max-height:260px;overflow:auto;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-family:ui-monospace,SFMono-Regular,Consolas,"Cascadia Mono",monospace;font-size:11.5px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word}
.ec-details{min-width:0}
.ec-details>summary{cursor:pointer;font-size:12px;color:var(--dsw-alias-label-secondary);user-select:none;outline-offset:2px}
.ec-details>summary:hover{color:var(--dsw-alias-label-primary)}
.ec-details[open]>summary{margin-bottom:4px}
.ec-error-item{display:flex;flex-direction:column;gap:3px;min-width:0;padding:2px 0 2px 8px;border-left:3px solid var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary);font-size:12px;overflow-wrap:anywhere}
.ec-foot{display:flex;flex-wrap:wrap;gap:4px 2px;font-size:11px;color:var(--dsw-alias-label-tertiary)}
.ec-awaiting{display:flex;align-items:center;gap:8px;padding:2px 0 2px 38px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.ec-jump{position:absolute;right:16px;bottom:12px;z-index:6;appearance:none;display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 11px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer;box-shadow:0 6px 18px color-mix(in srgb,var(--dsw-alias-label-primary) 14%,transparent)}
.ec-jump:hover{background:var(--dsw-alias-bg-layer-2)}
.ec-composer-wrap{flex:none;min-width:0;padding:8px 16px 12px;border-top:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base)}
.ec-composer{width:100%;max-width:820px;margin:0 auto;display:flex;flex-direction:column;gap:5px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-layer-1)}
.ec-composer:focus-within{border-color:color-mix(in srgb,var(--ec-gemini-accent) 55%,var(--dsw-alias-border-l2))}
.ec-composer-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.ec-model-label{font-size:11px;color:var(--dsw-alias-label-secondary)}
.ec-model-select{appearance:auto;height:26px;max-width:100%;padding:0 6px;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer}
.ec-model-select:disabled{opacity:.5;cursor:default}
.ec-composer-busy{font-size:11.5px;color:var(--dsw-alias-state-warn-primary);min-width:0}
.ec-textarea{display:block;width:100%;min-height:26px;max-height:200px;padding:4px 2px;border:0;border-radius:0;outline:0;resize:none;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13.5px;line-height:1.6;overflow-y:auto}
.ec-textarea::placeholder{color:var(--dsw-alias-label-tertiary)}
.ec-textarea:disabled{opacity:.6}
.ec-composer-bottom{display:flex;align-items:center;gap:8px;min-width:0}
.ec-composer-hint{flex:1 1 auto;min-width:0;font-size:11px;color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ec-over-limit{color:var(--dsw-alias-state-error-primary);white-space:normal}
.ec-send-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:5px;height:32px;min-width:64px;padding:0 14px;flex:none;border:1px solid transparent;border-radius:9px;background:var(--ec-gemini-accent);color:var(--dsw-alias-bg-base);font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.ec-send-btn:hover{filter:brightness(1.06)}
.ec-send-btn:disabled{opacity:.42;cursor:default;filter:none}
.ec-stop-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;min-width:64px;padding:0 13px;flex:none;border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 45%,transparent);border-radius:9px;background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);color:var(--dsw-alias-state-error-primary);font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.ec-stop-btn:disabled{opacity:.5;cursor:default}
.ec-stop-square{display:inline-block;width:9px;height:9px;border-radius:2px;background:currentColor}
.ec-composer-error{width:100%;max-width:820px;margin:6px auto 0;display:flex;align-items:flex-start;justify-content:space-between;gap:8px;font-size:12px;color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere}
.ec-composer-error .ec-icon-btn{width:22px;height:22px;font-size:11px;color:inherit}
/* v9/v12 native-aligned composer (Gemini / group / intranet): mirrors DSH InputBar geometry, hairline stroke, caret, scrollbar-gutter alignment & expanded voice bar. */
.ec-native-composer{display:flex;flex-direction:column;align-items:center;gap:0;padding:0 calc(8px + var(--dsh-scrollbar-width,8px) + 2px) 4px 8px;border-top:0;background:var(--dsw-alias-bg-base);box-sizing:border-box}
.ec-native-composer .ec-composer-error{box-sizing:border-box;width:100%;max-width:min(calc(100% - 16px),912px);margin:0 auto 6px}
.ec-native-composer .ec-composer{box-sizing:border-box;width:100%;max-width:min(calc(100% - 16px),912px);margin:0 auto;display:flex;flex-direction:column;gap:12px;padding:8px 0 0;border:0;--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-panel,16px);background:var(--dsw-specific-input-major,var(--dsw-alias-bg-layer-1));box-shadow:var(--dsw-elevation-soft,none);font-size:var(--dsh-content-font-size,14px);line-height:calc(24px + var(--dsh-content-font-delta,0px));--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}
.ec-native-composer .ec-composer:focus-within{border-color:transparent}
.ec-native-card{box-sizing:border-box}
.ec-native-composer .ec-native-input{display:block;box-sizing:border-box;flex:none;width:calc(100% - 4px);min-height:36px;max-height:336px;padding:4px 8px 0 14px;margin:0 4px 0 0;border:0;border-radius:0;outline:0;resize:none;background:transparent;color:var(--dsw-alias-label-primary);caret-color:var(--dsw-alias-state-business-primary);font:inherit;font-size:var(--dsh-content-font-size,14px);line-height:inherit;overflow-y:auto}
.ec-native-composer .ec-native-input::placeholder{color:var(--dsw-alias-label-caption)}
.ec-native-composer .ec-native-input:disabled{opacity:.6}
/* v11/v12: suppress big focus outline on mouse click in native-like composers
   while keeping keyboard :focus-visible indication on the model select. */
.ec-native-composer .ec-native-input:focus,.ec-native-composer .ec-native-input:focus-visible{outline:0!important;box-shadow:none!important}
.ec-native-composer .ec-native-model-select:focus:not(:focus-visible){outline:0!important;box-shadow:none!important}
.ec-native-composer .ec-composer:focus-within{outline:0!important;border-color:transparent!important;box-shadow:var(--dsw-elevation-soft,none)!important}
.ec-native-composer .ec-native-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;min-width:0;padding:4px 8px 8px;box-sizing:border-box}
.ec-native-composer .ec-native-row--voice .ec-composer-tools,.ec-native-composer .ec-native-row--voice .ec-composer-hint,.ec-native-composer .ec-native-row--voice .ec-native-model{display:none}
.ec-native-composer .ec-native-row--voice .ec-native-trailing{flex:1 1 auto;margin-left:0;width:100%}
.ec-native-composer .ec-composer-tools{display:flex;align-items:center;gap:12px;min-width:0;flex:1 1 auto}
.ec-native-composer .ec-composer-hint{flex:0 1 auto;min-width:0;font-size:12px;color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left}
.ec-native-trailing{display:flex;align-items:center;gap:12px;flex:none;margin-left:auto;min-width:0}
.ec-native-model{position:relative;display:inline-flex;align-items:center;min-width:0;height:28px;border-radius:var(--dsw-radius-sm,8px);color:var(--dsw-alias-label-secondary)}
@media (hover:hover){.ec-native-model:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.ec-native-model-select{appearance:none;-webkit-appearance:none;height:28px;max-width:320px;min-width:0;padding:0 20px 0 8px;border:0;border-radius:var(--dsw-radius-sm,8px);outline:none;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;line-height:20px;font-weight:400;cursor:pointer;text-overflow:ellipsis}
.ec-native-model-select:disabled{color:var(--dsw-alias-label-dimmed);cursor:default}
.ec-native-model-chevron{position:absolute;right:4px;top:50%;transform:translateY(-50%);display:inline-flex;pointer-events:none;color:var(--dsw-alias-label-caption)}
.ec-native-primary{appearance:none;display:inline-flex;align-items:center;justify-content:center;flex:none;width:32px;height:32px;min-width:32px;padding:0;border:0;border-radius:999px;background:var(--dsw-alias-button-info-fill);color:var(--dsw-alias-label-on-color);font:inherit;cursor:pointer;transition:background-color 100ms ease}
@media (hover:hover){.ec-native-primary:hover:not(:disabled){background:var(--dsw-alias-button-info-hover)}}
.ec-native-primary:disabled{opacity:.4;cursor:default}
.ec-native-composer .ec-stop-btn.ec-native-primary{background:var(--dsw-alias-button-info-fill);border:0;color:var(--dsw-alias-label-on-color)}
.ec-native-composer-dock{display:flex;align-items:center;justify-content:center;gap:12px;max-width:100%;padding-top:4px;min-height:calc(22px + var(--dsh-content-font-delta-secondary,0px));box-sizing:content-box}
.ec-native-stat{display:inline-flex;align-items:center;gap:6px;min-height:20px;padding:1px 8px;border-radius:var(--dsw-radius-sm,8px);font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px));font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.ec-native-stat-sep{color:var(--dsw-alias-label-dimmed);margin:0 6px}
.ec-stat-anchor{position:relative;display:inline-flex;min-width:0;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px))}
.ec-stat-pill{appearance:none;display:inline-flex;align-items:center;gap:6px;box-sizing:border-box;max-width:100%;padding:1px 8px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-variant-numeric:tabular-nums;line-height:inherit;white-space:nowrap}
.ec-stat-pill svg{width:14px;height:14px;flex:none}
button.ec-stat-pill{cursor:pointer}
button.ec-stat-pill[aria-expanded="true"]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}
@media (hover:hover){button.ec-stat-pill:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}}
.ec-stat-label{min-width:0;overflow:hidden;text-overflow:ellipsis}
.ec-stat-sep{color:var(--dsw-alias-label-dimmed);margin:0 6px}
.ec-stat-dialog{position:absolute;bottom:calc(100% + 8px);left:50%;transform:translateX(-50%);z-index:1100;box-sizing:border-box;width:max-content;min-width:min(300px,calc(100vw - 24px));max-width:min(440px,calc(100vw - 24px));padding:16px;border:0;border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));backdrop-filter:var(--dsw-menu-backdrop-filter,none);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent,var(--dsw-elevation-soft,none));font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);cursor:default;text-align:left}
.ec-stat-dialog-title{display:flex;justify-content:space-between;gap:16px;margin-bottom:8px;color:var(--dsw-alias-label-primary);font-weight:500}
.ec-stat-dialog-label{display:inline-flex;align-items:center;gap:6px;min-width:0}
.ec-stat-dialog-label svg{width:14px;height:14px;flex:none}
.ec-stat-dialog-val{font-variant-numeric:tabular-nums}
.ec-stat-dialog-rule{margin-bottom:10px;border-top:.5px solid var(--dsw-alias-border-l2)}
.ec-stat-dialog-dl{display:grid;grid-template-columns:minmax(76px,auto) minmax(0,1fr);gap:6px 16px;margin:0;color:var(--dsw-alias-label-tertiary)}
.ec-stat-dialog-dl dt,.ec-stat-dialog-dl dd{min-width:0;margin:0}
.ec-stat-dialog-dl dd{color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;text-align:right}
.ec-composer-mic{appearance:none;display:inline-flex;align-items:center;justify-content:center;flex:none;width:28px;height:28px;padding:0;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}
@media (hover:hover){.ec-composer-mic:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}
.ec-composer-mic:disabled{opacity:.5;cursor:default}
.ec-voice-bar{display:flex;align-items:center;gap:10px;flex:1 1 auto;min-width:0;min-height:34px;color:var(--dsw-alias-label-secondary);font-size:12px}
.ec-voice-status{flex:1 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ec-voice-wave{display:flex;align-items:center;flex:1 1 auto;min-width:48px;height:24px;color:var(--dsw-alias-label-secondary);overflow:hidden}
.ec-voice-wave-svg{display:block;width:100%;height:24px;color:var(--dsw-alias-label-secondary)}
.ec-voice-wave-bar{display:block;flex:1 1 0;min-width:2px;max-width:4px;border-radius:999px;background:currentColor;opacity:.72}
.ec-voice-round{appearance:none;display:inline-flex;align-items:center;justify-content:center;flex:none;width:32px;height:32px;padding:0;border:0;border-radius:50%;background:var(--dsw-specific-selector,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-label-primary);font:inherit;cursor:pointer}
.ec-voice-round:hover{background:var(--dsw-alias-interactive-bg-hover-solid)}
.ec-voice-stop{background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-on-color)}
.ec-voice-square{display:inline-block;width:9px;height:9px;border-radius:2px;background:var(--dsw-alias-state-error-primary)}
.ec-voice-retry{appearance:none;flex:none;border:0;background:transparent;color:var(--dsw-alias-link);font:inherit;font-size:12px;cursor:pointer;padding:2px 6px}
.ec-native-composer .ec-group-model-select{max-width:260px}
.ec-group-model-seat{max-width:260px}
@container ec (max-width: 599px){.ec-native-composer{padding:0 8px 4px}.ec-native-composer .ec-composer{max-width:100%}.ec-native-trailing{gap:8px}.ec-native-model-select{max-width:180px}}
.ec-ds{flex:1 1 auto;min-height:0;overflow-y:auto;padding:24px 16px;display:flex;flex-direction:column;align-items:center;gap:12px;scrollbar-width:thin}
.ec-ds-card{width:100%;max-width:680px;display:flex;flex-direction:column;gap:14px;padding:20px;border:1px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-bg-layer-1)}
.ec-ds-head{display:flex;align-items:center;gap:14px;flex-wrap:wrap;min-width:0}
.ec-ds-name{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.ec-ds-name-text{font-size:18px;font-weight:700}
.ec-ds-title{margin:0;font-size:15px;font-weight:600;overflow-wrap:anywhere;min-width:0}
.ec-ds-rows{display:flex;flex-direction:column;gap:8px;padding-top:12px;border-top:1px solid var(--dsw-alias-border-l1)}
.ec-ds-row{display:flex;gap:10px;min-width:0;font-size:12.5px}
.ec-ds-k{flex:none;width:76px;color:var(--dsw-alias-label-secondary)}
.ec-ds-v{flex:1 1 auto;min-width:0;overflow-wrap:anywhere;color:var(--dsw-alias-label-primary)}
.ec-ds-v--mono{font-family:ui-monospace,SFMono-Regular,Consolas,"Cascadia Mono",monospace;font-size:12px}
.ec-ds-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ec-ds-note{font-size:12px;color:var(--dsw-alias-label-secondary);max-width:680px;text-align:center}
.ec-dsv2{flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column;position:relative}
.ec-dsv2-bar{flex:none;display:flex;align-items:center;gap:10px;padding:10px 16px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);min-width:0;flex-wrap:wrap}
.ec-dsv2-id{display:flex;align-items:center;gap:8px;min-width:0}
.ec-dsv2-name{font-weight:700;font-size:14px;color:var(--dsw-alias-label-primary)}
.ec-dsv2-meta{display:flex;flex-direction:column;min-width:0;gap:1px}
.ec-dsv2-title{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:420px}
.ec-dsv2-path{font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:420px}
.ec-dsv2-state{font-size:11px;font-weight:600;padding:1px 8px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);white-space:nowrap}
.ec-dsv2-actions{margin-left:auto;display:flex;align-items:center;gap:6px;flex:none}
.ec-native-host{flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden;position:relative;background:var(--dsw-alias-bg-base)}
.ec-native-wrap{position:relative;flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.ec-native-surface{flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden}
/* v12: restore DSH native InputBar inside DeepSeek private workspace so
   attachments, slash commands, Plan/Permission chips, native ModelSelect,
   native VoiceInput and native token/context docks work natively. */
.ec-native-wrap>.ec-deepseek-composer{flex:none}
.ec-deepseek-model{max-width:260px}
.ec-deepseek-model-select{max-width:260px}
.ec-native-status,.ec-native-empty{padding:20px;font-size:13px;color:var(--dsw-alias-label-secondary)}
.ec-dsv2-fallback{flex:1 1 auto;min-height:0;overflow:auto;display:flex;flex-direction:column}
.ec-workspace-shell{flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column;position:relative}
.ec-shell-bar{flex:none}
.ec-ws-shell-body{flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column}
.ec-chat-cwd{min-width:0;max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:ui-monospace,SFMono-Regular,Consolas,"Cascadia Mono",monospace;font-size:10.5px;color:var(--dsw-alias-label-tertiary)}
.ec-handoff-note{display:flex;align-items:flex-start;gap:7px;flex:none;padding:6px 16px;border-bottom:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);font-size:12px;line-height:1.5;overflow-wrap:anywhere}
.ec-handoff-icon{flex:none;color:var(--dsw-alias-brand-primary);font-size:12px;line-height:1.5}
.ec-handoff-row{display:flex;justify-content:flex-start;padding-top:2px;min-width:0}
.ec-handoff-btn{appearance:none;display:inline-flex;align-items:center;gap:5px;max-width:100%;padding:3px 9px;border:1px dashed color-mix(in srgb,var(--ec-gemini-accent) 42%,var(--dsw-alias-border-l1));border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;line-height:1.4;text-align:left;cursor:pointer}
.ec-handoff-btn:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2)}
.ec-error-fallback{flex:1 1 auto;min-height:0;height:100%;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;background:var(--dsw-alias-bg-base)}
.ec-page-fallback{max-width:460px;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;padding:24px;border:1px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary)}
.ec-ws-fallback{flex:1 1 auto;min-height:0;min-width:0;display:flex;flex-direction:column;overflow:auto}
.ec-sessions-head{display:flex;align-items:center;justify-content:flex-start;flex-wrap:wrap;gap:4px 6px;min-height:40px;height:auto;padding:5px 8px 5px 12px;flex:none;min-width:0}
.ec-sessions-head .ec-icon-btn{margin-left:auto}
.ec-view-switch{display:inline-flex;align-items:center;gap:1px;padding:1px;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;background:var(--dsw-alias-bg-layer-2);flex:none}
.ec-view-btn{appearance:none;border:0;background:transparent;padding:1px 5px;border-radius:5px;color:var(--dsw-alias-label-secondary);font:inherit;font-size:10.5px;line-height:18px;cursor:pointer;white-space:nowrap}
.ec-view-btn:hover{color:var(--dsw-alias-label-primary)}
.ec-view-btn--active{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-weight:600;box-shadow:0 1px 2px color-mix(in srgb,var(--dsw-alias-label-primary) 15%,transparent)}
.ec-ws-group{display:flex;flex-direction:column;min-width:0}
.ec-ws-group--nested{margin-left:10px;padding-left:6px;border-left:1px solid var(--dsw-alias-border-l1)}
.ec-ws-group-head{display:flex;align-items:center;gap:5px;min-width:0;min-height:26px;padding:3px 4px;border-radius:7px;color:var(--dsw-alias-label-secondary);font-size:11.5px;font-weight:600}
.ec-ws-new{margin-left:auto;padding:0 5px;border:0;background:transparent;color:inherit;cursor:pointer;font-size:16px;border-radius:4px}
.ec-ws-new:hover{background:var(--dsw-alias-interactive-bg-hover)}
.ec-ws-group-head:hover{background:var(--dsw-alias-interactive-bg-hover)}
.ec-ws-toggle{appearance:none;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;flex:none;padding:0;border:0;border-radius:5px;background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:10px;line-height:1;cursor:pointer}
.ec-ws-toggle:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.ec-ws-toggle--static{cursor:default;opacity:.7}
.ec-ws-toggle--static:hover{background:transparent;color:var(--dsw-alias-label-tertiary)}
.ec-folder-icon{flex:none;color:var(--dsw-alias-label-secondary)}
.ec-ws-group-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-primary);font-weight:600}
.ec-ws-count{flex:none;padding:0 4px;border-radius:5px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-tertiary);font-size:10.5px;font-weight:600;line-height:16px}
.ec-ws-run{flex:none;display:inline-flex;align-items:center;color:var(--ec-gemini-accent)}
.ec-ws-group-body{display:flex;flex-direction:column;min-width:0}
.ec-ws-rows{display:flex;flex-direction:column;min-width:0}
.ec-ws-group--ungrouped{margin-top:4px;padding-top:3px;border-top:1px solid var(--dsw-alias-border-l1)}
.ec-ws-group--ungrouped .ec-ws-group-title{color:var(--dsw-alias-label-secondary);font-weight:600}
.ec-ds-workspace-empty{flex:1 1 auto;min-height:0;overflow:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:28px 16px;text-align:center}
.ec-ds-empty{width:100%;max-width:680px;display:flex;flex-direction:column;align-items:center;gap:10px;padding:40px 20px;border:1px dashed var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-bg-layer-1);text-align:center}
.ec-drawer-layer{position:absolute;inset:0;z-index:60;display:flex;justify-content:flex-end}
.ec-drawer-mask{position:absolute;inset:0;background:color-mix(in srgb,var(--dsw-alias-label-primary) 18%,transparent)}
.ec-drawer{position:relative;display:flex;flex-direction:column;width:min(460px,100%);max-width:100%;height:100%;min-height:0;border-left:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);box-shadow:-12px 0 32px color-mix(in srgb,var(--dsw-alias-label-primary) 14%,transparent);animation:ec-slide-in .18s ease-out}
.ec-drawer-head{display:flex;align-items:center;gap:8px;flex:none;padding:12px 14px;border-bottom:1px solid var(--dsw-alias-border-l1);min-width:0}
.ec-drawer-headcol{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px}
.ec-drawer-title{font-size:14px;font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ec-drawer-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:12px 14px 28px;display:flex;flex-direction:column;gap:18px;scrollbar-width:thin}
.ec-drawer-sec{display:flex;flex-direction:column;gap:8px;min-width:0}
.ec-drawer-sec-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap;min-width:0}
.ec-drawer-sec-title{font-size:12px;font-weight:700;letter-spacing:.02em;color:var(--dsw-alias-label-secondary)}
.ec-proc-summary{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.ec-proc-turn{display:flex;flex-direction:column;gap:8px;min-width:0;padding:10px 10px 11px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-base)}
.ec-proc-turn-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;font-size:11px;color:var(--dsw-alias-label-secondary)}
.ec-proc-turn-no{font-weight:700;color:var(--dsw-alias-label-primary)}
.ec-jobs{display:flex;flex-direction:column;gap:8px;min-width:0}
.ec-jobs-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap;min-width:0}
.ec-jobs-title{font-size:12px;font-weight:700;letter-spacing:.02em;color:var(--dsw-alias-label-secondary)}
.ec-related-badge{display:inline-block;margin-bottom:4px;padding:0 5px;border:1px solid color-mix(in srgb,var(--ec-gemini-accent) 38%,var(--dsw-alias-border-l1));border-radius:4px;font-size:10px;font-weight:600;line-height:16px;color:var(--ec-gemini-accent)}
.ec-job-stack{display:flex;flex-direction:column;gap:8px;min-width:0}
.ec-job-other{min-width:0}
.ec-job-other>summary{cursor:pointer;font-size:12px;color:var(--dsw-alias-label-secondary);padding:4px 0;user-select:none;outline-offset:2px}
.ec-job-other>summary:hover{color:var(--dsw-alias-label-primary)}
.ec-job-other[open]>summary{margin-bottom:6px}
@container ec (max-width: 879px){.ec-inline-sessions{display:none}.ec-rail{width:56px}}
@container ec (max-width: 599px){.ec-rail{display:none}.ec-chat-head{padding:8px 10px}.ec-stream{padding:12px 10px 6px}.ec-composer-wrap{padding:6px 10px 10px}.ec-ds{padding:14px 10px}.ec-ds-card{padding:14px}}
.agy-panel{height:100%;min-height:0;overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;padding:12px 14px 20px;display:flex;flex-direction:column;gap:12px;color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.5;background:transparent;scrollbar-width:thin}
.agy-panel *{box-sizing:border-box}
.agy-head{display:flex;flex-direction:column;gap:8px;min-width:0}
.agy-title-row{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap}
.agy-brand{display:inline-flex;align-items:center;gap:6px;font-weight:600;font-size:14px;letter-spacing:.01em}
.agy-brand svg{color:var(--dsw-alias-brand-primary);flex:none}
.agy-spacer{flex:1 1 auto}
.agy-readonly{font-size:11px;color:var(--dsw-alias-label-secondary);border:1px solid var(--dsw-alias-border-l1);border-radius:999px;padding:0 7px;line-height:18px;white-space:nowrap}
.agy-chip{font-family:ui-monospace,SFMono-Regular,Consolas,"Cascadia Mono",monospace;font-size:11px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:6px;padding:1px 6px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.agy-btn{appearance:none;font:inherit;font-size:12px;line-height:1.2;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:7px;padding:4px 9px;cursor:pointer;display:inline-flex;align-items:center;gap:5px;max-width:100%}
.agy-btn:hover{background:var(--dsw-alias-bg-layer-2)}
.agy-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.agy-btn.agy-icon{padding:4px 7px;font-size:13px;line-height:1}
.agy-btn:disabled{opacity:.5;cursor:default}
.agy-statusbar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;font-size:12px;color:var(--dsw-alias-label-secondary);min-width:0}
.agy-pill{display:inline-flex;align-items:center;gap:5px;border-radius:999px;padding:1px 8px 1px 7px;font-size:12px;font-weight:600;line-height:20px;border:1px solid transparent;white-space:nowrap}
.agy-pill-running{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 30%,transparent)}
.agy-pill-completed{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 14%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 30%,transparent)}
.agy-pill-failed{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 14%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 30%,transparent)}
.agy-pill-cancelled{color:var(--dsw-alias-state-idle-primary);background:color-mix(in srgb,var(--dsw-alias-state-idle-primary) 16%,transparent);border-color:var(--dsw-alias-border-l1)}
.agy-pill-idle{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l1)}
.agy-dot{width:7px;height:7px;border-radius:50%;background:currentColor;flex:none;display:inline-block}
.agy-spinner{width:10px;height:10px;border-radius:50%;border:1.8px solid currentColor;border-right-color:transparent;animation:agy-panel-spin .8s linear infinite;display:inline-block;flex:none}
@keyframes agy-panel-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion: reduce){.agy-spinner{animation-duration:2.4s}}
.agy-muted{font-size:12px;color:var(--dsw-alias-label-secondary)}
.agy-alert{padding:7px 9px;border-radius:7px;border:1px solid var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary);font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere;display:flex;align-items:flex-start;gap:8px;flex-direction:column;min-width:0}
.agy-alert .agy-btn{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l1)}
.agy-turn-row{display:flex;align-items:center;gap:8px;min-width:0}
.agy-turn-row>.agy-muted{white-space:nowrap;flex:none}
.agy-select{flex:1 1 auto;min-width:0;max-width:100%;font:inherit;font-size:12px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:7px;padding:4px 6px;cursor:pointer}
.agy-select:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.agy-section{display:flex;flex-direction:column;gap:8px;min-width:0}
.agy-section-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap;min-width:0}
.agy-section-title{font-size:12px;font-weight:700;letter-spacing:.02em;color:var(--dsw-alias-label-secondary)}
.agy-timeline{display:flex;flex-direction:column;gap:8px;min-width:0}
.agy-msg{display:flex;flex-direction:column;gap:4px;min-width:0}
.agy-msg-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11px;color:var(--dsw-alias-label-secondary)}
.agy-who{font-weight:700;letter-spacing:.02em;color:var(--dsw-alias-label-secondary)}
.agy-who-agy{color:var(--dsw-alias-brand-primary)}
.agy-msg-user{background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:9px;padding:8px 10px}
.agy-msg-assistant{padding:0 2px}
.agy-text{white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;margin:0;font:inherit;min-width:0}
.agy-mini-badge{font-size:10px;font-weight:600;padding:0 5px;border-radius:4px;line-height:16px;color:var(--dsw-alias-state-success-primary);border:1px solid color-mix(in srgb,var(--dsw-alias-state-success-primary) 35%,transparent)}
.agy-streaming{display:inline-flex;align-items:center;gap:5px;color:var(--dsw-alias-brand-primary)}
.agy-tool{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);border-radius:9px;padding:7px 9px;display:flex;flex-direction:column;gap:6px;min-width:0}
.agy-tool-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.agy-tool-badge{font-size:10px;font-weight:600;color:var(--dsw-alias-label-secondary);border:1px solid var(--dsw-alias-border-l2);border-radius:4px;padding:0 4px;line-height:16px}
.agy-tool-name{font-family:ui-monospace,SFMono-Regular,Consolas,"Cascadia Mono",monospace;font-size:12px;font-weight:600;overflow-wrap:anywhere;min-width:0}
.agy-tool-state{margin-left:auto;font-size:11px;color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
.agy-tool-state-running{color:var(--dsw-alias-brand-primary)}
.agy-tool-state-done{color:var(--dsw-alias-state-success-primary)}
.agy-tool-state-error{color:var(--dsw-alias-state-error-primary)}
.agy-code{font-family:ui-monospace,SFMono-Regular,Consolas,"Cascadia Mono",monospace;font-size:11.5px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);border-radius:6px;padding:6px 7px;margin:0;max-height:260px;overflow:auto;color:var(--dsw-alias-label-primary)}
.agy-k{font-size:11px;color:var(--dsw-alias-label-secondary);margin-bottom:2px}
.agy-details{min-width:0}
.agy-details>summary{cursor:pointer;font-size:12px;color:var(--dsw-alias-label-secondary);user-select:none;outline-offset:2px}
.agy-details>summary:hover{color:var(--dsw-alias-label-primary)}
.agy-link{appearance:none;background:transparent;border:none;padding:0;font:inherit;font-size:12px;color:var(--dsw-alias-brand-primary);cursor:pointer;text-align:left;overflow-wrap:anywhere;text-decoration:underline;text-underline-offset:2px}
.agy-link:hover{text-decoration-thickness:2px}
.agy-link:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;border-radius:3px}
.agy-error-item{border-left:3px solid var(--dsw-alias-state-error-primary);padding:2px 0 2px 8px;color:var(--dsw-alias-state-error-primary);display:flex;flex-direction:column;gap:2px;font-size:12px;overflow-wrap:anywhere;min-width:0}
.agy-empty{border:1px dashed var(--dsw-alias-border-l1);border-radius:9px;padding:14px 12px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:12px;display:flex;flex-direction:column;gap:4px}
.agy-empty-title{font-weight:600;color:var(--dsw-alias-label-primary);font-size:13px}
.agy-job{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);border-radius:10px;padding:9px 10px;display:flex;flex-direction:column;gap:6px;min-width:0}
.agy-job-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.agy-job-id{font-family:ui-monospace,SFMono-Regular,Consolas,"Cascadia Mono",monospace;font-size:11.5px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.agy-job-time{margin-left:auto;font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.agy-job-task{font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere;max-height:120px;overflow:auto;min-width:0}
.agy-job-sub{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:11px;color:var(--dsw-alias-label-secondary);min-width:0}
.agy-job-sub span{overflow-wrap:anywhere}
.agy-session{display:flex;flex-direction:column;gap:4px;min-width:0}
.agy-session-id{font-family:ui-monospace,SFMono-Regular,Consolas,"Cascadia Mono",monospace;font-size:11px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);border-radius:6px;padding:4px 6px;overflow-wrap:anywhere;word-break:break-all;user-select:all}
.agy-btn-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.agy-answer{display:flex;flex-direction:column;gap:3px;min-width:0}
.agy-answer-toggle{font-weight:600;text-decoration:none}
.agy-answer-pre{font:inherit;font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;margin:0;padding:6px 8px;border-radius:7px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);max-height:320px;overflow:auto;min-width:0}
.agy-note{font-size:11px;color:var(--dsw-alias-label-secondary)}
.agy-note-error{color:var(--dsw-alias-state-error-primary)}
.agy-footer{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;border-top:1px solid var(--dsw-alias-border-l1);padding-top:8px;margin-top:2px}
.agy-open-btn{appearance:none;height:28px;padding:0 10px;border-radius:8px;cursor:pointer;border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-primary);font-size:12px;line-height:1;white-space:nowrap;display:inline-flex;align-items:center;gap:6px;font-family:inherit}
.agy-open-btn:hover{background:var(--dsw-alias-bg-layer-1)}
.agy-open-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.agy-open-btn svg{color:var(--dsw-alias-brand-primary);flex:none}
.agy-thread-head{display:flex;flex-direction:column;gap:6px;min-width:0}
.agy-thread-id{display:flex;align-items:center;gap:8px;min-width:0}
.agy-thread-name{font-size:14px;font-weight:700}
.agy-thread-sub{font-size:11.5px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.agy-turns{display:flex;flex-direction:column;gap:10px;min-width:0}
.agy-turn-card{display:flex;flex-direction:column;gap:8px;min-width:0;padding:10px 10px 11px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-base)}
.agy-turn-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;font-size:11px;color:var(--dsw-alias-label-secondary)}
.agy-turn-no{font-weight:700;color:var(--dsw-alias-label-primary)}
.agy-thread-empty{display:flex;flex-direction:column;gap:8px;align-items:flex-start;min-width:0}
/* ==== v2.1 出差 DS (remote DSH) ==== */
.ec-avatar-badge{position:absolute;left:-4px;bottom:-4px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;border-radius:50%;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);box-shadow:0 1px 3px color-mix(in srgb,var(--dsw-alias-label-primary) 16%,transparent);pointer-events:none;z-index:2}
.ec-statusdot--ok{background:var(--dsw-alias-state-success-primary)}
.ec-statusdot--offline{background:var(--dsw-alias-state-idle-primary)}
.ec-pill--ok{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 12%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 30%,transparent)}
.ec-pill--offline{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l1)}
.ec-remote{--ec-gemini-accent:var(--dsw-alias-brand-primary)}
.ec-remote-stream-wrap{position:relative;flex:1 1 auto;min-height:0;display:flex;flex-direction:column}
.ec-remote-stream{flex:1 1 auto;min-height:0;margin-right:2px;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;padding:14px 16px 20px;scrollbar-width:thin}
.ec-remote-stream-inner{width:100%;max-width:min(calc(100% - 32px),880px);margin:0 auto;display:flex;flex-direction:column;gap:14px;min-width:0}
.ec-remote-loading{display:flex;align-items:center;justify-content:center;gap:8px;padding:18px 16px;font-size:12.5px;color:var(--dsw-alias-label-secondary);min-width:0}
.ec-remote-empty{display:flex;flex-direction:column;gap:8px;align-items:flex-start;min-width:0;padding:8px 0;font-size:12px;color:var(--dsw-alias-label-secondary)}
.ec-remote-user-row{padding-left:38px}
.ec-remote-user-bubble{color:var(--dsw-alias-label-primary)}
.ec-remote-via-row{margin-bottom:4px}
.ec-remote-user-text{font-size:13px;line-height:1.55;overflow-wrap:anywhere;white-space:pre-wrap;min-width:0}
.ec-remote-assistant{min-width:0;max-width:100%}
.ec-remote-assistant-body{min-width:0;max-width:100%}
.ec-remote-card{display:flex;flex-direction:column;gap:7px;min-width:0;max-width:100%;padding:9px 11px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-base)}
.ec-remote-card-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.ec-remote-card-title{font-size:12px;font-weight:600;color:var(--dsw-alias-label-primary);min-width:0;overflow-wrap:anywhere}
.ec-remote-rawstate{font-size:10.5px;font-weight:500;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}
.ec-remote-meta{font-size:11.5px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.ec-remote-meta-row{display:flex;flex-wrap:wrap;gap:2px 0;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-tertiary);min-width:0;overflow-wrap:anywhere}
.ec-remote-progress{font-size:12.5px;line-height:1.55;color:var(--dsw-alias-label-secondary);white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;min-width:0;max-height:190px;overflow-y:auto;overscroll-behavior:contain}
.ec-remote-result{font-size:13px;line-height:1.6;color:var(--dsw-alias-label-primary);white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;min-width:0}
.ec-remote-fold{display:inline-block;margin-top:3px;font-size:11.5px}
.ec-remote-stop{opacity:.55;cursor:not-allowed;align-self:flex-start}
.ec-remote-error{gap:3px}
.ec-remote-error-state{font-size:11.5px;font-weight:700}
.ec-remote-error-text{font-size:12.5px;line-height:1.55;overflow-wrap:anywhere;word-break:break-word;white-space:pre-wrap}
.ec-remote-wait{font-size:12.5px;line-height:1.55;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;padding:3px 0}
.ec-remote-pending-card{display:flex;flex-direction:column;gap:6px;min-width:0}
.ec-remote-code-card{display:flex;flex-direction:column;gap:5px;min-width:0;padding:8px 10px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 40%,var(--dsw-alias-border-l1));border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,var(--dsw-alias-bg-base))}
.ec-remote-code-card--expired{opacity:.7;border-color:var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.ec-remote-code-label{font-size:11px;color:var(--dsw-alias-label-secondary)}
.ec-remote-code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:20px;font-weight:700;letter-spacing:2.5px;line-height:1.2;color:var(--dsw-alias-label-primary);user-select:all;overflow-wrap:anywhere}
.ec-remote-code-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.ec-remote-code-countdown{font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.ec-remote-code-expired{color:var(--dsw-alias-state-error-primary)}
.ec-remote-copy-relay{padding:3px 9px;font-size:11.5px}
.ec-remote-pending{flex:none;min-width:0;margin:8px 16px 0;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-base);padding:7px 10px;display:flex;flex-direction:column;gap:5px}
.ec-remote-pending--empty{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary)}
.ec-remote-pending--error{background:var(--dsw-alias-bg-layer-1)}
.ec-remote-pending-emptytext{font-size:11.5px}
.ec-remote-pending-head{appearance:none;border:0;background:transparent;padding:0;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;font-weight:700;display:flex;align-items:center;gap:6px;justify-content:space-between;cursor:pointer;min-width:0;text-align:left}
.ec-remote-pending-caret{font-size:10px;color:var(--dsw-alias-label-tertiary);flex:none}
.ec-remote-pending-list{display:flex;flex-direction:column;gap:4px;min-width:0;max-height:200px;overflow-y:auto;overscroll-behavior:contain;padding-right:2px}
.ec-remote-pending-item{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;font-size:11.5px;line-height:1.5}
.ec-remote-chip{display:inline-flex;align-items:center;flex:none;height:18px;padding:0 6px;border:1px solid var(--dsw-alias-border-l2);border-radius:5px;font-size:10.5px;font-weight:600;line-height:1;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1);white-space:nowrap}
.ec-remote-pending-line{flex:1 1 140px;min-width:0;overflow-wrap:anywhere;color:var(--dsw-alias-label-primary)}
.ec-remote-remaining{flex:none;font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.ec-remote-remaining--expired{color:var(--dsw-alias-state-error-primary)}
.ec-remote-pending-hint{display:flex;flex-wrap:wrap;gap:2px 8px;font-size:11px;line-height:1.45;color:var(--dsw-alias-label-secondary);min-width:0}
.ec-remote-pending-extra{color:var(--dsw-alias-state-warn-primary)}
.ec-remote-marker{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:center;text-align:center;font-size:11.5px;font-weight:600;color:var(--dsw-alias-brand-primary);padding:8px 10px;border-top:1px dashed color-mix(in srgb,var(--dsw-alias-brand-primary) 45%,var(--dsw-alias-border-l1));border-bottom:1px dashed color-mix(in srgb,var(--dsw-alias-brand-primary) 45%,var(--dsw-alias-border-l1));min-width:0}
.ec-remote-composer{min-width:0}
.ec-remote-composer-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:space-between;width:100%;max-width:min(calc(100% - 16px),912px);margin:0 auto 6px;min-width:0}
.ec-remote-workspace-label{font-size:11.5px;color:var(--dsw-alias-label-secondary);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ec-remote-approval{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;color:var(--dsw-alias-label-secondary);cursor:pointer;user-select:none;white-space:nowrap}
.ec-remote-approval input{accent-color:var(--dsw-alias-brand-primary);margin:0;flex:none}
.ec-remote-hint-warn{color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere}
.ec-remote-records-drawer{width:min(520px,100%)}
.ec-remote-drawer-close{flex:none;margin-left:auto}
.ec-remote-records-list{display:flex;flex-direction:column;gap:8px;min-width:0}
.ec-remote-record{display:flex;flex-direction:column;gap:6px;min-width:0;padding:9px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-base)}
.ec-remote-record-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.ec-remote-record-title{font-size:12.5px;font-weight:700;line-height:1.45;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere;white-space:pre-wrap}
.ec-remote-record-text{font-size:12.5px;line-height:1.55;color:var(--dsw-alias-label-primary);white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;min-width:0}
.ec-remote-record-meta{display:flex;flex-wrap:wrap;gap:2px 0;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-tertiary);min-width:0}
/* ==== v3 G2 group chat (DeepSeek + Gemini models only) ==== */
.ec-group-glyph{display:block;flex:none}
.ec-rail-sep{flex:none;width:26px;height:1px;background:var(--dsw-alias-border-l1);margin:3px 0}
.ec-emp--group,.ec-mstrip-item--group{--ec-emp-accent:var(--dsw-alias-brand-primary);--ec-gemini-accent:var(--dsw-alias-brand-primary)}
.ec-group-avatar{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:none;border-radius:50%;box-sizing:border-box;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-brand-primary);border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 26%,var(--dsw-alias-border-l1))}
.ec-group-avatar--rail{width:40px;height:40px}
.ec-group-avatar--strip{width:30px;height:30px}
.ec-group-avatar--room{width:34px;height:34px;border-radius:10px}
.ec-group-run-dot{position:absolute;right:-2px;bottom:-2px;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-brand-primary)}
.ec-group{--ec-gemini-accent:var(--dsw-alias-brand-primary)}
.ec-ws--group{min-width:0}
.ec-ws--room{min-width:0}
.ec-room-bar{flex:none;display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-height:38px;box-sizing:border-box;padding:6px 16px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.ec-web-box{padding:14px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-base);white-space:pre-wrap;overflow-wrap:anywhere;display:grid;gap:9px;min-width:0}
.ec-web-modal{position:fixed;inset:0;z-index:1000;background:var(--dsw-alias-bg-layer-2);display:grid;place-items:center}
.ec-web-modal .ec-web-box{width:min(410px,85vw);max-height:80vh;overflow:auto}
.ec-web-box textarea{resize:vertical;min-height:130px;font:inherit;color:inherit;background:transparent}
.ec-room-modes{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.ec-room-mode{appearance:none;display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:1.2;cursor:pointer;white-space:nowrap}
.ec-room-mode:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2)}
.ec-room-mode--active{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 38%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent);font-weight:600}
.ec-room-mode--group.ec-room-mode--active{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent)}
.ec-room-mem-btn{flex:none;height:26px;padding:0 9px;margin-left:auto;font-size:12px;white-space:nowrap}
@container ec (max-width: 599px){.ec-room-bar{padding:6px 10px}.ec-room-mode{height:24px;padding:0 8px;font-size:11.5px}}
.ec-group-pane{min-width:0}
.ec-group-pane .ec-group-new-btn{flex:none;height:24px;padding:0 8px;font-size:11px;white-space:nowrap}
.ec-group-pane-state{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:22px 12px;font-size:12px;color:var(--dsw-alias-label-secondary);text-align:center}
.ec-group-pane-empty{gap:6px}
.ec-group-row{appearance:none;width:100%;display:flex;flex-direction:column;gap:4px;align-items:stretch;text-align:left;padding:8px 9px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;cursor:pointer;min-width:0;box-sizing:border-box}
.ec-group-row:hover{background:var(--dsw-alias-bg-layer-1)}
.ec-group-row--active{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 28%,transparent)}
.ec-group-row-top{display:flex;align-items:center;gap:6px;min-width:0}
.ec-group-row-name{flex:1 1 auto;min-width:0;font-size:12.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ec-group-row-time{flex:none;font-size:10.5px;color:var(--dsw-alias-label-tertiary)}
.ec-group-row-meta{display:flex;align-items:center;gap:6px;min-width:0}
.ec-group-row-avs{display:inline-flex;gap:2px;flex:none}
.ec-group-row-av{display:inline-flex}
.ec-group-row-preview{flex:1 1 auto;min-width:0;font-size:11.5px;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ec-group-row-run{display:inline-flex;align-items:center;gap:4px;font-size:10.5px;color:var(--dsw-alias-brand-primary)}
.ec-group-modal-layer{align-items:center;justify-content:center}
.ec-group-modal{position:relative;z-index:1;width:min(420px,calc(100% - 32px));background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:12px;box-shadow:0 12px 36px color-mix(in srgb,var(--dsw-alias-label-primary) 18%,transparent);display:flex;flex-direction:column;min-width:0;max-height:90%;overflow:hidden}
.ec-group-modal-body{padding:12px 14px 14px;display:flex;flex-direction:column;gap:8px;min-width:0}
.ec-group-form-label{font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.ec-group-input,.ec-group-select{width:100%;box-sizing:border-box;min-width:0;height:30px;padding:4px 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:7px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px}
.ec-group-select{height:32px}
.ec-group-modal-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:2px}
.ec-group-member-run{display:flex;flex-direction:column;gap:5px;padding:7px 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base);min-width:0}
.ec-group-member-run-head{display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0}
.ec-group-member-run-name{font-size:12px;font-weight:700;color:var(--dsw-alias-label-primary)}
.ec-group-role{font-size:11px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.ec-group-tag{display:inline-flex;align-items:center;height:18px;padding:0 6px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;font-size:10.5px;line-height:1;font-weight:600;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1);white-space:nowrap;flex:none}
.ec-group-tag--intranet{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 35%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent)}
.ec-group-tag--integration{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 30%,var(--dsw-alias-border-l2))}
.ec-group-tag--auto{color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 30%,var(--dsw-alias-border-l2))}
.ec-group-tag--pinned{color:var(--dsw-alias-state-success-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 30%,var(--dsw-alias-border-l2))}
.ec-group-note{display:flex;align-items:center;gap:4px;flex-wrap:wrap;font-size:11.5px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.ec-group-claim-error{color:var(--dsw-alias-state-warn-primary)}
.ec-group-needs{display:flex;flex-direction:column;gap:6px;align-items:flex-start;font-size:12px;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.ec-group-open-hub{align-self:flex-start}
.ec-group-member-error-title{font-size:11.5px;font-weight:700}
.ec-group-cancel-note{font-size:11.5px;color:var(--dsw-alias-label-secondary);padding-left:8px;border-left:3px solid var(--dsw-alias-border-l2);overflow-wrap:anywhere;white-space:pre-wrap}
.ec-group-msg-text{font-size:13px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;min-width:0;color:var(--dsw-alias-label-primary)}
.ec-group-run-card{display:flex;flex-direction:column;gap:7px;min-width:0;padding:9px 10px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-base)}
.ec-group-run-card--terminal{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 30%,var(--dsw-alias-border-l1))}
.ec-group-run-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.ec-group-run-title{font-size:12px;font-weight:700;color:var(--dsw-alias-label-primary)}
.ec-group-run-refresh{margin-left:auto;font-size:11px}
.ec-group-run-cancel{font-size:11px;color:var(--dsw-alias-state-error-primary)}
.ec-group-route-reason{font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.ec-group-run-members{display:flex;flex-direction:column;gap:6px;min-width:0}
.ec-group-synth{display:flex;flex-direction:column;gap:5px;min-width:0;padding-top:6px;border-top:1px dashed var(--dsw-alias-border-l1)}
.ec-group-synth-head{display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0}
.ec-group-integrate-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.ec-group-integrate-btn{height:26px;padding:0 10px;font-size:11.5px}
.ec-group-integrate-error{font-size:11px;line-height:1.45;color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere}
.ec-group-synth-name{font-size:12px;font-weight:700;color:var(--dsw-alias-label-primary)}
.ec-group-injected{display:flex;flex-direction:column;gap:4px;min-width:0}
.ec-group-injected-btn{align-self:flex-start;font-size:11.5px}
.ec-group-injected-list{display:flex;flex-direction:column;gap:3px;min-width:0;padding:5px 7px;border:1px dashed var(--dsw-alias-border-l1);border-radius:7px;background:var(--dsw-alias-bg-layer-1)}
.ec-group-injected-item{display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0;font-size:11.5px}
.ec-group-injected-title{min-width:0;overflow-wrap:anywhere;color:var(--dsw-alias-label-primary)}
.ec-group-msg-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:1px}
.ec-group-msg-action{font-size:11px}
.ec-group-sys{align-self:center;max-width:90%;padding:2px 8px;border-radius:7px;background:var(--dsw-alias-bg-layer-1);font-size:11.5px;color:var(--dsw-alias-label-secondary);text-align:center;overflow-wrap:anywhere;white-space:pre-wrap}
.ec-group-user-row{padding-left:38px}
.ec-group-user-col{display:flex;flex-direction:column;align-items:flex-end;gap:4px;min-width:0;max-width:min(82%,600px)}
.ec-group-user-bubble{max-width:100%;min-width:0}
.ec-group-assistant{gap:10px}
.ec-group-msg-col{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:4px}
.ec-group-msg-head{display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0}
.ec-group-msg-name{font-size:12px;font-weight:700;color:var(--dsw-alias-label-primary)}
.ec-group-msg-card{padding:8px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-base);min-width:0}
.ec-group-chip{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 5px 0 8px;border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 30%,var(--dsw-alias-border-l2));border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,transparent);color:var(--dsw-alias-label-primary);font-size:11.5px;white-space:nowrap;box-sizing:border-box}
.ec-group-chip--intranet{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 45%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent)}
.ec-group-chip-name{overflow:hidden;text-overflow:ellipsis}
.ec-group-chip-x{appearance:none;border:0;background:transparent;padding:0 2px;color:var(--dsw-alias-label-secondary);cursor:pointer;font:inherit;line-height:1;font-size:13px}
.ec-group-ds-toggle{appearance:none;border:0;border-left:1px solid var(--dsw-alias-border-l2);background:transparent;padding:0 3px 0 5px;margin-left:1px;color:var(--dsw-alias-label-secondary);cursor:pointer;font:inherit;font-size:10.5px;line-height:1}
.ec-group-ds-toggle--intranet{color:var(--dsw-alias-state-warn-primary);font-weight:700}
.ec-group-chip-add{appearance:none;height:24px;padding:0 8px;border:1px dashed var(--dsw-alias-border-l2);border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;font:inherit;font-size:11px;box-sizing:border-box}
.ec-group-composer{min-width:0}
.ec-group-composer .ec-composer{position:relative}
.ec-group-mention-menu{position:absolute;left:8px;bottom:calc(100% + 6px);z-index:40;display:flex;flex-direction:column;gap:2px;min-width:220px;max-width:min(360px,calc(100% - 16px));max-height:220px;overflow:auto;padding:4px;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-1);box-shadow:var(--dsw-elevation-soft,none)}
.ec-group-mention-item{appearance:none;display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-width:0;box-sizing:border-box;padding:5px 8px;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:1.4;text-align:left;cursor:pointer}
.ec-group-mention-item:hover,.ec-group-mention-item--active{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent);color:var(--dsw-alias-brand-primary)}
.ec-group-mention-item:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
.ec-group-mention-name{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.ec-group-mention-hint{flex:none;font-size:10.5px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:150px}
.ec-group-composer-top{width:100%;max-width:min(calc(100% - 16px),912px);margin:0 auto;min-width:0;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:4px}
.ec-group-composer-tip{font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.ec-group-preview{width:100%;max-width:min(calc(100% - 16px),912px);margin:0 auto;display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;padding:2px 0 1px}
.ec-group-preview-label{font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.ec-group-manual-tag{font-size:10.5px;font-weight:700;color:var(--dsw-alias-state-warn-primary)}
.ec-group-restore-auto{font-size:11px;margin-left:auto}
.ec-group-route-error{width:100%;max-width:min(calc(100% - 16px),912px);margin:2px auto 0;font-size:11px;line-height:1.45;color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere}
.ec-group-route-line{width:100%;max-width:min(calc(100% - 16px),912px);margin:2px auto 0;font-size:11px;line-height:1.45;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.ec-group-dist-member,.ec-group-memory-card{display:flex;flex-direction:column;gap:6px;min-width:0;padding:8px 9px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-base)}
.ec-group-dist-member-head,.ec-group-memory-head{display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0}
.ec-group-dist-member-name{font-size:12px;font-weight:700;color:var(--dsw-alias-label-primary)}
.ec-group-check{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;color:var(--dsw-alias-label-secondary);cursor:pointer;user-select:none;min-width:0}
.ec-group-check input{margin:0;accent-color:var(--dsw-alias-brand-primary);flex:none}
.ec-group-field{display:flex;flex-direction:column;gap:3px;min-width:0;font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.ec-group-dist-prompt,.ec-group-memory-textarea{min-height:72px;resize:vertical;font-size:12.5px}
.ec-group-drawer{width:min(520px,100%)}
.ec-group-distribution-drawer{width:min(560px,100%)}
.ec-group-drawer-close{flex:none;margin-left:auto}
.ec-group-dist-section{display:flex;flex-direction:column;gap:7px;min-width:0}
.ec-group-dist-section-title{font-size:12px;font-weight:700;color:var(--dsw-alias-label-primary)}
.ec-group-drawer-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;padding-top:4px}
.ec-group-memory-card--pinned{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 35%,var(--dsw-alias-border-l1))}
.ec-group-memory-title{font-size:12.5px;font-weight:700;color:var(--dsw-alias-label-primary);min-width:0;overflow-wrap:anywhere}
.ec-group-memory-content{font-size:12px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--dsw-alias-label-primary);min-width:0}
.ec-group-memory-tags{display:flex;gap:4px;flex-wrap:wrap;min-width:0}
.ec-group-memory-source{font-size:10.5px;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}
.ec-group-memory-actions{display:flex;gap:9px;flex-wrap:wrap;align-items:center}
.ec-group-danger-link{color:var(--dsw-alias-state-error-primary)}
.ec-group-memory-editor{display:flex;flex-direction:column;gap:7px;min-width:0;padding:9px 10px;border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 28%,var(--dsw-alias-border-l1));border-radius:10px;background:var(--dsw-alias-bg-layer-1)}
.ec-group-memory-editor-title{font-size:12px;font-weight:700;color:var(--dsw-alias-label-primary)}
.ec-group-memory-editor-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
.ec-group-memory-drawer{width:min(520px,100%)}
.ec-group-memory-toolbar{display:flex;align-items:center;gap:8px;justify-content:space-between;flex-wrap:wrap;min-width:0}
.ec-group-memory-tabs{display:inline-flex;gap:4px;min-width:0}
.ec-group-memory-tab{appearance:none;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);border-radius:999px;height:24px;padding:0 9px;font:inherit;font-size:11.5px;cursor:pointer}
.ec-group-memory-tab--active{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 35%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent);font-weight:700}
.ec-group-memory-search{height:28px;font-size:11.5px}
.ec-group-memory-list{display:flex;flex-direction:column;gap:7px;min-width:0}
.ec-group-memory-footer{margin-top:2px}
.ec-group-bar{min-width:0}
.ec-group-head-member{display:inline-flex;align-items:center;gap:4px;min-width:0;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;padding:1px 6px 1px 3px;background:var(--dsw-alias-bg-layer-1);font-size:11px;color:var(--dsw-alias-label-primary)}
.ec-group-head-member--off{opacity:.55}
.ec-group-head-member-name{white-space:nowrap}
.ec-group-head-channel{font-size:10px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.ec-group-queue{font-size:10.5px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.ec-group-dist-btn,.ec-group-cancel-btn{white-space:nowrap}
.ec-group-empty{min-height:240px}
.ec-group-msg-error,.ec-group-run-card .ec-group-msg-error{font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.ec-group-stream{min-width:0}
.ec-group-name-input{height:32px;font-size:13px}
.ec-group-member-error{margin-top:2px}
.ec-group-memory-new{white-space:nowrap}
/* ==== v4 G4.0 About-you memory + preflight confirm ==== */
.ec-group-memory-profile-note{display:block;margin-top:2px;font-size:11.5px;line-height:1.45;color:var(--dsw-alias-brand-primary);overflow-wrap:anywhere}
.ec-group-memory-profile-editor-hint{font-size:11.5px;line-height:1.45;color:var(--dsw-alias-brand-primary);overflow-wrap:anywhere}
.ec-group-memory-confirm{font-weight:700}
.ec-group-tag--confirmed{color:var(--dsw-alias-state-success-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 30%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 8%,transparent)}
.ec-group-tag--inferred{color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 35%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 9%,transparent)}
/* ==== v4 G4.1 work / casual tone mode ==== */
.ec-group-tone{display:inline-flex;align-items:center;gap:2px;flex:none;height:26px;padding:2px;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-layer-1)}
.ec-group-tone-btn{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary);height:20px;padding:0 9px;border-radius:999px;font:inherit;font-size:11px;line-height:20px;cursor:pointer;white-space:nowrap;box-sizing:border-box}
.ec-group-tone-btn--active{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 18%,transparent);color:var(--dsw-alias-brand-primary);font-weight:700}
.ec-group-tone-btn:disabled{opacity:.6;cursor:default}
.ec-group-tone-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.ec-group-tone .ec-spin{margin:0 2px}
.ec-group-tone-composer{font-size:11px;line-height:1.45;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
@container ec (max-width: 599px){.ec-group .ec-chat-actions{flex:1 1 100%;justify-content:flex-start}}
/* ==== v4 G4.2 automatic effort policy ==== */
.ec-group-effort-preview{display:flex;align-items:center;gap:5px;flex-wrap:wrap;width:100%;max-width:min(calc(100% - 16px),912px);margin:1px auto 0;min-width:0;box-sizing:border-box}
.ec-group-effort-preview-label{font-size:11.5px;line-height:1.45;font-weight:600;color:var(--dsw-alias-label-primary);white-space:nowrap}
.ec-effort-locks{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:12px}
.ec-effort-locks label{display:inline-flex;gap:5px;align-items:center}
.ec-effort-locks select{max-width:100%;color:inherit;background:var(--dsw-specific-input-major);border-radius:6px;padding:3px}
.ec-group-effort-tag{font-variant-numeric:tabular-nums;letter-spacing:.1px;font-weight:600}
.ec-group-effort-summary{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.ec-group-effort-reasons{width:100%;min-width:0;font-size:11px;line-height:1.45;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
/* ==== v7 P0 unified inbox + memory exposure ==== */
.ec-group-effort-warning{display:block;font-size:11px;line-height:1.45;color:var(--dsw-alias-state-warn-primary);overflow-wrap:anywhere;min-width:0}
.ec-inbox-bar{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex:none;min-height:30px;padding:2px 10px;box-sizing:border-box;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);min-width:0}
.ec-inbox-bar-note{flex:1 1 auto;min-width:0;font-size:11px;line-height:1.4;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ec-inbox-bar-btn{appearance:none;display:inline-flex;align-items:center;gap:5px;flex:none;height:24px;padding:0 9px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:11.5px;font-weight:600;cursor:pointer;white-space:nowrap}
.ec-inbox-bar-btn:hover{background:var(--dsw-alias-bg-layer-2)}
.ec-inbox-bar-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.ec-inbox-badge{display:inline-flex;align-items:center;justify-content:center;min-width:17px;height:17px;padding:0 4px;box-sizing:border-box;border-radius:999px;background:var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-label-on-color);font-size:10.5px;font-weight:700;line-height:1}
.ec-inbox-badge--zero{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-tertiary)}
.ec-inbox-badge--unknown{background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-on-color)}
.ec-inbox-drawer{width:min(460px,100%)}
.ec-inbox-list{display:flex;flex-direction:column;gap:7px;min-width:0}
.ec-inbox-item{appearance:none;display:flex;flex-direction:column;gap:4px;width:100%;min-width:0;box-sizing:border-box;padding:8px 9px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer}
.ec-inbox-item:hover{background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l2)}
.ec-inbox-item:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.ec-inbox-item-head{display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0}
.ec-inbox-item-type{display:inline-flex;align-items:center;height:19px;padding:0 6px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;font-size:10.5px;font-weight:700;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.ec-inbox-item-type--remote_approval{color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 35%,var(--dsw-alias-border-l2))}
.ec-inbox-item-type--deepseek_needs_user{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 35%,var(--dsw-alias-border-l2))}
.ec-inbox-item-where{font-size:12px;font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ec-inbox-item-go{margin-left:auto;flex:none;font-size:10.5px;color:var(--dsw-alias-brand-primary);white-space:nowrap}
.ec-inbox-item-summary{font-size:12px;line-height:1.5;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ec-inbox-item-meta{display:flex;align-items:center;gap:7px;flex-wrap:wrap;min-width:0;font-size:10.5px;color:var(--dsw-alias-label-tertiary)}
.ec-inbox-code-hint{color:var(--dsw-alias-state-warn-primary)}
.ec-inbox-empty{display:flex;flex-direction:column;align-items:center;gap:5px;padding:24px 12px;text-align:center;font-size:12px;color:var(--dsw-alias-label-secondary)}
.ec-group-tag--blocked{color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 35%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 9%,transparent)}
.ec-group-tag--exposed{color:var(--dsw-alias-state-success-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 30%,var(--dsw-alias-border-l2))}
.ec-group-highlight{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;border-radius:12px}
.ec-group-member-highlight{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.ec-group-memory-exposure-hint{font-size:11px;line-height:1.45;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
/* ==== v5 Gemini App manual handoff (browser mode) ==== */
.ec-group-row-run--waiting{color:var(--dsw-alias-state-warn-primary)}
.ec-group-row-waitdot{flex:none;width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-state-warn-primary)}
.ec-group-tag--waiting{color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 35%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 9%,transparent)}
.ec-handoff-card{display:flex;flex-direction:column;gap:8px;margin-top:8px;padding:10px 11px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 42%,var(--dsw-alias-border-l2));border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,var(--dsw-alias-bg-base));min-width:0}
.ec-handoff-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.ec-handoff-dot{flex:none;width:8px;height:8px;border-radius:50%;background:var(--dsw-alias-state-warn-primary)}
.ec-handoff-title{font-size:12.5px;font-weight:700;color:var(--dsw-alias-label-primary)}
.ec-handoff-explain{color:var(--dsw-alias-label-primary)}
.ec-handoff-meta{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.ec-handoff-actions{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0}
.ec-handoff-actions .ec-btn{font-size:11.5px;height:26px;padding:0 9px}
.ec-handoff-prompt-wrap{display:flex;flex-direction:column;gap:4px;min-width:0}
.ec-handoff-prompt{margin:0;padding:8px 9px;max-height:220px;overflow:auto;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:11.5px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;user-select:text;cursor:text}
.ec-handoff-prompt:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.ec-handoff-paste-label{font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.ec-handoff-paste{width:100%;min-height:74px;box-sizing:border-box;resize:vertical}
.ec-handoff-paste-count{align-self:flex-end;font-size:10.5px;color:var(--dsw-alias-label-tertiary)}
.ec-handoff-notice{font-size:11.5px;line-height:1.5;color:var(--dsw-alias-state-success-primary);overflow-wrap:anywhere}
.ec-handoff-error{font-size:11.5px;overflow-wrap:anywhere}
.ec-handoff-skip-confirm{display:flex;flex-direction:column;gap:6px;padding:8px 9px;border:1px dashed var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1);min-width:0}
.ec-handoff-copy-open{font-weight:600}
.ec-handoff-toggle{font-size:11px}
.ec-handoff-copy,.ec-handoff-open,.ec-handoff-skip-back{font-size:11px}
.ec-handoff-import,.ec-handoff-retry,.ec-handoff-skip,.ec-handoff-cancel,.ec-handoff-skip-confirm-btn{min-height:26px}
.ec-handoff-prompt-empty{color:var(--dsw-alias-label-tertiary)}
.ec-handoff-app-hint{font-size:11px;color:var(--dsw-alias-label-tertiary)}
.ec-handoff-skipped-note{font-size:11.5px}
.ec-group-synth--waiting{border-style:dashed}
.ec-group-msg-name--gemini-app{color:var(--dsw-alias-state-warn-primary)}
/* v17 Phase A: turn cards, per-member context trace, citations and cleanup badge */
.ec-group-context-trace{margin:6px 0 0;font-size:12px}
.ec-group-turn-cards{width:100%;max-width:min(calc(100% - 32px),880px);margin:6px auto 0;font-size:12px;display:flex;flex-direction:column;min-width:0}
.ec-group-cite-notice{width:100%;max-width:min(calc(100% - 32px),880px);margin:4px auto 0}
.ec-group-context-btn,.ec-group-turn-cards-toggle{align-self:flex-start}
.ec-group-context-list,.ec-group-turn-cards-list{margin-top:6px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-1);display:flex;flex-direction:column;gap:8px}
.ec-group-context-member{padding:6px 0;border-top:1px dashed var(--dsw-alias-border-l2)}
.ec-group-context-member:first-child{border-top:0}
.ec-group-context-head{display:flex;flex-wrap:wrap;gap:8px;align-items:baseline}
.ec-group-context-mem{display:flex;flex-direction:column;gap:4px;margin-top:4px}
.ec-group-turn-card{padding:6px 0;border-top:1px dashed var(--dsw-alias-border-l2);display:flex;flex-direction:column;gap:4px}
.ec-group-turn-card:first-child{border-top:0}
.ec-group-turn-head{display:flex;gap:8px;align-items:center}
.ec-group-turn-id{font-weight:600}
.ec-group-turn-user{color:var(--dsw-alias-label-secondary)}
.ec-group-turn-row{display:flex;flex-direction:column;gap:4px;padding-left:8px}
.ec-group-turn-row-head{display:flex;flex-wrap:wrap;gap:6px;align-items:baseline}
.ec-group-turn-row-name{font-weight:600}
.ec-group-turn-row-summary{color:var(--dsw-alias-label-secondary)}
.ec-group-turn-expand,.ec-group-turn-cite,.ec-group-cleanup-badge{align-self:flex-start}
.ec-group-turn-cite--active{font-weight:600}
.ec-group-turn-original{margin-top:4px;padding:6px 8px;border-left:2px solid var(--dsw-alias-border-l2);white-space:pre-wrap;word-break:break-word;max-height:220px;overflow:auto;color:var(--dsw-alias-label-secondary)}
.ec-group-cleanup{display:flex;flex-direction:column;gap:4px;margin-top:4px}
.ec-group-cleanup-diff{padding:6px 8px;border:1px dashed var(--dsw-alias-border-l2);border-radius:8px;white-space:pre-wrap;word-break:break-word;max-height:160px;overflow:auto}
.ec-group-cleanup-sent{font-size:12px;color:var(--dsw-alias-label-secondary);white-space:pre-wrap;word-break:break-word}
.ec-group-cite-action--active{font-weight:600}
.ec-group-citations{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 0;font-size:12px}
.ec-group-citations-label{color:var(--dsw-alias-label-tertiary)}
.ec-group-citation-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 6px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-layer-1)}
.ec-group-citation-chip-text{max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ec-group-citations-clear{align-self:center}
.ec-group-raw-toggle{display:inline-flex;align-items:center;gap:3px;font-size:11.5px;color:var(--dsw-alias-label-tertiary);margin-right:6px;white-space:nowrap}
/* v17 Phase B: employee manager and dynamic member pool */
.ec-employees-drawer{width:min(560px,96vw);max-width:96vw}
.ec-employee-list{display:flex;flex-direction:column;gap:8px;margin-top:8px}
.ec-employee-card{padding:8px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;display:flex;flex-direction:column;gap:5px}
.ec-employee-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.ec-employee-meta{display:flex;flex-direction:column;gap:2px}
.ec-employee-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:4px}
.ec-employee-form{margin-top:8px;padding:10px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;display:flex;flex-direction:column;gap:6px}
.ec-employee-save,.ec-employee-cancel{align-self:flex-start}
.ec-employee-edit{font-size:12px}
.ec-group-emp-btn{white-space:nowrap}
.ec-group-dist-pool{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}
.ec-group-member-add{font-size:12px}
/* v17 Phase C: persona library, assignment templates/generation, habit feedback */
.ec-employee-tabs{display:flex;gap:6px;margin-bottom:8px}
.ec-employee-tab{padding:4px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;cursor:pointer}
.ec-employee-tab--active{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l1)}
.ec-persona-list{display:flex;flex-direction:column;gap:8px;margin-top:8px}
.ec-persona-card{padding:8px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;display:flex;flex-direction:column;gap:5px}
.ec-persona-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.ec-persona-meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.ec-persona-preview{border:1px dashed var(--dsw-alias-border-l2);border-radius:8px;padding:6px 8px}
.ec-persona-prompt-preview{white-space:pre-wrap;word-break:break-word;font-size:12px;line-height:1.55;max-height:160px;overflow:auto;color:var(--dsw-alias-label-secondary)}
.ec-persona-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px}
.ec-persona-form{margin-top:8px;padding:10px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;display:flex;flex-direction:column;gap:6px}
.ec-persona-add,.ec-persona-save,.ec-persona-cancel,.ec-persona-enabled{align-self:flex-start}
.ec-persona-edit,.ec-persona-copy,.ec-persona-restore,.ec-persona-delete{font-size:12px}
.ec-group-dist-badge{display:inline-flex;align-items:center;padding:1px 7px;border-radius:999px;font-size:11px;border:1px solid var(--dsw-alias-border-l2);white-space:nowrap}
.ec-group-dist-badge--inherited{color:var(--dsw-alias-label-secondary)}
.ec-group-dist-badge--custom{color:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary)}
.ec-group-restore-default{font-size:11.5px;align-self:flex-start}
.ec-group-dist-templates,.ec-group-assign-gen{border-top:1px dashed var(--dsw-alias-border-l2);padding-top:8px;margin-top:8px;display:flex;flex-direction:column;gap:6px}
.ec-group-dist-template-preview{border:1px solid var(--dsw-alias-border-l2);border-radius:8px;padding:6px 8px;display:flex;flex-direction:column;gap:4px}
.ec-group-dist-template-row{display:flex;flex-direction:column;gap:2px}
.ec-group-dist-template-skipped{opacity:.7}
.ec-group-dist-template-actions,.ec-group-assign-gen-actions{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.ec-group-dist-template-room,.ec-group-dist-template-global,.ec-group-assign-gen-btn,.ec-group-assign-gen-regenerate,.ec-group-assign-gen-apply{font-size:12px}
.ec-group-assign-gen-draft{border:1px solid var(--dsw-alias-border-l2);border-radius:8px;padding:8px;display:flex;flex-direction:column;gap:6px}
.ec-group-assign-gen-summary{font-size:12px;line-height:1.5;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.ec-group-assign-gen-row{border-top:1px dashed var(--dsw-alias-border-l2);padding-top:6px;display:flex;flex-direction:column;gap:4px}
.ec-group-assign-gen-check{display:flex;align-items:center;gap:5px;font-size:12px}
.ec-group-assign-gen-match{font-size:11.5px;color:var(--dsw-alias-label-tertiary)}
.ec-group-assign-gen-note{margin:0}
.ec-persona-select-work,.ec-persona-select-casual{margin-top:2px}
.ec-group-memory-pinned-hint{margin-top:-3px}
.ec-group-memory-skill-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.ec-group-memory-skill-template{font-size:11.5px;align-self:flex-start}
.ec-group-memory-skill-hint{font-size:11px;line-height:1.45;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}
.ec-group-handoff-card{display:flex;flex-direction:column;gap:6px;margin-top:8px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-1);min-width:0}
.ec-group-handoff-head{display:flex;align-items:flex-start;gap:6px;flex-wrap:wrap;min-width:0;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-primary)}
.ec-group-handoff-badge{flex:none;display:inline-flex;align-items:center;height:20px;padding:0 7px;border-radius:999px;font-size:10.5px;font-weight:700;color:var(--dsw-alias-brand-primary);border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 35%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-brand-primary) 9%,transparent);white-space:nowrap}
.ec-group-handoff-effort{flex:none;display:inline-flex;align-items:center;height:20px;padding:0 6px;border-radius:999px;font-size:10.5px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l2);white-space:nowrap}
.ec-group-handoff-task{min-width:0;overflow-wrap:anywhere}
.ec-group-handoff-report{font-size:11px;line-height:1.45;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.ec-group-handoff-actions{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0}
.ec-group-handoff-actions .ec-btn{font-size:11.5px;height:26px;padding:0 9px}
.ec-group-handoff-error{font-size:11px;color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere}
.ec-group-open-dm{margin-left:6px;font-size:11.5px;white-space:nowrap}
.ec-sync-fold{display:flex;flex-direction:column;gap:4px;margin-bottom:4px}
.ec-sync-fold-btn{align-self:flex-start;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);border-radius:999px;padding:1px 8px;font-size:11px;line-height:1.5;cursor:pointer}
.ec-sync-fold-body{margin:0;padding:6px 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;line-height:1.45;white-space:pre-wrap;word-break:break-word;max-height:180px;overflow:auto}
.ec-sync-body{white-space:pre-wrap;word-break:break-word}
.ec-dm-progress{display:flex;flex-direction:column;gap:6px;margin:4px 0 8px}
.ec-dm-progress-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.ec-dm-progress-title{font-size:11.5px;font-weight:600;color:var(--dsw-alias-label-secondary)}
.ec-dm-progress-meta{display:flex;align-items:center;gap:8px;min-width:0}
.ec-dm-progress-partial{font-size:11px;color:var(--dsw-alias-state-warn-primary)}
.ec-dm-progress-card{display:flex;flex-direction:column;gap:5px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1);min-width:0}
.ec-dm-progress-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.ec-dm-progress-name{font-size:12px;font-weight:700;color:var(--dsw-alias-label-primary)}
.ec-dm-progress-badge{font-size:11px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l2);border-radius:999px;padding:0 7px;line-height:1.55;white-space:nowrap}
.ec-dm-progress-running{font-size:11px;color:var(--dsw-alias-state-warn-primary);white-space:nowrap}
.ec-dm-progress-time{font-size:11px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.ec-dm-progress-actions{margin-left:auto;display:flex;align-items:center;gap:6px;flex-shrink:0}
.ec-dm-progress-toggle{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);border-radius:6px;padding:1px 7px;font-size:11px;line-height:1.45;cursor:pointer}
.ec-dm-progress-summary{font-size:12.5px;line-height:1.5;color:var(--dsw-alias-label-primary);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}
.ec-dm-progress-turns{display:flex;flex-direction:column;gap:6px;padding-top:5px;border-top:1px dashed var(--dsw-alias-border-l2)}
.ec-dm-progress-turn{display:flex;flex-direction:column;gap:2px;font-size:12px;line-height:1.48}
.ec-dm-progress-turn-q{color:var(--dsw-alias-label-secondary);word-break:break-word}
.ec-dm-progress-turn-a{color:var(--dsw-alias-label-primary);white-space:pre-wrap;word-break:break-word}
.ec-group-handoff-hint{font-size:11px;color:var(--dsw-alias-label-tertiary)}
/* ==== v22 ChatGPT (Codex) employee + peak/quota routing ==== */
.ec-codex{--ec-gemini-accent:var(--dsw-alias-brand-primary)}
.ec-codex-stream .ec-stream-inner{gap:16px}
.ec-codex-assistant .ec-assistant-av{flex:none}
.ec-codex-turn-body{display:flex;flex-direction:column;gap:8px;min-width:0}
.ec-codex-composer .ec-native-model.ec-codex-seat{height:auto;min-height:28px;gap:4px;max-width:100%;min-width:0;flex-wrap:wrap;justify-content:flex-end}
.ec-codex-model-select{height:26px;font-size:12px;max-width:190px}
.ec-codex-effort-select{height:26px;font-size:12px;max-width:104px}
.ec-codex-sandbox-select{height:26px;font-size:12px;max-width:210px}
.ec-codex-sandbox-hint{color:var(--dsw-alias-state-warn-primary);font-weight:500}
.ec-codex-dot{display:inline-block;flex:none;width:7px;height:7px;margin-left:1px;border-radius:50%;background:var(--dsw-alias-state-idle-primary)}
.ec-codex-dot--ok{background:var(--dsw-alias-state-success-primary)}
.ec-codex-dot--warn{background:var(--dsw-alias-state-warn-primary)}
.ec-codex-dot--error{background:var(--dsw-alias-state-error-primary)}
.ec-codex-dot--idle{background:var(--dsw-alias-state-idle-primary)}
.ec-codex-dot--busy{background:var(--dsw-alias-state-business-primary);animation:ec-dot-pulse 1.1s ease-in-out infinite}
.ec-codex-dock{flex-wrap:wrap;gap:4px 10px;padding-left:8px;padding-right:8px}
.ec-codex-stat,.ec-codex-quota-pill{gap:4px;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px))}
.ec-codex-stat-label{color:var(--dsw-alias-label-tertiary)}
.ec-codex-stat-val{color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.ec-codex-stat--empty{color:var(--dsw-alias-label-tertiary)}
.ec-codex-quota-label{color:var(--dsw-alias-label-tertiary)}
.ec-codex-quota-val{color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.ec-codex-quota-pill--empty .ec-codex-quota-val{color:var(--dsw-alias-state-warn-primary)}
.ec-codex-reset-btn{white-space:nowrap}
.ec-group-mention{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent);border-radius:4px;padding:0 2px;font-weight:600}
.ec-group-run-pill-reason{font-weight:400;color:var(--dsw-alias-label-tertiary);max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ec-group-msg-route{display:inline-block;max-width:100%;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary);background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);border-radius:999px;padding:0 8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:middle}
.ec-group-peak-box{display:flex;flex-direction:column;gap:4px;margin:2px 0 4px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-2);min-width:0}
.ec-group-peak-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.ec-group-peak-title{font-size:12px;font-weight:600;color:var(--dsw-alias-label-primary)}
.ec-group-peak-refresh{flex:none;font-size:11px}
.ec-group-peak-row{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;min-width:0;font-size:12px;line-height:1.5}
.ec-group-peak-row--off,.ec-group-peak-row--unknown{color:var(--dsw-alias-label-tertiary)}
.ec-group-peak-label{flex:none;color:var(--dsw-alias-label-tertiary)}
.ec-group-peak-value{font-weight:600;color:var(--dsw-alias-label-primary)}
.ec-group-peak-row--sug .ec-group-peak-value{color:var(--dsw-alias-brand-primary)}
.ec-group-peak-value--codex{color:var(--dsw-alias-brand-primary)}
.ec-group-peak-value--deepseek{color:var(--dsw-alias-label-primary)}
.ec-group-peak-reason{color:var(--dsw-alias-label-secondary);font-size:11.5px;min-width:0;overflow-wrap:anywhere}
.ec-group-peak-hint{font-size:11px}
.ec-group-dist-template-select{max-width:100%}
.ec-group-assign-gen-prompt{width:100%;min-height:72px;resize:vertical}
.ec-group-assign-gen-role{width:100%}
.ec-group-assign-gen-body{width:100%;min-height:64px;resize:vertical}
@container ec (max-width: 599px){.ec-codex-composer .ec-native-trailing{flex-wrap:wrap;justify-content:flex-end;row-gap:4px}.ec-codex-composer .ec-codex-seat{flex:1 1 100%;justify-content:flex-end}.ec-codex-model-select{max-width:160px}.ec-codex-sandbox-select{max-width:160px}}
` 

    let translate = function (key, vars) {
      const s = zhNative[key] !== undefined ? zhNative[key] : key
      return formatMessage(s, vars)
    }

    // ---------------------------------------------------------------------
    // Small helpers (pure)
    // ---------------------------------------------------------------------
    function formatMessage(tpl, vars) {
      return String(tpl).replace(/\{(\w+)\}/g, function (m, k) {
        if (vars && vars[k] !== undefined && vars[k] !== null) return String(vars[k])
        return m
      })
    }

    const EcDraftStore = (function () {
      const entries = new Map()
      let loaded = false
      let timer
      function load() {
        if (loaded) return
        loaded = true
        try {
          for (const [key, value] of JSON.parse(localStorage.getItem('ec.drafts.v1') || '[]').slice(-40)) {
            if (typeof value === 'string') entries.set(key, value.slice(0, 20000))
          }
        } catch {}
      }
      function save(key, value) {
        load()
        entries.delete(key)
        if (value) entries.set(key, value.slice(0, 20000))
        if (entries.size > 40) entries.delete(entries.keys().next().value)
        clearTimeout(timer)
        timer = setTimeout(function () {
          try { localStorage.setItem('ec.drafts.v1', JSON.stringify(Array.from(entries))) } catch {}
        }, 300)
      }
      return function (mode) {
        const key = id => id + '::' + mode
        return {
          get(id) { load(); return entries.get(key(id)) || '' },
          set(id, value) { if (id) save(key(id), value) },
          delete(id) { if (id) save(key(id), '') },
        }
      }
    })()
    const groupDrafts = EcDraftStore('group')

    function pad2(n) { return n < 10 ? '0' + n : String(n) }

    function asDate(value) {
      if (value === null || value === undefined || value === '') return null
      const d = typeof value === 'number' ? new Date(value) : new Date(String(value))
      return isNaN(d.getTime()) ? null : d
    }

    function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() }

    function fmtClock(value) {
      const d = asDate(value)
      if (!d) return ''
      return pad2(d.getHours()) + ':' + pad2(d.getMinutes())
    }

    function fmtRowTime(value) {
      const d = asDate(value)
      if (!d) return ''
      const now = new Date()
      const diff = Math.round((startOfDay(now) - startOfDay(d)) / 86400000)
      if (diff === 0) return fmtClock(d)
      if (diff === 1) return '昨天'
      if (d.getFullYear() === now.getFullYear()) return (d.getMonth() + 1) + '月' + d.getDate() + '日'
      return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate()
    }

    function fmtTime(value) {
      const d = asDate(value)
      if (!d) return ''
      const now = new Date()
      const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()
      try {
        if (sameDay) return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
        return d.toLocaleString(undefined, { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
      } catch (e) {
        return sameDay ? d.toTimeString().slice(0, 8) : d.toLocaleString()
      }
    }

    function dayKeyOf(value) {
      const d = asDate(value)
      if (!d) return ''
      return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate()
    }

    function dayLabelOf(value, t) {
      const d = asDate(value)
      if (!d) return ''
      const now = new Date()
      const diff = Math.round((startOfDay(now) - startOfDay(d)) / 86400000)
      if (diff === 0) return t('today')
      if (diff === 1) return t('yesterday')
      if (d.getFullYear() === now.getFullYear()) return (d.getMonth() + 1) + '月' + d.getDate() + '日'
      return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日'
    }

    function fmtSecs(sec) {
      if (!Number.isFinite(sec) || sec < 0) return ''
      if (sec < 60) {
        const r = Math.round(sec * 10) / 10
        return (r % 1 === 0 ? r.toFixed(0) : r.toFixed(1)) + 's'
      }
      const total = Math.round(sec)
      const m = Math.floor(total / 60)
      const s = total % 60
      return m + 'm ' + pad2(s) + 's'
    }

    function fmtDuration(ms) {
      if (!Number.isFinite(ms) || ms < 0) return ''
      return fmtSecs(ms / 1000)
    }

    function fmtNumber(n) {
      if (!Number.isFinite(n)) return '0'
      try { return n.toLocaleString() } catch (e) { return String(n) }
    }

    function shortId(id, n) {
      const s = String(id || '')
      return s.length > n ? s.slice(0, n) : s
    }

    function modelLabel(id) {
      const s = String(id || '')
      if (!s) return ''
      const m = /^(?:gemini-)?4-neon-(low|medium|high|xhigh)$/.exec(s)
      if (m) return 'Gemini 4 Neon (' + m[1].charAt(0).toUpperCase() + m[1].slice(1) + ')'
      return s
    }

    function modelDisplay(id) {
      const s = String(id || '')
      if (!s) return ''
      for (let i = 0; i < MODEL_OPTIONS.length; i++) {
        if (MODEL_OPTIONS[i].id === s) return MODEL_OPTIONS[i].label
      }
      return modelLabel(s)
    }

    function baseName(p) {
      if (!p) return ''
      const parts = String(p).replace(/[\\/]+$/, '').split(/[\\/]/)
      return parts[parts.length - 1] || String(p)
    }

    function normalizePath(p) {
      return String(p || '').trim().replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase()
    }

    function oneLine(s) { return String(s || '').replace(/\s+/g, ' ').trim() }

    // ---- v8 rooms: stable native room id (must match group-store deriveRoomId) ----
    function sha256Hex(input) {
      const s = String(input === null || input === undefined ? '' : input)
      const bytes = []
      for (let i = 0; i < s.length; i++) {
        let c = s.charCodeAt(i)
        if (c < 0x80) bytes.push(c)
        else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f))
        else bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f))
      }
      const bitLen = bytes.length * 8
      bytes.push(0x80)
      while (bytes.length % 64 !== 56) bytes.push(0)
      const hi = Math.floor(bitLen / 0x100000000)
      const lo = bitLen >>> 0
      bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255,
        (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255)
      const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
        0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
        0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
        0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
        0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
        0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
        0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
        0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]
      const rotr = function (x, n) { return (x >>> n) | (x << (32 - n)) }
      const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]
      for (let off = 0; off < bytes.length; off += 64) {
        const w = new Array(64)
        for (let i = 0; i < 16; i++) w[i] = ((bytes[off + i * 4] << 24) | (bytes[off + i * 4 + 1] << 16) | (bytes[off + i * 4 + 2] << 8) | bytes[off + i * 4 + 3]) >>> 0
        for (let i = 16; i < 64; i++) {
          const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)
          const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)
          w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0
        }
        let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7]
        for (let i = 0; i < 64; i++) {
          const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)
          const ch = (e & f) ^ ((~e) & g)
          const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0
          const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)
          const maj = (a & b) ^ (a & c) ^ (b & c)
          const t2 = (S0 + maj) >>> 0
          h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0
        }
        H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0
        H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0
      }
      return H.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8) }).join('')
    }

    function roomIdForAnchor(anchorSessionId) {
      const s = String(anchorSessionId || '')
      return s ? 'r-' + sha256Hex(s).slice(0, 12) : ''
    }

    function normalizeRoomMode(mode) {
      const s = String(mode || '')
      return /^(?:group|dm:(?:deepseek|gemini|intranet|codex))$/.test(s) ? s : ''
    }
    function roomModeToEmployee(mode) {
      const m = normalizeRoomMode(mode)
      return m.indexOf('dm:') === 0 ? m.slice(3) : ''
    }
    function roomModeFromState(groupMode, employee) {
      return groupMode ? 'group' : ('dm:' + (employee === 'gemini' || employee === 'intranet' || employee === 'codex' ? employee : 'deepseek'))
    }
    function readRoomModes() {
      try {
        const raw = readLocal(LS_ROOM_MODES)
        const v = raw ? JSON.parse(raw) : {}
        if (!v || typeof v !== 'object' || Array.isArray(v)) return {}
        const out = {}
        Object.keys(v).forEach(function (k) { const m = normalizeRoomMode(v[k]); if (m) out[k] = m })
        return out
      } catch (e) { return {} }
    }
    function writeRoomMode(roomId, mode) {
      if (!roomId) return
      const m = normalizeRoomMode(mode)
      if (!m) return
      const map = readRoomModes()
      if (map[roomId] === m) return
      map[roomId] = m
      try { writeLocal(LS_ROOM_MODES, JSON.stringify(map)) } catch (e) { /* ignore */ }
    }

    // One excerpt rule for both the snapshot fallback and the batch summary:
    // collapse whitespace, trim, cap at 80 chars (same as Host excerptText).
    function excerptOf(value) {
      return String(value === null || value === undefined ? '' : value).replace(/\s+/g, ' ').trim().slice(0, 80)
    }

    // Clipboard handoff payload: whitespace-only text counts as "nothing read".
    function nonBlankClipboardText(value) {
      return typeof value === 'string' && value.trim() ? value : ''
    }

    function employeeById(id) {
      for (let i = 0; i < EMPLOYEES.length; i++) if (EMPLOYEES[i].id === id) return EMPLOYEES[i]
      return null
    }

    // ---- v2 pure helpers: workspace tree, view prefs, handoff text ----
    function normalizeGroupBy(value) {
      return value === 'workspace-tree' || value === 'workspace' || value === 'flat' ? value : ''
    }

    // The native store persists a plain JSON string, but old/other builds may
    // wrap or double-encode it. Unwrap defensively and only accept the 3 modes.
    function parseStoredGroupBy(raw) {
      function walkValue(value, depth) {
        if (depth > 5) return ''
        if (typeof value === 'string') {
          const s = value.trim()
          if (!s) return ''
          try { return walkValue(JSON.parse(s), depth + 1) } catch (e) { return '' }
        }
        if (!value || typeof value !== 'object') return ''
        const direct = normalizeGroupBy(value.groupBy)
        if (direct) return direct
        const keys = ['state', 'value', 'data', 'payload', 'snapshot', 'view', 'prefs', 'settings']
        for (let i = 0; i < keys.length; i++) {
          if (Object.prototype.hasOwnProperty.call(value, keys[i])) {
            const got = walkValue(value[keys[i]], depth + 1)
            if (got) return got
          }
        }
        return ''
      }
      return walkValue(raw, 0)
    }

    function parseSessionViewPrefs(raw) {
      let value = raw
      for (let i = 0; i < 3 && typeof value === 'string'; i++) {
        try { value = JSON.parse(value) } catch (e) { return { groupBy: '', collapsed: {} } }
      }
      if (!value || typeof value !== 'object' || Array.isArray(value)) return { groupBy: '', collapsed: {} }
      const groupBy = normalizeGroupBy(value.groupBy)
      const collapsed = {}
      if (value.collapsed && typeof value.collapsed === 'object' && !Array.isArray(value.collapsed)) {
        Object.keys(value.collapsed).forEach(function (k) { if (value.collapsed[k] === true) collapsed[k] = true })
      }
      return { groupBy: groupBy, collapsed: collapsed }
    }

    // Own key wins once it has a valid mode; otherwise seed from the native
    // store (read-only); otherwise the directory tree.
    function readInitialSessionView() {
      const own = parseSessionViewPrefs(readLocal(LS_SESSIONS_VIEW))
      let groupBy = own.groupBy
      if (!groupBy) groupBy = parseStoredGroupBy(readLocal(LS_NATIVE_WORKSPACE_VIEW))
      if (!groupBy) groupBy = DEFAULT_VIEW_MODE
      return { groupBy: groupBy, collapsed: own.collapsed }
    }

    function writeSessionViewPrefs(prefs) {
      const groupBy = normalizeGroupBy(prefs && prefs.groupBy) || DEFAULT_VIEW_MODE
      const collapsed = {}
      if (prefs && prefs.collapsed && typeof prefs.collapsed === 'object') {
        Object.keys(prefs.collapsed).forEach(function (k) { if (prefs.collapsed[k] === true) collapsed[k] = true })
      }
      writeLocal(LS_SESSIONS_VIEW, JSON.stringify({ groupBy: groupBy, collapsed: collapsed }))
    }

    function readStoredEmployee() {
      const v = readLocal(LS_LAST_EMPLOYEE)
      return v === 'gemini' || v === 'deepseek' || v === 'intranet' || v === 'codex' ? v : 'deepseek'
    }

    // Exact copy of the native workspace tree rule (dsh-client-ui-workspace
    // tree.ts folderPath / owningParentFolder): Windows drive/UNC paths turn
    // backslashes into slashes and drop trailing slashes; POSIX backslashes are
    // literal characters. Matching is case-sensitive, strict-prefix, longest parent.
    function folderPathOf(path) {
      const p = String(path === null || path === undefined ? '' : path)
      const windows = /^[A-Za-z]:[/\\]/.test(p) || p.indexOf('\\\\') === 0
      return (windows ? p.replace(/\\/g, '/') : p).replace(/\/+$/, '')
    }

    function owningParentFolderOf(path, parents) {
      const child = folderPathOf(path)
      let owner
      let length = -1
      const list = Array.isArray(parents) ? parents : []
      for (let i = 0; i < list.length; i++) {
        const root = folderPathOf(list[i])
        if (root.length > length && child !== root && child.indexOf(root + '/') === 0) {
          owner = list[i]
          length = root.length
        }
      }
      return owner
    }

    function currentMainViewSessionId(sessionsState) {
      if (!sessionsState || !sessionsState.byId) return ''
      const ids = Array.isArray(sessionsState.ids) ? sessionsState.ids : Object.keys(sessionsState.byId)
      for (let i = 0; i < ids.length; i++) {
        const s = sessionsState.byId[ids[i]]
        if (s && s.retainedBy && s.retainedBy.mainView > 0) return s.id
      }
      return ''
    }

    // Visible session rows: hide subagent/side origins, archived sessions and
    // blank drafts, except a blank session explicitly kept (current selection /
    // the main-view session while initializing the default selection).
    function filterVisibleSessions(sessionsState, workspaces, keepIds) {
      const st = sessionsState
      if (!st || !st.byId) return []
      const keep = new Set()
      if (Array.isArray(keepIds)) {
        for (let i = 0; i < keepIds.length; i++) if (keepIds[i]) keep.add(keepIds[i])
      } else if (typeof keepIds === 'string' && keepIds) {
        keep.add(keepIds)
      }
      const archived = new Set(workspaces && Array.isArray(workspaces.archivedSessionIds) ? workspaces.archivedSessionIds : [])
      const ids = Array.isArray(st.ids) ? st.ids : Object.keys(st.byId)
      const out = []
      for (let i = 0; i < ids.length; i++) {
        const s = st.byId[ids[i]]
        if (!s) continue
        if (s.origin === 'subagent' || s.origin === 'side') continue
        if (s.blank && !keep.has(s.id)) continue
        if (archived.has(s.id)) continue
        out.push(s)
      }
      return out
    }

    // pinnedSessionIds order first, then updatedAt descending (id as a stable
    // tie-breaker so identical timestamps do not depend on input order).
    function sortSessionRows(rows, pinnedIds) {
      const list = Array.isArray(rows) ? rows.slice() : []
      const pins = Array.isArray(pinnedIds) ? pinnedIds : []
      const rank = new Map()
      for (let i = 0; i < pins.length; i++) if (!rank.has(pins[i])) rank.set(pins[i], i)
      list.sort(function (a, b) {
        const idA = a && a.session ? a.session.id : ''
        const idB = b && b.session ? b.session.id : ''
        const ra = rank.has(idA) ? rank.get(idA) : Infinity
        const rb = rank.has(idB) ? rank.get(idB) : Infinity
        if (ra !== rb) return ra < rb ? -1 : 1
        const ua = a && a.session ? (Number(a.session.updatedAt) || 0) : 0
        const ub = b && b.session ? (Number(b.session.updatedAt) || 0) : 0
        if (ua !== ub) return ub - ua
        return String(idA).localeCompare(String(idB))
      })
      return list
    }

    // Build the session list data for the three view modes. Returns
    // { mode, sections, flat }: sections for workspace-tree / workspace (with
    // a trailing ungrouped section when needed), flat for flat.
    function buildWorkspaceTree(mode, workspaces, rows, pinnedIds, collapsed, t, extraRows) {
      const viewMode = normalizeGroupBy(mode) || DEFAULT_VIEW_MODE
      const rowList = Array.isArray(rows) ? rows : []
      const extraList = Array.isArray(extraRows) ? extraRows : []
      if (viewMode === 'flat') return { mode: viewMode, sections: [], flat: sortSessionRows(rowList.concat(extraList), pinnedIds) }
      const items = workspaces && Array.isArray(workspaces.items) ? workspaces.items.slice() : []
      const rowById = new Map()
      for (let i = 0; i < rowList.length; i++) {
        const r = rowList[i]
        if (r && r.session) rowById.set(r.session.id, r)
      }
      for (let i = 0; i < extraList.length; i++) {
        const r = extraList[i]
        if (r && r.session) rowById.set(r.session.id, r)
      }
      const assigned = new Set()
      const nodes = []
      const byWorkspaceId = new Map()
      const nodeByPath = new Map()
      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        if (!item || !item.workspaceId) continue
        const own = []
        const ids = Array.isArray(item.sessionIds) ? item.sessionIds : []
        for (let j = 0; j < ids.length; j++) {
          const sid = ids[j]
          if (assigned.has(sid)) continue
          const row = rowById.get(sid)
          if (!row) continue
          assigned.add(sid)
          own.push(row)
        }
        const itemPath = normalizePath(item.path)
        if (itemPath) {
          for (let j = 0; j < extraList.length; j++) {
            const er = extraList[j]
            if (!er || !er.session || assigned.has(er.session.id)) continue
            if (normalizePath(er.session.cwd) === itemPath) {
              assigned.add(er.session.id)
              own.push(er)
            }
          }
        }
        const ownSorted = sortSessionRows(own, pinnedIds)
        const node = {
          key: 'ws-' + item.workspaceId,
          type: 'workspace',
          workspaceId: item.workspaceId,
          path: String(item.path || ''),
          title: item.title || baseName(item.path) || String(item.path || ''),
          rows: ownSorted,
          children: [],
          collapsed: !!(collapsed && collapsed[item.workspaceId]),
          ownCount: ownSorted.length,
          count: 0,
          running: ownSorted.some(function (r) { return r && (typeof r.employeeRunning === 'boolean' ? r.employeeRunning : r.running) }),
        }
        nodes.push(node)
        byWorkspaceId.set(item.workspaceId, node)
        if (item.path && !nodeByPath.has(item.path)) nodeByPath.set(item.path, node)
      }
      const allPaths = items.map(function (it) { return it && it.path }).filter(function (p) { return typeof p === 'string' && p.length > 0 })
      const roots = []
      if (viewMode === 'workspace-tree') {
        for (let i = 0; i < items.length; i++) {
          const item = items[i]
          const node = byWorkspaceId.get(item && item.workspaceId)
          if (!node) continue
          const parentPath = owningParentFolderOf(item.path, allPaths)
          const parentNode = parentPath ? (nodeByPath.get(parentPath) || null) : null
          if (parentNode && parentNode !== node) parentNode.children.push(node)
          else roots.push(node)
        }
      }
      const finish = function (node) {
        let count = node.ownCount
        for (let i = 0; i < node.children.length; i++) {
          finish(node.children[i])
          count += node.children[i].count
          if (node.children[i].running) node.running = true
        }
        node.count = count
      }
      if (viewMode === 'workspace-tree') roots.forEach(finish)
      else nodes.forEach(finish)
      const ungrouped = []
      const allRows = rowList.concat(extraList)
      for (let i = 0; i < allRows.length; i++) {
        const r = allRows[i]
        if (r && r.session && !assigned.has(r.session.id)) ungrouped.push(r)
      }
      const ungroupedSorted = sortSessionRows(ungrouped, pinnedIds)
      const sections = viewMode === 'workspace-tree' ? roots.slice() : nodes.slice()
      if (ungroupedSorted.length) {
        sections.push({
          key: 'ungrouped',
          type: 'ungrouped',
          workspaceId: '',
          path: '',
          title: t('ungrouped'),
          rows: ungroupedSorted,
          children: [],
          collapsed: false,
          ownCount: ungroupedSorted.length,
          count: ungroupedSorted.length,
          running: ungroupedSorted.some(function (r) { return r && (typeof r.employeeRunning === 'boolean' ? r.employeeRunning : r.running) }),
        })
      }
      return { mode: viewMode, sections: sections, flat: [] }
    }

    // Workspace ids on the selected session's branch: its direct workspace plus
    // every owning ancestor (for auto-expand when the selection changes).
    // Returns null when the session is not (yet) found in any workspace; the
    // caller must not mark the selection as handled in that case, because the
    // workspace list may arrive later.
    function workspaceBranchIdsForSession(selectedId, workspaces) {
      if (!selectedId || !workspaces || !Array.isArray(workspaces.items) || !workspaces.items.length) return null
      const items = workspaces.items
      let direct = null
      for (let i = 0; i < items.length; i++) {
        const it = items[i]
        if (it && Array.isArray(it.sessionIds) && it.sessionIds.indexOf(selectedId) !== -1) { direct = it; break }
      }
      if (!direct || !direct.workspaceId) return null
      const allPaths = items.map(function (it) { return it && it.path }).filter(function (p) { return typeof p === 'string' && p.length > 0 })
      const branchIds = [direct.workspaceId]
      let cur = direct
      const guard = new Set()
      while (cur && cur.workspaceId && !guard.has(cur.workspaceId)) {
        guard.add(cur.workspaceId)
        const parentPath = owningParentFolderOf(cur.path, allPaths)
        if (!parentPath) break
        let parent = null
        for (let i = 0; i < items.length; i++) if (items[i] && items[i].path === parentPath) { parent = items[i]; break }
        if (!parent || parent.workspaceId === cur.workspaceId) break
        branchIds.push(parent.workspaceId)
        cur = parent
      }
      return branchIds
    }

    function handoffTextFromGemini(reply) {
      const body = String(reply === null || reply === undefined ? '' : reply).replace(/\s+$/, '')
      if (!body.trim()) return ''
      return HANDOFF_GEMINI_HEADER + '\n\n' + body
    }

    function mergeDraftText(existing, incoming) {
      const inc = String(incoming === null || incoming === undefined ? '' : incoming)
      if (!inc) return String(existing || '')
      const prev = String(existing || '')
      if (!prev.trim()) return inc
      return prev.replace(/\s+$/, '') + '\n\n' + inc
    }

    function readNativeDraft(input) {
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
    function fillDeepSeekDraftWith(resolveSessions, sessionId, text, signal, timing) {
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

    // ---- v2.1 pure helpers: 「出差 DS」 remote status / polling / rows / text ----
    // Polling cadence for the LOCAL /dsh-relay/api/snapshot cache. Only local
    // same-origin requests; the backend does its own public-network throttling.
    // Returns milliseconds, or null when no timer should be scheduled.
    function remotePollDelay(employee, activeCount, available) {
      if (!available) return null
      const active = (Number(activeCount) || 0) > 0
      if (employee === 'intranet') return active ? REMOTE_POLL_ACTIVE_MS : REMOTE_POLL_IDLE_MS
      return active ? REMOTE_POLL_BACKGROUND_MS : null
    }

    function remoteLastTask(snapshot) {
      const tasks = snapshot && Array.isArray(snapshot.tasks) ? snapshot.tasks : []
      return tasks.length ? tasks[tasks.length - 1] : null
    }

    function remoteStateKey(state) {
      switch (state) {
        case 'pending': return 'remoteStatePending'
        case 'queued': return 'remoteStateQueued'
        case 'approved': return 'remoteStateApproved'
        case 'running': return 'remoteStateRunning'
        case 'uploading': return 'remoteStateUploading'
        case 'downloading': return 'remoteStateDownloading'
        case 'completed': return 'remoteStateCompleted'
        case 'failed': return 'remoteStateFailed'
        case 'denied': return 'remoteStateDenied'
        case 'expired': return 'remoteStateExpired'
        case 'cancelled': return 'remoteStateCancelled'
        default: return 'remoteStateUnknown'
      }
    }

    function remoteTypeKey(type) {
      switch (type) {
        case 'task': return 'remoteTypeTask'
        case 'pull': return 'remoteTypePull'
        case 'push': return 'remoteTypePush'
        case 'secret': return 'remoteTypeSecret'
        default: return 'remoteTypeOther'
      }
    }

    // Left rail status dot priority for the third employee:
    // unconfigured/hidden => gray; pending > active > recent failure > online
    // idle (green) > offline/unknown/unchecked (gray). "Recent failure" = the
    // last task of the current session is failed/denied/expired.
    function aggregateRemote(health, snapshot) {
      if (!health || health.available !== true) return { level: 'offline', key: 'remoteStatusUnchecked' }
      if (health.configured === false) return { level: 'offline', key: 'remoteStatusUnconfigured' }
      const pending = snapshot && Array.isArray(snapshot.pending) ? snapshot.pending : []
      if (pending.length > 0) return { level: 'warn', key: 'remoteStatusPending' }
      const active = !!(snapshot && Number(snapshot.active_count) > 0)
      if (active) return { level: 'busy', key: 'remoteStatusActive' }
      const last = remoteLastTask(snapshot)
      if (last && REMOTE_FAILED_STATES.indexOf(last.state) !== -1) return { level: 'error', key: 'remoteStatusFailed' }
      const conn = snapshot && snapshot.connectivity ? snapshot.connectivity.state : ''
      if (conn === 'online') return { level: 'ok', key: 'remoteStatusOnline' }
      if (conn === 'offline') return { level: 'offline', key: 'remoteStatusOffline' }
      return { level: 'offline', key: snapshot ? 'remoteStatusUnknown' : 'remoteStatusUnchecked' }
    }

    function remoteSnippet(value, n) {
      const text = oneLine(value)
      const max = n || 48
      return text.length > max ? text.slice(0, max - 1) + '…' : text
    }

    function remoteRowBusy(snapshot, sessionId) {
      if (!snapshot) return false
      // Per-session busy only: never use the global active_count (it includes
      // other local sessions and ownerless pull/push/secret requests), and do
      // not only look at the last task: an earlier pending/active task still
      // means this session has remote work in flight.
      const tasks = Array.isArray(snapshot.tasks) ? snapshot.tasks : []
      if (tasks.some(function (t) { return t && REMOTE_ACTIVE_STATES.indexOf(t.state) !== -1 })) return true
      const pending = Array.isArray(snapshot.pending) ? snapshot.pending : []
      return !!(sessionId && pending.some(function (p) { return p && p.caller_session_id === sessionId }))
    }

    function remoteTaskTimeMs(task) {
      const ms = task && task.created_at ? Date.parse(task.created_at) : NaN
      return Number.isFinite(ms) ? ms : 0
    }

    // Merge task-like objects by id; callers give existing tasks, new records
    // (oldest -> newest by created_at) and pending task items (authoritative
    // pending overwrites matching ids). Output is ordered oldest -> newest.
    function mergeRemoteTaskLists(prevTasks, recordTasks, pendingTasks) {
      const byId = new Map()
      const seqById = new Map()
      let seq = 0
      const add = function (task, overwrite) {
        if (!task || typeof task !== 'object') return
        const id = typeof task.id === 'string' && task.id ? task.id : ''
        if (!id) return
        if (!byId.has(id)) {
          byId.set(id, Object.assign({}, task))
          seqById.set(id, seq++)
        } else if (overwrite) {
          byId.set(id, Object.assign({}, byId.get(id), task))
        }
      }
      ;(Array.isArray(prevTasks) ? prevTasks : []).forEach(function (t) { add(t, false) })
      const records = (Array.isArray(recordTasks) ? recordTasks : []).slice().sort(function (a, b) {
        const ta = remoteTaskTimeMs(a)
        const tb = remoteTaskTimeMs(b)
        if (ta !== tb) return ta - tb
        return String((a && a.id) || '').localeCompare(String((b && b.id) || ''))
      })
      records.forEach(function (r) { add(r, true) })
      const pending = (Array.isArray(pendingTasks) ? pendingTasks : []).slice().sort(function (a, b) {
        return remoteTaskTimeMs(a) - remoteTaskTimeMs(b)
      })
      pending.forEach(function (p) { add(p, true) })
      return Array.from(byId.keys()).map(function (id) {
        return { task: byId.get(id), seq: seqById.get(id) }
      }).sort(function (a, b) {
        const ta = remoteTaskTimeMs(a.task)
        const tb = remoteTaskTimeMs(b.task)
        if (ta !== tb) return ta - tb
        return a.seq - b.seq
      }).map(function (x) { return x.task })
    }

    function remoteStaleIdleTasks(tasks) {
      if (!Array.isArray(tasks)) return tasks
      return tasks.map(function (t) {
        if (t && REMOTE_ACTIVE_STATES.indexOf(t.state) !== -1) return Object.assign({}, t, { state: 'unknown' })
        return t
      })
    }

    // Consume one snapshot for the session list cache. The selected session
    // keeps the complete snapshot; every other caller surviving in records
    // (type==='task') or global pending gets its own scoped tasks/pending merged
    // by id, without being overwritten by the current session's task list.
    // active_count===0 is global proof that no non-current cached row is busy,
    // so those rows are forced idle and their stale active tasks become unknown
    // (never fabricated as completed). Sessions absent from both records and
    // pending are never newly invented.
    function mergeRemoteKnown(known, json, currentSid) {
      if (!known || typeof known.get !== 'function' || typeof known.set !== 'function' || !json) return
      const sid = typeof currentSid === 'string' ? currentSid : ''
      if (sid) known.set(sid, { snapshot: json, busy: remoteRowBusy(json, sid) })
      const activeCount = Number(json.active_count) || 0
      const pendingAll = Array.isArray(json.pending) ? json.pending : []
      const pendingByCaller = new Map()
      pendingAll.forEach(function (p) {
        const cid = p && typeof p.caller_session_id === 'string' && p.caller_session_id ? p.caller_session_id : ''
        if (!cid || cid === sid) return
        if (!pendingByCaller.has(cid)) pendingByCaller.set(cid, [])
        pendingByCaller.get(cid).push(p)
      })
      const recordsByCaller = new Map()
      const records = Array.isArray(json.records) ? json.records : []
      records.forEach(function (r) {
        if (!r || r.type !== 'task') return
        const cid = typeof r.caller_session_id === 'string' && r.caller_session_id ? r.caller_session_id : ''
        if (!cid || cid === sid) return
        if (!recordsByCaller.has(cid)) recordsByCaller.set(cid, [])
        recordsByCaller.get(cid).push(r)
      })
      const callers = new Set()
      recordsByCaller.forEach(function (v, k) { callers.add(k) })
      pendingByCaller.forEach(function (v, k) { callers.add(k) })
      callers.forEach(function (caller) {
        const prevEntry = known.get(caller)
        const prevSnap = prevEntry && prevEntry.snapshot ? prevEntry.snapshot : {}
        const prevTasks = Array.isArray(prevSnap.tasks) ? prevSnap.tasks : []
        const callerPending = pendingByCaller.get(caller) || []
        const pendingTasks = callerPending.filter(function (p) { return p && p.type === 'task' })
        let mergedTasks = mergeRemoteTaskLists(prevTasks, recordsByCaller.get(caller) || [], pendingTasks)
        let busy
        if (activeCount === 0) {
          // Global idle: never leave another cached session spinning, and avoid
          // a stale "running" summary when no newer record resolved that task.
          mergedTasks = remoteStaleIdleTasks(mergedTasks)
          busy = false
        } else {
          busy = null
        }
        const nextSnap = Object.assign({}, prevSnap, {
          tasks: mergedTasks,
          pending: callerPending,
          active_count: activeCount,
        })
        if (json.connectivity && typeof json.connectivity === 'object') nextSnap.connectivity = json.connectivity
        if (busy === null) busy = remoteRowBusy(nextSnap, caller)
        known.set(caller, { snapshot: nextSnap, busy: busy })
      })
      if (activeCount === 0) {
        known.forEach(function (entry, key) {
          if (key === sid || callers.has(key) || !entry) return
          const prevSnap = entry.snapshot || {}
          const prevTasks = Array.isArray(prevSnap.tasks) ? prevSnap.tasks : []
          const nextTasks = remoteStaleIdleTasks(prevTasks)
          const changed = nextTasks.some(function (t, i) { return t !== prevTasks[i] })
          known.set(key, {
            snapshot: changed ? Object.assign({}, prevSnap, { tasks: nextTasks }) : prevSnap,
            busy: false,
          })
        })
      }
    }

    // One-line summary for the session list when the selected employee is
    // 「出差 DS」. Uses only whitelisted task/pending fields.
    function remoteRowSummary(snapshot, sessionId, t) {
      if (!snapshot) return t('remoteNoTasks')
      const tasks = Array.isArray(snapshot.tasks) ? snapshot.tasks : []
      const pending = Array.isArray(snapshot.pending) ? snapshot.pending : []
      const matchingPending = pending.filter(function (p) { return p && p.caller_session_id === sessionId })
      const last = tasks.length ? tasks[tasks.length - 1] : null
      if (last && last.state === 'pending') {
        const text = remoteSnippet(last.title || last.user_text || last.progress || t('remoteTypeTask'), 40)
        return t('remoteSummaryPending', { text: text })
      }
      if (matchingPending.length) {
        const p = matchingPending[0]
        const text = remoteSnippet(p.title || p.user_text || t(remoteTypeKey(p.type)), 40)
        return t('remoteSummaryPending', { text: text })
      }
      if (last) {
        const state = String(last.state || '')
        const base = last.title || last.user_text || t('remoteTypeTask')
        if (state === 'queued') return t('remoteSummaryQueued', { text: remoteSnippet(last.progress || base, 40) })
        if (REMOTE_ACTIVE_STATES.indexOf(state) !== -1) return t('remoteSummaryRunning', { text: remoteSnippet(last.progress || base, 40) })
        if (state === 'completed') return t('remoteSummaryCompleted', { text: remoteSnippet(last.result || base, 40) })
        if (state === 'failed') return t('remoteSummaryFailed', { text: remoteSnippet(last.error || last.progress || base, 40) })
        if (state === 'denied') return t('remoteSummaryDenied', { text: remoteSnippet(last.error || last.progress || base, 40) })
        if (state === 'expired') return t('remoteSummaryExpired', { text: remoteSnippet(last.error || last.progress || base, 40) })
        return t('remoteSummaryUnknown', { text: remoteSnippet(base, 40) })
      }
      if (snapshot.session && snapshot.session.pending_new_session === true) return t('remoteSummaryPendingNew')
      return t('remoteNoTasks')
    }

    // Remaining whole minutes for a pending item (from expires_in_seconds, else
    // expires_at - now); null when no timing information is present.
    function remoteRemainingMinutes(item, now) {
      if (!item) return null
      if (Number.isFinite(item.expires_in_seconds)) return Math.max(0, Math.ceil(item.expires_in_seconds / 60))
      const exp = item.expires_at ? Date.parse(item.expires_at) : NaN
      if (Number.isFinite(exp)) return Math.max(0, Math.ceil((exp - now) / 60000))
      return null
    }

    // Remaining milliseconds for an in-memory verification code; null when the
    // expiry is unknown (never auto-expire a code without an expires_at).
    function remoteCodeRemainingMs(entry, now) {
      if (!entry || !entry.expires_at) return null
      const exp = Date.parse(entry.expires_at)
      if (!Number.isFinite(exp)) return null
      return exp - now
    }

    function formatRemoteCountdown(ms) {
      const total = Math.max(0, Math.ceil(ms / 1000))
      const h = Math.floor(total / 3600)
      const m = Math.floor((total % 3600) / 60)
      const s = total % 60
      return h > 0 ? h + ':' + pad2(m) + ':' + pad2(s) : m + ':' + pad2(s)
    }

    function remoteNeedsFold(text, maxChars, maxLines) {
      const value = String(text === null || text === undefined ? '' : text)
      const chars = maxChars || REMOTE_FOLD_CHARS
      const lines = maxLines || REMOTE_FOLD_LINES
      if (value.length > chars) return true
      return value.split(/\r?\n/).length > lines
    }

    function remoteFoldPreview(text, maxChars, maxLines) {
      const value = String(text === null || text === undefined ? '' : text)
      const chars = maxChars || REMOTE_FOLD_CHARS
      const lines = maxLines || REMOTE_FOLD_LINES
      if (!remoteNeedsFold(value, chars, lines)) return value
      const parts = value.split(/\r?\n/)
      if (parts.length > lines) return parts.slice(0, lines).join('\n') + '…'
      return value.slice(0, chars) + '…'
    }

    // Drop in-memory verification codes once their request is no longer in
    // snapshot.pending. A snapshot generated before the code was created may
    // still list the old pending set, so never prune against a stale snapshot.
    function pruneRemoteCodes(codes, snapshot) {
      if (!codes || typeof codes.forEach !== 'function' || typeof codes.delete !== 'function') return false
      if (!snapshot || !Array.isArray(snapshot.pending)) return false
      const pendingIds = new Set()
      snapshot.pending.forEach(function (p) { if (p && typeof p.id === 'string' && p.id) pendingIds.add(p.id) })
      const generatedMs = Date.parse(snapshot.generated_at || '')
      let changed = false
      const drop = []
      codes.forEach(function (entry, requestId) {
        if (pendingIds.has(requestId)) return
        if (Number.isFinite(generatedMs) && entry && Number.isFinite(entry.createdAt) && generatedMs < entry.createdAt - 1000) return
        drop.push(requestId)
      })
      drop.forEach(function (id) { codes.delete(id); changed = true })
      return changed
    }

    // v2.1 remote POST helper. Only same-origin /dsh-relay/api/*; every POST
    // carries content-type JSON + the non-simple x-dsh-employee-center header.
    // Error extraction priority: json.message > json.error > controlled fallback.
    function postJsonRemote(url, body) {
      const init = {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'content-type': 'application/json', accept: 'application/json', 'x-dsh-employee-center': '1' },
        body: JSON.stringify(body || {}),
      }
      return fetch(url, init).then(function (res) {
        return res.json().catch(function () { return null }).then(function (json) {
          if (!res.ok || !json || json.ok !== true) {
            const err = new Error('remote api error')
            err.name = 'RemoteApiError'
            err.status = res.status
            let message = ''
            if (json) {
              if (typeof json.message === 'string' && json.message) message = json.message
              else if (typeof json.error === 'string' && json.error) message = json.error
            }
            err.serverMessage = message ? message.slice(0, 300) : ''
            err.code = json && typeof json.code === 'string' && json.code
              ? json.code
              : (json && typeof json.error === 'string' ? json.error : '')
            throw err
          }
          return json
        })
      }).catch(function (e) {
        if (e && (e.name === 'RemoteApiError' || e.name === 'AbortError')) throw e
        const err = new Error('network')
        err.name = 'RemoteNetworkError'
        err.serverMessage = ''
        throw err
      })
    }

    function remoteErrorText(t, err, fallbackKey) {
      if (err && typeof err.serverMessage === 'string' && err.serverMessage) return err.serverMessage.slice(0, 300)
      return t(fallbackKey)
    }

    // Connectivity-related failures (and the explicit offline/unconfigured
    // guards) should trigger an immediate local snapshot reload so the topbar
    // offline pill/status follows the backend cache; ordinary validation
    // errors (400 BAD_REQUEST etc.) must not cause extra network calls.
    function remoteErrorNeedsRefresh(err) {
      if (!err) return false
      if (err.name === 'RemoteNetworkError') return true
      if (err.status === 0 || err.status === 502 || err.status === 503 || err.status === 504) return true
      const code = typeof err.code === 'string' ? err.code.toUpperCase() : ''
      return code === 'REMOTE_UNAVAILABLE' || code === 'NOT_CONFIGURED' || code === 'OFFLINE' || code === 'REMOTE_OFFLINE'
    }

    // ---- v3 G2 pure helpers: group routing / messages / memory / ids ----
    function groupIsPlainObject(v) {
      return !!v && typeof v === 'object' && !Array.isArray(v)
    }

    function groupEscapeRe(str) {
      return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    }

    function groupKeywordHits(textLower, keywords) {
      const hits = []
      if (!Array.isArray(keywords)) return hits
      for (let i = 0; i < keywords.length; i++) {
        const kw = keywords[i]
        if (typeof kw !== 'string') continue
        const k = kw.trim()
        if (!k) continue
        if (textLower.indexOf(k.toLowerCase()) !== -1) hits.push(k)
      }
      return hits
    }

    // v22: provider-level aliases so `@gpt` / `@codex` / `@ChatGPT` all reach
    // the codex member regardless of its configured display name. Mirrors
    // group-store.js memberMentionAliases (case-insensitive de-dupe).
    function groupMemberMentionAliases(member) {
      const out = []
      const seen = {}
      const push = function (value) {
        if (typeof value !== 'string') return
        const s = value.trim()
        if (!s) return
        const key = s.toLowerCase()
        if (seen[key]) return
        seen[key] = true
        out.push(s)
      }
      if (!member) return out
      push(member.id)
      push(member.displayName)
      if (member.provider === 'codex') { push('gpt'); push('codex'); push('ChatGPT') }
      return out
    }

    // Mirrors group-store.js matchesExplicitLeadMention: only sentence-leading
    // `ChatGPT，...` / `gpt：...` / `codex, ...` and `让 gpt ...` / `让 ChatGPT ...`
    // (optional 请/麻烦 prefix) are explicit calls. Plain body mentions never are.
    function groupExplicitLeadMention(textStr, aliases) {
      if (!textStr || !Array.isArray(aliases) || !aliases.length) return false
      const alts = aliases.map(groupEscapeRe).join('|')
      if (new RegExp('^\\s*(?:' + alts + ')\\s*[,，:：]', 'i').test(textStr)) return true
      if (new RegExp('^\\s*(?:请|麻烦)?\\s*让\\s*(?:' + alts + ')(?=$|[\\s,，:：]|[^A-Za-z0-9_-])', 'i').test(textStr)) return true
      return false
    }

    // v22 mention highlighting: split plain text into text / mention segments
    // for the known member aliases plus the built-in ChatGPT aliases. Only an
    // exact `@alias` token at a word boundary is highlighted (e-mails stay plain).
    function groupMentionSegments(text, members) {
      const s = text === null || text === undefined ? '' : String(text)
      if (!s) return []
      const aliases = []
      const seen = {}
      const addAlias = function (value) {
        const a = String(value === null || value === undefined ? '' : value).trim()
        const k = a.toLowerCase()
        if (!a || seen[k]) return
        seen[k] = true
        aliases.push(a)
      }
      addAlias('gpt'); addAlias('codex'); addAlias('ChatGPT')
      ;(Array.isArray(members) ? members : []).forEach(function (m) {
        groupMemberMentionAliases(m).forEach(addAlias)
      })
      aliases.sort(function (a, b) { return b.length - a.length })
      if (!aliases.length) return [{ type: 'text', text: s }]
      const re = new RegExp('@(?:' + aliases.map(groupEscapeRe).join('|') + ')(?=$|[\\s,，。；;、:!！?？]|[^A-Za-z0-9_-])', 'gi')
      const out = []
      let last = 0
      let m
      while ((m = re.exec(s))) {
        if (m.index > last) out.push({ type: 'text', text: s.slice(last, m.index) })
        out.push({ type: 'mention', text: m[0] })
        last = m.index + m[0].length
        if (re.lastIndex === m.index) re.lastIndex += 1
      }
      if (last < s.length) out.push({ type: 'text', text: s.slice(last) })
      return out.length ? out : [{ type: 'text', text: s }]
    }

    // UI-side mirror of G1 group-store.js resolveRoute (same order / regex /
    // fallback / intranet-channel rules). The backend remains authoritative;
    // this is only for the Composer predicted chips. groupPreviewRoute(group,
    // text) is the two-arg auto preview; optional override mirrors the G1
    // manual override branch (used when the chips are manually edited).
    function groupPreviewRoute(group, text, override) {
      const members = group && Array.isArray(group.members) ? group.members : []
      const enabled = members.filter(function (m) { return m && m.enabled !== false })
      const enabledById = new Map(enabled.map(function (m) { return [m.id, m] }))
      const deepseekMember = enabled.find(function (m) { return m.provider === 'deepseek' }) || null
      const textStr = text === null || text === undefined ? '' : String(text)
      const textLower = textStr.toLowerCase()
      const intranetHits = groupKeywordHits(textLower, group && Array.isArray(group.intranetKeywords) ? group.intranetKeywords : GROUP_DEFAULT_INTRANET_KEYWORDS)
      const buildChannels = function (calledIds, forceDsChannel) {
        const channels = {}
        for (let i = 0; i < calledIds.length; i++) {
          const id = calledIds[i]
        const m = enabledById.get(id)
        if (!m) continue
        if (m.provider === 'deepseek') channels[id] = forceDsChannel || m.defaultChannel || 'local'
        else channels[id] = m.defaultChannel || groupProviderDefaultChannel(m.provider)
        }
        return channels
      }
      if (override && groupIsPlainObject(override)) {
        const reqMembers = Array.isArray(override.members) ? override.members : null
        if (!reqMembers || reqMembers.length === 0) {
          return { callMode: 'mention', called: [], channels: {}, intranetNeeded: false, routeReason: [], keywords: {}, error: 'INVALID_OVERRIDE' }
        }
        const unique = []
        for (let i = 0; i < reqMembers.length; i++) {
          const id = reqMembers[i]
          if (typeof id !== 'string' || !enabledById.has(id)) {
            return { callMode: 'mention', called: [], channels: {}, intranetNeeded: false, routeReason: [], keywords: {}, error: 'INVALID_OVERRIDE' }
          }
          if (unique.indexOf(id) === -1) unique.push(id)
        }
        let dsChan = null
        if (override.deepseekChannel !== undefined) {
          if (override.deepseekChannel !== 'local' && override.deepseekChannel !== 'intranet') {
            return { callMode: 'mention', called: [], channels: {}, intranetNeeded: false, routeReason: [], keywords: {}, error: 'INVALID_OVERRIDE' }
          }
          dsChan = override.deepseekChannel
        }
        const channels = buildChannels(unique, dsChan)
        const intranetNeeded = !!(deepseekMember && channels[deepseekMember.id] === 'intranet')
        return {
          callMode: intranetNeeded && unique.length === 1 ? 'channel' : 'mention',
          called: unique,
          channels: channels,
          intranetNeeded: intranetNeeded,
          routeReason: ['用户手动指定本轮成员'],
          keywords: {},
        }
      }
      if (!enabled.length) {
        return { callMode: 'fallback', called: [], channels: {}, intranetNeeded: false, routeReason: [], keywords: {}, error: 'NO_AVAILABLE_MEMBER' }
      }
      const hasAllMention = /(?:^|[\s,，。；;、])@(?:all|全员)(?=$|[\s,，。；;、:!！?？])/i.test(textStr)
      const hasIntranetMention = /(?:^|[\s,，。；;、])@(?:出差\s*ds|内网\s*ds|内网)(?=$|[\s,，。；;、:!！?？]|[^\x00-\x7f])/i.test(textStr)
        || /@(?:出差\s*DS|内网\s*DS)/i.test(textStr)
      const mentionedEnabled = []
      const ignoredMentions = []
      const atMentioned = []
      const leadMentioned = []
      for (let i = 0; i < members.length; i++) {
        const m = members[i]
        if (!m) continue
        const aliases = groupMemberMentionAliases(m)
        const atHit = aliases.some(function (alias) {
          const re = new RegExp('@' + groupEscapeRe(alias) + '(?=$|[\\s,，。；;、:!！?？]|[^A-Za-z0-9_-])', 'i')
          return re.test(textStr)
        })
        const leadHit = !atHit && groupExplicitLeadMention(textStr, aliases)
        if (!atHit && !leadHit) continue
        if (m.enabled !== false) {
          if (mentionedEnabled.indexOf(m.id) === -1) mentionedEnabled.push(m.id)
          if (atHit && atMentioned.indexOf(m.id) === -1) atMentioned.push(m.id)
          if (leadHit && leadMentioned.indexOf(m.id) === -1) leadMentioned.push(m.id)
        } else {
          ignoredMentions.push(m.displayName || m.id)
        }
      }
      const routeReason = []
      const keywordsMap = {}
      if (hasAllMention) {
        const called = enabled.map(function (m) { return m.id })
        const intranetNeeded = !!(deepseekMember && (hasIntranetMention || intranetHits.length > 0))
        routeReason.push('显式 @all / @全员')
        if (intranetNeeded) routeReason.push(hasIntranetMention ? '显式指定出差 DS 内网通道' : '命中内网关键词：' + intranetHits.join('、'))
        return { callMode: 'all', called: called, channels: buildChannels(called, intranetNeeded ? 'intranet' : 'local'), intranetNeeded: intranetNeeded, routeReason: routeReason, keywords: keywordsMap, ignoredMentions: ignoredMentions }
      }
      if (mentionedEnabled.length > 0 || hasIntranetMention || ignoredMentions.length > 0) {
        const called = mentionedEnabled.slice()
        let intranetNeeded = false
        if (hasIntranetMention) {
          if (deepseekMember) {
            if (called.indexOf(deepseekMember.id) === -1) called.unshift(deepseekMember.id)
            intranetNeeded = true
            routeReason.push('显式 @出差DS / @内网，使用 DeepSeek 内网通道')
          } else {
            ignoredMentions.push('DeepSeek(内网)')
          }
        }
        if (mentionedEnabled.length > 0) {
          const mentionNameOf = function (id) { const m = enabledById.get(id) || members.find(function (x) { return x && x.id === id }); return m && m.displayName ? m.displayName : id }
          if (atMentioned.length > 0) routeReason.push('显式 @ ' + atMentioned.map(mentionNameOf).join('、'))
          if (leadMentioned.length > 0) routeReason.push('显式点名 ' + leadMentioned.map(mentionNameOf).join('、'))
        }
        if (!called.length) {
          return { callMode: 'mention', called: [], channels: {}, intranetNeeded: false, routeReason: routeReason, keywords: keywordsMap, ignoredMentions: ignoredMentions, error: 'NO_AVAILABLE_MEMBER' }
        }
        if (!called.some(function (id) { const m = enabledById.get(id); return m && m.provider === 'deepseek' }) && intranetHits.length > 0) {
          routeReason.push('检测到内网关键词但未指定 DeepSeek（如需内网执行请 @DeepSeek 或 @出差 DS）')
        }
        const callMode = hasIntranetMention && mentionedEnabled.length === 0 ? 'channel' : 'mention'
        return { callMode: callMode, called: called, channels: buildChannels(called, intranetNeeded ? 'intranet' : 'local'), intranetNeeded: intranetNeeded, routeReason: routeReason, keywords: keywordsMap, ignoredMentions: ignoredMentions }
      }
      // v22: explicit review phrases ("复核/二次排查/交叉验证/两家都看") call
      // the two coding mains together (DeepSeek + ChatGPT; falls back to
      // pairing whichever coding main exists with Gemini). Mirrors
      // group-runner.js applyExplicitCrossReviewRoute.
      if (/(复核|二次排查|交叉验证|两家都看|交叉评审|相互评审|独立评审|交叉复核|互相评审|相互复核|二次核查|交叉检查|cross[- ]review|independent review|second review|second opinion|both review)/i.test(textStr)) {
        const dsCross = enabled.find(function (m) { return m.provider === 'deepseek' }) || null
        const cxCross = enabled.find(function (m) { return m.provider === 'codex' }) || null
        const gmCross = enabled.find(function (m) { return m.provider === 'gemini' }) || null
        let crossPair = []
        if (dsCross && cxCross) crossPair = [dsCross, cxCross]
        else if (dsCross && gmCross) crossPair = [dsCross, gmCross]
        else if (cxCross && gmCross) crossPair = [cxCross, gmCross]
        if (crossPair.length >= 2) {
          const crossChosen = enabled.filter(function (m) { return crossPair.indexOf(m) !== -1 })
          const crossCalled = crossChosen.map(function (m) { return m.id })
          const crossIntranet = !!(dsCross && (hasIntranetMention || intranetHits.length > 0))
          routeReason.push('显式要求复核/交叉验证：' + crossChosen.map(function (m) { return m.displayName || m.id }).join(' + ') + ' 共同参与')
          return { callMode: 'fallback', called: crossCalled, channels: buildChannels(crossCalled, crossIntranet ? 'intranet' : 'local'), intranetNeeded: crossIntranet, routeReason: routeReason, keywords: keywordsMap }
        }
      }
      // Slim routing: no keyword auto-call. Without @ only the default
      // member(s) run (DeepSeek in the default template); intranet keywords
      // may only switch the default DeepSeek's channel.
      const defaults = enabled.filter(function (m) { return m.defaultCall === true }).map(function (m) { return m.id })
      const fallback = defaults.length > 0 ? defaults : [enabled[0].id]
      let intranetNeeded = false
      if (intranetHits.length > 0 && deepseekMember && fallback.indexOf(deepseekMember.id) !== -1) {
        intranetNeeded = true
        routeReason.push('命中内网关键词（' + intranetHits.slice(0, 4).join('、') + '），DeepSeek 走内网通道')
      }
      routeReason.push('未点名，由默认成员 ' + fallback.map(function (id) { const m = enabledById.get(id); return m && m.displayName ? m.displayName : id }).join('、') + ' 负责')
      return { callMode: 'fallback', called: fallback, channels: buildChannels(fallback, intranetNeeded ? 'intranet' : 'local'), intranetNeeded: intranetNeeded, routeReason: routeReason, keywords: keywordsMap }
    }

    function groupRouteReasonArray(value) {
      if (Array.isArray(value)) return value.filter(function (x) { return typeof x === 'string' && x.trim() }).map(function (x) { return x.trim() })
      if (typeof value === 'string' && value.trim()) return [value.trim()]
      return []
    }

    function groupCallModeKey(mode) {
      if (mode === 'auto') return 'groupCallModeAuto'
      if (mode === 'fallback') return 'groupCallModeFallback'
      if (mode === 'channel') return 'groupCallModeChannel'
      if (mode === 'all') return 'groupCallModeAll'
      return 'groupCallModeMention'
    }

    function groupStatusKey(status) {
      switch (status) {
        case 'queued': return 'groupStatusQueued'
        case 'running': return 'groupStatusRunning'
        case 'pending_approval': return 'groupStatusPendingApproval'
        case 'needs_user': return 'groupStatusNeedsUser'
        case 'failed': return 'groupStatusFailed'
        case 'timeout': return 'groupStatusTimeout'
        case 'cancelled': return 'groupStatusCancelled'
        case 'done': return 'groupStatusDone'
        case 'partial': return 'groupStatusPartial'
        case 'waiting_handoff': return 'groupStatusWaitingHandoff'
        case 'needs_handoff': return 'groupStatusNeedsHandoff'
        case 'skipped': return 'groupStatusSkipped'
        default: return 'groupStatusUnknown'
      }
    }

    function groupRouteErrorKey(code) {
      if (code === 'NO_AVAILABLE_MEMBER') return 'groupRouteNoAvailable'
      if (code === 'NO_DEFAULT_MEMBER') return 'groupRouteNoDefault'
      if (code === 'INVALID_OVERRIDE') return 'groupRouteInvalidOverride'
      return 'groupRouteErrorUnknown'
    }

    function groupModelMembers(group) {
      const list = group && Array.isArray(group.members) ? group.members : []
      return list.filter(function (m) { return m && GROUP_ACTIVE_MODEL_PROVIDERS.indexOf(m.provider) !== -1 })
    }

    function groupMemberAvatarKind(member) {
      if (member && member.provider === 'gemini') return 'gemini'
      if (member && (member.provider === 'codex' || member.id === 'codex')) return 'codex'
      if (member && (member.provider === 'deepseek' || member.id === 'deepseek')) return 'deepseek'
      return 'deepseek'
    }

    function groupMemberDmEmployee(member, meta) {
      if (member && member.channel === 'intranet') return 'intranet'
      if ((meta && meta.provider === 'gemini') || (member && member.memberId === 'gemini')) return 'gemini'
      if ((meta && meta.provider === 'codex') || (member && (member.memberId === 'codex' || member.channel === 'codex'))) return 'codex'
      return 'deepseek'
    }

    // v20 Phase 1b: parse slim group-sync / synthesis headers injected into a
    // member unified DM session S so the Gemini DM view can fold them cleanly.
    function parseGroupSyncPrompt(rawText) {
      const text = typeof rawText === 'string' ? rawText : ''
      if (!text) return null
      if (text.indexOf('[群聊整合]') === 0) {
        const lines = text.split(/\r?\n/)
        const memberCount = lines.slice(1).filter(function (l) { return l.trim().indexOf('- ') === 0 }).length
        return { kind: 'synthesis', hasConfig: false, hasMemory: false, deltaCount: memberCount, header: text, body: '' }
      }
      if (text.indexOf('[群聊设定') !== 0 && text.indexOf('[共享记忆]') !== 0 && text.indexOf('[群聊同步]') !== 0) {
        return null
      }
      const blocks = text.split(/\r?\n\r?\n/)
      const headerBlocks = []
      let hasConfig = false
      let hasMemory = false
      let deltaCount = 0
      let idx = 0
      while (idx < blocks.length) {
        const b = blocks[idx]
        if (b.indexOf('[群聊设定') === 0) { hasConfig = true; headerBlocks.push(b); idx += 1 }
        else if (b.indexOf('[共享记忆]') === 0) { hasMemory = true; headerBlocks.push(b); idx += 1 }
        else if (b.indexOf('[群聊同步]') === 0) {
          deltaCount += b.split(/\r?\n/).slice(1).filter(function (l) { return l.trim().indexOf('- ') === 0 }).length
          headerBlocks.push(b)
          idx += 1
        } else {
          break
        }
      }
      if (!headerBlocks.length) return null
      return {
        kind: 'group',
        hasConfig: hasConfig,
        hasMemory: hasMemory,
        deltaCount: deltaCount,
        header: headerBlocks.join('\n\n'),
        body: blocks.slice(idx).join('\n\n'),
      }
    }

    function groupProviderDefaultChannel(provider) {
      if (provider === 'deepseek') return 'local'
      if (provider === 'gemini') return 'agy'
      if (provider === 'codex') return 'codex'
      return 'local'
    }

    function groupProviderAllowedChannels(provider) {
      if (provider === 'deepseek') return ['local', 'intranet']
      if (provider === 'gemini') return ['agy']
      if (provider === 'codex') return ['codex']
      return ['local']
    }

    function groupProviderLabel(provider) {
      if (provider === 'deepseek') return 'DeepSeek'
      if (provider === 'gemini') return 'Gemini'
      if (provider === 'codex') return 'ChatGPT'
      return String(provider || '')
    }

    function isGroupSynthesisRoleName(name) {
      return typeof name === 'string' && /·整合$/.test(name)
    }

    function groupSynthesisExecutorOf(synth) {
      if (synth && synth.executor === 'gemini') return 'gemini'
      if (synth && synth.executor === 'codex') return 'codex'
      return 'deepseek'
    }

    function groupNormalizeEffortChoice(value) {
      if (typeof value !== 'string') return null
      const v = value.trim().toLowerCase()
      return v === 'normal' || v === 'high' ? v : null
    }

    function groupActiveRunsOf(group) {
      if (!group || typeof group !== 'object') return []
      if (Array.isArray(group.activeRuns) && group.activeRuns.length) {
        return group.activeRuns.filter(function (r) { return r && r.id })
      }
      if (group.activeRun && group.activeRun.id) return [group.activeRun]
      return []
    }

    function groupActiveBusyMembers(activeRuns) {
      const busy = new Set()
      ;(Array.isArray(activeRuns) ? activeRuns : []).forEach(function (r) {
        if (!r) return
        const members = Array.isArray(r.members) ? r.members : []
        members.forEach(function (m) {
          if (!m || !m.memberId) return
          const st = m.status || ''
          if (st === 'running' || st === 'queued' || st === 'needs_user' || st === 'waiting_handoff') busy.add(m.memberId)
        })
      })
      return busy
    }

    function groupSynthesisRoleName(provider) {
      return (provider === 'gemini' ? 'Gemini' : (provider === 'codex' ? 'ChatGPT' : 'DeepSeek')) + '·整合'
    }

    function groupRunHasMemberMessage(messages, runId, member) {
      if (!Array.isArray(messages) || !runId || !member) return false
      const mid = member.memberId || member.id || ''
      return messages.some(function (m) {
        return m && m.role === 'member' && m.runId === runId && m.memberId === mid && !isGroupSynthesisRoleName(m.roleName)
          && (!member.channel || !m.channel || m.channel === member.channel)
      })
    }

    function groupRunHasSynthesisMessage(messages, runId) {
      if (!Array.isArray(messages) || !runId) return false
      return messages.some(function (m) { return m && m.runId === runId && m.role === 'member' && isGroupSynthesisRoleName(m.roleName) })
    }

    // v17 P2: pure citation-list update used by GroupWorkspace; the same max
    // (GROUP_CITED_MAX = 8) is enforced by the backend quoteMaxExplicit limit.
    function groupUpdateCitations(prev, msgOrRef, max) {
      const list = Array.isArray(prev) ? prev : []
      const limit = Number.isFinite(Number(max)) && Number(max) > 0 ? Math.floor(Number(max)) : GROUP_CITED_MAX
      if (!msgOrRef || typeof msgOrRef.id !== 'string' || !msgOrRef.id) return { items: list, action: 'none' }
      const id = msgOrRef.id
      if (list.some(function (x) { return x && x.id === id })) {
        return { items: list.filter(function (x) { return !x || x.id !== id }), action: 'removed' }
      }
      if (list.length >= limit) return { items: list, action: 'limit' }
      const isMsg = typeof msgOrRef.role === 'string'
      const displayName = isMsg
        ? (msgOrRef.role === 'user' ? '用户' : (msgOrRef.displayName || msgOrRef.roleName || msgOrRef.memberId || '成员'))
        : (msgOrRef.displayName || '')
      const excerpt = String(msgOrRef.excerpt || msgOrRef.text || '').replace(/\s+/g, ' ').trim().slice(0, 80)
      return { items: list.concat([{ id: id, displayName: displayName, excerpt: excerpt }]), action: 'added' }
    }

    function groupParseList(value) {
      const raw = Array.isArray(value) ? value : String(value === null || value === undefined ? '' : value).split(/[,，\n]/)
      const out = []
      raw.forEach(function (x) {
        if (typeof x !== 'string') return
        const s = x.trim()
        if (s && out.indexOf(s) === -1) out.push(s)
      })
      return out
    }

    function groupTitleFromMessage(text) {
      const s = String(text === null || text === undefined ? '' : text)
      const lines = s.split(/\r?\n/)
      for (let i = 0; i < lines.length; i++) {
        const t = lines[i].replace(/\s+/g, ' ').trim()
        if (t) return t.slice(0, 80)
      }
      return ''
    }

    function groupContentFromMessage(text) {
      return String(text === null || text === undefined ? '' : text).slice(0, 4000)
    }

    function groupMakeRequestId() {
      try {
        if (typeof crypto !== 'undefined' && crypto && typeof crypto.randomUUID === 'function') return 'req-' + crypto.randomUUID()
      } catch (e) { /* ignore */ }
      return 'req-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12)
    }

    function groupMemoryScopeAllowed(memory, groupId) {
      if (!memory) return false
      return memory.scope === 'global' || (!!groupId && memory.scope === 'group:' + groupId)
    }

    // ---- v4 G4.0: user-profile memory + preflight normalization ----
    function groupMemoryKindIsProfile(kind) {
      return GROUP_PROFILE_KINDS.indexOf(kind) !== -1
    }

    function groupMemoryConfidence(memory) {
      return memory && memory.confidence === 'inferred' ? 'inferred' : 'confirmed'
    }

    function groupMemoryOriginKey(origin) {
      switch (origin) {
        case 'manual': return 'groupMemoryOriginManual'
        case 'auto': return 'groupMemoryOriginAuto'
        case 'preflight': return 'groupMemoryOriginPreflight'
        case 'bot': return 'groupMemoryOriginBot'
        default: return ''
      }
    }

    // v4 G4.1: only the short mode token reaches the client; full system
    // instructions live solely on the Host and are never embedded/rendered here.
    function groupToneModeOf(group) {
      return group && group.toneMode === 'casual' ? 'casual' : 'work'
    }

    // ---- v4 G4.2 pure effort preview (mirrors the Host effort policy) ----
    // Quoted literal-output segments are excluded from keyword scanning only;
    // length still counts the original text (including quotes) with whitespace
    // removed, matching what is actually sent.
    function groupEffortStripQuoted(text) {
      return String(text === null || text === undefined ? '' : text)
        .replace(/「[^」]*」|『[^』]*』|“[^”]*”|"[^"]*"|'[^']*'/g, ' ')
    }

    function groupEffortKeywordHits(strippedText) {
      const hits = []
      const seen = {}
      if (!GROUP_EFFORT_COMPLEX_KEYWORDS.length) return hits
      const re = new RegExp(GROUP_EFFORT_COMPLEX_KEYWORDS.map(groupEscapeRe).join('|'), 'gi')
      let m
      while ((m = re.exec(strippedText)) !== null) {
        const hit = m[0]
        const key = hit.toLowerCase()
        if (!seen[key]) { seen[key] = true; hits.push(hit) }
        if (m.index === re.lastIndex) re.lastIndex += 1
      }
      return hits
    }

    const GROUP_EFFORT_REPORT_DIR_RE = /docs[\\/]reports\b/i
    const GROUP_EFFORT_MD_PATH_RE = /[\w.\\/-]+\.md\b/i
    const GROUP_EFFORT_REPORT_PHRASES = ['按报告', '按方案', '参考报告', '接手实现']

    function groupEffortReasonText(reasonDetails) {
      if (!Array.isArray(reasonDetails)) return ''
      return reasonDetails.map(function (d) {
        if (!d) return ''
        if (d.type === 'explicit') return d.choice === 'high' ? '交接/显式指定高档位' : '交接/显式指定常规档位'
        if (d.type === 'keywords') return '关键词：' + (d.keywords || []).join('、')
        if (d.type === 'report') return '引用设计/报告文件'
        if (d.type === 'long') return '长文本（去空白 ' + d.chars + ' 字）'
        if (d.type === 'multi') return '多成员协作（受叫 ' + d.count + ' 人）'
        if (d.type === 'synthesis') return '预计多成员整合'
        return ''
      }).filter(Boolean).join('；')
    }

    function groupEffortReasonSummary(t, reasonDetails) {
      if (!Array.isArray(reasonDetails)) return ''
      return reasonDetails.map(function (d) {
        if (!d) return ''
        if (d.type === 'explicit') return t(d.choice === 'high' ? 'groupEffortReasonExplicitHigh' : 'groupEffortReasonExplicitNormal')
        if (d.type === 'keywords') return t('groupEffortReasonKeywords', { list: (d.keywords || []).join('、') })
        if (d.type === 'report') return t('groupEffortReasonReport')
        if (d.type === 'long') return t('groupEffortReasonLong', { n: d.chars })
        if (d.type === 'multi') return t('groupEffortReasonMulti', { n: d.count })
        if (d.type === 'synthesis') return t('groupEffortReasonSynthesis')
        return ''
      }).filter(Boolean).join('；')
    }

    function groupEffortPreview(group, text, options) {
      const g = group && typeof group === 'object' ? group : {}
      const opts = options && typeof options === 'object' ? options : {}
      const autoEffort = g.autoEffort !== false
      const rawText = text === null || text === undefined ? '' : String(text)
      const override = opts.override && groupIsPlainObject(opts.override) ? opts.override : undefined
      const route = groupPreviewRoute(g, rawText, override)
      const called = (Array.isArray(opts.called) ? opts.called : (Array.isArray(route.called) ? route.called : [])).filter(function (id) { return typeof id === 'string' })
      const calledCount = (typeof opts.calledCount === 'number' && isFinite(opts.calledCount)) ? Math.max(0, Math.floor(opts.calledCount)) : called.length
      const stripped = groupEffortStripQuoted(rawText)
      const explicitChoice = autoEffort ? groupNormalizeEffortChoice(opts.explicitEffort !== undefined ? opts.explicitEffort : (override ? override.effort : null)) : null
      const keywordHits = explicitChoice ? [] : groupEffortKeywordHits(stripped.toLowerCase())
      const compactLen = rawText.replace(/\s+/g, '').length
      const explicitSynth = opts.synthesisExpected === true
      const synthesisExpected = explicitSynth || (g.synthesis === true && calledCount >= 2)
      const reasonDetails = []
      let level
      if (explicitChoice) {
        level = explicitChoice === 'high' ? 'high' : 'low'
        reasonDetails.push({ type: 'explicit', choice: explicitChoice })
      } else {
        if (keywordHits.length) reasonDetails.push({ type: 'keywords', keywords: keywordHits.slice() })
        if (GROUP_EFFORT_REPORT_DIR_RE.test(stripped) || GROUP_EFFORT_MD_PATH_RE.test(stripped) || GROUP_EFFORT_REPORT_PHRASES.some(function (p) { return stripped.indexOf(p) !== -1 })) {
          reasonDetails.push({ type: 'report' })
        }
        if (compactLen >= 180) reasonDetails.push({ type: 'long', chars: compactLen })
        if (synthesisExpected) reasonDetails.push({ type: 'synthesis' })
        level = reasonDetails.length ? 'high' : 'low'
      }
      const reasons = reasonDetails.map(function (d) {
        if (d.type === 'explicit') return d.choice === 'high' ? '交接/显式指定高档位' : '交接/显式指定常规档位'
        if (d.type === 'keywords') return '关键词：' + d.keywords.join('、')
        if (d.type === 'report') return '引用设计/报告文件'
        if (d.type === 'long') return '长文本（去空白 ' + d.chars + ' 字）'
        if (d.type === 'multi') return '多成员协作（受叫 ' + d.count + ' 人）'
        return '预计多成员整合'
      })
      const deepseek = autoEffort ? (level === 'high' ? 'high' : 'low') : null
      const gemini = autoEffort ? (level === 'high' ? 'high' : 'medium') : null
      const synthesis = autoEffort ? 'high' : null
      const intranet = 'uncontrolled'
      const plan = { autoEffort: autoEffort, level: level, reasons: reasons.slice(), deepseek: deepseek, gemini: gemini, synthesis: synthesis, intranet: intranet }
      const members = called.map(function (id) {
        const meta = Array.isArray(g.members) ? g.members.find(function (m) { return m && m.id === id }) : null
        const channel = (route.channels && route.channels[id]) || (meta && meta.defaultChannel) || ''
        const provider = meta && meta.provider ? meta.provider : (id === 'gemini' ? 'gemini' : 'deepseek')
        let effort = ''
        if (channel === 'intranet' || (provider === 'deepseek' && channel === 'intranet')) effort = 'uncontrolled'
        else if (!autoEffort) effort = ''
          else if (provider === 'gemini') effort = gemini || ''
          else effort = deepseek || ''
        const lock = (!g.effortMode || g.effortMode === 'sticky') && g.effortLocks?.[id]
        const sticky = !!(lock && autoEffort && channel !== 'intranet' &&
          (lock.source === 'manual' || lock.level === 'high' || effort !== 'high'))
        if (sticky) effort = lock.level
        return { id: id, provider: provider, channel: channel, sticky: sticky, effort: effort, displayName: meta && meta.displayName ? meta.displayName : id }
      })
      return {
        autoEffort: autoEffort, level: level, reasons: reasons, reasonDetails: reasonDetails,
        deepseek: deepseek, gemini: gemini, synthesis: synthesis, intranet: intranet,
        plan: plan, called: called, calledCount: calledCount, synthesisExpected: synthesisExpected, members: members,
      }
    }

    function groupEffortPlanForRun(run) {
      return run && run.effortPlan && typeof run.effortPlan === 'object' && !Array.isArray(run.effortPlan) ? run.effortPlan : null
    }

    function groupEffortForMember(member, meta, plan) {
      if (!plan) return ''
      const channel = (member && member.channel) || ''
      if (channel === 'intranet' || (member && member.effort === 'uncontrolled')) return 'uncontrolled'
      if (plan.autoEffort === false) return 'inherit'
      const provider = meta && meta.provider ? meta.provider : ((member && (member.memberId === 'gemini' || member.id === 'gemini')) ? 'gemini' : 'deepseek')
      const explicit = member && typeof member.effort === 'string' ? member.effort : plan.byMember?.[member?.memberId]?.effort || ''
      if (provider === 'codex' || member?.memberId === 'codex') return explicit || plan.codex || ''
          if (provider === 'gemini') return explicit === 'high' ? 'high' : (explicit === 'medium' ? 'medium' : (plan.gemini === 'high' ? 'high' : 'medium'))
      return explicit === 'high' ? 'high' : (explicit === 'low' ? 'low' : (plan.deepseek === 'high' ? 'high' : 'low'))
    }

      function groupEffortSynthesisValue(synth, plan) {
        if (!plan) return ''
        if (plan.autoEffort === false) return 'inherit'
        if (synth?.effort) return synth.effort
        return 'high'
      }

    function groupEffortMemberBadgeText(t, displayName, channel, value) {
      if (!value) return ''
        if (channel === 'intranet') return displayName + ' · ' + t('groupEffortIntranetDefault')
        if (value === 'uncontrolled') return displayName + ' · ' + t('groupEffortUncontrolled')
      if (value === 'inherit') return displayName + ' · ' + t('groupEffortInherit')
      return displayName + ' · ' + value
    }

    function groupEffortSynthesisBadgeText(t, value) {
      if (!value) return ''
      return t('groupEffortSynthesis') + ' · ' + (value === 'inherit' ? t('groupEffortInherit') : (value === 'uncontrolled' ? t('groupEffortUncontrolled') : value))
    }

    function formatEffortPlanByMembers(t, plan, members) {
      const labels = { deepseek: 'DeepSeek', gemini: 'Gemini', codex: 'ChatGPT' }
      const list = members && members.length ? members : Object.keys(labels).filter(function (p) { return plan[p] }).map(function (provider) { return { provider: provider } })
      return list.filter(function (m) { return m && m.enabled !== false }).map(function (m) {
        const provider = m.provider || m.memberId || m.id
        const name = m.displayName || labels[provider] || provider
        const effort = m.channel === 'intranet' ? t('groupEffortIntranetDefault') : (plan.byMember?.[m.memberId || m.id]?.effort || plan[provider] || m.effort)
        return effort ? name + ' ' + effort : ''
      }).filter(Boolean).join(' / ')
    }

    function groupEffortPlanText(t, plan, members) {
      if (!plan) return ''
      if (plan.autoEffort === false) return t('groupEffortPlanOff')
      const summary = formatEffortPlanByMembers(t, plan, members)
      return summary ? t(plan.level === 'high' ? 'groupEffortPlanComplex' : 'groupEffortPlanNormal', { members: summary }) : ''
    }

    function groupEffortPreviewHeadline(t, preview) {
      if (!preview) return t('groupEffortPreviewNormal')
      if (preview.autoEffort === false) return t('groupEffortPreviewOff')
      return t(preview.level === 'high' ? 'groupEffortPreviewComplex' : 'groupEffortPreviewNormal')
    }

    function groupEffortWarningTitle(warning) {
      if (warning === null || warning === undefined) return ''
      return String(warning).replace(/\s+/g, ' ').trim().slice(0, 200)
    }

    // ---- v7 P0 pure helpers: memory exposure/slot + unified inbox formatting ----
    function groupMemoryExposureOf(memory) {
      return memory && memory.groupExposure === 'block' ? 'block' : 'allow'
    }

    function groupMemorySlotOf(memory) {
      const s = memory && typeof memory.slot === 'string' ? memory.slot.trim().toLowerCase() : ''
      return s || ''
    }

    function groupMemoryExposureLabel(t, memory) {
      return t(groupMemoryExposureOf(memory) === 'block' ? 'groupMemoryExposureBlock' : 'groupMemoryExposureAllow')
    }

    function groupInboxTypeKey(type) {
      if (type === 'remote_approval') return 'groupInboxTypeRemote'
      if (type === 'deepseek_needs_user') return 'groupInboxTypeNeedsUser'
      if (type === 'gemini_handoff') return 'groupInboxTypeHandoff'
      return ''
    }

    function groupInboxTypeLabel(t, type) {
      const key = groupInboxTypeKey(type)
      return key ? t(key) : String(type || '')
    }

    function groupInboxWhere(t, item) {
      const it = item || {}
      if (it.source === 'remote' && !it.groupId) return t('groupInboxWhereRemote')
      const name = typeof it.groupName === 'string' && it.groupName.trim() ? it.groupName.trim() : ''
      if (name) return t('groupInboxWhereGroup', { name: name })
      if (it.groupId) return String(it.groupId)
      return t('groupInboxWhereRemote')
    }

    function groupInboxWhen(t, item, nowMs) {
      const it = item || {}
      const now = Number.isFinite(nowMs) ? nowMs : Date.now()
      const exp = typeof it.expiresAt === 'number' ? it.expiresAt : (typeof it.expiresAt === 'string' && it.expiresAt ? Date.parse(it.expiresAt) : NaN)
      if (Number.isFinite(exp)) {
        const left = exp - now
        if (left <= 0) return t('groupInboxExpired')
        const mins = Math.max(1, Math.ceil(left / 60000))
        if (mins <= 1) return t('groupInboxExpiresSoon')
        return t('groupInboxExpiresIn', { n: mins })
      }
      const created = typeof it.createdAt === 'number' ? it.createdAt : (typeof it.createdAt === 'string' && it.createdAt ? Date.parse(it.createdAt) : NaN)
      if (Number.isFinite(created)) {
        const mins = Math.floor((now - created) / 60000)
        if (mins < 1) return t('groupInboxWaitUnderMinute')
        return t('groupInboxWaitMinutes', { n: mins })
      }
      return ''
    }

    function groupInboxSummaryOf(t, item) {
      const it = item || {}
      const preview = typeof it.taskPreview === 'string' ? it.taskPreview : ''
      const reason = typeof it.waitReason === 'string' ? it.waitReason : ''
      return reason || preview || groupInboxTypeLabel(t, it.type)
    }

    function getJsonSameOrigin(url, signal) {
      const init = { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } }
      if (signal) init.signal = signal
      return fetch(url, init).then(function (res) {
        return res.json().catch(function () { return null }).then(function (json) {
          if (!res.ok || !json || json.ok !== true) {
            const err = new Error('group api error')
            err.name = 'RemoteApiError'
            err.status = res.status
            let message = ''
            if (json) {
              if (typeof json.message === 'string' && json.message) message = json.message
              else if (typeof json.error === 'string' && json.error) message = json.error
            }
            err.serverMessage = message ? message.slice(0, 300) : ''
            err.code = json && typeof json.code === 'string' && json.code ? json.code : (json && typeof json.error === 'string' ? json.error : '')
            throw err
          }
          return json
        })
      }).catch(function (e) {
        if (e && (e.name === 'RemoteApiError' || e.name === 'AbortError')) throw e
        const err = new Error('network')
        err.name = 'RemoteNetworkError'
        err.serverMessage = ''
        throw err
      })
    }

    function statusInfo(status, t) {
      switch (status) {
        case 'running': return { cls: 'running', label: t('statusRunning') }
        case 'completed': return { cls: 'completed', label: t('statusCompleted') }
        case 'failed': return { cls: 'failed', label: t('statusFailed') }
        case 'cancelled': return { cls: 'cancelled', label: t('statusCancelled') }
        default: return { cls: 'idle', label: t('statusUnknown') }
      }
    }

    // DeepSeek session status (useSessionStatus -> Map<SessionId, SessionStatus>).
    function pendingKindOf(st) {
      const k = st && st.pendingInteraction && st.pendingInteraction.kind
      return k === 'approval' || k === 'question' || k === 'plan-review' ? k : ''
    }

    function dsCodeOfStatus(st) {
      const k = pendingKindOf(st)
      if (k === 'approval') return { level: 'warn', key: 'dsApproval' }
      if (k === 'question' || k === 'plan-review') return { level: 'warn', key: 'dsAnswer' }
      if (st && st.running) return { level: 'busy', key: 'dsWorking' }
      return { level: 'idle', key: 'dsIdle' }
    }

    function aggregateDeepSeek(ids, statuses) {
      let running = false
      let approval = false
      let answer = false
      if (statuses && typeof statuses.get === 'function') {
        for (let i = 0; i < ids.length; i++) {
          const st = statuses.get(ids[i])
          if (!st) continue
          const k = pendingKindOf(st)
          if (k === 'approval') approval = true
          else if (k === 'question' || k === 'plan-review') answer = true
          if (st.running) running = true
        }
      }
      if (approval) return { level: 'warn', key: 'dsApproval' }
      if (answer) return { level: 'warn', key: 'dsAnswer' }
      if (running) return { level: 'busy', key: 'dsWorking' }
      return { level: 'idle', key: 'dsIdle' }
    }

    function aggregateGemini(data, activeTurn, summaryRunning) {
      const s = data && data.status ? data.status : null
      const ownRunning = !!(s && (s.state === 'thinking' || s.state === 'tool'))
      const busy = ownRunning || !!activeTurn || !!summaryRunning
      if (busy) {
        if (s && s.state === 'tool') return { level: 'busy', key: 'gsTool' }
        if (s && s.state === 'thinking') return { level: 'busy', key: 'gsThinking' }
        return { level: 'busy', key: 'gsBusy' }
      }
      if (s && s.state === 'failed') return { level: 'error', key: 'gsFailed' }
      return { level: 'idle', key: 'gsIdle' }
    }

    function isRunningTurn(turn) { return !!(turn && turn.status === 'running') }

    function isSnapshotBusy(data) {
      if (!data) return false
      if (data.active_turn && data.active_turn.status === 'running') return true
      if (data.status && (data.status.state === 'thinking' || data.status.state === 'tool')) return true
      if (Array.isArray(data.turns)) {
        for (let i = 0; i < data.turns.length; i++) if (isRunningTurn(data.turns[i])) return true
      }
      // Legacy global snapshot shape.
      const meta = data.current_turn && data.current_turn.meta ? data.current_turn.meta : null
      if (meta && meta.status === 'running') return true
      if (Array.isArray(data.jobs)) {
        for (let i = 0; i < data.jobs.length; i++) if (data.jobs[i] && data.jobs[i].status === 'running') return true
      }
      return false
    }

    function toolsElapsedSeconds(tools, turn, now) {
      let sum = 0
      let any = false
      for (let i = 0; i < tools.length; i++) {
        const d = tools[i] && tools[i].duration_seconds
        if (Number.isFinite(d) && d >= 0) { sum += d; any = true }
      }
      if (any) return sum
      if (turn) {
        if (Number.isFinite(turn.duration_seconds) && turn.duration_seconds >= 0) return turn.duration_seconds
        const a = asDate(turn.started_at)
        const b = turn.finished_at ? asDate(turn.finished_at) : (turn.status === 'running' ? new Date(now) : null)
        if (a && b) return Math.max(0, (b.getTime() - a.getTime()) / 1000)
      }
      return null
    }

    function totalTokensOf(usage) {
      if (!usage || typeof usage !== 'object') return null
      const input = Number.isFinite(usage.input_tokens) ? Math.max(0, usage.input_tokens) : null
      const cacheRead = Number.isFinite(usage.cache_read_tokens) ? Math.max(0, usage.cache_read_tokens) : null
      const cacheWrite = Number.isFinite(usage.cache_write_tokens) ? Math.max(0, usage.cache_write_tokens) : null
      const output = Number.isFinite(usage.output_tokens) ? Math.max(0, usage.output_tokens) : null
      const reported = Number.isFinite(usage.total_tokens) ? Math.max(0, usage.total_tokens) : null
      // Align with DSH native StatsPills total (uncachedInput + cacheRead + cacheWrite + output):
      // agy reports total_tokens = input_tokens + output_tokens excluding cache_read_tokens,
      // so include cache_read/cache_write when reported omits them so dialog rows sum to the total.
      if (input !== null || cacheRead !== null || cacheWrite !== null || output !== null) {
        const partsTotal = (input || 0) + (cacheRead || 0) + (cacheWrite || 0) + (output || 0)
        if (reported === null) return partsTotal
        if ((cacheRead || 0) > 0 && reported <= (input || 0) + (output || 0)) return partsTotal
        return reported
      }
      return reported
    }

    function readLocal(key) {
      try {
        if (typeof localStorage === 'undefined') return null
        return localStorage.getItem(key)
      } catch (e) { return null }
    }

    function writeLocal(key, value) {
      try {
        if (typeof localStorage === 'undefined') return
        if (value === null || value === undefined) localStorage.removeItem(key)
        else localStorage.setItem(key, String(value))
      } catch (e) { /* storage unavailable: ignore */ }
    }

    function readCollapsed() { return readLocal(LS_COLLAPSED) === '1' }

    function readStoredModel() {
      const v = readLocal(LS_MODEL)
      for (let i = 0; i < MODEL_OPTIONS.length; i++) if (MODEL_OPTIONS[i].id === v) return v
      return DEFAULT_MODEL
    }

    const ERROR_TEXT_KEYS = {
      MESSAGE_TOO_LONG: 'errTooLong',
      SESSION_UNAVAILABLE: 'errUnavailable',
      RELAY_BUSY: 'errRelayBusy',
      RELAY_UNAVAILABLE: 'errRelayUnavailable',
      EMPTY_MESSAGE: 'errEmpty',
      NO_ACTIVE_TURN: 'errNoActive',
      NOT_OWNER: 'errNotOwner',
    }

    function makeApiError(json, status) {
      const code = json && typeof json.code === 'string' ? json.code : ''
      const msg = json && typeof json.message === 'string' ? json.message.slice(0, 300) : ''
      const err = new Error(msg || code || ('HTTP ' + status))
      err.name = 'ApiError'
      err.code = code
      err.serverMessage = msg
      return err
    }

    function friendlyError(t, err, fallbackKey) {
      if (err && err.code && ERROR_TEXT_KEYS[err.code]) return t(ERROR_TEXT_KEYS[err.code])
      if (err && err.serverMessage) return err.serverMessage
      return t(fallbackKey)
    }

    function postJson(url, body) {
      return fetch(url, {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'content-type': 'application/json', accept: 'application/json', 'x-dsh-employee-center': '1' },
        body: JSON.stringify(body),
      }).then(function (res) {
        return res.json().catch(function () { return null }).then(function (json) {
          if (!res.ok || !json || json.ok === false) throw makeApiError(json, res.status)
          return json
        })
      })
    }

    function copyText(text) {
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        return navigator.clipboard.writeText(text)
      }
      return Promise.reject(new Error('clipboard unavailable'))
    }

    // ---------------------------------------------------------------------
    // Hooks
    // ---------------------------------------------------------------------
    function useLocaleRevision(locale) {
      const pair = useState(0)
      const setRev = pair[1]
      useEffect(function () {
        if (!locale || typeof locale.subscribe !== 'function') return undefined
        return locale.subscribe(function () { setRev(function (v) { return v + 1 }) })
      }, [locale])
    }

    function selectSelf(snapshot) { return snapshot }

    // Standard hooks arrive as props named `use<Source>` (standardHookPropName).
    // They are selector hooks; a missing hook yields the defensive fallback.
    function useStd(props, name, selector, fallback) {
      const fn = props ? props[name] : null
      if (typeof fn === 'function') return fn(selector)
      return fallback
    }

    function useNow(active) {
      const pair = useState(function () { return Date.now() })
      const now = pair[0]
      const setNow = pair[1]
      useEffect(function () {
        if (!active) return undefined
        setNow(Date.now())
        const timer = setInterval(function () { setNow(Date.now()) }, 1000)
        return function () { clearInterval(timer) }
      }, [active])
      return now
    }

    // In-memory knowledge of which local sessions have a Gemini binding. Seeded
    // by the batch summary (GET /agy-panel/api/bindings_summary, overall refresh)
    // and supplemented by the selected session's snapshot while summary is
    // missing/failing. Kept in memory only; no native storage is written.
    const knownBindings = new Map()
    const knownBindingListeners = new Set()
    let knownBindingsVersion = 0
    // Timestamp of the last successful batch summary. While it is fresh,
    // summary owns bound/excerpt/running; snapshot rememberBinding only fills
    // in after the summary is missing, failed or older than 15s.
    let summaryActiveAt = 0

    function bindingSummaryIsFresh(now) {
      const at = now === undefined ? Date.now() : now
      return summaryActiveAt > 0 && (at - summaryActiveAt) < SUMMARY_FRESH_MS
    }

    function resetBindingSummaryClock() {
      summaryActiveAt = 0
    }

    function notifyKnownBindings() {
      knownBindingsVersion += 1
      knownBindingListeners.forEach(function (fn) {
        try { fn() } catch (e) { /* ignore listener errors */ }
      })
    }

    function normalizeBindingInfo(info) {
      const src = info || {}
      return {
        bound: src.bound === true,
        excerpt: excerptOf(src.excerpt),
        running: src.running === true,
        activeTurnId: typeof src.activeTurnId === 'string' && src.activeTurnId ? src.activeTurnId : null,
        updatedAt: typeof src.updatedAt === 'string' ? src.updatedAt : '',
        model: typeof src.model === 'string' ? src.model : '',
        conversationId: typeof src.conversationId === 'string' ? src.conversationId : '',
      }
    }

    function sameBindingInfo(a, b) {
      if (!a || !b) return false
      return a.bound === b.bound
        && a.excerpt === b.excerpt
        && a.running === b.running
        && a.activeTurnId === b.activeTurnId
        && a.updatedAt === b.updatedAt
        && a.model === b.model
        && a.conversationId === b.conversationId
    }

    function deriveKnownBinding(data) {
      const b = data && data.binding ? data.binding : null
      const turns = data && Array.isArray(data.turns) ? data.turns : []
      const last = turns.length ? turns[turns.length - 1] : null
      let excerpt = ''
      if (last) {
        const src = (typeof last.response === 'string' && last.response.trim()) ? last.response : (typeof last.user_text === 'string' ? last.user_text : '')
        excerpt = excerptOf(src)
      }
      const bound = turns.length > 0 || !!(b && (b.conversation_id || (Array.isArray(b.turn_ids) && b.turn_ids.length > 0)))
      const sessionId = data && data.session && typeof data.session.id === 'string' ? data.session.id : ''
      const at = data && data.active_turn && data.active_turn.status === 'running' ? data.active_turn : null
      const atMatch = !!(at && sessionId && at.dsh_session_id === sessionId)
      let runningTurn = null
      for (let i = 0; i < turns.length; i++) if (isRunningTurn(turns[i])) { runningTurn = turns[i]; break }
      const running = atMatch || !!runningTurn
      const activeTurnId = atMatch && at.turn_id ? String(at.turn_id) : (runningTurn && runningTurn.turn_id ? String(runningTurn.turn_id) : null)
      return {
        bound: bound,
        excerpt: excerpt,
        running: running,
        activeTurnId: activeTurnId,
        updatedAt: b && typeof b.updated_at === 'string' ? b.updated_at : '',
        model: (b && typeof b.model === 'string' && b.model) || (last && typeof last.model === 'string' ? last.model : ''),
        conversationId: b && typeof b.conversation_id === 'string' ? b.conversation_id : '',
      }
    }

    function rememberBinding(sessionId, info) {
      if (!sessionId) return
      // A fresh batch summary is authoritative: do not let the 2.5s snapshot
      // overwrite its bound/excerpt/running (avoids two-source jitter).
      if (bindingSummaryIsFresh()) return
      const next = normalizeBindingInfo(info)
      const prev = knownBindings.get(sessionId)
      // Never create entries for sessions that are not bound. For a previously
      // bound session that became unbound (e.g. /gemini --clear) drop its mark.
      if (!next.bound) {
        if (prev) {
          knownBindings.delete(sessionId)
          notifyKnownBindings()
        }
        return
      }
      if (prev) {
        if (!next.updatedAt && prev.updatedAt) next.updatedAt = prev.updatedAt
        if (!next.model && prev.model) next.model = prev.model
        if (!next.conversationId && prev.conversationId) next.conversationId = prev.conversationId
      }
      if (prev && sameBindingInfo(prev, next)) return
      knownBindings.set(sessionId, next)
      notifyKnownBindings()
    }

    // Overall refresh from the batch summary: only bound sessions are present,
    // so entries missing from the response are dropped (no stale marks).
    function applyBindingsSummary(json) {
      if (!json || json.ok !== true || !json.bindings || typeof json.bindings !== 'object' || Array.isArray(json.bindings)) return false
      const next = new Map()
      const keys = Object.keys(json.bindings)
      for (let i = 0; i < keys.length; i++) {
        const sid = keys[i]
        const b = json.bindings[sid]
        if (!sid || !b || b.bound !== true) continue
        next.set(sid, normalizeBindingInfo({
          bound: true,
          excerpt: typeof b.excerpt === 'string' ? b.excerpt : '',
          running: b.running === true,
          activeTurnId: typeof b.active_turn_id === 'string' ? b.active_turn_id : null,
          updatedAt: typeof b.updated_at === 'string' ? b.updated_at : '',
          model: typeof b.model === 'string' ? b.model : '',
          conversationId: typeof b.conversation_id === 'string' ? b.conversation_id : '',
        }))
      }
      let changed = next.size !== knownBindings.size
      if (!changed) {
        next.forEach(function (value, key) {
          if (!sameBindingInfo(knownBindings.get(key), value)) changed = true
        })
      }
      summaryActiveAt = Date.now()
      if (changed) {
        knownBindings.clear()
        next.forEach(function (value, key) { knownBindings.set(key, value) })
        notifyKnownBindings()
      }
      return true
    }

    function anyKnownRunning() {
      let busy = false
      knownBindings.forEach(function (info) {
        if (info && info.bound && (info.running || info.activeTurnId)) busy = true
      })
      return busy
    }

    function useKnownBindings() {
      const pair = useState(0)
      const bump = pair[1]
      useEffect(function () {
        const fn = function () { bump(function (v) { return v + 1 }) }
        knownBindingListeners.add(fn)
        return function () { knownBindingListeners.delete(fn) }
      }, [])
      return knownBindings
    }

    // Batch binding summary poll: visible only, every ~5s, silent fallback on
    // 404/failure (the selected snapshot's rememberBinding keeps working).
    function useBindingsSummary(active, refreshKey) {
      useEffect(function () {
        if (!active) return undefined
        let disposed = false
        let timer = null
        let controller = null
        let inFlight = false
        const isHidden = function () { return typeof document !== 'undefined' && document.visibilityState === 'hidden' }
        const clearTimer = function () { if (timer) { clearTimeout(timer); timer = null } }
        const schedule = function () {
          if (disposed) return
          clearTimer()
          timer = setTimeout(tick, SUMMARY_POLL_MS)
        }
        const tick = function () {
          if (disposed || inFlight || isHidden()) return
          clearTimer()
          inFlight = true
          controller = typeof AbortController !== 'undefined' ? new AbortController() : null
          const init = { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } }
          if (controller) init.signal = controller.signal
          fetch(BINDINGS_SUMMARY_URL, init).then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status)
            return res.json()
          }).then(function (json) {
            if (disposed) return
            inFlight = false
            if (json && json.ok === true) {
              let applied = false
              try { applied = applyBindingsSummary(json) } catch (e) { applied = false }
              if (!applied) resetBindingSummaryClock()
            } else resetBindingSummaryClock()
            schedule()
          }).catch(function (e) {
            if (disposed) return
            inFlight = false
            if (e && e.name === 'AbortError') return
            resetBindingSummaryClock()
            schedule()
          })
        }
        const onVisibility = function () {
          if (disposed) return
          if (isHidden()) { clearTimer(); return }
          // Coming back to the page: drop the old summary freshness so the
          // immediate tick runs, and let snapshot rememberBinding fill in
          // until that summary response arrives.
          resetBindingSummaryClock()
          tick()
        }
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
        tick()
        return function () {
          disposed = true
          clearTimer()
          if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
          if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
        }
      }, [active, refreshKey])
    }

    // Probe /dsh-relay/api/health once on mount. Only HTTP 200 + ok:true makes
    // the third employee visible; 404/anything else hides it silently.
    function useRemoteHealth() {
      const pair = useState(function () { return { checked: false, available: false, configured: true } })
      const health = pair[0]
      const setHealth = pair[1]
      const noncePair = useState(0)
      const nonce = noncePair[0]
      useEffect(function () {
        let disposed = false
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
        const init = { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } }
        if (controller) init.signal = controller.signal
        fetch(REMOTE_HEALTH_URL, init).then(function (res) {
          if (!res || res.status !== 200) throw new Error('HTTP ' + (res ? res.status : '?'))
          return res.json()
        }).then(function (json) {
          if (disposed) return
          if (json && json.ok === true) setHealth({ checked: true, available: true, configured: json.configured !== false })
          else setHealth({ checked: true, available: false, configured: false })
        }).catch(function () {
          if (disposed) return
          setHealth({ checked: true, available: false, configured: false })
        })
        return function () {
          disposed = true
          if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
        }
      }, [nonce])
      return {
        health: health,
        hide: function () { setHealth({ checked: true, available: false, configured: false }) },
        recheck: function () { setNonce(function (v) { return v + 1 }) },
      }
    }

    // Remote snapshot polling (ONLY the same-origin local /dsh-relay/api/snapshot).
    // - chosen employee 'intranet': active_count>0 -> 2s, idle -> 4.5s
    // - other employees: only continue at 8s while the last snapshot had
    //   active_count>0; once active_count===0 (or when never active) stop.
    // - hidden page: timer cleared + in-flight aborted; visible: immediate tick.
    // - 404: call onUnavailable (hide the third employee silently); other errors
    //   keep the old data and surface a controlled error.
    // - selectedId/employee/nonce change -> immediate fetch.
    function useRemoteSnapshot(sessionId, employee, available, onSnapshot, onUnavailable) {
      const sid = typeof sessionId === 'string' ? sessionId : ''
      const avail = !!available
      const stPair = useState(function () { return { key: sid, data: null, error: null, loading: false } })
      const st = stPair[0]
      const setSt = stPair[1]
      const noncePair = useState(0)
      const nonce = noncePair[0]
      const setNonce = noncePair[1]
      const dataRef = useRef(null)
      const prevNonceRef = useRef(nonce)
      const callbacksRef = useRef({ onSnapshot: onSnapshot, onUnavailable: onUnavailable })
      callbacksRef.current.onSnapshot = onSnapshot
      callbacksRef.current.onUnavailable = onUnavailable

      useEffect(function () {
        setSt(function (prev) {
          if (prev.key === sid) return prev
          return { key: sid, data: null, error: null, loading: avail }
        })
      }, [sid, avail])

      useEffect(function () {
        if (!avail) return undefined
        let disposed = false
        let timer = null
        let controller = null
        let inFlight = false
        const currentSid = sid
        const isHidden = function () { return typeof document !== 'undefined' && document.visibilityState === 'hidden' }
        const clearTimer = function () { if (timer) { clearTimeout(timer); timer = null } }
        const lastActiveCount = function () { return dataRef.current ? (Number(dataRef.current.active_count) || 0) : 0 }
        const schedule = function () {
          if (disposed) return
          clearTimer()
          const delay = remotePollDelay(employee, lastActiveCount(), avail)
          if (delay !== null) timer = setTimeout(tick, delay)
        }
        const tick = function () {
          if (disposed || inFlight || isHidden()) return
          clearTimer()
          inFlight = true
          controller = typeof AbortController !== 'undefined' ? new AbortController() : null
          const url = REMOTE_SNAPSHOT_URL + (currentSid ? '?dsh_session_id=' + encodeURIComponent(currentSid) : '')
          const init = { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } }
          if (controller) init.signal = controller.signal
          fetch(url, init).then(function (res) {
            return res.json().catch(function () { return null }).then(function (json) {
              if (res.status === 404) {
                const err = new Error('HTTP 404')
                err.status = 404
                throw err
              }
              if (!res.ok) {
                const msg = json && (json.message || json.error)
                const err = new Error(msg ? String(msg) : ('HTTP ' + res.status))
                err.status = res.status
                throw err
              }
              if (!json || json.ok !== true) {
                const msg = json && (json.message || json.error)
                throw new Error(msg ? String(msg) : 'bad remote snapshot')
              }
              return json
            })
          }).then(function (json) {
            if (disposed) return
            inFlight = false
            dataRef.current = json
            setSt({ key: currentSid, data: json, error: null, loading: false })
            try {
              if (typeof callbacksRef.current.onSnapshot === 'function') callbacksRef.current.onSnapshot(json, currentSid)
            } catch (e) { /* cache/code bookkeeping must not break polling */ }
            schedule()
          }).catch(function (e) {
            if (disposed) return
            inFlight = false
            if (e && e.name === 'AbortError') return
            if (e && e.status === 404) {
              try {
                if (typeof callbacksRef.current.onUnavailable === 'function') callbacksRef.current.onUnavailable()
              } catch (err) { /* ignore */ }
              return
            }
            const msg = String((e && e.message) || e || '读取失败').slice(0, 240)
            setSt(function (prev) {
              return { key: currentSid, data: prev.key === currentSid ? prev.data : null, error: msg, loading: false }
            })
            schedule()
          })
        }
        const onVisibility = function () {
          if (disposed) return
          if (isHidden()) {
            clearTimer()
            if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
            return
          }
          // Only the selected intranet view, or a previously active snapshot
          // whose active_count is still >0, may resume polling on visible.
          // Merely having a selected session / no local snapshot is NOT reason
          // enough (it would keep the backend viewer window alive for nobody).
          if (employee === 'intranet' || lastActiveCount() > 0) tick()
        }
        const nonceChanged = prevNonceRef.current !== nonce
        prevNonceRef.current = nonce
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
        const immediate = nonceChanged || employee === 'intranet'
        // Show "loading" only when a fetch is actually going to happen (or a
        // previously active background poll is scheduled). Switching sessions
        // while the third employee is NOT selected and last active_count===0
        // must not fetch at all.
        if (immediate || lastActiveCount() > 0) {
          setSt(function (prev) {
            if (prev.key === currentSid && prev.data) return prev
            return { key: currentSid, data: null, error: null, loading: true }
          })
        }
        if (immediate) tick()
        else schedule()
        return function () {
          disposed = true
          clearTimer()
          if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
          if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
        }
      }, [avail, sid, employee, nonce])

      const current = st.key === sid ? st : { key: sid, data: null, error: null, loading: avail }
      return {
        data: current.data,
        error: current.error,
        loading: !!current.loading && !current.data,
        reload: function () { setNonce(function (n) { return n + 1 }) },
        applyConnectivity: function (connectivity) {
          if (!connectivity || typeof connectivity !== 'object') return
          if (dataRef.current) dataRef.current = Object.assign({}, dataRef.current, { connectivity: connectivity })
          setSt(function (prev) {
            if (prev.key !== sid || !prev.data) return prev
            return Object.assign({}, prev, { data: Object.assign({}, prev.data, { connectivity: connectivity }) })
          })
        },
      }
    }

    // v3 G2 group snapshot polling: only while active (group mode), selected
    // group present (or briefly without a group to fetch the list/default),
    // and document visible. 1s recursive setTimeout, in-flight de-duped,
    // hidden clears timer + aborts, visible ticks immediately. Old group data
    // is never overwritten by loading/error states.
    function useGroupSnapshot(active, groupId, refreshKey, sourceSessionId, title) {
      const activeBool = !!active
      const gid = typeof groupId === 'string' ? groupId : ''
      const sourceId = typeof sourceSessionId === 'string' ? sourceSessionId : ''
      const titleText = typeof title === 'string' ? title : ''
      const pair = useState(function () { return { groups: [], group: null, capabilities: null, loading: false, error: null, errorStatus: 0, initialized: false } })
      const st = pair[0]
      const setSt = pair[1]
      const gidRef = useRef(gid)
      gidRef.current = gid
      useEffect(function () {
        if (!activeBool) return undefined
        let disposed = false
        let timer = null
        let controller = null
        let inFlight = false
        let reqSeq = 0
        const isHidden = function () { return typeof document !== 'undefined' && document.visibilityState === 'hidden' }
        const clearTimer = function () { if (timer) { clearTimeout(timer); timer = null } }
        const schedule = function () {
          if (disposed) return
          clearTimer()
          timer = setTimeout(tick, GROUP_POLL_MS)
        }
        const tick = function () {
          if (disposed || inFlight || isHidden()) return
          clearTimer()
          inFlight = true
          const seq = ++reqSeq
          controller = typeof AbortController !== 'undefined' ? new AbortController() : null
          const query = []
          if (gid) query.push('group_id=' + encodeURIComponent(gid))
          if (sourceId) query.push('source_session_id=' + encodeURIComponent(sourceId))
          if (titleText) query.push('title=' + encodeURIComponent(titleText))
          const url = GROUP_SNAPSHOT_URL + (query.length ? '?' + query.join('&') : '')
          Promise.resolve().then(function () {
            return getJsonSameOrigin(url, controller ? controller.signal : undefined)
          }).then(function (json) {
            if (disposed || seq !== reqSeq) return
            inFlight = false
            controller = null
            setSt(function (prev) {
              return {
                groups: Array.isArray(json.groups) ? json.groups : prev.groups,
                group: json.group && typeof json.group === 'object' ? json.group : prev.group,
                capabilities: json.capabilities && typeof json.capabilities === 'object' ? json.capabilities : prev.capabilities,
                loading: false,
                error: null,
                errorStatus: 0,
                initialized: true,
              }
            })
            schedule()
          }).catch(function (e) {
            if (disposed || seq !== reqSeq) return
            inFlight = false
            controller = null
            if (e && e.name === 'AbortError') return
            const msg = (e && e.serverMessage) || ''
            setSt(function (prev) {
              return Object.assign({}, prev, {
                loading: false,
                error: msg,
                errorStatus: (e && e.status) || 0,
                initialized: true,
              })
            })
            schedule()
          })
        }
        const onVisibility = function () {
          if (disposed) return
          if (isHidden()) {
            clearTimer()
            reqSeq += 1
            inFlight = false
            if (controller) { try { controller.abort() } catch (e) { /* ignore */ } controller = null }
            return
          }
          tick()
        }
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
        setSt(function (prev) { return Object.assign({}, prev, { loading: true, error: null, errorStatus: 0 }) })
        tick()
        return function () {
          disposed = true
          reqSeq += 1
          clearTimer()
          if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
          if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
        }
      }, [activeBool, gid, refreshKey, sourceId, titleText])
      return st
    }

    // v20 Phase 2: on-demand read-only DM progress fetcher. Never polls on a
    // timer; fires only when entering group mode, switching rooms, after an
    // active group run finishes (refreshTrigger), or on manual refresh().
    function useGroupDmProgress(active, groupId, anchorSessionId, refreshTrigger) {
      const activeBool = !!active
      const gid = typeof groupId === 'string' ? groupId : ''
      const anchor = typeof anchorSessionId === 'string' ? anchorSessionId : ''
      const pair = useState(function () {
        return { groupId: '', items: [], partial: false, sinceMs: 0, loading: false, error: '' }
      })
      const st = pair[0]
      const setSt = pair[1]
      const manualPair = useState(0)
      const manualSeq = manualPair[0]
      const setManualSeq = manualPair[1]
      const forceRefreshRef = useRef(false)
      const refresh = function () {
        forceRefreshRef.current = true
        setManualSeq(function (n) { return n + 1 })
      }
      useEffect(function () {
        if (!activeBool || !gid || !anchor) {
          setSt(function (prev) {
            if (!prev.items.length && !prev.loading && !prev.partial && prev.groupId === gid) return prev
            return { groupId: gid, items: [], partial: false, sinceMs: 0, loading: false, error: '' }
          })
          return undefined
        }
        let disposed = false
        const forceRefresh = forceRefreshRef.current
        forceRefreshRef.current = false
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
        setSt(function (prev) {
          if (prev.groupId !== gid) return { groupId: gid, items: [], partial: false, sinceMs: 0, loading: true, error: '' }
          return Object.assign({}, prev, { loading: true, error: '' })
        })
        const query = [
          'group_id=' + encodeURIComponent(gid),
          'anchor_session_id=' + encodeURIComponent(anchor),
        ]
        if (forceRefresh) query.push('refresh=1')
        const url = GROUP_DM_PROGRESS_URL + '?' + query.join('&')
        Promise.resolve().then(function () {
          return getJsonSameOrigin(url, controller ? controller.signal : undefined)
        }).then(function (json) {
          if (disposed) return
          const items = json && Array.isArray(json.items) ? json.items : []
          setSt({
            groupId: gid,
            items: items,
            partial: !!(json && json.partial),
            sinceMs: Number(json && json.sinceMs) || 0,
            loading: false,
            error: '',
          })
        }).catch(function (e) {
          if (disposed || (e && e.name === 'AbortError')) return
          setSt(function (prev) {
            return Object.assign({}, prev, {
              groupId: gid,
              loading: false,
              error: (e && e.serverMessage) || '',
            })
          })
        })
        return function () {
          disposed = true
          if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
        }
      }, [activeBool, gid, anchor, refreshTrigger, manualSeq])
      return {
        groupId: st.groupId,
        items: st.items,
        partial: st.partial,
        sinceMs: st.sinceMs,
        loading: st.loading,
        error: st.error,
        refresh: refresh,
      }
    }

    // v8 room metadata + internal hidden-session blacklist. Polls slowly while
    // visible so running/waiting badges on other rooms stay current without a
    // second 1s loop; the selected room still uses useGroupSnapshot.
    function useRoomsSnapshot(active, refreshKey) {
      const activeBool = !!active
      const pair = useState({ rooms: [], hiddenSessionIds: [], loading: false, error: '', initialized: false })
      const st = pair[0]
      const setSt = pair[1]
      useEffect(function () {
        if (!activeBool) return undefined
        let disposed = false
        let timer = null
        let inFlight = false
        let controller = null
        const isHidden = function () { return typeof document !== 'undefined' && document.visibilityState === 'hidden' }
        const clearTimer = function () { if (timer) { clearTimeout(timer); timer = null } }
        const schedule = function () { if (!disposed) { clearTimer(); timer = setTimeout(tick, 4000) } }
        const tick = function () {
          if (disposed || inFlight || isHidden()) return
          clearTimer()
          inFlight = true
          controller = typeof AbortController !== 'undefined' ? new AbortController() : null
          Promise.resolve().then(function () { return getJsonSameOrigin(ROOMS_SNAPSHOT_URL, controller ? controller.signal : undefined) }).then(function (json) {
            if (disposed) return
            inFlight = false
            controller = null
            setSt({
              rooms: Array.isArray(json && json.rooms) ? json.rooms : [],
              hiddenSessionIds: Array.isArray(json && json.hiddenSessionIds) ? json.hiddenSessionIds.filter(function (x) { return typeof x === 'string' && x }) : [],
              loading: false,
              error: '',
              initialized: true,
            })
            schedule()
          }, function (e) {
            if (disposed) return
            inFlight = false
            controller = null
            if (e && e.name === 'AbortError') return
            setSt(function (prev) { return Object.assign({}, prev, { loading: false, error: (e && e.serverMessage) || '', initialized: true }) })
            schedule()
          })
        }
        const onVisibility = function () {
          if (disposed) return
          if (isHidden()) { clearTimer(); if (controller) { try { controller.abort() } catch (e) { /* ignore */ } controller = null } inFlight = false; return }
          tick()
        }
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
        setSt(function (prev) { return Object.assign({}, prev, { loading: true, error: '' }) })
        tick()
        return function () {
          disposed = true
          clearTimer()
          if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
          if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
        }
      }, [activeBool, refreshKey])
      return st
    }

    function snapshotUrl(sessionId, legacy, turnId) {
      if (legacy || !sessionId) {
        return '/agy-panel/api/snapshot' + (turnId ? '?turn_id=' + encodeURIComponent(turnId) : '')
      }
      return '/agy-panel/api/snapshot?dsh_session_id=' + encodeURIComponent(sessionId)
    }

    // Single snapshot polling hook (both the employee center and the right pane).
    // Visible pages only; running -> 1s, idle -> 2.5s; AbortController + cleanup;
    // errors keep the previous data and surface an error string.
    function useSessionSnapshot(dshSessionId, active, options) {
      const opts = options || {}
      const legacy = !!opts.legacy
      const turnId = opts.turnId ? String(opts.turnId) : ''
      const fast = !!opts.fast
      const sessionKey = String(dshSessionId || '')
      const key = sessionKey + (legacy ? '|legacy|' + turnId : '')
      const stPair = useState(function () { return { id: key, data: null, error: null, loading: true } })
      const st = stPair[0]
      const setSt = stPair[1]
      const noncePair = useState(0)
      const nonce = noncePair[0]
      const setNonce = noncePair[1]

      useEffect(function () {
        setSt(function (prev) {
          if (prev.id === key) return prev
          return { id: key, data: null, error: null, loading: true }
        })
      }, [key])

      useEffect(function () {
        if (!active) return undefined
        let disposed = false
        let timer = null
        let controller = null
        let inFlight = false
        let lastData = null
        const url = snapshotUrl(dshSessionId, legacy, turnId)
        const isHidden = function () { return typeof document !== 'undefined' && document.visibilityState === 'hidden' }
        const clearTimer = function () {
          if (timer) { clearTimeout(timer); timer = null }
        }
        const schedule = function () {
          if (disposed) return
          clearTimer()
          const ms = (fast || isSnapshotBusy(lastData)) ? POLL_RUNNING_MS : POLL_IDLE_MS
          timer = setTimeout(tick, ms)
        }
        const tick = function () {
          if (disposed || inFlight || isHidden()) return
          clearTimer()
          inFlight = true
          controller = typeof AbortController !== 'undefined' ? new AbortController() : null
          const init = { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } }
          if (controller) init.signal = controller.signal
          fetch(url, init).then(function (res) {
            return res.json().catch(function () { return null }).then(function (json) {
              if (!res.ok) {
                const msg = json && (json.message || json.error)
                throw new Error(msg ? String(msg) : ('HTTP ' + res.status))
              }
              if (!json || json.ok === false) {
                const msg = json && (json.message || json.error)
                throw new Error(msg ? String(msg) : 'bad snapshot')
              }
              return json
            })
          }).then(function (json) {
            if (disposed) return
            inFlight = false
            lastData = json
            setSt({ id: key, data: json, error: null, loading: false })
            try {
              if (json && json.session && typeof json.session.id === 'string' && json.session.id) {
                rememberBinding(json.session.id, deriveKnownBinding(json))
              }
            } catch (e) { /* binding memory must never break the view */ }
            schedule()
          }).catch(function (e) {
            if (disposed) return
            inFlight = false
            if (e && e.name === 'AbortError') return
            const msg = String((e && e.message) || e || '读取失败').slice(0, 240)
            setSt(function (prev) {
              return { id: key, data: prev.id === key ? prev.data : null, error: msg || '读取失败', loading: false }
            })
            schedule()
          })
        }
        const onVisibility = function () {
          if (disposed) return
          if (isHidden()) { clearTimer(); return }
          tick()
        }
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
        tick()
        return function () {
          disposed = true
          clearTimer()
          if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
          if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
        }
      }, [key, nonce, active, fast])

      const current = st.id === key ? st : { id: key, data: null, error: null, loading: true }
      return {
        data: current.data,
        error: current.error,
        loading: !!current.loading && !current.data,
        reload: function () { setNonce(function (n) { return n + 1 }) },
      }
    }

    // ---------------------------------------------------------------------
    // Shared visual primitives
    // ---------------------------------------------------------------------
    function EyeGlyph(props) {
      const size = (props && props.size) || 14
      return h('svg', { width: size, height: size, viewBox: '0 0 36 36', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M4.5 18C7.6 11.4 13 9 18 9C23 9 28.4 11.4 31.5 18C28.4 24.6 23 27 18 27C13 27 7.6 24.6 4.5 18Z', stroke: 'currentColor', strokeWidth: 2.6, strokeLinejoin: 'round' }),
        h('circle', { cx: 18, cy: 18, r: 4.4, fill: 'currentColor' }))
    }

    function EmployeesGlyph(props) {
      const size = (props && props.size) || 18
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true },
        h('circle', { cx: 8.5, cy: 8.6, r: 3.1, stroke: 'currentColor', strokeWidth: 1.8 }),
        h('path', { d: 'M3.2 18.7c.5-2.9 2.6-4.5 5.3-4.5s4.8 1.6 5.3 4.5', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' }),
        h('circle', { cx: 16.3, cy: 9.5, r: 2.3, stroke: 'currentColor', strokeWidth: 1.7 }),
        h('path', { d: 'M15.3 14.2c2.7-.3 4.8 1.2 5.4 4.1', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' }))
    }

    function Spinner(props) {
      return h('span', { className: 'ec-spin' + (props && props.small ? ' ec-spin--sm' : ''), 'aria-hidden': true })
    }

    function AgySpinner() {
      return h('span', { className: 'agy-spinner', 'aria-hidden': true })
    }

    function StatusDot(props) {
      const level = props.level || 'idle'
      const px = props.size || 9
      const cls = (level === 'busy' || props.spinning === true) ? 'busy'
        : level === 'error' ? 'error'
          : level === 'warn' ? 'warn'
            : level === 'ok' ? 'ok'
              : level === 'offline' ? 'offline' : 'idle'
      return h('span', {
        className: 'ec-statusdot ec-statusdot--' + cls,
        style: { width: (px + 4) + 'px', height: (px + 4) + 'px' },
        title: props.label || '',
        role: 'img',
        'aria-label': props.label || '',
      })
    }

    function Avatar(props) {
      const emp = employeeById(props.kind) || EMPLOYEES[0]
      const size = props.size || 40
      const radius = props.radius !== undefined ? props.radius : Math.max(6, Math.round(size * 0.3))
      const badgePx = Math.max(12, Math.round(size * 0.4))
      const brokenPair = useState(false)
      const broken = brokenPair[0]
      const setBroken = brokenPair[1]
      const style = { width: size + 'px', height: size + 'px', borderRadius: radius + 'px', fontSize: Math.max(10, Math.round(size * 0.42)) + 'px' }
      return h('span', { className: 'ec-avatar' + (props.className ? ' ' + props.className : ''), style: style },
        broken || !emp.avatar
          ? h('span', { className: 'ec-avatar-fallback', style: { borderRadius: radius + 'px' }, role: 'img', 'aria-label': props.alt || emp.name }, emp.initial)
          : h('img', {
            className: 'ec-avatar-img',
            src: emp.avatar,
            alt: props.alt || emp.name,
            draggable: false,
            style: { borderRadius: radius + 'px' },
            onError: function () { setBroken(true) },
          }),
        props.dot ? h(StatusDot, { level: props.dot.level, label: props.dot.label, spinning: props.dot.spinning, size: props.dotSize || (size >= 40 ? 10 : 8) }) : null,
        emp.badge === 'globe'
          ? h('span', {
            className: 'ec-avatar-badge',
            'aria-hidden': true,
            style: { width: badgePx + 'px', height: badgePx + 'px' },
          }, h('svg', { width: Math.max(7, badgePx - 5), height: Math.max(7, badgePx - 5), viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
            h('circle', { cx: 8, cy: 8, r: 5.4, stroke: 'currentColor', strokeWidth: 1.4 }),
            h('ellipse', { cx: 8, cy: 8, rx: 2.4, ry: 5.4, stroke: 'currentColor', strokeWidth: 1.2 }),
            h('path', { d: 'M2.6 8h10.8', stroke: 'currentColor', strokeWidth: 1.2 })))
          : null)
    }

    function GeminiStatePill(props) {
      const t = props.t
      const state = props.state || 'idle'
      if (state === 'thinking' || state === 'tool') {
        return h('span', { className: 'ec-pill ec-pill--running' }, h(Spinner), h('span', null, t(state === 'tool' ? 'gsTool' : 'gsThinking')))
      }
      if (state === 'failed') {
        return h('span', { className: 'ec-pill ec-pill--failed' }, h('span', { className: 'ec-pill-dot', style: { background: 'var(--dsw-alias-state-error-primary)' } }), h('span', null, t('gsFailed')))
      }
      return h('span', { className: 'ec-pill ec-pill--idle' }, h('span', { className: 'ec-pill-dot' }), h('span', null, t('gsIdle')))
    }

    // ---------------------------------------------------------------------
    // Read-only process pieces shared by the right pane and the process drawer
    // ---------------------------------------------------------------------
    function StatusPill(props) {
      const t = props.t
      const info = statusInfo(props.status, t)
      return h('span', { className: 'agy-pill agy-pill-' + info.cls },
        props.status === 'running' ? h(AgySpinner) : h('span', { className: 'agy-dot', 'aria-hidden': true }),
        h('span', null, info.label))
    }

    function StatusBar(props) {
      const meta = props.meta
      const t = props.t
      const now = props.now
      const running = meta.status === 'running'
      let durMs = null
      if (running && meta.started_at) {
        const started = Date.parse(meta.started_at)
        if (Number.isFinite(started)) durMs = now - started
      } else if (meta.started_at && meta.finished_at) {
        const a = Date.parse(meta.started_at)
        const b = Date.parse(meta.finished_at)
        if (Number.isFinite(a) && Number.isFinite(b)) durMs = b - a
      } else if (Number.isFinite(meta.duration_seconds)) {
        durMs = meta.duration_seconds * 1000
      }
      const usage = meta.usage || meta.last_step_usage
      const tokens = usage && Number.isFinite(usage.total_tokens) ? usage.total_tokens : null
      const children = [h(StatusPill, { key: 'pill', status: meta.status, t: t })]
      if (meta.model) children.push(h('span', { key: 'model', title: meta.model }, modelLabel(meta.model)))
      if (durMs !== null && durMs >= 0) children.push(h('span', { key: 'dur' }, t('duration') + ' ' + fmtDuration(durMs)))
      if (tokens !== null) {
        const live = running && !meta.usage
        children.push(h('span', { key: 'tok' }, live ? t('tokensLive', { n: fmtNumber(tokens) }) : t('tokens', { n: fmtNumber(tokens) })))
      }
      if (meta.started_at) children.push(h('span', { key: 'time' }, fmtTime(meta.started_at)))
      return h('div', { className: 'agy-statusbar' }, children)
    }

    function TimelineItem(props) {
      const item = props.item
      const t = props.t
      const onJump = props.onJump
      if (!item) return null
      if (item.kind === 'assistant') {
        const head = [h('span', { key: 'who', className: 'agy-who agy-who-agy' }, t('agyLabel'))]
        if (item.final) head.push(h('span', { key: 'fin', className: 'agy-mini-badge' }, t('finalBadge')))
        if (item.streaming) head.push(h('span', { key: 'str', className: 'agy-streaming' }, h(AgySpinner), h('span', null, t('streaming'))))
        const kids = [h('div', { key: 'head', className: 'agy-msg-head' }, head)]
        if (item.text) kids.push(h('div', { key: 'text', className: 'agy-text' }, item.text))
        if (item.text_truncated) kids.push(h('div', { key: 'tr', className: 'agy-note' }, t('truncated')))
        return h('div', { className: 'agy-msg agy-msg-assistant' }, kids)
      }
      if (item.kind === 'tool') {
        const isError = !!item.error || (item.state !== 'running' && item.state !== 'done')
        const stateCls = item.state === 'running' ? 'running' : isError ? 'error' : 'done'
        const stateLabel = item.state === 'running'
          ? t('toolRunning')
          : isError ? (item.state === 'cancelled' ? t('statusCancelled') : t('toolError')) : t('toolDone')
        const head = [
          h('span', { key: 'badge', className: 'agy-tool-badge' }, t('toolLabel')),
          h('span', { key: 'name', className: 'agy-tool-name' }, item.display_name || item.name || 'tool'),
          h('span', { key: 'state', className: 'agy-tool-state agy-tool-state-' + stateCls },
            item.state === 'running' ? h(AgySpinner) : h('span', { className: 'agy-dot', 'aria-hidden': true }),
            h('span', null, stateLabel)),
        ]
        const kids = [h('div', { key: 'head', className: 'agy-tool-head' }, head)]
        if (item.error) {
          kids.push(h('div', { key: 'err', className: 'agy-error-item', role: 'alert' }, item.error))
        }
        if (item.args_text) {
          kids.push(h('div', { key: 'args' },
            h('div', { className: 'agy-k' }, t('argsLabel')),
            h('code', { className: 'agy-code' }, item.args_text)))
        }
        if (item.output) {
          kids.push(h('details', { key: 'out', className: 'agy-details' },
            h('summary', null, t('outputLabel', { n: item.output.length })),
            h('pre', { className: 'agy-code', style: { marginTop: 4 } }, item.output)))
        } else if (item.state === 'done') {
          kids.push(h('div', { key: 'out-empty', className: 'agy-note' }, t('outputEmpty')))
        }
        if (item.output_truncated) kids.push(h('div', { key: 'otr', className: 'agy-note' }, t('truncated')))
        if (item.related_job_id) {
          kids.push(h('button', { key: 'job', type: 'button', className: 'agy-link', onClick: function () { if (onJump) onJump(item.related_job_id) } },
            t('jobLink', { id: item.related_job_id })))
        }
        return h('div', { className: 'agy-tool' }, kids)
      }
      if (item.kind === 'error') {
        return h('div', { className: 'agy-error-item' },
          h('span', { className: 'agy-who' }, t('errorStep')),
          h('div', { className: 'agy-text' }, item.text || ''))
      }
      return null
    }

    function JobCard(props) {
      const job = props.job
      const t = props.t
      const isLatest = props.isLatest
      const now = props.now
      const openSession = props.openSession
      const idPrefix = props.idPrefix || 'agy-job-'
      useLocaleRevision(props.locale)
      const initialOpen = !!isLatest && job.status !== 'running'
      const openPair = useState(initialOpen)
      const answerOpen = openPair[0]
      const setAnswerOpen = openPair[1]
      const prevStatus = useRef(job.status)
      const copiedPair = useState(false)
      const copied = copiedPair[0]
      const setCopied = copiedPair[1]
      const copyFailedPair = useState(false)
      const copyFailed = copyFailedPair[0]
      const setCopyFailed = copyFailedPair[1]
      const openFailedPair = useState(false)
      const openFailed = openFailedPair[0]
      const setOpenFailed = openFailedPair[1]
      const copyTimer = useRef(null)
      useEffect(function () {
        const prev = prevStatus.current
        if (prev !== job.status) {
          prevStatus.current = job.status
          if (job.status === 'completed' || job.status === 'failed' || job.status === 'cancelled') setAnswerOpen(true)
        }
      }, [job.status])
      useEffect(function () {
        return function () { if (copyTimer.current) clearTimeout(copyTimer.current) }
      }, [])
      const onCopy = function () {
        if (!job.session_id) return
        copyText(job.session_id).then(function () {
          setCopied(true)
          setCopyFailed(false)
          if (copyTimer.current) clearTimeout(copyTimer.current)
          copyTimer.current = setTimeout(function () { setCopied(false) }, 1800)
        }).catch(function () {
          setCopied(false)
          setCopyFailed(true)
        })
      }
      const onOpen = function () {
        if (!job.session_id) return
        try {
          openSession(job.session_id)
          setOpenFailed(false)
        } catch (e) {
          setOpenFailed(true)
        }
      }
      const created = job.created_at ? Date.parse(job.created_at) : NaN
      let durMs = null
      if (job.status === 'running') {
        if (Number.isFinite(created)) durMs = now - created
      } else if (Number.isFinite(created)) {
        const end = job.finished_at ? Date.parse(job.finished_at) : (job.updated_at ? Date.parse(job.updated_at) : NaN)
        if (Number.isFinite(end)) durMs = end - created
      }
      const timeText = fmtTime(job.created_at) + (durMs !== null && durMs >= 0 ? ' · ' + fmtDuration(durMs) : '')
      const canToggleAnswer = !!job.answer || job.status === 'completed'
      const folder = baseName(job.cwd)
      const kids = [
        h('div', { key: 'head', className: 'agy-job-head' },
          h(StatusPill, { key: 'status', status: job.status, t: t }),
          h('span', { key: 'id', className: 'agy-job-id' }, job.job_id),
          h('span', { key: 'time', className: 'agy-job-time' }, timeText)),
        h('div', { key: 'task', className: 'agy-job-task' }, job.task || ''),
      ]
      const sub = []
      if (folder) sub.push(h('span', { key: 'cwd' }, t('cwdLabel', { name: folder })))
      if (job.permission_mode) sub.push(h('span', { key: 'perm' }, t('permission', { mode: job.permission_mode })))
      if (sub.length) kids.push(h('div', { key: 'sub', className: 'agy-job-sub' }, sub))
      if (job.status === 'failed' && job.error) {
        kids.push(h('div', { key: 'error', className: 'agy-error-item', role: 'alert' },
          h('span', { className: 'agy-who' }, t('jobError')),
          h('div', { className: 'agy-text' }, job.error)))
      } else if (job.status === 'cancelled' && job.error && job.error !== 'cancelled by caller') {
        kids.push(h('div', { key: 'cancel-note', className: 'agy-note' }, job.error))
      }
      if (canToggleAnswer) {
        const answerLen = typeof job.answer === 'string' ? job.answer.length : 0
        kids.push(h('div', { key: 'answer', className: 'agy-answer' },
          h('button', {
            type: 'button', className: 'agy-link agy-answer-toggle',
            'aria-expanded': !!answerOpen,
            onClick: function () { setAnswerOpen(function (v) { return !v }) },
          }, (answerOpen ? '▾ ' : '▸ ') + t('jobAnswerChars', { n: answerLen })),
          answerOpen ? (job.answer ? h('pre', { className: 'agy-answer-pre' }, job.answer) : h('div', { className: 'agy-note' }, t('jobNoAnswer'))) : null))
      }
      const sessionKids = [h('div', { key: 'label', className: 'agy-k' }, t('jobSession'))]
      if (job.session_id) {
        sessionKids.push(h('div', { key: 'sid', className: 'agy-session-id' }, job.session_id))
        sessionKids.push(h('div', { key: 'btns', className: 'agy-btn-row' },
          h('button', { key: 'open', type: 'button', className: 'agy-btn', onClick: onOpen }, t('openSession')),
          h('button', { key: 'copy', type: 'button', className: 'agy-btn', onClick: onCopy }, copied ? t('copied') : t('copyId'))))
      } else {
        sessionKids.push(h('div', { key: 'none', className: 'agy-muted' }, t('jobNoSession')))
      }
      if (copyFailed) sessionKids.push(h('div', { key: 'cf', className: 'agy-note agy-note-error', role: 'status' }, t('copyFailed')))
      if (openFailed) sessionKids.push(h('div', { key: 'of', className: 'agy-note agy-note-error', role: 'status' }, t('openFailed')))
      kids.push(h('div', { key: 'session', className: 'agy-session' }, sessionKids))
      return h('div', { className: 'agy-job', id: idPrefix + job.job_id }, kids)
    }

    function relatedJobIdsOf(data) {
      const out = []
      const add = function (id) { if (typeof id === 'string' && id && out.indexOf(id) === -1) out.push(id) }
      const turns = data && Array.isArray(data.turns) ? data.turns : []
      for (let i = 0; i < turns.length; i++) {
        const turn = turns[i]
        if (!turn) continue
        if (Array.isArray(turn.related_job_ids)) turn.related_job_ids.forEach(add)
        if (Array.isArray(turn.timeline)) {
          for (let j = 0; j < turn.timeline.length; j++) {
            const item = turn.timeline[j]
            if (item && item.related_job_id) add(item.related_job_id)
          }
        }
      }
      return out
    }

    // Jobs section with related jobs pinned and the rest folded under
    // "其他任务". Reused by the right pane and the in-panel process drawer.
    function JobsSection(props) {
      const t = props.t
      const jobs = Array.isArray(props.jobs) ? props.jobs : []
      const relatedSet = new Set(props.relatedIds || [])
      const related = []
      const others = []
      for (let i = 0; i < jobs.length; i++) {
        const job = jobs[i]
        if (!job) continue
        if (relatedSet.has(job.job_id)) related.push(job)
        else others.push(job)
      }
      let runningCount = 0
      for (let i = 0; i < jobs.length; i++) if (jobs[i] && jobs[i].status === 'running') runningCount++
      const total = Number.isFinite(props.total) ? props.total : jobs.length
      const prefix = props.variant === 'agy' ? 'agy' : 'ec'
      const wrapCls = prefix === 'agy' ? 'agy-section' : 'ec-jobs'
      const headCls = prefix === 'agy' ? 'agy-section-head' : 'ec-jobs-head'
      const titleCls = prefix === 'agy' ? 'agy-section-title' : 'ec-jobs-title'
      const jobProps = { t: t, now: props.now, openSession: props.openSession, locale: props.locale, idPrefix: props.idPrefix || 'agy-job-' }
      const kids = [
        h('div', { key: 'head', className: headCls },
          h('span', { className: titleCls }, t('jobsTitle')),
          h('span', { className: 'agy-muted' }, t('jobsCount', { total: total, running: runningCount }))),
        h('div', { key: 'scope', className: 'agy-note' }, t('jobsScopeNew')),
      ]
      if (related.length) {
        kids.push(h('div', { key: 'related', className: 'ec-job-stack' }, related.map(function (job, idx) {
          return h('div', { key: job.job_id }, h('span', { className: 'ec-related-badge' }, t('relatedTasks')), h(JobCard, Object.assign({ job: job, isLatest: idx === 0 }, jobProps)))
        })))
      }
      if (others.length) {
        kids.push(h('details', { key: 'others', className: 'ec-job-other', open: related.length === 0 && false },
          h('summary', null, t('otherTasks', { n: others.length })),
          h('div', { className: 'ec-job-stack' }, others.map(function (job, idx) {
            return h(JobCard, Object.assign({ key: job.job_id, job: job, isLatest: related.length === 0 && idx === 0 }, jobProps))
          }))))
      }
      if (!jobs.length) kids.push(h('div', { key: 'empty', className: 'agy-empty' }, t('jobsEmpty')))
      if (props.truncated) kids.push(h('div', { key: 'tr', className: 'agy-muted' }, t('jobsTruncated', { shown: jobs.length, total: total })))
      return h('div', { className: wrapCls }, kids)
    }

    // ---------------------------------------------------------------------
    // Right sidebar: legacy global Panel (no sessionId) and session thread view
    // ---------------------------------------------------------------------
    function LegacyPanel(props) {
      const t = (props && props.t) || translate
      useLocaleRevision(props.locale)
      const selPair = useState('')
      const selectedTurn = selPair[0]
      const setSelectedTurn = selPair[1]
      const snap = useSessionSnapshot('', true, { legacy: true, turnId: selectedTurn })
      const data = snap.data
      const turn = data && data.current_turn ? data.current_turn : null
      const meta = turn ? turn.meta : null
      const jobs = data && Array.isArray(data.jobs) ? data.jobs : []
      let runningJobCount = 0
      for (let i = 0; i < jobs.length; i++) if (jobs[i] && jobs[i].status === 'running') runningJobCount++
      const anyRunning = !!(meta && meta.status === 'running') || runningJobCount > 0
      const now = useNow(anyRunning)
      const jumpToJob = function (jobId) {
        if (typeof document === 'undefined') return
        const el = document.getElementById('agy-job-' + jobId)
        if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }

      if (!data && snap.loading) {
        return h('div', { className: 'agy-panel' }, h('div', { className: 'agy-muted', role: 'status' }, t('loading')))
      }
      if (!data) {
        return h('div', { className: 'agy-panel' },
          h('div', { className: 'agy-alert', role: 'alert' },
            h('span', null, t('lookupFailed', { msg: snap.error || '' })),
            h('button', { type: 'button', className: 'agy-btn', onClick: snap.reload }, t('retry'))))
      }

      const relay = data.relay || {}
      const convId = (meta && meta.conversation_id) || relay.conversation_id || null
      const turns = Array.isArray(relay.turns) ? relay.turns : []
      const headKids = [
        h('div', { key: 'title', className: 'agy-title-row' },
          h('span', { key: 'brand', className: 'agy-brand' }, h(EyeGlyph, { size: 15 }), h('span', null, t('open'))),
          convId ? h('code', { key: 'conv', className: 'agy-chip', title: convId }, shortId(convId, 8)) : null,
          h('span', { key: 'spacer', className: 'agy-spacer' }),
          h('span', { key: 'ro', className: 'agy-readonly' }, t('readOnly')),
          h('button', { key: 'refresh', type: 'button', className: 'agy-btn agy-icon', title: t('refresh'), 'aria-label': t('refresh'), onClick: snap.reload }, '↻')),
      ]
      if (meta) headKids.push(h(StatusBar, { key: 'statusbar', meta: meta, now: now, t: t }))
      if (meta && meta.status === 'failed' && meta.error) {
        headKids.push(h('div', { key: 'err', className: 'agy-alert', role: 'alert' }, meta.error))
      }
      if (meta && meta.status === 'cancelled' && meta.error) {
        headKids.push(h('div', { key: 'cancel', className: 'agy-note' }, meta.error))
      }
      if (data.turn_error) headKids.push(h('div', { key: 'turnerr', className: 'agy-note agy-note-error' }, t('turnNotFound')))
      if (snap.error) {
        headKids.push(h('div', { key: 'perr', className: 'agy-alert', role: 'alert' },
          h('span', null, t('lookupFailed', { msg: snap.error })),
          h('button', { type: 'button', className: 'agy-btn', onClick: snap.reload }, t('retry'))))
      }
      const kids = [h('div', { key: 'head', className: 'agy-head' }, headKids)]

      if (turns.length > 1) {
        const options = [h('option', { key: '__latest', value: '' }, t('latestTurnN', { n: turns.length }))]
        for (const item of turns) {
          const time = fmtTime(item.started_at)
          const st = statusInfo(item.status, t).label
          const prev = item.prompt_preview ? ' · ' + item.prompt_preview : ''
          options.push(h('option', { key: item.turn_id, value: item.turn_id }, time + ' · ' + st + prev))
        }
        kids.push(h('div', { key: 'turnsel', className: 'agy-turn-row' },
          h('span', { className: 'agy-muted' }, t('turnLabel')),
          h('select', { className: 'agy-select', value: selectedTurn, 'aria-label': t('turnLabel'), onChange: function (e) { setSelectedTurn(e.target.value) } }, options)))
      }

      if (!turn) {
        kids.push(h('div', { key: 'empty', className: 'agy-empty' },
          h('div', { className: 'agy-empty-title' }, t('noTurn')),
          h('div', null, t('noTurnHint'))))
      } else {
        const timelineKids = []
        if (turn.prompt) {
          timelineKids.push(h('div', { key: 'user', className: 'agy-msg agy-msg-user' },
            h('div', { className: 'agy-msg-head' },
              h('span', { className: 'agy-who' }, t('userLabel')),
              meta && meta.started_at ? h('span', null, fmtTime(meta.started_at)) : null),
            h('div', { className: 'agy-text' }, turn.prompt)))
        }
        const items = Array.isArray(turn.timeline) ? turn.timeline : []
        const hasAssistant = items.some(function (it) { return it && it.kind === 'assistant' && (it.text || it.streaming) })
        if (meta && meta.status === 'running' && !hasAssistant) {
          timelineKids.push(h('div', { key: 'pending', className: 'agy-msg agy-msg-assistant' },
            h('div', { className: 'agy-msg-head' },
              h('span', { className: 'agy-who agy-who-agy' }, t('agyLabel')),
              h('span', { className: 'agy-streaming' }, h(AgySpinner), h('span', null, t('streaming'))))))
        }
        items.forEach(function (item, idx) {
          timelineKids.push(h(TimelineItem, { key: (item && item.kind ? item.kind : 'item') + '-' + (item && item.step_index !== null && item.step_index !== undefined ? item.step_index : 'x') + '-' + idx, item: item, t: t, onJump: jumpToJob }))
        })
        if (!timelineKids.length) timelineKids.push(h('div', { key: 'notl', className: 'agy-empty' }, t('noTimeline')))
        if (turn.timeline_truncated) timelineKids.push(h('div', { key: 'tltr', className: 'agy-note' }, t('timelineTruncated', { n: MAX_TIMELINE_ITEMS })))
        kids.push(h('div', { key: 'timeline', className: 'agy-timeline' }, timelineKids))
      }

      const jobNodes = []
      jobs.forEach(function (job, idx) {
        jobNodes.push(h(JobCard, { key: job.job_id, job: job, isLatest: idx === 0, t: t, now: now, locale: props.locale, openSession: props.openSession }))
      })
      kids.push(h('div', { key: 'jobs', className: 'agy-section' },
        h('div', { className: 'agy-section-head' },
          h('span', { className: 'agy-section-title' }, t('jobsTitle')),
          h('span', { className: 'agy-muted' }, t('jobsCount', { total: data.jobs_total || jobs.length, running: runningJobCount }))),
        h('div', { className: 'agy-note' }, t('jobsScope')),
        jobs.length ? jobNodes : h('div', { className: 'agy-empty' }, t('jobsEmpty')),
        data.jobs_truncated ? h('div', { className: 'agy-muted' }, t('jobsTruncated', { shown: jobs.length, total: data.jobs_total })) : null))

      kids.push(h('div', { key: 'footer', className: 'agy-footer' },
        h('span', { className: 'agy-muted' }, t('footer')),
        h('span', { className: 'agy-muted' }, t('updatedAt', { time: fmtTime(data.generated_at) }))))
      return h('div', { className: 'agy-panel' }, kids)
    }

    function ThreadTurn(props) {
      const t = props.t
      const turn = props.turn || {}
      const now = props.now
      const timeline = Array.isArray(turn.timeline) ? turn.timeline : []
      const turnLive = turn.status === 'running'
      const hasAssistant = timeline.some(function (it) { return it && it.kind === 'assistant' && (it.text || it.streaming) })
      const hasRunningTool = turnLive && timeline.some(function (it) { return it && it.kind === 'tool' && it.state === 'running' })
      const kids = []
      const head = [
        h('span', { key: 'no', className: 'agy-turn-no' }, t('turnLabelShort', { n: props.index + 1 })),
        h(StatusPill, { key: 'status', status: turn.status, t: t }),
      ]
      if (turn.model) head.push(h('span', { key: 'model', title: turn.model }, modelLabel(turn.model)))
      if (turn.source === 'command') head.push(h('span', { key: 'src', className: 'agy-chip' }, '/gemini'))
      if (turn.started_at) head.push(h('span', { key: 'time' }, fmtTime(turn.started_at)))
      if (Number.isFinite(turn.duration_seconds) && turn.duration_seconds >= 0) head.push(h('span', { key: 'dur' }, t('duration') + ' ' + fmtDuration(turn.duration_seconds * 1000)))
      kids.push(h('div', { key: 'head', className: 'agy-turn-head' }, head))
      if (turn.user_text) {
        kids.push(h('div', { key: 'user', className: 'agy-msg agy-msg-user' },
          h('div', { className: 'agy-msg-head' }, h('span', { className: 'agy-who' }, t('userLabel'))),
          h('div', { className: 'agy-text' }, turn.user_text)))
      }
      timeline.forEach(function (item, idx) {
        // Frozen running steps of a finished (cancelled/failed) turn must not
        // render as live spinners in the read-only process view.
        let viewItem = item
        if (!turnLive && item) {
          if (item.kind === 'tool' && item.state === 'running') {
            viewItem = Object.assign({}, item, { state: turn.status === 'cancelled' ? 'cancelled' : 'error' })
          } else if (item.kind === 'assistant' && item.streaming) {
            viewItem = Object.assign({}, item, { streaming: false })
          }
        }
        kids.push(h(TimelineItem, { key: 'tl-' + idx, item: viewItem, t: t, onJump: props.onJump }))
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
        kids.push(h('div', { key: 'err', className: 'agy-error-item', role: 'alert' }, turn.error))
      }
      const usage = turn.usage || null
      const tokens = totalTokensOf(usage)
      const foot = []
      if (turn.finished_at) foot.push(fmtTime(turn.finished_at))
      else if (turn.started_at) foot.push(fmtTime(turn.started_at))
      if (tokens !== null) foot.push(t('tokens', { n: fmtNumber(tokens) }))
      if (turn.event_count !== undefined && turn.event_count !== null) foot.push(t('eventCount', { n: turn.event_count }))
      if (foot.length) kids.push(h('div', { key: 'meta', className: 'agy-muted' }, foot.join(' · ')))
      return h('div', { className: 'agy-turn-card' }, kids)
    }

    function ThreadPanel(props) {
      const t = (props && props.t) || translate
      useLocaleRevision(props.locale)
      const sessionId = String(props.sessionId || '')
      const snap = useSessionSnapshot(sessionId, true, {})
      const data = snap.data
      const busy = isSnapshotBusy(data)
      const now = useNow(busy)
      const turns = data && Array.isArray(data.turns) ? data.turns : []
      const jobs = data && Array.isArray(data.jobs) ? data.jobs : []
      const relatedIds = data ? relatedJobIdsOf(data) : []
      const binding = data && data.binding ? data.binding : null
      const convId = binding && binding.conversation_id ? String(binding.conversation_id) : ''
      const status = data && data.status ? data.status : null
      const threadModel = (status && status.model) || (binding && binding.model) || ''
      const session = data && data.session ? data.session : null
      const jumpToJob = function (jobId) {
        if (typeof document === 'undefined') return
        const el = document.getElementById('agy-job-' + jobId)
        if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
      const head = h('div', { key: 'head', className: 'agy-head' },
        h('div', { key: 'title', className: 'agy-title-row' },
          h(Avatar, { key: 'av', kind: 'gemini', size: 28 }),
          h('span', { key: 'brand', className: 'agy-brand' }, t('rightTitle')),
          status ? h(GeminiStatePill, { key: 'state', state: status.state, t: t }) : null,
          h('span', { key: 'spacer', className: 'agy-spacer' }),
          h('span', { key: 'ro', className: 'agy-readonly' }, t('readOnly')),
          h('button', { key: 'refresh', type: 'button', className: 'agy-btn agy-icon', title: t('refresh'), 'aria-label': t('refresh'), onClick: snap.reload }, '↻')),
        h('div', { key: 'threadid', className: 'agy-thread-id' },
          threadModel ? h('span', { key: 'model', className: 'agy-chip', title: threadModel }, modelLabel(threadModel)) : null,
          !data ? null : (convId ? h('code', { key: 'conv', className: 'agy-chip', title: convId }, shortId(convId, 8)) : h('span', { key: 'nobind', className: 'agy-chip' }, t('rightNoBinding'))),
          session && (session.title || baseName(session.cwd)) ? h('span', { key: 'title', className: 'agy-thread-sub' }, session.title || baseName(session.cwd)) : null),
        h('div', { key: 'sub', className: 'agy-thread-sub' }, t('rightThreadSub')))

      if (!data && snap.loading) {
        return h('div', { className: 'agy-panel' }, head, h('div', { className: 'agy-muted', role: 'status' }, t('loading')))
      }
      if (!data) {
        return h('div', { className: 'agy-panel' }, head,
          h('div', { className: 'agy-alert', role: 'alert' },
            h('span', null, t('lookupFailed', { msg: snap.error || '' })),
            h('button', { type: 'button', className: 'agy-btn', onClick: snap.reload }, t('retry'))))
      }
      const kids = [head]
      if (snap.error) {
        kids.push(h('div', { key: 'perr', className: 'agy-alert', role: 'alert' },
          h('span', null, t('refreshFailed') + ' ' + snap.error),
          h('button', { type: 'button', className: 'agy-btn', onClick: snap.reload }, t('retry'))))
      }
      if (data.turn_error) kids.push(h('div', { key: 'turnerr', className: 'agy-note agy-note-error' }, String(data.turn_error)))
      if (!turns.length) {
        kids.push(h('div', { key: 'empty', className: 'agy-empty' },
          h('div', { className: 'agy-empty-title' }, t('rightEmptyTitle')),
          h('div', null, t('rightEmptyHint'))))
      } else {
        kids.push(h('div', { key: 'turns', className: 'agy-turns' }, turns.map(function (turn, idx) {
          return h(ThreadTurn, { key: turn.turn_id || ('t' + idx), turn: turn, index: idx, t: t, now: now, onJump: jumpToJob })
        })))
      }
      if (status && status.state === 'failed' && status.detail) {
        kids.push(h('div', { key: 'statedetail', className: 'agy-error-item', role: 'alert' }, status.detail))
      }
      kids.push(h(JobsSection, { key: 'jobs', t: t, jobs: jobs, relatedIds: relatedIds, total: data.jobs_total, truncated: !!data.jobs_truncated, now: now, openSession: props.openSession, locale: props.locale, variant: 'agy' }))
      kids.push(h('div', { key: 'footer', className: 'agy-footer' },
        h('span', { className: 'agy-muted' }, t('footer')),
        h('span', { className: 'agy-muted' }, t('updatedAt', { time: fmtTime(data.generated_at) }))))
      return h('div', { className: 'agy-panel' }, kids)
    }

    function RightPaneView(props) {
      useLocaleRevision(props && props.locale)
      const t = (props && props.t) || translate
      const sessionId = props && typeof props.sessionId === 'string' ? props.sessionId : ''
      const fallback = function (err, retry) {
        return h('div', { className: 'agy-panel' },
          h('div', { className: 'agy-alert', role: 'alert' },
            h('span', null, t('rightPaneError', { msg: String((err && err.message) || err || '') })),
            h('button', { type: 'button', className: 'agy-btn', onClick: retry }, t('retry'))))
      }
      return h(EcErrorBoundary, { key: sessionId || 'legacy', resetKey: sessionId, renderFallback: fallback },
        sessionId
          ? h(ThreadPanel, Object.assign({ key: sessionId }, props, { sessionId: sessionId }))
          : h(LegacyPanel, props))
    }

    // ---------------------------------------------------------------------
    // AI Team: leaf components
    // ---------------------------------------------------------------------
    function GroupGlyph(props) {
      const size = (props && props.size) || 22
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true, className: 'ec-group-glyph' },
        h('circle', { cx: 9, cy: 8.5, r: 3.1, stroke: 'currentColor', strokeWidth: 1.7 }),
        h('path', { d: 'M2.8 19c.5-3.2 2.9-5.1 6.2-5.1s5.7 1.9 6.2 5.1', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' }),
        h('circle', { cx: 17.1, cy: 9.5, r: 2.4, stroke: 'currentColor', strokeWidth: 1.6 }),
        h('path', { d: 'M15.2 14.4c2.9.1 4.9 1.6 5.7 4.1', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }))
    }

    function EmployeeRail(props) {
      const t = props.t
      const list = Array.isArray(props.employees) ? props.employees : EMPLOYEES
      const kids = list.map(function (emp) {
        const st = props.statusFor(emp.id)
        const active = props.employee === emp.id
        const label = (emp.title || emp.name) + ' · ' + st.label
        return h('button', {
          key: emp.id,
          type: 'button',
          className: 'ec-emp' + (active ? ' ec-emp--active' : ''),
          title: label,
          'aria-label': label,
          'aria-pressed': active,
          style: { '--ec-emp-accent': emp.accent },
          onClick: function () { props.onChange(emp.id) },
        },
          h('span', { className: 'ec-emp-ind', 'aria-hidden': true }),
          h(Avatar, { kind: emp.id, size: 40, alt: emp.name, dot: { level: st.level, label: st.label, spinning: st.spinning === true } }))
      })
      if (props.showGroup === true) {
        const glabel = t('groupEntry') + (props.groupRunning ? ' · ' + t('groupRunning') : '')
        kids.push(h('span', { key: 'group-sep', className: 'ec-rail-sep', 'aria-hidden': true }))
        kids.push(h('button', {
          key: 'group-entry',
          type: 'button',
          className: 'ec-emp ec-emp--group' + (props.groupMode ? ' ec-emp--active' : ''),
          title: t('groupEntryTitle'),
          'aria-label': glabel,
          'aria-pressed': !!props.groupMode,
          onClick: function () { if (typeof props.onGroup === 'function') props.onGroup() },
        },
          props.groupMode ? null : h('span', { className: 'ec-emp-ind', 'aria-hidden': true }),
          h('span', { className: 'ec-group-avatar ec-group-avatar--rail' },
            h(GroupGlyph, { size: 22 }),
            props.groupRunning ? h('span', { className: 'ec-group-run-dot' }, h(Spinner, { small: true })) : null)))
      }
      return h('nav', { className: 'ec-rail' + (props.narrowRail ? ' ec-rail--mid' : ''), 'aria-label': t('employeesLabel') }, kids)
    }

    function MobileStrip(props) {
      const t = props.t
      const list = Array.isArray(props.employees) ? props.employees : EMPLOYEES
      const kids = list.map(function (emp) {
        const st = props.statusFor(emp.id)
        const active = props.employee === emp.id
        const label = (emp.title || emp.name) + ' · ' + st.label
        return h('button', {
          key: emp.id,
          type: 'button',
          role: 'tab',
          'aria-selected': active,
          className: 'ec-mstrip-item' + (active ? ' ec-mstrip-item--active' : ''),
          title: label,
          style: { '--ec-emp-accent': emp.accent },
          onClick: function () { props.onChange(emp.id) },
        },
          h(Avatar, { kind: emp.id, size: 28, alt: emp.name, dot: { level: st.level, label: st.label, spinning: st.spinning === true } }),
          h('span', { className: 'ec-mstrip-name' }, emp.name))
      })
      if (props.showGroup === true) {
        kids.push(h('button', {
          key: 'group-entry',
          type: 'button',
          role: 'tab',
          'aria-selected': !!props.groupMode,
          className: 'ec-mstrip-item ec-mstrip-item--group' + (props.groupMode ? ' ec-mstrip-item--active' : ''),
          title: t('groupEntryTitle'),
          onClick: function () { if (typeof props.onGroup === 'function') props.onGroup() },
        },
          h('span', { className: 'ec-group-avatar ec-group-avatar--strip' },
            h(GroupGlyph, { size: 18 }),
            props.groupRunning ? h('span', { className: 'ec-group-run-dot' }, h(Spinner, { small: true })) : null),
          h('span', { className: 'ec-mstrip-name' }, t('groupEntry'))))
      }
      return h('div', { className: 'ec-mobile-strip', role: 'tablist', 'aria-label': t('employeesLabel') }, kids)
    }

    function FolderGlyph(props) {
      const size = (props && props.size) || 13
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, className: 'ec-folder-icon' },
        h('path', { d: 'M1.8 4.2c0-.7.5-1.2 1.2-1.2h3l1.3 1.5h5.7c.7 0 1.2.5 1.2 1.2v5.8c0 .7-.5 1.2-1.2 1.2H3c-.7 0-1.2-.5-1.2-1.2V4.2Z', stroke: 'currentColor', strokeWidth: 1.3, strokeLinejoin: 'round' }))
    }

    const VIEW_LABEL_KEYS = { 'workspace-tree': 'viewTree', 'workspace': 'viewWorkspace', 'flat': 'viewFlat' }
    const EC_ARCHIVE_SVG = h('svg', { width: 14, height: 14, 'data-icon': 'dsw-icon-archive-outline-regular', 'aria-hidden': true },
      h('use', { href: '#dsw-icon-archive-outline-regular' }))
    const EC_MORE_SVG = h('svg', { width: 14, height: 14, 'data-icon': 'dsw-icon-ellipsis-outline-regular', 'aria-hidden': true },
      h('use', { href: '#dsw-icon-ellipsis-outline-regular' }))

    function SessionsPaneInner(props) {
      const t = props.t
      const variant = props.variant || 'inline'
      const tree = props.tree || { mode: DEFAULT_VIEW_MODE, sections: [], flat: [] }
      const viewMode = normalizeGroupBy(props.viewMode) || normalizeGroupBy(tree.mode) || DEFAULT_VIEW_MODE
      const [fallbackMenu, setFallbackMenu] = useState(null)
      useEffect(function () {
        if (!fallbackMenu) return undefined
        if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return undefined
        const close = function () { setFallbackMenu(null) }
        const onKey = function (e) { if (e && e.key === 'Escape') setFallbackMenu(null) }
        document.addEventListener('pointerdown', close)
        document.addEventListener('keydown', onKey)
        return function () {
          try { document.removeEventListener('pointerdown', close) } catch (e) { /* ignore */ }
          try { document.removeEventListener('keydown', onKey) } catch (e) { /* ignore */ }
        }
      }, [fallbackMenu])

      const openRowMenu = function (s, title, x, y) {
        if (!s.legacyRoom && typeof props.onOpenSessionMenu === 'function') {
          try {
            if (props.onOpenSessionMenu(s.id, title, { x: x, y: y })) return true
          } catch (e) { /* fall through to lightweight fallback menu */ }
        }
        if (typeof props.onArchiveSession === 'function') {
          setFallbackMenu({ session: s, title: title, x: x, y: y })
          return true
        }
        return false
      }

      const renderRow = function (row) {
        if (!row || !row.session) return null
        const s = row.session
        const title = s.displayTitle || s.title || shortId(s.id, 18)
        const selected = s.id === props.selectedId
        const canArchive = typeof props.onArchiveSession === 'function'
        const canMore = !s.legacyRoom && typeof props.onOpenSessionMenu === 'function'
        const hasActions = canArchive || canMore
        const archivingThis = !!props.archivingSessionId && props.archivingSessionId === s.id
        return h('div', {
          key: 'row-' + s.id,
          role: 'button',
          tabIndex: 0,
          className: 'ec-session' + (selected ? ' ec-session--active' : '') + (hasActions ? ' ec-session--has-actions' : ''),
          'aria-current': selected ? 'true' : undefined,
          title: title,
          onClick: function () { props.onSelect(s.id) },
          onKeyDown: function (e) {
            if (!e || e.target !== e.currentTarget) return
            if (e.key === 'Enter' || e.key === ' ') {
              if (typeof e.preventDefault === 'function') e.preventDefault()
              props.onSelect(s.id)
            }
          },
          onContextMenu: hasActions ? function (e) {
            if (!e) return
            const x = Number.isFinite(e.clientX) ? e.clientX : 0
            const y = Number.isFinite(e.clientY) ? e.clientY : 0
            if (openRowMenu(s, title, x, y) && typeof e.preventDefault === 'function') e.preventDefault()
          } : undefined,
        },
          h('span', { className: 'ec-session-top' },
            h('span', { className: 'ec-session-name' }, title),
            h('span', { className: 'ec-session-trail' },
              h('span', { className: 'ec-session-time' }, fmtRowTime(s.updatedAt)),
              hasActions ? h('span', { className: 'ec-session-actions' },
                canArchive ? h('button', {
                  key: 'archive',
                  type: 'button',
                  className: 'ec-session-act',
                  title: t('archiveSession'),
                  'aria-label': t('archiveSession'),
                  disabled: archivingThis,
                  onClick: function (e) {
                    if (e && typeof e.stopPropagation === 'function') e.stopPropagation()
                    props.onArchiveSession(s)
                  },
                }, EC_ARCHIVE_SVG) : null,
                canMore ? h('button', {
                  key: 'more',
                  type: 'button',
                  className: 'ec-session-act',
                  title: t('sessionMoreActions'),
                  'aria-label': t('sessionMoreActions'),
                  onClick: function (e) {
                    if (e && typeof e.stopPropagation === 'function') e.stopPropagation()
                    let x = e && Number.isFinite(e.clientX) ? e.clientX : 0
                    let y = e && Number.isFinite(e.clientY) ? e.clientY : 0
                    try {
                      const rect = e && e.currentTarget && typeof e.currentTarget.getBoundingClientRect === 'function' ? e.currentTarget.getBoundingClientRect() : null
                      if (rect) { x = rect.right; y = rect.bottom + 4 }
                    } catch (err) { /* use click point */ }
                    openRowMenu(s, title, x, y)
                  },
                }, EC_MORE_SVG) : null) : null)),
          h('span', { className: 'ec-session-sub' },
            row.employeeRunning ? h(Spinner, { small: true }) : null,
            h('span', { className: 'ec-session-summary' }, row.summary),
            row.showBind ? h('span', { className: 'ec-session-bound', title: t('boundGemini'), 'aria-label': t('boundGemini') }, '✦') : null))
      }

      const renderSection = function (section, depth) {
        if (!section) return null
        const collapsed = section.type === 'workspace' && !!section.collapsed
        const rowCount = section.rows ? section.rows.length : 0
        const childCount = section.children ? section.children.length : 0
        const canToggle = section.type === 'workspace' && (rowCount > 0 || childCount > 0)
        const headKids = []
        if (canToggle) {
          headKids.push(h('button', {
            key: 'toggle',
            type: 'button',
            className: 'ec-ws-toggle',
            'aria-expanded': !collapsed,
            'aria-label': collapsed ? t('workspaceExpand') : t('workspaceCollapse'),
            title: collapsed ? t('workspaceExpand') : t('workspaceCollapse'),
            onClick: function () { if (props.onToggleWorkspace) props.onToggleWorkspace(section.workspaceId) },
            onDoubleClick: function (e) { if (e && typeof e.stopPropagation === 'function') e.stopPropagation() },
          }, collapsed ? '▸' : '▾'))
        } else {
          headKids.push(h('span', { key: 'toggle', className: 'ec-ws-toggle ec-ws-toggle--static', 'aria-hidden': true }, section.type === 'workspace' ? '▾' : '·'))
        }
        if (section.type === 'workspace') headKids.push(h(FolderGlyph, { key: 'folder', size: 13 }))
        headKids.push(h('span', { key: 'title', className: 'ec-ws-group-title', title: section.path || section.title }, section.title))
        if (section.running) {
          headKids.push(h('span', { key: 'run', className: 'ec-ws-run', title: t('workspaceRunning'), 'aria-label': t('workspaceRunning') }, h(Spinner, { small: true })))
        }
        headKids.push(h('span', { key: 'count', className: 'ec-ws-count' }, String(section.count)))
        if (section.type === 'workspace' && section.workspaceId && props.onNewRoom) {
          headKids.push(h('button', {
            key: 'create', type: 'button', className: 'ec-ws-new', disabled: props.newRoomBusy,
            title: t('roomNewConversation'), 'aria-label': section.title + ' ' + t('roomNewConversation'),
            onDoubleClick: function (e) { e.stopPropagation() },
            onClick: function (e) { e.stopPropagation(); props.onNewRoom({ workspaceId: section.workspaceId }) },
          }, '+'))
        }
        const body = []
        if (!collapsed) {
          if (rowCount) body.push(h('div', { key: 'rows', className: 'ec-ws-rows' }, section.rows.map(renderRow)))
          if (childCount) {
            for (let i = 0; i < section.children.length; i++) {
              body.push(h(React.Fragment, { key: 'child-' + (section.children[i].key || i) }, renderSection(section.children[i], depth + 1)))
            }
          }
        }
        return h('div', {
          key: section.key || ('sec-' + depth + '-' + (section.title || '')),
          className: 'ec-ws-group' + (depth > 0 ? ' ec-ws-group--nested' : '') + (section.type === 'ungrouped' ? ' ec-ws-group--ungrouped' : ''),
          'data-workspace-id': section.workspaceId || undefined,
        },
          h('div', {
            className: 'ec-ws-group-head',
            onDoubleClick: function (e) {
              if (!canToggle || typeof props.onToggleWorkspace !== 'function') return
              if (e && typeof e.preventDefault === 'function') e.preventDefault()
              props.onToggleWorkspace(section.workspaceId)
            },
          }, headKids),
          body.length ? h('div', { className: 'ec-ws-group-body' }, body) : null)
      }

      const body = []
      if (viewMode === 'flat') {
        const flatRows = Array.isArray(tree.flat) ? tree.flat : []
        if (flatRows.length) body.push(h('div', { key: 'flat', className: 'ec-ws-rows' }, flatRows.map(renderRow)))
      } else {
        const sections = Array.isArray(tree.sections) ? tree.sections : []
        for (let i = 0; i < sections.length; i++) body.push(h(React.Fragment, { key: 'sec-' + (sections[i].key || i) }, renderSection(sections[i], 0)))
      }
      if (!body.length) {
        body.push(h('div', { key: 'empty', className: 'ec-sessions-empty' },
          h('span', null, t('sessionsEmpty')),
          h('span', { className: 'ec-note' }, t('sessionsEmptyHint'))))
      }
      const headKids = [
        h('span', { key: 'title', className: 'ec-sessions-title' }, t('sessionsTitle')),
        typeof props.onNewRoom === 'function'
          ? h('button', {
            key: 'new-room', type: 'button', className: 'ec-sessions-new' + (props.newRoomBusy ? ' ec-sessions-new--busy' : ''),
            title: t('roomNewConversation'), 'aria-label': t('roomNewConversation'), disabled: !!props.newRoomBusy,
            onClick: function () { props.onNewRoom() },
          }, props.newRoomBusy ? t('roomNewCreating') : '+ ' + t('roomNewConversation'))
          : null,
        h('div', { key: 'switch', className: 'ec-view-switch', role: 'tablist', 'aria-label': t('viewModeLabel') },
          VIEW_MODES.map(function (m) {
            const active = viewMode === m
            return h('button', {
              key: m,
              type: 'button',
              role: 'tab',
              'aria-selected': active,
              className: 'ec-view-btn' + (active ? ' ec-view-btn--active' : ''),
              title: t(VIEW_LABEL_KEYS[m]),
              onClick: function () { if (props.onViewModeChange && !active) props.onViewModeChange(m) },
            }, t(VIEW_LABEL_KEYS[m]))
          })),
      ]
      if (props.onCollapse) {
        headKids.push(h('button', { key: 'collapse', type: 'button', className: 'ec-icon-btn', title: t('sessionsCollapse'), 'aria-label': t('sessionsCollapse'), onClick: props.onCollapse }, '«'))
      }
      return h('aside', { className: 'ec-sessions' + (variant === 'inline' ? ' ec-inline-sessions' : '') + (variant === 'full' ? ' ec-sessions--full' : ''), 'aria-label': t('sessionsTitle') },
        h('div', { className: 'ec-sessions-head' }, headKids),
        h('div', { className: 'ec-sessions-scroll' }, body),
        fallbackMenu ? h('div', {
          className: 'ec-session-menu',
          role: 'menu',
          style: { left: Math.max(8, fallbackMenu.x) + 'px', top: Math.max(8, fallbackMenu.y) + 'px' },
          onPointerDown: function (e) { if (e && typeof e.stopPropagation === 'function') e.stopPropagation() },
        },
          h('button', {
            type: 'button',
            role: 'menuitem',
            className: 'ec-session-menu-item',
            onClick: function () {
              const target = fallbackMenu.session
              setFallbackMenu(null)
              if (typeof props.onArchiveSession === 'function') props.onArchiveSession(target)
            },
          }, EC_ARCHIVE_SVG, h('span', null, t('archiveSession')))) : null)
    }

    function SessionsPane(props) {
      const t = (props && props.t) || translate
      const variant = (props && props.variant) || 'inline'
      const fallback = function (err, retry) {
        return h('aside', { className: 'ec-sessions' + (variant === 'inline' ? ' ec-inline-sessions' : '') + (variant === 'full' ? ' ec-sessions--full' : ''), 'aria-label': t('sessionsTitle') },
          h('div', { className: 'ec-sessions-head' }, h('span', { className: 'ec-sessions-title' }, t('sessionsTitle'))),
          h('div', { className: 'ec-sessions-scroll' },
            h('div', { className: 'ec-errorbar', role: 'alert' },
              h('span', null, t('sessionsError', { msg: String((err && err.message) || err || '') })),
              h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')))))
      }
      return h(EcErrorBoundary, { renderFallback: fallback }, h(SessionsPaneInner, props))
    }

    function WorkspaceTopBar(props) {
      const emp = employeeById(props.employee) || EMPLOYEES[0]
      return h('div', { className: 'ec-chat-head ec-shell-bar' },
        h('div', { className: 'ec-chat-id' },
          h(Avatar, { kind: props.employee, size: 34, alt: emp.name }),
          h('div', { className: 'ec-chat-idcol' },
            h('div', { className: 'ec-chat-line' },
              h('span', { className: 'ec-chat-name' }, emp.name),
              props.nameExtra || null,
              props.statusPill || null),
            h('div', { className: 'ec-chat-sub' },
              props.title ? h('span', { className: 'ec-chat-title', title: props.title }, props.title) : null,
              props.cwd ? h('span', { className: 'ec-chat-cwd', title: props.cwd }, props.cwd) : null,
              props.subExtra || null))),
        h('div', { className: 'ec-chat-actions' }, props.actions || null))
    }

    function HandoffNotice(props) {
      if (!props.text) return null
      return h('div', { className: 'ec-handoff-note', role: 'status' },
        h('span', { className: 'ec-handoff-icon', 'aria-hidden': true }, 'ⓘ'),
        h('span', null, props.text))
    }

    function WorkspaceShell(props) {
      return h('div', { className: 'ec-workspace-shell' + (props.className ? ' ' + props.className : '') },
        props.topbar || null,
        props.notice ? h(HandoffNotice, { t: props.t, text: props.notice }) : null,
        h('div', { className: 'ec-ws-shell-body' }, props.children))
    }

    function DeepSeekStatePill(props) {
      const t = props.t
      const dsStatus = props.dsStatus || { level: 'idle', key: 'dsIdle' }
      const pillCls = dsStatus.level === 'busy' ? 'ec-pill--running' : dsStatus.level === 'warn' ? 'ec-pill--warn' : 'ec-pill--idle'
      const dot = dsStatus.level === 'busy'
        ? h(Spinner)
        : h('span', { className: 'ec-pill-dot', style: dsStatus.level === 'warn' ? { background: 'var(--dsw-alias-state-warn-primary)' } : undefined })
      return h('span', { className: 'ec-pill ' + pillCls }, dot, h('span', null, t(dsStatus.key)))
    }

    function ChatHeader(props) {
      const t = props.t
      const binding = props.binding || null
      const status = props.status || null
      const convId = binding && binding.conversation_id ? String(binding.conversation_id) : ''
      const modelId = (status && status.model) || (binding && binding.model) || props.fallbackModel || ''
      const data = props.data || null
      const session = data && data.session ? data.session : null
      const cwd = (session && session.cwd) || props.cwd || ''
      const title = (session && (session.title || baseName(session.cwd))) || (props.session && (props.session.displayTitle || props.session.title)) || baseName(cwd) || ''
      const copiedPair = useState(false)
      const copied = copiedPair[0]
      const setCopied = copiedPair[1]
      const failedPair = useState(false)
      const failed = failedPair[0]
      const setFailed = failedPair[1]
      const timerRef = useRef(null)
      useEffect(function () {
        return function () { if (timerRef.current) clearTimeout(timerRef.current) }
      }, [])
      const onCopy = function () {
        if (!convId) return
        copyText(convId).then(function () {
          setCopied(true)
          setFailed(false)
          if (timerRef.current) clearTimeout(timerRef.current)
          timerRef.current = setTimeout(function () { setCopied(false) }, 1800)
        }).catch(function () {
          setCopied(false)
          setFailed(true)
        })
      }
      const copyLabel = copied ? t('copied') : failed ? t('copyFailed') : ''
      const nameExtra = [
        h('span', { key: 'model', className: 'ec-model-chip', title: modelId || t('modelUnset') }, modelDisplay(modelId) || t('modelUnset')),
      ]
      const subExtra = []
      if (convId) {
        subExtra.push(h('button', { key: 'conv', type: 'button', className: 'ec-conv-chip', title: t('copyBinding') + ' · ' + convId, onClick: onCopy }, shortId(convId, 8) + (copied ? ' ✓' : '')))
      } else {
        subExtra.push(h('span', { key: 'nobind', className: 'ec-conv-none' }, t('bindingNone')))
      }
      if (copyLabel) {
        subExtra.push(h('span', { key: 'copy', className: 'ec-note', role: 'status', style: failed ? { color: 'var(--dsw-alias-state-error-primary)' } : undefined }, copyLabel))
      }
      if (status && status.detail) subExtra.push(h('span', { key: 'detail', className: 'ec-chat-detail', title: String(status.detail) }, String(status.detail)))
      const actions = [
        h('button', { key: 'process', type: 'button', className: 'ec-btn', onClick: props.onOpenProcess }, t('process')),
        h('button', { key: 'native', type: 'button', className: 'ec-btn', title: t('openOriginalTitle'), onClick: props.onEnterNative }, t('openNativeDetail')),
      ]
      return h(WorkspaceTopBar, {
        t: t, employee: 'gemini', title: title, cwd: cwd,
        nameExtra: nameExtra,
        statusPill: h(PanelStatusDot, {
          t: t,
          level: status && (status.state === 'thinking' || status.state === 'tool') ? 'busy' : (status && status.state === 'failed' ? 'error' : 'ok'),
          labelKey: status && status.state === 'tool' ? 'gsTool' : (status && status.state === 'thinking' ? 'gsThinking' : (status && status.state === 'failed' ? 'gsFailed' : 'gsIdle')),
        }),
        subExtra: subExtra, actions: actions,
      })
    }

    function BusyBanner(props) {
      const t = props.t
      return h('div', { className: 'ec-busy', role: 'status' },
        h('span', { className: 'ec-busy-icon', 'aria-hidden': true }, 'ⓘ'),
        h('span', null, props.title ? t('busyOther', { title: props.title }) : t('busyOtherUnknown')),
        props.canGo ? h('button', { type: 'button', className: 'ec-link-btn', onClick: props.onGo }, t('goView')) : null)
    }

    function ToolDetail(props) {
      const t = props.t
      const tool = props.tool || {}
      const isError = !!tool.error || (tool.state !== 'running' && tool.state !== 'done')
      const stateLabel = tool.state === 'running'
        ? t('toolRunning')
        : isError ? (tool.state === 'cancelled' ? t('statusCancelled') : t('toolError')) : t('toolDone')
      const kids = [
        h('div', { key: 'head', className: 'ec-tool-head' },
          h('span', { key: 'name', className: 'ec-tool-name' }, tool.display_name || tool.name || 'tool'),
          h('span', { key: 'state', className: 'ec-tool-state' + (isError ? ' ec-tool-state--error' : '') },
            tool.state === 'running' ? h(Spinner, { small: true }) : null,
            h('span', null, stateLabel))),
      ]
      if (tool.error) kids.push(h('div', { key: 'err', className: 'ec-error-item', role: 'alert' }, String(tool.error)))
      if (tool.args_text) {
        kids.push(h('div', { key: 'args' },
          h('div', { className: 'ec-k' }, t('argsLabel')),
          h('pre', { className: 'ec-code' }, tool.args_text)))
      }
      if (tool.output) {
        kids.push(h('details', { key: 'out', className: 'ec-details' },
          h('summary', null, t('outputLabel', { n: tool.output.length })),
          h('pre', { className: 'ec-code' }, tool.output)))
      } else if (tool.state === 'done') {
        kids.push(h('div', { key: 'empty', className: 'ec-note' }, t('outputEmpty')))
      }
      if (tool.output_truncated) kids.push(h('div', { key: 'otr', className: 'ec-note' }, t('truncated')))
      if (tool.related_job_id) {
        kids.push(h('button', {
          key: 'job', type: 'button', className: 'ec-link',
          onClick: function () { if (props.onOpenJob) props.onOpenJob(tool.related_job_id) },
        }, t('jobLink', { id: tool.related_job_id })))
      }
      return h('div', { className: 'ec-tool-card' }, kids)
    }

    // Tools of one turn: running tools are compact lines; finished tools fold
    // into a single pill ("✓ 已调用 N 个工具 · Xs ▸") that expands on click.
    function ToolGroup(props) {
      const t = props.t
      const tools = props.tools || []
      const turn = props.turn || null
      const now = props.now
      const openPair = useState(false)
      const open = openPair[0]
      const setOpen = openPair[1]
      // A tool step only counts as live while its own turn is running; when a
      // turn was cancelled/failed mid-tool the frozen "running" step must not
      // keep spinning or count elapsed time forever.
      const turnLive = !!(turn && turn.status === 'running')
      const running = []
      const finished = []
      for (let i = 0; i < tools.length; i++) {
        if (turnLive && tools[i] && tools[i].state === 'running') running.push(tools[i])
        else finished.push(tools[i])
      }
      const nodes = []
      const startMs = turn && turn.started_at ? Date.parse(turn.started_at) : NaN
      const endMs = turnLive ? now : (turn && turn.finished_at ? Date.parse(turn.finished_at) : now)
      const elapsedOf = function (tool) {
        if (Number.isFinite(tool.duration_seconds) && tool.duration_seconds >= 0) return fmtSecs(tool.duration_seconds)
        if (Number.isFinite(startMs) && Number.isFinite(endMs)) return fmtSecs(Math.max(0, (endMs - startMs) / 1000))
        return ''
      }
      if (running.length) {
        running.forEach(function (tool, i) {
          const elapsed = elapsedOf(tool)
          nodes.push(h('div', { key: 'run-' + i, className: 'ec-tool-run' },
            h(Spinner, { small: true }),
            h('span', { className: 'ec-tool-run-name' }, tool.display_name || tool.name || 'tool'),
            elapsed ? h('span', { className: 'ec-tool-run-time' }, elapsed) : null))
        })
      }
      const capsuleTools = running.length ? finished : tools
      if (capsuleTools.length) {
        let errorCount = 0
        for (let i = 0; i < capsuleTools.length; i++) {
          const x = capsuleTools[i]
          if (x && (x.error || x.state !== 'done')) errorCount++
        }
        const n = capsuleTools.length
        const totalSec = toolsElapsedSeconds(capsuleTools, turn, now)
        let label = errorCount ? t('toolsCalledSomeFailed', { n: n, f: errorCount }) : t('toolsCalled', { n: n })
        if (totalSec !== null && totalSec > 0) label += ' · ' + fmtSecs(totalSec)
        label += open ? ' ▾' : ' ▸'
        nodes.push(h('button', {
          key: 'capsule',
          type: 'button',
          className: 'ec-tools-capsule' + (errorCount ? ' ec-tools-capsule--error' : ''),
          'aria-expanded': !!open,
          onClick: function () { setOpen(function (v) { return !v }) },
        }, label))
        if (open) {
          nodes.push(h('div', { key: 'expanded', className: 'ec-tools-expanded' }, capsuleTools.map(function (tool, i) {
            return h(ToolDetail, { key: 'td-' + i, tool: tool, t: t, onOpenJob: props.onOpenJob })
          })))
        }
      }
      return h('div', { className: 'ec-toolgroup' }, nodes)
    }

    function GeminiTurnBlock(props) {
      const t = props.t
      const turn = props.turn || {}
      const now = props.now
      const syncOpenPair = useState(false)
      const syncOpen = syncOpenPair[0]
      const setSyncOpen = syncOpenPair[1]
      const rawUserText = String(turn.user_text || '')
      const parsedSync = parseGroupSyncPrompt(rawUserText)
      const retryUserText = parsedSync && parsedSync.body ? parsedSync.body : rawUserText
      const timeline = Array.isArray(turn.timeline) ? turn.timeline : []
      const tools = []
      const errors = []
      const assistantTexts = []
      let textTruncated = false
      for (let i = 0; i < timeline.length; i++) {
        const item = timeline[i]
        if (!item) continue
        if (item.kind === 'tool') tools.push(item)
        else if (item.kind === 'error' && item.text) errors.push(item)
        else if (item.kind === 'assistant' && typeof item.text === 'string' && item.text.trim()) {
          assistantTexts.push(item.text)
          if (item.text_truncated) textTruncated = true
        }
      }
      const text = assistantTexts.join('\n\n')
      const finalText = (typeof turn.response === 'string' && turn.response.trim()) ? turn.response : text
      const status = turn.status || ''
      const running = status === 'running'
      const failed = status === 'failed'
      const cancelled = status === 'cancelled'
      const hasRunningTool = tools.some(function (x) { return x && x.state === 'running' })
      const body = []
      if (tools.length) body.push(h(ToolGroup, { key: 'tools', tools: tools, turn: turn, now: now, t: t, onOpenJob: props.onOpenJob }))
      errors.forEach(function (it, i) {
        body.push(h('div', { key: 'tlerr-' + i, className: 'ec-error-item', role: 'alert' }, String(it.text || '')))
      })
      if (text) body.push(h('div', { key: 'text', className: 'ec-reply-text' }, text))
      if (text && textTruncated) body.push(h('div', { key: 'trunc', className: 'ec-note' }, t('truncated')))
      if (running && !text && !hasRunningTool) {
        body.push(h('div', { key: 'thinking', className: 'ec-thinking' }, h(Spinner), h('span', null, t('thinking'))))
      }
      if (!running && !failed && !cancelled && !text && !tools.length && !errors.length) {
        body.push(h('div', { key: 'empty', className: 'ec-note' }, t('emptyReply')))
      }
      if (failed || cancelled) {
        const msg = turn.error ? String(turn.error) : (failed ? t('turnErrorFallback') : t('cancelledNote'))
        body.push(h('div', { key: 'turnerr', className: 'ec-error-item', role: 'alert' },
          h('div', null, msg),
          turn.user_text
            ? h('button', { type: 'button', className: 'ec-link', onClick: function () { if (props.onRetryTurn) props.onRetryTurn(retryUserText) } }, t('retrySend'))
            : null))
      }
      const foot = []
      if (turn.finished_at) foot.push(fmtClock(turn.finished_at))
      else if (turn.started_at) foot.push(fmtClock(turn.started_at))
      let durSec = null
      if (Number.isFinite(turn.duration_seconds) && turn.duration_seconds >= 0) durSec = turn.duration_seconds
      else {
        const a = asDate(turn.started_at)
        const b = turn.finished_at ? asDate(turn.finished_at) : (running ? new Date(now) : null)
        if (a && b) durSec = Math.max(0, (b.getTime() - a.getTime()) / 1000)
      }
      if (durSec !== null) foot.push(t('duration') + ' ' + fmtSecs(durSec))
      const toks = totalTokensOf(turn.usage)
      if (toks !== null) foot.push(t('tokens', { n: fmtNumber(toks) }))
      if (turn.model) foot.push(modelDisplay(turn.model))
      if (foot.length) body.push(h('div', { key: 'foot', className: 'ec-foot' }, foot.join(' · ')))
      if (!running && finalText && typeof props.onHandoffToDeepSeek === 'function') {
        body.push(h('div', { key: 'handoff', className: 'ec-handoff-row' },
          h('button', {
            type: 'button', className: 'ec-handoff-btn',
            title: t('handoffToDeepSeek'),
            onClick: function () { props.onHandoffToDeepSeek(finalText) },
          }, t('handoffToDeepSeek'))))
      }
      let syncLabel = ''
      if (parsedSync) {
        if (parsedSync.kind === 'synthesis') {
          syncLabel = parsedSync.deltaCount > 0 ? t('groupSyncFoldSynth', { n: parsedSync.deltaCount }) : t('groupSyncFoldSynthPlain')
        } else if (parsedSync.hasConfig && parsedSync.deltaCount > 0) {
          syncLabel = t('groupSyncFoldBoth', { n: parsedSync.deltaCount })
        } else if (parsedSync.hasConfig) {
          syncLabel = t('groupSyncFoldConfig')
        } else if (parsedSync.deltaCount > 0) {
          syncLabel = t('groupSyncFoldDelta', { n: parsedSync.deltaCount })
        } else {
          syncLabel = t('groupSyncFoldPlain')
        }
      }
      return h(React.Fragment, null,
        h('div', { key: 'user', className: 'ec-user-row' },
          h('div', { className: 'ec-user-bubble' },
            turn.source === 'command' ? h('span', { className: 'ec-source-tag' }, t('sourceCommand')) : null,
            parsedSync
              ? [
                  h('div', { key: 'sync-fold', className: 'ec-sync-fold' },
                    h('button', {
                      type: 'button', className: 'ec-sync-fold-btn', 'aria-expanded': syncOpen ? 'true' : 'false',
                      onClick: function () { setSyncOpen(!syncOpen) },
                    }, syncLabel + ' ' + (syncOpen ? '▾' : '▸')),
                    syncOpen ? h('pre', { key: 'sync-body', className: 'ec-sync-fold-body' }, parsedSync.header) : null),
                  parsedSync.body ? h('div', { key: 'sync-text', className: 'ec-sync-body' }, parsedSync.body) : null,
                ]
              : rawUserText)),
        h('div', { key: 'assistant', className: 'ec-assistant' },
          h('div', { className: 'ec-assistant-av' }, h(Avatar, { kind: 'gemini', size: 28, alt: 'Gemini' })),
          h('div', { className: 'ec-assistant-body' }, body)))
    }

    function GeminiEmpty(props) {
      const t = props.t
      return h('div', { className: 'ec-empty' },
        h(Avatar, { kind: 'gemini', size: 64, alt: 'Gemini' }),
        h('div', { className: 'ec-empty-title' }, t('emptyTitle')),
        h('div', { className: 'ec-empty-hint' }, t('emptyHint')),
        h('div', { className: 'ec-starters' }, STARTERS.map(function (key) {
          return h('button', {
            key: key, type: 'button', className: 'ec-starter',
            onClick: function () { if (props.onPickStarter) props.onPickStarter(t(key)) },
          }, t(key))
        })))
    }

    function StreamSkeleton(props) {
      const t = props.t
      return h('div', { className: 'ec-skeleton', role: 'status' },
        h('div', { className: 'ec-skel ec-skel--title' }),
        h('div', { className: 'ec-skel ec-skel--bubble' }),
        h('div', { className: 'ec-skel ec-skel--line' }),
        h('div', { className: 'ec-skel ec-skel--line2' }),
        h('div', { className: 'ec-skel ec-skel--line3' }),
        h('div', { className: 'ec-note' }, t('loadingThread')))
    }

    function MessageStream(props) {
      const t = props.t
      const data = props.data
      const turns = Array.isArray(props.turns) ? props.turns : []
      const sessionId = props.sessionId
      const awaitingHere = !!props.awaitingHere
      const scrollRef = useRef(null)
      const nearRef = useRef(true)
      const jumpPair = useState(false)
      const showJump = jumpPair[0]
      const setShowJump = jumpPair[1]

      const onScroll = function () {
        const el = scrollRef.current
        if (!el) return
        const dist = el.scrollHeight - el.scrollTop - el.clientHeight
        const near = dist < 48
        nearRef.current = near
        setShowJump(!near)
      }
      const jumpBottom = function () {
        const el = scrollRef.current
        nearRef.current = true
        setShowJump(false)
        if (!el) return
        try { el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }) } catch (e) { el.scrollTop = el.scrollHeight }
      }
      // Session switch (or explicit reset after "新对话"): start pinned to bottom.
      useEffect(function () {
        nearRef.current = true
        setShowJump(false)
        const el = scrollRef.current
        if (el) el.scrollTop = el.scrollHeight
      }, [sessionId, props.scrollReset])
      // New content / streaming follows only while the user is near the bottom (<48px).
      useEffect(function () {
        if (!nearRef.current) return
        const el = scrollRef.current
        if (el) el.scrollTop = el.scrollHeight
      }, [turns, awaitingHere, props.loading, props.error, sessionId, props.now])

      const inner = []
      if (data && props.error) {
        inner.push(h('div', { key: 'refresh-err', className: 'ec-errorbar', role: 'alert' },
          h('span', null, t('refreshFailed')),
          h('button', { type: 'button', className: 'ec-link', onClick: props.onReload }, t('retry'))))
      }
      if (!data && props.loading) inner.push(h(StreamSkeleton, { key: 'sk', t: t }))
      if (!data && !props.loading && props.error) {
        inner.push(h('div', { key: 'load-err', className: 'ec-empty', role: 'alert' },
          h('div', { className: 'ec-empty-title' }, t('loadFailed', { msg: props.error })),
          h('button', { type: 'button', className: 'ec-btn', onClick: props.onReload }, t('retry'))))
      }
      if (data) {
        if (turns.length) {
          let prevDay = null
          turns.forEach(function (turn, idx) {
            const dk = dayKeyOf(turn && turn.started_at)
            const label = dayLabelOf(turn && turn.started_at, t)
            if (label && dk !== prevDay) {
              inner.push(h('div', { key: 'day-' + idx, className: 'ec-day' }, label))
              prevDay = dk
            }
            inner.push(h(GeminiTurnBlock, {
              key: (turn && turn.turn_id) || ('turn-' + idx),
              t: t, turn: turn, now: props.now, onRetryTurn: props.onRetryTurn, onOpenJob: props.onOpenJob,
              onHandoffToDeepSeek: props.onHandoffToDeepSeek,
            }))
          })
        } else if (!awaitingHere) {
          inner.push(h(GeminiEmpty, { key: 'empty', t: t, onPickStarter: props.onPickStarter }))
        }
        if (awaitingHere) {
          inner.push(h('div', { key: 'awaiting', className: 'ec-awaiting' }, h(Spinner), h('span', null, t('awaiting'))))
        }
      }
      return h('div', { className: 'ec-stream-wrap' },
        h('div', {
          className: 'ec-stream', ref: scrollRef, onScroll: onScroll, role: 'log', 'aria-label': t('rightTitle'),
        }, h('div', { className: 'ec-stream-inner' }, inner)),
        showJump ? h('button', { type: 'button', className: 'ec-jump', onClick: jumpBottom }, '↓ ' + t('backToLatest')) : null)
    }

    // ---- v9 voice input for custom (Gemini / group) composers -------------------
    // Uses the enabled DSH speech Remote (`remote.speech.transcribe`) with a
    // bounded 16 kHz mono PCM16 WAV captured in this browser. Transcribing only
    // inserts text into the local draft; it never submits automatically.
    function ecVoiceEncodeWave(samples) {
      const bytes = new Uint8Array(44 + samples.length * 2)
      const view = new DataView(bytes.buffer)
      const text = function (at, value) { for (let i = 0; i < value.length; i++) bytes[at + i] = value.charCodeAt(i) }
      text(0, 'RIFF'); view.setUint32(4, bytes.length - 8, true); text(8, 'WAVE'); text(12, 'fmt ')
      view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true)
      view.setUint32(24, 16000, true); view.setUint32(28, 32000, true)
      view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, 'data')
      view.setUint32(40, samples.length * 2, true)
      for (let i = 0; i < samples.length; i++) {
        const value = Math.max(-1, Math.min(1, samples[i]))
        view.setInt16(44 + i * 2, Math.round(value * (value < 0 ? 32768 : 32767)), true)
      }
      return bytes
    }
    function ecVoiceAudioBase64(bytes) {
      let text = ''
      for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192))
      return btoa(text)
    }
    function createEcVoiceCapture() {
      let stream = null
      let recorder = null
      let context = null
      let levelSource = null
      let analyser = null
      let levelData = null
      const chunks = []
      let disposed = false
      let disposal = null
      const release = function () {
        if (disposal) return disposal
        disposal = (async function () {
          if (recorder && recorder.state === 'recording') { try { recorder.stop() } catch (e) { /* ignore */ } }
          if (stream) { try { stream.getTracks().forEach(function (tr) { tr.stop() }) } catch (e) { /* ignore */ } stream = null }
          try { if (levelSource) levelSource.disconnect() } catch (e) { /* ignore */ }
          levelSource = null
          analyser = null
          levelData = null
          const ctx = context
          context = null
          try { if (ctx && ctx.state !== 'closed') await ctx.close() } catch (e) { /* ignore */ }
        })()
        return disposal
      }
      return {
        start: async function (onInterrupted) {
          if (typeof navigator === 'undefined' || !navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') throw new Error('麦克风不可用')
          if (typeof MediaRecorder === 'undefined') throw new Error('当前环境不支持录音')
          let s
          try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: false }) } catch (e) {
            const name = e && e.name ? e.name : ''
            throw new Error(name === 'NotAllowedError' ? '麦克风权限被拒绝' : (name === 'NotFoundError' || name === 'OverconstrainedError' ? '未找到可用的麦克风' : '无法打开麦克风'))
          }
          if (disposed) { try { s.getTracks().forEach(function (tr) { tr.stop() }) } catch (e) { /* ignore */ } throw new Error('已取消录音') }
          stream = s
          const AC = (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) || null
          if (AC) { try { context = new AC() } catch (e) { context = null } }
          if (context) {
            try {
              if (context.state === 'suspended' && typeof context.resume === 'function') {
                try { await context.resume() } catch (e) { /* ignore autoplay resume */ }
              }
              levelSource = context.createMediaStreamSource(stream)
              analyser = context.createAnalyser()
              analyser.fftSize = 512
              analyser.smoothingTimeConstant = 0.65
              levelData = new Uint8Array(analyser.fftSize)
              levelSource.connect(analyser)
            } catch (e) { levelSource = null; analyser = null; levelData = null }
          }
          try {
            const tracks = typeof stream.getTracks === 'function' ? stream.getTracks() : []
            tracks.forEach(function (tr) {
              if (tr && typeof tr.addEventListener === 'function') {
                tr.addEventListener('ended', function () {
                  if (!disposed && typeof onInterrupted === 'function') onInterrupted()
                })
              }
            })
            recorder = new MediaRecorder(stream)
            recorder.ondataavailable = function (event) { if (!disposed && event && event.data && event.data.size > 0) chunks.push(event.data) }
            recorder.onerror = function () { if (!disposed && typeof onInterrupted === 'function') onInterrupted() }
            recorder.start()
          } catch (e) { await release(); throw new Error('无法开始录音') }
        },
        amplitude: function () {
          if (!analyser || !levelData) return 0
          try {
            analyser.getByteTimeDomainData(levelData)
            let sum = 0
            for (let i = 0; i < levelData.length; i++) { const v = (levelData[i] - 128) / 128; sum += v * v }
            const rms = Math.sqrt(sum / levelData.length)
            return Math.max(0, Math.min(1, rms * 4.5))
          } catch (e) { return 0 }
        },
        stop: async function (maxDurationSeconds) {
          if (!recorder || !context || recorder.state !== 'recording') { await release(); throw new Error('没有正在进行的录音') }
          try {
            await new Promise(function (resolve, reject) {
              recorder.onstop = function () { resolve() }
              recorder.onerror = function () { reject(new Error('录音失败')) }
              recorder.stop()
            })
            if (stream) { stream.getTracks().forEach(function (tr) { tr.stop() }) }
            const blob = new Blob(chunks, { type: recorder.mimeType })
            if (blob.size === 0) throw new Error('没有录到声音')
            const decoded = await context.decodeAudioData(await blob.arrayBuffer())
            const OfflineCtx = (typeof window !== 'undefined' && (window.OfflineAudioContext || window.webkitOfflineAudioContext)) || null
            if (!OfflineCtx) throw new Error('音频重采样不可用')
            const off = new OfflineCtx(1, Math.max(1, Math.floor(Math.min(decoded.duration, maxDurationSeconds) * 16000)), 16000)
            const source = off.createBufferSource()
            source.buffer = decoded
            source.connect(off.destination)
            source.start()
            const rendered = await off.startRendering()
            return ecVoiceEncodeWave(rendered.getChannelData(0))
          } finally { disposed = true; await release() }
        },
        dispose: async function () { disposed = true; await release() },
      }
    }
    const EC_MIC_SVG = h('svg', { width: 16, height: 16, 'data-icon': 'dsw-icon-microphone-outline-regular', 'aria-hidden': true },
      h('use', { href: '#dsw-icon-microphone-outline-regular' }))
    const EC_STAT_GAUGE_SVG = h('svg', { width: 14, height: 14, 'data-icon': 'dsw-icon-gauge-outline-regular', 'aria-hidden': true },
      h('use', { href: '#dsw-icon-gauge-outline-regular' }))
    const EC_STAT_DB_SVG = h('svg', { width: 14, height: 14, 'data-icon': 'dsw-icon-database-outline-regular', 'aria-hidden': true },
      h('use', { href: '#dsw-icon-database-outline-regular' }))
    const EC_SEND_SVG = h('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': true },
      h('path', { d: 'M8.3125 0.980183C8.66767 1.0531 8.97902 1.20418 9.2627 1.43233C9.48724 1.61297 9.73029 1.85793 9.97949 2.10714L14.707 6.83468L13.293 8.24874L9 3.95577V15.0417H7V3.95577L2.70703 8.24874L1.29297 6.83468L6.02051 2.10714C6.26971 1.85793 6.51277 1.61297 6.7373 1.43233C6.97662 1.23986 7.28445 1.04402 7.6875 0.980183C7.8973 0.947006 8.1031 0.95516 8.3125 0.980183Z', fill: 'currentColor' }))
    const EC_STOP_SVG = h('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': true }, h('rect', { x: 3, y: 3, width: 10, height: 10, rx: 3, fill: 'currentColor' }))

    /** Collapse empty draft strictly to 36px (matching native InputBar .input floor) and auto-grow up to 336px. */
    function resizeNativeTextarea(el, draft) {
      if (!el || !el.style) return
      try {
        if (!draft) { el.style.height = '36px'; return }
        el.style.height = '0px'
        const next = Math.min(336, Math.max(36, el.scrollHeight || 36))
        el.style.height = next + 'px'
      } catch (e) { /* ignore */ }
    }

    /** Exact native DSH token-format.ts compact formatter: 517 / 12.2K / 517K / 1.2M / 847M. */
    function formatCompactTokens(value) {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return '0'
      const v = Math.round(value)
      const scaled = function (candidate) { return candidate >= 100 ? String(Math.round(candidate)) : String(Math.round(candidate * 10) / 10) }
      if (v < 1000) return String(v)
      if (v < 1000000) return scaled(v / 1000) + 'K'
      return scaled(v / 1000000) + 'M'
    }

    /** Exact native DSH token-format.ts cache-hit percentage without falsely rounding partial hits to 100%. */
    function formatCacheHitPercentNative(cacheReadTokens, promptTokens) {
      if (!Number.isFinite(promptTokens) || promptTokens <= 0) return null
      const cr = Math.max(0, Math.round(cacheReadTokens))
      const pt = Math.max(1, Math.round(promptTokens))
      const missed = pt - cr
      if (missed <= 0) return '100'
      const pct = Math.round((cr / pt) * 100)
      if (pct < 100) return String(pct)
      let places = 1
      let scaledGap = missed * 200
      const denomTens = Math.floor(pt / 10)
      while (denomTens > 0 && scaledGap <= denomTens && places < 6) { scaledGap *= 10; places += 1 }
      const denomOnes = pt % 10
      let loss = 5
      for (let k = 1; k < 5; k++) {
        const factor = k * 2 + 1
        const threshold = factor * denomTens + Math.floor((factor * denomOnes) / 10)
        if (scaledGap <= threshold) { loss = k; break }
      }
      return '99.' + '9'.repeat(places - 1) + String(10 - loss)
    }

    /** Token & activity metrics supported by the Gemini relay usage object (absent fields are never invented). */
    function geminiComposerMetrics(data) {
      const turns = data && Array.isArray(data.turns) ? data.turns : []
      let hasAny = false
      let turnsCount = 0
      let stepsCount = 0
      let lastTokens = null
      let totalTokens = 0
      let inputSum = 0
      let cacheReadSum = 0
      let outputSum = 0
      let hasInput = false
      let hasCacheField = false
      let hasOutput = false
      for (let i = 0; i < turns.length; i++) {
        const turn = turns[i]
        if (!turn || typeof turn !== 'object') continue
        turnsCount += 1
        if (Array.isArray(turn.tools)) stepsCount += turn.tools.length
        else if (typeof turn.tool_count === 'number' && Number.isFinite(turn.tool_count)) stepsCount += Math.max(0, Math.round(turn.tool_count))
        const meta = turn.meta && typeof turn.meta === 'object' ? turn.meta : null
        const usage = (turn.usage && typeof turn.usage === 'object') ? turn.usage
          : (meta && meta.usage && typeof meta.usage === 'object' ? meta.usage
            : (meta && meta.last_step_usage && typeof meta.last_step_usage === 'object' ? meta.last_step_usage : null))
        if (!usage) continue
        const tokens = totalTokensOf(usage)
        if (typeof usage.input_tokens === 'number' && Number.isFinite(usage.input_tokens)) { inputSum += Math.max(0, usage.input_tokens); hasInput = true }
        if (typeof usage.cache_read_tokens === 'number' && Number.isFinite(usage.cache_read_tokens)) { cacheReadSum += Math.max(0, usage.cache_read_tokens); hasCacheField = true }
        if (typeof usage.output_tokens === 'number' && Number.isFinite(usage.output_tokens)) { outputSum += Math.max(0, usage.output_tokens); hasOutput = true }
        if (tokens === null) continue
        hasAny = true
        lastTokens = tokens
        totalTokens += tokens
      }
      return {
        hasAny: hasAny,
        turnsCount: turnsCount,
        stepsCount: stepsCount,
        lastTokens: lastTokens,
        totalTokens: totalTokens,
        inputSum: inputSum,
        cacheReadSum: cacheReadSum,
        outputSum: outputSum,
        hasInput: hasInput,
        hasCacheField: hasCacheField,
        hasOutput: hasOutput,
        // Antigravity reports uncached input_tokens and cache_read_tokens as
        // separate parts of the prompt (total_tokens includes both). Native
        // cache-hit math divides cached prompt tokens by all prompt tokens.
        cacheHitPct: (hasInput && hasCacheField && (inputSum + cacheReadSum) > 0) ? Math.max(0, Math.min(100, Math.round((cacheReadSum / (inputSum + cacheReadSum)) * 100))) : null,
        cacheHitText: (hasInput && hasCacheField && (inputSum + cacheReadSum) > 0) ? formatCacheHitPercentNative(cacheReadSum, inputSum + cacheReadSum) : null,
      }
    }

    /** Native DSH StatsPills-aligned dock for Gemini private chat (exact icons, K/M tok format, click-open detail dialog). */
    function GeminiStatsDock(props) {
      const t = props.t
      const m = props.metrics || { hasAny: false, turnsCount: 0, stepsCount: 0 }
      const [open, setOpen] = useState(false)
      const anchorRef = useRef(null)
      useEffect(function () {
        if (!open) return undefined
        if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return undefined
        const onPointer = function (e) {
          const root = anchorRef.current
          if (root && e && e.target && typeof root.contains === 'function' && root.contains(e.target)) return
          setOpen(false)
        }
        const onKey = function (e) { if (e && e.key === 'Escape') setOpen(false) }
        document.addEventListener('pointerdown', onPointer)
        document.addEventListener('keydown', onKey)
        return function () {
          try { document.removeEventListener('pointerdown', onPointer) } catch (e) { /* ignore */ }
          try { document.removeEventListener('keydown', onKey) } catch (e) { /* ignore */ }
        }
      }, [open])
      useEffect(function () { if (!m.hasAny && open) setOpen(false) }, [m.hasAny, open])
      const hasDockContent = !!(m.hasAny || m.turnsCount > 0)
      if (!hasDockContent) {
        return h('div', { className: 'ec-native-composer-dock', 'data-composer-dock': '', 'aria-hidden': 'true' }, null)
      }
      const pills = []
      if (m.turnsCount > 0) {
        const actText = m.stepsCount > 0
          ? t('composerStatsCounts', { turns: m.turnsCount, steps: m.stepsCount })
          : t('composerStatsTurns', { turns: m.turnsCount })
        pills.push(h('span', { key: 'activity', className: 'ec-stat-anchor', 'data-composer-stat': 'activity' },
          h('span', { className: 'ec-stat-pill', title: actText },
            EC_STAT_GAUGE_SVG,
            h('span', { className: 'ec-stat-label' }, actText))))
      }
      if (m.hasAny) {
        const compactTotal = t('composerTokCount', { count: formatCompactTokens(m.totalTokens) })
        const exactTotal = t('composerTokCount', { count: fmtNumber(m.totalTokens) })
        const cacheStr = m.cacheHitText !== undefined && m.cacheHitText !== null ? m.cacheHitText : (m.cacheHitPct !== null && m.cacheHitPct !== undefined ? String(m.cacheHitPct) : null)
        const cacheText = cacheStr !== null ? t('composerCacheHit', { n: cacheStr }) : null
        const ariaText = cacheText ? (compactTotal + ' · ' + cacheText) : compactTotal
        const rows = []
        if (m.lastTokens !== null) {
          rows.push(h('dt', { key: 'r-k' }, t('composerUsageRoundRow')), h('dd', { key: 'r-v' }, t('composerTokCount', { count: fmtNumber(m.lastTokens) })))
        }
        if (cacheStr !== null) {
          rows.push(h('dt', { key: 'c-k' }, t('composerUsageCacheHitRow')), h('dd', { key: 'c-v' }, cacheStr + '%'))
        }
        if (m.hasInput) {
          rows.push(h('dt', { key: 'i-k' }, t('composerUsageInputRow')), h('dd', { key: 'i-v' }, t('composerTokCount', { count: fmtNumber(m.inputSum) })))
        }
        if (m.hasCacheField) {
          rows.push(h('dt', { key: 'cr-k' }, t('composerUsageCacheReadRow')), h('dd', { key: 'cr-v' }, t('composerTokCount', { count: fmtNumber(m.cacheReadSum) })))
        }
        if (m.hasOutput) {
          rows.push(h('dt', { key: 'o-k' }, t('composerUsageOutputRow')), h('dd', { key: 'o-v' }, t('composerTokCount', { count: fmtNumber(m.outputSum) })))
        }
        pills.push(h('span', { key: 'usage', ref: anchorRef, className: 'ec-stat-anchor', 'data-composer-stat': 'usage' },
          h('button', {
            type: 'button',
            className: 'ec-stat-pill',
            'aria-haspopup': 'dialog',
            'aria-expanded': open ? 'true' : 'false',
            'aria-label': ariaText,
            title: t('composerUsageTitle', { round: fmtNumber(m.lastTokens), total: fmtNumber(m.totalTokens) }),
            onClick: function () { setOpen(function (v) { return !v }) },
          },
          EC_STAT_DB_SVG,
          h('span', { className: 'ec-stat-label' },
            compactTotal,
            cacheText ? h('span', { className: 'ec-stat-sep', 'aria-hidden': true }, '·') : null,
            cacheText || null)),
          open ? h('div', { className: 'ec-stat-dialog', role: 'dialog', 'aria-label': t('composerUsageDialogTitle') },
            h('div', { className: 'ec-stat-dialog-title' },
              h('span', { className: 'ec-stat-dialog-label' }, EC_STAT_DB_SVG, t('composerUsageDialogTitle')),
              h('span', { className: 'ec-stat-dialog-val' }, exactTotal)),
            h('div', { className: 'ec-stat-dialog-rule', 'aria-hidden': true }),
            h('dl', { className: 'ec-stat-dialog-dl' }, rows)) : null))
      }
      return h('div', { className: 'ec-native-composer-dock', 'data-composer-dock': '' }, pills)
    }
    /** Native-matching rAF SVG waveform: updates 80 line elements directly with zero React state churn (mirrors Waveform.tsx). */
    function EcVoiceWaveform(props) {
      const svgRef = useRef(null)
      const capRef = props.capRef
      useEffect(function () {
        if (typeof requestAnimationFrame !== 'function' || !svgRef.current) return undefined
        const nodes = svgRef.current.querySelectorAll ? Array.from(svgRef.current.querySelectorAll('line')).reverse() : []
        if (!nodes.length) return undefined
        const bars = nodes.map(function (el) { return { el: el, level: 0 } })
        let frameId = 0
        let prev = -Infinity
        const draw = function (now) {
          if (now - prev >= 50) {
            prev = now
            const c = capRef && capRef.current ? capRef.current : null
            let next = 0
            if (c && typeof c.amplitude === 'function') { try { next = c.amplitude() } catch (e) { next = 0 } }
            for (let i = 0; i < bars.length; i++) {
              const bar = bars[i]
              const prevLevel = bar.level
              bar.level = next
              next = prevLevel
              const half = 1 + Math.min(1, bar.level * 1.4) * 17
              bar.el.setAttribute('y1', String(20 - half))
              bar.el.setAttribute('y2', String(20 + half))
            }
          }
          frameId = requestAnimationFrame(draw)
        }
        frameId = requestAnimationFrame(draw)
        return function () { if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frameId) }
      }, [capRef])
      return h('span', { className: 'ec-voice-wave', role: 'img', 'aria-label': props.label, title: props.label },
        h('svg', { ref: svgRef, className: 'ec-voice-wave-svg', viewBox: '0 0 640 40', preserveAspectRatio: 'none', 'aria-hidden': true },
          Array.from({ length: 80 }, function (_, idx) {
            const x = idx * 8 + 4
            return h('line', {
              key: idx, x1: x, x2: x, y1: 19, y2: 21,
              stroke: 'currentColor', strokeWidth: 3, strokeLinecap: 'round',
              opacity: 0.25 + idx / 120,
            })
          })))
    }

    function EcVoiceButton(props) {
      const t = props.t
      const availableNow = function () {
        try { return typeof props.available === 'function' ? props.available() : props.available } catch (e) { return undefined }
      }
      const availableAtRender = availableNow()
      const [phase, setPhase] = useState('idle')
      const [message, setMessage] = useState('')
      const phaseRef = useRef('idle')
      phaseRef.current = phase
      const capRef = useRef(null)
      const genRef = useRef(0)
      const abortRef = useRef(null)
      const timerRef = useRef(null)
      const onTextRef = useRef(props.onText)
      onTextRef.current = props.onText
      const onActiveChangeRef = useRef(props.onActiveChange)
      onActiveChangeRef.current = props.onActiveChange
      const expanded = phase !== 'idle'
      useEffect(function () {
        if (typeof onActiveChangeRef.current === 'function') {
          try { onActiveChangeRef.current(expanded) } catch (e) { /* ignore */ }
        }
      }, [expanded])
      useEffect(function () {
        return function () {
          if (typeof onActiveChangeRef.current === 'function') {
            try { onActiveChangeRef.current(false) } catch (e) { /* ignore */ }
          }
        }
      }, [])
      const clearTimer = function () {
        if (timerRef.current) { try { clearTimeout(timerRef.current) } catch (e) { /* ignore */ } timerRef.current = null }
      }
      const reset = function () {
        genRef.current += 1
        clearTimer()
        const cap = capRef.current
        capRef.current = null
        if (cap) { try { cap.dispose() } catch (e) { /* ignore */ } }
        if (abortRef.current) { try { abortRef.current.abort() } catch (e) { /* ignore */ } abortRef.current = null }
        setMessage('')
        setPhase('idle')
      }
      useEffect(function () { return function () {
        genRef.current += 1
        if (timerRef.current) { try { clearTimeout(timerRef.current) } catch (e) { /* ignore */ } timerRef.current = null }
        const cap = capRef.current
        capRef.current = null
        if (cap) { try { cap.dispose() } catch (e) { /* ignore */ } }
        if (abortRef.current) { try { abortRef.current.abort() } catch (e) { /* ignore */ } }
      } }, [])
      useEffect(function () { reset() }, [props.sessionId])
      useEffect(function () {
        if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return undefined
        const onVisibility = function () {
          if (document.hidden && phaseRef.current === 'recording') reset()
        }
        const onBlur = function () {
          if (phaseRef.current === 'recording') reset()
        }
        const onEscape = function (e) {
          if (e && e.key === 'Escape' && phaseRef.current !== 'idle') {
            if (typeof e.preventDefault === 'function') e.preventDefault()
            reset()
          }
        }
        document.addEventListener('visibilitychange', onVisibility)
        document.addEventListener('keydown', onEscape)
        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('blur', onBlur)
        return function () {
          try { document.removeEventListener('visibilitychange', onVisibility) } catch (e) { /* ignore */ }
          try { document.removeEventListener('keydown', onEscape) } catch (e) { /* ignore */ }
          try { if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') window.removeEventListener('blur', onBlur) } catch (e) { /* ignore */ }
        }
      }, [])
      const start = async function () {
        if (props.disabled || phase === 'requesting' || phase === 'recording' || phase === 'transcribing') return
        if (availableNow() === false) { setMessage(t('voiceUnavailable')); setPhase('error'); return }
        if (typeof props.transcribe !== 'function') { setMessage(t('voiceUnavailable')); setPhase('error'); return }
        const gen = ++genRef.current
        const cap = createEcVoiceCapture()
        capRef.current = cap
        setMessage(''); setPhase('requesting')
        try {
          await cap.start(function () {
            if (gen !== genRef.current || phaseRef.current !== 'recording') return
            clearTimer()
            capRef.current = null
            try { cap.dispose() } catch (e2) { /* ignore */ }
            setMessage(t('voiceFailed'))
            setPhase('error')
          })
          if (gen !== genRef.current) { try { cap.dispose() } catch (e) { /* ignore */ } return }
          setPhase('recording')
          phaseRef.current = 'recording'
          // Native voice-input stops recording at maxDurationSeconds (120s);
          // keep the same bound for the custom composer mic.
          timerRef.current = setTimeout(function () { void stop() }, 120000)
        } catch (e) {
          if (gen !== genRef.current) return
          capRef.current = null
          try { cap.dispose() } catch (e2) { /* ignore */ }
          const msg = e && e.message ? String(e.message) : ''
          setMessage(msg && msg.length <= 120 ? msg : t('voiceStartFailed'))
          setPhase('error')
        }
      }
      const stop = async function () {
        const cap = capRef.current
        if (!cap || phaseRef.current !== 'recording') return
        clearTimer()
        const gen = genRef.current
        setPhase('transcribing')
        phaseRef.current = 'transcribing'
        let result = null
        try {
          const bytes = await cap.stop(120)
          capRef.current = null
          if (gen !== genRef.current) return
          if (bytes.byteLength > 4 * 1024 * 1024) { setMessage(t('voiceTooLarge')); setPhase('error'); return }
          const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null
          abortRef.current = ctrl
          result = await props.transcribe({ audioBase64: ecVoiceAudioBase64(bytes) }, ctrl ? ctrl.signal : undefined)
        } catch (e) {
          if (gen !== genRef.current) return
          capRef.current = null
          clearTimer()
          const msg = e && e.message ? String(e.message) : ''
          setMessage(msg && msg.length <= 120 ? msg : t('voiceFailed'))
          setPhase('error')
          return
        }
        if (gen !== genRef.current) return
        abortRef.current = null
        if (!result || result.ok !== true) {
          const msg = result && result.error && typeof result.error.message === 'string' ? result.error.message : ''
          setMessage(msg ? msg.slice(0, 160) : t('voiceFailed'))
          setPhase('error')
          return
        }
        const text = result.value && typeof result.value.text === 'string' ? result.value.text.trim() : ''
        if (!text) { setMessage(t('voiceEmpty')); setPhase('error'); return }
        if (typeof onTextRef.current === 'function') onTextRef.current(text)
        setMessage(''); setPhase('idle')
      }
      if (phase === 'idle') {
        return h('button', {
          type: 'button', className: 'ec-composer-mic', title: availableAtRender === false ? t('voiceUnavailable') : t('voiceInputTitle'), 'aria-label': t('voiceInput'),
          disabled: !!props.disabled, onClick: start,
        }, EC_MIC_SVG)
      }
      const status = phase === 'requesting' ? t('voiceRequesting') : phase === 'recording' ? t('voiceRecording') : phase === 'transcribing' ? t('voiceTranscribing') : message
      const wave = phase === 'recording'
        ? h(EcVoiceWaveform, { capRef: capRef, label: t('voiceRecording') })
        : h('span', { className: 'ec-voice-status', title: status }, status)
      return h('span', { className: 'ec-voice-bar', role: 'status', 'aria-live': 'polite', 'data-voice-phase': phase },
        h('button', { type: 'button', className: 'ec-voice-round', title: t('cancel'), 'aria-label': t('cancel'), onClick: reset }, '✕'),
        wave,
        phase === 'recording' ? h('button', { type: 'button', className: 'ec-voice-round ec-voice-stop', title: t('voiceStop'), 'aria-label': t('voiceStop'), onClick: stop }, h('span', { className: 'ec-voice-square', 'aria-hidden': true })) : null,
        phase === 'error' ? h('button', { type: 'button', className: 'ec-voice-retry', onClick: start }, t('retry')) : null)
    }

    // ---- v10 unified custom composer for the DeepSeek private workspace --------
    const DEEPSEEK_MODEL_SEP = '\u0001'
    function deepSeekModelChoices(state) {
      const groups = state && Array.isArray(state.groups) ? state.groups : []
      const current = state && state.current ? state.current : null
      let currentValue = ''
      const out = []
      for (let gi = 0; gi < groups.length; gi++) {
        const group = groups[gi] || {}
        const models = Array.isArray(group.models) ? group.models : []
        const options = []
        for (let mi = 0; mi < models.length; mi++) {
          const model = models[mi] || {}
          const reasoning = model.reasoning && typeof model.reasoning === 'object' ? model.reasoning : null
          const efforts = reasoning && Array.isArray(reasoning.efforts) && reasoning.efforts.length ? reasoning.efforts : [{ id: '', name: '' }]
          const defaultEffort = reasoning && typeof reasoning.defaultEffort === 'string' ? reasoning.defaultEffort : ''
          for (let ei = 0; ei < efforts.length; ei++) {
            const effort = efforts[ei] || {}
            const effortId = typeof effort.id === 'string' ? effort.id : ''
            const value = String(group.id || '') + DEEPSEEK_MODEL_SEP + String(model.id || '') + DEEPSEEK_MODEL_SEP + effortId
            const baseName = model.name || model.id || ''
            options.push({ value: value, label: baseName + (effort.name ? ' · ' + effort.name : '') })
            if (current && current.provider === group.id && current.model === model.id) {
              const effectiveEffort = (typeof current.reasoningEffort === 'string' && current.reasoningEffort) ? current.reasoningEffort : defaultEffort
              if ((effectiveEffort || '') === effortId) currentValue = value
            }
          }
        }
        out.push({ key: String(group.id || gi), label: group.name || group.id || '', options: options })
      }
      return { groups: out, currentValue: currentValue }
    }

    function DeepSeekComposer(props) {
      const t = props.t
      const sessionId = props.sessionId || ''
      const inputActions = props.inputActions || null
      const inputState = props.inputState || null
      const draft = inputState && typeof inputState.draft === 'string' ? inputState.draft : ''
      const phase = inputState && typeof inputState.phase === 'string' ? inputState.phase : 'plain'
      // DSH only freezes the editor in these three phases; `claimed` is an
      // editable command-claim state and must not lock Send/voice forever.
      const submitting = phase === 'adjudicating' || phase === 'submitting' || phase === 'sending'
      const hasSession = !!sessionId && !!inputActions
      const overLimit = draft.length > MAX_MESSAGE_CHARS
      const running = !!props.running
      const showStop = running && !submitting && draft.trim().length === 0 && typeof props.stopSession === 'function'
      const canSend = hasSession && !submitting && !overLimit && draft.trim().length > 0
      const taRef = useRef(null)
      const composingRef = useRef(false)
      const modelErrRef = useRef(null)
      const [modelSnapshot, setModelSnapshot] = useState(null)
      const [modelError, setModelError] = useState('')
      useEffect(function () {
        modelErrRef.current = null
        setModelError('')
      }, [sessionId])
      useEffect(function () {
        let d = null
        try { d = typeof props.getModelDirectory === 'function' ? props.getModelDirectory(sessionId) : null } catch (e) { d = null }
        if (!d || !d.store) { setModelSnapshot(null); return undefined }
        let active = true
        const sync = function () { if (active) { try { setModelSnapshot(d.store.getSnapshot()) } catch (e) { /* ignore */ } } }
        let unsub = function () {}
        try { if (typeof d.store.subscribe === 'function') unsub = d.store.subscribe(sync) } catch (e) { /* ignore */ }
        sync()
        try { if (typeof d.load === 'function') { const p = d.load(); if (p && typeof p.catch === 'function') p.catch(function () {}) } } catch (e) { /* store carries failure */ }
        return function () { active = false; try { unsub() } catch (e) { /* ignore */ } }
      }, [sessionId, props.getModelDirectory])
      useEffect(function () {
        resizeNativeTextarea(taRef.current, draft)
      }, [draft])
      const focusCaret = function (pos) {
        try {
          const el = taRef.current
          if (!el) return
          el.focus()
          setTimeout(function () { try { if (el && el.isConnected) el.setSelectionRange(pos, pos) } catch (e) { /* ignore */ } }, 0)
        } catch (e) { /* ignore */ }
      }
      const insertVoiceText = function (text) {
        if (typeof text !== 'string' || !text || !inputActions) return
        const el = taRef.current
        let start = draft.length
        let end = draft.length
        try { if (el && Number.isFinite(el.selectionStart) && Number.isFinite(el.selectionEnd)) { start = el.selectionStart; end = el.selectionEnd } } catch (e) { /* use end */ }
        if (start < 0 || start > draft.length) start = draft.length
        if (end < start || end > draft.length) end = start
        const next = draft.slice(0, start) + text + draft.slice(end)
        try { inputActions.setDraft(next) } catch (e) { /* ignore */ }
        focusCaret(start + text.length)
      }
      const submit = function () {
        if (!canSend) return
        try { inputActions.submit() } catch (e) { /* input machine surfaces its own errors */ }
      }
      const onKeyDown = function (e) {
        if (!e || e.key !== 'Enter') return
        if (e.shiftKey) return
        const native = e.nativeEvent || {}
        if (native.isComposing || e.keyCode === 229 || composingRef.current) return
        if (typeof e.preventDefault === 'function') e.preventDefault()
        if (typeof e.stopPropagation === 'function') e.stopPropagation()
        submit()
      }
      const onChange = function (e) {
        const v = e && e.target ? e.target.value : ''
        if (!inputActions) return
        try { inputActions.setDraft(v) } catch (err) { /* ignore */ }
      }
      const choices = deepSeekModelChoices(modelSnapshot)
      const modelOptions = choices.groups.map(function (group) {
        return h('optgroup', { key: group.key, label: group.label }, group.options.map(function (opt) {
          return h('option', { key: opt.value, value: opt.value }, opt.label)
        }))
      })
      const hasOptions = choices.groups.some(function (group) { return group.options.length > 0 })
      const modelSelectValue = choices.currentValue || ''
      const describeError = function (err, fallback) {
        if (!err) return fallback
        if (typeof err === 'string') return err.slice(0, 180)
        if (typeof err.message === 'string' && err.message) return err.message.slice(0, 180)
        if (typeof err.code === 'string' && err.code) return err.code.slice(0, 180)
        return fallback
      }
      const onModelChange = function (e) {
        const raw = e && e.target ? String(e.target.value || '') : ''
        const parts = raw.split(DEEPSEEK_MODEL_SEP)
        if (parts.length < 3 || !parts[0] || !parts[1]) return
        let d = null
        try { d = typeof props.getModelDirectory === 'function' ? props.getModelDirectory(sessionId) : null } catch (err) { d = null }
        if (!d || typeof d.select !== 'function') return
        const selection = { provider: parts[0], model: parts[1] }
        if (parts[2]) selection.reasoningEffort = parts[2]
        try {
          const result = d.select(selection)
          if (result && typeof result.then === 'function') {
            result.then(function (res) {
              if (res && res.ok === false) {
                modelErrRef.current = res.error || null
                setModelError(describeError(res.error, t('composerModelSelectFailed')))
              } else { setModelError('') }
            }, function (err) {
              modelErrRef.current = err
              setModelError(describeError(err, t('composerModelSelectFailed')))
            })
          } else if (result && result.ok === false) {
            modelErrRef.current = result.error || null
            setModelError(describeError(result.error, t('composerModelSelectFailed')))
          } else { setModelError('') }
        } catch (err) {
          modelErrRef.current = err
          setModelError(describeError(err, t('composerModelSelectFailed')))
        }
      }
      let hint = null
      if (overLimit) hint = h('span', { className: 'ec-over-limit', role: 'alert' }, t('tooLong'))
      else if (submitting) hint = h('span', null, t('sending'))
      let promptErrText = ''
      if (props.promptError && props.promptError.error) promptErrText = describeError(props.promptError.error, '')
      const errorText = promptErrText || modelError
      const kids = []
      if (errorText) {
        kids.push(h('div', { key: 'error', className: 'ec-composer-error', role: 'alert' },
          h('span', null, errorText),
          (modelError && errorText === modelError) ? h('button', { type: 'button', className: 'ec-icon-btn', title: t('dismiss'), 'aria-label': t('dismiss'), onClick: function () { setModelError('') } }, '✕') : null))
      }
      kids.push(h('div', { key: 'card', className: 'ec-composer ec-native-card' },
          h('textarea', {
            ref: taRef, className: 'ec-textarea ec-native-input', rows: 1, value: draft,
            placeholder: t('deepSeekComposerPlaceholder'), 'aria-label': t('deepSeekComposerPlaceholder'), disabled: !hasSession || submitting,
            spellCheck: false, onChange: onChange, onKeyDown: onKeyDown,
            onCompositionStart: function () { composingRef.current = true },
            onCompositionEnd: function () { composingRef.current = false },
          }),
          h('div', { className: 'ec-composer-bottom ec-native-row' },
            hint ? h('div', { className: 'ec-composer-tools ec-composer-hint' }, hint) : h('div', { className: 'ec-composer-tools' }),
            h('div', { className: 'ec-native-trailing' },
              h('span', { className: 'ec-native-model ec-deepseek-model' },
                h('select', {
                  className: 'ec-model-select ec-native-model-select ec-deepseek-model-select',
                  value: modelSelectValue, 'aria-label': t('modelLabel'), disabled: !hasSession || !hasOptions,
                  onChange: onModelChange,
                },
                  modelSelectValue ? null : h('option', { key: '__ds_model_placeholder', value: '', disabled: true }, modelSnapshot && hasOptions ? t('composerModelEmpty') : t('composerModelLoading')),
                  modelOptions),
                h('span', { className: 'ec-native-model-chevron', 'aria-hidden': true }, h('svg', { viewBox: '0 0 12 12', width: 12, height: 12, fill: 'none' }, h('path', { d: 'M3 4.5L6 7.5L9 4.5', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' })))),
              h(EcVoiceButton, { t: t, sessionId: sessionId, disabled: !hasSession || submitting, available: props.voiceAvailable, transcribe: props.voiceTranscribe, onText: insertVoiceText }),
              showStop
                ? h('button', { type: 'button', className: 'ec-stop-btn ec-native-primary', title: t('stop'), 'aria-label': t('stop'), onClick: function () { try { const r = props.stopSession(sessionId); if (r && typeof r.catch === 'function') r.catch(function () {}) } catch (e) { /* session reports error */ } } }, EC_STOP_SVG)
                : h('button', { type: 'button', className: 'ec-send-btn ec-native-primary', title: submitting ? t('sending') : t('send'), 'aria-label': submitting ? t('sending') : t('send'), 'aria-busy': submitting ? 'true' : undefined, disabled: !canSend, onClick: submit }, EC_SEND_SVG)))))
      kids.push(h('div', { key: 'dock', className: 'ec-native-composer-dock', 'data-composer-dock': '', 'aria-hidden': 'true' }))
      return h('div', { className: 'ec-composer-wrap ec-native-composer ec-deepseek-composer', 'data-native-composer': 'deepseek' }, kids)
    }

    function ComposerBox(props) {
      const t = props.t
      const draft = typeof props.draft === 'string' ? props.draft : ''
      const taRef = useRef(null)
      const composingRef = useRef(false)
      const voiceActivePair = useState(false)
      const voiceActive = voiceActivePair[0]
      const setVoiceActive = voiceActivePair[1]
      const overLimit = draft.length > MAX_MESSAGE_CHARS
      const hasSession = !!props.sessionId
      const runningHere = !!props.runningHere
      const busyOther = !!props.busyOther
      const sending = !!props.sending
      const awaitingHere = !!props.awaitingHere
      const stopping = !!props.stopping
      const canSend = hasSession && !runningHere && !busyOther && !sending && !awaitingHere && !overLimit && draft.trim().length > 0
      useEffect(function () {
        resizeNativeTextarea(taRef.current, draft)
      }, [draft])
      const focusTick = props.focusTick || 0
      useEffect(function () {
        if (!focusTick) return
        if (taRef.current) { try { taRef.current.focus() } catch (e) { /* ignore */ } }
      }, [focusTick])
      const submit = function () {
        if (!canSend) return
        props.onSend()
      }
      const onKeyDown = function (e) {
        if (e.key !== 'Enter') return
        if (e.shiftKey) return
        const native = e.nativeEvent || {}
        if (native.isComposing || e.keyCode === 229 || composingRef.current) return
        e.preventDefault()
        submit()
      }
      const placeholder = !hasSession ? t('placeholderNoSession') : (busyOther ? t('placeholderBusy') : t('geminiComposerPlaceholder'))
      let hint
      if (overLimit) hint = h('span', { className: 'ec-over-limit', role: 'alert' }, t('tooLong'))
      else if (draft.length > 27000) hint = h('span', null, t('charCount', { n: draft.length }))
      else hint = busyOther ? h('span', null, t('busySendDisabled')) : null
      const metrics = geminiComposerMetrics(props.data)
      const insertVoiceText = function (text) {
        if (typeof text !== 'string' || !text) return
        const el = taRef.current
        let start = draft.length
        let end = draft.length
        try { if (el && Number.isFinite(el.selectionStart) && Number.isFinite(el.selectionEnd)) { start = el.selectionStart; end = el.selectionEnd } } catch (e) { /* use end */ }
        if (start < 0 || start > draft.length) start = draft.length
        if (end < start || end > draft.length) end = start
        const next = draft.slice(0, start) + text + draft.slice(end)
        props.setDraft(next)
        try { if (el) { el.focus(); const pos = start + text.length; setTimeout(function () { try { if (el && el.isConnected) el.setSelectionRange(pos, pos) } catch (e) { /* ignore */ } }, 0) } } catch (e) { /* ignore */ }
      }
      const voiceDisabled = !hasSession || sending || busyOther || awaitingHere || stopping
      const modelSeat = h('span', { className: 'ec-native-model' },
        h('select', {
          id: 'ec-model-select', className: 'ec-model-select ec-native-model-select', value: props.model,
          'aria-label': t('modelLabel'), disabled: !hasSession,
          onChange: function (e) { props.setModel(e.target.value) },
        }, MODEL_OPTIONS.map(function (m) { return h('option', { key: m.id, value: m.id }, m.label) })),
        h('span', { className: 'ec-native-model-chevron', 'aria-hidden': true }, h('svg', { viewBox: '0 0 12 12', width: 12, height: 12, fill: 'none' }, h('path', { d: 'M3 4.5L6 7.5L9 4.5', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }))))
      return h('div', { className: 'ec-composer-wrap ec-native-composer', 'data-native-composer': 'gemini' },
        props.error
          ? h('div', { className: 'ec-composer-error', role: 'alert' },
            h('span', null, props.error),
            h('button', { type: 'button', className: 'ec-icon-btn', title: t('dismiss'), 'aria-label': t('dismiss'), onClick: props.onDismissError }, '✕'))
          : null,
        h('div', { className: 'ec-composer ec-native-card' },
          h('textarea', {
            ref: taRef,
            className: 'ec-textarea ec-native-input',
            rows: 1,
            value: draft,
            placeholder: placeholder,
            disabled: !hasSession,
            spellCheck: false,
            'aria-label': t('geminiComposerPlaceholder'),
            onChange: function (e) { props.setDraft(e.target.value) },
            onKeyDown: onKeyDown,
            onCompositionStart: function () { composingRef.current = true },
            onCompositionEnd: function () { composingRef.current = false },
          }),
          h('div', { className: 'ec-composer-bottom ec-native-row' + (voiceActive ? ' ec-native-row--voice' : '') },
            hint ? h('div', { className: 'ec-composer-tools ec-composer-hint' }, hint) : h('div', { className: 'ec-composer-tools' }),
            h('div', { className: 'ec-native-trailing' },
              modelSeat,
              h(EcVoiceButton, { t: t, sessionId: props.sessionId, disabled: voiceDisabled, available: props.voiceAvailable, transcribe: props.voiceTranscribe, onText: insertVoiceText, onActiveChange: setVoiceActive }),
              runningHere
                ? h('button', { type: 'button', className: 'ec-stop-btn ec-native-primary', title: stopping ? t('stopping') : t('stop'), 'aria-label': stopping ? t('stopping') : t('stop'), disabled: stopping, onClick: props.onStop }, EC_STOP_SVG)
                : h('button', { type: 'button', className: 'ec-send-btn ec-native-primary', title: t('send'), 'aria-label': t('send'), 'aria-busy': (sending || awaitingHere) ? 'true' : undefined, disabled: !canSend, onClick: submit }, EC_SEND_SVG)))),
        h(GeminiStatsDock, { t: t, metrics: metrics }))
    }

    function matchWorkspace(workspaces, cwd) {
      if (!workspaces || !Array.isArray(workspaces.items) || !cwd) return null
      const want = normalizePath(cwd)
      if (!want) return null
      for (let i = 0; i < workspaces.items.length; i++) {
        const item = workspaces.items[i]
        if (item && normalizePath(item.path) === want) return item
      }
      return null
    }

    function DeepSeekWorkspace(props) {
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
    const diagErrorQueue = []
    let diagReportTimer = null
    let diagLastActive = null
    let diagPluginNavIntent = null
    const DIAG_PROBE_MAX_EVENTS = 20
    const diagPanelProbe = {
      installedAt: null,
      seq: 0,
      events: [],
      lastKnown: null,
      lastSelectPanel: null,
      lastSlots: null,
      lastJump: null,
    }

    function diagProbeStack(maxFrames) {
      try {
        const raw = String((new Error()).stack || '').split(/\r?\n/).slice(2, 2 + (maxFrames || 10))
        return raw.map(function (s) { return String(s).trim().slice(0, 220) }).filter(Boolean)
      } catch (e) { return [] }
    }

    function diagProbePush(evt) {
      try {
        if (!evt || typeof evt !== 'object') return
        diagPanelProbe.seq += 1
        const ev = Object.assign({ seq: diagPanelProbe.seq, at: new Date().toISOString() }, evt)
        diagPanelProbe.events.push(ev)
        if (diagPanelProbe.events.length > DIAG_PROBE_MAX_EVENTS) diagPanelProbe.events.splice(0, diagPanelProbe.events.length - DIAG_PROBE_MAX_EVENTS)
      } catch (e) { /* ignore telemetry failure */ }
    }

    function diagProbeSummary() {
      try {
        return {
          installed_at: diagPanelProbe.installedAt,
          active_panel_id: diagPanelProbe.lastKnown,
          last_jump: diagPanelProbe.lastJump,
          events: diagPanelProbe.events.slice(-DIAG_PROBE_MAX_EVENTS),
        }
      } catch (e) { return null }
    }

    function diagProbeLandingSession(resolveWorkspace) {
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
    function installDiagPanelProbe(ctx, resolveWorkspace) {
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

    function pushDiagError(source, err, component) {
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

    function collectEcDomMetrics() {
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

    function sendDiagReportNow(reason) {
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

    function scheduleDiagReport(reason, delayMs) {
      if (typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') return
      try {
        if (diagReportTimer) { clearTimeout(diagReportTimer); diagReportTimer = null }
        diagReportTimer = setTimeout(function () {
          diagReportTimer = null
          sendDiagReportNow(reason)
        }, typeof delayMs === 'number' ? delayMs : 350)
      } catch (e) { /* ignore */ }
    }

    class EcErrorBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { error: null }
        this.retry = this.retry.bind(this)
      }
      static getDerivedStateFromError(error) {
        return { error: error || new Error('render error') }
      }
      componentDidCatch(error) {
        try { console.warn('[employee-center] component error:', error) } catch (e) { /* ignore */ }
        pushDiagError('error-boundary', error, 'EcErrorBoundary')
      }
      componentDidUpdate(prevProps) {
        if (this.state.error && prevProps && prevProps.resetKey !== this.props.resetKey) {
          try { this.setState({ error: null }) } catch (e) { /* ignore */ }
        }
      }
      retry() {
        try { this.setState({ error: null }) } catch (e) { /* ignore */ }
      }
      render() {
        if (this.state.error) {
          if (typeof this.props.renderFallback === 'function') {
            try { return this.props.renderFallback(this.state.error, this.retry) } catch (e) { /* fall through */ }
          }
          return h('div', { className: 'ec-errorbar', role: 'alert' },
            h('span', null, '组件异常：' + String((this.state.error && this.state.error.message) || this.state.error || '')),
            h('button', { type: 'button', className: 'ec-link', onClick: this.retry }, '重试'))
        }
        return this.props.children
      }
    }

    // ---- v2 probe: native DeepSeek conversation embedded inside the employee center ----
    function DeepSeekFixedChatView(props) {
      return h(React.Fragment, null, props.renderSlot('conversation.session', { view: 'chat' }))
    }

    /** True when a click on DSH's Timeline dock should jump to native details. */
    function isTimelineJumpClick(target) {
      if (!target || typeof target.closest !== 'function') return false
      if (target.closest('.timeline-dock-remove')) return false
      return !!target.closest('.timeline-dock')
    }

    function DeepSeekNativeConversation(props) {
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

    function DeepSeekNativeHost(props) {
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

    function DeepSeekWorkspaceNative(props) {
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

    function ProcessDrawer(props) {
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
                h('div', { className: 'agy-text' }, turn.user_text)))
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
    function normalizeCodexModels(json) {
      const list = json && Array.isArray(json.models) ? json.models : []
      const out = []
      const seen = {}
      for (let i = 0; i < list.length; i++) {
        const m = list[i]
        if (!m || typeof m.slug !== 'string' || !m.slug.trim()) continue
        const slug = m.slug.trim()
        if (seen[slug]) continue
        seen[slug] = true
        const levels = []
        const rawLevels = Array.isArray(m.supported_reasoning_levels) ? m.supported_reasoning_levels : []
        for (let j = 0; j < rawLevels.length; j++) {
          const lv = typeof rawLevels[j] === 'string' ? rawLevels[j].trim() : ''
          if (lv && levels.indexOf(lv) === -1) levels.push(lv)
        }
        out.push({
          slug: slug,
          display_name: typeof m.display_name === 'string' && m.display_name.trim() ? m.display_name.trim() : slug,
          default_reasoning_level: typeof m.default_reasoning_level === 'string' ? m.default_reasoning_level : '',
          supported_reasoning_levels: levels,
        })
      }
      return out
    }

    function codexEffortChoices(models, modelSlug) {
      const list = Array.isArray(models) ? models : []
      let supported = []
      for (let i = 0; i < list.length; i++) {
        const m = list[i]
        if (!m || m.slug !== modelSlug) continue
        supported = Array.isArray(m.supported_reasoning_levels) ? m.supported_reasoning_levels : []
        break
      }
      const out = []
      for (let i = 0; i < supported.length; i++) {
        const lv = typeof supported[i] === 'string' ? supported[i].trim() : ''
        if (CODEX_EFFORT_VALUES.indexOf(lv) !== -1 && out.indexOf(lv) === -1) out.push(lv)
      }
      return out.length ? out : CODEX_EFFORT_FALLBACK.slice()
    }

    function codexDefaultEffort(models, modelSlug, snapshotEffort) {
      const levels = codexEffortChoices(models, modelSlug)
      if (snapshotEffort && levels.indexOf(snapshotEffort) !== -1) return snapshotEffort
      const list = Array.isArray(models) ? models : []
      for (let i = 0; i < list.length; i++) {
        const m = list[i]
        if (m && m.slug === modelSlug && m.default_reasoning_level && levels.indexOf(m.default_reasoning_level) !== -1) return m.default_reasoning_level
      }
      return levels.indexOf('medium') !== -1 ? 'medium' : (levels[0] || 'medium')
    }

    function codexModelDisplay(models, slug) {
      // v22 polish: the built-in default model always shows its friendly name
      // (even if the API omits the slug or returns it without a display name).
      if (slug === CODEX_DEFAULT_MODEL) return CODEX_DEFAULT_MODEL_LABEL
      const list = Array.isArray(models) ? models : []
      for (let i = 0; i < list.length; i++) {
        const m = list[i]
        if (m && m.slug === slug) return m.display_name || m.slug
      }
      return String(slug || '')
    }

    // Strict display-only normalisation of GET /api/codex/quota. Anything
    // unexpected becomes null and the UI stays neutral (never fake 0% or NaN).
    function normalizeCodexQuota(json) {
      if (!json || typeof json !== 'object' || json.ok !== true) return null
      const src = json.quota && typeof json.quota === 'object' ? json.quota : {}
      const normWindow = function (w) {
        if (!w || typeof w !== 'object') return null
        const rem = typeof w.remainingPct === 'number' && Number.isFinite(w.remainingPct) ? Math.max(0, Math.min(100, w.remainingPct)) : null
        const used = typeof w.usedPct === 'number' && Number.isFinite(w.usedPct) ? Math.max(0, Math.min(100, w.usedPct)) : null
        const mins = typeof w.windowMinutes === 'number' && Number.isFinite(w.windowMinutes) ? w.windowMinutes : null
        return { remainingPct: rem, usedPct: used, windowMinutes: mins, resetsAt: typeof w.resetsAt === 'string' ? w.resetsAt : '' }
      }
      const peak = json.peak && typeof json.peak === 'object' ? json.peak : null
      const sug = json.suggestion && typeof json.suggestion === 'object' ? json.suggestion : null
      return {
        ok: src.ok === true,
        fiveH: normWindow(src.fiveH),
        weekly: normWindow(src.weekly),
        planType: typeof src.planType === 'string' ? src.planType : '',
        stale: src.stale === true,
        code: typeof src.code === 'string' ? src.code : '',
        error: typeof src.error === 'string' ? sanitizeCodexErrorText(src.error) : '',
        available: json.available === true,
        availableReason: typeof json.availableReason === 'string' ? sanitizeCodexErrorText(json.availableReason) : '',
        peak: peak ? {
          isPeak: peak.isPeak === true,
          period: peak.period === 'valley' ? 'valley' : 'peak',
          label: typeof peak.label === 'string' ? peak.label : '',
          reason: typeof peak.reason === 'string' ? sanitizeCodexErrorText(peak.reason) : '',
        } : null,
        suggestion: sug ? {
          memberId: sug.memberId === 'codex' ? 'codex' : (sug.memberId === 'deepseek' ? 'deepseek' : ''),
          reason: typeof sug.reason === 'string' ? sanitizeCodexErrorText(sug.reason) : '',
        } : null,
      }
    }

    function formatCodexPct(value) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
      return (Math.round(value * 10) / 10) + '%'
    }

    // ChatGPT tab status dot: ok = quota usable, warn = logged in but out of
    // quota / logged out, idle = unknown or probe failed (neutral, never red).
    function codexTabStatus(quotaJson, snapshot) {
      const q = quotaJson && typeof quotaJson === 'object' ? quotaJson : null
      const quota = q && q.quota && typeof q.quota === 'object' ? q.quota : null
      const s = snapshot && typeof snapshot === 'object' ? snapshot : null
      if (q && q.ok === true) {
        if (q.available === true) return { level: 'ok', key: 'codexStatusOk' }
        if (quota && quota.ok === true) {
          if (quota.code === 'cli-not-logged-in') return { level: 'warn', key: 'codexStatusLoggedOut' }
          return { level: 'warn', key: 'codexStatusNoQuota' }
        }
      }
      if (s) {
        if (s.codex_available === true) return { level: 'ok', key: 'codexStatusOk' }
        if (s.codex_logged_in === true && s.codex_available === false) return { level: 'warn', key: 'codexStatusNoQuota' }
        // backend reports codex_available/codex_logged_in=false for BOTH logged-out
        // and probe-failure; without an authoritative quota probe stay neutral.
      }
      return { level: 'idle', key: 'codexStatusUnknown' }
    }

    // Only booleans leave the page for diagnostics; never credentials or account identifiers.
    function codexDiagFlags(quotaJson, snapshot) {
      const j = quotaJson && typeof quotaJson === 'object' ? quotaJson : null
      const quota = j && j.quota && typeof j.quota === 'object' ? j.quota : null
      const s = snapshot && typeof snapshot === 'object' ? snapshot : null
      const quotaOk = !!(quota && quota.ok === true)
      const loggedIn = !!(s && s.codex_logged_in === true) || (quotaOk && !(quota && quota.code === 'cli-not-logged-in'))
      const available = !!(j && j.available === true) || !!(s && s.codex_available === true)
      return { available: available, loggedIn: loggedIn, quotaOk: quotaOk }
    }

    // Bottom stats come ONLY from the latest completed turn that carries usage.
    function codexTurnMetrics(turns) {
      const list = Array.isArray(turns) ? turns : []
      const num = function (v) { return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null }
      for (let i = list.length - 1; i >= 0; i--) {
        const turn = list[i]
        if (!turn || turn.status !== 'completed') continue
        const usage = turn.usage && typeof turn.usage === 'object' ? turn.usage : null
        if (!usage) continue
        const out = {
          hasAny: false,
          input: num(usage.input_tokens),
          cached: num(usage.cached_input_tokens),
          cacheWrite: num(usage.cache_write_input_tokens),
          output: num(usage.output_tokens),
          reasoning: num(usage.reasoning_output_tokens),
        }
        out.hasAny = out.input !== null || out.cached !== null || out.cacheWrite !== null || out.output !== null || out.reasoning !== null
        if (out.hasAny) return out
      }
      return { hasAny: false, input: null, cached: null, cacheWrite: null, output: null, reasoning: null }
    }

    // Strip internal paths / token-shaped literals before any error text reaches
    // the DOM (the UI only ever renders strings, never HTML).
    function sanitizeCodexErrorText(value) {
      let s = String(value === null || value === undefined ? '' : value).replace(/\s+/g, ' ').trim()
      if (!s) return ''
      s = s.replace(/(?:[A-Za-z]:[\\/]|\\\\)[^\s"'`<>]*/g, '[path]')
      s = s.replace(/(^|[\s(])\/(?:[^\s"'`<>]+\/)+[^\s"'`<>]*/g, '$1[path]')
      s = s.replace(/\b(?:Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi, '[redacted]')
      s = s.replace(/\b(?:sk|sess|tok|pat|ghp|github_pat)[-_][A-Za-z0-9_-]{6,}\b/gi, '[redacted]')
      s = s.replace(/\b[a-zA-Z0-9_-]{32,}\b/g, '[redacted]')
      s = s.replace(/((?:token|api[_ -]?key|secret|password|authorization)\s*[=:]\s*)\S+/gi, '$1[redacted]')
      return s.slice(0, 240)
    }

    const CODEX_ERROR_KEYS = {
      EMPTY_MESSAGE: 'errEmpty',
      INVALID_MODEL: 'codexErrInvalidModel',
      INVALID_EFFORT: 'codexErrInvalidEffort',
      INVALID_SANDBOX: 'codexErrInvalidSandbox',
      INVALID_SESSION: 'codexErrSessionUnavailable',
      CODEX_BUSY: 'codexErrBusy',
      MESSAGE_TOO_LONG: 'errTooLong',
      SESSION_UNAVAILABLE: 'codexErrSessionUnavailable',
      CODEX_UNAVAILABLE: 'codexErrUnavailable',
      CODEX_FAILED: 'codexErrFailed',
      CODEX_START_FAILED: 'codexErrFailed',
      STATE_WRITE_FAILED: 'codexErrFailed',
      INTERNAL_ERROR: 'codexErrFailed',
      SERVICE_UNAVAILABLE: 'codexErrUnavailable',
      CANCEL_FAILED: 'stopFailed',
      NO_ACTIVE_TURN: 'errNoActive',
    }

    function codexErrorText(t, err, fallbackKey) {
      const code = err && typeof err.code === 'string' ? err.code : ''
      if (code && CODEX_ERROR_KEYS[code]) return t(CODEX_ERROR_KEYS[code])
      const msg = sanitizeCodexErrorText(err && (err.serverMessage || err.message))
      if (msg) return msg
      return t(fallbackKey || 'sendFailed')
    }

    function codexIsRunningSnapshot(data) {
      if (!data || typeof data !== 'object') return false
      if (data.running === true) return true
      const turns = Array.isArray(data.turns) ? data.turns : []
      for (let i = 0; i < turns.length; i++) if (turns[i] && turns[i].status === 'running') return true
      return false
    }

    function codexSnapshotUrl(sessionId) {
      return CODEX_SNAPSHOT_URL + '?dsh_session_id=' + encodeURIComponent(String(sessionId || ''))
    }

    // Blank native anchors that own a ChatGPT private binding must stay in the
    // unified room list (the DeepSeek transcript never receives a message).
    const knownCodexBindings = new Map()
    function rememberCodexBinding(sessionId, bound) {
      const id = String(sessionId || '')
      if (!id) return false
      const had = knownCodexBindings.get(id) === true
      if (bound === true && !had) { knownCodexBindings.set(id, true); return true }
      if (bound !== true && had) { knownCodexBindings.delete(id); return true }
      return false
    }

    // Codex snapshot: fetch once on entry; while `running` is true poll every
    // 2s (visible page only, one request in flight, AbortController on cleanup)
    // and STOP as soon as a snapshot reports completion/failure. Failures keep
    // the previous data and expose an error bar with a manual retry.
    function useCodexSnapshot(dshSessionId, active) {
      const sessionKey = String(dshSessionId || '')
      const key = sessionKey
      const stPair = useState(function () { return { id: key, data: null, error: null, loading: true } })
      const st = stPair[0]
      const setSt = stPair[1]
      const noncePair = useState(0)
      const nonce = noncePair[0]
      const setNonce = noncePair[1]
      useEffect(function () {
        setSt(function (prev) {
          if (prev.id === key) return prev
          return { id: key, data: null, error: null, loading: true }
        })
      }, [key])
      useEffect(function () {
        if (!active || !key) return undefined
        let disposed = false
        let timer = null
        let controller = null
        let inFlight = false
        const isHidden = function () { return typeof document !== 'undefined' && document.visibilityState === 'hidden' }
        const clearTimer = function () { if (timer) { clearTimeout(timer); timer = null } }
        const schedule = function (ms) { if (disposed) return; clearTimer(); timer = setTimeout(tick, ms) }
        const tick = function () {
          if (disposed || inFlight || isHidden()) return
          clearTimer()
          inFlight = true
          controller = typeof AbortController !== 'undefined' ? new AbortController() : null
          const init = { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } }
          if (controller) init.signal = controller.signal
          fetch(codexSnapshotUrl(key), init).then(function (res) {
            return res.json().catch(function () { return null }).then(function (json) {
              if (!res.ok || !json || json.ok === false) {
                const msg = json && (json.message || json.error)
                throw new Error(msg ? String(msg) : ('HTTP ' + res.status))
              }
              return json
            })
          }).then(function (json) {
            if (disposed) return
            inFlight = false
            setSt({ id: key, data: json, error: null, loading: false })
            if (codexIsRunningSnapshot(json)) schedule(CODEX_POLL_RUNNING_MS)
          }).catch(function (e) {
            if (disposed) return
            inFlight = false
            if (e && e.name === 'AbortError') return
            const msg = String((e && e.message) || e || '读取失败').slice(0, 240)
            setSt(function (prev) { return { id: key, data: prev.id === key ? prev.data : null, error: msg || '读取失败', loading: false } })
          })
        }
        const onVisibility = function () {
          if (disposed) return
          if (isHidden()) { clearTimer(); return }
          tick()
        }
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
        tick()
        return function () {
          disposed = true
          clearTimer()
          if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
          if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
        }
      }, [key, nonce, active])
      const current = st.id === key ? st : { id: key, data: null, error: null, loading: true }
      return {
        data: current.data,
        error: current.error,
        loading: !!current.loading && !current.data,
        reload: function () { setNonce(function (n) { return n + 1 }) },
      }
    }

    // Codex quota / DeepSeek peak status: one fetch on mount, then a low-frequency
    // visible-only poll (30s; server caches ~60s). Errors keep old data and leave
    // the status unknown/neutral. `refresh(true)` sends ?refresh=1.
    function useCodexQuota(active) {
      const stPair = useState({ data: null, error: '', loading: false })
      const st = stPair[0]
      const setSt = stPair[1]
      const noncePair = useState(0)
      const nonce = noncePair[0]
      const setNonce = noncePair[1]
      const forceRef = useRef(false)
      useEffect(function () {
        if (!active) return undefined
        let disposed = false
        let timer = null
        let controller = null
        let inFlight = false
        const isHidden = function () { return typeof document !== 'undefined' && document.visibilityState === 'hidden' }
        const clearTimer = function () { if (timer) { clearTimeout(timer); timer = null } }
        const schedule = function () { if (disposed) return; clearTimer(); timer = setTimeout(tick, CODEX_QUOTA_POLL_MS) }
        const tick = function () {
          if (disposed || inFlight || isHidden()) return
          clearTimer()
          inFlight = true
          controller = typeof AbortController !== 'undefined' ? new AbortController() : null
          const url = CODEX_QUOTA_URL + (forceRef.current ? '?refresh=1' : '')
          forceRef.current = false
          const init = { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } }
          if (controller) init.signal = controller.signal
          setSt(function (prev) { return { data: prev.data, error: '', loading: true } })
          fetch(url, init).then(function (res) {
            return res.json().catch(function () { return null }).then(function (json) {
              if (!res.ok || !json || json.ok === false) {
                const msg = json && (json.message || json.error)
                throw new Error(msg ? String(msg) : ('HTTP ' + res.status))
              }
              return json
            })
          }).then(function (json) {
            if (disposed) return
            inFlight = false
            setSt({ data: json, error: '', loading: false })
            schedule()
          }).catch(function (e) {
            if (disposed) return
            inFlight = false
            if (e && e.name === 'AbortError') return
            const msg = String((e && e.message) || e || '').slice(0, 160)
            setSt(function (prev) { return { data: prev.data, error: msg || 'unavailable', loading: false } })
            schedule()
          })
        }
        const onVisibility = function () {
          if (disposed) return
          if (isHidden()) { clearTimer(); return }
          tick()
        }
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
        tick()
        return function () {
          disposed = true
          clearTimer()
          if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
          if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
        }
      }, [active, nonce])
      return {
        data: st.data,
        error: st.error,
        loading: st.loading,
        refresh: function (force) { forceRef.current = force === true; setNonce(function (n) { return n + 1 }) },
      }
    }

    function CodexStatusDot(props) {
      return h(PanelStatusDot, { t: props.t, codex: true, level: props.status?.level || 'idle',
        labelKey: props.status?.key || 'codexStatusUnknown' })
    }

    // v22.2 unified private-panel status dot (DeepSeek / Gemini / ChatGPT):
    // green = idle/ready, pulsing accent = busy, amber = needs user, red = failed.
    // Reuses the ChatGPT dot visual system; label is exposed via title/aria only.
    function useRoomStatusSummary(room, anchor, refresh) {
      const [result, set] = useState(null)
      const url = '/agy-panel/api/rooms/status-summary?anchor=' + encodeURIComponent(anchor || '') + '&room_id=' + encodeURIComponent(room || '')
      useEffect(function () {
        if (!room && !anchor) return
        let timer, stopped = false, request
        function poll() {
          clearTimeout(timer)
          if (request) request.abort()
          if (stopped || document.hidden || document.visibilityState === 'hidden') return
          const current = new AbortController()
          request = current
          getJsonSameOrigin(url, current.signal).then(data => {
            if (!current.signal.aborted) set({ url, data })
          }).catch(() => { if (!current.signal.aborted) set(null) }).finally(() => {
            if (!stopped && !current.signal.aborted) timer = setTimeout(poll, 2000)
          })
        }
        document.addEventListener('visibilitychange', poll)
        poll()
        return () => { stopped = true; clearTimeout(timer); request?.abort(); document.removeEventListener('visibilitychange', poll) }
      }, [url, refresh])
      return result?.url === url ? result.data : null
    }

    function PanelStatusDot(props) {
      const t = props.t
      const level = props.level === 'busy' ? 'busy'
        : props.level === 'warn' ? 'warn'
          : props.level === 'error' ? 'error'
            : props.level === 'unknown' || props.level === 'offline' || props.level === 'idle' ? 'idle' : 'ok'
      const label = typeof props.label === 'string' && props.label ? props.label : t(props.labelKey || 'dsIdle')
      return h('span', {
        className: 'ec-codex-dot ec-codex-dot--' + level,
        role: 'img', 'aria-label': label, title: label, 'data-panel-status': level, 'data-codex-status': props.codex ? level : undefined,
      })
    }

    function CodexHeader(props) {
      const t = props.t
      const running = props.runningHere === true
      const resetting = props.resetting === true
      const resetDisabled = running || resetting || !props.sessionId
      const modelText = props.modelLabel || t('codexModelDefault')
      return h(WorkspaceTopBar, {
        t: t, employee: 'codex', title: props.title || '', cwd: props.cwd || '',
        nameExtra: [h('span', { key: 'codex-model', className: 'ec-model-chip', title: modelText }, modelText)],
        statusPill: h(PanelStatusDot, { t: t, level: running ? 'busy' : props.status?.level || 'idle', labelKey: running ? 'codexRunning' : props.status?.key || 'codexIdle' }),
        actions: [
          h('button', {
            key: 'reset', type: 'button', className: 'ec-btn ec-codex-reset-btn',
            disabled: resetDisabled,
            title: running ? t('codexResetRunningHint') : t('codexReset'),
            onClick: function () { if (!resetDisabled && typeof props.onReset === 'function') props.onReset() },
          }, resetting ? t('codexResetting') : t('codexReset')),
        ],
      })
    }

    function CodexTurnBlock(props) {
      const t = props.t
      const turn = props.turn || {}
      const status = typeof turn.status === 'string' ? turn.status : ''
      const running = status === 'running'
      const failed = status === 'failed'
      const cancelled = status === 'cancelled'
      const userText = String(turn.user_text === null || turn.user_text === undefined ? '' : turn.user_text)
      const sync = turn.source === 'group' && parseGroupSyncPrompt(userText)
      const replyText = String(turn.reply_text === null || turn.reply_text === undefined ? '' : turn.reply_text)
      const body = []
      if (replyText) body.push(h('div', { key: 'text', className: 'ec-reply-text' }, replyText))
      if (running && !replyText) body.push(h('div', { key: 'thinking', className: 'ec-thinking' }, h(Spinner), h('span', null, t('codexThinking'))))
      if (failed || cancelled) {
        const msg = sanitizeCodexErrorText(turn.error) || (failed ? t('codexTurnErrorFallback') : t('cancelledNote'))
        body.push(h('div', { key: 'turnerr', className: 'ec-error-item', role: 'alert' },
          h('div', null, msg),
          turn.source !== 'group' && userText && typeof props.onRetry === 'function'
            ? h('button', { type: 'button', className: 'ec-link', onClick: function () { props.onRetry(userText) } }, t('retrySend'))
            : null))
      }
      if (!running && !failed && !cancelled && !replyText) body.push(h('div', { key: 'empty', className: 'ec-note' }, t('codexEmptyReply')))
      const foot = []
      const stamp = turn.finished_at || turn.created_at
      if (stamp) { const clock = fmtClock(stamp); if (clock) foot.push(clock) }
      let durSec = null
      if (Number.isFinite(turn.duration_seconds) && turn.duration_seconds >= 0) durSec = turn.duration_seconds
      else {
        const a = asDate(turn.created_at)
        const b = turn.finished_at ? asDate(turn.finished_at) : (running ? new Date(typeof props.now === 'number' ? props.now : Date.now()) : null)
        if (a && b) durSec = Math.max(0, (b.getTime() - a.getTime()) / 1000)
      }
      if (durSec !== null) foot.push(t('duration') + ' ' + fmtSecs(durSec))
      const toks = totalTokensOf(turn.usage)
      if (toks !== null) foot.push(t('tokens', { n: fmtNumber(toks) }))
      if (turn.model) foot.push(String(turn.model))
      if (turn.effort) foot.push(t('codexEffortTag', { level: String(turn.effort) }))
      if (turn.sandbox) foot.push(String(turn.sandbox))
      if (foot.length) body.push(h('div', { key: 'foot', className: 'ec-foot' }, foot.join(' · ')))
      return h(React.Fragment, null,
        h('div', { key: 'user', className: 'ec-user-row' },
          h('div', { className: 'ec-user-bubble' }, sync ? [
            h('details', { key: 'sync' }, h('summary', null, t('groupSyncFoldConfig')), h('pre', { className: 'ec-sync-fold-body' }, sync.header)),
            h('div', { key: 'body' }, sync.body),
          ] : userText)),
        h('div', { key: 'assistant', className: 'ec-assistant ec-codex-assistant', 'data-turn-status': status || undefined },
          h('div', { className: 'ec-assistant-av' }, h(Avatar, { kind: 'codex', size: 28, alt: 'ChatGPT' })),
          h('div', { className: 'ec-assistant-body ec-codex-turn-body' }, body)))
    }

    function CodexEmpty(props) {
      const t = props.t
      return h('div', { className: 'ec-empty' },
        h(Avatar, { kind: 'codex', size: 64, alt: 'ChatGPT' }),
        h('div', { className: 'ec-empty-title' }, t('codexEmptyTitle')),
        h('div', { className: 'ec-empty-hint' }, t('codexEmptyHint')),
        h('div', { className: 'ec-starters' }, STARTERS.map(function (key) {
          return h('button', {
            key: key, type: 'button', className: 'ec-starter',
            onClick: function () { if (typeof props.onPickStarter === 'function') props.onPickStarter(t(key)) },
          }, t(key))
        })))
    }

    function CodexStatsDock(props) {
      const t = props.t
      const m = props.metrics || { hasAny: false, input: null, cached: null, cacheWrite: null, output: null, reasoning: null }
      const quota = props.quota || null
      const pills = []
      if (m.hasAny) {
        const addStat = function (key, labelKey, value) {
          if (value === null || value === undefined) return
          pills.push(h('span', {
            key: 'stat-' + key, className: 'ec-stat-pill ec-codex-stat',
            title: t(labelKey) + ' · ' + fmtNumber(value), 'data-codex-stat': key,
          },
            h('span', { className: 'ec-codex-stat-label' }, t(labelKey)),
            h('span', { className: 'ec-codex-stat-val' }, formatCompactTokens(value))))
        }
        addStat('input', 'codexUsageInput', m.input)
        addStat('cached', 'codexUsageCached', m.cached)
        addStat('cacheWrite', 'codexUsageCacheWrite', m.cacheWrite)
        addStat('output', 'codexUsageOutput', m.output)
        addStat('reasoning', 'codexUsageReasoning', m.reasoning)
      } else {
        pills.push(h('span', { key: 'stat-none', className: 'ec-stat-pill ec-codex-stat ec-codex-stat--empty' }, t('codexUsageNone')))
      }
      let quotaText = t('codexQuotaUnknown')
      let quotaTitle = t('codexQuotaUnknown')
      let quotaEmpty = false
      if (quota && quota.ok) {
        const bits = []
        if (quota.fiveH && quota.fiveH.remainingPct !== null) bits.push(t('codexQuotaFiveShort', { pct: formatCodexPct(quota.fiveH.remainingPct) }))
        if (quota.weekly && quota.weekly.remainingPct !== null) bits.push(t('codexQuotaWeeklyShort', { pct: formatCodexPct(quota.weekly.remainingPct) }))
        if (bits.length) {
          quotaText = bits.join(' · ')
          quotaTitle = quotaText
          const fiveReset = quota.fiveH && quota.fiveH.resetsAt ? fmtTime(quota.fiveH.resetsAt) : ''
          const weekReset = quota.weekly && quota.weekly.resetsAt ? fmtTime(quota.weekly.resetsAt) : ''
          if (fiveReset || weekReset) quotaTitle += ' · ' + t('codexQuotaResetsShort', { five: fiveReset || '—', weekly: weekReset || '—' })
          if (quota.stale) quotaTitle += ' · ' + t('codexQuotaStale')
          quotaEmpty = quota.available === false
        } else {
          quotaText = t('codexQuotaEmpty')
          quotaTitle = t('codexQuotaEmpty')
          quotaEmpty = true
        }
      }
      pills.push(h('span', {
        key: 'stat-quota', className: 'ec-stat-pill ec-codex-quota-pill' + (quotaEmpty ? ' ec-codex-quota-pill--empty' : ''),
        title: quotaTitle, 'data-codex-stat': 'quota',
      },
        h('span', { className: 'ec-codex-quota-label' }, t('codexQuotaLabel')),
        h('span', { className: 'ec-codex-quota-val' }, quotaText)))
      return h('div', { className: 'ec-native-composer-dock ec-codex-dock', 'data-composer-dock': '' }, pills)
    }

    function CodexComposer(props) {
      const t = props.t
      const draft = typeof props.draft === 'string' ? props.draft : ''
      const taRef = useRef(null)
      const composingRef = useRef(false)
      const voicePair = useState(false)
      const voiceActive = voicePair[0]
      const setVoiceActive = voicePair[1]
      const overLimit = draft.length > MAX_MESSAGE_CHARS
      const hasSession = !!props.sessionId
      const runningHere = !!props.runningHere
      const sending = !!props.sending
      const awaitingHere = !!props.awaitingHere
      const stopping = !!props.stopping
      const canSend = hasSession && !runningHere && !sending && !awaitingHere && !stopping && !overLimit && draft.trim().length > 0
      useEffect(function () {
        resizeNativeTextarea(taRef.current, draft)
      }, [draft])
      const submit = function () {
        if (!canSend) return
        if (typeof props.onSend !== 'function') return
        props.onSend({ text: draft, model: props.model || '', effort: props.effort || '', sandbox: props.sandbox || CODEX_DEFAULT_SANDBOX })
      }
      const onKeyDown = function (e) {
        if (!e || e.key !== 'Enter') return
        if (e.shiftKey) return
        const native = e.nativeEvent || {}
        if (native.isComposing || e.keyCode === 229 || composingRef.current) return
        if (typeof e.preventDefault === 'function') e.preventDefault()
        submit()
      }
      const insertVoiceText = function (text) {
        if (typeof text !== 'string' || !text) return
        const el = taRef.current
        let start = draft.length
        let end = draft.length
        try { if (el && Number.isFinite(el.selectionStart) && Number.isFinite(el.selectionEnd)) { start = el.selectionStart; end = el.selectionEnd } } catch (e) { /* use end */ }
        if (start < 0 || start > draft.length) start = draft.length
        if (end < start || end > draft.length) end = start
        const next = draft.slice(0, start) + text + draft.slice(end)
        if (typeof props.setDraft === 'function') props.setDraft(next)
        try { if (el) { el.focus(); const pos = start + text.length; setTimeout(function () { try { if (el && el.isConnected) el.setSelectionRange(pos, pos) } catch (e) { /* ignore */ } }, 0) } } catch (e) { /* ignore */ }
      }
      const models = Array.isArray(props.models) ? props.models : []
      const effortOptions = Array.isArray(props.effortOptions) && props.effortOptions.length ? props.effortOptions : CODEX_EFFORT_FALLBACK
      const errorText = props.error || props.modelsError || ''
      const showDismiss = !!(props.error && typeof props.onDismissError === 'function')
      let hint = null
      if (overLimit) hint = h('span', { className: 'ec-over-limit', role: 'alert' }, t('tooLong'))
      else if (draft.length > 27000) hint = h('span', null, t('charCount', { n: draft.length }))
      else if (props.sandboxHint === true) hint = h('span', { className: 'ec-codex-sandbox-hint', role: 'status' }, t('codexSandboxHint'))
      const modelOptions = []
      const modelOptionSeen = {}
      const pushModelOption = function (slug, label) {
        if (!slug || modelOptionSeen[slug]) return
        modelOptionSeen[slug] = true
        modelOptions.push(h('option', { key: 'm-' + slug, value: slug }, label || codexModelDisplay(models, slug)))
      }
      // v22 polish: always offer the built-in default model by slug with a
      // friendly label, even when /api/codex/models does not list that slug.
      // The empty-value "默认模型" option below stays available for "let the
      // backend pick its fallback".
      if (!models.some(function (m) { return m && m.slug === CODEX_DEFAULT_MODEL })) {
        pushModelOption(CODEX_DEFAULT_MODEL, CODEX_DEFAULT_MODEL_LABEL)
      }
      models.forEach(function (m) {
        if (m && m.slug) pushModelOption(m.slug, codexModelDisplay(models, m.slug))
      })
      if (props.model) pushModelOption(props.model)
      const effortSelectOptions = effortOptions.map(function (lv) {
        return h('option', { key: 'e-' + lv, value: lv }, t(CODEX_EFFORT_LABEL_KEYS[lv] || 'codexEffortMedium'))
      })
      const sandboxSelectOptions = CODEX_SANDBOX_MODES.map(function (sb) {
        return h('option', { key: 's-' + sb, value: sb }, t(CODEX_SANDBOX_LABEL_KEYS[sb] || 'codexSandboxWorkspaceWrite'))
      })
      const voiceDisabled = !hasSession || sending || awaitingHere || stopping
      return h('div', { className: 'ec-composer-wrap ec-native-composer ec-codex-composer', 'data-native-composer': 'codex' },
        errorText
          ? h('div', { className: 'ec-composer-error', role: 'alert' },
            h('span', null, errorText),
            showDismiss ? h('button', { type: 'button', className: 'ec-icon-btn', title: t('dismiss'), 'aria-label': t('dismiss'), onClick: props.onDismissError }, '✕') : null)
          : null,
        h('div', { className: 'ec-composer ec-native-card' },
          h('textarea', {
            ref: taRef,
            className: 'ec-textarea ec-native-input',
            rows: 1,
            value: draft,
            placeholder: runningHere ? t('codexPlaceholderBusy') : t('codexComposerPlaceholder'),
            disabled: !hasSession,
            spellCheck: false,
            'aria-label': t('codexComposerPlaceholder'),
            onChange: function (e) { if (typeof props.setDraft === 'function') props.setDraft(e && e.target ? e.target.value : '') },
            onKeyDown: onKeyDown,
            onCompositionStart: function () { composingRef.current = true },
            onCompositionEnd: function () { composingRef.current = false },
          }),
          h('div', { className: 'ec-composer-bottom ec-native-row' + (voiceActive ? ' ec-native-row--voice' : '') },
            hint ? h('div', { className: 'ec-composer-tools ec-composer-hint' }, hint) : h('div', { className: 'ec-composer-tools' }),
            h('div', { className: 'ec-native-trailing' },
              h('span', { className: 'ec-native-model ec-codex-seat' },
                h('select', {
                  className: 'ec-model-select ec-native-model-select ec-codex-model-select',
                  value: props.model || '',
                  'aria-label': t('modelLabel'),
                  title: t('modelLabel'),
                  disabled: !hasSession || sending,
                  onChange: function (e) { if (typeof props.onModelChange === 'function') props.onModelChange(e && e.target ? e.target.value : '') },
                },
                  h('option', { key: '__default', value: '' }, t('codexModelDefault')),
                  modelOptions),
                h('select', {
                  className: 'ec-model-select ec-codex-effort-select',
                  value: props.effort || codexDefaultEffort(models, props.model || '', ''),
                  'aria-label': t('codexEffortLabel'),
                  title: t('codexEffortLabel'),
                  disabled: !hasSession || sending,
                  onChange: function (e) { if (typeof props.onEffortChange === 'function') props.onEffortChange(e && e.target ? e.target.value : '') },
                }, effortSelectOptions),
                h('select', {
                  className: 'ec-model-select ec-codex-sandbox-select',
                  value: props.sandbox || CODEX_DEFAULT_SANDBOX,
                  'aria-label': t('codexSandboxLabel'),
                  title: t('codexSandboxLabel'),
                  disabled: !hasSession || sending,
                  onChange: function (e) { if (typeof props.onSandboxChange === 'function') props.onSandboxChange(e && e.target ? e.target.value : '') },
                }, sandboxSelectOptions)),
              h(EcVoiceButton, { t: t, sessionId: props.sessionId, disabled: voiceDisabled, available: props.voiceAvailable, transcribe: props.voiceTranscribe, onText: insertVoiceText, onActiveChange: setVoiceActive }),
              runningHere
                ? h('button', {
                  type: 'button', className: 'ec-stop-btn ec-native-primary',
                  title: stopping ? t('stopping') : t('stop'), 'aria-label': stopping ? t('stopping') : t('stop'),
                  disabled: stopping, onClick: function () { if (typeof props.onStop === 'function') props.onStop() },
                }, EC_STOP_SVG)
                : h('button', {
                  type: 'button', className: 'ec-send-btn ec-native-primary',
                  title: sending ? t('sending') : t('send'), 'aria-label': sending ? t('sending') : t('send'),
                  'aria-busy': (sending || awaitingHere) ? 'true' : undefined,
                  disabled: !canSend, onClick: submit,
                }, EC_SEND_SVG)))),
        h(CodexStatsDock, { t: t, metrics: props.metrics, quota: props.quota }))
    }

    function CodexStream(props) {
      const t = props.t
      const data = props.data
      const turns = Array.isArray(props.turns) ? props.turns : []
      const awaiting = props.awaiting || null
      const scrollRef = useRef(null)
      useEffect(function () {
        const el = scrollRef.current
        if (el) { try { el.scrollTop = el.scrollHeight } catch (e) { /* ignore */ } }
      }, [props.sessionId, turns.length, awaiting && awaiting.text, props.loading, props.scrollReset])
      const inner = []
      if (data && props.error) {
        inner.push(h('div', { key: 'refresh-err', className: 'ec-errorbar', role: 'alert' },
          h('span', null, t('codexRefreshFailed')),
          h('button', { type: 'button', className: 'ec-link', onClick: props.onReload }, t('retry'))))
      }
      if (!data && props.loading) {
        inner.push(h('div', { key: 'sk', className: 'ec-skeleton', role: 'status' },
          h('div', { className: 'ec-skel ec-skel--title' }),
          h('div', { className: 'ec-skel ec-skel--bubble' }),
          h('div', { className: 'ec-note' }, t('codexLoadingThread'))))
      }
      if (!data && !props.loading && props.error) {
        inner.push(h('div', { key: 'load-err', className: 'ec-empty', role: 'alert' },
          h('div', { className: 'ec-empty-title' }, t('codexLoadFailed', { msg: props.error })),
          h('button', { type: 'button', className: 'ec-btn', onClick: props.onReload }, t('retry'))))
      }
      if (data) {
        if (turns.length) {
          let prevDay = null
          turns.forEach(function (turn, idx) {
            const dk = dayKeyOf(turn && turn.created_at)
            const label = dayLabelOf(turn && turn.created_at, t)
            if (label && dk !== prevDay) {
              inner.push(h('div', { key: 'day-' + idx, className: 'ec-day' }, label))
              prevDay = dk
            }
            inner.push(h(CodexTurnBlock, {
              key: (turn && turn.id) || ('cturn-' + idx), t: t, turn: turn, now: props.now, onRetry: props.onRetry,
            }))
          })
        } else if (!awaiting) {
          inner.push(h(CodexEmpty, { key: 'empty', t: t, onPickStarter: props.onPickStarter }))
        }
        if (awaiting) {
          inner.push(h(React.Fragment, { key: 'awaiting' },
            h('div', { className: 'ec-user-row' }, h('div', { className: 'ec-user-bubble' }, String(awaiting.text || ''))),
            h('div', { className: 'ec-awaiting' }, h(Spinner), h('span', null, t('codexAwaiting')))))
        }
      }
      return h('div', { className: 'ec-stream-wrap' },
        h('div', { className: 'ec-stream ec-codex-stream', ref: scrollRef, role: 'log', 'aria-label': t('codexStreamLabel') },
          h('div', { className: 'ec-stream-inner' }, inner)))
    }

    function CodexWorkspace(props) {
      const t = props.t
      const data = props.data || null
      const turns = data && Array.isArray(data.turns) ? data.turns : []
      const runningHere = !!(props.runningHere || codexIsRunningSnapshot(data))
      const modelsPair = useState({ data: [], error: '', loading: true })
      const modelsState = modelsPair[0]
      const setModelsState = modelsPair[1]
      useEffect(function () {
        let alive = true
        setModelsState(function (prev) { return { data: prev.data, error: '', loading: true } })
        Promise.resolve().then(function () { return getJsonSameOrigin(CODEX_MODELS_URL) }).then(function (json) {
          if (alive) setModelsState({ data: normalizeCodexModels(json), error: '', loading: false })
        }, function (err) {
          if (!alive) return
          const msg = sanitizeCodexErrorText(err && (err.serverMessage || err.message))
          setModelsState(function (prev) { return { data: prev.data, error: msg || t('codexModelsFailed'), loading: false } })
        })
        return function () { alive = false }
      }, [props.sessionId])
      const models = Array.isArray(props.models) ? props.models : modelsState.data
      const modelsError = props.modelsError !== undefined ? props.modelsError : (modelsState.error || '')
      const modelPair = useState('')
      const modelChoice = modelPair[0]
      const setModelChoice = modelPair[1]
      const modelTouchedPair = useState(false)
      const modelTouched = modelTouchedPair[0]
      const setModelTouched = modelTouchedPair[1]
      const effortPair = useState('')
      const effortChoice = effortPair[0]
      const setEffortChoice = effortPair[1]
      const effortTouchedPair = useState(false)
      const effortTouched = effortTouchedPair[0]
      const setEffortTouched = effortTouchedPair[1]
      const sandboxPair = useState('')
      const sandboxChoice = sandboxPair[0]
      const setSandboxChoice = sandboxPair[1]
      useEffect(function () {
        setModelChoice(''); setModelTouched(false); setEffortChoice(''); setEffortTouched(false); setSandboxChoice('')
      }, [props.sessionId])
      const snapshotModel = data && typeof data.model === 'string' ? data.model : ''
      useEffect(function () {
        if (modelTouched) return
        setModelChoice(function (prev) { return prev === snapshotModel ? prev : snapshotModel })
      }, [snapshotModel, modelTouched])
      // v22 polish: when the snapshot has no model yet (fresh ChatGPT thread)
      // default to gpt-6.3-astra; an explicit empty "默认模型" choice still
      // lets the backend pick its own fallback.
      const selectedModel = modelTouched ? modelChoice : (modelChoice || snapshotModel || CODEX_DEFAULT_MODEL)
      const effortOptions = codexEffortChoices(models, selectedModel)
      const snapshotEffort = data && typeof data.effort === 'string' ? data.effort : ''
      const selectedEffort = effortTouched && effortChoice && effortOptions.indexOf(effortChoice) !== -1
        ? effortChoice
        : codexDefaultEffort(models, selectedModel, snapshotEffort)
      const snapshotSandbox = data && typeof data.sandbox === 'string' && CODEX_SANDBOX_MODES.indexOf(data.sandbox) !== -1 ? data.sandbox : ''
      const selectedSandbox = sandboxChoice || snapshotSandbox || CODEX_DEFAULT_SANDBOX
      const sandboxHint = selectedSandbox !== (snapshotSandbox || CODEX_DEFAULT_SANDBOX)
      const onModelChange = function (v) {
        setModelTouched(true); setModelChoice(String(v || ''))
        setEffortTouched(false); setEffortChoice('')
      }
      const onEffortChange = function (v) { setEffortTouched(true); setEffortChoice(String(v || '')) }
      const onSandboxChange = function (v) { setSandboxChoice(String(v || '')) }
      const metrics = codexTurnMetrics(turns)
      const quota = normalizeCodexQuota(props.quota)
      const session = props.session || null
      const title = session ? (session.displayTitle || session.title || '') : ''
      const cwd = (session && session.cwd) || ''
      const modelLabel = selectedModel ? (codexModelDisplay(models, selectedModel) || selectedModel) : t('codexModelDefault')
      return h(WorkspaceShell, {
        t: t,
        className: 'ec-codex',
        notice: props.notice,
        topbar: h(CodexHeader, {
          status: props.status,
          t: t, sessionId: props.sessionId, title: title, cwd: cwd, modelLabel: modelLabel,
          runningHere: runningHere, resetting: props.resettingHere === true, onReset: props.onReset,
        }),
      },
        props.actionError
          ? h('div', { key: 'action-err', className: 'ec-errorbar', role: 'alert', style: { margin: '8px 16px 0' } }, h('span', null, props.actionError))
          : null,
        h(CodexStream, {
          key: 'stream', t: t, data: data, turns: turns, sessionId: props.sessionId,
          loading: props.snapLoading, error: props.snapError, onReload: props.onReload,
          awaiting: props.awaitingHere ? { text: props.awaitingText || '' } : null,
          now: props.now, onRetry: props.onRetryTurn, onPickStarter: props.onPickStarter,
          scrollReset: props.scrollReset,
        }),
        h(CodexComposer, {
          key: 'composer', t: t, sessionId: props.sessionId, draft: props.draft, setDraft: props.setDraft,
          models: models, modelsError: modelsError,
          model: selectedModel, effort: selectedEffort, effortOptions: effortOptions, sandbox: selectedSandbox,
          sandboxHint: sandboxHint, onModelChange: onModelChange, onEffortChange: onEffortChange, onSandboxChange: onSandboxChange,
          runningHere: runningHere, sending: props.sendingHere === true, awaitingHere: props.awaitingHere === true,
          stopping: props.stoppingHere === true, error: props.composerError || '',
          onDismissError: props.onDismissError, onSend: props.onSend, onStop: props.onStop,
          metrics: metrics, quota: quota, voiceTranscribe: props.voiceTranscribe, voiceAvailable: props.voiceAvailable,
        }))
    }

    function GeminiWorkspace(props) {
      const t = props.t
      const data = props.data
      const turns = data && Array.isArray(data.turns) ? data.turns : []
      const cwd = (data && data.session && data.session.cwd) || (props.session && props.session.cwd) || ''
      return h(WorkspaceShell, {
        t: t,
        className: 'ec-gem',
        notice: props.notice,
        topbar: h(ChatHeader, {
          t: t, data: data, status: data && data.status, binding: data && data.binding, session: props.session,
          cwd: cwd, fallbackModel: props.model, runningHere: props.runningHere, busyOther: props.busyOther,
          onNew: props.onNew, newDisabled: props.newDisabled, newing: props.newing,
          onOpenProcess: props.onOpenProcess, onEnterNative: props.onEnterNative,
        }),
      },
        props.busyOther
          ? h(BusyBanner, { t: t, title: props.busyTitle, canGo: props.occupiedVisible, onGo: props.onGoOccupied })
          : null,
        props.actionError
          ? h('div', { className: 'ec-errorbar', style: { margin: '8px 16px 0' }, role: 'alert' }, h('span', null, props.actionError))
          : null,
        h(MessageStream, {
          t: t, data: data, turns: turns, sessionId: props.sessionId,
          loading: props.snapLoading, error: props.snapError, onReload: props.onReload,
          awaitingHere: props.awaitingHere, now: props.now, onRetryTurn: props.onRetryTurn,
          onOpenJob: props.onOpenJob, onPickStarter: props.onPickStarter, scrollReset: props.scrollReset,
          onHandoffToDeepSeek: props.onHandoffToDeepSeek,
        }),
        h(ComposerBox, {
          t: t, sessionId: props.sessionId, draft: props.draft, setDraft: props.setDraft,
          model: props.model, setModel: props.setModel, runningHere: props.runningHere,
          busyOther: props.busyOther, sending: props.sendingHere, awaitingHere: props.awaitingHere,
          stopping: props.stoppingHere, error: props.composerError, onDismissError: props.onDismissError,
          onSend: props.onSend, onStop: props.onStop, focusTick: props.focusTick,
          data: props.data, voiceTranscribe: props.voiceTranscribe, voiceAvailable: props.voiceAvailable,
        }))
    }

    function NoSessionPlaceholder(props) {
      const t = props.t
      const kind = props.kind || 'gemini'
      const emp = employeeById(kind) || EMPLOYEES[0]
      return h('div', { className: 'ec-empty' },
        h(Avatar, { kind: kind, size: 64, alt: emp.name }),
        h('div', { className: 'ec-empty-title' }, t('noSessionSelected')),
        h('div', { className: 'ec-empty-hint' }, t('pickSession')))
    }

    // =====================================================================
    // v2.1 「出差 DS」 remote workspace components
    // =====================================================================
    function CollapsibleText(props) {
      const t = props.t
      const text = String(props.text === null || props.text === undefined ? '' : props.text)
      const maxChars = props.maxChars || REMOTE_FOLD_CHARS
      const maxLines = props.maxLines || REMOTE_FOLD_LINES
      const pair = useState(false)
      const expanded = pair[0]
      const setExpanded = pair[1]
      const long = remoteNeedsFold(text, maxChars, maxLines)
      const shown = long && !expanded ? remoteFoldPreview(text, maxChars, maxLines) : text
      const Tag = props.as || 'div'
      let content = shown
      if (props.mentionMembers !== undefined && props.mentionMembers !== null) {
        const segs = groupMentionSegments(shown, props.mentionMembers)
        if (segs.some(function (seg) { return seg.type === 'mention' })) {
          content = segs.map(function (seg, i) {
            if (seg.type === 'mention') return h('span', { key: 'mn-' + i, className: 'ec-group-mention' }, seg.text)
            return seg.text
          })
        }
      }
      return h(React.Fragment, null,
        h(Tag, { className: props.className || undefined, style: { whiteSpace: 'pre-wrap' } }, content),
        long
          ? h('button', {
            type: 'button',
            className: 'ec-link ec-remote-fold',
            'aria-expanded': expanded,
            onClick: function () { setExpanded(function (v) { return !v }) },
          }, expanded ? t('remoteFoldCollapse') : t('remoteFoldExpand'))
          : null)
    }

    function remoteConnectivityPill(health, connectivity) {
      if (health && health.configured === false) return { level: 'offline', key: 'remotePillUnconfigured' }
      const state = connectivity && typeof connectivity.state === 'string' ? connectivity.state : ''
      if (state === 'online') return { level: 'ok', key: 'remotePillOnline' }
      if (state === 'offline') return { level: 'offline', key: 'remotePillOffline' }
      return { level: 'offline', key: 'remotePillUnknown' }
    }

    function RemoteStatePill(props) {
      const t = props.t
      const info = remoteConnectivityPill(props.health, props.connectivity)
      const ok = info.level === 'ok'
      return h('span', { className: 'ec-pill ec-pill--' + (ok ? 'ok' : 'offline') },
        h('span', { className: 'ec-pill-dot', style: ok ? undefined : { background: 'var(--dsw-alias-state-idle-primary)' } }),
        h('span', null, t(info.key)))
    }

    function RemoteTaskPill(props) {
      const t = props.t
      const state = typeof props.state === 'string' ? props.state : ''
      const key = remoteStateKey(state)
      const known = key !== 'remoteStateUnknown'
      const cls = state === 'pending' ? 'warn'
        : REMOTE_ACTIVE_STATES.indexOf(state) !== -1 ? 'running'
          : state === 'completed' ? 'ok'
            : (state === 'failed' || state === 'denied' || state === 'expired') ? 'failed' : 'idle'
      const spin = cls === 'running'
      const dotStyle = cls === 'warn' ? { background: 'var(--dsw-alias-state-warn-primary)' }
        : cls === 'failed' ? { background: 'var(--dsw-alias-state-error-primary)' }
          : cls === 'idle' ? { background: 'var(--dsw-alias-state-idle-primary)' } : undefined
      return h('span', { className: 'ec-pill ec-pill--' + cls },
        spin ? h(Spinner) : h('span', { className: 'ec-pill-dot', style: dotStyle }),
        h('span', null, t(key)),
        !known && state ? h('span', { className: 'ec-remote-rawstate' }, ' ' + String(state).slice(0, 40)) : null)
    }

    function RemotePendingItem(props) {
      const t = props.t
      const item = props.item || {}
      const typeKey = remoteTypeKey(item.type)
      const title = item.title || item.user_text || item.workspace || item.id || ''
      const mins = remoteRemainingMinutes(item, props.now)
      const expired = mins !== null && mins <= 0
      return h('div', { className: 'ec-remote-pending-item' },
        h('span', { className: 'ec-remote-chip' }, t(typeKey)),
        h('span', { className: 'ec-remote-pending-line' }, remoteSnippet(title, 80) || t(typeKey)),
        item.workspace ? h('span', { className: 'ec-remote-meta' }, t('remoteWorkspaceTag', { name: String(item.workspace) })) : null,
        mins !== null
          ? h('span', { className: 'ec-remote-remaining' + (expired ? ' ec-remote-remaining--expired' : '') }, expired ? t('remoteExpired') : t('remoteRemainingMinutes', { n: mins }))
          : null)
    }

    function RemotePendingBar(props) {
      const t = props.t
      const data = props.data || null
      const pair = useState(true)
      const open = pair[0]
      const setOpen = pair[1]
      if (!data) {
        if (props.error) {
          return h('div', { className: 'ec-remote-pending ec-remote-pending--error' },
            h('div', { className: 'ec-errorbar', role: 'alert' },
              h('span', null, t('remotePendingError', { msg: String(props.error) })),
              typeof props.onReload === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: props.onReload }, t('retry')) : null))
        }
        if (props.loading) return h('div', { className: 'ec-remote-pending ec-remote-pending--empty' }, h('span', { className: 'ec-remote-pending-emptytext' }, t('remotePendingLoading')))
        return null
      }
      const pending = Array.isArray(data.pending) ? data.pending : []
      const conn = data.connectivity && typeof data.connectivity === 'object' ? data.connectivity : {}
      const offline = conn.state === 'offline'
      if (!pending.length) {
        return h('div', { className: 'ec-remote-pending ec-remote-pending--empty' },
          h('span', { className: 'ec-remote-pending-emptytext' }, t(offline ? 'remotePendingNoneOffline' : 'remotePendingNone')))
      }
      const codes = props.codes
      const hasTaskCode = pending.some(function (p) {
        return p && p.type === 'task' && p.caller_session_id === props.sessionId && codes && typeof codes.has === 'function' && codes.has(p.id)
      })
      return h('section', { className: 'ec-remote-pending', 'aria-label': t('remotePendingTitle', { n: pending.length }) },
        h('button', {
          type: 'button', className: 'ec-remote-pending-head', 'aria-expanded': open,
          onClick: function () { setOpen(function (v) { return !v }) },
        }, h('span', null, t('remotePendingTitle', { n: pending.length })), h('span', { className: 'ec-remote-pending-caret', 'aria-hidden': true }, open ? '▾' : '▸')),
        open
          ? h('div', { className: 'ec-remote-pending-list' }, pending.map(function (item, i) {
            const key = item && item.id ? String(item.id) : ('pending-' + i)
            return h(RemotePendingItem, { key: key, t: t, item: item, now: props.now })
          }))
          : null,
        h('div', { className: 'ec-remote-pending-hint' },
          h('span', null, t('remotePendingHint')),
          hasTaskCode ? h('span', { className: 'ec-remote-pending-extra' }, t('remotePendingTaskCodeHint')) : null))
    }

    function RemoteApprovalCard(props) {
      const t = props.t
      const entry = props.codeEntry
      const pair = useState('')
      const copyState = pair[0]
      const setCopyState = pair[1]
      if (!entry || typeof entry.code !== 'string' || !entry.code) {
        return h('div', { className: 'ec-remote-wait' }, t('remotePendingNoCode'))
      }
      const remaining = remoteCodeRemainingMs(entry, props.now)
      const expired = remaining !== null && remaining <= 0
      const copy = function () {
        if (expired) return
        setCopyState('')
        Promise.resolve(copyText('/relay ' + entry.code)).then(function () { setCopyState('copied') }, function () { setCopyState('failed') })
      }
      return h('div', { className: 'ec-remote-code-card' + (expired ? ' ec-remote-code-card--expired' : '') },
        h('div', { className: 'ec-remote-code-label' }, t('remoteCodeLabel')),
        h('div', { className: 'ec-remote-code' }, entry.code),
        h('div', { className: 'ec-remote-code-row' },
          h('button', {
            type: 'button', className: 'ec-btn ec-remote-copy-relay', disabled: expired, onClick: copy,
          }, copyState === 'copied' ? t('copied') : t('remoteCopyRelay')),
          remaining !== null
            ? h('span', { className: 'ec-remote-code-countdown' + (expired ? ' ec-remote-code-expired' : '') },
              expired ? t('remoteCodeExpired') : t('remoteCodeExpiresIn', { time: formatRemoteCountdown(remaining) }))
            : null),
        copyState === 'failed' ? h('div', { className: 'ec-note', role: 'alert' }, t('remoteCopyFailed')) : null)
    }

    function RemoteTask(props) {
      const t = props.t
      const task = props.task || {}
      const state = typeof task.state === 'string' ? task.state : ''
      const userText = (typeof task.user_text === 'string' && task.user_text) ? task.user_text : (typeof task.title === 'string' ? task.title : '')
      const userRow = h('div', { key: 'user', className: 'ec-user-row ec-remote-user-row' },
        h('div', { className: 'ec-user-bubble ec-remote-user-bubble' },
          task.source === 'tool' ? h('div', { className: 'ec-remote-via-row' }, h('span', { className: 'ec-source-tag' }, t('remoteViaDeepSeek'))) : null,
          h(CollapsibleText, { t: t, text: userText, className: 'ec-remote-user-text' })))
      const cardKids = []
      if (state === 'pending') {
        cardKids.push(h('div', { key: 'pending', className: 'ec-remote-pending-card' },
          h(RemoteApprovalCard, { t: t, codeEntry: props.codeEntry, now: props.now })))
      } else if (REMOTE_ACTIVE_STATES.indexOf(state) !== -1) {
        if (typeof task.progress === 'string' && task.progress) {
          cardKids.push(h(CollapsibleText, { key: 'progress', t: t, text: task.progress, className: 'ec-remote-progress' }))
        }
        cardKids.push(h('button', {
          key: 'stop', type: 'button', className: 'ec-btn ec-remote-stop', disabled: true, title: t('remoteStopUnsupported'),
        }, t('remoteStopUnsupported')))
      } else if (state === 'completed') {
        const result = typeof task.result === 'string' ? task.result : ''
        cardKids.push(result
          ? h(CollapsibleText, { key: 'result', t: t, text: result, className: 'ec-remote-result' })
          : h('div', { key: 'noresult', className: 'ec-note' }, t('remoteNoResult')))
      } else if (state === 'failed' || state === 'denied' || state === 'expired') {
        const fallbackKey = state === 'denied' ? 'remoteTaskDeniedFallback' : state === 'expired' ? 'remoteTaskExpiredFallback' : 'remoteTaskFailedFallback'
        const errText = (typeof task.error === 'string' && task.error) ? task.error
          : ((typeof task.progress === 'string' && task.progress) ? task.progress : t(fallbackKey))
        cardKids.push(h('div', { key: 'err', className: 'ec-error-item ec-remote-error', role: 'alert' },
          h('div', { className: 'ec-remote-error-state' }, t(remoteStateKey(state))),
          h('div', { className: 'ec-remote-error-text' }, String(errText))))
      } else if (state === 'cancelled') {
        cardKids.push(h('div', { key: 'cancel', className: 'ec-note' }, t('remoteStateCancelled') + (task.error ? ' · ' + String(task.error) : '')))
      } else {
        cardKids.push(h('div', { key: 'unknown', className: 'ec-note' }, t('remoteUnknownStateNote', { state: String(state || '?').slice(0, 40) })))
      }
      const metaParts = []
      if (task.workspace) metaParts.push(t('remoteWorkspaceTag', { name: String(task.workspace) }))
      if (task.approval === 'intranet') metaParts.push(t('remoteApprovalIntranetTag'))
      else if (task.approval === 'local') metaParts.push(t('remoteApprovalLocalTag'))
      const created = task.created_at ? fmtTime(task.created_at) : ''
      const finished = task.finished_at ? fmtTime(task.finished_at) : ''
      if (created) metaParts.push(created)
      if (finished && finished !== created) metaParts.push('→ ' + finished)
      const headKids = [h(RemoteTaskPill, { key: 'pill', t: t, state: state })]
      if (task.title && task.user_text) headKids.push(h('span', { key: 'title', className: 'ec-remote-card-title' }, String(task.title)))
      const card = h('div', { className: 'ec-remote-card' },
        h('div', { className: 'ec-remote-card-head' }, headKids),
        cardKids.length ? cardKids : null,
        metaParts.length ? h('div', { className: 'ec-remote-meta-row' }, metaParts.join(' · ')) : null)
      const assistant = h('div', { key: 'assistant', className: 'ec-assistant ec-remote-assistant' },
        h('span', { className: 'ec-assistant-av' }, h(Avatar, { kind: 'intranet', size: 28, alt: t('remoteEmployeeName') })),
        h('div', { className: 'ec-assistant-body ec-remote-assistant-body' }, card))
      return h(React.Fragment, null, userRow, assistant)
    }

    function RemoteComposer(props) {
      const t = props.t
      const draft = typeof props.draft === 'string' ? props.draft : ''
      const hasSession = !!props.sessionId
      const overLimit = draft.length > MAX_MESSAGE_CHARS
      const sending = !!props.sending
      const disabledReason = props.disabledReason || ''
      const canSend = hasSession && !sending && !disabledReason && !overLimit && draft.trim().length > 0
      const taRef = useRef(null)
      const composingRef = useRef(false)
      const voiceActivePair = useState(false)
      const voiceActive = voiceActivePair[0]
      const setVoiceActive = voiceActivePair[1]
      useEffect(function () {
        resizeNativeTextarea(taRef.current, draft)
      }, [draft])
      const submit = function () {
        if (!canSend) return
        if (typeof props.onSend === 'function') props.onSend()
      }
      const onKeyDown = function (e) {
        if (e.key !== 'Enter') return
        if (e.shiftKey) return
        const native = e.nativeEvent || {}
        if (native.isComposing || e.keyCode === 229 || composingRef.current) return
        e.preventDefault()
        submit()
      }
      const insertRemoteVoiceText = function (text) {
        if (typeof text !== 'string' || !text || typeof props.onChange !== 'function') return
        const el = taRef.current
        let start = draft.length
        let end = draft.length
        try { if (el && Number.isFinite(el.selectionStart) && Number.isFinite(el.selectionEnd)) { start = el.selectionStart; end = el.selectionEnd } } catch (e) { /* use end */ }
        if (start < 0 || start > draft.length) start = draft.length
        if (end < start || end > draft.length) end = start
        const next = draft.slice(0, start) + text + draft.slice(end)
        props.onChange(next)
        try { if (el) { el.focus(); const pos = start + text.length; setTimeout(function () { try { if (el && el.isConnected) el.setSelectionRange(pos, pos) } catch (e) { /* ignore */ } }, 0) } } catch (e) { /* ignore */ }
      }
      const voiceDisabled = !hasSession || sending || !!disabledReason
      let hint
      if (overLimit) hint = h('span', { className: 'ec-over-limit', role: 'alert' }, t('tooLong'))
      else if (disabledReason) hint = h('span', { className: 'ec-remote-hint-warn' }, disabledReason)
      else if (draft.length > 27000) hint = h('span', null, t('charCount', { n: draft.length }))
      else hint = null
      return h('div', { className: 'ec-composer-wrap ec-native-composer ec-remote-composer', 'data-native-composer': 'intranet' },
        h('div', { className: 'ec-remote-composer-top' },
          h('span', { className: 'ec-remote-workspace-label', title: props.workspaceTitle || '' },
            t('remoteComposerWorkspace', { name: props.workspaceName || t('remoteComposerNoWorkspace') })),
          h('label', { className: 'ec-remote-approval' },
            h('input', {
              type: 'checkbox',
              checked: !!props.approvalIntranet,
              disabled: sending,
              onChange: function (e) {
                if (typeof props.onApprovalChange === 'function') props.onApprovalChange(!!(e && e.target && e.target.checked))
              },
            }),
            h('span', null, t('remoteApprovalToggle')))),
        props.error
          ? h('div', { className: 'ec-composer-error', role: 'alert' },
            h('span', null, props.error),
            h('button', {
              type: 'button', className: 'ec-icon-btn', title: t('dismiss'), 'aria-label': t('dismiss'),
              onClick: function () { if (typeof props.onDismissError === 'function') props.onDismissError() },
            }, '✕'))
          : null,
        h('div', { className: 'ec-composer ec-native-card' },
          h('textarea', {
            ref: taRef,
            className: 'ec-textarea ec-native-input',
            rows: 1,
            value: draft,
            placeholder: props.placeholder || t('remotePlaceholder'),
            disabled: !hasSession,
            spellCheck: false,
            'aria-label': props.placeholder || t('remotePlaceholder'),
            onChange: function (e) { if (typeof props.onChange === 'function') props.onChange(e && e.target ? e.target.value : '') },
            onKeyDown: onKeyDown,
            onCompositionStart: function () { composingRef.current = true },
            onCompositionEnd: function () { composingRef.current = false },
          }),
          h('div', { className: 'ec-composer-bottom ec-native-row' + (voiceActive ? ' ec-native-row--voice' : '') },
            hint ? h('div', { className: 'ec-composer-tools ec-composer-hint' }, hint) : h('div', { className: 'ec-composer-tools' }),
            h('div', { className: 'ec-native-trailing' },
              h(EcVoiceButton, { t: t, sessionId: props.sessionId, disabled: voiceDisabled, available: props.voiceAvailable, transcribe: props.voiceTranscribe, onText: insertRemoteVoiceText, onActiveChange: setVoiceActive }),
              h('button', { type: 'button', className: 'ec-send-btn ec-native-primary', title: sending ? t('sending') : t('send'), 'aria-label': sending ? t('sending') : t('send'), 'aria-busy': sending ? 'true' : undefined, disabled: !canSend, onClick: submit }, EC_SEND_SVG)))),
        h('div', { className: 'ec-native-composer-dock', 'data-composer-dock': '', 'aria-hidden': 'true' }))
    }

    function RemoteRecordCard(props) {
      const t = props.t
      const r = props.record || {}
      const state = typeof r.state === 'string' ? r.state : ''
      const kids = []
      const head = [h('span', { key: 'type', className: 'ec-remote-chip' }, t(remoteTypeKey(r.type))), h(RemoteTaskPill, { key: 'state', t: t, state: state })]
      if (r.source === 'tool') head.push(h('span', { key: 'via', className: 'ec-source-tag' }, t('remoteViaDeepSeek')))
      if (r.created_at) head.push(h('span', { key: 'time', className: 'ec-remote-meta' }, fmtTime(r.created_at)))
      kids.push(h('div', { key: 'head', className: 'ec-remote-record-head' }, head))
      if (typeof r.title === 'string' && r.title) kids.push(h('div', { key: 'title', className: 'ec-remote-record-title' }, r.title))
      if (typeof r.user_text === 'string' && r.user_text) {
        kids.push(h(CollapsibleText, { key: 'user_text', t: t, text: r.user_text, className: 'ec-remote-record-text' }))
      }
      if (typeof r.progress === 'string' && r.progress && state !== 'completed' && state !== 'failed' && state !== 'denied' && state !== 'expired') {
        kids.push(h(CollapsibleText, { key: 'progress', t: t, text: r.progress, className: 'ec-remote-record-text' }))
      }
      if (typeof r.result === 'string' && r.result) {
        kids.push(h(CollapsibleText, { key: 'result', t: t, text: r.result, className: 'ec-remote-record-text' }))
      }
      if (typeof r.error === 'string' && r.error) {
        kids.push(h('div', { key: 'error', className: 'ec-error-item', role: 'alert' }, r.error))
      }
      const meta = []
      if (r.workspace) meta.push(t('remoteWorkspaceTag', { name: String(r.workspace) }))
      if (r.approval === 'intranet') meta.push(t('remoteApprovalIntranetTag'))
      else if (r.approval === 'local') meta.push(t('remoteApprovalLocalTag'))
      if (r.finished_at) meta.push(fmtTime(r.finished_at))
      if (meta.length) kids.push(h('div', { key: 'meta', className: 'ec-remote-record-meta' }, meta.join(' · ')))
      return h('div', { className: 'ec-remote-record' }, kids)
    }

    function RemoteRecordsDrawerInner(props) {
      const t = props.t
      useEffect(function () {
        const onKey = function (e) {
          if (e && e.key === 'Escape' && typeof props.onClose === 'function') props.onClose()
        }
        if (typeof document !== 'undefined') document.addEventListener('keydown', onKey)
        return function () {
          if (typeof document !== 'undefined') document.removeEventListener('keydown', onKey)
        }
      }, [props.onClose])
      const data = props.data || null
      const records = data && Array.isArray(data.records) ? data.records.slice(0, 30) : []
      let body
      if (!data) {
        if (props.loading) body = h('div', { className: 'ec-remote-loading' }, h(Spinner), h('span', null, t('remoteRecordsLoading')))
        else if (props.error) {
          body = h('div', { className: 'ec-errorbar', role: 'alert' },
            h('span', null, t('remoteRecordsError', { msg: String(props.error) })),
            typeof props.onReload === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: props.onReload }, t('retry')) : null)
        } else body = h('div', { className: 'ec-remote-empty' }, h('div', { className: 'ec-empty-title' }, t('remoteRecordsEmpty')))
      } else {
        const kids = []
        if (props.error) {
          kids.push(h('div', { key: 'err', className: 'ec-errorbar', role: 'alert' },
            h('span', null, t('remoteRecordsError', { msg: String(props.error) })),
            typeof props.onReload === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: props.onReload }, t('retry')) : null))
        }
        if (!records.length) {
          kids.push(h('div', { key: 'empty', className: 'ec-remote-empty' },
            h('div', { className: 'ec-empty-title' }, t('remoteRecordsEmpty')),
            h('div', { className: 'ec-empty-hint' }, t('remoteRecordsEmptyHint'))))
        } else {
          kids.push(h('div', { key: 'list', className: 'ec-remote-records-list' }, records.map(function (r, i) {
            const key = r && r.id ? String(r.id) : ('record-' + i)
            return h(RemoteRecordCard, { key: key, t: t, record: r, now: props.now })
          })))
        }
        body = kids
      }
      return h('div', { className: 'ec-drawer-layer' },
        h('div', { className: 'ec-drawer-mask', onClick: props.onClose }),
        h('aside', { className: 'ec-drawer ec-remote-records-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('remoteRecordsTitle') },
          h('div', { className: 'ec-drawer-head' },
            h('div', { className: 'ec-drawer-headcol' },
              h('div', { className: 'ec-drawer-title' }, t('remoteRecordsTitle')),
              h('div', { className: 'ec-remote-meta' }, t('remoteRecordsSubtitle'))),
            h('button', {
              type: 'button', className: 'ec-icon-btn ec-remote-drawer-close', title: t('dismiss'), 'aria-label': t('dismiss'),
              onClick: props.onClose,
            }, '✕')),
          h('div', { className: 'ec-drawer-body' }, body)))
    }

    function RemoteRecordsDrawer(props) {
      const t = props.t
      return h(EcErrorBoundary, {
        renderFallback: function (err, retry) {
          const msg = String((err && err.message) || err || '').slice(0, 200)
          return h('div', { className: 'ec-drawer-layer' },
            h('div', { className: 'ec-drawer-mask', onClick: props.onClose }),
            h('aside', { className: 'ec-drawer ec-remote-records-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('remoteRecordsTitle') },
              h('div', { className: 'ec-drawer-head' },
                h('div', { className: 'ec-drawer-title' }, t('remoteRecordsTitle')),
                h('button', {
                  type: 'button', className: 'ec-icon-btn ec-remote-drawer-close', title: t('dismiss'), 'aria-label': t('dismiss'),
                  onClick: props.onClose,
                }, '✕')),
              h('div', { className: 'ec-drawer-body' },
                h('div', { className: 'ec-errorbar', role: 'alert' },
                  h('span', null, t('remoteRecordsError', { msg: msg })),
                  typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))))
        },
      }, h(RemoteRecordsDrawerInner, props))
    }

    function RemoteWorkspace(props) {
      const t = props.t
      const data = props.data || null
      const sessionId = props.sessionId || ''
      const selected = props.session || null
      const health = props.health || { available: true, configured: true }
      const session = data && data.session ? data.session : null
      const connectivity = data && data.connectivity ? data.connectivity : null
      const tasks = data && Array.isArray(data.tasks) ? data.tasks : []
      const pending = data && Array.isArray(data.pending) ? data.pending : []
      const codes = props.codes && typeof props.codes.get === 'function' && typeof props.codes.has === 'function' ? props.codes : new Map()
      const pendingNew = !!(session && session.pending_new_session === true) || !!(props.pendingNew && props.pendingNew.sessionId === sessionId && sessionId)
      const recordsPair = useState(false)
      const recordsOpen = recordsPair[0]
      const setRecordsOpen = recordsPair[1]
      const streamRef = useRef(null)
      const nearBottomRef = useRef(true)
      const jumpPair = useState(false)
      const showJump = jumpPair[0]
      const setShowJump = jumpPair[1]
      // Content signature for auto-follow: tasks (id/state/progress/result/
      // error/finished_at), verification-code entries, pending-new marker and
      // the sending flag (send success) all change this string.
      const contentSig = tasks.map(function (t) {
        if (!t) return ''
        return [t.id || '', t.state || '', t.progress || '', t.result || '', t.error || '', t.finished_at || ''].join('\u0001')
      }).join('\u0002') + '\u0003' + codes.size + '\u0003' + Array.from(codes.keys()).join(',') + '\u0003' + (pendingNew ? '1' : '0') + '\u0003' + (props.sending ? '1' : '0') + '\u0003' + (props.loading ? '1' : '0') + '\u0003' + (props.error || '')
      const onStreamScroll = function (e) {
        const el = (e && e.currentTarget) || streamRef.current
        let near = true
        if (el) {
          const height = typeof el.scrollHeight === 'number' ? el.scrollHeight : 0
          const top = typeof el.scrollTop === 'number' ? el.scrollTop : 0
          const client = typeof el.clientHeight === 'number' ? el.clientHeight : 0
          near = (height - top - client) < 48
        }
        nearBottomRef.current = near
        setShowJump(!near)
      }
      const scrollRemoteToBottom = function () {
        const el = streamRef.current
        if (el) {
          try {
            const top = typeof el.scrollHeight === 'number' ? el.scrollHeight : 0
            if (typeof el.scrollTo === 'function') el.scrollTo({ top: top, behavior: 'auto' })
            else el.scrollTop = top
          } catch (e) {
            try { el.scrollTop = el.scrollHeight } catch (e2) { /* ignore */ }
          }
        }
        nearBottomRef.current = true
        setShowJump(false)
      }
      useEffect(function () { setRecordsOpen(false) }, [sessionId])
      // First entry + switch session: start at the live edge.
      useEffect(function () {
        nearBottomRef.current = true
        setShowJump(false)
        scrollRemoteToBottom()
      }, [sessionId])
      // New task / code / new-session marker / send completion: follow only
      // while the reader is near the bottom; if they scrolled up, stay put.
      useEffect(function () {
        if (!nearBottomRef.current) return
        scrollRemoteToBottom()
      }, [contentSig])
      const needsTick = pending.length > 0 || !!(data && Number(data.active_count) > 0) || codes.size > 0
      const tickNow = useNow(!!needsTick)
      const now = needsTick ? tickNow : Date.now()
      const latestTask = remoteLastTask(data)
      const remoteSessionId = session && typeof session.remote_session_id === 'string' && session.remote_session_id ? session.remote_session_id : ''
      const workspaceName = (selected && selected.cwd ? baseName(selected.cwd) : '') || (latestTask && latestTask.workspace) || ''
      const title = workspaceName || (selected && selected.displayTitle) || t('remoteWorkspaceFallbackTitle')
      const copyPair = useState('')
      const remoteCopy = copyPair[0]
      const setRemoteCopy = copyPair[1]
      // The copied/failed ✓ state belongs to one session's remote short id;
      // never carry it into the next local session (or a new remote id).
      useEffect(function () { setRemoteCopy('') }, [sessionId, remoteSessionId])
      const copyScopeRef = useRef({ sessionId: sessionId, remoteSessionId: remoteSessionId })
      copyScopeRef.current = { sessionId: sessionId, remoteSessionId: remoteSessionId }
      const copyRemoteId = function () {
        if (!remoteSessionId || props.unavailable) return
        const atSession = sessionId
        const atRemote = remoteSessionId
        setRemoteCopy('')
        Promise.resolve(copyText(remoteSessionId)).then(function () {
          if (copyScopeRef.current.sessionId === atSession && copyScopeRef.current.remoteSessionId === atRemote) setRemoteCopy('copied')
        }, function () {
          if (copyScopeRef.current.sessionId === atSession && copyScopeRef.current.remoteSessionId === atRemote) setRemoteCopy('failed')
        })
      }
      const subKids = []
      if (remoteSessionId) {
        subKids.push(h('button', {
          key: 'rid', type: 'button', className: 'ec-conv-chip', title: remoteSessionId + ' · ' + t('remoteCopyRemoteSession'),
          onClick: copyRemoteId,
        }, h('span', null, shortId(remoteSessionId, 8)), remoteCopy === 'copied' ? ' ✓' : (remoteCopy === 'failed' ? ' ×' : '')))
      } else {
        subKids.push(h('span', { key: 'rid', className: 'ec-conv-none' }, t('remoteNoRemoteSession')))
      }
      if (remoteCopy === 'failed') subKids.push(h('span', { key: 'copyfail', className: 'ec-note', role: 'alert' }, t('remoteCopyFailed')))
      if (sessionId) subKids.push(h('span', { key: 'lsid', className: 'ec-note' }, t('remoteLocalSessionShort', { id: shortId(sessionId, 8) })))
      const actions = [
        h('button', {
          key: 'records', type: 'button', className: 'ec-btn', 'aria-haspopup': 'dialog',
          onClick: function () { setRecordsOpen(true) },
        }, t('remoteRecords')),
        h('button', {
          key: 'refresh', type: 'button', className: 'ec-btn', disabled: !!props.refreshing, title: props.refreshing ? t('remoteRefreshing') : t('refresh'),
          onClick: function () { if (typeof props.onRefresh === 'function') props.onRefresh() },
        }, props.refreshing ? t('remoteRefreshing') : t('refresh')),
      ]
      if (sessionId) {
        actions.push(h('button', {
          key: 'native', type: 'button', className: 'ec-btn', title: t('openOriginalTitle'),
          onClick: function () { if (typeof props.onEnterNative === 'function') props.onEnterNative() },
        }, t('openOriginal')))
      }
      const topbar = h(WorkspaceTopBar, {
        t: t, employee: 'intranet', title: title, cwd: (selected && selected.cwd) || '',
        statusPill: h(RemoteStatePill, { t: t, health: health, connectivity: connectivity }),
        subExtra: subKids,
        actions: actions,
      })
      const body = []
      if (props.actionError) {
        body.push(h('div', { key: 'actionerr', className: 'ec-errorbar', style: { margin: '8px 16px 0' }, role: 'alert' }, h('span', null, props.actionError)))
      }
      if (props.error) {
        body.push(h('div', { key: 'snaperr', className: 'ec-errorbar', style: { margin: '8px 16px 0' }, role: 'alert' },
          h('span', null, t('remoteSnapshotFailed', { msg: String(props.error) })),
          typeof props.onReload === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: props.onReload }, t('retry')) : null))
      }
      body.push(h(EcErrorBoundary, {
        key: 'remote-pending-boundary',
        renderFallback: function (err, retry) {
          const msg = String((err && err.message) || err || '').slice(0, 200)
          return h('div', { className: 'ec-remote-pending ec-remote-pending--empty' },
            h('div', { className: 'ec-errorbar', role: 'alert' },
              h('span', null, t('remotePendingBarError', { msg: msg })),
              typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))
        },
      }, h(RemotePendingBar, { t: t, sessionId: sessionId, data: data, error: props.error, loading: props.loading, now: now, codes: codes, onReload: props.onReload })))
      const streamKids = []
      if (!data) {
        if (props.loading) streamKids.push(h('div', { key: 'loading', className: 'ec-remote-loading' }, h(Spinner), h('span', null, t('remoteLoading'))))
        else if (!props.error) streamKids.push(h('div', { key: 'loading', className: 'ec-remote-loading' }, h(Spinner), h('span', null, t('remoteLoading'))))
      } else if (!tasks.length) {
        streamKids.push(h('div', { key: 'empty', className: 'ec-empty' },
          h(Avatar, { kind: 'intranet', size: 64, alt: t('remoteEmployeeName') }),
          h('div', { className: 'ec-empty-title' }, t('remoteEmptyTitle')),
          h('div', { className: 'ec-empty-hint' }, t('remoteEmptyHint'))))
      } else {
        tasks.forEach(function (task, i) {
          const taskId = task && task.id ? String(task.id) : ('task-' + i)
          streamKids.push(h(EcErrorBoundary, {
            key: 'task-' + taskId,
            renderFallback: function (err, retry) {
              const msg = String((err && err.message) || err || '').slice(0, 200)
              return h('div', { className: 'ec-remote-card' },
                h('div', { className: 'ec-error-item', role: 'alert' }, t('remoteTaskCardError', { msg: msg })),
                typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null)
            },
          }, h(RemoteTask, { t: t, task: task, codeEntry: taskId ? codes.get(taskId) : null, now: now })))
        })
      }
      if (pendingNew) {
        const resetAt = props.pendingNew && props.pendingNew.sessionId === sessionId && props.pendingNew.reset_at
          ? props.pendingNew.reset_at
          : (session && session.reset_at ? session.reset_at : '')
        streamKids.push(h('div', { key: 'new-marker', className: 'ec-remote-marker', role: 'status' },
          h('span', null, t('remoteNewMarker')),
          resetAt ? h('span', { className: 'ec-remote-meta' }, t('remoteNewResetAt', { time: fmtTime(resetAt) })) : null))
      }
      const stream = h('div', {
        key: 'stream', ref: streamRef, className: 'ec-remote-stream', onScroll: onStreamScroll,
      }, h('div', { className: 'ec-remote-stream-inner' }, streamKids))
      const jump = showJump
        ? h('button', {
          key: 'jump', type: 'button', className: 'ec-jump',
          onClick: function () { scrollRemoteToBottom() },
        }, '↓ ' + t('backToLatest'))
        : null
      body.push(h('div', { key: 'stream-wrap', className: 'ec-remote-stream-wrap' }, stream, jump))
      body.push(h(EcErrorBoundary, {
        key: 'remote-composer-boundary',
        renderFallback: function (err, retry) {
          const msg = String((err && err.message) || err || '').slice(0, 200)
          return h('div', { className: 'ec-composer-wrap ec-remote-composer' },
            h('div', { className: 'ec-remote-loading' }, t('remoteComposerError', { msg: msg })),
            typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null)
        },
      }, h(RemoteComposer, {
        t: t,
        sessionId: sessionId,
        draft: props.draft,
        onChange: props.onDraftChange,
        onSend: props.onSend,
        workspaceName: workspaceName,
        workspaceTitle: (selected && selected.cwd) || '',
        approvalIntranet: props.approvalIntranet,
        onApprovalChange: props.onApprovalChange,
        sending: !!props.sending,
        disabledReason: props.disabledReason,
        placeholder: props.placeholder,
        error: props.composerError,
        onDismissError: props.onDismissComposerError,
        voiceTranscribe: props.voiceTranscribe,
        voiceAvailable: props.voiceAvailable,
      })))
      if (recordsOpen) {
        body.push(h(RemoteRecordsDrawer, {
          key: 'remote-records', t: t, data: data, error: props.error, loading: props.loading, now: now, onReload: props.onReload,
          onClose: function () { setRecordsOpen(false) },
        }))
      }
      return h(WorkspaceShell, {
        t: t,
        className: 'ec-remote',
        topbar: topbar,
        notice: props.notice,
      }, body)
    }

    // =====================================================================
    // v3 G2 群聊 UI components (DeepSeek + Gemini only; no intranet member)
    // =====================================================================
    function GroupListPaneInner(props) {
      const t = props.t
      const variant = props.variant || 'inline'
      const groups = Array.isArray(props.groups) ? props.groups : []
      const cls = 'ec-sessions ec-group-pane' + (variant === 'inline' ? ' ec-inline-sessions' : '') + (variant === 'full' ? ' ec-sessions--full' : '')
      const rows = groups.map(function (g) {
        if (!g || !g.id) return null
        const active = props.selectedGroupId === g.id
        const mems = groupModelMembers(g)
        const status = g.activeRunStatus || null
        const running = status === 'running' || status === 'queued'
        const waitingHandoff = status === 'waiting_handoff'
        const preview = typeof g.lastMessagePreview === 'string' && g.lastMessagePreview ? g.lastMessagePreview : t('groupNoPreview')
        const at = g.lastMessageAt ? fmtTime(g.lastMessageAt) : ''
        return h('button', {
          key: g.id,
          type: 'button',
          className: 'ec-group-row' + (active ? ' ec-group-row--active' : ''),
          'aria-current': active ? 'true' : undefined,
          title: g.name || '',
          onClick: function () { if (typeof props.onSelectGroup === 'function') props.onSelectGroup(g.id) },
        },
          h('span', { className: 'ec-group-row-top' },
            h('span', { className: 'ec-group-row-name' }, g.name || t('groupUnnamed')),
            h('span', { className: 'ec-group-row-time' }, at)),
          h('span', { className: 'ec-group-row-meta' },
            h('span', { className: 'ec-group-row-avs', 'aria-hidden': true }, mems.map(function (m) {
              return h('span', { key: 'm-' + m.id, className: 'ec-group-row-av' }, h(Avatar, { kind: groupMemberAvatarKind(m), size: 18, alt: m.displayName || m.id }))
            })),
            h('span', { className: 'ec-group-row-preview' }, preview)),
          waitingHandoff
            ? h('span', { className: 'ec-group-row-run ec-group-row-run--waiting' }, h('span', { className: 'ec-group-row-waitdot', 'aria-hidden': true }), h('span', null, t(groupStatusKey(status))))
            : (running ? h('span', { className: 'ec-group-row-run' }, h(Spinner, { small: true }), h('span', null, t(groupStatusKey(status)))) : null))
      })
      let content
      if (!groups.length) {
        if (props.loading) content = h('div', { className: 'ec-group-pane-state' }, h(Spinner, { small: true }), h('span', null, t('groupListLoading')))
        else if (props.error) {
          content = h('div', { className: 'ec-errorbar', role: 'alert' },
            h('span', null, t('groupLoadFailed', { msg: props.error || t('groupLoadErrorGeneric') })),
            typeof props.onRetry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: props.onRetry }, t('retry')) : null)
        } else {
          content = h('div', { className: 'ec-group-pane-state ec-group-pane-empty' },
            h(GroupGlyph, { size: 32 }),
            h('div', { className: 'ec-empty-title' }, t('groupEmptyListTitle')),
            h('div', { className: 'ec-empty-hint' }, t('groupEmptyListHint')))
        }
      } else {
        content = [
          props.error ? h('div', { key: 'err', className: 'ec-errorbar', role: 'alert' }, h('span', null, t('groupLoadFailed', { msg: props.error || t('groupLoadErrorGeneric') })), typeof props.onRetry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: props.onRetry }, t('retry')) : null) : null,
          rows,
        ]
      }
      return h('aside', { className: cls, 'aria-label': t('groupListTitle') },
        h('div', { className: 'ec-sessions-head' },
          h('span', { key: 'title', className: 'ec-sessions-title' }, t('groupListTitle')),
          h('button', {
            key: 'new', type: 'button', className: 'ec-btn ec-group-new-btn', title: t('groupNewChat'),
            onClick: function () { if (typeof props.onCreate === 'function') props.onCreate() },
          }, '+ ' + t('groupNewChat'))),
        h('div', { className: 'ec-sessions-scroll' }, content))
    }

    function GroupListPane(props) {
      const t = props.t
      const fallback = function (err, retry) {
        return h('aside', { className: 'ec-sessions ec-group-pane' + (props.variant === 'inline' ? ' ec-inline-sessions' : '') + (props.variant === 'full' ? ' ec-sessions--full' : ''), 'aria-label': t('groupListTitle') },
          h('div', { className: 'ec-sessions-head' }, h('span', { className: 'ec-sessions-title' }, t('groupListTitle'))),
          h('div', { className: 'ec-sessions-scroll' },
            h('div', { className: 'ec-errorbar', role: 'alert' },
              h('span', null, t('groupListError', { msg: String((err && err.message) || err || '') })),
              typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null)))
      }
      return h(EcErrorBoundary, { renderFallback: fallback }, h(GroupListPaneInner, props))
    }

    function GroupCreateDialogInner(props) {
      const t = props.t
      const namePair = useState('')
      const name = namePair[0]
      const setName = namePair[1]
      const busyPair = useState(false)
      const busy = busyPair[0]
      const setBusy = busyPair[1]
      const errPair = useState('')
      const error = errPair[0]
      const setError = errPair[1]
      useEffect(function () {
        const onKey = function (e) { if (e && e.key === 'Escape' && !busy) { try { props.onClose() } catch (e2) { /* ignore */ } } }
        if (typeof document !== 'undefined') document.addEventListener('keydown', onKey)
        return function () { if (typeof document !== 'undefined') document.removeEventListener('keydown', onKey) }
      }, [busy, props.onClose])
      const submit = function (e) {
        if (e && typeof e.preventDefault === 'function') e.preventDefault()
        if (busy) return
        const trimmed = name.replace(/\s+/g, ' ').trim()
        if (!trimmed || trimmed.length > GROUP_NAME_MAX) { setError(t('groupNameInvalid', { max: GROUP_NAME_MAX })); return }
        setBusy(true); setError('')
        Promise.resolve().then(function () { return props.onCreate(trimmed) }).then(function () { setBusy(false) }, function (err) {
          setBusy(false); setError(remoteErrorText(t, err, 'groupCreateFailed'))
        })
      }
      return h('div', { className: 'ec-drawer-layer ec-group-modal-layer' },
        h('div', { className: 'ec-drawer-mask', onClick: function () { if (!busy) props.onClose() } }),
        h('form', { className: 'ec-group-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('groupNewChat'), onSubmit: submit },
          h('div', { className: 'ec-drawer-head' },
            h('div', { className: 'ec-drawer-title' }, t('groupNewChat')),
            h('button', { type: 'button', className: 'ec-icon-btn', title: t('dismiss'), 'aria-label': t('dismiss'), onClick: function () { if (!busy) props.onClose() } }, '✕')),
          h('div', { className: 'ec-group-modal-body' },
            h('label', { className: 'ec-group-form-label', htmlFor: 'ec-group-name-input' }, t('groupNameLabel')),
            h('input', {
              id: 'ec-group-name-input', type: 'text', className: 'ec-group-input', value: name, maxLength: GROUP_NAME_MAX,
              placeholder: t('groupNamePlaceholder'), disabled: busy,
              onChange: function (e) { setName(e && e.target ? e.target.value : '') },
            }),
            h('div', { className: 'ec-note' }, t('groupNameHint', { max: GROUP_NAME_MAX })),
            error ? h('div', { className: 'ec-errorbar', role: 'alert' }, h('span', null, error)) : null,
            h('div', { className: 'ec-group-modal-actions' },
              h('button', { type: 'button', className: 'ec-btn', disabled: busy, onClick: function () { if (!busy) props.onClose() } }, t('cancel')),
              h('button', { type: 'submit', className: 'ec-btn ec-btn--primary', disabled: busy }, busy ? t('groupCreating') : t('groupCreateBtn'))))))
    }

    function GroupCreateDialog(props) {
      const t = props.t
      if (!props.open) return null
      const fallback = function (err, retry) {
        return h('div', { className: 'ec-drawer-layer ec-group-modal-layer' },
          h('div', { className: 'ec-drawer-mask', onClick: props.onClose }),
          h('div', { className: 'ec-group-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('groupNewChat') },
            h('div', { className: 'ec-drawer-head' },
              h('div', { className: 'ec-drawer-title' }, t('groupNewChat')),
              h('button', { type: 'button', className: 'ec-icon-btn', title: t('dismiss'), 'aria-label': t('dismiss'), onClick: props.onClose }, '✕')),
            h('div', { className: 'ec-group-modal-body' },
              h('div', { className: 'ec-errorbar', role: 'alert' }, h('span', null, t('groupCreateError', { msg: String((err && err.message) || err || '') })), typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))))
      }
      return h(EcErrorBoundary, { renderFallback: fallback }, h(GroupCreateDialogInner, props))
    }

    function GroupRunPill(props) {
      const t = props.t
      const status = typeof props.status === 'string' ? props.status : ''
      const reason = typeof props.reason === 'string' && props.reason.trim() ? props.reason.trim() : ''
      const cls = status === 'running' ? 'running'
        : (status === 'queued' || status === 'pending_approval' || status === 'needs_user' || status === 'partial'
          || status === 'waiting_handoff' || status === 'needs_handoff' || status === 'skipped') ? 'warn'
          : (status === 'failed' || status === 'timeout') ? 'failed'
            : status === 'done' ? 'ok' : 'idle'
      const spin = status === 'running'
      const dotStyle = cls === 'warn' ? { background: 'var(--dsw-alias-state-warn-primary)' }
        : cls === 'failed' ? { background: 'var(--dsw-alias-state-error-primary)' }
          : cls === 'idle' ? { background: 'var(--dsw-alias-state-idle-primary)' } : undefined
      return h('span', {
        className: 'ec-pill ec-pill--' + cls,
        title: reason || undefined, 'data-route-reason': reason || undefined,
      },
        spin ? h(Spinner, { small: true }) : h('span', { className: 'ec-pill-dot', style: dotStyle }),
        h('span', null, t(groupStatusKey(status))),
        reason && props.showReason === true ? h('span', { className: 'ec-group-run-pill-reason' }, reason) : null)
    }

    function GROUP_channelLabel(t, channel) {
      if (channel === 'intranet') return t('groupChannelIntranet')
      if (channel === 'agy') return t('groupChannelAgy')
      if (channel === 'codex') return t('groupChannelCodex')
      if (channel === 'gemini-app') return t('groupChannelGeminiAppShort')
      if (channel === 'local') return t('groupChannelLocal')
      return ''
    }

    function GroupMemberRunCard(props) {
      const t = props.t
      const member = props.member || {}
      const meta = props.meta || {
        id: member.memberId || '',
        provider: member.memberId === 'gemini' ? 'gemini' : (member.memberId === 'codex' ? 'codex' : 'deepseek'),
        displayName: member.memberId === 'codex' ? 'ChatGPT' : (member.memberId || ''),
        roleName: '',
      }
      const status = member.status || 'queued'
      const memberId = member.memberId || meta.id || ''
      const channel = member.channel || 'local'
      const copyPair = useState('')
      const copyState = copyPair[0]
      const setCopyState = copyPair[1]
      const key = (props.run && props.run.id ? props.run.id : '') + '|' + memberId
      const codeEntry = props.codes && typeof props.codes.get === 'function' ? props.codes.get(key) : null
      const claimError = props.claimErrors && typeof props.claimErrors.get === 'function' ? props.claimErrors.get(key) : ''
      const remaining = codeEntry && codeEntry.expiresAt ? (Date.parse(codeEntry.expiresAt) - props.now) : null
      const expired = remaining !== null && Number.isFinite(remaining) && remaining <= 0
      // --- v5 Gemini App manual handoff: local UI state (hooks are unconditional) ---
      const groupId = typeof props.groupId === 'string' ? props.groupId : ''
      const runId = props.run && typeof props.run.id === 'string' ? props.run.id : ''
      const hPromptPair = useState(false)
      const hPromptOpen = hPromptPair[0]
      const setHPromptOpen = hPromptPair[1]
      const hPastePair = useState('')
      const hPaste = hPastePair[0]
      const setHPaste = hPastePair[1]
      const hBusyPair = useState('')
      const hBusy = hBusyPair[0]
      const setHBusy = hBusyPair[1]
      const hErrPair = useState('')
      const hError = hErrPair[0]
      const setHError = hErrPair[1]
      const hNoticePair = useState('')
      const hNotice = hNoticePair[0]
      const setHNotice = hNoticePair[1]
      const hConfirmPair = useState(false)
      const hConfirmSkip = hConfirmPair[0]
      const setHConfirmSkip = hConfirmPair[1]
      const hCopyPair = useState('')
      const hCopyState = hCopyPair[0]
      const setHCopyState = hCopyPair[1]
      const handoff = member.handoff && typeof member.handoff === 'object' ? member.handoff : null
      const handoffPrompt = handoff && typeof handoff.prompt === 'string' ? handoff.prompt : ''
      const handoffQuota = handoff && handoff.quota && typeof handoff.quota === 'object' ? handoff.quota : null
      // Opens the public Gemini App page ONLY in response to an explicit click.
      // The app never reads browser cookies/accounts, never auto-fills or auto-submits.
      const openGeminiApp = function () {
        try {
          if (typeof window !== 'undefined' && typeof window.open === 'function') {
            window.open(GEMINI_APP_URL, '_blank', 'noopener,noreferrer')
            return true
          }
        } catch (e) { /* ignore */ }
        return false
      }
      const doHandoffCopy = function (alsoOpen) {
        if (!handoffPrompt) { setHError(t('groupHandoffPromptEmpty')); return }
        setHError(''); setHNotice('')
        // Open synchronously inside the click gesture (before awaiting the clipboard),
        // so popup blockers do not reject it.
        const opened = alsoOpen ? openGeminiApp() : false
        setHCopyState('')
        Promise.resolve(copyText(handoffPrompt)).then(function () {
          setHCopyState('copied')
          setHNotice(opened ? (t('groupHandoffCopied') + ' ' + t('groupHandoffAppOpened')) : t('groupHandoffCopied'))
        }, function () {
          // Never report success when the clipboard write failed: expand the
          // read-only prompt (selectable) and tell the user to copy manually.
          setHCopyState('failed'); setHPromptOpen(true); setHNotice('')
          setHError(t('groupHandoffCopyFailed'))
        })
      }
      const doHandoffOpen = function () {
        setHError(''); setHNotice('')
        if (openGeminiApp()) setHNotice(t('groupHandoffAppOpened'))
      }
      const doHandoffImport = function () {
        if (hBusy) return
        const trimmed = String(typeof hPaste === 'string' ? hPaste : '').trim()
        if (!trimmed) { setHError(t('groupHandoffEmptyText')); return }
        if (trimmed.length > GROUP_HANDOFF_MAX_TEXT_CHARS) { setHError(t('groupHandoffTooLong')); return }
        setHBusy('import'); setHError(''); setHNotice('')
        Promise.resolve().then(function () {
          if (typeof props.onHandoffImport !== 'function') throw Object.assign(new Error(t('groupHandoffImportFailed')), { serverMessage: t('groupHandoffImportFailed') })
          return props.onHandoffImport({ group_id: groupId, run_id: runId, member_id: memberId, text: trimmed })
        }).then(function () {
          setHBusy(''); setHPaste(''); setHNotice(t('groupHandoffImported'))
        }, function (err) {
          // Failure keeps the pasted text and the handoff card intact.
          setHBusy(''); setHError(remoteErrorText(t, err, 'groupHandoffImportFailed'))
        })
      }
      const doHandoffRetry = function () {
        if (hBusy) return
        setHBusy('retry'); setHError(''); setHNotice('')
        Promise.resolve().then(function () {
          if (typeof props.onHandoffRetry !== 'function') throw Object.assign(new Error(t('groupHandoffRetryFailedFallback')), { serverMessage: t('groupHandoffRetryFailedFallback') })
          return props.onHandoffRetry({ group_id: groupId, run_id: runId, member_id: memberId })
        }).then(function () {
          setHBusy('')
        }, function (err) {
          setHBusy(''); setHError(remoteErrorText(t, err, 'groupHandoffRetryFailedFallback'))
        })
      }
      const doHandoffSkip = function () {
        if (hBusy) return
        setHBusy('skip'); setHError(''); setHNotice('')
        Promise.resolve().then(function () {
          if (typeof props.onHandoffSkip !== 'function') throw Object.assign(new Error(t('groupHandoffSkipFailed')), { serverMessage: t('groupHandoffSkipFailed') })
          return props.onHandoffSkip({ group_id: groupId, run_id: runId, member_id: memberId })
        }).then(function () {
          setHBusy(''); setHConfirmSkip(false)
        }, function (err) {
          setHBusy(''); setHError(remoteErrorText(t, err, 'groupHandoffSkipFailed'))
        })
      }
      const copyCode = function () {
        if (!codeEntry || expired) return
        setCopyState('')
        Promise.resolve(copyText('/relay ' + codeEntry.code)).then(function () {
          setCopyState('copied')
          if (typeof props.onReload === 'function') props.onReload()
        }, function () { setCopyState('failed') })
      }
      const channelLabel = GROUP_channelLabel(t, channel)
      const dmEmployee = groupMemberDmEmployee(member, meta)
      const canOpenDm = typeof props.onOpenMemberDm === 'function'
      const openDm = function () {
        if (canOpenDm) props.onOpenMemberDm(dmEmployee)
        else if (typeof props.onOpenHub === 'function' && props.hubSessionId) props.onOpenHub(props.hubSessionId)
      }
      const errMentionsDm = typeof member.error === 'string' && member.error.indexOf('私聊') !== -1
      const effortPlan = props.effortPlan || groupEffortPlanForRun(props.run)
      const effortValue = groupEffortForMember(member, meta, effortPlan)
      const effortBadge = groupEffortMemberBadgeText(t, meta.displayName || memberId, channel, effortValue)
      const effortWarned = member.effortApplied === false || (typeof member.effortWarning === 'string' && member.effortWarning.trim().length > 0)
      const effortWarnTitle = groupEffortWarningTitle(member.effortWarning)
      const kids = []
      kids.push(h('div', { key: 'head', className: 'ec-group-member-run-head' },
        h(Avatar, { kind: groupMemberAvatarKind(meta), size: 26, alt: meta.displayName || memberId }),
        h('span', { className: 'ec-group-member-run-name' }, meta.displayName || memberId),
        meta.roleName ? h('span', { className: 'ec-group-role' }, meta.roleName) : null,
        channelLabel ? h('span', { className: 'ec-group-tag' + (channel === 'intranet' ? ' ec-group-tag--intranet' : '') }, channelLabel) : null,
        effortBadge ? h('span', { className: 'ec-group-tag ec-group-effort-tag' }, effortBadge,
          member.effortSticky ? ' · ' + t('groupEffortReused') : '') : null,
        h(GroupRunPill, { t: t, status: status })))
      if (effortWarned) kids.push(h('div', { key: 'effort-warning', className: 'ec-note ec-group-effort-warning', role: 'status', title: effortWarnTitle || undefined }, t('groupEffortWarningShort')))
      if (status === 'queued') {
        kids.push(h('div', { key: 'queued', className: 'ec-group-note' }, t('groupQueuedText') + (member.waitReason ? ' · ' + String(member.waitReason) : '') + (member.error ? ' · ' + String(member.error) : '')))
      } else if (status === 'running') {
        kids.push(h('div', { key: 'running', className: 'ec-group-note' },
          h(Spinner, { small: true }),
          ' ' + t('groupRunningText') + (member.waitReason ? ' · ' + String(member.waitReason) : ''),
          canOpenDm ? h('button', { type: 'button', className: 'ec-link ec-group-open-dm', onClick: openDm }, t('groupOpenMemberDm')) : null))
      } else if (status === 'pending_approval') {
        kids.push(h('div', { key: 'wait', className: 'ec-note' }, member.waitReason ? String(member.waitReason) : t('groupStatusPendingApproval')))
        if (codeEntry && typeof codeEntry.code === 'string' && codeEntry.code) {
          kids.push(h('div', { key: 'code', className: 'ec-remote-code-card' + (expired ? ' ec-remote-code-card--expired' : '') },
            h('div', { className: 'ec-remote-code-label' }, t('remoteCodeLabel')),
            h('div', { className: 'ec-remote-code' }, codeEntry.code),
            h('div', { className: 'ec-remote-code-row' },
              h('button', { type: 'button', className: 'ec-btn ec-remote-copy-relay', disabled: expired, onClick: copyCode }, copyState === 'copied' ? t('copied') : t('remoteCopyRelay')),
              remaining !== null && Number.isFinite(remaining)
                ? h('span', { className: 'ec-remote-code-countdown' + (expired ? ' ec-remote-code-expired' : '') }, expired ? t('remoteCodeExpired') : t('remoteCodeExpiresIn', { time: formatRemoteCountdown(remaining) }))
                : null),
            copyState === 'failed' ? h('div', { className: 'ec-note', role: 'alert' }, t('remoteCopyFailed')) : null))
        } else if (claimError) {
          kids.push(h('div', { key: 'claimerr', className: 'ec-note ec-group-claim-error', role: 'alert' }, String(claimError)))
        } else {
          kids.push(h('div', { key: 'claiming', className: 'ec-note' }, h(Spinner, { small: true }), ' ' + t('groupClaimingCode')))
        }
      } else if (status === 'needs_user') {
        kids.push(h('div', { key: 'needs', className: 'ec-group-needs' },
          h('div', null, t('groupNeedsUserText') + (member.waitReason ? ' · ' + String(member.waitReason) : '')),
          h('button', {
            type: 'button', className: 'ec-btn ec-group-open-hub ec-group-open-dm', disabled: !canOpenDm && !props.hubSessionId,
            onClick: openDm,
          }, canOpenDm ? t('groupOpenInDmApproval') : t('groupOpenInHub'))))
      } else if (status === 'needs_handoff') {
        // v5 amber "waiting for Gemini App" card. Everything here is user-driven:
        // copying is a click action, opening the public Gemini App page is a
        // click action, importing is a click action; nothing runs automatically
        // and no browser content/cookie/credential is ever read.
        const promptId = 'ec-handoff-prompt-' + String(runId || 'run') + '-' + String(memberId || 'member')
        const weeklyReset = handoffQuota && handoffQuota.weeklyResetAt ? fmtTime(handoffQuota.weeklyResetAt) : ''
        const fiveReset = handoffQuota && handoffQuota.fiveHourResetAt ? fmtTime(handoffQuota.fiveHourResetAt) : ''
        const resetText = (weeklyReset || fiveReset) ? t('groupHandoffResetLine', { weekly: weeklyReset || '—', five: fiveReset || '—' }) : ''
        const lastErr = handoff && handoff.lastError && typeof handoff.lastError.message === 'string' && handoff.lastError.message ? handoff.lastError.message : ''
        kids.push(h('div', { key: 'handoff', className: 'ec-handoff-card', role: 'group', 'aria-label': t('groupHandoffTitle'), 'data-handoff-card': '1' },
          h('div', { className: 'ec-handoff-head' },
            h('span', { className: 'ec-handoff-dot', 'aria-hidden': true }),
            h('span', { className: 'ec-handoff-title' }, t('groupHandoffTitle')),
            h('span', { className: 'ec-group-tag ec-group-tag--waiting' }, t('groupStatusNeedsHandoff'))),
          h('div', { className: 'ec-note ec-handoff-explain' }, t('groupHandoffExplain')),
          h('div', { className: 'ec-handoff-meta' },
            h('span', null, t('groupHandoffReason')),
            resetText ? h('span', null, resetText) : null),
          h('div', { className: 'ec-handoff-actions' },
            h('button', { type: 'button', className: 'ec-btn ec-btn--primary ec-handoff-copy-open', disabled: !handoffPrompt, onClick: function () { doHandoffCopy(true) } }, t('groupHandoffCopyAndOpen')),
            h('button', { type: 'button', className: 'ec-btn ec-handoff-copy', disabled: !handoffPrompt, onClick: function () { doHandoffCopy(false) } }, hCopyState === 'copied' ? t('copied') : t('groupHandoffCopyPrompt')),
            h('button', { type: 'button', className: 'ec-btn ec-handoff-open', onClick: doHandoffOpen }, t('groupHandoffOpenApp')),
            h('button', { type: 'button', className: 'ec-link ec-handoff-toggle', 'aria-expanded': hPromptOpen ? 'true' : 'false', 'aria-controls': promptId, onClick: function () { setHPromptOpen(!hPromptOpen) } }, t(hPromptOpen ? 'groupHandoffHidePrompt' : 'groupHandoffShowPrompt'))),
          hPromptOpen ? h('div', { className: 'ec-handoff-prompt-wrap', id: promptId },
            h('div', { className: 'ec-note' }, t('groupHandoffPromptLabel')),
            handoffPrompt
              ? h('pre', { className: 'ec-handoff-prompt', tabIndex: 0, 'aria-label': t('groupHandoffPromptLabel') }, handoffPrompt)
              : h('div', { className: 'ec-note ec-handoff-prompt-empty' }, t('groupHandoffPromptEmpty'))) : null,
          h('div', { className: 'ec-note ec-handoff-app-hint' }, t('groupHandoffAppHint')),
          h('label', { className: 'ec-handoff-paste-label', htmlFor: promptId + '-paste' }, t('groupHandoffPastePlaceholder')),
          h('textarea', {
            id: promptId + '-paste', className: 'ec-textarea ec-handoff-paste', rows: 4, value: hPaste, maxLength: GROUP_HANDOFF_MAX_TEXT_CHARS,
            placeholder: t('groupHandoffPastePlaceholder'), 'aria-label': t('groupHandoffPasteAria'), spellCheck: false, disabled: hBusy === 'import',
            onChange: function (e) { setHPaste(e && e.target ? e.target.value : ''); if (hError) setHError('') },
          }),
          h('div', { className: 'ec-note ec-handoff-paste-count' }, String(hPaste.length) + ' / ' + String(GROUP_HANDOFF_MAX_TEXT_CHARS)),
          h('div', { className: 'ec-handoff-actions' },
            h('button', { type: 'button', className: 'ec-btn ec-btn--primary ec-handoff-import', disabled: !!hBusy || !String(hPaste).trim(), onClick: doHandoffImport }, hBusy === 'import' ? t('groupHandoffImporting') : t('groupHandoffImportBtn')),
            h('button', { type: 'button', className: 'ec-btn ec-handoff-retry', disabled: !!hBusy, onClick: doHandoffRetry }, hBusy === 'retry' ? t('groupHandoffRetrying') : t('groupHandoffRetryBtn')),
            h('button', { type: 'button', className: 'ec-btn ec-handoff-skip', disabled: !!hBusy, onClick: function () { setHConfirmSkip(true); setHError('') } }, t('groupHandoffSkipBtn')),
            h('button', { type: 'button', className: 'ec-btn ec-handoff-cancel', disabled: !!hBusy || props.canceling === true || typeof props.onCancel !== 'function', onClick: function () { if (typeof props.onCancel === 'function') props.onCancel() } }, props.canceling === true ? t('groupCancelling') : t('groupCancelBtn'))),
          hConfirmSkip ? h('div', { className: 'ec-handoff-skip-confirm', role: 'group', 'aria-label': t('groupHandoffSkipConfirmBtn') },
            h('div', { className: 'ec-note' }, t('groupHandoffSkipConfirmText')),
            h('div', { className: 'ec-handoff-actions' },
              h('button', { type: 'button', className: 'ec-btn ec-handoff-skip-confirm-btn', disabled: !!hBusy, onClick: doHandoffSkip }, hBusy === 'skip' ? t('groupHandoffSkipping') : t('groupHandoffSkipConfirmBtn')),
              h('button', { type: 'button', className: 'ec-btn ec-handoff-skip-back', disabled: !!hBusy, onClick: function () { setHConfirmSkip(false); setHError('') } }, t('groupHandoffSkipCancel')))) : null,
          hNotice ? h('div', { className: 'ec-handoff-notice', role: 'status' }, hNotice) : null,
          hError ? h('div', { className: 'ec-error-item ec-handoff-error', role: 'alert' }, hError) : null,
          !hError && lastErr ? h('div', { className: 'ec-error-item ec-handoff-error', role: 'alert' }, t('groupHandoffLastError', { msg: lastErr })) : null))
      } else if (status === 'skipped') {
        kids.push(h('div', { key: 'skipped', className: 'ec-group-cancel-note ec-handoff-skipped-note', role: 'status' }, t('groupHandoffSkippedNote')))
      } else if (status === 'failed' || status === 'timeout') {
        kids.push(h('div', { key: 'failed', className: 'ec-error-item ec-group-member-error', role: 'alert' },
          h('div', { className: 'ec-group-member-error-title' }, t(groupStatusKey(status))),
          h('div', null,
            member.error ? String(member.error) : t(status === 'timeout' ? 'groupMemberTimeoutFallback' : 'groupMemberFailedFallback'),
            canOpenDm && errMentionsDm ? h('button', { type: 'button', className: 'ec-link ec-group-open-dm', onClick: openDm }, t('groupOpenMemberDmView')) : null)))
      } else if (status === 'cancelled') {
        kids.push(h('div', { key: 'cancelled', className: 'ec-group-cancel-note' },
          t('groupStatusCancelled') + (member.error ? ' · ' + String(member.error) : ''),
          canOpenDm && errMentionsDm ? h('button', { type: 'button', className: 'ec-link ec-group-open-dm', onClick: openDm }, t('groupOpenMemberDmView')) : null))
      } else if (status === 'done') {
        if (!props.hasMessage && member.text) kids.push(h(CollapsibleText, { key: 'done-text', t: t, text: String(member.text), className: 'ec-group-msg-text' }))
        else if (!props.hasMessage) kids.push(h('div', { key: 'done-note', className: 'ec-note' }, t('groupDoneInMessages')))
        else kids.push(h('div', { key: 'done-note', className: 'ec-note' }, t('groupDoneInMessages')))
      } else {
        kids.push(h('div', { key: 'unknown', className: 'ec-note' }, t('groupStatusUnknown') + (member.error ? ' · ' + String(member.error) : '')))
      }
      return h('div', {
        className: 'ec-group-member-run' + (props.highlight === true ? ' ec-group-member-highlight' : ''),
        'data-member-id': memberId,
        'data-remote-request-id': typeof member.remoteRequestId === 'string' && member.remoteRequestId ? member.remoteRequestId : undefined,
      }, kids)
    }

    function GroupRunCard(props) {
      const t = props.t
      const group = props.group || {}
      const run = props.run
      if (!run || !run.id) return null
      const messages = Array.isArray(props.messages) ? props.messages : []
      const members = Array.isArray(run.members) ? run.members : []
      const calledCount = Array.isArray(run.called) ? run.called.length : members.length
      const modelList = groupModelMembers(group)
      const allowed = members.filter(function (m) {
        if (!m) return false
        const meta = modelList.find(function (x) { return x && x.id === m.memberId })
        return !!meta || m.memberId === 'deepseek' || m.memberId === 'gemini' || m.memberId === 'codex'
      })
      const reasons = groupRouteReasonArray(run.routeReason)
      const routeText = reasons.length ? reasons.join('；') : ''
      const synth = run.synthesis && run.synthesis.status && run.synthesis.status !== 'none' ? run.synthesis : null
      const configuredSynthMember = !synth && Array.isArray(group.members) ? group.members.find(function (m) { return m && m.id === (group.synthesisExecutor || 'gemini') }) : null
      const configuredSynthProvider = synth ? groupSynthesisExecutorOf(synth) : (configuredSynthMember ? configuredSynthMember.provider : (group.synthesisExecutor === 'deepseek' ? 'deepseek' : 'gemini'))
      const synthLabel = synth && typeof synth.roleName === 'string' && synth.roleName
        ? synth.roleName
        : (configuredSynthMember && configuredSynthMember.displayName ? configuredSynthMember.displayName + '·整合' : groupSynthesisRoleName(configuredSynthProvider))
      const synthAvatarKind = configuredSynthProvider === 'gemini' ? 'gemini' : (configuredSynthProvider === 'codex' ? 'codex' : 'deepseek')
      const effortPlan = groupEffortPlanForRun(run) || groupEffortPlanForRun(Array.isArray(group.runs) ? group.runs.find(function (r) { return r && r.id === run.id }) : null)
      const synthEffortValue = synth ? groupEffortSynthesisValue(synth, effortPlan) : ''
      const synthEffortBadge = synthEffortValue ? groupEffortSynthesisBadgeText(t, synthEffortValue) : ''
      const synthEffortWarned = !!(synth && (synth.effortApplied === false || (typeof synth.effortWarning === 'string' && synth.effortWarning.trim().length > 0)))
      const synthEffortWarnTitle = synth ? groupEffortWarningTitle(synth.effortWarning) : ''
      const hasSynthMessage = groupRunHasSynthesisMessage(messages, run.id)
      const integPair = useState(false)
      const integrating = integPair[0]
      const setIntegrating = integPair[1]
      const integErrPair = useState('')
      const integErr = integErrPair[0]
      const setIntegErr = integErrPair[1]
      const doneMemberCount = allowed.filter(function (m) { return m && m.status === 'done' && typeof m.text === 'string' && m.text.trim() }).length
      const synthFinished = hasSynthMessage || !!(synth && synth.status === 'done')
      const synthRunning = !!(synth && synth.status === 'running')
      const canIntegrate = !synthFinished && !synthRunning && doneMemberCount >= 2 && (run.status === 'done' || run.status === 'partial') && typeof props.onIntegrate === 'function'
      const doIntegrate = function () {
        if (integrating || typeof props.onIntegrate !== 'function') return
        setIntegrating(true)
        setIntegErr('')
        Promise.resolve().then(function () { return props.onIntegrate({ group_id: group.id, run_id: run.id }) }).then(function () {
          setIntegrating(false)
          if (typeof props.onReload === 'function') props.onReload()
        }, function (err) {
          setIntegrating(false)
          setIntegErr(remoteErrorText(t, err, 'groupIntegrateFailed'))
        })
      }
      const memPair = useState(false)
      const memOpen = memPair[0]
      const setMemOpen = memPair[1]
      const tracePair = useState(false)
      const traceOpen = tracePair[0]
      const setTraceOpen = tracePair[1]
      const rawTraces = run.contextTraces && typeof run.contextTraces === 'object' ? run.contextTraces : null
      const traceRows = rawTraces ? allowed.map(function (m) {
        const trace = rawTraces[m.memberId]
        if (!trace || typeof trace !== 'object') return null
        const meta = modelList.find(function (x) { return x && x.id === m.memberId }) || null
        return { memberId: m.memberId, name: (meta && meta.displayName) || (m.displayName || m.memberId), trace: trace }
      }).filter(Boolean) : []
      const ids = Array.isArray(run.injectedMemoryIds) ? run.injectedMemoryIds : []
      const loadedMemories = Array.isArray(props.memories) ? props.memories.filter(function (m) { return m && groupMemoryScopeAllowed(m, group.id) }) : []
      const matched = loadedMemories.filter(function (m) { return ids.indexOf(m.id) !== -1 })
      return h('div', {
        className: 'ec-group-run-card' + (props.terminal ? ' ec-group-run-card--terminal' : '') + (props.highlight === true ? ' ec-group-highlight' : ''),
        'data-run-id': run.id,
      },
        h('div', { className: 'ec-group-run-head' },
          h(GroupRunPill, { t: t, status: run.status || 'queued', reason: routeText || undefined }),
          h('span', { className: 'ec-group-run-title' }, t(props.terminal ? 'groupLastRunTitle' : 'groupCurrentRunTitle')),
          h('span', { className: 'ec-pill ec-pill--idle' }, h('span', null, t(groupCallModeKey(run.callMode)))),
          h('button', { type: 'button', className: 'ec-link ec-group-run-refresh', onClick: function () { if (typeof props.onReload === 'function') props.onReload() } }, t('refresh')),
          !props.terminal && typeof props.onCancel === 'function' ? h('button', {
            type: 'button', className: 'ec-link ec-group-run-cancel', disabled: props.canceling === true,
            onClick: function () { props.onCancel(run.id) },
          }, props.canceling === true ? t('groupCancelling') : t('groupRunCancelBtn')) : null),
        routeText ? h('div', { className: 'ec-group-route-reason' }, t('groupRouteReasonLabel') + '：' + routeText) : null,
        effortPlan ? h('div', { className: 'ec-group-effort-summary' },
          h('span', { className: 'ec-group-tag ec-group-effort-tag' }, groupEffortPlanText(t, effortPlan, run.members && run.members.length ? run.members.map(function (m) {
            return Object.assign({}, (group.members || []).find(function (g) { return g.id === m.memberId }), m, { enabled: true })
          }) : group.members)),
          effortPlan.autoEffort !== false && Array.isArray(effortPlan.reasons) && effortPlan.reasons.length
            ? h('div', { className: 'ec-group-effort-reasons' }, t('groupEffortReasonsLine', { text: effortPlan.reasons.join('；') })) : null) : null,
        allowed.length ? h('div', { className: 'ec-group-run-members' }, allowed.map(function (m) {
          const meta = modelList.find(function (x) { return x && x.id === m.memberId }) || null
          const key = 'm-' + m.memberId
          const hasMsg = groupRunHasMemberMessage(messages, run.id, m)
          return h(GroupMemberRunCard, { key: key, t: t, groupId: group.id, run: run, member: m, meta: meta, effortPlan: effortPlan, hubSessionId: group.anchorSessionId || group.hubSessionId, hasMessage: hasMsg, codes: props.codes, claimErrors: props.claimErrors, now: props.now, onOpenHub: props.onOpenHub, onOpenMemberDm: props.onOpenMemberDm, onReload: props.onReload, onHandoffImport: props.onHandoffImport, onHandoffSkip: props.onHandoffSkip, onHandoffRetry: props.onHandoffRetry, onCancel: props.onCancel, canceling: props.canceling, highlight: !!(props.highlight === true && ((props.highlightMemberId && props.highlightMemberId === m.memberId) || (props.highlightRemoteRequestId && props.highlightRemoteRequestId === m.remoteRequestId))) })
        })) : null,
        synth ? h('div', { className: 'ec-group-synth' },
          h('div', { className: 'ec-group-synth-head' },
            h(Avatar, { kind: synthAvatarKind, size: 22, alt: synthLabel }),
            h('span', { className: 'ec-group-synth-name' }, synthLabel),
            synthEffortBadge ? h('span', { className: 'ec-group-tag ec-group-effort-tag' }, synthEffortBadge) : null,
            h(GroupRunPill, { t: t, status: synth.status })),
          synthEffortWarned ? h('div', { className: 'ec-note ec-group-effort-warning', role: 'status', title: synthEffortWarnTitle || undefined }, t('groupEffortWarningShort')) : null,
          synth.status === 'done'
            ? (hasSynthMessage ? h('div', { className: 'ec-note' }, t('groupDoneInMessages')) : (synth.text ? h(CollapsibleText, { t: t, text: String(synth.text), className: 'ec-group-msg-text' }) : null))
            : synth.status === 'failed' ? h('div', { className: 'ec-error-item', role: 'alert' }, synth.error ? String(synth.error) : t('groupSynthesisFailedFallback'))
              : synth.status === 'cancelled' ? h('div', { className: 'ec-group-cancel-note' }, synth.error ? String(synth.error) : t('groupSynthesisCancelledFallback'))
                : h('div', { className: 'ec-note' }, synth.status === 'queued' ? t('groupStatusQueued') : t('groupStatusRunning'))) : null,
        // v5: while the handoff is unresolved the synthesis card states that it is
        // waiting — no fake "generating" spinner.
        !synth && run.status === 'waiting_handoff' ? h('div', { className: 'ec-group-synth ec-group-synth--waiting', role: 'status' },
          h('div', { className: 'ec-group-synth-head' },
            h(Avatar, { kind: synthAvatarKind, size: 22, alt: synthLabel }),
            h('span', { className: 'ec-group-synth-name' }, synthLabel),
            h('span', { className: 'ec-group-tag ec-group-tag--waiting' }, t('groupStatusWaitingHandoff'))),
          h('div', { className: 'ec-note' }, t(calledCount >= 2 ? 'groupHandoffWaitSynthesisMulti' : 'groupHandoffWaitSynthesisSingle'))) : null,
        // Slim default: synthesis is OFF; an explicit one-click integration is
        // offered only for finished runs with at least two successful members.
        canIntegrate ? h('div', { className: 'ec-group-integrate-row' },
          h('button', {
            type: 'button', className: 'ec-btn ec-group-integrate-btn', disabled: integrating,
            title: t('groupIntegrateHint'), 'aria-busy': integrating ? 'true' : undefined, onClick: doIntegrate,
          }, integrating ? t('groupIntegrateRunning') : t('groupIntegrateBtn')),
          integErr ? h('span', { className: 'ec-group-integrate-error', role: 'alert' }, integErr) : null) : null,
        traceRows.length ? h('div', { className: 'ec-group-context-trace' },
          h('button', {
            type: 'button', className: 'ec-link ec-group-context-btn', 'aria-expanded': traceOpen ? 'true' : 'false',
            onClick: function () { setTraceOpen(!traceOpen) },
          }, t('groupContextTraceBtn') + (traceOpen ? ' ▾' : ' ▸')),
          traceOpen ? h('div', { className: 'ec-group-context-list' },
            traceRows.map(function (row) {
              const tr = row.trace
              const mem = tr.memory && typeof tr.memory === 'object' ? tr.memory : {}
              const recent = tr.recent && typeof tr.recent === 'object' ? tr.recent : {}
              const hot = recent.hot && typeof recent.hot === 'object' ? recent.hot : {}
              const cards = recent.cards && typeof recent.cards === 'object' ? recent.cards : {}
              const expanded = Array.isArray(recent.expanded) ? recent.expanded : []
              const snaps = Array.isArray(mem.snapshots) ? mem.snapshots : []
              const omitted = (Number(hot.omittedCount) || 0) + (Number(cards.omittedCount) || 0)
              return h('div', { key: 'trace-' + row.memberId, className: 'ec-group-context-member', 'data-member-id': row.memberId },
                h('div', { className: 'ec-group-context-head' },
                  h('strong', null, row.name),
                  h('span', { className: 'ec-note' }, t('groupContextTraceSummary', { memory: snaps.length, cards: (Array.isArray(cards.turnIds) ? cards.turnIds.length : 0), expand: expanded.length }))),
                h('div', { className: 'ec-note' }, t('groupContextTraceHot', { hot: (Array.isArray(hot.messageIds) ? hot.messageIds.length : 0), trunc: (Array.isArray(hot.truncatedMessageIds) ? hot.truncatedMessageIds.length : 0) }) + (omitted ? ' · ' + t('groupContextTraceOmitted', { n: omitted }) : '')),
                h('div', { className: 'ec-note' }, t('groupContextTraceProfile', { confirmed: (tr.profile && Number(tr.profile.confirmed)) || 0 })),
                h('div', { className: 'ec-note' }, t('groupContextTraceMemoryTitle')),
                snaps.length ? h('div', { className: 'ec-group-context-mem' }, snaps.map(function (sm) {
                  return h('div', { key: 'sm-' + row.memberId + '-' + sm.id, className: 'ec-group-injected-item' },
                    h('span', { className: 'ec-group-tag' }, t('groupMemoryScopeLabel', { scope: sm.scope === 'global' ? t('groupMemoryGlobal') : t('groupMemoryThisGroup') })),
                    h('span', { className: 'ec-group-injected-title' }, sm.title || ''))
                })) : h('div', { className: 'ec-note' }, t('groupContextTraceMemoryNone')))
            })) : null) : null,
        !traceRows.length && ids.length ? h('div', { className: 'ec-group-injected' },
          h('button', {
            type: 'button', className: 'ec-link ec-group-injected-btn', 'aria-expanded': memOpen,
            onClick: function () { const next = !memOpen; setMemOpen(next); if (next && typeof props.onLoadMemories === 'function') props.onLoadMemories() },
          }, t('groupInjectedMemoriesBtn', { n: ids.length }) + (memOpen ? ' ▾' : ' ▸')),
          memOpen ? h('div', { className: 'ec-group-injected-list' },
            props.memoriesLoading ? h('div', { className: 'ec-note' }, t('groupMemoriesLoading')) : null,
            props.memoriesError ? h('div', { className: 'ec-error-item', role: 'alert' }, String(props.memoriesError)) : null,
            !props.memoriesLoading && !props.memoriesError && matched.length === 0 ? h('div', { className: 'ec-note' }, t('groupInjectedMemoriesNone')) : null,
            matched.map(function (m) {
              return h('div', { key: 'im-' + m.id, className: 'ec-group-injected-item' },
                h('span', { className: 'ec-group-tag' }, t('groupMemoryScopeLabel', { scope: m.scope === 'global' ? t('groupMemoryGlobal') : t('groupMemoryThisGroup') })),
                h('span', { className: 'ec-group-injected-title' }, m.title || ''))
            })) : null) : null)
    }

    // v17 Phase A: local turn cards (zero model calls). Cards are derived from
    // completed runs and hold only short extracts + message-id references;
    // "展开原文" reads the full original from the already loaded messages and
    // "带入原文" adds that message to the next message's explicit citations.
    function GroupTurnCards(props) {
      const t = props.t
      const turns = Array.isArray(props.turns) ? props.turns : []
      const messages = Array.isArray(props.messages) ? props.messages : []
      const citedIds = Array.isArray(props.citedIds) ? props.citedIds : []
      const pair = useState(false)
      const open = pair[0]
      const setOpen = pair[1]
      const expandedPair = useState('')
      const expandedId = expandedPair[0]
      const setExpandedId = expandedPair[1]
      if (!turns.length) return null
      const msgById = new Map()
      messages.forEach(function (m) { if (m && m.id) msgById.set(m.id, m) })
      const shown = turns.slice(-8).reverse()
      const tap = function (id) { setExpandedId(expandedId === id ? '' : id) }
      return h('div', { className: 'ec-group-turn-cards' },
        h('button', {
          type: 'button', className: 'ec-link ec-group-turn-cards-toggle', 'aria-expanded': open ? 'true' : 'false',
          onClick: function () { setOpen(!open) },
        }, (open ? t('groupTurnCardsHide') : t('groupTurnCardsToggle', { n: turns.length })) + (open ? ' ▾' : ' ▸')),
        open ? h('div', { className: 'ec-group-turn-cards-list' }, shown.map(function (card) {
          if (!card || !card.turnId) return null
          const rows = []
          const addRow = function (key, label, status, summary, messageId) {
            const rowKey = card.turnId + ':' + key
            const entry = messageId ? msgById.get(messageId) : null
            const full = entry && typeof entry.text === 'string' ? entry.text : ''
            const isOpen = expandedId === rowKey
            const cited = !!messageId && citedIds.indexOf(messageId) !== -1
            rows.push(h('div', { key: rowKey, className: 'ec-group-turn-row', 'data-member-id': key },
              h('div', { className: 'ec-group-turn-row-head' },
                h('span', { className: 'ec-group-turn-row-name' }, label + '（' + (status || '') + '）'),
                h('span', { className: 'ec-group-turn-row-summary' }, summary || t('groupTurnNoText')),
                messageId ? h('button', { type: 'button', className: 'ec-link ec-group-turn-expand', 'aria-expanded': isOpen ? 'true' : 'false', onClick: function () { tap(rowKey) } }, isOpen ? t('groupTurnCollapse') : t('groupTurnExpand')) : null,
                messageId && typeof props.onCite === 'function' ? h('button', {
                  type: 'button', className: 'ec-link ec-group-turn-cite' + (cited ? ' ec-group-turn-cite--active' : ''), 'aria-pressed': cited ? 'true' : 'false',
                  onClick: function () { props.onCite({ id: messageId, displayName: label, excerpt: summary || '' }) },
                }, cited ? t('groupCitedAction') : t('groupCiteAction')) : null),
              isOpen ? h('div', { className: 'ec-group-turn-original' }, full || t('groupTurnOriginalMissing')) : null)
            )
          }
          ;(Array.isArray(card.members) ? card.members : []).forEach(function (m) {
            if (!m) return
            addRow(m.memberId || 'member', m.displayName || m.memberId || '成员', m.status, m.localSummary, m.messageId)
          })
          if (card.synthesisRef && (card.synthesisRef.localSummary || card.synthesisRef.messageId)) {
            const s = card.synthesisRef
            addRow('synthesis', s.roleName || s.displayName || '整合', s.status || 'done', s.localSummary, s.messageId)
          }
          return h('div', { key: 'turn-' + card.turnId, className: 'ec-group-turn-card', 'data-turn-id': card.turnId },
            h('div', { className: 'ec-group-turn-head' },
              h('span', { className: 'ec-group-turn-id' }, t('groupTurnCardTitle', { id: card.turnId })),
              h('span', { className: 'ec-pill ec-pill--idle' }, card.status || '')),
            h('div', { className: 'ec-group-turn-user' }, h('span', { className: 'ec-note' }, t('groupTurnUserLabel')), card.userModelTextExcerpt || t('groupTurnNoText')),
            rows)
        })) : null)
    }

    function GroupMessageActions(props) {
      const t = props.t
      const pair = useState('')
      const copyState = pair[0]
      const setCopyState = pair[1]
      const doCopy = function () {
        Promise.resolve(copyText(String(props.text || ''))).then(function () {
          setCopyState('copied')
          if (typeof props.onReload === 'function') props.onReload()
        }, function () { setCopyState('failed') })
      }
      return h('div', { className: 'ec-group-msg-actions' },
        h('button', { type: 'button', className: 'ec-link ec-group-msg-action', onClick: doCopy }, copyState === 'copied' ? t('copied') : t('copy')),
        copyState === 'failed' ? h('span', { className: 'ec-note', role: 'alert' }, t('groupCopyFailed')) : null,
        typeof props.onCite === 'function' ? h('button', {
          type: 'button', className: 'ec-link ec-group-msg-action ec-group-cite-action' + (props.cited ? ' ec-group-cite-action--active' : ''),
          'aria-pressed': props.cited ? 'true' : 'false', onClick: function () { props.onCite() },
        }, props.cited ? t('groupCitedAction') : t('groupCiteAction')) : null,
        h('button', { type: 'button', className: 'ec-link ec-group-msg-action', onClick: function () { if (typeof props.onRemember === 'function') props.onRemember() } }, t('groupRemember')))
    }

    function groupHandoffTarget(group, handoff) {
      if (!handoff || typeof handoff !== 'object' || Array.isArray(handoff)) return null
      const to = typeof handoff.to === 'string' ? handoff.to.trim() : ''
      const task = typeof handoff.task === 'string' ? handoff.task.trim() : ''
      if (!to || !task || task.length > 300) return null
      const report = typeof handoff.report === 'string' && handoff.report.trim() ? handoff.report.trim() : ''
      if (report.length > 260) return null
      const members = group && Array.isArray(group.members) ? group.members : []
      const target = members.find(function (m) { return m && m.id === to && m.enabled !== false }) || null
      if (!target) return null
      const effort = groupNormalizeEffortChoice(handoff.effort)
      return { target: target, to: to, task: task, report: report, effort: effort }
    }

    function groupHandoffInstruction(handoff) {
      const task = String(handoff && handoff.task ? handoff.task : '').trim()
      const report = String(handoff && handoff.report ? handoff.report : '').trim()
      return '请接手：' + task + (report ? '（参考报告：' + report + '）' : '')
    }

    function GroupHandoffCard(props) {
      const t = props.t
      const info = props.info
      const busyPair = useState(false)
      const busy = busyPair[0]
      const setBusy = busyPair[1]
      const errPair = useState('')
      const error = errPair[0]
      const setError = errPair[1]
      if (!info) return null
      const name = info.target.displayName || info.to
      const card = props.card || {}
      const countdown = card.state === 'countdown'
      const checking = card.state === 'checking_quota'
      const dispatched = card.state === 'dispatched'
      const canCancel = countdown || checking || props.queued
      const running = props.running === true && !canCancel && !dispatched
      const remaining = Math.max(0, Math.ceil((card.dueAt - (props.now || Date.now())) / 1000))
      const status = countdown && remaining ? t('groupRelayCountdown', Object.assign({}, card, { n: remaining }))
        : checking || countdown ? t('groupRelayChecking')
        : props.queued ? t('groupRelayQueue')
        : dispatched ? t(card.auto ? 'groupRelaySent' : 'groupRelayManual')
        : card.state === 'cancelled' ? t('groupRelayCancelled')
        : card.reason ? t({
          disabled: 'groupRelayDisabled', single: 'groupRelaySingle', obsolete: 'groupRelayObsolete', limit: 'groupRelayLimit', visited: 'groupRelayVisited',
          intranet: 'groupRelayIntranet', restart: 'groupRelayRestart', unknown: 'groupRelayUnknown', exhausted: 'groupRelayExhausted',
          target: 'groupRelayTarget',
        }[card.reason] || 'groupRelayFailed', card) : ''
      const doSend = function () {
        if (busy || running) return
        setBusy(true); setError('')
        Promise.resolve().then(function () { return props.onHandoffSend(props.sourceMessageId, countdown) }).then(function () {
          setBusy(false)
        }, function () {
          setBusy(false); setError(t('groupHandoffFailed'))
        })
      }
      return h('div', { className: 'ec-group-handoff-card', 'data-handoff-to': info.to },
        h('div', { className: 'ec-group-handoff-head' },
          h('span', { className: 'ec-group-handoff-badge' }, t('groupHandoffBadge')),
          info.effort ? h('span', { className: 'ec-group-handoff-effort' }, t(info.effort === 'high' ? 'groupHandoffEffortHigh' : 'groupHandoffEffortNormal')) : null,
          h('span', { className: 'ec-group-handoff-task' }, t('groupHandoffSuggestion', { name: name, task: info.task }))),
        info.report ? h('div', { className: 'ec-group-handoff-report' }, t('groupHandoffReport', { path: info.report })) : null,
        status ? h('div', { className: 'ec-group-handoff-hint', role: 'status' }, status) : null,
        h('div', { className: 'ec-group-handoff-actions' },
          canCancel ? h('button', { type: 'button', className: 'ec-btn', onClick: function () {
            Promise.resolve().then(function () { return props.onHandoffCancel(props.sourceMessageId) })
              .catch(function () { setError(t('groupHandoffFailed')) })
          } }, t('cancel')) : null,
          checking || dispatched ? null : h('button', {
            type: 'button', className: 'ec-btn ec-btn--primary ec-group-handoff-go',
            disabled: busy || running, title: running ? t('groupHandoffRunningHint') : undefined,
            onClick: doSend,
          }, busy ? t('groupHandoffSending') : countdown ? t('groupRelayNow') : t('groupHandoffGo', { name: name })),
          canCancel || dispatched ? null : h('button', {
            type: 'button', className: 'ec-btn ec-group-handoff-fill',
            disabled: busy, onClick: function () { if (typeof props.onHandoffFill === 'function') props.onHandoffFill(info, name) },
          }, t('groupHandoffFill'))),
        running ? h('div', { className: 'ec-group-handoff-hint' }, t('groupHandoffRunningHint')) : null,
        error && !dispatched && card.state !== 'cancelled' ? h('div', { className: 'ec-group-handoff-error', role: 'alert' }, error) : null)
    }

    function GroupMessageItem(props) {
      const t = props.t
      const msg = props.msg || {}
      const role = msg.role === 'user' ? 'user' : msg.role === 'system' ? 'system' : 'member'
      const text = typeof msg.text === 'string' ? msg.text : ''
      const cleanupPair = useState(false)
      const cleanupOpen = cleanupPair[0]
      const setCleanupOpen = cleanupPair[1]
      if (role === 'system') {
        const report = msg.meta?.externalReport
        if (report) return h('div', { className: 'ec-web-box' },
          h('small', null, t('webReport')), h('strong', null, report.title),
          h('span', null, text.split('\n').slice(1, -1).join('\n')),
          h('button', { type: 'button', className: 'ec-link', onClick: () => copyText(report.relPath).catch(() => {}) }, report.relPath))
        const rec = msg.handoffRecord
        return h('div', { className: 'ec-group-sys' }, h('span', null, rec ? t(rec.auto ? 'groupRelayRecord' : 'groupRelayConfirm', rec) : text))
      }
      if (role === 'user') {
        const cleanup = msg.cleanup && msg.cleanup.changed === true && typeof msg.modelText === 'string' && msg.modelText !== text ? msg.cleanup : null
        return h('div', { className: 'ec-user-row ec-group-user-row' },
          h('div', { className: 'ec-group-user-col' },
            h('div', { className: 'ec-user-bubble ec-group-user-bubble' }, h(CollapsibleText, { t: t, text: text, className: 'ec-group-msg-text', mentionMembers: (props.group && Array.isArray(props.group.members)) ? props.group.members : [] })),
            cleanup ? h('div', { className: 'ec-group-cleanup' },
              h('button', {
                type: 'button', className: 'ec-link ec-group-cleanup-badge', 'aria-expanded': cleanupOpen ? 'true' : 'false',
                onClick: function () { setCleanupOpen(!cleanupOpen) },
              }, cleanupOpen ? t('groupVoiceCleanupHide') : t('groupVoiceCleanupBadge', { n: Number(cleanup.removedChars) || 0 })),
              cleanupOpen ? h('div', { className: 'ec-group-cleanup-diff' },
                h('div', { className: 'ec-note' }, t('groupVoiceCleanupSent')),
                h('div', { className: 'ec-group-cleanup-sent' }, msg.modelText)) : null) : null,
            h(GroupMessageActions, {
              t: t, text: text, onRemember: function () { if (typeof props.onRemember === 'function') props.onRemember(msg) }, onReload: props.onReload,
              cited: props.cited === true,
              onCite: typeof props.onCite === 'function' ? function () { props.onCite(msg) } : undefined,
            })))
      }
      const memberMeta = (props.group && Array.isArray(props.group.members) ? props.group.members : []).find(function (m) { return m && m.id === msg.memberId })
      const displayName = msg.displayName || (memberMeta && memberMeta.displayName) || (msg.memberId === 'gemini' ? 'Gemini' : 'DeepSeek')
      const roleName = msg.roleName || (memberMeta && memberMeta.roleName) || ''
      const isSynth = isGroupSynthesisRoleName(msg.roleName)
      const isGeminiApp = msg.channel === 'gemini-app'
      const kind = memberMeta ? groupMemberAvatarKind(memberMeta) : (msg.memberId === 'gemini' ? 'gemini' : 'deepseek')
      let msgRun = null
      const groupRuns = props.group && Array.isArray(props.group.runs) ? props.group.runs : []
      if (msg.runId) {
        msgRun = groupRuns.find(function (r) { return r && r.id === msg.runId }) || null
        if (!msgRun && props.group) {
          const actList = groupActiveRunsOf(props.group)
          msgRun = actList.find(function (r) { return r && r.id === msg.runId }) || null
        }
      }
      const msgEffortPlan = groupEffortPlanForRun(msgRun) || groupEffortPlanForRun(groupRuns.find(function (r) { return r && r.id === msg.runId }))
      // v22: surface the backend's automatic-routing reason on the message
      // header (e.g. "自动路由：DeepSeek 峰期 + ChatGPT 5h 剩 98% → ChatGPT").
      const msgRouteText = msgRun ? groupRouteReasonArray(msgRun.routeReason).join('；') : ''
      let effortBadge = ''
      let effortWarned = false
      let effortWarnTitle = ''
      if (msgEffortPlan) {
        if (isSynth) {
          const synthObj = msgRun && msgRun.synthesis ? msgRun.synthesis : null
          effortBadge = groupEffortSynthesisBadgeText(t, groupEffortSynthesisValue(synthObj, msgEffortPlan))
          if (synthObj && (synthObj.effortApplied === false || (typeof synthObj.effortWarning === 'string' && synthObj.effortWarning.trim().length > 0))) {
            effortWarned = true
            effortWarnTitle = groupEffortWarningTitle(synthObj.effortWarning)
          }
        } else {
          const runMembers = Array.isArray(msgRun.members) ? msgRun.members : []
          const runMember = runMembers.find(function (m) { return m && m.memberId === msg.memberId && (!m.channel || !msg.channel || m.channel === msg.channel) }) || null
          const provMeta = memberMeta || { id: msg.memberId, provider: msg.memberId === 'gemini' ? 'gemini' : 'deepseek', displayName: displayName }
          const effVal = groupEffortForMember({ memberId: msg.memberId, channel: msg.channel, effort: runMember ? runMember.effort : undefined }, provMeta, msgEffortPlan)
          effortBadge = groupEffortMemberBadgeText(t, displayName, msg.channel, effVal)
          if (runMember && (runMember.effortApplied === false || (typeof runMember.effortWarning === 'string' && runMember.effortWarning.trim().length > 0))) {
            effortWarned = true
            effortWarnTitle = groupEffortWarningTitle(runMember.effortWarning)
          }
        }
      }
      return h('div', { className: 'ec-assistant ec-group-assistant', 'data-channel': typeof msg.channel === 'string' ? msg.channel : undefined },
        h('span', { className: 'ec-assistant-av' }, h(Avatar, { kind: kind, size: 28, alt: displayName })),
        h('div', { className: 'ec-assistant-body ec-group-msg-col' },
          h('div', { className: 'ec-group-msg-head' },
            // v5 manual import: the source badge IS the name ("Gemini · 经 Gemini App（手动）"),
            // so the header never reads as an ordinary Antigravity reply.
            h('span', { className: 'ec-group-msg-name' + (isGeminiApp ? ' ec-group-msg-name--gemini-app' : '') }, isGeminiApp ? t('groupChannelGeminiApp') : displayName),
            isSynth ? h('span', { className: 'ec-group-tag ec-group-tag--integration' }, roleName || t('groupIntegrationTag')) : null,
            roleName ? h('span', { className: 'ec-group-role' }, roleName) : null,
            msg.channel === 'intranet' ? h('span', { className: 'ec-group-tag ec-group-tag--intranet' }, t('groupChannelIntranet')) : null,
            effortBadge ? h('span', { className: 'ec-group-tag ec-group-effort-tag' }, effortBadge) : null,
            msgRouteText ? h('span', { className: 'ec-group-msg-route', title: t('groupRouteReasonLabel') + '：' + msgRouteText }, t('groupRouteReasonLabel') + '：' + msgRouteText) : null),
          effortWarned ? h('div', { className: 'ec-note ec-group-effort-warning', role: 'status', title: effortWarnTitle || undefined }, t('groupEffortWarningShort')) : null,
          h('div', { className: 'ec-group-msg-card' }, h(CollapsibleText, { t: t, text: text, className: 'ec-group-msg-text', mentionMembers: (props.group && Array.isArray(props.group.members)) ? props.group.members : [] })),
            h(GroupMessageActions, {
              t: t, text: text, onRemember: function () { if (typeof props.onRemember === 'function') props.onRemember(msg) }, onReload: props.onReload,
              cited: props.cited === true,
              onCite: typeof props.onCite === 'function' ? function () { props.onCite(msg) } : undefined,
            }),
            (function () {
              const hInfo = groupHandoffTarget(props.group, msg.handoff)
              const hRunning = props.busyMemberIds && typeof props.busyMemberIds.has === 'function'
                ? (!!hInfo && props.busyMemberIds.has(hInfo.to))
                : (props.groupRunning === true)
              return h(GroupHandoffCard, {
                t: t,
                info: hInfo,
                sourceMessageId: msg.id, card: msg.autoHandoff, now: props.now,
                queued: !!(msg.autoHandoff && msg.autoHandoff.auto && (props.group.runs || []).some(function (r) {
                  return r.id === msg.autoHandoff.childRunId && r.status === 'queued'
                })),
                onHandoffCancel: props.onHandoffCancel,
                running: hRunning,
                onHandoffSend: props.onHandoffSend,
                onHandoffFill: props.onHandoffFill,
              })
            })()))
    }

    // ---- @ mention autocomplete helpers (GroupComposer) ----
    // Returns { start, end, query } for an "@query" fragment ending at the caret,
    // or null when the caret is not in a mention fragment. Only line start or a
    // separator before "@" counts, so e-mail addresses never trigger.
    function groupMentionAt(text, caret) {
      const s = typeof text === 'string' ? text : ''
      const raw = Number.isFinite(caret) ? caret : s.length
      const pos = Math.max(0, Math.min(raw, s.length))
      const before = s.slice(0, pos)
      const m = /(^|[\s,，。；;、])@([^\s@]{0,20})$/.exec(before)
      if (!m) return null
      const query = m[2]
      return { start: pos - query.length - 1, end: pos, query: query }
    }

    // Candidates for the current mention query: enabled model members first,
    // then everyone, then the DeepSeek intranet channel shortcut.
    function groupMentionCandidates(enabledMembers, query, t) {
      const list = []
      const members = Array.isArray(enabledMembers) ? enabledMembers : []
      let hasDeepSeek = false
      for (let i = 0; i < members.length; i++) {
        const m = members[i]
        if (!m || m.enabled === false) continue
        if (m.provider === 'deepseek') hasDeepSeek = true
        const insert = String(m.displayName || m.id || '')
        if (!insert) continue
        list.push({
          key: 'member-' + String(m.id || insert),
          insert: insert,
          label: insert,
          hint: typeof m.roleName === 'string' ? m.roleName : '',
          // v22: `@gpt` / `@codex` / `@ChatGPT` all match the codex member
          // (mirrors group-store.js memberMentionAliases).
          search: (insert + ' ' + groupMemberMentionAliases(m).join(' ')).toLowerCase(),
        })
      }
      list.push({
        key: 'all',
        insert: 'all',
        label: t ? t('groupMentionAll') : '全员',
        hint: t ? t('groupMentionAllHint') : 'all',
        search: 'all 全员 everyone @all',
      })
      if (hasDeepSeek) {
        list.push({
          key: 'intranet',
          insert: '出差DS',
          label: t ? t('groupMentionIntranet') : '出差 DS（内网）',
          hint: t ? t('groupMentionIntranetHint') : '',
          search: '出差ds 出差 ds 内网ds 内网 ds intranet 出差ds',
        })
      }
      const q = String(query || '').trim().toLowerCase()
      if (!q) return list
      return list.filter(function (item) { return item.search.indexOf(q) !== -1 })
    }

    function GroupComposer(props) {
      const t = props.t
      const group = props.group || null
      const groupId = group && typeof group.id === 'string' ? group.id : ''
      const displayToneMode = (props.toneMode === 'casual' || props.toneMode === 'work') ? props.toneMode : groupToneModeOf(group)
      const draftPair = useState('')
      const draft = draftPair[0]
      const setDraftState = value => { groupDrafts.set(groupId, value); draftPair[1](value) }
      const draftRef = useRef('')
      draftRef.current = draft
      const groupRef = useRef(groupId)
      groupRef.current = groupId
      const manualPair = useState(false)
      const manual = manualPair[0]
      const setManual = manualPair[1]
      const mmPair = useState([])
      const manualMembers = mmPair[0]
      const setManualMembers = mmPair[1]
      const chanPair = useState('local')
      const manualDsChannel = chanPair[0]
      const setManualDsChannel = chanPair[1]
      const sendPair = useState(false)
      const sending = sendPair[0]
      const setSending = sendPair[1]
      const errPair = useState('')
      const error = errPair[0]
      const setError = errPair[1]
      // sendingRef guards the single /send request; opLockRef covers the submit flow.

      const voiceActivePair = useState(false)
      const voiceActive = voiceActivePair[0]
      const setVoiceActive = voiceActivePair[1]
      const rawTextPair = useState(false)
      const useRawText = rawTextPair[0]
      const setUseRawText = rawTextPair[1]
      const taRef = useRef(null)
      const composingRef = useRef(false)
      const sendingRef = useRef(false)
      const opLockRef = useRef(false)
      const seqRef = useRef(0)
      const mentionPair = useState(null)
      const mention = mentionPair[0]
      const setMention = mentionPair[1]
      const updateMentionFrom = function (text, caret) {
        const seg = groupMentionAt(text, caret)
        if (!seg) { setMention(null); return }
        setMention({ start: seg.start, end: seg.end, query: seg.query, index: 0 })
      }
      useEffect(function () {
        seqRef.current += 1
        opLockRef.current = false
        sendingRef.current = false
        draftRef.current = groupDrafts.get(groupId)
        draftPair[1](draftRef.current)
        setMention(null)
        setManual(false)
        setManualMembers([])
        setManualDsChannel('local')
        setSending(false)
        setError('')
        setUseRawText(false)
      }, [groupId])
      useEffect(function () {
        return function () {
          seqRef.current += 1
          opLockRef.current = false
          sendingRef.current = false
        }
      }, [])
      useEffect(function () {
        resizeNativeTextarea(taRef.current, draft)
      }, [draft])
      const fillSeqRef = useRef(0)
      useEffect(function () {
        const fill = props.fillDraft
        if (!fill || typeof fill !== 'object') return
        const seq = typeof fill.seq === 'number' ? fill.seq : 0
        if (!seq || seq === fillSeqRef.current) return
        fillSeqRef.current = seq
        const text = typeof fill.text === 'string' ? fill.text : ''
        draftRef.current = text
        setDraftState(text)
        setMention(null)
        setManual(false)
        setManualMembers([])
        setError('')
        try { if (taRef.current) taRef.current.focus() } catch (e) { /* ignore */ }
      }, [props.fillDraft && props.fillDraft.seq])

      const allModelMembers = groupModelMembers(group)
      const enabledMembers = allModelMembers.filter(function (m) { return m && m.enabled !== false })
      const dsMember = enabledMembers.find(function (m) { return m.provider === 'deepseek' }) || null
      const autoRoute = groupPreviewRoute(group, draft)
      const validManualMembers = manualMembers.filter(function (id) { return enabledMembers.some(function (m) { return m.id === id }) })
      const manualRoute = manual && validManualMembers.length
        ? groupPreviewRoute(group, draft, { members: validManualMembers, deepseekChannel: manualDsChannel })
        : null
      const route = manual ? manualRoute : autoRoute
      const checked = manual ? (manualRoute || { called: [], channels: {} }) : autoRoute
      const calledIds = (manual ? validManualMembers : autoRoute.called) || []
      const effortOverride = manual && validManualMembers.length ? { members: validManualMembers.slice(), deepseekChannel: manualDsChannel } : undefined
      const effortPreview = groupEffortPreview(group, draft, { override: effortOverride, called: calledIds })
      const effortReasonText = effortPreview.autoEffort && effortPreview.reasonDetails.length ? groupEffortReasonSummary(t, effortPreview.reasonDetails) : ''
      const effortSynthesisExpected = effortPreview.autoEffort && !!group && group.synthesis === true && effortPreview.calledCount >= 2
      const overLimit = draft.length > GROUP_MAX_TEXT_CHARS
      let routeErrorText = ''
      if (manual && validManualMembers.length === 0) routeErrorText = t('groupSelectAtLeastOne')
      else if (!manual && autoRoute.error) routeErrorText = t(groupRouteErrorKey(autoRoute.error))
      else if (manual && manualRoute && manualRoute.error) routeErrorText = t(groupRouteErrorKey(manualRoute.error))
      const canSend = !!groupId && !sending && !overLimit && draft.trim().length > 0 && !routeErrorText && calledIds.length > 0
      const autoDsChan = dsMember && autoRoute.channels[dsMember.id] === 'intranet' ? 'intranet' : 'local'
      const mentionItems = mention ? groupMentionCandidates(enabledMembers, mention.query, t) : []
      const mentionActive = mention && mentionItems.length ? Math.min(Math.max(0, mention.index | 0), mentionItems.length - 1) : -1
      const initManualFromAuto = function (removeId) {
        let ids = Array.isArray(autoRoute.called) ? autoRoute.called.slice() : []
        if (removeId) ids = ids.filter(function (id) { return id !== removeId })
        setManual(true)
        setManualMembers(ids)
        setManualDsChannel(autoDsChan)
      }
      const removeChip = function (id) {
        if (!manual) initManualFromAuto(id)
        else setManualMembers(validManualMembers.filter(function (x) { return x !== id }))
      }
      const addMember = function (id) {
        if (!manual) return
        if (!enabledMembers.some(function (m) { return m.id === id })) return
        if (validManualMembers.indexOf(id) === -1) setManualMembers(validManualMembers.concat([id]))
      }
      const toggleDsChannel = function () {
        if (!dsMember) return
        const cur = manual ? manualDsChannel : autoDsChan
        const next = cur === 'intranet' ? 'local' : 'intranet'
        if (!manual) {
          setManual(true)
          setManualMembers(Array.isArray(autoRoute.called) ? autoRoute.called.slice() : [])
        }
        setManualDsChannel(next)
      }
      const restoreAuto = function () {
        setManual(false)
        setManualMembers([])
        setManualDsChannel('local')
        setError('')
      }
      // v17 Phase B: model seat options come from all enabled text-capable
      // members (DeepSeek local/intranet, Gemini, OpenAI-compatible HTTP, ...).
      let groupSeatValue = 'auto'
      if (manual && validManualMembers.length === 1) {
        const only = validManualMembers[0]
        if (dsMember && only === dsMember.id) groupSeatValue = manualDsChannel === 'intranet' ? 'intranet' : 'deepseek'
        else groupSeatValue = only
      } else if (manual && validManualMembers.length > 1) {
        groupSeatValue = 'multi'
      }
      const selectGroupModel = function (value) {
        if (value === 'auto') { restoreAuto(); return }
        if (value === 'deepseek' || value === 'intranet') {
          if (!dsMember) return
          setManual(true)
          setManualMembers([dsMember.id])
          setManualDsChannel(value === 'intranet' ? 'intranet' : 'local')
          setError('')
          return
        }
        const picked = enabledMembers.find(function (m) { return m && m.id === value }) || null
        if (picked) {
          setManual(true)
          setManualMembers([picked.id])
          setManualDsChannel('local')
          setError('')
        }
      }
      const groupVoiceDisabled = !groupId || sending
      const insertGroupVoiceText = function (text) {
        if (typeof text !== 'string' || !text) return
        const base = draftRef.current || ''
        const el = taRef.current
        let start = base.length
        let end = base.length
        try { if (el && Number.isFinite(el.selectionStart) && Number.isFinite(el.selectionEnd)) { start = el.selectionStart; end = el.selectionEnd } } catch (e) { /* use end */ }
        if (start < 0 || start > base.length) start = base.length
        if (end < start || end > base.length) end = start
        const next = base.slice(0, start) + text + base.slice(end)
        draftRef.current = next
        setDraftState(next)
        if (error) setError('')
        try { if (el) { el.focus(); const pos = start + text.length; setTimeout(function () { try { if (el && el.isConnected) el.setSelectionRange(pos, pos) } catch (e) { /* ignore */ } }, 0) } } catch (e) { /* ignore */ }
      }
      const manualOverrideOf = function () {
        if (!manual || validManualMembers.length === 0) return null
        return { members: validManualMembers.slice(), deepseekChannel: manualDsChannel }
      }
      const buildSendPayload = function (text, gid, override) {
        const payload = { group_id: gid, text: text, request_id: groupMakeRequestId() }
        if (override) payload.override = { members: override.members.slice(), deepseekChannel: override.deepseekChannel }
        const cited = Array.isArray(props.citedMessages) ? props.citedMessages.filter(function (x) { return x && typeof x.id === 'string' && x.id }) : []
        if (cited.length) payload.quotedMessageIds = cited.map(function (x) { return x.id })
        if (useRawText) payload.useRawText = true
        return payload
      }
      const doSend = function (payload, text, gid, seq) {
        if (sendingRef.current) return
        sendingRef.current = true
        setSending(true)
        setError('')
        Promise.resolve().then(function () { return props.onSend(payload) }).then(function () {
          if (groupDrafts.get(gid) === text) groupDrafts.delete(gid)
          if (seqRef.current !== seq || groupRef.current !== gid) return
          sendingRef.current = false
          setSending(false)
          opLockRef.current = false
          setUseRawText(false)
          if (typeof props.onClearCitations === 'function') props.onClearCitations()
          if (groupRef.current === gid && draftRef.current === text) { draftRef.current = ''; setDraftState('') }
        }, function (err) {
          if (seqRef.current !== seq || groupRef.current !== gid) return
          sendingRef.current = false
          setSending(false)
          opLockRef.current = false
          setError(remoteErrorText(t, err, 'groupSendFailed'))
        })
      }
      const submit = function () {
        if (!canSend) return
        if (opLockRef.current || sendingRef.current) return
        const text = draft
        const gid = groupId
        const seq = seqRef.current
        const override = manualOverrideOf()
        opLockRef.current = true
        setError('')
        doSend(buildSendPayload(text, gid, override), text, gid, seq)
      }
      const selectMention = function (item) {
        if (!item || !mention) return
        const base = draftRef.current || ''
        const start = Math.max(0, Math.min(mention.start, base.length))
        const end = Math.max(start, Math.min(mention.end, base.length))
        const inserted = '@' + item.insert + ' '
        const next = base.slice(0, start) + inserted + base.slice(end)
        draftRef.current = next
        setDraftState(next)
        setMention(null)
        if (error) setError('')
        const el = taRef.current
        try {
          if (el) {
            el.focus()
            const pos = start + inserted.length
            setTimeout(function () { try { if (el && el.isConnected) el.setSelectionRange(pos, pos) } catch (e) { /* ignore */ } }, 0)
          }
        } catch (e) { /* ignore */ }
      }
      const onKeyDown = function (e) {
        if (!e) return
        const native = e.nativeEvent || {}
        const composing = native.isComposing || e.keyCode === 229 || composingRef.current
        if (!composing && !e.shiftKey && mention && mentionItems.length) {
          if (e.key === 'ArrowDown') {
            if (typeof e.preventDefault === 'function') e.preventDefault()
            setMention(Object.assign({}, mention, { index: (mentionActive + 1) % mentionItems.length }))
            return
          }
          if (e.key === 'ArrowUp') {
            if (typeof e.preventDefault === 'function') e.preventDefault()
            setMention(Object.assign({}, mention, { index: (mentionActive - 1 + mentionItems.length) % mentionItems.length }))
            return
          }
          if (e.key === 'Enter' || e.key === 'Tab') {
            if (typeof e.preventDefault === 'function') e.preventDefault()
            selectMention(mentionItems[mentionActive])
            return
          }
          if (e.key === 'Escape') {
            if (typeof e.preventDefault === 'function') e.preventDefault()
            setMention(null)
            return
          }
        }
        if (e.key !== 'Enter') return
        if (e.shiftKey) return
        if (composing) return
        if (typeof e.preventDefault === 'function') e.preventDefault()
        submit()
      }
      const chips = calledIds.map(function (id) {
        const m = enabledMembers.find(function (x) { return x.id === id })
        if (!m) return null
        const chan = checked.channels ? checked.channels[id] : ''
        const isDs = m.provider === 'deepseek'
        const label = (m.displayName || id) + (isDs && chan === 'intranet' ? t('groupChipIntranetSuffix') : '')
        return h('span', { key: 'chip-' + id, className: 'ec-group-chip' + (isDs && chan === 'intranet' ? ' ec-group-chip--intranet' : '') },
          h('span', { className: 'ec-group-chip-name' }, label),
          h('button', { type: 'button', className: 'ec-group-chip-x', title: t('groupRemoveChipTitle', { name: m.displayName || id }), 'aria-label': t('groupRemoveChipTitle', { name: m.displayName || id }), onClick: function () { removeChip(id) } }, '×'),
          isDs ? h('button', {
            type: 'button', className: 'ec-group-ds-toggle' + ((manual ? manualDsChannel : autoDsChan) === 'intranet' ? ' ec-group-ds-toggle--intranet' : ''),
            title: t('groupToggleDsChannel'),
            onClick: toggleDsChannel,
          }, t((manual ? manualDsChannel : autoDsChan) === 'intranet' ? 'groupDsIntranet' : 'groupDsLocal')) : null)
      })
      const addButtons = manual ? enabledMembers.filter(function (m) { return validManualMembers.indexOf(m.id) === -1 }).map(function (m) {
        return h('button', { key: 'add-' + m.id, type: 'button', className: 'ec-group-chip-add', onClick: function () { addMember(m.id) } }, '+ ' + (m.displayName || m.id))
      }) : []
      const reasons = groupRouteReasonArray(route && route.routeReason)
      let routeLine = ''
      if (routeErrorText) routeLine = routeErrorText
      else if (manual) routeLine = t('groupManualSpecified')
      else routeLine = reasons.length ? reasons.join('；') : t(groupCallModeKey(autoRoute.callMode))
      let hint
      if (overLimit) hint = h('span', { className: 'ec-over-limit', role: 'alert' }, t('groupTextTooLong', { max: GROUP_MAX_TEXT_CHARS }))
      else if (draft.length > 17000) hint = h('span', null, t('charCount', { n: draft.length }))
      else hint = null
      const groupSeatOptions = [h('option', { key: 'auto', value: 'auto' }, t('groupModelAuto'))]
      if (dsMember) {
        groupSeatOptions.push(h('option', { key: 'deepseek', value: 'deepseek' }, 'DeepSeek'))
        groupSeatOptions.push(h('option', { key: 'intranet', value: 'intranet' }, t('groupModelIntranet')))
      }
      enabledMembers.filter(function (m) { return m && m.id !== (dsMember && dsMember.id) }).forEach(function (m) {
        groupSeatOptions.push(h('option', { key: m.id, value: m.id }, m.displayName || m.id))
      })
      if (groupSeatValue === 'multi') groupSeatOptions.push(h('option', { key: 'multi', value: 'multi' }, t('groupModelMulti')))
      const groupModelSeat = h('span', { className: 'ec-native-model ec-group-model-seat' },
        h('select', {
          className: 'ec-model-select ec-native-model-select ec-group-model-select', value: groupSeatValue,
          'aria-label': t('groupModelSeat'), disabled: !groupId || sending,
          onChange: function (e) { selectGroupModel(e && e.target ? e.target.value : 'auto') },
        }, groupSeatOptions),
        h('span', { className: 'ec-native-model-chevron', 'aria-hidden': true }, h('svg', { viewBox: '0 0 12 12', width: 12, height: 12, fill: 'none' }, h('path', { d: 'M3 4.5L6 7.5L9 4.5', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }))))
      const sendTitle = sending ? t('sending') : t('send')
      const citedMessages = Array.isArray(props.citedMessages) ? props.citedMessages.filter(function (x) { return x && typeof x.id === 'string' && x.id }) : []
      return h('div', { className: 'ec-composer-wrap ec-native-composer ec-group-composer', 'data-native-composer': 'group' },
        // Slim single-line bar: only who will be called, plus add/remove controls.
        // Route reason, effort preview and tone hints are folded away.
        h('div', { className: 'ec-group-preview' },
          h('span', { className: 'ec-group-preview-label' }, t('groupPreviewLabel')),
          chips.length ? chips : null,
          effortPreview.members.filter(m => m.sticky).map(m => h('span', { key: 'lock-' + m.id, className: 'ec-group-tag' },
            m.displayName + ' · ' + m.effort + ' · ' + t('groupEffortReused'))),
          addButtons,
        manual ? h('span', { className: 'ec-group-manual-tag' }, t('groupManualSpecified')) : null,
        h('button', { type: 'button', className: 'ec-link ec-group-restore-auto', disabled: !manual, onClick: restoreAuto }, t('groupRestoreAuto'))),
        citedMessages.length ? h('div', { className: 'ec-group-citations' },
          h('span', { className: 'ec-note ec-group-citations-label' }, t('groupCitationHint')),
          citedMessages.map(function (cm) {
            return h('span', { key: 'cite-' + cm.id, className: 'ec-group-citation-chip' },
              h('span', { className: 'ec-group-citation-chip-text' }, (cm.displayName ? cm.displayName + '：' : '') + String(cm.excerpt || '').slice(0, 40)),
              h('button', {
                type: 'button', className: 'ec-group-chip-x', title: t('groupCitationRemove'), 'aria-label': t('groupCitationRemove'),
                onClick: function () { if (typeof props.onRemoveCitation === 'function') props.onRemoveCitation(cm.id) },
              }, '✕'))
          }),
          h('button', { type: 'button', className: 'ec-link ec-group-citations-clear', onClick: function () { if (typeof props.onClearCitations === 'function') props.onClearCitations() } }, t('groupCitationClear'))) : null,
        routeErrorText ? h('div', { className: 'ec-group-route-error', role: 'alert' }, routeErrorText) : null,
        error
          ? h('div', { className: 'ec-composer-error', role: 'alert' },
            h('span', null, error),
            h('button', { type: 'button', className: 'ec-icon-btn', title: t('dismiss'), 'aria-label': t('dismiss'), onClick: function () { setError('') } }, '✕'))
          : null,
        h('div', { className: 'ec-composer ec-native-card' },
          h('textarea', {
            ref: taRef, className: 'ec-textarea ec-native-input', rows: 1, value: draft, spellCheck: false,
            placeholder: t('groupComposerPlaceholder'), 'aria-label': t('groupComposerPlaceholder'),
            'aria-autocomplete': mention && mentionItems.length ? 'list' : 'none',
            'aria-expanded': mention && mentionItems.length ? 'true' : 'false',
            'aria-controls': mention && mentionItems.length ? 'ec-group-mention-menu' : undefined,
            'aria-activedescendant': mention && mentionItems.length ? 'ec-group-mention-opt-' + mentionActive : undefined,
            disabled: !groupId,
            onChange: function (e) {
              const v = e && e.target ? e.target.value : ''
              draftRef.current = v
              setDraftState(v)
              const caret = e && e.target && Number.isFinite(e.target.selectionStart) ? e.target.selectionStart : v.length
              const composingNow = composingRef.current || !!(e && e.nativeEvent && e.nativeEvent.isComposing)
              if (composingNow) setMention(null)
              else updateMentionFrom(v, caret)
              if (error) setError('')
            },
            onSelect: function (e) {
              const el = e && e.target
              if (!el || typeof el.value !== 'string') return
              const start = el.selectionStart
              const end = el.selectionEnd
              if (Number.isFinite(start) && Number.isFinite(end) && start !== end) { setMention(null); return }
              updateMentionFrom(el.value, Number.isFinite(end) ? end : el.value.length)
            },
            onBlur: function () { setMention(null) },
            onKeyDown: onKeyDown,
            onCompositionStart: function () { composingRef.current = true; setMention(null) },
            onCompositionEnd: function (e) {
              composingRef.current = false
              const el = (e && e.target) || taRef.current
              if (el && typeof el.value === 'string') {
                const caret = Number.isFinite(el.selectionStart) ? el.selectionStart : el.value.length
                updateMentionFrom(el.value, caret)
              }
            },
          }),
          mention && mentionItems.length ? h('div', { id: 'ec-group-mention-menu', className: 'ec-group-mention-menu', role: 'listbox', 'aria-label': t('groupMentionMenuLabel') },
            mentionItems.map(function (item, ii) {
              const active = ii === mentionActive
              return h('button', {
                key: item.key, id: 'ec-group-mention-opt-' + ii, type: 'button', role: 'option',
                'aria-selected': active ? 'true' : 'false',
                className: 'ec-group-mention-item' + (active ? ' ec-group-mention-item--active' : ''),
                onMouseDown: function (e) { if (e && typeof e.preventDefault === 'function') e.preventDefault() },
                onMouseEnter: function () { if (mention) setMention(Object.assign({}, mention, { index: ii })) },
                onClick: function () { selectMention(item) },
              }, h('span', { className: 'ec-group-mention-name' }, '@' + item.insert), item.hint ? h('span', { className: 'ec-group-mention-hint' }, item.hint) : null)
            })) : null,
          h('div', { className: 'ec-composer-bottom ec-native-row' + (voiceActive ? ' ec-native-row--voice' : '') },
            hint ? h('div', { className: 'ec-composer-tools ec-composer-hint' }, hint) : h('div', { className: 'ec-composer-tools' }),
        h('div', { className: 'ec-native-trailing' },
          group.voiceCleanup === false ? null : h('label', { className: 'ec-group-raw-toggle', title: t('groupVoiceRawHint') },
            h('input', {
              type: 'checkbox', checked: useRawText, disabled: sending,
              onChange: function (e) { setUseRawText(!!(e && e.target && e.target.checked)) },
            }), h('span', null, t('groupVoiceRawToggle'))),
          groupModelSeat,
              h(EcVoiceButton, { t: t, sessionId: groupId, disabled: groupVoiceDisabled, available: props.voiceAvailable, transcribe: props.voiceTranscribe, onText: insertGroupVoiceText, onActiveChange: setVoiceActive }),
              h('button', { type: 'button', className: 'ec-send-btn ec-native-primary', title: sendTitle, 'aria-label': sendTitle, 'aria-busy': sending ? 'true' : undefined, disabled: !canSend, onClick: submit }, EC_SEND_SVG)))),
        h('div', { className: 'ec-native-composer-dock', 'data-composer-dock': '', 'aria-hidden': 'true' }))
    }

    function groupDistributionForm(group) {
      const g = group || {}
      const knownMembers = groupModelMembers(g)
      const executorValue = function (value, fallback) {
        if (typeof value !== 'string' || !value) return fallback
        if (knownMembers.length) return knownMembers.some(function (m) { return m && m.id === value }) ? value : fallback
        return (value === 'deepseek' || value === 'gemini') ? value : fallback
      }
      return {
        autoCall: g.autoCall !== false,
        synthesis: g.synthesis === true,
        synthesisExecutor: executorValue(g.synthesisExecutor, 'gemini'),
        autoMemory: g.autoMemory !== false,
        autoHandoff: g.autoHandoff === true,
        autoHandoffMaxHops: g.autoHandoffMaxHops || 5,
    effortMode: g.effortMode || (g.autoEffort === false ? 'off' : 'sticky'),
    autoEffort: g.autoEffort !== false,
        peakCodingRouting: g.peakCodingRouting !== false,
        geminiAppFallback: g.geminiAppFallback !== false,
        voiceCleanup: g.voiceCleanup !== false,
    approval: g.approval === 'intranet' ? 'intranet' : 'local',
        memberTimeoutSec: String(g.memberTimeoutSec !== null && g.memberTimeoutSec !== undefined && Number.isFinite(Number(g.memberTimeoutSec)) ? Number(g.memberTimeoutSec) : 600),
        memberTimeoutUnlimited: g.memberTimeoutSec === null || g.memberTimeoutSec === undefined,
        intranetKeywordsText: (Array.isArray(g.intranetKeywords) ? g.intranetKeywords : GROUP_DEFAULT_INTRANET_KEYWORDS).join(', '),
        members: groupModelMembers(g).map(function (m) {
          return {
            id: m.id, provider: m.provider, displayName: m.displayName || m.id,
            modelId: typeof m.modelId === 'string' ? m.modelId : '',
          defaultChannel: m.defaultChannel || groupProviderDefaultChannel(m.provider),
          supportedChannels: Array.isArray(m.supportedChannels) ? m.supportedChannels.slice() : groupProviderAllowedChannels(m.provider),
          enabled: m.enabled !== false, roleName: m.roleName || '', prompt: m.prompt || '',
          keywordsText: (Array.isArray(m.keywords) ? m.keywords : []).join(', '),
          defaultCall: m.defaultCall === true,
          assignmentCustom: m.assignmentCustom === false ? false : true,
          }
        }),
      }
    }

    function GroupDistributionDrawerInner(props) {
      const t = props.t
      const group = props.group || {}
      const roomFields = { group_id: group.id, anchor_session_id: props.anchorId || group.anchorSessionId || '', title: props.sessionTitle || group.name || '' }
      const formPair = useState(function () { return groupDistributionForm(group) })
      const form = formPair[0]
      const setForm = formPair[1]
      const busyPair = useState(false)
      const busy = busyPair[0]
      const setBusy = busyPair[1]
      const errPair = useState('')
      const error = errPair[0]
      const setError = errPair[1]
      const noticePair = useState('')
      const notice = noticePair[0]
      const setNotice = noticePair[1]
      const poolPair = useState([])
      const employeePool = poolPair[0]
      const setEmployeePool = poolPair[1]
      const templatePair = useState([])
      const roleTemplates = templatePair[0]
      const setRoleTemplates = templatePair[1]
      const selectedTemplatePair = useState('')
      const selectedTemplateId = selectedTemplatePair[0]
      const setSelectedTemplateId = selectedTemplatePair[1]
      const templateBusyPair = useState(false)
      const templateBusy = templateBusyPair[0]
      const setTemplateBusy = templateBusyPair[1]
      const genPromptPair = useState('')
      const genPrompt = genPromptPair[0]
      const setGenPrompt = genPromptPair[1]
      const genBusyPair = useState(false)
      const genBusy = genBusyPair[0]
      const setGenBusy = genBusyPair[1]
      const genErrorPair = useState('')
      const genError = genErrorPair[0]
      const setGenError = genErrorPair[1]
      const genDraftPair = useState(null)
      const genDraft = genDraftPair[0]
      const setGenDraft = genDraftPair[1]
      // v22: live DeepSeek peak/valley + ChatGPT quota suggestion for the
      // lead-coding switch. Read-only, neutral on failure, never blocks save.
      const peakQuotaHook = useCodexQuota(!!props.open)
      const peakQuota = normalizeCodexQuota(peakQuotaHook.data)
      useEffect(function () {
        let alive = true
        try {
          Promise.resolve(getJsonSameOrigin(EMPLOYEE_LIST_URL)).then(function (json) {
            if (alive) setEmployeePool(Array.isArray(json && json.employees) ? json.employees : [])
          }, function () { /* pool is optional; errors are non-blocking */ })
        } catch (e) { /* ignore */ }
        return function () { alive = false }
      }, [group.id])
      useEffect(function () {
        let alive = true
        try {
          Promise.resolve(getJsonSameOrigin(ROLE_TEMPLATE_LIST_URL)).then(function (json) {
            if (alive) setRoleTemplates(Array.isArray(json && json.templates) ? json.templates : [])
          }, function () { /* templates optional; non-blocking */ })
        } catch (e) { /* ignore */ }
        return function () { alive = false }
      }, [group.id])
      const openRef = useRef(false)
      const loadedRef = useRef('')
      useEffect(function () {
        const gid = group.id || ''
        if (props.open && gid && (!openRef.current || loadedRef.current !== gid)) {
          loadedRef.current = gid
          setForm(groupDistributionForm(group))
          setError(''); setNotice('')
        }
        openRef.current = !!props.open
      }, [props.open, group.id])
      useEffect(function () {
        const onKey = function (e) { if (e && e.key === 'Escape' && !busy) { try { props.onClose() } catch (e2) { /* ignore */ } } }
        if (typeof document !== 'undefined') document.addEventListener('keydown', onKey)
        return function () { if (typeof document !== 'undefined') document.removeEventListener('keydown', onKey) }
      }, [busy, props.onClose])
      const patchForm = function (patch) { setForm(function (prev) { return Object.assign({}, prev, patch) }) }
      const patchMember = function (idx, patch) {
        setForm(function (prev) {
          const nextPatch = Object.assign({}, patch)
          if ((('roleName' in nextPatch) || ('prompt' in nextPatch)) && nextPatch.assignmentCustom !== false) nextPatch.assignmentCustom = true
          const members = prev.members.map(function (m, i) { return i === idx ? Object.assign({}, m, nextPatch) : m })
          return Object.assign({}, prev, { members: members })
        })
      }
      const changeLock = function (memberId, level) {
        if (busy) return
        setBusy(true); setError(''); setNotice('')
        Promise.resolve().then(() => props.onSave({ group_id: group.id, memberId, level }))
          .catch(err => setError(remoteErrorText(t, err, 'groupDistSaveFailed')))
          .finally(() => setBusy(false))
      }
      const validateAndBuild = function (overrideForm) {
        const src = overrideForm || form
        const timeoutUnlimited = src.memberTimeoutUnlimited === true
        const timeout = Number(src.memberTimeoutSec)
        if (!timeoutUnlimited && (!Number.isFinite(timeout) || timeout < 30 || timeout > 1800)) return { error: t('groupDistTimeoutInvalid') }
        const intranetKeywords = groupParseList(src.intranetKeywordsText)
        if (intranetKeywords.length > 30) return { error: t('groupDistKeywordsTooMany', { max: 30 }) }
        if (intranetKeywords.some(function (k) { return k.length > 40 })) return { error: t('groupDistKeywordTooLong', { max: 40 }) }
        const members = []
        for (let i = 0; i < src.members.length; i++) {
          const m = src.members[i]
          if (!m || !m.id) continue
          if (m.roleName.length > 60) return { error: t('groupDistRoleTooLong', { max: 60 }) }
          if (m.prompt.length > 4000) return { error: t('groupDistPromptTooLong', { max: 4000 }) }
          const kws = groupParseList(m.keywordsText)
          if (kws.length > 30) return { error: t('groupDistKeywordsTooMany', { max: 30 }) }
          if (kws.some(function (k) { return k.length > 40 })) return { error: t('groupDistKeywordTooLong', { max: 40 }) }
          const member = {
            id: m.id, provider: m.provider, displayName: m.displayName,
            roleName: m.roleName.trim(), prompt: m.prompt, keywords: kws,
            defaultCall: m.defaultCall === true, enabled: m.enabled !== false,
            defaultChannel: m.defaultChannel, supportedChannels: m.supportedChannels,
            assignmentCustom: m.assignmentCustom !== false,
          }
          if (typeof m.modelId === 'string' && m.modelId) member.modelId = m.modelId
          members.push(member)
        }
        return { payload: {
          group_id: group.id, autoCall: !!src.autoCall, synthesis: !!src.synthesis, synthesisExecutor: src.synthesisExecutor || 'gemini', autoMemory: !!src.autoMemory,
          approval: src.approval === 'intranet' ? 'intranet' : 'local', memberTimeoutSec: timeoutUnlimited ? null : Math.round(timeout),
          intranetKeywords: intranetKeywords, members: members,
          effortMode: src.effortMode, autoEffort: src.autoEffort === true,
          peakCodingRouting: src.peakCodingRouting !== false,
          geminiAppFallback: src.geminiAppFallback === true,
          autoHandoff: src.autoHandoff === true,
          autoHandoffMaxHops: src.autoHandoffMaxHops || 5,
          voiceCleanup: src.voiceCleanup !== false,
        } }
      }
      const save = function () {
        if (busy) return
        const built = validateAndBuild()
        if (built.error) { setError(built.error); setNotice(''); return }
        setBusy(true); setError(''); setNotice('')
        Promise.resolve().then(function () { return props.onSave(built.payload) }).then(function (updated) {
          setBusy(false)
          if (updated && Array.isArray(updated.members)) setForm(groupDistributionForm(updated))
          setNotice(t('groupDistSaved'))
        }, function (err) {
          setBusy(false); setNotice(''); setError(remoteErrorText(t, err, 'groupDistSaveFailed'))
        })
      }
      const resetDefaults = function () {
        if (busy) return
        setBusy(true); setError(''); setNotice('')
        Promise.resolve().then(function () { return props.onSave({ group_id: group.id, resetDefaults: true }) }).then(function (updated) {
          setBusy(false)
          setForm(groupDistributionForm(updated && Array.isArray(updated.members) ? updated : Object.assign({}, group, {
            effortMode: 'sticky', autoCall: true, synthesis: false, synthesisExecutor: 'gemini', autoHandoff: false, autoHandoffMaxHops: 5, autoMemory: true, geminiAppFallback: true, voiceCleanup: true, autoEffort: true, approval: 'local', memberTimeoutSec: null, memberTimeoutUnlimited: true, peakCodingRouting: true,
            intranetKeywords: GROUP_DEFAULT_INTRANET_KEYWORDS.slice(),
          })))
          setNotice(t('groupDistResetDone'))
        }, function (err) {
          setBusy(false); setError(remoteErrorText(t, err, 'groupDistResetFailed'))
        })
      }
      const restoreMemberDefault = function (idx, m) {
        const emp = (Array.isArray(employeePool) ? employeePool : []).find(function (e) { return e && e.id === m.id })
        if (!emp) { setError(t('groupEmployeesLoadFailed')); return }
        patchMember(idx, { roleName: emp.defaultRoleName || '', prompt: emp.defaultPrompt || '', assignmentCustom: false })
        setNotice(''); setError('')
      }
      const selectedTemplate = (Array.isArray(roleTemplates) ? roleTemplates : []).find(function (x) { return x && x.id === selectedTemplateId }) || null
      const templatePreview = (function () {
        if (!selectedTemplate) return { matched: [], skipped: [] }
        const targets = form.members.map(function (m) { return { id: m.id, displayName: m.displayName, provider: m.provider } })
        const used = {}
        const matched = []
        const skipped = []
        ;(Array.isArray(selectedTemplate.roles) ? selectedTemplate.roles : []).forEach(function (role) {
          let target = null
          if (role && role.employeeId) target = targets.find(function (x) { return x.id === role.employeeId }) || null
          if (!target && role && role.provider) target = targets.find(function (x) { return !used[x.id] && x.provider === role.provider }) || null
          if (!target) { skipped.push({ roleName: (role && role.roleName) || '', employeeId: (role && role.employeeId) || '', provider: (role && role.provider) || '' }); return }
          used[target.id] = true
          matched.push({ id: target.id, displayName: target.displayName || target.id, roleName: role.roleName || '', prompt: role.prompt || '' })
        })
        return { matched: matched, skipped: skipped }
      })()
      const applyRoleTemplate = function (scope) {
        if (!selectedTemplate || templateBusy || busy) return
        setTemplateBusy(true); setError(''); setNotice('')
        const payload = { templateId: selectedTemplate.id, scope: scope === 'global' ? 'global' : 'room', ...(scope === 'global' ? {} : roomFields) }
        Promise.resolve().then(function () { return postJsonRemote(ROLE_TEMPLATE_APPLY_URL, payload) }).then(function (json) {
          setTemplateBusy(false)
          if (scope === 'global') {
            setNotice(t('groupDistTemplateAppliedGlobal'))
            if (typeof props.onReload === 'function') props.onReload()
          } else {
            if (json && json.group && Array.isArray(json.group.members)) setForm(groupDistributionForm(json.group))
            setNotice(t('groupDistTemplateAppliedRoom'))
          }
        }, function (err) { setTemplateBusy(false); setError(remoteErrorText(t, err, 'groupDistTemplateFailed')) })
      }
      const generateAssignmentDraft = function () {
        if (genBusy || busy) return
        const prompt = String(genPrompt || '').trim()
        if (!prompt) { setGenError(t('groupDistAssignmentGenEmpty')); return }
        setGenBusy(true); setGenError(''); setNotice('')
        Promise.resolve().then(function () { return postJsonRemote(GROUP_ASSIGNMENT_GENERATE_URL, { ...roomFields, prompt: prompt }) }).then(function (json) {
          setGenBusy(false)
          const draft = json && json.draft && Array.isArray(json.draft.assignments) ? json.draft : null
          if (!draft) { setGenError(t('groupDistAssignmentGenFailed')); return }
          setGenDraft({
            summary: typeof draft.summary === 'string' ? draft.summary : '',
            executorName: json && json.executor && json.executor.displayName ? json.executor.displayName : '',
            assignments: draft.assignments.map(function (a) {
              return Object.assign({}, a, { include: a.matchStatus !== 'unmatched' && a.matchStatus !== 'duplicate' })
            }),
          })
        }, function (err) { setGenBusy(false); setGenError(remoteErrorText(t, err, 'groupDistAssignmentGenFailed')) })
      }
      const patchGeneratedAssignment = function (idx, patch) {
        setGenDraft(function (prev) {
          if (!prev) return prev
          return Object.assign({}, prev, { assignments: prev.assignments.map(function (a, i) { return i === idx ? Object.assign({}, a, patch) : a }) })
        })
      }
      const applyGeneratedAssignments = function () {
        if (!genDraft || busy) return
        const selected = (genDraft.assignments || []).filter(function (a) { return a && a.include !== false && a.employeeId && a.roleName && a.roleName.trim() })
        if (!selected.length) { setGenError(t('groupDistAssignmentGenEmpty')); return }
        const nextMembers = form.members.map(function (m) {
          const hit = selected.find(function (a) { return a.employeeId === m.id })
          if (!hit) return m
          return Object.assign({}, m, { roleName: hit.roleName.trim(), prompt: hit.prompt, assignmentCustom: true })
        })
        const nextForm = Object.assign({}, form, { members: nextMembers })
        const built = validateAndBuild(nextForm)
        if (built.error) { setGenError(built.error); return }
        setBusy(true); setGenError(''); setNotice('')
        Promise.resolve().then(function () { return props.onSave(built.payload) }).then(function (updated) {
          setBusy(false)
          if (updated && Array.isArray(updated.members)) setForm(groupDistributionForm(updated))
          else setForm(nextForm)
          setGenDraft(null)
          setNotice(t('groupDistAssignmentGenApplied'))
        }, function (err) { setBusy(false); setGenError(remoteErrorText(t, err, 'groupDistSaveFailed')) })
      }
      const memberRows = form.members.map(function (m, idx) {
        const isDs = m.provider === 'deepseek'
        return h('div', { key: m.id, className: 'ec-group-dist-member' },
          h('div', { className: 'ec-group-dist-member-head' },
            h(Avatar, { kind: groupMemberAvatarKind(m), size: 24, alt: m.displayName }),
            h('span', { className: 'ec-group-dist-member-name' }, m.displayName),
            h('span', { className: 'ec-group-tag' }, groupProviderLabel(m.provider)),
            h('span', { className: 'ec-group-dist-badge ' + (m.assignmentCustom === false ? 'ec-group-dist-badge--inherited' : 'ec-group-dist-badge--custom') }, t(m.assignmentCustom === false ? 'groupDistAssignmentBadgeInherited' : 'groupDistAssignmentBadgeCustom')),
            h('label', { className: 'ec-group-check' },
              h('input', { type: 'checkbox', checked: m.enabled, disabled: busy, 'aria-label': t('groupDistEnableAria', { name: m.displayName }), onChange: function (e) { patchMember(idx, { enabled: !!(e && e.target && e.target.checked) }) } }),
              h('span', null, t('groupDistEnabled'))),
            h('label', { className: 'ec-group-check' },
              h('input', { type: 'checkbox', checked: m.defaultCall, disabled: busy, 'aria-label': t('groupDistDefaultAria', { name: m.displayName }), onChange: function (e) { patchMember(idx, { defaultCall: !!(e && e.target && e.target.checked) }) } }),
              h('span', null, t('groupDistDefaultCall')))),
        isDs ? h('div', { className: 'ec-note' }, t('groupDistDeepSeekChannelNote')) : null,
          h('label', { className: 'ec-group-field' }, h('span', null, t('groupDistRoleName')),
            h('input', { type: 'text', className: 'ec-group-input', value: m.roleName, maxLength: 60, disabled: busy, onChange: function (e) { patchMember(idx, { roleName: e && e.target ? e.target.value : '' }) } })),
          h('label', { className: 'ec-group-field' }, h('span', null, t('groupDistPrompt')),
            h('textarea', { className: 'ec-textarea ec-group-dist-prompt', rows: 4, value: m.prompt, maxLength: 4000, disabled: busy, onChange: function (e) { patchMember(idx, { prompt: e && e.target ? e.target.value : '' }) } })),
          m.assignmentCustom !== false ? h('button', { type: 'button', className: 'ec-btn ec-group-restore-default', disabled: busy || templateBusy, title: t('groupDistRestoreGlobalHint'), onClick: function () { restoreMemberDefault(idx, m) } }, t('groupDistRestoreGlobal')) : null)
      })
      const availableEmployees = (Array.isArray(employeePool) ? employeePool : []).filter(function (emp) {
        return emp && emp.enabled !== false && !form.members.some(function (m) { return m && m.id === emp.id })
      })
      const selectableMembers = groupModelMembers({ members: form.members }).filter(function (m) { return m && m.enabled !== false })
      const synthExecutorOptions = selectableMembers.map(function (m) { return h('option', { key: 'sx-' + m.id, value: m.id }, m.displayName || m.id) })
      if (form.synthesisExecutor && !selectableMembers.some(function (m) { return m.id === form.synthesisExecutor })) {
        synthExecutorOptions.push(h('option', { key: 'sx-fallback', value: form.synthesisExecutor }, form.synthesisExecutor))
      }
      const templateOptions = [h('option', { key: 'tpl-none', value: '' }, t('groupDistTemplateNone'))]
      ;(Array.isArray(roleTemplates) ? roleTemplates : []).forEach(function (tpl) {
        if (tpl && tpl.id) templateOptions.push(h('option', { key: 'tpl-' + tpl.id, value: tpl.id }, tpl.name || tpl.id))
      })
      const addEmployeeToForm = function (emp) {
        if (!emp || !emp.id || busy) return
        const m = {
          id: emp.id, provider: emp.provider, displayName: emp.displayName || emp.id,
          roleName: emp.defaultRoleName || '', prompt: emp.defaultPrompt || '', keywords: [],
          defaultCall: false, enabled: true, assignmentCustom: false,
          defaultChannel: emp.defaultChannel || groupProviderDefaultChannel(emp.provider),
          supportedChannels: Array.isArray(emp.supportedChannels) ? emp.supportedChannels.slice() : groupProviderAllowedChannels(emp.provider),
          ...(emp.modelId ? { modelId: emp.modelId } : {}),
        }
        setForm(function (prev) {
          if (prev.members.some(function (x) { return x && x.id === m.id })) return prev
          return Object.assign({}, prev, { members: prev.members.concat([m]) })
        })
        setNotice('')
        setError('')
      }
      return h('div', { className: 'ec-drawer-layer' },
        h('div', { className: 'ec-drawer-mask', onClick: function () { if (!busy) props.onClose() } }),
        h('aside', { className: 'ec-drawer ec-group-drawer ec-group-distribution-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('groupDistributionTitle') },
          h('div', { className: 'ec-drawer-head' },
            h('div', { className: 'ec-drawer-headcol' },
              h('div', { className: 'ec-drawer-title' }, t('groupDistributionTitle')),
              h('div', { className: 'ec-note' }, t('groupDistHint'))),
            h('button', { type: 'button', className: 'ec-icon-btn ec-group-drawer-close', title: t('dismiss'), 'aria-label': t('dismiss'), disabled: busy, onClick: function () { if (!busy) props.onClose() } }, '✕')),
          h('div', { className: 'ec-drawer-body' },
            h('div', { className: 'ec-group-dist-section' },
              h('div', { className: 'ec-group-dist-section-title' }, t('groupDistGroupSettings')),
              h('label', { className: 'ec-group-check' }, h('input', { type: 'checkbox', checked: form.synthesis, disabled: busy, onChange: function (e) { patchForm({ synthesis: !!(e && e.target && e.target.checked) }) } }), h('span', null, t('groupDistSynthesis'))),
              h('label', { className: 'ec-group-field' }, h('span', null, t('groupDistSynthesisExecutor')),
                h('select', { className: 'ec-group-select', value: form.synthesisExecutor, disabled: busy, onChange: function (e) { patchForm({ synthesisExecutor: e && e.target ? e.target.value : 'deepseek' }) } }, synthExecutorOptions)),
              h('div', { className: 'ec-note' }, t('groupDistSynthesisExecutorHint')),
              h('label', { className: 'ec-group-check' },
                h('input', { type: 'checkbox', checked: form.autoHandoff, 'data-auto-handoff': '1', disabled: busy, onChange: function (e) { patchForm({ autoHandoff: e.target.checked }) } }),
                h('span', null, t('groupRelayAuto'))),
              form.autoHandoff ? h('label', { className: 'ec-group-field' }, h('span', null, t('groupRelayHops')),
                h('select', { className: 'ec-group-select', 'data-handoff-limit': '1', value: form.autoHandoffMaxHops, disabled: busy, onChange: function (e) { patchForm({ autoHandoffMaxHops: Number(e.target.value) }) } },
                  [2, 3, 5].map(function (n) { return h('option', { value: n, key: n }, String(n)) }))) : null,
              h('label', { className: 'ec-group-check' }, h('input', { type: 'checkbox', checked: form.autoMemory, disabled: busy, onChange: function (e) { patchForm({ autoMemory: !!(e && e.target && e.target.checked) }) } }), h('span', null, t('groupDistAutoMemory'))),
              h('label', { className: 'ec-effort-locks' }, t('groupDistAutoEffort'),
                h('select', { value: form.effortMode, disabled: busy, onChange: function (e) {
                  patchForm({ effortMode: e.target.value, autoEffort: e.target.value !== 'off' })
                } }, h('option', { value: 'sticky' }, t('groupEffortSticky')),
                h('option', { value: 'per-turn' }, t('groupEffortPerTurn')),
                h('option', { value: 'off' }, t('groupEffortDisabled')))),
              form.effortMode === 'sticky' ? h('div', { className: 'ec-effort-locks' },
                t('groupEffortInstant'),
                (group.members || []).filter(m => ['deepseek', 'gemini', 'codex'].includes(m.provider)).map(function (m) {
                  const lock = group.effortLocks?.[m.id]
                  const normal = m.provider === 'gemini' ? 'medium' : 'low'
                  return h('label', { key: m.id }, m.displayName || m.id,
                    h('select', { disabled: busy, value: lock ? lock.source + ':' + lock.level : '',
                      onChange: e => changeLock(m.id, e.target.value.split(':')[1] || null) },
                    h('option', { value: '' }, t('groupEffortAuto')),
                    lock?.source === 'auto' ? h('option', { value: 'auto:' + lock.level, disabled: true }, t('groupEffortAuto') + ' · ' + lock.level) : null,
                    [normal, 'high'].map(level => h('option', { key: level, value: 'manual:' + level }, t('groupEffortManual') + ' · ' + level))))
                }),
                h('button', { type: 'button', className: 'ec-link', disabled: busy, onClick: () => changeLock('*', null) }, t('groupEffortClear'))) : null,
              h('div', { className: 'ec-note' }, t('groupDistAutoEffortHint', {
                normal: groupEffortPlanText(t, { deepseek: 'low', gemini: 'medium', codex: 'low' }, form.members),
                complex: groupEffortPlanText(t, { level: 'high', deepseek: 'high', gemini: 'high', codex: 'high' }, form.members),
              })),
              h('label', { className: 'ec-group-check' }, h('input', { type: 'checkbox', checked: form.peakCodingRouting !== false, disabled: busy, 'data-peak-coding-toggle': '1', onChange: function (e) { patchForm({ peakCodingRouting: !!(e && e.target && e.target.checked) }) } }), h('span', null, t('groupDistPeakCoding'))),
              h('div', { className: 'ec-note' }, t('groupDistPeakCodingHint')),
              h('div', { className: 'ec-group-peak-box', 'data-peak-coding-status': '1' },
                h('div', { className: 'ec-group-peak-head' },
                  h('span', { className: 'ec-group-peak-title' }, t('groupDistPeakStatusTitle')),
                  h('button', {
                    type: 'button', className: 'ec-link ec-group-peak-refresh',
                    disabled: peakQuotaHook.loading === true,
                    onClick: function () { peakQuotaHook.refresh(true) },
                  }, peakQuotaHook.loading === true ? t('loading') : t('groupDistPeakRefresh'))),
                (function () {
                  const rows = []
                  if (form.peakCodingRouting === false) {
                    rows.push(h('div', { key: 'peak-off', className: 'ec-group-peak-row ec-group-peak-row--off' }, t('groupDistPeakOff')))
                    return rows
                  }
                  if (!peakQuota) {
                    const loading = peakQuotaHook.loading === true || !peakQuotaHook.error
                    rows.push(h('div', { key: 'peak-unknown', className: 'ec-group-peak-row ec-group-peak-row--unknown', role: 'status' }, t(loading ? 'groupDistPeakLoading' : 'groupDistPeakUnknown')))
                    return rows
                  }
                  const peak = peakQuota.peak
                  const peakLabel = peak ? (peak.label || t(peak.isPeak === true ? 'groupDistPeakPeak' : 'groupDistPeakValley')) : ''
                  if (peakLabel) {
                    rows.push(h('div', { key: 'peak-now', className: 'ec-group-peak-row' },
                      h('span', { className: 'ec-group-peak-label' }, t('groupDistPeakLabel')),
                      h('span', { className: 'ec-group-peak-value' }, peakLabel),
                      peak && peak.reason ? h('span', { className: 'ec-group-peak-reason' }, peak.reason) : null))
                  }
                  const sug = peakQuota.suggestion
                  if (sug && sug.memberId) {
                    const sugName = sug.memberId === 'codex' ? 'ChatGPT' : 'DeepSeek'
                    rows.push(h('div', { key: 'peak-sug', className: 'ec-group-peak-row ec-group-peak-row--sug' },
                      h('span', { className: 'ec-group-peak-label' }, t('groupDistPeakSuggestionLabel')),
                      h('span', { className: 'ec-group-peak-value ec-group-peak-value--' + sug.memberId }, sugName),
                      sug.reason ? h('span', { className: 'ec-group-peak-reason' }, t('groupDistPeakReasonLabel') + '：' + sug.reason) : null))
                  }
                  if (!sug || !sug.memberId) {
                    rows.push(h('div', { key: 'peak-nosug', className: 'ec-group-peak-row ec-group-peak-row--unknown', role: 'status' }, t('groupDistPeakUnknown')))
                  }
                  return rows
                })(),
                h('div', { className: 'ec-note ec-group-peak-hint' }, t('groupDistPeakStatusHint'))),
              h('label', { className: 'ec-group-check' }, h('input', { type: 'checkbox', checked: form.geminiAppFallback !== false, disabled: busy, onChange: function (e) { patchForm({ geminiAppFallback: !!(e && e.target && e.target.checked) }) } }), h('span', null, t('groupDistGeminiAppFallback'))),
              h('div', { className: 'ec-note' }, t('groupDistGeminiAppFallbackHint')),
              h('label', { className: 'ec-group-check' }, h('input', { type: 'checkbox', checked: form.voiceCleanup !== false, disabled: busy, onChange: function (e) { patchForm({ voiceCleanup: !!(e && e.target && e.target.checked) }) } }), h('span', null, t('groupDistVoiceCleanup'))),
                  h('div', { className: 'ec-note' }, t('groupDistVoiceCleanupHint')),
              h('label', { className: 'ec-group-field' }, h('span', null, t('groupDistApproval')),
                h('select', { className: 'ec-group-select', value: form.approval, disabled: busy, onChange: function (e) { patchForm({ approval: e && e.target && e.target.value === 'intranet' ? 'intranet' : 'local' }) } },
                  h('option', { value: 'local' }, t('groupDistApprovalLocal')),
                  h('option', { value: 'intranet' }, t('groupDistApprovalIntranet')))),
              h('label', { className: 'ec-group-field' }, h('span', null, t('groupDistTimeoutLabel')),
                h('input', { type: 'number', className: 'ec-group-input', min: 30, max: 1800, value: form.memberTimeoutUnlimited === true ? '' : form.memberTimeoutSec, placeholder: form.memberTimeoutUnlimited === true ? t('groupDistTimeoutUnlimitedShort') : undefined, disabled: busy || form.memberTimeoutUnlimited === true, onChange: function (e) { patchForm({ memberTimeoutSec: e && e.target ? e.target.value : '' }) } })),
              h('label', { className: 'ec-group-check' }, h('input', { type: 'checkbox', checked: form.memberTimeoutUnlimited === true, disabled: busy, onChange: function (e) { patchForm({ memberTimeoutUnlimited: !!(e && e.target && e.target.checked) }) } }), h('span', null, t('groupDistTimeoutUnlimited'))),
              h('div', { className: 'ec-note' }, t('groupDistTimeoutUnlimitedHint')),
              h('label', { className: 'ec-group-field' }, h('span', null, t('groupDistIntranetKeywords')),
                h('input', { type: 'text', className: 'ec-group-input', value: form.intranetKeywordsText, disabled: busy, onChange: function (e) { patchForm({ intranetKeywordsText: e && e.target ? e.target.value : '' }) } }))),
            h('div', { className: 'ec-group-dist-section' },
              h('div', { className: 'ec-group-dist-section-title' }, t('groupDistMembersTitle')),
              h('div', { className: 'ec-note' }, t('groupDistMembersHint')),
              memberRows.length ? memberRows : h('div', { className: 'ec-note' }, t('groupDistNoMembers'))),
            availableEmployees.length ? h('div', { className: 'ec-group-dist-pool' },
              h('div', { className: 'ec-note' }, t('groupDistAvailableMembers')),
              availableEmployees.map(function (emp) {
                return h('button', {
                  key: 'add-emp-' + emp.id, type: 'button', className: 'ec-btn ec-group-member-add', disabled: busy,
                  onClick: function () { addEmployeeToForm(emp) },
                }, '+ ' + t('groupDistAddMember') + ' · ' + (emp.displayName || emp.id))
              })) : null,
            h('div', { className: 'ec-group-dist-section' },
              h('div', { className: 'ec-group-dist-section-title' }, t('groupDistTemplatesTitle')),
              h('div', { className: 'ec-note' }, t('groupDistTemplatesHint')),
              roleTemplates.length ? h('div', { className: 'ec-group-dist-templates' },
                h('label', { className: 'ec-group-field' }, h('span', null, t('groupDistTemplateSelect')),
                  h('select', { className: 'ec-group-select ec-group-dist-template-select', value: selectedTemplateId, disabled: busy || templateBusy, onChange: function (e) { setSelectedTemplateId(e && e.target ? e.target.value : ''); setError(''); setNotice('') } }, templateOptions)),
                selectedTemplate ? h('div', { className: 'ec-group-dist-template-preview' },
                  h('div', { className: 'ec-note' }, t('groupDistTemplatePreview') + (selectedTemplate.description ? '：' + selectedTemplate.description : '')),
                  templatePreview.matched.map(function (x) {
                    return h('div', { key: 'tm-' + x.id, className: 'ec-group-dist-template-row' },
                      h('span', null, t('groupDistTemplateApplied') + '：' + x.displayName + ' → ' + x.roleName),
                      h('span', { className: 'ec-note' }, x.prompt))
                  }),
                  templatePreview.skipped.map(function (x, i) {
                    return h('div', { key: 'ts-' + i, className: 'ec-group-dist-template-row ec-group-dist-template-skipped' }, t('groupDistTemplateSkipped') + '：' + (x.roleName || x.employeeId || x.provider))
                  }),
                  h('div', { className: 'ec-group-dist-template-actions' },
                    h('button', { type: 'button', className: 'ec-btn ec-btn--primary ec-group-dist-template-room', disabled: busy || templateBusy || !templatePreview.matched.length, onClick: function () { applyRoleTemplate('room') } }, t('groupDistTemplateApplyRoom')),
                    h('button', { type: 'button', className: 'ec-btn ec-group-dist-template-global', disabled: busy || templateBusy, onClick: function () { applyRoleTemplate('global') } }, t('groupDistTemplateApplyGlobal')))) : null) : h('div', { className: 'ec-note' }, t('groupDistTemplateEmpty'))),
            h('div', { className: 'ec-group-dist-section' },
              h('div', { className: 'ec-group-dist-section-title' }, t('groupDistAssignmentGenTitle')),
              h('div', { className: 'ec-note' }, t('groupDistAssignmentGenHint')),
              h('div', { className: 'ec-group-assign-gen' },
                h('textarea', { className: 'ec-textarea ec-group-assign-gen-prompt', rows: 3, value: genPrompt, maxLength: 2000, disabled: busy || genBusy, placeholder: t('groupDistAssignmentGenPlaceholder'), onChange: function (e) { setGenPrompt(e && e.target ? e.target.value : '') } }),
                h('div', { className: 'ec-group-assign-gen-actions' },
                  h('button', { type: 'button', className: 'ec-btn ec-btn--primary ec-group-assign-gen-btn', disabled: busy || genBusy, onClick: generateAssignmentDraft }, genBusy ? t('groupDistAssignmentGenBusy') : t('groupDistAssignmentGenBtn'))),
                genError ? h('div', { className: 'ec-errorbar', role: 'alert' }, h('span', null, genError)) : null,
                genDraft ? h('div', { className: 'ec-group-assign-gen-draft' },
                  genDraft.executorName ? h('div', { className: 'ec-note' }, genDraft.executorName) : null,
                  genDraft.summary ? h('div', { className: 'ec-group-assign-gen-summary' }, t('groupDistAssignmentGenSummary') + '：' + genDraft.summary) : null,
                  genDraft.assignments.map(function (a, i) {
                    const member = groupModelMembers({ members: form.members }).find(function (m) { return m && m.id === a.employeeId }) || null
                    const statusKey = a.matchStatus === 'explicit' ? 'groupDistAssignmentGenMatchExplicit' : (a.matchStatus === 'auto' ? 'groupDistAssignmentGenMatchAuto' : (a.matchStatus === 'duplicate' ? 'groupDistAssignmentGenMatchDuplicate' : 'groupDistAssignmentGenMatchUnmatched'))
                    return h('div', { key: 'ga-' + i, className: 'ec-group-assign-gen-row' },
                      h('label', { className: 'ec-group-assign-gen-check' },
                        h('input', { type: 'checkbox', checked: a.include !== false, disabled: busy || genBusy, onChange: function (e) { patchGeneratedAssignment(i, { include: !!(e && e.target && e.target.checked) }) } }),
                        h('span', null, (member ? member.displayName : (a.displayName || t('groupDistAssignmentGenMatchUnmatched'))) + (a.employeeId ? ' · ' + a.employeeId : ''))),
                      h('div', { className: 'ec-group-assign-gen-match' }, t(statusKey) + (a.matchNote ? '：' + a.matchNote : '')),
                      h('label', { className: 'ec-group-field' }, h('span', null, t('groupDistAssignmentGenRole')),
                        h('input', { type: 'text', className: 'ec-group-input ec-group-assign-gen-role', value: a.roleName, maxLength: 60, disabled: busy || genBusy, onChange: function (e) { patchGeneratedAssignment(i, { roleName: e && e.target ? e.target.value : '' }) } })),
                      h('label', { className: 'ec-group-field' }, h('span', null, t('groupDistAssignmentGenPrompt')),
                        h('textarea', { className: 'ec-textarea ec-group-assign-gen-body', rows: 3, value: a.prompt, maxLength: 4000, disabled: busy || genBusy, onChange: function (e) { patchGeneratedAssignment(i, { prompt: e && e.target ? e.target.value : '' }) } })))
                  }),
                  h('div', { className: 'ec-group-assign-gen-actions' },
                    h('button', { type: 'button', className: 'ec-btn ec-group-assign-gen-regenerate', disabled: busy || genBusy, onClick: generateAssignmentDraft }, t('groupDistAssignmentGenRegenerate')),
                    h('button', { type: 'button', className: 'ec-btn ec-btn--primary ec-group-assign-gen-apply', disabled: busy || genBusy, onClick: applyGeneratedAssignments }, t('groupDistAssignmentGenApply')))) : null)),
            notice ? h('div', { className: 'ec-handoff-note', role: 'status' }, h('span', null, notice)) : null,
            error ? h('div', { className: 'ec-errorbar', role: 'alert' }, h('span', null, error)) : null,
            h('div', { className: 'ec-group-drawer-actions' },
              h('button', { type: 'button', className: 'ec-btn', disabled: busy, onClick: function () { if (!busy) props.onClose() } }, t('cancel')),
              h('button', { type: 'button', className: 'ec-btn', disabled: busy, onClick: resetDefaults }, t('groupDistResetDefaults')),
              h('button', { type: 'button', className: 'ec-btn ec-btn--primary', disabled: busy, onClick: save }, busy ? t('groupDistSaving') : t('groupDistSaveBtn'))))))
    }

    function GroupDistributionDrawer(props) {
      const t = props.t
      if (!props.open) return null
      const fallback = function (err, retry) {
        return h('div', { className: 'ec-drawer-layer' },
          h('div', { className: 'ec-drawer-mask', onClick: props.onClose }),
          h('aside', { className: 'ec-drawer ec-group-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('groupDistributionTitle') },
            h('div', { className: 'ec-drawer-head' },
              h('div', { className: 'ec-drawer-title' }, t('groupDistributionTitle')),
              h('button', { type: 'button', className: 'ec-icon-btn ec-group-drawer-close', title: t('dismiss'), 'aria-label': t('dismiss'), onClick: props.onClose }, '✕')),
            h('div', { className: 'ec-drawer-body' },
              h('div', { className: 'ec-errorbar', role: 'alert' }, h('span', null, t('groupDistError', { msg: String((err && err.message) || err || '') })), typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))))
      }
    return h(EcErrorBoundary, { renderFallback: fallback }, h(GroupDistributionDrawerInner, props))
  }

    // Global employee manager (built-in DeepSeek/Gemini + persona cards).
    function EmployeeManagerDrawerInner(props) {
      const t = props.t
      const open = !!props.open
      const listPair = useState([])
      const list = listPair[0]
      const setList = listPair[1]
      const loadPair = useState(false)
      const loading = loadPair[0]
      const setLoading = loadPair[1]
      const errPair = useState('')
      const error = errPair[0]
      const setError = errPair[1]
      const noticePair = useState('')
      const notice = noticePair[0]
      const setNotice = noticePair[1]
      const busyPair = useState(false)
      const busy = busyPair[0]
      const setBusy = busyPair[1]
      const draftPair = useState(null)
      const draft = draftPair[0]
      const setDraft = draftPair[1]
      const tabPair = useState('employees')
      const managerTab = tabPair[0]
      const setManagerTab = tabPair[1]
      const personaPair = useState([])
      const personaList = personaPair[0]
      const setPersonaList = personaPair[1]
      const personaDraftPair = useState(null)
      const personaDraft = personaDraftPair[0]
      const setPersonaDraft = personaDraftPair[1]
      const personaBusyPair = useState(false)
      const personaBusy = personaBusyPair[0]
      const setPersonaBusy = personaBusyPair[1]
      const loadPersonas = function () {
        return Promise.resolve(getJsonSameOrigin(PERSONA_LIST_URL)).then(function (json) {
          setPersonaList(Array.isArray(json && json.personas) ? json.personas : [])
        }, function () { /* persona list optional for employee tab; persona tab shows empty */ })
      }
      const load = function () {
        setLoading(true)
        Promise.resolve(getJsonSameOrigin(EMPLOYEE_LIST_URL)).then(function (json) {
          setList(Array.isArray(json && json.employees) ? json.employees : [])
          setLoading(false)
        }, function () { setError(t('groupEmployeesLoadFailed')); setLoading(false) })
        loadPersonas()
      }
      useEffect(function () {
        if (!open) return
        setError(''); setNotice(''); setDraft(null); setPersonaDraft(null); setManagerTab('employees')
        load()
      }, [open])
      if (!open) return null
      const startDraft = function (emp) {
        if (!emp) return
        const empProvider = emp.provider || 'deepseek'
        const pids = emp.personaIds && typeof emp.personaIds === 'object' ? emp.personaIds : {}
        const defaultWork = empProvider === 'gemini' ? 'gemini-work' : 'deepseek-work'
        const defaultCasual = empProvider === 'gemini' ? 'gemini-casual' : 'deepseek-casual'
        setDraft({
          editing: true, id: emp.id, displayName: emp.displayName || '', provider: empProvider,
          builtin: emp.builtin === true, modelId: emp.modelId || '',
          defaultRoleName: emp.defaultRoleName || '', defaultPrompt: emp.defaultPrompt || '', enabled: emp.enabled !== false,
          personaWork: typeof pids.work === 'string' && pids.work ? pids.work : defaultWork,
          personaCasual: typeof pids.casual === 'string' && pids.casual ? pids.casual : defaultCasual,
        })
        setError(''); setNotice('')
      }
      const patchDraft = function (patch) {
        setDraft(function (prev) { return prev ? Object.assign({}, prev, patch) : prev })
      }
      const draftPayload = function (d) {
        return {
          id: d.id, displayName: d.displayName, provider: d.provider, modelId: d.modelId,
          enabled: d.enabled !== false, defaultRoleName: d.defaultRoleName || '', defaultPrompt: d.defaultPrompt || '',
          personaIds: { work: d.personaWork || '', casual: d.personaCasual || '' },
        }
      }
      const saveDraft = function () {
        if (!draft || busy) return
        setBusy(true); setError(''); setNotice('')
        const payload = draftPayload(draft)
        Promise.resolve().then(function () { return postJsonRemote(EMPLOYEE_SAVE_URL, { employee: payload }) }).then(function (json) {
          setBusy(false)
          setDraft(null)
          setNotice(t('groupEmployeesSaved'))
          if (json && json.employee) setList(function (prev) {
            const exists = prev.some(function (e) { return e && e.id === json.employee.id })
            return exists ? prev.map(function (e) { return e && e.id === json.employee.id ? json.employee : e }) : prev.concat([json.employee])
          })
          load()
          if (typeof props.onChanged === 'function') props.onChanged()
        }, function (err) { setBusy(false); setError(remoteErrorText(t, err, 'groupEmployeesSaveFailed')) })
      }
      const personaName = function (id) {
        if (!id) return ''
        const found = (Array.isArray(personaList) ? personaList : []).find(function (p) { return p && p.id === id })
        return found ? (found.name || found.id) : id
      }
      const startPersonaDraft = function (p, copy) {
        setError(''); setNotice('')
        if (copy && p) {
          setPersonaDraft({
            editing: false, id: '', name: (p.name || '人设卡') + ' 副本', nickname: p.nickname || '',
            toneMode: p.toneMode === 'casual' ? 'casual' : 'work', description: p.description || '',
            systemPrompt: p.systemPrompt || '', enabled: true, builtin: false,
          })
          setNotice(t('groupPersonaCopied'))
          return
        }
        if (p) {
          setPersonaDraft({
            editing: true, id: p.id, name: p.name || '', nickname: p.nickname || '',
            toneMode: p.toneMode === 'casual' ? 'casual' : 'work', description: p.description || '',
            systemPrompt: p.systemPrompt || '', enabled: p.enabled !== false, builtin: p.builtin === true,
          })
        } else {
          setPersonaDraft({ editing: false, id: '', name: '', nickname: '', toneMode: 'work', description: '', systemPrompt: '', enabled: true, builtin: false })
        }
      }
      const patchPersonaDraft = function (patch) {
        setPersonaDraft(function (prev) { return prev ? Object.assign({}, prev, patch) : prev })
      }
      const savePersonaDraft = function () {
        if (!personaDraft || personaBusy) return
        const d = personaDraft
        if (!String(d.name || '').trim()) { setError(t('groupPersonaNameRequired')); return }
        if (!String(d.systemPrompt || '').trim()) { setError(t('groupPersonaPromptRequired')); return }
        setPersonaBusy(true); setError(''); setNotice('')
        const payload = {
          name: d.name, nickname: d.nickname || '', toneMode: d.toneMode === 'casual' ? 'casual' : 'work',
          description: d.description || '', systemPrompt: d.systemPrompt, enabled: d.enabled !== false,
        }
        if (d.editing && d.id) payload.id = d.id
        else if (d.editing && d.builtin) payload.builtin = true
        Promise.resolve().then(function () { return postJsonRemote(PERSONA_SAVE_URL, { persona: payload }) }).then(function () {
          setPersonaBusy(false)
          setPersonaDraft(null)
          setNotice(t('groupPersonaSaved'))
          loadPersonas()
          if (typeof props.onChanged === 'function') props.onChanged()
        }, function (err) { setPersonaBusy(false); setError(remoteErrorText(t, err, 'groupPersonaSaveFailed')) })
      }
      const restorePersona = function (p) {
        if (!p || personaBusy) return
        setPersonaBusy(true); setError(''); setNotice('')
        Promise.resolve().then(function () { return postJsonRemote(PERSONA_RESTORE_URL, { id: p.id }) }).then(function () {
          setPersonaBusy(false); setNotice(t('groupPersonaRestored')); loadPersonas()
          if (typeof props.onChanged === 'function') props.onChanged()
        }, function (err) { setPersonaBusy(false); setError(remoteErrorText(t, err, 'groupPersonaRestoreFailed')) })
      }
      const deletePersona = function (p) {
        if (!p || personaBusy) return
        setPersonaBusy(true); setError(''); setNotice('')
        Promise.resolve().then(function () { return postJsonRemote(PERSONA_DELETE_URL, { id: p.id }) }).then(function () {
          setPersonaBusy(false); setNotice(t('groupPersonaDeleted') + '；' + t('groupPersonaDeletedHint')); loadPersonas()
          if (typeof props.onChanged === 'function') props.onChanged()
        }, function (err) { setPersonaBusy(false); setError(remoteErrorText(t, err, 'groupPersonaDeleteFailed')) })
      }
      const togglePersonaEnabled = function (p) {
        if (!p || p.builtin || personaBusy) return
        setPersonaBusy(true); setError(''); setNotice('')
        Promise.resolve().then(function () {
          return postJsonRemote(PERSONA_SAVE_URL, { persona: { id: p.id, name: p.name, nickname: p.nickname || '', toneMode: p.toneMode, description: p.description || '', systemPrompt: p.systemPrompt, enabled: p.enabled === false } })
        }).then(function () {
          setPersonaBusy(false); setNotice(t('groupPersonaSaved')); loadPersonas()
          if (typeof props.onChanged === 'function') props.onChanged()
        }, function (err) { setPersonaBusy(false); setError(remoteErrorText(t, err, 'groupPersonaSaveFailed')) })
      }
      const rows = list.map(function (emp) {
        const provider = emp.provider || 'deepseek'
        return h('div', { key: 'emp-' + emp.id, className: 'ec-employee-card' },
          h('div', { className: 'ec-employee-head' },
            h(Avatar, { kind: groupMemberAvatarKind(emp), size: 24, alt: emp.displayName || emp.id }),
            h('span', { className: 'ec-group-dist-member-name' }, emp.displayName || emp.id),
            h('span', { className: 'ec-group-tag' }, groupProviderLabel(provider)),
            emp.builtin ? h('span', { className: 'ec-group-tag' }, '内置') : null,
            h('span', { className: 'ec-note' }, emp.enabled === false ? t('groupMemberDisabled') : t('groupDistEnabled'))),
            h('div', { className: 'ec-employee-meta' },
              h('div', { className: 'ec-note' }, 'ID：' + emp.id + (emp.modelId ? ' · 模型：' + emp.modelId : '')),
              h('div', { className: 'ec-note' }, t('groupEmployeesWorkPersona') + '：' + personaName(emp.personaIds && emp.personaIds.work) + ' · ' + t('groupEmployeesCasualPersona') + '：' + personaName(emp.personaIds && emp.personaIds.casual)),
            h('div', { className: 'ec-note' }, t('groupEmployeesReadonly')),
            (emp.defaultRoleName || emp.defaultPrompt) ? h('div', { className: 'ec-note' }, (emp.defaultRoleName || '') + (emp.defaultPrompt ? ' · ' + emp.defaultPrompt : '')) : null),
          h('div', { className: 'ec-employee-actions' },
            h('button', { type: 'button', className: 'ec-btn ec-employee-edit', disabled: busy, onClick: function () { startDraft(emp) } }, t('groupEmployeesEdit'))))
      })
      const personaOptionNodes = function (mode, selected) {
        const opts = [h('option', { key: 'persona-auto-' + mode, value: '' }, t('groupEmployeesPersonaAuto'))]
        const found = []
        ;(Array.isArray(personaList) ? personaList : []).forEach(function (p) {
          if (!p || p.toneMode !== mode) return
          if (p.enabled === false && p.id !== selected) return
          found.push(p.id)
          opts.push(h('option', { key: 'persona-' + p.id, value: p.id }, p.name || p.id))
        })
        if (selected && found.indexOf(selected) === -1) opts.push(h('option', { key: 'persona-missing-' + selected, value: selected }, selected + '（' + t('groupPersonaMissing') + '）'))
        return opts
      }
      const draftForm = draft ? h('div', { className: 'ec-employee-form' },
        h('div', { className: 'ec-group-dist-section-title' }, t('groupEmployeesEdit')),
        h('label', { className: 'ec-group-field' }, h('span', null, t('groupEmployeesId')),
          h('input', { type: 'text', className: 'ec-group-input', value: draft.id, disabled: true })),
        h('div', { className: 'ec-note' }, t('groupEmployeesIdHint')),
        h('label', { className: 'ec-group-field' }, h('span', null, t('groupEmployeesName')),
          h('input', { type: 'text', className: 'ec-group-input', value: draft.displayName, disabled: busy, maxLength: 40, onChange: function (e) { patchDraft({ displayName: e && e.target ? e.target.value : '' }) } })),
        h('div', { className: 'ec-note' }, t('groupEmployeesProvider') + '：' + groupProviderLabel(draft.provider) + (draft.builtin ? ' · ' + t('groupEmployeesReadonly') : '')),
        h('label', { className: 'ec-group-field' }, h('span', null, t('groupEmployeesModel')),
          h('input', { type: 'text', className: 'ec-group-input', value: draft.modelId, disabled: busy, maxLength: 80, onChange: function (e) { patchDraft({ modelId: e && e.target ? e.target.value : '' }) } })),
        h('div', { className: 'ec-note' }, t('groupEmployeesModelBuiltinHint')),
        h('label', { className: 'ec-group-field' }, h('span', null, t('groupEmployeesWorkPersona')),
          h('select', { className: 'ec-group-select ec-persona-select-work', value: draft.personaWork || '', disabled: busy, onChange: function (e) { patchDraft({ personaWork: e && e.target ? e.target.value : '' }) } }, personaOptionNodes('work', draft.personaWork || ''))),
        h('label', { className: 'ec-group-field' }, h('span', null, t('groupEmployeesCasualPersona')),
          h('select', { className: 'ec-group-select ec-persona-select-casual', value: draft.personaCasual || '', disabled: busy, onChange: function (e) { patchDraft({ personaCasual: e && e.target ? e.target.value : '' }) } }, personaOptionNodes('casual', draft.personaCasual || ''))),
        h('div', { className: 'ec-note' }, t('groupEmployeesPersonaHint')),
        h('label', { className: 'ec-group-field' }, h('span', null, t('groupEmployeesRole')),
          h('input', { type: 'text', className: 'ec-group-input', value: draft.defaultRoleName, disabled: busy, maxLength: 60, onChange: function (e) { patchDraft({ defaultRoleName: e && e.target ? e.target.value : '' }) } })),
        h('label', { className: 'ec-group-field' }, h('span', null, t('groupEmployeesPrompt')),
          h('textarea', { className: 'ec-textarea ec-group-dist-prompt', rows: 3, value: draft.defaultPrompt, disabled: busy, maxLength: 4000, onChange: function (e) { patchDraft({ defaultPrompt: e && e.target ? e.target.value : '' }) } })),
        h('label', { className: 'ec-group-check' }, h('input', { type: 'checkbox', checked: draft.enabled !== false, disabled: busy, onChange: function (e) { patchDraft({ enabled: !!(e && e.target && e.target.checked) }) } }), h('span', null, t('groupEmployeesEnabled'))),
        h('div', { className: 'ec-employee-actions' },
          h('button', { type: 'button', className: 'ec-btn ec-employee-cancel', disabled: busy, onClick: function () { setDraft(null); setError(''); setNotice('') } }, t('groupEmployeesCancel')),
          h('button', { type: 'button', className: 'ec-btn ec-btn--primary ec-employee-save', disabled: busy, onClick: saveDraft }, busy ? t('groupDistSaving') : t('groupEmployeesSave')))) : null
      const personaRows = (Array.isArray(personaList) ? personaList : []).map(function (p) {
        const builtin = p && p.builtin === true
        const tone = p && p.toneMode === 'casual' ? t('groupPersonaCasual') : t('groupPersonaWork')
        return h('div', { key: 'persona-' + p.id, className: 'ec-persona-card' },
          h('div', { className: 'ec-persona-head' },
            h('span', { className: 'ec-group-dist-member-name' }, p.name || p.id),
            h('span', { className: 'ec-group-tag' }, tone),
            h('span', { className: 'ec-group-tag' }, builtin ? t('groupPersonaBuiltin') : t('groupPersonaCustom')),
            p.nickname ? h('span', { className: 'ec-note' }, p.nickname) : null,
            p.enabled === false ? h('span', { className: 'ec-group-tag' }, t('groupPersonaDisabled')) : null),
          p.description ? h('div', { className: 'ec-note' }, p.description) : null,
          h('div', { className: 'ec-persona-preview' }, h('div', { className: 'ec-persona-prompt-preview' }, p.systemPrompt || '')),
          h('div', { className: 'ec-persona-actions' },
            h('button', { type: 'button', className: 'ec-btn ec-persona-edit', disabled: personaBusy, onClick: function () { startPersonaDraft(p, false) } }, t('groupPersonaEdit')),
            h('button', { type: 'button', className: 'ec-btn ec-persona-copy', disabled: personaBusy, onClick: function () { startPersonaDraft(p, true) } }, t('groupPersonaCopy')),
            builtin
              ? h('button', { type: 'button', className: 'ec-btn ec-persona-restore', disabled: personaBusy, onClick: function () { restorePersona(p) } }, t('groupPersonaRestore'))
              : h('button', { type: 'button', className: 'ec-btn ec-persona-enabled', disabled: personaBusy, onClick: function () { togglePersonaEnabled(p) } }, p.enabled === false ? t('groupPersonaEnabled') : t('groupPersonaDisabled')),
            builtin ? null : h('button', { type: 'button', className: 'ec-btn ec-persona-delete', disabled: personaBusy, onClick: function () { deletePersona(p) } }, t('groupPersonaDelete'))))
      })
      const personaDraftForm = personaDraft ? h('div', { className: 'ec-persona-form' },
        h('div', { className: 'ec-group-dist-section-title' }, personaDraft.editing ? t('groupPersonaEdit') : t('groupPersonaAdd')),
        h('label', { className: 'ec-group-field' }, h('span', null, t('groupPersonaName')),
          h('input', { type: 'text', className: 'ec-group-input', value: personaDraft.name, maxLength: 80, disabled: personaBusy, onChange: function (e) { patchPersonaDraft({ name: e && e.target ? e.target.value : '' }) } })),
        h('label', { className: 'ec-group-field' }, h('span', null, t('groupPersonaNickname')),
          h('input', { type: 'text', className: 'ec-group-input', value: personaDraft.nickname, maxLength: 30, disabled: personaBusy, onChange: function (e) { patchPersonaDraft({ nickname: e && e.target ? e.target.value : '' }) } })),
        h('label', { className: 'ec-group-field' }, h('span', null, t('groupPersonaTone')),
          h('select', { className: 'ec-group-select', value: personaDraft.toneMode, disabled: personaBusy || (personaDraft.editing && personaDraft.builtin), onChange: function (e) { patchPersonaDraft({ toneMode: e && e.target && e.target.value === 'casual' ? 'casual' : 'work' }) } },
            h('option', { key: 'tone-work', value: 'work' }, t('groupPersonaWork')),
            h('option', { key: 'tone-casual', value: 'casual' }, t('groupPersonaCasual')))),
        personaDraft.editing && personaDraft.builtin ? h('div', { className: 'ec-note' }, t('groupPersonaBuiltinToneReadonly')) : null,
        h('label', { className: 'ec-group-field' }, h('span', null, t('groupPersonaDescription')),
          h('input', { type: 'text', className: 'ec-group-input', value: personaDraft.description, maxLength: 300, disabled: personaBusy, onChange: function (e) { patchPersonaDraft({ description: e && e.target ? e.target.value : '' }) } })),
        h('label', { className: 'ec-group-field' }, h('span', null, t('groupPersonaSystemPrompt')),
          h('textarea', { className: 'ec-textarea ec-group-dist-prompt', rows: 6, value: personaDraft.systemPrompt, maxLength: 8000, disabled: personaBusy, onChange: function (e) { patchPersonaDraft({ systemPrompt: e && e.target ? e.target.value : '' }) } })),
        h('div', { className: 'ec-note' }, t('groupPersonaSystemPromptHint')),
        h('label', { className: 'ec-group-check' }, h('input', { type: 'checkbox', checked: personaDraft.enabled !== false, disabled: personaBusy || (personaDraft.editing && personaDraft.builtin), onChange: function (e) { patchPersonaDraft({ enabled: !!(e && e.target && e.target.checked) }) } }), h('span', null, t('groupPersonaEnabled'))),
        h('div', { className: 'ec-employee-actions' },
          h('button', { type: 'button', className: 'ec-btn ec-persona-cancel', disabled: personaBusy, onClick: function () { setPersonaDraft(null); setError(''); setNotice('') } }, t('groupPersonaCancel')),
          h('button', { type: 'button', className: 'ec-btn ec-btn--primary ec-persona-save', disabled: personaBusy, onClick: savePersonaDraft }, personaBusy ? t('groupDistSaving') : t('groupPersonaSave')))) : null
      const employeesTabUi = [
        rows.length ? h('div', { className: 'ec-employee-list' }, rows) : (!loading ? h('div', { className: 'ec-note' }, t('groupEmployeesEmpty')) : null),
        draftForm,
      ]
      const personasTabUi = [
        h('div', { className: 'ec-note' }, t('groupEmployeesPersonasHint')),
        !loading && !personaDraft ? h('div', { className: 'ec-employee-actions' },
          h('button', { type: 'button', className: 'ec-btn ec-btn--primary ec-persona-add', disabled: personaBusy, onClick: function () { startPersonaDraft(null, false) } }, t('groupPersonaAdd'))) : null,
        personaRows.length ? h('div', { className: 'ec-persona-list' }, personaRows) : (!loading ? h('div', { className: 'ec-note' }, t('groupPersonaEmpty')) : null),
        personaDraftForm,
      ]
      return h('div', { className: 'ec-drawer-layer' },
        h('div', { className: 'ec-drawer-mask', onClick: function () { if (!busy) props.onClose() } }),
        h('aside', { className: 'ec-drawer ec-employees-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('groupEmployeesTitle') },
          h('div', { className: 'ec-drawer-head' },
            h('div', { className: 'ec-drawer-headcol' },
              h('div', { className: 'ec-drawer-title' }, t('groupEmployeesTitle')),
              h('div', { className: 'ec-note' }, t('groupEmployeesHint'))),
            h('button', { type: 'button', className: 'ec-icon-btn ec-group-drawer-close', title: t('dismiss'), 'aria-label': t('dismiss'), disabled: busy, onClick: function () { if (!busy) props.onClose() } }, '✕')),
        h('div', { className: 'ec-drawer-body' },
          loading ? h('div', { className: 'ec-note' }, t('loading')) : null,
          error ? h('div', { className: 'ec-errorbar', role: 'alert' }, h('span', null, error)) : null,
          notice ? h('div', { className: 'ec-handoff-note', role: 'status' }, h('span', null, notice)) : null,
          h('div', { className: 'ec-employee-tabs', role: 'tablist' },
            h('button', { type: 'button', role: 'tab', 'aria-selected': managerTab === 'employees', className: 'ec-employee-tab' + (managerTab === 'employees' ? ' ec-employee-tab--active' : ''), onClick: function () { setManagerTab('employees'); setError(''); setNotice('') } }, t('groupEmployeesTabEmployees')),
            h('button', { type: 'button', role: 'tab', 'aria-selected': managerTab === 'personas', className: 'ec-employee-tab' + (managerTab === 'personas' ? ' ec-employee-tab--active' : ''), onClick: function () { setManagerTab('personas'); setError(''); setNotice(''); setDraft(null); loadPersonas() } }, t('groupEmployeesTabPersonas'))),
          managerTab === 'employees' ? employeesTabUi : personasTabUi)))
    }

    function EmployeeManagerDrawer(props) {
      const fallback = function (err, retry) {
        return h('div', { className: 'ec-drawer-layer' },
          h('div', { className: 'ec-drawer-mask', onClick: props.onClose }),
          h('aside', { className: 'ec-drawer ec-employees-drawer', role: 'dialog', 'aria-modal': 'true' },
            h('div', { className: 'ec-drawer-head' }, h('div', { className: 'ec-drawer-title' }, (props.t && props.t('groupEmployeesTitle')) || '成员管理')),
            h('div', { className: 'ec-errorbar', role: 'alert' }, h('span', null, String((err && err.message) || err || ''))),
            typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-btn', onClick: retry }, props.t && props.t('retry')) : null))
      }
      return h(EcErrorBoundary, { renderFallback: fallback }, h(EmployeeManagerDrawerInner, props))
    }

    function groupMemoryKindKey(kind) {
      switch (kind) {
        case 'task': return 'groupMemoryKindTask'
        case 'fact': return 'groupMemoryKindFact'
        case 'decision': return 'groupMemoryKindDecision'
        case 'preference': return 'groupMemoryKindPreference'
        case 'profile': return 'groupMemoryKindProfile'
        case 'habit': return 'groupMemoryKindHabit'
        case 'rule': return 'groupMemoryKindRule'
        default: return 'groupMemoryKindNote'
      }
    }

    function GroupMemoryDrawerInner(props) {
      const t = props.t
      const groupId = props.groupId || ''
      const memPair = useState([])
      const memories = memPair[0]
      const setMemories = memPair[1]
      const loadPair = useState(false)
      const loading = loadPair[0]
      const setLoading = loadPair[1]
      const errPair = useState('')
      const error = errPair[0]
      const setError = errPair[1]
      const actErrPair = useState('')
      const actionError = actErrPair[0]
      const setActionError = actErrPair[1]
      const noticePair = useState('')
      const notice = noticePair[0]
      const setNotice = noticePair[1]
      const tabPair = useState('group')
      const tab = tabPair[0]
      const setTab = tabPair[1]
      const searchPair = useState('')
      const search = searchPair[0]
      const setSearch = searchPair[1]
      const editorPair = useState(null)
      const editor = editorPair[0]
      const setEditor = editorPair[1]
      const editorErrPair = useState('')
      const editorError = editorErrPair[0]
      const setEditorError = editorErrPair[1]
      const savingPair = useState(false)
      const saving = savingPair[0]
      const setSaving = savingPair[1]
      const workingPair = useState('')
      const workingId = workingPair[0]
      const setWorkingId = workingPair[1]
      const listNoncePair = useState(0)
      const listNonce = listNoncePair[0]
      const setListNonce = listNoncePair[1]
      const lastSeedRef = useRef('')
      useEffect(function () {
      setMemories([]); setEditor(null); setTab('group'); setSearch(''); setError(''); setActionError(''); setNotice(''); lastSeedRef.current = ''
      }, [groupId])
      useEffect(function () {
        if (!props.open || !groupId) return undefined
        let alive = true
        setLoading(true); setError('')
        getJsonSameOrigin(GROUP_MEMORY_LIST_URL + '?group_id=' + encodeURIComponent(groupId)).then(function (json) {
          if (!alive) return
      setMemories(Array.isArray(json.memories) ? json.memories : [])
      setLoading(false)
        }, function (err) {
          if (!alive) return
          setLoading(false)
          setError(remoteErrorText(t, err, 'groupMemoryLoadFailed'))
        })
        return function () { alive = false }
      }, [props.open, groupId, listNonce])
      useEffect(function () {
        if (!props.open || !props.seed) return
        const seed = props.seed
        const key = String(seed.__key || '')
        if (key && key === lastSeedRef.current) return
        lastSeedRef.current = key
        setTab('group')
        setEditorError(''); setNotice(''); setActionError('')
        setEditor({
          id: '', kind: seed.kind || 'note', title: seed.title || '', content: seed.content || '',
          tagsText: seed.tagsText || '', scope: seed.scope || ('group:' + groupId), pinned: false, confidence: 'confirmed',
          slot: '', groupExposure: 'allow', exposureDirty: false,
        })
      }, [props.open, props.seed, groupId])
      useEffect(function () {
        const onKey = function (e) { if (e && e.key === 'Escape' && !saving) { try { props.onClose() } catch (e2) { /* ignore */ } } }
        if (typeof document !== 'undefined') document.addEventListener('keydown', onKey)
        return function () { if (typeof document !== 'undefined') document.removeEventListener('keydown', onKey) }
      }, [saving, props.onClose])
      const allowed = memories.filter(function (m) { return m && groupMemoryScopeAllowed(m, groupId) })
      const groupScope = 'group:' + groupId
      // Tabs are mutually exclusive: "关于你" only owns global profile/habit/rule;
      // "本群" shows every kind scoped to the current group (including a
      // group-scoped profile/habit/rule entry), "全局" excludes profile kinds.
      const tabbed = allowed.filter(function (m) {
        if (tab === 'profile') return m.scope === 'global' && groupMemoryKindIsProfile(m.kind)
        if (tab === 'global') return m.scope === 'global' && !groupMemoryKindIsProfile(m.kind)
        return m.scope === groupScope
      })
      const q = search.trim().toLowerCase()
      const shown = !q ? tabbed : tabbed.filter(function (m) {
        const hay = String(m.title || '') + ' ' + String(m.content || '') + ' ' + (Array.isArray(m.tags) ? m.tags.join(' ') : '')
        return hay.toLowerCase().indexOf(q) !== -1
      })
      const reloadList = function () { setListNonce(function (v) { return v + 1 }) }
      const changed = function () { if (typeof props.onChanged === 'function') props.onChanged() }
      const openNew = function () {
        setActionError(''); setNotice(''); setEditorError('')
        const fromProfile = tab === 'profile'
        setEditor({
          id: '', kind: fromProfile ? 'profile' : 'note', title: '', content: '', tagsText: '',
          scope: (fromProfile || !groupId) ? 'global' : groupScope, pinned: false, confidence: 'confirmed',
          slot: '', groupExposure: 'allow', exposureDirty: false,
        })
      }
      const openEdit = function (m) {
        setActionError(''); setNotice(''); setEditorError('')
        setEditor({
          id: m.id, kind: typeof m.kind === 'string' && GROUP_MEMORY_KINDS.indexOf(m.kind) !== -1 ? m.kind : 'note',
          title: m.title || '', content: m.content || '',
          tagsText: Array.isArray(m.tags) ? m.tags.join(', ') : '',
          scope: m.scope === 'global' ? 'global' : groupScope,
          pinned: m.pinned === true,
          confidence: groupMemoryConfidence(m),
          slot: groupMemorySlotOf(m),
          groupExposure: groupMemoryExposureOf(m),
          exposureDirty: false,
        })
      }
      const patchEditor = function (patch) { setEditor(function (prev) { return prev ? Object.assign({}, prev, patch) : prev }) }
      const applySkillTemplate = function () {
        patchEditor({
          scope: 'global', kind: 'note', pinned: true,
          title: '技能索引',
          content: '技能名：<name>\n适用场景：<何时触发>\n入口路径：<SKILL.md 绝对或工作区路径>',
        })
        setEditorError('')
      }
      const saveEditor = function () {
        if (!editor || saving) return
        const title = String(editor.title || '').replace(/\s+/g, ' ').trim()
        const content = String(editor.content || '').trim()
        const tags = groupParseList(editor.tagsText)
        let localError = ''
        if (!title || title.length > 120) localError = t('groupMemoryTitleInvalid', { max: 120 })
        else if (!content || content.length > 4000) localError = t('groupMemoryContentInvalid', { max: 4000 })
        else if (GROUP_MEMORY_KINDS.indexOf(editor.kind) === -1) localError = t('groupMemoryKindInvalid')
        else if (tags.length > 10) localError = t('groupMemoryTagsTooMany', { max: 10 })
        else if (tags.some(function (x) { return x.length > 40 })) localError = t('groupMemoryTagTooLong', { max: 40 })
        else if (editor.scope !== 'global' && editor.scope !== groupScope) localError = t('groupMemoryScopeInvalid')
        const slot = String(editor.slot || '').trim().toLowerCase().replace(/\s+/g, '-')
        if (!localError && slot && !/^[a-z0-9][a-z0-9_.-]{0,63}$/.test(slot)) localError = t('groupMemorySlotInvalid')
        if (localError) { setEditorError(localError); return }
        const payload = {
          group_id: groupId, scope: editor.scope === 'global' ? 'global' : groupScope,
          kind: editor.kind, title: title, content: content, tags: tags, pinned: !!editor.pinned,
        }
        if (slot) payload.slot = slot
        else if (editor.id) payload.slot = ''
        // Visibility is only sent when the user explicitly changed the switch:
        // an untouched sensitive entry falls back to the Host's default-block
        // rule instead of silently carrying an old "allow" forward.
        if (editor.exposureDirty === true) payload.groupExposure = editor.groupExposure === 'block' ? 'block' : 'allow'
        // New human-authored memories are explicitly confirmed. Editing an
        // existing entry omits confidence so the backend keeps its original
        // value (inferred stays inferred until the explicit Confirm action).
        if (!editor.id) payload.confidence = 'confirmed'
        if (editor.id) payload.id = editor.id
        setSaving(true); setEditorError(''); setActionError(''); setNotice('')
        Promise.resolve().then(function () { return props.onSaveMemory(payload) }).then(function (saved) {
          setSaving(false); setEditor(null)
          const blockedSaved = !!(saved && saved.groupExposure === 'block')
          setNotice(t(blockedSaved ? 'groupMemorySavedBlocked' : 'groupMemorySaved'))
          reloadList(); changed()
        }, function (err) {
          setSaving(false); setEditorError(remoteErrorText(t, err, 'groupMemorySaveFailed'))
        })
      }
      const togglePin = function (m) {
        if (workingId) return
        setWorkingId('pin:' + m.id); setActionError(''); setNotice('')
        const payload = {
          id: m.id, group_id: groupId, scope: m.scope, kind: m.kind, title: m.title || '',
          content: m.content || '', tags: Array.isArray(m.tags) ? m.tags.slice() : [], pinned: m.pinned !== true,
        }
        Promise.resolve().then(function () { return props.onSaveMemory(payload) }).then(function () {
          setWorkingId(''); setNotice(t(m.pinned ? 'groupMemoryUnpinned' : 'groupMemoryPinned'))
          reloadList(); changed()
        }, function (err) {
          setWorkingId(''); setActionError(remoteErrorText(t, err, 'groupMemoryPinFailed'))
        })
      }
      const confirmMemory = function (m) {
        if (workingId) return
        setWorkingId('confirm:' + m.id); setActionError(''); setNotice('')
        // Backend supports partial updates by id; only id + confidence on wire.
        const payload = { id: m.id, confidence: 'confirmed' }
        Promise.resolve().then(function () { return props.onSaveMemory(payload) }).then(function () {
          setWorkingId('')
          setMemories(function (prev) { return (prev || []).map(function (x) { return x && x.id === m.id ? Object.assign({}, x, { confidence: 'confirmed' }) : x }) })
          setNotice(t('groupMemoryConfirmed'))
          reloadList(); changed()
        }, function (err) {
          setWorkingId(''); setActionError(remoteErrorText(t, err, 'groupMemoryConfirmFailed'))
        })
      }
      const deleteMemory = function (m) {
        if (workingId) return
        setWorkingId('del:' + m.id); setActionError(''); setNotice('')
        Promise.resolve().then(function () { return props.onDeleteMemory(m.id) }).then(function () {
          setWorkingId(''); setNotice(t('groupMemoryDeleted'))
          if (editor && editor.id === m.id) setEditor(null)
          reloadList(); changed()
        }, function (err) {
        setWorkingId(''); setActionError(remoteErrorText(t, err, 'groupMemoryDeleteFailed'))
      })
      }
      const renderCard = function (m) {
        const source = m.source && typeof m.source === 'object' ? m.source : {}
        const srcParts = []
        const originKey = groupMemoryOriginKey(source.origin)
        if (originKey) srcParts.push(t(originKey))
        if (typeof source.groupId === 'string' && source.groupId) srcParts.push(source.groupId === groupId ? t('groupMemoryThisGroup') : source.groupId)
        if (typeof source.memberId === 'string' && source.memberId) srcParts.push(source.memberId === 'gemini' ? 'Gemini' : 'DeepSeek')
        if (typeof source.channel === 'string' && source.channel) srcParts.push(GROUP_channelLabel(t, source.channel) || source.channel)
        if (typeof source.botId === 'string' && source.botId) srcParts.push('BOT ' + source.botId.slice(0, 40))
        const timeRaw = source.createdAt || source.time || m.updatedAt || m.createdAt
        const timeText = timeRaw ? fmtTime(timeRaw) : ''
        if (timeText) srcParts.push(timeText)
        const tags = Array.isArray(m.tags) ? m.tags : []
        const confidence = groupMemoryConfidence(m)
        const inferred = confidence === 'inferred'
        const exposure = groupMemoryExposureOf(m)
        const slotVal = groupMemorySlotOf(m)
        return h('div', { key: 'mem-' + m.id, className: 'ec-group-memory-card' + (m.pinned ? ' ec-group-memory-card--pinned' : '') },
          h('div', { className: 'ec-group-memory-head' },
            h('span', { className: 'ec-group-memory-title' }, m.title || ''),
            h('span', { className: 'ec-group-tag' }, t(groupMemoryKindKey(m.kind))),
            h('span', { className: 'ec-group-tag' }, t(m.scope === 'global' ? 'groupMemoryGlobal' : 'groupMemoryThisGroup')),
            h('span', { className: 'ec-group-tag ec-group-tag--' + confidence }, t(inferred ? 'groupMemoryConfidenceInferred' : 'groupMemoryConfidenceConfirmed')),
            h('span', { className: 'ec-group-tag ' + (exposure === 'block' ? 'ec-group-tag--blocked' : 'ec-group-tag--exposed') }, t(exposure === 'block' ? 'groupMemoryExposureBlock' : 'groupMemoryExposureAllow')),
            slotVal ? h('span', { className: 'ec-group-tag' }, t('groupMemorySlotTag', { slot: slotVal })) : null,
            m.auto === true ? h('span', { className: 'ec-group-tag ec-group-tag--auto' }, t('groupMemoryAuto')) : null,
            m.pinned === true ? h('span', { className: 'ec-group-tag ec-group-tag--pinned' }, t('groupMemoryPinnedTag')) : null),
          h(CollapsibleText, { t: t, text: typeof m.content === 'string' ? m.content : '', className: 'ec-group-memory-content' }),
          tags.length ? h('div', { className: 'ec-group-memory-tags' }, tags.map(function (tag, i) { return h('span', { key: 't-' + i, className: 'ec-group-tag' }, '#' + tag) })) : null,
          srcParts.length ? h('div', { className: 'ec-group-memory-source' }, t('groupMemorySourceLabel') + '：' + srcParts.join(' · ')) : null,
          h('div', { className: 'ec-group-memory-actions' },
            inferred ? h('button', { type: 'button', className: 'ec-link ec-group-memory-confirm', disabled: !!workingId, onClick: function () { confirmMemory(m) } }, workingId === 'confirm:' + m.id ? t('groupMemoryConfirming') : t('groupMemoryConfirm')) : null,
            h('button', { type: 'button', className: 'ec-link', disabled: !!workingId, onClick: function () { togglePin(m) } }, m.pinned ? t('groupMemoryUnpin') : t('groupMemoryPin')),
            h('button', { type: 'button', className: 'ec-link', disabled: !!workingId, onClick: function () { openEdit(m) } }, t('groupMemoryEdit')),
            h('button', { type: 'button', className: 'ec-link ec-group-danger-link', title: t('groupMemoryDeleteHint'), disabled: !!workingId, onClick: function () { deleteMemory(m) } }, workingId === 'del:' + m.id ? t('groupMemoryDeleting') : t('groupMemoryDelete'))))
      }
      let listBody
      if (!memories.length && loading) listBody = h('div', { className: 'ec-group-pane-state' }, h(Spinner, { small: true }), h('span', null, t('groupMemoriesLoading')))
      else if (!memories.length && error) listBody = h('div', { className: 'ec-errorbar', role: 'alert' }, h('span', null, error), h('button', { type: 'button', className: 'ec-link', onClick: reloadList }, t('retry')))
      else {
        listBody = [
          error ? h('div', { key: 'err', className: 'ec-errorbar', role: 'alert' }, h('span', null, error), h('button', { type: 'button', className: 'ec-link', onClick: reloadList }, t('retry'))) : null,
          loading ? h('div', { key: 'loading', className: 'ec-note' }, t('groupMemoriesLoading')) : null,
        shown.length ? shown.map(renderCard) : h('div', { key: 'empty', className: 'ec-group-pane-state ec-group-pane-empty' },
          h('div', { className: 'ec-empty-title' }, t('groupMemoryEmpty')),
          h('div', { className: 'ec-empty-hint' }, t('groupMemoryEmptyHint'))),
        ]
      }
      const scopeOptions = groupId
        ? [{ value: groupScope, label: t('groupMemoryThisGroup') }, { value: 'global', label: t('groupMemoryGlobal') }]
        : [{ value: 'global', label: t('groupMemoryGlobal') }]
      const editorUi = editor ? h('div', { className: 'ec-group-memory-editor' },
        h('div', { className: 'ec-group-memory-editor-title' }, editor.id ? t('groupMemoryEditTitle') : t('groupMemoryNewTitle')),
        h('label', { className: 'ec-group-field' }, h('span', null, t('groupMemoryKindLabel')),
          h('select', { className: 'ec-group-select', value: editor.kind, disabled: saving, onChange: function (e) {
            const kind = e && e.target ? e.target.value : 'note'
            const patch = { kind: kind }
            // Choosing a user-profile kind defaults its scope to global (the
            // user may still explicitly switch the scope back to this group).
            if (groupMemoryKindIsProfile(kind)) patch.scope = 'global'
            patchEditor(patch)
          } },
            GROUP_MEMORY_KINDS.map(function (k) { return h('option', { key: k, value: k }, t(groupMemoryKindKey(k))) }))),
        groupMemoryKindIsProfile(editor.kind) ? h('div', { className: 'ec-note ec-group-memory-profile-editor-hint' }, t('groupMemoryProfileEditorHint')) : null,
        editor.id && editor.confidence === 'inferred' ? h('div', { className: 'ec-note ec-group-memory-profile-editor-hint' }, t('groupMemoryInferredEditHint')) : null,
        h('div', { className: 'ec-group-memory-skill-row' },
          h('button', { type: 'button', className: 'ec-btn ec-group-memory-skill-template', disabled: saving, onClick: applySkillTemplate }, t('groupMemorySkillTemplate')),
          h('span', { className: 'ec-group-memory-skill-hint' }, t('groupMemorySkillTemplateHint'))),
        h('label', { className: 'ec-group-field' }, h('span', null, t('groupMemorySlotLabel')),
          h('input', { type: 'text', className: 'ec-group-input', value: editor.slot || '', maxLength: 64, disabled: saving, placeholder: t('groupMemorySlotPlaceholder'), onChange: function (e) { patchEditor({ slot: e && e.target ? e.target.value : '' }) } })),
        h('label', { className: 'ec-group-check' }, h('input', { type: 'checkbox', checked: editor.groupExposure !== 'block', disabled: saving, onChange: function (e) { patchEditor({ groupExposure: (e && e.target && e.target.checked) ? 'allow' : 'block', exposureDirty: true }) } }), h('span', null, t('groupMemoryExposureLabel'))),
        h('div', { className: 'ec-note ec-group-memory-exposure-hint' }, t('groupMemoryExposureHint')),
        h('label', { className: 'ec-group-field' }, h('span', null, t('groupMemoryTitleLabel')),
          h('input', { type: 'text', className: 'ec-group-input', value: editor.title, maxLength: 120, disabled: saving, onChange: function (e) { patchEditor({ title: e && e.target ? e.target.value : '' }) } })),
        h('label', { className: 'ec-group-field' }, h('span', null, t('groupMemoryContentLabel')),
          h('textarea', { className: 'ec-textarea ec-group-memory-textarea', rows: 5, value: editor.content, maxLength: 4000, disabled: saving, onChange: function (e) { patchEditor({ content: e && e.target ? e.target.value : '' }) } })),
        h('label', { className: 'ec-group-field' }, h('span', null, t('groupMemoryTagsLabel')),
          h('input', { type: 'text', className: 'ec-group-input', value: editor.tagsText, disabled: saving, placeholder: t('groupMemoryTagsPlaceholder'), onChange: function (e) { patchEditor({ tagsText: e && e.target ? e.target.value : '' }) } })),
            h('label', { className: 'ec-group-field' }, h('span', null, t('groupMemoryScopeField')),
          h('select', { className: 'ec-group-select', value: editor.scope, disabled: saving, onChange: function (e) { const v = e && e.target ? e.target.value : 'global'; patchEditor({ scope: v === 'global' ? 'global' : groupScope }) } },
            scopeOptions.map(function (o) { return h('option', { key: o.value, value: o.value }, o.label) }))),
        h('label', { className: 'ec-group-check' }, h('input', { type: 'checkbox', checked: !!editor.pinned, disabled: saving, onChange: function (e) { patchEditor({ pinned: !!(e && e.target && e.target.checked) }) } }), h('span', null, t('groupMemoryPinnedEditor'))),
        h('div', { className: 'ec-note ec-group-memory-pinned-hint' }, t('groupMemoryPinnedHint')),
        editorError ? h('div', { className: 'ec-errorbar', role: 'alert' }, h('span', null, editorError)) : null,
        h('div', { className: 'ec-group-memory-editor-actions' },
          h('button', { type: 'button', className: 'ec-btn', disabled: saving, onClick: function () { setEditor(null); setEditorError('') } }, t('cancel')),
          h('button', { type: 'button', className: 'ec-btn ec-btn--primary', disabled: saving, onClick: saveEditor }, saving ? t('groupMemorySaving') : t('groupMemorySave')))) : null
      return h('div', { className: 'ec-drawer-layer' },
        h('div', { className: 'ec-drawer-mask', onClick: function () { if (!saving) props.onClose() } }),
        h('aside', { className: 'ec-drawer ec-group-drawer ec-group-memory-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('groupMemoryTitle') },
          h('div', { className: 'ec-drawer-head' },
            h('div', { className: 'ec-drawer-headcol' },
              h('div', { className: 'ec-drawer-title' }, t('groupMemoryTitle')),
              h('div', { className: 'ec-note' }, t('groupMemoryHint'))),
            h('button', { type: 'button', className: 'ec-icon-btn ec-group-drawer-close', title: t('dismiss'), 'aria-label': t('dismiss'), disabled: saving, onClick: function () { if (!saving) props.onClose() } }, '✕')),
          h('div', { className: 'ec-drawer-body' },
            h('div', { className: 'ec-group-memory-toolbar' },
              h('div', { className: 'ec-group-memory-tabs', role: 'tablist' },
                h('button', { type: 'button', role: 'tab', 'aria-selected': tab === 'group', className: 'ec-group-memory-tab' + (tab === 'group' ? ' ec-group-memory-tab--active' : ''), onClick: function () { setTab('group') } }, t('groupMemoryTabGroup')),
                h('button', { type: 'button', role: 'tab', 'aria-selected': tab === 'global', className: 'ec-group-memory-tab' + (tab === 'global' ? ' ec-group-memory-tab--active' : ''), onClick: function () { setTab('global') } }, t('groupMemoryTabGlobal')),
                h('button', { type: 'button', role: 'tab', 'aria-selected': tab === 'profile', className: 'ec-group-memory-tab' + (tab === 'profile' ? ' ec-group-memory-tab--active' : ''), onClick: function () { setTab('profile') } }, t('groupMemoryTabProfile'))),
              h('button', { type: 'button', className: 'ec-btn ec-group-memory-new', disabled: loading || saving, onClick: openNew }, '+ ' + t('groupMemoryNew'))),
            tab === 'profile' ? h('div', { className: 'ec-note ec-group-memory-profile-note', role: 'note' }, t('groupMemoryProfileNote')) : null,
            h('input', { type: 'text', className: 'ec-group-input ec-group-memory-search', value: search, placeholder: t('groupMemorySearchPlaceholder'), 'aria-label': t('groupMemorySearchPlaceholder'), onChange: function (e) { setSearch(e && e.target ? e.target.value : '') } }),
            notice ? h('div', { className: 'ec-handoff-note', role: 'status' }, h('span', null, notice)) : null,
            actionError ? h('div', { className: 'ec-errorbar', role: 'alert' }, h('span', null, actionError)) : null,
            editorUi,
            h('div', { className: 'ec-group-memory-list' }, listBody),
            h('div', { className: 'ec-note ec-group-memory-footer' }, t('groupMemoryFooter')))))
    }

    function GroupMemoryDrawer(props) {
      const t = props.t
      if (!props.open) return null
      const fallback = function (err, retry) {
        return h('div', { className: 'ec-drawer-layer' },
          h('div', { className: 'ec-drawer-mask', onClick: props.onClose }),
          h('aside', { className: 'ec-drawer ec-group-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('groupMemoryTitle') },
            h('div', { className: 'ec-drawer-head' },
              h('div', { className: 'ec-drawer-title' }, t('groupMemoryTitle')),
              h('button', { type: 'button', className: 'ec-icon-btn ec-group-drawer-close', title: t('dismiss'), 'aria-label': t('dismiss'), onClick: props.onClose }, '✕')),
            h('div', { className: 'ec-drawer-body' },
              h('div', { className: 'ec-errorbar', role: 'alert' }, h('span', null, t('groupMemoryError', { msg: String((err && err.message) || err || '') })), typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))))
      }
      return h(EcErrorBoundary, { renderFallback: fallback }, h(GroupMemoryDrawerInner, props))
    }

    // v20 Phase 2: collapsible per-employee DM progress card shown in the group
    // stream between historical messages and activeRun/terminalRun.
    function GroupDmProgressCard(props) {
      const t = props.t
      const item = props.item && typeof props.item === 'object' ? props.item : null
      const expPair = useState(false)
      const expanded = expPair[0]
      const setExpanded = expPair[1]
      if (!item) return null
      const emp = typeof item.employee === 'string' && item.employee ? item.employee : 'deepseek'
      const displayName = typeof item.displayName === 'string' && item.displayName ? item.displayName : emp
      const turnCount = Number(item.turnCount) || 0
      const turns = Array.isArray(item.turns) ? item.turns : []
      const hasTurns = turns.length > 0
      const latestSummary = typeof item.latestSummary === 'string' ? item.latestSummary : ''
      const timeLabel = item.latestAt ? fmtTime(item.latestAt) : ''
      return h('div', { className: 'ec-dm-progress-card', 'data-employee': emp },
        h('div', { className: 'ec-dm-progress-row' },
          h('span', { className: 'ec-dm-progress-name' }, displayName),
          h('span', { className: 'ec-dm-progress-badge' }, t('groupDmProgressTurns', { n: turnCount })),
          item.running === true ? h('span', { className: 'ec-dm-progress-running' }, t('groupDmProgressRunning')) : null,
          timeLabel ? h('span', { className: 'ec-dm-progress-time' }, timeLabel) : null,
          h('div', { className: 'ec-dm-progress-actions' },
            typeof props.onOpenMemberDm === 'function' ? h('button', {
              type: 'button', className: 'ec-link ec-group-open-dm',
              onClick: function () { props.onOpenMemberDm(emp) },
            }, t('groupOpenMemberDmView')) : null,
            hasTurns ? h('button', {
              type: 'button', className: 'ec-dm-progress-toggle',
              'aria-expanded': expanded ? 'true' : 'false',
              title: t(expanded ? 'groupDmProgressCollapse' : 'groupDmProgressExpand'),
              onClick: function () { setExpanded(function (v) { return !v }) },
            }, expanded ? '▾' : '▸') : null)),
        !expanded && latestSummary ? h('div', { className: 'ec-dm-progress-summary' }, latestSummary) : null,
        expanded && hasTurns ? h('div', { className: 'ec-dm-progress-turns' },
          turns.map(function (turn, idx) {
            if (!turn || typeof turn !== 'object') return null
            const key = turn.id ? String(turn.id) : ('turn-' + idx)
            const uTxt = typeof turn.userText === 'string' ? turn.userText : ''
            const rTxt = typeof turn.replyText === 'string' ? turn.replyText : ''
            return h('div', { key: key, className: 'ec-dm-progress-turn' },
              uTxt ? h('div', { className: 'ec-dm-progress-turn-q' }, t('groupDmProgressQ') + uTxt) : null,
              rTxt ? h('div', { className: 'ec-dm-progress-turn-a' }, t('groupDmProgressA') + rTxt) : null)
          })) : null)
    }

    function GroupDmProgressSection(props) {
      const t = props.t
      const dm = props.dmProgress && typeof props.dmProgress === 'object' ? props.dmProgress : null
      const items = dm && Array.isArray(dm.items) ? dm.items.filter(function (x) { return x && Number(x.turnCount) > 0 }) : []
      if (!items.length) return null
      const loading = !!(dm && dm.loading)
      const partial = !!(dm && dm.partial)
      return h('section', { className: 'ec-dm-progress', 'aria-label': t('groupDmProgressTitle') },
        h('div', { className: 'ec-dm-progress-head' },
          h('span', { className: 'ec-dm-progress-title' }, t('groupDmProgressTitle')),
          h('div', { className: 'ec-dm-progress-meta' },
            partial ? h('span', { className: 'ec-dm-progress-partial' }, t('groupDmProgressPartial')) : null,
            typeof props.onRefresh === 'function' ? h('button', {
              type: 'button', className: 'ec-link', disabled: loading,
              onClick: props.onRefresh,
            }, loading ? t('groupDmProgressRefreshing') : t('groupDmProgressRefresh')) : null)),
        items.map(function (item, idx) {
          const key = (item.employee || item.memberId || 'emp') + '-' + idx
          return h(GroupDmProgressCard, { key: key, t: t, item: item, onOpenMemberDm: props.onOpenMemberDm })
        }))
    }

    function GroupWorkspace(props) {
      const t = props.t
      const group = props.group && typeof props.group === 'object' ? props.group : null
      const groupId = group && typeof group.id === 'string' ? group.id : ''
      const messages = group && Array.isArray(group.messages) ? group.messages : []
      const activeRuns = groupActiveRunsOf(group)
      const activeRun = activeRuns.length ? activeRuns[0] : null
      const activeBusyMembers = groupActiveBusyMembers(activeRuns)
      const runs = group && Array.isArray(group.runs) ? group.runs : []
      const latestRun = runs.length ? runs[runs.length - 1] : null
      // A finished multi-member run with >=2 successful replies stays visible so
      // the on-demand "整合本轮" button is reachable even when synthesis is OFF.
      const latestDoneIntegrable = !!latestRun && latestRun.status === 'done'
        && Array.isArray(latestRun.called) && latestRun.called.length >= 2
        && (Array.isArray(latestRun.members) ? latestRun.members : []).filter(function (m) {
          return m && m.status === 'done' && typeof m.text === 'string' && m.text.trim()
        }).length >= 2
      const terminalRun = !activeRuns.length && latestRun && (latestRun.status === 'failed' || latestRun.status === 'cancelled' || latestRun.status === 'partial' || latestDoneIntegrable) ? latestRun : null
      const modelMembers = groupModelMembers(group)
      const groupCodes = props.groupCodes && typeof props.groupCodes.get === 'function' ? props.groupCodes : new Map()
      const claimErrors = props.groupClaimErrors && typeof props.groupClaimErrors.get === 'function' ? props.groupClaimErrors : new Map()
      const needsTick = !!activeRun || groupCodes.size > 0 || messages.some(function (m) { return m && m.autoHandoff && m.autoHandoff.state === 'countdown' })
      const tickNow = useNow(!!needsTick)
      const now = needsTick ? tickNow : Date.now()
      const distPair = useState(false)
      const distOpen = distPair[0]
      const setDistOpen = distPair[1]
      const empOpenPair = useState(false)
      const empOpen = empOpenPair[0]
      const setEmpOpen = empOpenPair[1]
      const memPair = useState(false)
      const memOpen = memPair[0]
      const setMemOpen = memPair[1]
      const seedPair = useState(null)
      const rememberSeed = seedPair[0]
      const setRememberSeed = seedPair[1]
      const composerFillPair = useState(null)
      const composerFill = composerFillPair[0]
      const setComposerFill = composerFillPair[1]
      const cancelPair = useState(false)
      const canceling = cancelPair[0]
      const setCanceling = cancelPair[1]
      const citedPair = useState([])
      const citedMessages = citedPair[0]
      const setCitedMessages = citedPair[1]
      const citeNoticePair = useState('')
      const citeNotice = citeNoticePair[0]
      const setCiteNotice = citeNoticePair[1]
      const citedIds = citedMessages.map(function (x) { return x && x.id }).filter(Boolean)
      useEffect(function () { setCitedMessages([]); setCiteNotice('') }, [groupId])
      const toggleCitation = function (msgOrRef) {
        const next = groupUpdateCitations(citedMessages, msgOrRef, GROUP_CITED_MAX)
        if (next.action === 'limit') {
          setCiteNotice(t('groupCiteMax', { max: GROUP_CITED_MAX }))
          return
        }
        if (next.action === 'none') return
        setCiteNotice('')
        setCitedMessages(next.items)
      }
      const removeCitation = function (id) {
        setCitedMessages(function (prev) { return prev.filter(function (x) { return !x || x.id !== id }) })
        setCiteNotice('')
      }
      const actionErrPair = useState('')
      const actionError = actionErrPair[0]
      const setActionError = actionErrPair[1]
      // v4 G4.1 toneMode (work/casual) local UI state. The selected group prop
      // stays the source of truth after the refreshed snapshot arrives; the
      // short-lived override only bridges the gap on successful switch so an
      // in-flight old snapshot can never visually roll the active mode back.
      const toneSwitchingPair = useState(false)
      const toneSwitching = toneSwitchingPair[0]
      const setToneSwitching = toneSwitchingPair[1]
      const toneOverridePair = useState('')
      const toneOverride = toneOverridePair[0]
      const setToneOverride = toneOverridePair[1]
      const toneErrPair = useState('')
      const toneError = toneErrPair[0]
      const setToneError = toneErrPair[1]
      const toneNoticePair = useState('')
      const toneNotice = toneNoticePair[0]
      const setToneNotice = toneNoticePair[1]
      const toneSeqRef = useRef(0)
      const toneLockRef = useRef(false)
      const toneGidRef = useRef(groupId)
      toneGidRef.current = groupId
      const toneMode = toneOverride || groupToneModeOf(group)
      const lookupPair = useState({ groupId: '', list: null, loading: false, error: '' })
      const lookup = lookupPair[0]
      const setLookup = lookupPair[1]
      const streamRef = useRef(null)
      const nearBottomRef = useRef(true)
      const anchorPair = useState(null)
      const anchorHighlight = anchorPair[0]
      const setAnchorHighlight = anchorPair[1]
      const jumpPair = useState(false)
      const showJump = jumpPair[0]
      const setShowJump = jumpPair[1]
      const lookupValid = !!groupId && lookup.groupId === groupId
      const contentSig = messages.map(function (m) {
        if (!m) return ''
        return [m.id || '', m.role || '', m.text || '', m.memberId || ''].join('\u0001')
      }).join('\u0002') + '\u0003' + (activeRun ? [activeRun.id, activeRun.status || '', (activeRun.members || []).map(function (m) { return [m && m.memberId, m && m.status, m && m.text, m && m.error, m && m.waitReason].join(':') }).join('|'), activeRun.synthesis ? (activeRun.synthesis.status || '') + ':' + (activeRun.synthesis.text || '') + ':' + (activeRun.synthesis.error || '') : ''].join('\u0004') : '') + '\u0003' + (terminalRun ? [terminalRun.id, terminalRun.status || ''].join(':') : '') + '\u0003' + Array.from(groupCodes.keys()).join(',') + '\u0003' + groupId
      const onStreamScroll = function (e) {
        const el = (e && e.currentTarget) || streamRef.current
        let near = true
        if (el) {
          const height = typeof el.scrollHeight === 'number' ? el.scrollHeight : 0
          const top = typeof el.scrollTop === 'number' ? el.scrollTop : 0
          const client = typeof el.clientHeight === 'number' ? el.clientHeight : 0
          near = (height - top - client) < 48
        }
        nearBottomRef.current = near
        setShowJump(!near)
      }
      const scrollGroupToBottom = function () {
        const el = streamRef.current
        if (el) {
          try {
            const top = typeof el.scrollHeight === 'number' ? el.scrollHeight : 0
            if (typeof el.scrollTo === 'function') el.scrollTo({ top: top, behavior: 'auto' })
            else el.scrollTop = top
          } catch (e) {
            try { el.scrollTop = el.scrollHeight } catch (e2) { /* ignore */ }
          }
        }
        nearBottomRef.current = true
        setShowJump(false)
      }
      useEffect(function () {
        nearBottomRef.current = true
        setShowJump(false)
        scrollGroupToBottom()
        setDistOpen(false); setMemOpen(false); setRememberSeed(null); setComposerFill(null); setCanceling(false); setActionError('')
        toneSeqRef.current += 1
        toneLockRef.current = false
        setToneSwitching(false)
        setToneOverride('')
        setToneError('')
        setToneNotice('')
        setAnchorHighlight(null)
      }, [groupId])
      useEffect(function () {
        return function () {
          toneSeqRef.current += 1
          toneLockRef.current = false
        }
      }, [])
      useEffect(function () {
        if (!toneOverride) return
        if (groupToneModeOf(group) === toneOverride) setToneOverride('')
      }, [group && group.toneMode, toneOverride])
      useEffect(function () {
        if (!nearBottomRef.current) return
        scrollGroupToBottom()
      }, [contentSig])
      // v7 P0 inbox jump: briefly highlight + scroll to the projected run/member
      // card. Never approves/changes any state; the snapshot stays authoritative.
      useEffect(function () {
        const ft = props.focusTarget
        if (!ft || ft.groupId !== groupId) return undefined
        const jumpSeq = ft.jumpSeq || 0
        setAnchorHighlight({ runId: ft.runId || '', memberId: ft.memberId || '', remoteRequestId: ft.remoteRequestId || '', stamp: jumpSeq })
        let tries = 0
        let retryTimer = null
        const locate = function () {
          try {
            const root = streamRef.current
            if (!root || typeof root.querySelector !== 'function') return false
            let el = null
            if (ft.memberId) {
              const mid = String(ft.memberId).replace(/["\\]/g, '\\$&')
              el = root.querySelector('[data-member-id="' + mid + '"]')
            }
            if (!el && ft.remoteRequestId) {
              const rid = String(ft.remoteRequestId).replace(/["\\]/g, '\\$&')
              el = root.querySelector('[data-remote-request-id="' + rid + '"]')
            }
            if (!el && ft.runId) {
              const rid = String(ft.runId).replace(/["\\]/g, '\\$&')
              el = root.querySelector('[data-run-id="' + rid + '"]')
            }
            if (!el) return false
            if (typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'center', behavior: 'smooth' })
            return true
          } catch (e) { return false }
        }
        if (!locate()) {
          retryTimer = setInterval(function () {
            tries += 1
            if (locate() || tries >= 8) { clearInterval(retryTimer); retryTimer = null }
          }, 250)
        }
        const clearTimer = setTimeout(function () { setAnchorHighlight(null) }, 2600)
        return function () {
          if (retryTimer) clearInterval(retryTimer)
          clearTimeout(clearTimer)
        }
      }, [groupId, props.focusTarget && props.focusTarget.jumpSeq])
      const ensureLookupMemories = function () {
        if (!groupId) return
        if (lookupValid && (lookup.loading || Array.isArray(lookup.list))) return
        const gid = groupId
        setLookup({ groupId: gid, list: null, loading: true, error: '' })
        getJsonSameOrigin(GROUP_MEMORY_LIST_URL + '?group_id=' + encodeURIComponent(gid)).then(function (json) {
          setLookup({ groupId: gid, list: Array.isArray(json.memories) ? json.memories : [], loading: false, error: '' })
        }, function (err) {
          setLookup({ groupId: gid, list: null, loading: false, error: remoteErrorText(t, err, 'groupMemoryLoadFailed') })
        })
      }
      const doCancel = function (runId) {
        const targetRunId = typeof runId === 'string' && runId ? runId : ''
        const synthRunning = !!(terminalRun && terminalRun.synthesis && terminalRun.synthesis.status === 'running')
        if ((!activeRuns.length && !synthRunning) || canceling) return
        setCanceling(true); setActionError('')
        Promise.resolve().then(function () { return targetRunId ? props.onCancelGroup(targetRunId) : props.onCancelGroup() }).then(function () {
          setCanceling(false)
        }, function (err) {
          setCanceling(false); setActionError(remoteErrorText(t, err, 'groupCancelFailed'))
        })
      }
      const switchTone = function (target) {
        if (!group || !groupId) return
        if (GROUP_TONE_MODES.indexOf(target) === -1) return
        if (toneMode === target) return
        if (toneLockRef.current || toneSwitching) return
        const gid = groupId
        const seq = toneSeqRef.current
        toneLockRef.current = true
        setToneSwitching(true)
        setToneError(''); setToneNotice('')
        Promise.resolve().then(function () {
          // Topbar switch is a partial update with exactly these two keys;
          // the page handler keeps group_id/toneMode only (no other fields).
          return props.onUpdateGroup({ group_id: gid, toneMode: target })
        }).then(function () {
          if (toneSeqRef.current !== seq || toneGidRef.current !== gid) return
          toneLockRef.current = false
          setToneSwitching(false)
          setToneOverride(target)
          setToneNotice(t(target === 'casual' ? 'groupToneSwitchedCasual' : 'groupToneSwitchedWork'))
        }, function (err) {
          if (toneSeqRef.current !== seq || toneGidRef.current !== gid) return
          toneLockRef.current = false
          setToneSwitching(false)
          // Keep the old active mode and all room data/draft unchanged.
          setToneError(remoteErrorText(t, err, 'groupToneSwitchFailed'))
        })
      }
      const saveDistribution = function (payload) {
        return Promise.resolve().then(function () { return props.onUpdateGroup(payload) }).then(function (updated) {
          // resetDefaults restores the Host default toneMode='work'. Mirror the
          // returned authoritative group (or work when the field is omitted)
          // right away so the topbar stays consistent even before the next
          // snapshot lands. The override clears once group prop matches.
          if (payload && payload.resetDefaults) {
            const updatedGroup = updated && updated.group && typeof updated.group === 'object' ? updated.group : updated
            // A reset wins over any still-pending topbar tone switch: invalidate
            // its response so it cannot flip the reset default back.
            toneSeqRef.current += 1
            toneLockRef.current = false
            setToneSwitching(false)
            setToneOverride(groupToneModeOf(updatedGroup))
            setToneError('')
            setToneNotice('')
          }
          return updated
        })
      }
      const openRemember = function (msg) {
        const text = typeof msg.text === 'string' ? msg.text : ''
        setRememberSeed({
          __key: String(Date.now()) + '-' + Math.random().toString(36).slice(2, 8),
          title: groupTitleFromMessage(text), content: groupContentFromMessage(text),
          kind: msg.role === 'member' ? 'task' : 'note', scope: 'group:' + groupId,
        })
        setMemOpen(true)
      }
      const fillHandoff = function (info, name) {
        if (!info) return
        setComposerFill({
          seq: Date.now() + Math.random(),
          text: '@' + (name || info.to) + ' ' + groupHandoffInstruction(info),
        })
      }
      const sendHandoff = function (sourceMessageId, immediate) {
        return props.onCardAction('trigger', { group_id: groupId, sourceMessageId: sourceMessageId, immediate: immediate === true })
      }
      const cancelHandoff = function (sourceMessageId) {
        return props.onCardAction('cancel-auto', { group_id: groupId, sourceMessageId: sourceMessageId })
      }
      if (!group) {
        const top = h('div', { className: 'ec-chat-head ec-shell-bar ec-group-bar' },
          h('div', { className: 'ec-chat-id' },
            h('span', { className: 'ec-group-avatar ec-group-avatar--room' }, h(GroupGlyph, { size: 20 })),
            h('div', { className: 'ec-chat-idcol' }, h('div', { className: 'ec-chat-line' }, h('span', { className: 'ec-chat-name' }, t('groupEntry'))))))
        let body
        if (props.loading) body = h('div', { className: 'ec-empty' }, h(Spinner), h('div', { className: 'ec-empty-hint' }, t('groupLoading')))
        else if (props.error) body = h('div', { className: 'ec-errorbar', role: 'alert', style: { margin: '12px 16px 0' } },
          h('span', null, t('groupLoadFailed', { msg: props.error || t('groupLoadErrorGeneric') })),
          typeof props.onRetry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: props.onRetry }, t('retry')) : null)
        else body = h('div', { className: 'ec-empty' }, h(GroupGlyph, { size: 44 }), h('div', { className: 'ec-empty-title' }, t('groupEmptyRoomTitle')), h('div', { className: 'ec-empty-hint' }, t('groupEmptyRoomHint')))
        return h(WorkspaceShell, { t: t, className: 'ec-group', topbar: top }, body)
      }
      const topbar = h('div', { className: 'ec-chat-head ec-shell-bar ec-group-bar' },
        h('div', { className: 'ec-chat-id' },
          h('span', { className: 'ec-group-avatar ec-group-avatar--room' }, h(GroupGlyph, { size: 20 })),
          h('div', { className: 'ec-chat-idcol' },
            h('div', { className: 'ec-chat-line' },
              h('span', { className: 'ec-chat-name' }, group.name || t('groupUnnamed')),
              h(WebBridge, { key: groupId, t, roomId: groupId, messages, anchor: group.anchorSessionId || props.anchorId, title: props.sessionTitle || group.name }),
              h('button', { type: 'button', className: 'ec-btn', 'aria-pressed': !!group.autoHandoff,
                onClick: () => props.onUpdateGroup({ group_id: groupId, autoHandoff: !group.autoHandoff }).catch(() => props.onRetry?.()) },
                t('groupRelayToggle') + (group.autoHandoff ? ' ✓' : ' ○')),
              activeRun ? h(GroupRunPill, { t: t, status: activeRun.status || 'running', reason: groupRouteReasonArray(activeRun.routeReason).join('；') || undefined })
                : terminalRun ? h(GroupRunPill, { t: t, status: terminalRun.status || 'failed', reason: groupRouteReasonArray(terminalRun.routeReason).join('；') || undefined })
                  : h('span', { className: 'ec-pill ec-pill--idle' }, h('span', { className: 'ec-pill-dot', style: { background: 'var(--dsw-alias-state-success-primary)' } }), h('span', null, t('groupIdle')))),
            h('div', { className: 'ec-chat-sub' },
              modelMembers.map(function (m) {
                const dis = m.enabled === false
                return h('span', { key: 'hm-' + m.id, className: 'ec-group-head-member' + (dis ? ' ec-group-head-member--off' : ''), title: (m.displayName || m.id) + (dis ? ' · ' + t('groupMemberDisabled') : '') },
                  h(Avatar, { kind: groupMemberAvatarKind(m), size: 20, alt: m.displayName || m.id }),
                  h('span', { className: 'ec-group-head-member-name' }, m.displayName || m.id),
                  m.provider === 'deepseek' ? h('span', { className: 'ec-group-head-channel' }, t('groupDeepSeekChannelHint')) : null)
              }),
              h('span', { className: 'ec-group-queue' }, t('groupQueueCount', { n: Math.max(0, Number(group.pendingQueueCount) || 0) }))))),
        h('div', { className: 'ec-chat-actions' },
          h('div', {
            key: 'tone', className: 'ec-group-tone', role: 'group',
            'aria-label': toneSwitching ? t('groupToneSwitching') : t('groupToneAria'),
            'aria-busy': toneSwitching, title: t('groupToneHint'),
          },
            toneSwitching ? h(Spinner, { small: true }) : null,
            GROUP_TONE_MODES.map(function (mode) {
              const active = toneMode === mode
              const label = mode === 'casual' ? t('groupToneCasual') : t('groupToneWork')
              return h('button', {
                key: 'tone-' + mode, type: 'button',
                className: 'ec-group-tone-btn' + (active ? ' ec-group-tone-btn--active' : ''),
                'aria-pressed': active,
                'aria-label': t(mode === 'casual' ? 'groupToneSwitchCasual' : 'groupToneSwitchWork'),
                title: t('groupToneHint'),
                disabled: toneSwitching,
                onClick: function () { switchTone(mode) },
              }, label)
            })),
          h('button', { key: 'dist', type: 'button', className: 'ec-btn ec-group-dist-btn', onClick: function () { setDistOpen(true) } }, t('groupDistributionBtn')),
          h('button', { key: 'employees', type: 'button', className: 'ec-btn ec-group-emp-btn', onClick: function () { setEmpOpen(true) } }, t('groupEmployeesBtn')),
            h('button', { key: 'cancel', type: 'button', className: 'ec-btn ec-group-cancel-btn', disabled: (!activeRuns.length && !(terminalRun && terminalRun.synthesis && terminalRun.synthesis.status === 'running')) || canceling, onClick: function () { doCancel() } }, canceling ? t('groupCancelling') : t('groupCancelBtn'))))
      const dmProgressItems = props.dmProgress && Array.isArray(props.dmProgress.items)
        ? props.dmProgress.items.filter(function (x) { return x && Number(x.turnCount) > 0 })
        : []
      const streamKids = []
      if (!messages.length && !activeRuns.length && !terminalRun && !dmProgressItems.length) {
        streamKids.push(h('div', { key: 'empty', className: 'ec-empty ec-group-empty' },
          h(GroupGlyph, { size: 40 }),
          h('div', { className: 'ec-empty-title' }, t('groupEmptyRoomTitle')),
          h('div', { className: 'ec-empty-hint' }, t('groupEmptyRoomHint'))))
      }
      messages.forEach(function (msg, i) {
        const key = msg && msg.id ? String(msg.id) : ('msg-' + i)
        streamKids.push(h(EcErrorBoundary, {
          key: 'msg-' + key,
          renderFallback: function (err, retry) {
            return h('div', { className: 'ec-group-msg-error', role: 'alert' },
              t('groupMessageRenderFailed', { msg: String((err && err.message) || err || '') }),
              typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null)
          },
        }, h(GroupMessageItem, {
          t: t, msg: msg, group: group, onRemember: openRemember, onReload: props.onRetry,
          groupRunning: activeRuns.length > 0,
          busyMemberIds: activeBusyMembers,
          onHandoffSend: sendHandoff, onHandoffCancel: cancelHandoff, now: now,
          onHandoffFill: fillHandoff,
          cited: !!(msg && msg.id && citedIds.indexOf(msg.id) !== -1), onCite: toggleCitation,
        })))
      })
      if (dmProgressItems.length) {
        streamKids.push(h(GroupDmProgressSection, {
          key: 'dm-progress', t: t, dmProgress: props.dmProgress,
          onRefresh: props.onRefreshDmProgress, onOpenMemberDm: props.onOpenMemberDm,
        }))
      }
      const runFallback = function (err, retry) {
        return h('div', { className: 'ec-group-run-card' },
          h('div', { className: 'ec-error-item', role: 'alert' }, t('groupRunRenderFailed', { msg: String((err && err.message) || err || '') })),
          typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null)
      }
      if (activeRuns.length) {
        activeRuns.forEach(function (aRun) {
          streamKids.push(h(EcErrorBoundary, { key: 'run-' + aRun.id, resetKey: aRun.id, renderFallback: runFallback },
            h(GroupRunCard, {
              t: t, group: group, run: aRun, messages: messages, codes: groupCodes, claimErrors: claimErrors, now: now,
              highlight: !!(anchorHighlight && anchorHighlight.runId === aRun.id),
              highlightMemberId: anchorHighlight ? (anchorHighlight.memberId || '') : '',
              highlightRemoteRequestId: anchorHighlight ? (anchorHighlight.remoteRequestId || '') : '',
              memories: lookupValid ? lookup.list : null, memoriesLoading: lookupValid && lookup.loading, memoriesError: lookupValid ? lookup.error : '',
              onLoadMemories: ensureLookupMemories, onOpenHub: props.onOpenHub, onOpenMemberDm: props.onOpenMemberDm, onReload: props.onRetry,
              onHandoffImport: props.onHandoffImport, onHandoffSkip: props.onHandoffSkip, onHandoffRetry: props.onHandoffRetry,
              onIntegrate: props.onIntegrate,
              onCancel: function () { doCancel(aRun.id) }, canceling: canceling,
            })))
        })
      } else if (terminalRun) {
        streamKids.push(h(EcErrorBoundary, { key: 'run-terminal-' + terminalRun.id, resetKey: terminalRun.id, renderFallback: runFallback },
          h(GroupRunCard, {
            t: t, group: group, run: terminalRun, messages: messages, codes: groupCodes, claimErrors: claimErrors, now: now, terminal: true,
            highlight: !!(anchorHighlight && terminalRun && anchorHighlight.runId === terminalRun.id),
            highlightMemberId: anchorHighlight ? (anchorHighlight.memberId || '') : '',
            highlightRemoteRequestId: anchorHighlight ? (anchorHighlight.remoteRequestId || '') : '',
            memories: lookupValid ? lookup.list : null, memoriesLoading: lookupValid && lookup.loading, memoriesError: lookupValid ? lookup.error : '',
            onLoadMemories: ensureLookupMemories, onOpenHub: props.onOpenHub, onOpenMemberDm: props.onOpenMemberDm, onReload: props.onRetry,
            onHandoffImport: props.onHandoffImport, onHandoffSkip: props.onHandoffSkip, onHandoffRetry: props.onHandoffRetry,
            onIntegrate: props.onIntegrate,
            onCancel: doCancel, canceling: canceling,
          })))
      }
      const stream = h('div', {
        key: 'stream', ref: streamRef, className: 'ec-remote-stream ec-group-stream', onScroll: onStreamScroll,
      }, h('div', { className: 'ec-remote-stream-inner' }, streamKids))
      const jump = showJump ? h('button', { key: 'jump', type: 'button', className: 'ec-jump', onClick: function () { scrollGroupToBottom() } }, '↓ ' + t('backToLatest')) : null
      const body = []
      if (props.error) {
        body.push(h('div', { key: 'refresh-err', className: 'ec-errorbar', role: 'alert', style: { margin: '8px 16px 0' } },
          h('span', null, t('groupRefreshFailed', { msg: props.error || t('groupLoadErrorGeneric') })),
          typeof props.onRetry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: props.onRetry }, t('retry')) : null))
      }
      if (actionError) {
        body.push(h('div', { key: 'action-err', className: 'ec-errorbar', role: 'alert', style: { margin: '8px 16px 0' } },
          h('span', null, actionError),
          h('button', { type: 'button', className: 'ec-link', onClick: function () { setActionError('') } }, t('dismiss'))))
      }
      if (toneError) {
        body.push(h('div', { key: 'tone-err', className: 'ec-errorbar', role: 'alert', style: { margin: '8px 16px 0' } },
          h('span', null, toneError),
          h('button', { type: 'button', className: 'ec-link', onClick: function () { setToneError('') } }, t('dismiss'))))
      }
      if (toneNotice) {
        body.push(h('div', { key: 'tone-notice', className: 'ec-handoff-note', role: 'status', style: { margin: '8px 16px 0' } },
          h('span', null, toneNotice)))
      }
      citeNotice ? body.push(h('div', { key: 'cite-notice', className: 'ec-note ec-group-cite-notice', role: 'status' }, citeNotice)) : null
      body.push(h(GroupTurnCards, {
        key: 'turn-cards', t: t, turns: Array.isArray(group.turns) ? group.turns : [], messages: messages,
        citedIds: citedIds, onCite: toggleCitation,
      }))
      body.push(h('div', { key: 'stream-wrap', className: 'ec-remote-stream-wrap' }, stream, jump))
      body.push(h(EcErrorBoundary, {
        key: 'group-composer-boundary',
        renderFallback: function (err, retry) {
          return h('div', { className: 'ec-composer-wrap ec-group-composer' },
            h('div', { className: 'ec-errorbar', role: 'alert' }, h('span', null, t('groupComposerError', { msg: String((err && err.message) || err || '') })), typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))
        },
      }, h(GroupComposer, {
        t: t, group: group, toneMode: toneMode, onSend: props.onSendGroup,
          citedMessages: citedMessages, onRemoveCitation: removeCitation, onClearCitations: function () { setCitedMessages([]); setCiteNotice('') },
        fillDraft: composerFill,
        voiceTranscribe: props.voiceTranscribe, voiceAvailable: props.voiceAvailable,
      })))
      if (distOpen) {
        body.push(h(GroupDistributionDrawer, { key: 'dist', t: t, open: true, group: group, anchorId: props.anchorId, sessionTitle: props.sessionTitle,
          onClose: function () { setDistOpen(false) }, onSave: saveDistribution, onReload: function () { setDistOpen(false); if (typeof props.onRetry === 'function') props.onRetry() } }))
      }
      if (empOpen) {
        body.push(h(EmployeeManagerDrawer, {
          key: 'employees', t: t, open: true,
          onClose: function () { setEmpOpen(false) },
          onChanged: function () { if (typeof props.onRetry === 'function') props.onRetry() },
        }))
      }
      if (memOpen) {
        body.push(h(GroupMemoryDrawer, {
          key: 'mem', t: t, open: true, group: group, groupId: groupId, seed: rememberSeed,
          onClose: function () { setMemOpen(false); setRememberSeed(null) },
          onSaveMemory: props.onSaveMemory, onDeleteMemory: props.onDeleteMemory,
          onUpdateGroup: props.onUpdateGroup,
          onChanged: function () { setLookup({ groupId: '', list: null, loading: false, error: '' }) },
        }))
      }
      return h(WorkspaceShell, { t: t, className: 'ec-group', topbar: topbar }, body)
    }

    // v7 P0 unified "等你决定" inbox: a thin always-visible top strip (employee
    // and group modes) + a read-only drawer. It never approves/sends/claims
    // codes and never shows verification codes — "去处理" only navigates.
    function PendingInboxBar(props) {
      const t = props.t
      const items = Array.isArray(props.items) ? props.items : []
      const count = items.length
      const loaded = props.loaded === true
      const failed = !loaded && !!props.error
      let badge = null
      if (failed) badge = h('span', { className: 'ec-inbox-badge ec-inbox-badge--unknown', 'aria-hidden': true }, t('groupInboxCountUnknown'))
      else if (loaded) badge = h('span', { className: 'ec-inbox-badge' + (count > 0 ? '' : ' ec-inbox-badge--zero'), 'aria-hidden': true }, String(count))
      const note = typeof props.note === 'string' ? props.note : ''
      return h('div', { className: 'ec-inbox-bar' },
        h('span', { className: 'ec-inbox-bar-note', role: note ? 'status' : undefined, title: note || undefined }, note),
        h('button', {
          type: 'button', className: 'ec-inbox-bar-btn', 'aria-haspopup': 'dialog', 'aria-expanded': !!props.open,
          'aria-label': loaded ? t('groupInboxOpenAria', { n: count }) : t('groupInboxTitle'),
          title: t('groupInboxHint'), onClick: props.onOpen,
        }, h('span', null, t('groupInboxTitle')), badge))
    }

    function PendingInboxDrawer(props) {
      const t = props.t
      const open = !!props.open
      useEffect(function () {
        if (!open || typeof document === 'undefined') return undefined
        const onKey = function (e) { if (e && e.key === 'Escape') { try { props.onClose() } catch (e2) { /* ignore */ } } }
        document.addEventListener('keydown', onKey)
        return function () { document.removeEventListener('keydown', onKey) }
      }, [open])
      if (!open) return null
      const items = Array.isArray(props.items) ? props.items : []
      const now = typeof props.now === 'number' ? props.now : Date.now()
      const loadingFirst = !props.loaded && props.loading
      const failedFirst = !props.loaded && !!props.error
      let body
      if (loadingFirst) {
        body = h('div', { className: 'ec-inbox-empty' }, h(Spinner, { small: true }), h('span', null, t('groupInboxLoading')))
      } else if (failedFirst) {
        body = h('div', { className: 'ec-inbox-empty' },
          h('span', { role: 'alert' }, t('groupInboxLoadFailed', { msg: props.error })),
          h('button', { type: 'button', className: 'ec-link', onClick: props.onRetry }, t('groupInboxRetry')))
      } else {
        body = [
          props.error ? h('div', { key: 'stale', className: 'ec-note', role: 'status' }, t('groupInboxStaleNotice') + ' ' + t('groupInboxLoadFailed', { msg: props.error })) : null,
          items.length
            ? h('div', { key: 'list', className: 'ec-inbox-list' }, items.map(function (item, idx) {
                const it = item || {}
                const where = groupInboxWhere(t, it)
                const member = typeof it.memberName === 'string' && it.memberName ? it.memberName : ''
                const when = groupInboxWhen(t, it, now)
                return h('button', {
                  key: String(it.id || ('inbox-' + idx)), type: 'button', className: 'ec-inbox-item',
                  title: t('groupInboxGo'), onClick: function () { if (typeof props.onJump === 'function') props.onJump(it) },
                },
                  h('span', { className: 'ec-inbox-item-head' },
                    h('span', { className: 'ec-inbox-item-type ec-inbox-item-type--' + String(it.type || '') }, groupInboxTypeLabel(t, it.type)),
                    h('span', { className: 'ec-inbox-item-where' }, where),
                    h('span', { className: 'ec-inbox-item-go', 'aria-hidden': true }, t('groupInboxGo') + ' →')),
                  h('span', { className: 'ec-inbox-item-summary' }, groupInboxSummaryOf(t, it)),
                  h('span', { className: 'ec-inbox-item-meta' },
                    member ? h('span', null, t('groupInboxMember', { name: member })) : null,
                    when ? h('span', null, when) : null,
                    it.hasCode === true ? h('span', { className: 'ec-inbox-code-hint' }, t('groupInboxCodeHint')) : null))
              })) : null,
          !items.length && !props.error
            ? h('div', { key: 'empty', className: 'ec-inbox-empty' }, h('span', null, t('groupInboxEmpty')))
            : null,
        ]
      }
      const fallback = function (err) {
        return h('div', { className: 'ec-drawer-layer' },
          h('div', { className: 'ec-drawer-mask', onClick: props.onClose }),
          h('aside', { className: 'ec-drawer ec-inbox-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('groupInboxTitle') },
            h('div', { className: 'ec-drawer-head' },
              h('div', { className: 'ec-drawer-title' }, t('groupInboxTitle')),
              h('button', { type: 'button', className: 'ec-icon-btn ec-group-drawer-close', title: t('dismiss'), 'aria-label': t('dismiss'), onClick: props.onClose }, '✕')),
            h('div', { className: 'ec-drawer-body' },
              h('div', { className: 'ec-errorbar', role: 'alert' }, h('span', null, t('groupInboxLoadFailed', { msg: String((err && err.message) || err || '') }))))))
      }
      return h(EcErrorBoundary, { resetKey: open ? 'open' : 'closed', renderFallback: fallback },
        h('div', { className: 'ec-drawer-layer' },
          h('div', { className: 'ec-drawer-mask', onClick: props.onClose }),
          h('aside', { className: 'ec-drawer ec-inbox-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('groupInboxTitleN', { n: items.length }) },
            h('div', { className: 'ec-drawer-head' },
              h('div', { className: 'ec-drawer-headcol' },
                h('div', { className: 'ec-drawer-title' }, t('groupInboxTitleN', { n: items.length })),
                h('div', { className: 'ec-note' }, t('groupInboxHint'))),
              h('button', { type: 'button', className: 'ec-icon-btn ec-group-drawer-close', title: t('dismiss'), 'aria-label': t('dismiss'), onClick: props.onClose }, '✕')),
            h('div', { className: 'ec-drawer-body' }, body))))
    }

    function buildRows(visible, known, statuses, employee, t, activeSessionId, remoteKnown) {
      const rows = visible.map(function (s) {
        const kb = known.get(s.id)
        const bound = !!(kb && kb.bound)
        const st = statuses && typeof statuses.get === 'function' ? statuses.get(s.id) : null
        let summary = ''
        let remoteBusy = false
        if (employee === 'gemini') {
          summary = bound ? (kb.excerpt || t('boundGemini')) : t('noGeminiYet')
        } else if (employee === 'intranet') {
          const entry = remoteKnown && typeof remoteKnown.get === 'function' ? remoteKnown.get(s.id) : null
          const remoteSnap = entry && entry.snapshot ? entry.snapshot : entry
          summary = remoteRowSummary(remoteSnap, s.id, t)
          remoteBusy = entry && entry.busy !== undefined ? !!entry.busy : remoteRowBusy(remoteSnap, s.id)
        } else {
          const dir = baseName(s.cwd)
          summary = (dir ? dir + ' · ' : '') + t(dsCodeOfStatus(st).key)
        }
        const running = (!!activeSessionId && activeSessionId === s.id) || !!(kb && (kb.running || kb.activeTurnId))
        const employeeRunning = employee === 'deepseek' ? !!(st && (st.running || pendingKindOf(st)))
          : (employee === 'intranet' ? remoteBusy : running)
        return {
          session: s,
          bound: bound,
          showBind: employee === 'gemini' && bound,
          summary: summary,
          running: running,
          employeeRunning: employeeRunning,
        }
      })
      return rows
    }

    // v8 fixed-height room mode strip: group (all employees) + each employee's
    // private thread inside the same room. Switching never changes the room row.
    function WebBridge({ t, roomId, messages, anchor, title }) {
      const [status, setStatus] = useState({})
      const [panel, show] = useState('')
      const [notice, notify] = useState('')
      const [prompt, setPrompt] = useState('')
      const [busy, setBusy] = useState(false)
      const base = '/agy-panel/api/gemini-web/'
      const refresh = () => getJsonSameOrigin(base + 'status').then(setStatus, () => setStatus({}))
      useEffect(() => { if (!roomId) refresh() }, [])
      const button = (label, onClick, title) => h('button', { type: 'button', className: 'ec-btn', disabled: busy, onClick, title }, label)
      async function run(action, body = {}) {
        setBusy(true)
        notify('')
        try {
          const result = await postJson(base + action, body)
          if (result.warning) {
            setPrompt('')
            notify(t('webChrome'))
          } else if (action === 'token') {
            try { await copyText(result.token) } catch { notify(t('webCopyError')); return }
            notify(t('webCopied'))
          } else show('')
        } catch (err) {
          show(roomId ? 'research' : 'pair')
          const code = String(err.code || '')
          notify(t(code.startsWith('CHROME_') ? 'webChrome'
            : /^(INVALID_ROOM|ROOM_)/.test(code) ? 'webRoomError'
            : code === 'QUEUE_FULL' ? 'webQueueFull' : 'webFailed'))
        } finally { setBusy(false) }
      }
      return h('span', null,
        roomId ? button(t('webResearch'), () => {
          const last = messages.slice().reverse().find(m => m.role === 'user')
          setPrompt(groupDrafts.get(roomId) || (last?.text || '').slice(0, 1200))
          notify('')
          show('research')
        }) : [
          button((status.running ? '● ' : '○ ') + 'Gemini Web', () => run('open')),
          button('⚙', () => { refresh(); notify(''); show('pair') }, t('webPair')),
        ],
        panel ? h('div', { className: 'ec-web-modal' },
          h('div', { className: 'ec-web-box', role: 'dialog', 'aria-modal': true },
            h('strong', null, t(roomId ? 'webResearch' : 'webPair')),
            roomId ? [
              h('textarea', { value: prompt, onChange: e => setPrompt(e.target.value) }),
              button(t('webFill'), () => { if (prompt.trim()) run('send-prompt', { roomId, anchor_session_id: anchor, title, prompt, openWindow: true }) }),
            ] : [
              h('span', null, t('webInstall') + ' ' + (status.port || '—')),
              button(t('webCopy'), () => run('token')),
              button(t('webRotate'), () => run('token', { rotate: true })),
            ],
            h('span', { role: 'status' }, notice),
            button(t('webClose'), () => show('')))) : null)
    }

    function RoomModeBar(props) {
      const t = props.t
      const mode = normalizeRoomMode(props.mode) || 'group'
      const items = [{ key: 'group', label: t('roomModeGroup'), title: t('roomModeGroupTitle') }]
      const ids = ['deepseek', 'gemini', 'codex']
      if (props.healthAvailable) ids.push('intranet')
      const codexStatus = props.codexStatus || codexTabStatus(props.codexQuota, props.codexSnapshot)
      const codexStatusLabel = t(codexStatus.key || 'codexStatusUnknown')
      const deepseekStatus = props.deepseekStatus || null
      const geminiStatus = props.geminiStatus || null
      for (let i = 0; i < ids.length; i++) {
        const emp = employeeById(ids[i])
        if (!emp) continue
        if (emp.id === 'codex') items.push({ key: 'dm:codex', label: emp.name, title: emp.name + ' · ' + codexStatusLabel, codexStatus: codexStatus })
        else if (emp.id === 'deepseek') items.push({ key: 'dm:' + emp.id, label: emp.name, title: emp.name + (deepseekStatus && deepseekStatus.label ? ' · ' + deepseekStatus.label : ''), panelStatus: deepseekStatus })
        else if (emp.id === 'gemini') items.push({ key: 'dm:' + emp.id, label: emp.name, title: emp.name + (geminiStatus && geminiStatus.label ? ' · ' + geminiStatus.label : ''), panelStatus: geminiStatus })
        else items.push({ key: 'dm:' + emp.id, label: emp.name, title: emp.name, panelStatus: props.intranetStatus })
      }
      return h('div', { className: 'ec-room-bar', role: 'group', 'aria-label': t('roomModeLabel'), 'data-room-id': props.roomId || undefined },
        h('div', { className: 'ec-room-modes' },
          h(WebBridge, { t }),
          items.map(function (it) {
            const active = mode === it.key
            return h('button', {
              key: it.key,
              type: 'button',
              className: 'ec-room-mode' + (active ? ' ec-room-mode--active' : '') + (it.key === 'group' ? ' ec-room-mode--group' : ''),
              'aria-pressed': active ? 'true' : 'false',
              title: it.title,
              onClick: function () { if (!active && typeof props.onMode === 'function') props.onMode(it.key) },
            }, it.key === 'group' && props.groupRunning ? h(Spinner, { small: true }) : null,
              h('span', null, it.label),
              it.codexStatus ? h(PanelStatusDot, { t: t, codex: true, level: it.codexStatus.level, label: codexStatusLabel }) : null,
              it.panelStatus ? h(PanelStatusDot, { t: t, level: it.panelStatus.level === 'idle' && it.key !== 'dm:intranet' ? 'ok' : it.panelStatus.level, label: it.panelStatus.label }) : null)
          })),
        props.sharedMemoryAction || null)
    }

    // ---------------------------------------------------------------------
    // AI Team page (container-query root + selection/polling state)
    // ---------------------------------------------------------------------
    function EmployeeCenterPage(props) {
      const t = (props && props.t) || translate
      useLocaleRevision(props.locale)
      const rootRef = useRef(null)
      const openSession = props.openSession
      const startSession = props.startSession
      const fillDeepSeekDraft = props.fillDeepSeekDraft
      // Standard hooks are injected by name: use<Source> for every provided source.
      const sessionsState = useStd(props, 'useSessions', selectSelf, null)
      const statuses = useStd(props, 'useSessionStatus', selectSelf, null)
      const workspaces = useStd(props, 'useWorkspaces', selectSelf, null)
      const scheme = useStd(props, 'useTheme', function (s) { return s && s.active ? s.active.colorScheme : '' }, '')
      const mobile = typeof props.useMobile === 'function' ? !!props.useMobile() : false
      const known = useKnownBindings()

      const [width, setWidth] = useState(0)
      const [employee, setEmployee] = useState(readStoredEmployee)
      const [selectedId, setSelectedId] = useState('')
      const [mobilePage, setMobilePage] = useState('list')
      const collapsedPair = useState(readCollapsed)
      const collapsed = collapsedPair[0]
      const setCollapsed = collapsedPair[1]
      const [drawerOpen, setDrawerOpen] = useState(false)
      const [processOpen, setProcessOpen] = useState(false)
      const [jumpJob, setJumpJob] = useState('')
      const compErrPair = useState(null)
      const composerError = compErrPair[0]
      const setComposerError = compErrPair[1]
      const actErrPair = useState(null)
      const actionError = actErrPair[0]
      const setActionError = actErrPair[1]
      const sendPair = useState('')
      const sendingFor = sendPair[0]
      const setSendingFor = sendPair[1]
      const stopPair = useState('')
      const stoppingFor = stopPair[0]
      const setStoppingFor = stopPair[1]
      const newPair = useState('')
      const newingFor = newPair[0]
      const setNewingFor = newPair[1]
      const awaitingPair = useState(null)
      const awaiting = awaitingPair[0]
      const setAwaiting = awaitingPair[1]
      const modelPair = useState(readStoredModel)
      const model = modelPair[0]
      const setModel = modelPair[1]
      const focusPair = useState(0)
      const focusTick = focusPair[0]
      const setFocusTick = focusPair[1]
      const draftTickPair = useState(0)
      const setDraftTick = draftTickPair[1]
      const scrollPair = useState(0)
      const scrollReset = scrollPair[0]
      const setScrollReset = scrollPair[1]
      const viewPrefsPair = useState(readInitialSessionView)
      const viewPrefs = viewPrefsPair[0]
      const setViewPrefs = viewPrefsPair[1]
      const noticePair = useState(null)
      const handoffNotice = noticePair[0]
      const setHandoffNotice = noticePair[1]
      const summaryPair = useState(0)
      const summaryNonce = summaryPair[0]
      const setSummaryNonce = summaryPair[1]
      // --- v2.1 出差 DS page state (all local; verification codes are ONLY in a ref) ---
      const remoteDraftTickPair = useState(0)
      const setRemoteDraftTick = remoteDraftTickPair[1]
      const remoteDraftsRef = useRef(EcDraftStore('dm:intranet'))
      const [remoteApprovalIntranet, setRemoteApprovalIntranet] = useState(false)
      const [remoteSendingFor, setRemoteSendingFor] = useState('')
      const [remoteNewingFor, setRemoteNewingFor] = useState('')
      const [remoteRefreshing, setRemoteRefreshing] = useState(false)
      const remoteRefreshLockRef = useRef(0)
      const [remoteNewOptimistic, setRemoteNewOptimistic] = useState({})
      const [remoteComposerError, setRemoteComposerError] = useState(null)
      const [remoteActionError, setRemoteActionError] = useState(null)
      const [remoteNotice, setRemoteNotice] = useState(null)
      const remoteCodesRef = useRef(new Map())
      const remoteCodesTickPair = useState(0)
      const setRemoteCodesTick = remoteCodesTickPair[1]
      const remoteKnownRef = useRef(new Map())
      const remoteHealthHook = useRemoteHealth()
      const remoteHealth = remoteHealthHook.health
      const healthChecked = remoteHealth.checked === true
      const healthAvailable = remoteHealth.available === true
      const remoteConfigured = remoteHealth.configured !== false
      // Never leave the panel without an employee: while health is unknown or
      // failed, an explicitly stored 'intranet' renders the default employee.
      const effectiveEmployee = (employee === 'intranet' && !healthAvailable) ? 'deepseek' : employee
      const draftsRef = useRef(EcDraftStore('dm:gemini'))
      const lastAutoExpandRef = useRef('')
      // --- v22 ChatGPT (Codex) private chat state (scoped by session id) ---
      const codexDraftsRef = useRef(EcDraftStore('dm:codex'))
      const [codexSendingFor, setCodexSendingFor] = useState('')
      const [codexStoppingFor, setCodexStoppingFor] = useState('')
      const [codexResettingFor, setCodexResettingFor] = useState('')
      const [codexAwaiting, setCodexAwaiting] = useState(null)
      const [codexComposerError, setCodexComposerError] = useState(null)
      const [codexActionError, setCodexActionError] = useState(null)
      const [codexBindingsVersion, setCodexBindingsVersion] = useState(0)
      // Pending Gemini -> DeepSeek draft handoff. Each click owns a token +
      // AbortController; leaving DeepSeek / changing session / unmounting /
      // starting another handoff aborts it (no setDraft, no clipboard, no notice).
      const handoffAbortRef = useRef(null)
      const employeeRef = useRef(employee)
      const selectedIdRef = useRef(selectedId)
      employeeRef.current = effectiveEmployee
      selectedIdRef.current = selectedId
      const abortHandoff = function () {
        const token = handoffAbortRef.current
        handoffAbortRef.current = null
        if (!token) return
        token.aborted = true
        if (token.controller) {
          try { token.controller.abort() } catch (e) { /* ignore */ }
        }
      }

      // v16: opening the employee center lands on the room's GROUP chat by
      // default (only an explicit room-mode click switches to a private tab).
      // Group mode stays an independent UI state, never persisted into
      // ec.last.employee.v1. Declared before hooks that pause private polling.
      const [groupMode, setGroupMode] = useState(true)
      // --- v7 P0 unified "等你决定" inbox: shared by employee + group views ---
      const [inboxOpen, setInboxOpen] = useState(false)
      const [inboxState, setInboxState] = useState({ items: [], loaded: false, loading: true, error: '' })
      const [inboxNotice, setInboxNotice] = useState('')
      const [inboxFocus, setInboxFocus] = useState(null)
      const inboxSeqRef = useRef(0)
      const inboxFocusSeqRef = useRef(0)
      const loadInbox = function () {
        const seq = ++inboxSeqRef.current
        return Promise.resolve().then(function () { return getJsonSameOrigin(INBOX_URL) }).then(function (json) {
          if (seq !== inboxSeqRef.current) return
          const items = Array.isArray(json && json.items) ? json.items.filter(function (x) { return x && typeof x === 'object' }) : []
          setInboxState({ items: items, loaded: true, loading: false, error: '' })
        }, function (err) {
          if (seq !== inboxSeqRef.current) return
          const msg = err && typeof err.serverMessage === 'string' && err.serverMessage
            ? err.serverMessage.slice(0, 200)
            : t('groupInboxLoadFailedShort')
          // Failure keeps the last successful items and never pretends count=0.
          setInboxState(function (prev) {
            return { items: prev.loaded ? prev.items : [], loaded: prev.loaded, loading: false, error: msg }
          })
        })
      }
      // 4s visible polling; hidden page drops to a 30s low-frequency tick and
      // refreshes immediately on return. Never every second; in-flight guarded.
      useEffect(function () {
        let stopped = false
        let timer = null
        let inFlight = false
        const isHidden = function () { return typeof document !== 'undefined' && document.visibilityState === 'hidden' }
        const clear = function () { if (timer) { clearTimeout(timer); timer = null } }
        const schedule = function (ms) { if (stopped) return; clear(); timer = setTimeout(tick, ms) }
        const tick = function () {
          if (stopped) return
          if (isHidden()) { schedule(INBOX_HIDDEN_POLL_MS); return }
          if (inFlight) return
          inFlight = true
          Promise.resolve(loadInbox()).then(function () {
            inFlight = false
            if (!stopped) schedule(INBOX_POLL_MS)
          }, function () {
            inFlight = false
            if (!stopped) schedule(INBOX_POLL_MS)
          })
        }
        const onVisibility = function () {
          if (stopped) return
          clear()
          if (isHidden()) schedule(INBOX_HIDDEN_POLL_MS)
          else tick()
        }
        tick()
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
        return function () {
          stopped = true
          clear()
          inboxSeqRef.current += 1
          if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
        }
      }, [props.locale])
      useEffect(function () {
        if (!inboxNotice) return undefined
        const timer = setTimeout(function () { setInboxNotice('') }, 6000)
        return function () { clearTimeout(timer) }
      }, [inboxNotice])
      // Batch binding summary (visible only, ~5s); silent fallback to snapshot memory.
      useBindingsSummary(!groupMode || !!awaiting || !!sendingFor, summaryNonce)

      const handleRemoteSnapshot = function (json, sid) {
        mergeRemoteKnown(remoteKnownRef.current, json, sid)
        if (pruneRemoteCodes(remoteCodesRef.current, json)) setRemoteCodesTick(function (v) { return v + 1 })
      }
      const handleRemoteUnavailable = function () { remoteHealthHook.hide() }
      const remoteHook = useRemoteSnapshot(selectedId, effectiveEmployee, healthAvailable && (!groupMode || remoteKnownRef.current.has(selectedId)), handleRemoteSnapshot, handleRemoteUnavailable)

      // --- v3 G2 group workspace / shared memory / claim-code state ---
      const [selectedGroupId, setSelectedGroupId] = useState('')
      const [groupNonce, setGroupNonce] = useState(0)
      const [groupCreateOpen, setGroupCreateOpen] = useState(false)
      const [roomsNonce, setRoomsNonce] = useState(0)
      const roomsState = useRoomsSnapshot(true, roomsNonce)
      const [roomMemOpen, setRoomMemOpen] = useState(false)
      const [newRoomBusy, setNewRoomBusy] = useState(false)
      const [pendingNewAnchor, setPendingNewAnchor] = useState('')
      const reloadRooms = function () { setRoomsNonce(function (v) { return v + 1 }) }
      const roomMetas = Array.isArray(roomsState.rooms) ? roomsState.rooms : []
      const roomMetaById = new Map()
      const roomMetaByAnchor = new Map()
      for (let i = 0; i < roomMetas.length; i++) {
        const rm = roomMetas[i]
        if (!rm || typeof rm.id !== 'string') continue
        roomMetaById.set(rm.id, rm)
        if (typeof rm.anchorSessionId === 'string' && rm.anchorSessionId) roomMetaByAnchor.set(rm.anchorSessionId, rm)
      }
      const selectedNativeHint = selectedId && sessionsState && sessionsState.byId ? sessionsState.byId[selectedId] : null
      const selectedMetaHint = selectedId ? roomMetaByAnchor.get(selectedId) : null
      const roomTitleHint = (selectedMetaHint && (selectedMetaHint.title || selectedMetaHint.name)) ||
        (selectedNativeHint && (selectedNativeHint.displayTitle || selectedNativeHint.title)) || ''
      const groupState = useGroupSnapshot(groupMode, selectedGroupId, groupNonce, selectedId, roomTitleHint)
      const groupSelectedGroup = groupMode && selectedGroupId && groupState.group && groupState.group.id === selectedGroupId ? groupState.group : null
      const groupActiveRunIds = groupSelectedGroup
        ? (Array.isArray(groupSelectedGroup.activeRunIds) && groupSelectedGroup.activeRunIds.length
          ? groupSelectedGroup.activeRunIds.map(String)
          : groupActiveRunsOf(groupSelectedGroup).map(function (r) { return String(r.id) }))
        : []
      const groupActiveRunIdsKey = groupActiveRunIds.join(',')
      const prevGroupActiveRunIdsRef = useRef({ groupId: '', ids: [] })
      const dmProgressTriggerPair = useState(0)
      const dmProgressTrigger = dmProgressTriggerPair[0]
      const setDmProgressTrigger = dmProgressTriggerPair[1]
      useEffect(function () {
        const prev = prevGroupActiveRunIdsRef.current
        const curGid = selectedGroupId || ''
        if (prev.groupId === curGid && prev.ids.length) {
          const curSet = new Set(groupActiveRunIds)
          const anyFinished = prev.ids.some(function (id) { return !curSet.has(id) })
          if (anyFinished) setDmProgressTrigger(function (n) { return n + 1 })
        }
        prevGroupActiveRunIdsRef.current = { groupId: curGid, ids: groupActiveRunIds.slice() }
      }, [selectedGroupId, groupActiveRunIdsKey])
      const dmProgressAnchor = (groupSelectedGroup && typeof groupSelectedGroup.anchorSessionId === 'string' && groupSelectedGroup.anchorSessionId) || selectedId || ''
      const dmProgressState = useGroupDmProgress(groupMode, selectedGroupId, dmProgressAnchor, dmProgressTrigger)
      useEffect(function () {
        if (!selectedId) return
        const byAnchor = roomMetaByAnchor.get(selectedId)
        const rid = byAnchor && byAnchor.id ? byAnchor.id : roomIdForAnchor(selectedId)
        if (rid && selectedGroupId !== rid) setSelectedGroupId(rid)
      }, [selectedId, roomsState.rooms])
      // v16 initial room selection for the default group view: once room
      // metadata is available, pick the room matching the current/remembered
      // native session, else the first non-archived room. Never leaves the
      // default view in DeepSeek private chat just because that was the last
      // mode used.
      useEffect(function () {
        if (!groupMode || selectedGroupId) return
        if (roomsState.loading) return
        const rooms = (Array.isArray(roomsState.rooms) ? roomsState.rooms : []).filter(function (r) { return r && r.id && r.archived !== true })
        if (!rooms.length) return
        const bySel = selectedId ? roomMetaByAnchor.get(selectedId) : null
        let chosen = bySel || null
        if (!chosen) {
          const remembered = readLocal(LS_LAST_SESSION)
          if (remembered) chosen = rooms.find(function (r) { return r.anchorSessionId === remembered }) || null
        }
        if (!chosen) chosen = rooms[0]
        setSelectedGroupId(chosen.id)
        if (chosen.anchorSessionId) setSelectedId(chosen.anchorSessionId)
      }, [groupMode, selectedGroupId, roomsState.loading, roomsState.rooms, selectedId])
      const groupHubIdsRef = useRef(new Set())
      const groupHubVersionPair = useState(0)
      const groupHubVersion = groupHubVersionPair[0]
      const setGroupHubVersion = groupHubVersionPair[1]
      const groupCodesRef = useRef(new Map())
      const groupClaimErrorsRef = useRef(new Map())
      const groupClaimAttemptedRef = useRef(new Set())
      const groupCodesTickPair = useState(0)
      const setGroupCodesTick = groupCodesTickPair[1]
      const addGroupHubId = function (id) {
        if (typeof id !== 'string' || !id || groupHubIdsRef.current.has(id)) return
        groupHubIdsRef.current.add(id)
        setGroupHubVersion(function (v) { return v + 1 })
      }
      const reloadGroups = function () { setGroupNonce(function (v) { return v + 1 }) }
      let groupPendingSig = ''
      if (groupMode && groupSelectedGroup && groupSelectedGroup.activeRun && typeof groupSelectedGroup.activeRun.id === 'string') {
        const gRun = groupSelectedGroup.activeRun
        groupPendingSig = gRun.id + '::' + (Array.isArray(gRun.members) ? gRun.members : []).filter(function (m) { return m && m.status === 'pending_approval' }).map(function (m) { return m.memberId }).join(',')
      }
      const groupRunning = (Array.isArray(groupState.groups) ? groupState.groups : []).some(function (g) { return g && (g.activeRunStatus === 'running' || g.activeRunStatus === 'queued') })
      useEffect(function () {
        if (groupState.group && groupState.group.hubSessionId) addGroupHubId(groupState.group.hubSessionId)
        if (groupState.group && groupState.group.clarifySessionId) addGroupHubId(groupState.group.clarifySessionId)
        const list = Array.isArray(groupState.groups) ? groupState.groups : []
        for (let i = 0; i < list.length; i++) {
          if (list[i] && list[i].hubSessionId) addGroupHubId(list[i].hubSessionId)
          if (list[i] && list[i].clarifySessionId) addGroupHubId(list[i].clarifySessionId)
        }
      }, [groupState.group, groupState.groups])
      useEffect(function () {
        // Leaving group mode (to a private thread) also drops one-time codes
        // and claim errors: they belong to the visible approval card only.
        const g = groupSelectedGroup
        const run = g && g.activeRun
        const pendingKeys = new Set()
        if (g && run && Array.isArray(run.members)) run.members.forEach(function (m) { if (m && m.status === 'pending_approval') pendingKeys.add(run.id + '|' + m.memberId) })
        let changed = false
        groupCodesRef.current.forEach(function (v, k) { if (!pendingKeys.has(k)) { groupCodesRef.current.delete(k); changed = true } })
        groupClaimErrorsRef.current.forEach(function (v, k) { if (!pendingKeys.has(k)) { groupClaimErrorsRef.current.delete(k); changed = true } })
        if (changed) setGroupCodesTick(function (v) { return v + 1 })
      }, [groupMode, groupSelectedGroup])
      function claimGroupCode(gid, runId, memberId, key) {
        postJsonRemote(GROUP_CLAIM_CODE_URL, { group_id: gid, run_id: runId, member_id: memberId }).then(function (json) {
          if (json && typeof json.code === 'string' && json.code) {
            groupCodesRef.current.set(key, { code: json.code, expiresAt: typeof json.expires_at === 'string' ? json.expires_at : '', createdAt: Date.now() })
          } else {
            groupClaimErrorsRef.current.set(key, t('groupClaimUnavailable'))
          }
          setGroupCodesTick(function (v) { return v + 1 })
          reloadGroups()
        }, function (err) {
          groupClaimErrorsRef.current.set(key, remoteErrorText(t, err, 'groupClaimUnavailable'))
          setGroupCodesTick(function (v) { return v + 1 })
        })
      }
      useEffect(function () {
        if (!groupMode || !groupSelectedGroup || !selectedGroupId) return
        const run = groupSelectedGroup.activeRun
        if (!run || !run.id || !Array.isArray(run.members)) return
        run.members.forEach(function (m) {
          if (!m || m.status !== 'pending_approval' || !m.memberId) return
          const key = run.id + '|' + m.memberId
          if (groupClaimAttemptedRef.current.has(key)) return
          groupClaimAttemptedRef.current.add(key)
          claimGroupCode(groupSelectedGroup.id, run.id, m.memberId, key)
        })
      }, [groupMode, selectedGroupId, groupPendingSig])

      // Measure the panel itself (not the window): the container-query root also
      // carries container-type:inline-size, and JS picks the structural branch.
      useEffect(function () {
        const el = rootRef.current
        if (!el) return undefined
        const measure = function () {
          let w = 0
          try { w = el.getBoundingClientRect().width || el.clientWidth || 0 } catch (e) { w = 0 }
          setWidth(function (prev) { return Math.abs(prev - w) < 1 ? prev : w })
        }
        measure()
        if (typeof ResizeObserver !== 'undefined') {
          const ro = new ResizeObserver(measure)
          ro.observe(el)
          return function () { try { ro.disconnect() } catch (e) { /* ignore */ } }
        }
        if (typeof window !== 'undefined') {
          window.addEventListener('resize', measure)
          return function () { window.removeEventListener('resize', measure) }
        }
        return undefined
      }, [])

      const mainViewId = currentMainViewSessionId(sessionsState)
      const visible = React.useMemo(function () {
        // v9: a native anchor stays blank when the room has only Gemini/group/
        // intranet activity (the DeepSeek transcript never receives a message).
        // Keep every anchor that the employee center knows as an active room,
        // bound Gemini conversation, or remote-activity caller; otherwise
        // switching away would hide that existing room from the list.
        const keepIds = []
        if (selectedId) keepIds.push(selectedId)
        else if (mainViewId) keepIds.push(mainViewId)
        if (pendingNewAnchor) keepIds.push(pendingNewAnchor)
        for (let i = 0; i < roomMetas.length; i++) {
          const rm = roomMetas[i]
          if (rm && typeof rm.anchorSessionId === 'string' && rm.anchorSessionId) keepIds.push(rm.anchorSessionId)
        }
        if (known && typeof known.forEach === 'function') {
          known.forEach(function (kb, id) { if (id && kb && kb.bound) keepIds.push(id) })
        }
        if (remoteKnownRef.current && typeof remoteKnownRef.current.forEach === 'function') {
          remoteKnownRef.current.forEach(function (value, id) { if (id) keepIds.push(id) })
        }
        // v22: blank anchors that own a ChatGPT private binding stay listed too.
        knownCodexBindings.forEach(function (value, id) { if (id) keepIds.push(id) })
        const base = filterVisibleSessions(sessionsState, workspaces, keepIds)
        const hubs = groupHubIdsRef.current
        const hidden = Array.isArray(roomsState.hiddenSessionIds) ? roomsState.hiddenSessionIds : []
        const hiddenSet = new Set(hidden)
        return base.filter(function (s) {
          if (hubs && hubs.size && hubs.has(s.id)) return false
          if (hiddenSet.has(s.id)) return false
          return true
        })
      }, [sessionsState, workspaces, selectedId, mainViewId, groupHubVersion, roomsState.hiddenSessionIds, roomsState.rooms, known, knownBindingsVersion, codexBindingsVersion, pendingNewAnchor])

      // Default selection: the local session the user was viewing before entering
      // the panel (retainedBy.mainView > 0), else the last remembered selection,
      // else the most recently active known Gemini-bound session, else the first.
      useEffect(function () {
        // v8: a migrated legacy room can be open in group mode with no native
        // anchor yet (selectedId ''). The unified default picker must not jump
        // to a unrelated native room in that case.
        if (groupMode && selectedGroupId) return
        // A migrated room's freshly claimed private anchor may not be present
        // in the native session list yet; never override the deliberate room
        // selection with an unrelated default native session.
        const selectedLegacyMeta = selectedGroupId ? roomMetaById.get(selectedGroupId) : null
        if (selectedId && selectedLegacyMeta && selectedLegacyMeta.kind === 'legacy-group') return
        // v9: a just-created embedded conversation may arrive from the session
        // stream a beat after /api/rooms/new returns; never replace it with an
        // older default session in the meantime.
        if (pendingNewAnchor && selectedId === pendingNewAnchor) return
        if (!visible.length) {
            if (selectedId) setSelectedId('')
            return
        }
        let has = false
        for (let i = 0; i < visible.length; i++) if (visible[i].id === selectedId) { has = true; break }
        if (has) return
        let pick = null
        for (let i = 0; i < visible.length; i++) {
          const rb = visible[i].retainedBy
          if (rb && rb.mainView > 0) { pick = visible[i]; break }
        }
        if (!pick) {
          const remembered = readLocal(LS_LAST_SESSION)
          if (remembered) {
            for (let i = 0; i < visible.length; i++) if (visible[i].id === remembered) { pick = visible[i]; break }
          }
        }
        if (!pick) {
          let best = null
          let bestAt = -Infinity
          for (let i = 0; i < visible.length; i++) {
            const kb = knownBindings.get(visible[i].id)
            if (!kb || !kb.bound) continue
            const at = Number(visible[i].updatedAt) || 0
            if (at > bestAt) { bestAt = at; best = visible[i] }
          }
          pick = best
        }
        if (!pick) pick = visible[0]
        setSelectedId(pick.id)
      }, [visible, selectedId, pendingNewAnchor])

      useEffect(function () {
        if (!pendingNewAnchor) return
        if (sessionsState && sessionsState.byId && sessionsState.byId[pendingNewAnchor]) setPendingNewAnchor('')
      }, [sessionsState, pendingNewAnchor])

      useEffect(function () {
        if (selectedId) writeLocal(LS_LAST_SESSION, selectedId)
      }, [selectedId])

      // When the selection changes, expand every workspace on the selected
      // branch (direct owner + ancestors) so the selected row is visible. A
      // manual collapse of the already-selected branch is not undone.
      useEffect(function () {
        if (!selectedId) return
        if (lastAutoExpandRef.current === selectedId) return
        // Do not mark the selection as handled until its direct workspace is
        // actually found: workspaces may load after the sessions/selection.
        const branchIds = workspaceBranchIdsForSession(selectedId, workspaces)
        if (!branchIds || !branchIds.length) return
        lastAutoExpandRef.current = selectedId
        setViewPrefs(function (prev) {
          let changed = false
          const nextCollapsed = Object.assign({}, prev.collapsed)
          for (let i = 0; i < branchIds.length; i++) {
            if (nextCollapsed[branchIds[i]]) { delete nextCollapsed[branchIds[i]]; changed = true }
          }
          if (!changed) return prev
          const next = { groupBy: prev.groupBy, collapsed: nextCollapsed }
          writeSessionViewPrefs(next)
          return next
        })
      }, [selectedId, workspaces])

      const snap = useSessionSnapshot(selectedId, !!selectedId && !groupMode, { fast: !!awaiting && !groupMode })
      const data = snap.data
      // --- v22 ChatGPT private snapshot + shared quota/peak status ---
      const codexSnap = useCodexSnapshot(selectedId, !!selectedId && !groupMode && effectiveEmployee === 'codex')
      const codexQuotaState = useCodexQuota(true)
      const mode = (mobile || (width > 0 && width < 600)) ? 'narrow' : ((width > 0 && width < 880) ? 'mid' : 'wide')
      const activeTurn = data && data.active_turn && data.active_turn.status === 'running' ? data.active_turn : null
      const activeSessionId = activeTurn && typeof activeTurn.dsh_session_id === 'string' ? activeTurn.dsh_session_id : ''
      const turns = data && Array.isArray(data.turns) ? data.turns : []
      const runningHere = !!(data && (turns.some(isRunningTurn)
        || (data.status && (data.status.state === 'thinking' || data.status.state === 'tool'))
        || (activeTurn && activeTurn.dsh_session_id === selectedId)))
      const occupiedId = activeSessionId
      const busyOther = !!activeTurn && activeTurn.dsh_session_id !== selectedId
      const occupiedSession = occupiedId && sessionsState && sessionsState.byId ? sessionsState.byId[occupiedId] : null
      const busyTitle = occupiedSession ? (occupiedSession.displayTitle || occupiedSession.title || occupiedId) : (occupiedId ? shortId(occupiedId, 16) : '')
      const occupiedVisible = !!occupiedId && visible.some(function (s) { return s.id === occupiedId })
      const selected = selectedId && sessionsState && sessionsState.byId ? sessionsState.byId[selectedId] : null
      const selectedStatus = selected && statuses && typeof statuses.get === 'function' ? statuses.get(selected.id) : null
      const dsStatus = dsCodeOfStatus(selectedStatus)
      const summaryBusy = anyKnownRunning()
      const gemAgg = aggregateGemini(data, activeTurn, summaryBusy)

      // v8 unified conversation list: every native session is a room; enrich
      // rows with Host room metadata (title/preview/status) and append migrated
      // legacy rooms that have no visible native anchor yet.
      const baseRoomRows = buildRows(visible, known, statuses, 'deepseek', t, activeSessionId, remoteKnownRef.current)
      const roomRows = baseRoomRows.map(function (row) {
        const s = row.session
        const derivedId = roomIdForAnchor(s.id)
        const meta = roomMetaById.get(derivedId) || roomMetaByAnchor.get(s.id) || null
        const rid = meta && meta.id ? meta.id : derivedId
        const title = (meta && (meta.title || meta.name)) || s.displayTitle || s.title || shortId(s.id, 18)
        const metaUpdated = Math.max(Number(meta && meta.updatedAt) || 0, Number(meta && meta.lastMessageAt) || 0)
        const updatedAt = Math.max(Number(s.updatedAt) || 0, metaUpdated)
        const groupRunning = !!(meta && (meta.activeRunStatus === 'running' || meta.activeRunStatus === 'queued'))
        const session = Object.assign({}, s, { title: title, displayTitle: title, updatedAt: updatedAt, roomId: rid, roomKind: 'native' })
        const summary = (meta && meta.lastMessagePreview) ? ('群聊 · ' + String(meta.lastMessagePreview).slice(0, 80)) : row.summary
        return Object.assign({}, row, {
          session: session,
          roomId: rid,
          summary: summary,
          running: !!(row.running || groupRunning),
          employeeRunning: !!(row.employeeRunning || groupRunning),
          groupRunning: groupRunning,
        })
      })
      const archivedSessionSet = new Set(workspaces && Array.isArray(workspaces.archivedSessionIds) ? workspaces.archivedSessionIds : [])
      const extraRoomRows = []
      for (let i = 0; i < roomMetas.length; i++) {
        const meta = roomMetas[i]
        if (!meta || meta.kind !== 'legacy-group') continue
        if (meta.archived === true) continue
        if (meta.anchorSessionId && archivedSessionSet.has(meta.anchorSessionId)) continue
        if (meta.anchorSessionId && visible.some(function (s) { return s.id === meta.anchorSessionId })) continue
        const rid = meta.id
        const title = meta.title || meta.name || rid
        const updatedAt = Math.max(Number(meta.updatedAt) || 0, Number(meta.lastMessageAt) || 0)
        const groupRunning = meta.activeRunStatus === 'running' || meta.activeRunStatus === 'queued'
        const synthetic = {
          id: 'room:' + rid,
          title: title,
          displayTitle: title,
          cwd: meta.cwd || '',
          updatedAt: updatedAt,
          roomId: rid,
          roomKind: 'legacy-group',
          legacyRoom: true,
          blank: false,
          origin: '',
        }
        extraRoomRows.push({
          session: synthetic,
          bound: false,
          showBind: false,
          summary: meta.lastMessagePreview ? ('群聊 · ' + String(meta.lastMessagePreview).slice(0, 80)) : '',
          running: groupRunning,
          employeeRunning: groupRunning,
          groupRunning: groupRunning,
          roomId: rid,
        })
      }
      const rows = roomRows.concat(extraRoomRows)
      const pinnedIds = workspaces && Array.isArray(workspaces.pinnedSessionIds) ? workspaces.pinnedSessionIds : []
      const sessionTree = buildWorkspaceTree(viewPrefs.groupBy, workspaces, roomRows, pinnedIds, viewPrefs.collapsed, t, extraRoomRows)
      const awaitingHere = !!(awaiting && awaiting.sessionId === selectedId)
      const composerErr = composerError && composerError.sessionId === selectedId ? composerError.text : ''
      const actionErr = actionError && actionError.sessionId === selectedId ? actionError.text : ''
      const sendingHere = !!selectedId && sendingFor === selectedId
      const stoppingHere = !!selectedId && stoppingFor === selectedId
      const newingHere = !!selectedId && newingFor === selectedId
      const draft = selectedId ? (draftsRef.current.get(selectedId) || '') : ''
      const noticeText = handoffNotice && handoffNotice.text ? handoffNotice.text : ''
      const now = useNow(!groupMode && (!!activeTurn || runningHere || awaitingHere))
      // --- v22 ChatGPT derived values ---
      const codexRunningHere = !!(codexSnap.data && (codexSnap.data.running === true
        || (Array.isArray(codexSnap.data.turns) && codexSnap.data.turns.some(isRunningTurn))))
      const codexSendingHere = !!selectedId && codexSendingFor === selectedId
      const codexStoppingHere = !!selectedId && codexStoppingFor === selectedId
      const codexResettingHere = !!selectedId && codexResettingFor === selectedId
      const codexDraft = selectedId ? (codexDraftsRef.current.get(selectedId) || '') : ''
      const codexAwaitingHere = !!(codexAwaiting && codexAwaiting.sessionId === selectedId)
      const codexComposerErr = codexComposerError && codexComposerError.sessionId === selectedId ? codexComposerError.text : ''
      const codexActionErr = codexActionError && codexActionError.sessionId === selectedId ? codexActionError.text : ''
      // --- v2.1 出差 DS derived values ---
      const remoteData = remoteHook.data
      const remoteLoading = remoteHook.loading
      const remoteError = remoteHook.error
      const remoteCodes = remoteCodesRef.current
      const remoteDraft = selectedId ? (remoteDraftsRef.current.get(selectedId) || '') : ''
      const remoteSendingHere = !!selectedId && remoteSendingFor === selectedId
      const remoteNewingHere = !!selectedId && remoteNewingFor === selectedId
      const remoteConn = remoteData && remoteData.connectivity && typeof remoteData.connectivity === 'object' ? remoteData.connectivity : null
      const remoteComposerErr = remoteComposerError && remoteComposerError.sessionId === selectedId ? remoteComposerError.text : ''
      const remoteActErr = remoteActionError && remoteActionError.sessionId === selectedId ? remoteActionError.text : ''
      const remoteNoticeText = remoteNotice && remoteNotice.text ? remoteNotice.text : ''
      const remoteOptimistic = selectedId && remoteNewOptimistic[selectedId] ? remoteNewOptimistic[selectedId] : null
      let remoteDisabledReason = ''
      if (!selectedId) remoteDisabledReason = t('placeholderNoSession')
      else if (!remoteConfigured) remoteDisabledReason = t('remoteUnconfiguredHint')
      else if (remoteConn && remoteConn.state === 'offline') {
        remoteDisabledReason = (typeof remoteConn.error === 'string' && remoteConn.error)
          ? remoteConn.error.slice(0, 300) : t('remoteOfflineGeneric')
      }
      let remotePlaceholder = t('remotePlaceholder')
      if (!selectedId) remotePlaceholder = t('placeholderNoSession')
      else if (!remoteConfigured) remotePlaceholder = t('remotePlaceholderUnconfigured')
      else if (remoteConn && remoteConn.state === 'offline') remotePlaceholder = t('remotePlaceholderOffline')

      // Clear "已发送，等待开始" as soon as a new turn shows up (beforeCount /
      // last turn id / running turn). No wall-clock window that a fast previous
      // turn could satisfy.
      useEffect(function () {
        if (!awaiting || awaiting.sessionId !== selectedId || !data) return
        const list = Array.isArray(data.turns) ? data.turns : []
        const last = list.length ? list[list.length - 1] : null
        const lastId = last ? String(last.turn_id || '') : ''
        const hasRunning = list.some(isRunningTurn)
        const isNew = list.length > awaiting.beforeCount
        const lastChanged = !!lastId && lastId !== (awaiting.beforeLastTurnId || '')
        if (hasRunning || isNew || lastChanged) setAwaiting(null)
      }, [data, awaiting, selectedId])

      useEffect(function () {
        if (!awaiting) return undefined
        const target = awaiting
        const timer = setTimeout(function () {
          setAwaiting(function (a) { return a && a.sentAt === target.sentAt ? null : a })
          setComposerError(function (cur) { return cur || { sessionId: target.sessionId, text: t('awaitingTimeout') } })
        }, 15000)
        return function () { clearTimeout(timer) }
      }, [awaiting])

      // v22: clear the optimistic ChatGPT "sent" state as soon as the snapshot
      // reports a new turn / running state / the same message; timeout is honest.
      useEffect(function () {
        if (!codexAwaiting || codexAwaiting.sessionId !== selectedId || !codexSnap.data) return
        const list = Array.isArray(codexSnap.data.turns) ? codexSnap.data.turns : []
        const last = list.length ? list[list.length - 1] : null
        const hasRunning = codexSnap.data.running === true || list.some(function (x) { return x && x.status === 'running' })
        const isNew = list.length > codexAwaiting.beforeCount
        const sameText = !!(last && String(last.user_text || '') === codexAwaiting.text)
        if (hasRunning || isNew || sameText) setCodexAwaiting(null)
      }, [codexSnap.data, codexAwaiting, selectedId])
      useEffect(function () {
        if (!codexAwaiting) return undefined
        const target = codexAwaiting
        const timer = setTimeout(function () {
          setCodexAwaiting(function (a) { return a && a.sentAt === target.sentAt ? null : a })
          setCodexComposerError(function (cur) { return cur || { sessionId: target.sessionId, text: t('awaitingTimeout') } })
        }, 15000)
        return function () { clearTimeout(timer) }
      }, [codexAwaiting])
      // v22: remember sessions that own a ChatGPT binding so blank native anchors
      // stay listed after switching away (keepIds).
      useEffect(function () {
        if (!selectedId || !codexSnap.data) return
        if (rememberCodexBinding(selectedId, codexSnap.data.bound === true)) setCodexBindingsVersion(function (v) { return v + 1 })
      }, [selectedId, codexSnap.data])

      useEffect(function () {
        if (!handoffNotice) return undefined
        const timer = setTimeout(function () { setHandoffNotice(null) }, 7000)
        return function () { clearTimeout(timer) }
      }, [handoffNotice])

      // A pending Gemini -> DeepSeek draft handoff is tied to one session and
      // to the DeepSeek workspace; changing session or unmounting aborts it.
      useEffect(function () {
        abortHandoff()
      }, [selectedId])
      useEffect(function () {
        return function () { abortHandoff() }
      }, [])

      // If the saved employee was 'intranet' but health failed, fall back to
      // DeepSeek once the probe has actually completed (never before: a slow
      // probe must not overwrite a valid stored choice).
      useEffect(function () {
        if (employee === 'intranet' && healthChecked && !healthAvailable) {
          setEmployee('deepseek')
          writeLocal(LS_LAST_EMPLOYEE, 'deepseek')
          setProcessOpen(false)
        }
      }, [employee, healthChecked, healthAvailable])

      useEffect(function () {
        if (!remoteNotice) return undefined
        const timer = setTimeout(function () { setRemoteNotice(null) }, REMOTE_NOTICE_MS)
        return function () { clearTimeout(timer) }
      }, [remoteNotice])

      useEffect(function () {
        if (mode !== 'mid') setDrawerOpen(false)
      }, [mode])

      useEffect(function () {
        if (!drawerOpen || typeof document === 'undefined') return undefined
        const onKey = function (e) { if (e && e.key === 'Escape') setDrawerOpen(false) }
        document.addEventListener('keydown', onKey)
        return function () { document.removeEventListener('keydown', onKey) }
      }, [drawerOpen])

      const updateCollapsed = function (v) {
        setCollapsed(!!v)
        writeLocal(LS_COLLAPSED, v ? '1' : '0')
      }

      // ---- v8 room selection / in-room mode switching ----
      const currentRoomId = function () {
        if (selectedGroupId && (roomMetaById.has(selectedGroupId) || !selectedId)) return selectedGroupId
        if (selectedId) {
          const byAnchor = roomMetaByAnchor.get(selectedId)
          return byAnchor && byAnchor.id ? byAnchor.id : roomIdForAnchor(selectedId)
        }
        return ''
      }
      const openRoomMemory = function () {
        const rid = currentRoomId()
        if (!rid) return
        if (roomMetaById.has(rid) || !selectedId) {
          setRoomMemOpen(true)
          return
        }
        // Native room first opened in a private thread: materialize only its
        // room record (no hub/clarify session) so the room-level shared-memory
        // drawer can list/save this room's scope in either mode.
        const mode = roomModeFromState(groupMode, effectiveEmployee)
        const payload = { room_id: rid, anchor_session_id: selectedId, mode: mode }
        if (roomTitleHint) payload.title = roomTitleHint
        postJsonRemote(ROOM_MODE_URL, payload).then(function () {
          reloadRooms()
          setRoomMemOpen(true)
        }, function (err) {
          setActionError({ sessionId: selectedId, text: errorTextForRoom(err, 'roomModeFailed') })
        })
      }
      const persistRoomMode = function (roomId, mode, anchorId) {
        if (!roomId) return Promise.resolve(null)
        writeRoomMode(roomId, mode)
        const payload = { room_id: roomId, mode: mode }
        if (anchorId) payload.anchor_session_id = anchorId
        if (roomTitleHint) payload.title = roomTitleHint
        return postJsonRemote(ROOM_MODE_URL, payload).then(function (json) {
          reloadRooms()
          return json
        }, function () {
          // The local mode choice still holds; next successful group snapshot
          // or explicit switch retries persistence. Never block switching UI.
          return null
        })
      }
      const ensureLegacyAnchorFor = function (roomId) {
        const meta = roomMetaById.get(roomId)
        if (meta && meta.anchorSessionId) return Promise.resolve(meta.anchorSessionId)
        return postJsonRemote(ROOM_ANCHOR_URL, { room_id: roomId }).then(function (json) {
          const sid = json && typeof json.anchor_session_id === 'string' ? json.anchor_session_id : ''
          if (!sid) throw Object.assign(new Error(t('roomAnchorFailed')), { serverMessage: t('roomAnchorFailed') })
          reloadRooms()
          return sid
        })
      }
      const applyRoomMode = function (roomId, mode, anchorId, persist) {
        const normalized = normalizeRoomMode(mode) || 'group'
        if (!roomId) return Promise.resolve(false)
        if (persist) {
          writeRoomMode(roomId, normalized)
          const payload = { room_id: roomId, mode: normalized }
          if (anchorId) payload.anchor_session_id = anchorId
          if (roomTitleHint) payload.title = roomTitleHint
          postJsonRemote(ROOM_MODE_URL, payload).then(function () { reloadRooms() }, function () { /* keep local mode */ })
        }
        setSelectedGroupId(roomId)
        if (anchorId) setSelectedId(anchorId)
        else if (normalized === 'group') setSelectedId('')
        if (normalized === 'group') {
          abortHandoff()
          setGroupMode(true)
          setProcessOpen(false)
          setDrawerOpen(false)
          setMobilePage('chat')
          setInboxFocus(null)
          return Promise.resolve(true)
        }
        let emp = roomModeToEmployee(normalized)
        if (emp === 'intranet' && !healthAvailable) emp = 'deepseek'
        if (emp === 'deepseek' && normalized !== 'dm:deepseek') writeRoomMode(roomId, 'dm:deepseek')
        if (emp !== 'deepseek') abortHandoff()
        setGroupMode(false)
        setEmployee(emp)
        writeLocal(LS_LAST_EMPLOYEE, emp)
        if (emp !== 'gemini') setProcessOpen(false)
        setDrawerOpen(false)
        setMobilePage('chat')
        setActionError(null)
        setInboxFocus(null)
        return Promise.resolve(true)
      }
      const errorTextForRoom = function (e, fallbackKey) {
        const msg = e && typeof e.serverMessage === 'string' && e.serverMessage ? e.serverMessage : ''
        return msg || t(fallbackKey || 'roomModeFailed')
      }

      // ---- v7 P0 inbox handlers: navigation projection only, never approvals ----
      const openInbox = function () { setInboxOpen(true); loadInbox() }
      const closeInbox = function () { setInboxOpen(false) }
      const jumpFromInbox = function (item) {
        setInboxOpen(false)
        setInboxNotice('')
        if (!item || typeof item !== 'object') return
        const gid = typeof item.groupId === 'string' ? item.groupId : ''
        const token = (inboxFocusSeqRef.current += 1)
        // Private out-of-office DS pending: switch that room to dm:intranet and
        // keep the same local anchor session so its task card is located.
        if (item.type === 'remote_approval' && item.source === 'remote' && !gid) {
          const sid = typeof item.callerSessionId === 'string' ? item.callerSessionId : ''
          if (!sid) { setInboxNotice(t('groupInboxRemoteNoSession')); return }
          if (!healthAvailable) { setInboxNotice(t('groupInboxRemoteOffline')); return }
          const rid = roomIdForAnchor(sid)
          applyRoomMode(rid, 'dm:intranet', sid, false)
          return
        }
        if (!gid) { setInboxNotice(t('groupInboxJumpMissing')); return }
        const meta = roomMetaById.get(gid)
        const anchor = meta && typeof meta.anchorSessionId === 'string' ? meta.anchorSessionId : ''
        applyRoomMode(gid, 'group', anchor, false).then(function () {
          setInboxFocus({
            kind: 'run', groupId: gid,
            runId: typeof item.runId === 'string' ? item.runId : '',
            memberId: typeof item.memberId === 'string' ? item.memberId : '',
            remoteRequestId: typeof item.remoteRequestId === 'string' ? item.remoteRequestId : '',
            jumpSeq: token,
          })
        })
      }
      const switchEmployee = function (id) {
        if (id !== 'gemini' && id !== 'deepseek' && id !== 'intranet' && id !== 'codex') return
        if (id === 'intranet' && !healthAvailable) return
        const rid = currentRoomId()
        const meta = rid ? roomMetaById.get(rid) : null
        if (meta && meta.kind === 'legacy-group' && !meta.anchorSessionId) {
          ensureLegacyAnchorFor(rid).then(function (anchor) {
            return applyRoomMode(rid, 'dm:' + id, anchor, true)
          }).catch(function (e) { setActionError({ sessionId: selectedId, text: errorTextForRoom(e, 'roomAnchorFailed') }) })
          return
        }
        const anchor = selectedId || (meta && meta.anchorSessionId) || ''
        applyRoomMode(rid, 'dm:' + id, anchor, true)
      }
      const setViewMode = function (nextMode) {
        const normalized = normalizeGroupBy(nextMode)
        if (!normalized) return
        setViewPrefs(function (prev) {
          if (prev.groupBy === normalized) return prev
          const next = { groupBy: normalized, collapsed: prev.collapsed }
          writeSessionViewPrefs(next)
          return next
        })
      }
      const toggleWorkspace = function (workspaceId) {
        if (!workspaceId) return
        setViewPrefs(function (prev) {
          const nextCollapsed = Object.assign({}, prev.collapsed)
          if (nextCollapsed[workspaceId]) delete nextCollapsed[workspaceId]
          else nextCollapsed[workspaceId] = true
          const next = { groupBy: prev.groupBy, collapsed: nextCollapsed }
          writeSessionViewPrefs(next)
          return next
        })
      }
      const selectSession = function (id) {
        if (!id) return
        if (id !== selectedId) abortHandoff()
        setDrawerOpen(false)
        setActionError(null)
        setInboxFocus(null)
        const localModes = readRoomModes()
        // Migrated legacy room row (synthetic until its first private use
        // claims a native anchor): default group; single chat lazily claims.
        if (String(id).indexOf('room:') === 0) {
          const rid = String(id).slice(5)
          const meta = roomMetaById.get(rid)
          const modeWanted = localModes[rid] || (meta && normalizeRoomMode(meta.lastMode)) || 'group'
          if (modeWanted.indexOf('dm:') === 0) {
            const anchor = meta && meta.anchorSessionId ? meta.anchorSessionId : ''
            if (anchor) {
              applyRoomMode(rid, modeWanted, anchor, false)
            } else {
              ensureLegacyAnchorFor(rid).then(function (sid) {
                return applyRoomMode(rid, modeWanted, sid, false)
              }).catch(function (e) { setActionError({ sessionId: selectedId, text: errorTextForRoom(e, 'roomAnchorFailed') }) })
            }
          } else {
            applyRoomMode(rid, 'group', (meta && meta.anchorSessionId) || '', false)
          }
          return
        }
        const byAnchor = roomMetaByAnchor.get(id)
        const rid = byAnchor && byAnchor.id ? byAnchor.id : roomIdForAnchor(id)
        // Unrecorded native rooms inherit the current room mode (like private
        // chat kept the selected employee across sessions); once a room has an
        // explicit saved lastMode/meta, its own value wins.
        let modeWanted = localModes[rid] || (byAnchor && normalizeRoomMode(byAnchor.lastMode)) || roomModeFromState(groupMode, effectiveEmployee)
        if (modeWanted.indexOf('dm:') === 0) {
          applyRoomMode(rid, modeWanted, id, false)
        } else {
          applyRoomMode(rid, 'group', id, false)
        }
      }
      const changeDraft = function (text) {
        const sid = selectedId
        if (!sid) return
        if (text) draftsRef.current.set(sid, text)
        else draftsRef.current.delete(sid)
        setDraftTick(function (v) { return v + 1 })
      }
      const fillDraft = function (text) {
        const sid = selectedId
        if (!sid) return
        const next = String(text || '')
        if (next) draftsRef.current.set(sid, next)
        else draftsRef.current.delete(sid)
        setDraftTick(function (v) { return v + 1 })
        setFocusTick(function (v) { return v + 1 })
        setComposerError(null)
      }
      const pickStarter = function (text) {
        const sid = selectedId
        if (!sid) return
        const cur = draftsRef.current.get(sid) || ''
        const next = cur.trim() ? cur.replace(/\s+$/, '') + '\n' + text : text
        draftsRef.current.set(sid, next)
        setDraftTick(function (v) { return v + 1 })
        setFocusTick(function (v) { return v + 1 })
      }
      const changeModel = function (v) {
        setModel(v)
        writeLocal(LS_MODEL, v)
      }
      // ---- v22 ChatGPT (Codex) private handlers ----
      const changeCodexDraft = function (text) {
        const sid = selectedId
        if (!sid) return
        if (text) codexDraftsRef.current.set(sid, text)
        else codexDraftsRef.current.delete(sid)
        setDraftTick(function (v) { return v + 1 })
      }
      const pickCodexStarter = function (text) {
        const sid = selectedId
        if (!sid) return
        const cur = codexDraftsRef.current.get(sid) || ''
        const next = cur.trim() ? cur.replace(/\s+$/, '') + '\n' + text : text
        codexDraftsRef.current.set(sid, next)
        setDraftTick(function (v) { return v + 1 })
        setFocusTick(function (v) { return v + 1 })
      }
      const fillCodexDraft = function (text) {
        const sid = selectedId
        if (!sid) return
        const next = String(text || '')
        if (next) codexDraftsRef.current.set(sid, next)
        else codexDraftsRef.current.delete(sid)
        setDraftTick(function (v) { return v + 1 })
        setFocusTick(function (v) { return v + 1 })
        setCodexComposerError(null)
      }
      const sendCodex = function (payload) {
        const sid = selectedId
        if (!sid) return Promise.resolve(null)
        if (codexSendingFor === sid || codexStoppingFor === sid) return Promise.resolve(null)
        const opts = payload && typeof payload === 'object' ? payload : {}
        const text = typeof opts.text === 'string' ? opts.text : (codexDraftsRef.current.get(sid) || '')
        if (!text.trim()) return Promise.resolve(null)
        if (text.length > MAX_MESSAGE_CHARS) {
          setCodexComposerError({ sessionId: sid, text: t('tooLong') })
          return Promise.resolve(null)
        }
        if (codexRunningHere) return Promise.resolve(null)
        const body = { dsh_session_id: sid, text: text, sandbox: typeof opts.sandbox === 'string' && opts.sandbox ? opts.sandbox : CODEX_DEFAULT_SANDBOX }
        if (typeof opts.model === 'string' && opts.model) body.model = opts.model
        if (typeof opts.effort === 'string' && opts.effort) body.effort = opts.effort
        const beforeCount = codexSnap.data && Array.isArray(codexSnap.data.turns) ? codexSnap.data.turns.length : 0
        const sentAt = Date.now()
        setCodexSendingFor(sid)
        setCodexComposerError(null)
        setCodexActionError(null)
        return postJson(CODEX_SEND_URL, body).then(function (json) {
          // Clear the draft only when it is still exactly the text that was sent.
          if ((codexDraftsRef.current.get(sid) || '') === text) {
            codexDraftsRef.current.delete(sid)
            setDraftTick(function (v) { return v + 1 })
          }
          setCodexAwaiting({ sessionId: sid, text: text, beforeCount: beforeCount, sentAt: sentAt })
          setCodexSendingFor(function (cur) { return cur === sid ? '' : cur })
          setCodexComposerError(null)
          setScrollReset(function (v) { return v + 1 })
          codexSnap.reload()
          return json
        }, function (err) {
          setCodexSendingFor(function (cur) { return cur === sid ? '' : cur })
          setCodexComposerError({ sessionId: sid, text: codexErrorText(t, err, 'sendFailed') })
          return null
        })
      }
      const stopCodex = function () {
        const sid = selectedId
        if (!sid || codexStoppingFor === sid) return Promise.resolve(null)
        setCodexStoppingFor(sid)
        setCodexComposerError(null)
        return postJson(CODEX_CANCEL_URL, { dsh_session_id: sid }).then(function (json) {
          setCodexStoppingFor(function (cur) { return cur === sid ? '' : cur })
          codexSnap.reload()
          return json
        }, function (err) {
          setCodexStoppingFor(function (cur) { return cur === sid ? '' : cur })
          setCodexComposerError({ sessionId: sid, text: codexErrorText(t, err, 'stopFailed') })
          return null
        })
      }
      const resetCodex = function () {
        const sid = selectedId
        if (!sid || codexResettingFor === sid) return Promise.resolve(null)
        if (codexRunningHere) {
          setCodexActionError({ sessionId: sid, text: t('codexStopBeforeNew') })
          return Promise.resolve(null)
        }
        setCodexResettingFor(sid)
        setCodexActionError(null)
        setCodexComposerError(null)
        return postJson(CODEX_RESET_URL, { dsh_session_id: sid }).then(function (json) {
          codexDraftsRef.current.delete(sid)
          setDraftTick(function (v) { return v + 1 })
          setCodexAwaiting(function (a) { return a && a.sessionId === sid ? null : a })
          setScrollReset(function (v) { return v + 1 })
          setCodexResettingFor(function (cur) { return cur === sid ? '' : cur })
          codexSnap.reload()
          return json
        }, function (err) {
          setCodexResettingFor(function (cur) { return cur === sid ? '' : cur })
          setCodexActionError({ sessionId: sid, text: codexErrorText(t, err, 'newFailed') })
          return null
        })
      }
      const refreshSummary = function () { setSummaryNonce(function (v) { return v + 1 }) }
      const writeDraftFor = function (sid, text) {
        if (!sid) return
        if (text) draftsRef.current.set(sid, text)
        else draftsRef.current.delete(sid)
        setDraftTick(function (v) { return v + 1 })
        setFocusTick(function (v) { return v + 1 })
      }
      // Lightweight handoff DeepSeek -> Gemini: read the clipboard (may be
      // denied or whitespace-only -> just switch), switch to Gemini and merge
      // non-blank text into that session's draft. Clipboard is read only on
      // this explicit click; nothing is sent.
      const transferToGemini = function () {
        const sid = selectedId
        abortHandoff()
        setEmployee('gemini')
        writeLocal(LS_LAST_EMPLOYEE, 'gemini')
        setActionError(null)
        setDrawerOpen(false)
        const finish = function (text) {
          const copied = nonBlankClipboardText(text)
          if (copied) {
            const cur = sid ? (draftsRef.current.get(sid) || '') : ''
            writeDraftFor(sid, mergeDraftText(cur, copied))
            setHandoffNotice({ text: t('toGeminiFilled'), at: Date.now() })
          } else {
            setHandoffNotice({ text: t('toGeminiSwitchedNoClipboard'), at: Date.now() })
          }
        }
        try {
          if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
            Promise.resolve(navigator.clipboard.readText()).then(function (text) { finish(text) }, function () { finish('') })
          } else finish('')
        } catch (e) { finish('') }
      }
      // Handoff Gemini reply -> DeepSeek native draft. Never sends anything: the
      // injected fillDeepSeekDraft only fills/appends the draft and focuses.
      // Each click gets an AbortController; leaving DeepSeek, changing session,
      // unmounting or starting a newer handoff aborts the pending one.
      const transferToDeepSeek = function (replyText) {
        const sid = selectedId
        const payload = handoffTextFromGemini(replyText)
        if (!sid || !payload) return
        abortHandoff()
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
        const token = { controller: controller, aborted: false }
        handoffAbortRef.current = token
        const signal = controller ? controller.signal : undefined
        setEmployee('deepseek')
        writeLocal(LS_LAST_EMPLOYEE, 'deepseek')
        setActionError(null)
        setProcessOpen(false)
        setDrawerOpen(false)
        const isCurrent = function () {
          return handoffAbortRef.current === token && !token.aborted && !(signal && signal.aborted)
        }
        const stillSameTarget = function () {
          return employeeRef.current === 'deepseek' && selectedIdRef.current === sid
        }
        const release = function () {
          if (handoffAbortRef.current === token) handoffAbortRef.current = null
        }
        let fillPromise
        try {
          fillPromise = typeof fillDeepSeekDraft === 'function'
            ? fillDeepSeekDraft(sid, payload, signal)
            : { status: 'timeout', reason: 'unavailable' }
        } catch (e) {
          fillPromise = { status: 'timeout', reason: 'threw' }
        }
        Promise.resolve(fillPromise).catch(function () {
          return { status: 'timeout', reason: 'rejected' }
        }).then(function (result) {
          if (!isCurrent()) return
          if (result && (result.status === 'filled' || result.status === 'merged')) {
            if (!stillSameTarget()) { release(); return }
            const key = result.status === 'filled' ? 'handoffFilled' : (result.unchanged ? 'handoffAlready' : 'handoffMerged')
            setHandoffNotice({ text: t(key), at: Date.now() })
            release()
            return
          }
          // Clipboard fallback only on a timeout/failure to fill, and only if
          // the handoff was not aborted and we are still on the same target.
          if (!result || result.status !== 'timeout') { release(); return }
          if (!stillSameTarget()) { release(); return }
          const fallbackNotice = function (text) {
            if (!isCurrent() || !stillSameTarget()) { release(); return }
            setHandoffNotice({ text: text, at: Date.now() })
            release()
          }
          let canCopy = false
          try {
            if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
              canCopy = true
              Promise.resolve(navigator.clipboard.writeText(payload)).then(function () {
                fallbackNotice(t('handoffCopied'))
              }, function () {
                fallbackNotice(t('handoffFailedBoth'))
              })
            }
          } catch (e) { canCopy = false }
          if (!canCopy) fallbackNotice(t('handoffFailedBoth'))
        })
      }
      const sendMessage = function () {
        const sid = selectedId
        if (!sid) return
        if (sendingFor === sid || (awaiting && awaiting.sessionId === sid) || stoppingFor === sid) return
        if (busyOther || runningHere) return
        const text = draftsRef.current.get(sid) || ''
        if (!text.trim()) return
        if (text.length > MAX_MESSAGE_CHARS) {
          setComposerError({ sessionId: sid, text: t('tooLong') })
          return
        }
        const beforeCount = turns.length
        const beforeLastTurnId = turns.length ? String(turns[turns.length - 1].turn_id || '') : ''
        const sentAt = Date.now()
        setSendingFor(sid)
        setComposerError(null)
        postJson('/agy-panel/api/gemini/send', { dsh_session_id: sid, text: text, model: model }).then(function () {
          if ((draftsRef.current.get(sid) || '') === text) draftsRef.current.delete(sid)
          setDraftTick(function (v) { return v + 1 })
          setAwaiting({ sessionId: sid, beforeCount: beforeCount, beforeLastTurnId: beforeLastTurnId, sentAt: sentAt })
          setSendingFor(function (cur) { return cur === sid ? '' : cur })
          refreshSummary()
          snap.reload()
        }).catch(function (e) {
          setSendingFor(function (cur) { return cur === sid ? '' : cur })
          setComposerError({ sessionId: sid, text: friendlyError(t, e, 'sendFailed') })
        })
      }
      const stopTurn = function () {
        const sid = selectedId
        if (!sid || stoppingFor === sid) return
        setStoppingFor(sid)
        setComposerError(null)
        postJson('/agy-panel/api/gemini/cancel', { dsh_session_id: sid }).then(function () {
          setStoppingFor(function (cur) { return cur === sid ? '' : cur })
          refreshSummary()
          snap.reload()
        }).catch(function (e) {
          setStoppingFor(function (cur) { return cur === sid ? '' : cur })
          setComposerError({ sessionId: sid, text: friendlyError(t, e, 'stopFailed') })
        })
      }
      const startNew = function () {
        const sid = selectedId
        if (!sid || newingFor === sid) return
        if (runningHere || busyOther) {
          setActionError({ sessionId: sid, text: runningHere ? t('stopBeforeNew') : t('newBlockedBusy') })
          return
        }
        setNewingFor(sid)
        setActionError(null)
        postJson('/agy-panel/api/gemini/new', { dsh_session_id: sid }).then(function () {
          draftsRef.current.delete(sid)
          setDraftTick(function (v) { return v + 1 })
          setAwaiting(function (a) { return a && a.sessionId === sid ? null : a })
          setComposerError(null)
          setScrollReset(function (v) { return v + 1 })
          setProcessOpen(false)
          setJumpJob('')
          setNewingFor(function (cur) { return cur === sid ? '' : cur })
          refreshSummary()
          snap.reload()
        }).catch(function (e) {
          setNewingFor(function (cur) { return cur === sid ? '' : cur })
          setActionError({ sessionId: sid, text: friendlyError(t, e, 'newFailed') })
        })
      }
      // ---- v2.1 出差 DS handlers ----
      const setRemoteDraftFor = function (sid, text) {
        if (!sid) return
        if (typeof text === 'string' && text) remoteDraftsRef.current.set(sid, text)
        else remoteDraftsRef.current.delete(sid)
        setRemoteDraftTick(function (v) { return v + 1 })
      }
      const setRemoteDraft = function (text) { if (selectedId) setRemoteDraftFor(selectedId, text) }
      const dismissRemoteComposerError = function () { setRemoteComposerError(null) }
      const dismissRemoteActionError = function () { setRemoteActionError(null) }
      const remoteErrorFor = function (err, fallbackKey) { return remoteErrorText(t, err, fallbackKey) }
      const sendRemote = function () {
        const sid = selectedId
        if (!sid || remoteSendingFor === sid) return
        if (!remoteConfigured) {
          setRemoteComposerError({ sessionId: sid, text: t('remoteUnconfiguredHint') })
          remoteHook.reload()
          return
        }
        if (remoteConn && remoteConn.state === 'offline') {
          setRemoteComposerError({
            sessionId: sid,
            text: (typeof remoteConn.error === 'string' && remoteConn.error) ? remoteConn.error.slice(0, 300) : t('remoteOfflineGeneric'),
          })
          // Refresh the local snapshot so the topbar offline pill/status catches
          // up with the connection state that blocked this send.
          remoteHook.reload()
          return
        }
        const text = remoteDraftsRef.current.get(sid) || ''
        if (!text.trim()) return
        if (text.length > MAX_MESSAGE_CHARS) {
          setRemoteComposerError({ sessionId: sid, text: t('tooLong') })
          return
        }
        const approval = remoteApprovalIntranet ? 'intranet' : 'local'
        setRemoteSendingFor(sid)
        setRemoteComposerError(null)
        setRemoteActionError(null)
        postJsonRemote(REMOTE_SEND_URL, { dsh_session_id: sid, text: text, approval: approval }).then(function (json) {
          // Clear the draft only when it is still exactly the text that was sent.
          if ((remoteDraftsRef.current.get(sid) || '') === text) {
            remoteDraftsRef.current.delete(sid)
            setRemoteDraftTick(function (v) { return v + 1 })
          }
          setRemoteSendingFor(function (cur) { return cur === sid ? '' : cur })
          const request = json && json.request && typeof json.request === 'object' ? json.request : null
          const requestId = request && typeof request.id === 'string' ? request.id : ''
          // One-time verification code: kept ONLY in this in-memory ref Map,
          // keyed by request id. Never localStorage/sessionStorage/draft/log.
          if (requestId && typeof json.verification_code === 'string' && json.verification_code) {
            const expiresAt = typeof json.expires_at === 'string' && json.expires_at
              ? json.expires_at
              : (request && typeof request.expires_at === 'string' ? request.expires_at : '')
            remoteCodesRef.current.set(requestId, { code: json.verification_code, expires_at: expiresAt, createdAt: Date.now() })
            setRemoteCodesTick(function (v) { return v + 1 })
          }
          if (typeof json.warning === 'string' && json.warning) {
            setRemoteNotice({ text: json.warning.slice(0, 300), at: Date.now() })
          }
          // Only this session's optimistic pending-new marker is cleared.
          setRemoteNewOptimistic(function (prev) {
            if (!prev || !(sid in prev)) return prev
            const next = Object.assign({}, prev)
            delete next[sid]
            return next
          })
          remoteHook.reload()
        }).catch(function (err) {
          setRemoteSendingFor(function (cur) { return cur === sid ? '' : cur })
          // Failure keeps the draft, the pending-new marker and writes no code.
          setRemoteComposerError({ sessionId: sid, text: remoteErrorFor(err, 'remoteSendFailed') })
          // 502/503/504, REMOTE_UNAVAILABLE, NOT_CONFIGURED, offline codes and
          // network failures: pull the local snapshot immediately so the
          // topbar offline state is not stale. Draft/error are left untouched.
          if (remoteErrorNeedsRefresh(err)) remoteHook.reload()
        })
      }
      const newRemote = function () {
        const sid = selectedId
        if (!sid || remoteNewingFor === sid) return
        if (!remoteConfigured) {
          setRemoteActionError({ sessionId: sid, text: t('remoteUnconfiguredHint') })
          return
        }
        setRemoteNewingFor(sid)
        setRemoteActionError(null)
        postJsonRemote(REMOTE_NEW_URL, { dsh_session_id: sid }).then(function (json) {
          setRemoteNewingFor(function (cur) { return cur === sid ? '' : cur })
          const resetAt = json && typeof json.reset_at === 'string' ? json.reset_at
            : (json && json.session && typeof json.session.reset_at === 'string' ? json.session.reset_at : '')
          setRemoteNewOptimistic(function (prev) {
            const next = Object.assign({}, prev)
            next[sid] = { reset_at: resetAt }
            return next
          })
          if (json && typeof json.warning === 'string' && json.warning) {
            setRemoteNotice({ text: json.warning.slice(0, 300), at: Date.now() })
          }
          remoteHook.reload()
        }).catch(function (err) {
          setRemoteNewingFor(function (cur) { return cur === sid ? '' : cur })
          // Failed /new leaves old tasks and the pending-new marker untouched.
          setRemoteActionError({ sessionId: sid, text: remoteErrorFor(err, 'remoteNewFailed') })
        })
      }
      const refreshRemote = function () {
        if (remoteRefreshing) return
        const nowMs = Date.now()
        if (nowMs - remoteRefreshLockRef.current < REMOTE_REFRESH_DEBOUNCE_MS) {
          setRemoteNotice({ text: t('remoteRefreshTooSoon'), at: nowMs })
          return
        }
        remoteRefreshLockRef.current = nowMs
        setRemoteRefreshing(true)
        const sid = selectedId
        const body = sid ? { dsh_session_id: sid } : {}
        postJsonRemote(REMOTE_REFRESH_URL, body).then(function (json) {
          setRemoteRefreshing(false)
          const conn = json && json.connectivity && typeof json.connectivity === 'object' ? json.connectivity : null
          if (conn) remoteHook.applyConnectivity(conn)
          // A manual refresh is an explicit snapshot refresh: hide one-time
          // in-memory verification codes even if the remote request is still
          // pending (the card falls back to the intranet /relay pending hint).
          if (remoteCodesRef.current.size) {
            remoteCodesRef.current.clear()
            setRemoteCodesTick(function (v) { return v + 1 })
          }
          if (json && json.debounced === true) setRemoteNotice({ text: t('remoteRefreshDebounced'), at: Date.now() })
          remoteHook.reload()
        }).catch(function (err) {
          setRemoteRefreshing(false)
          setRemoteNotice({ text: remoteErrorFor(err, 'remoteRefreshFailed'), at: Date.now() })
        })
      }

      // ---- v3 G2 group handlers (promises reject with controlled API errors) ----
      const enterGroupMode = function () {
        const rid = currentRoomId()
        if (!rid) return
        const meta = roomMetaById.get(rid)
        const anchor = selectedId || (meta && meta.anchorSessionId) || ''
        applyRoomMode(rid, 'group', anchor, true)
      }
      const selectGroup = function (id) {
        if (!id) return
        setSelectedGroupId(id)
        setDrawerOpen(false)
        setMobilePage('chat')
        setInboxFocus(null)
      }
      const createGroup = function (name) {
        const payload = { name: name }
        if (selectedId) payload.source_session_id = selectedId
        return postJsonRemote(GROUP_CREATE_URL, payload).then(function (json) {
          const g = json && json.group ? json.group : null
          if (g && g.hubSessionId) addGroupHubId(g.hubSessionId)
          if (g && g.clarifySessionId) addGroupHubId(g.clarifySessionId)
          if (g && g.id) setSelectedGroupId(g.id)
          setGroupCreateOpen(false)
          setMobilePage('chat')
          reloadGroups()
          return g || json
        })
      }
      const withRoomAnchor = function (payload) {
        const body = Object.assign({}, payload || {})
        if (selectedId && typeof body.group_id === 'string' && body.group_id.indexOf('r-') === 0 && !body.anchor_session_id) body.anchor_session_id = selectedId
        if (typeof body.group_id === 'string' && body.group_id === selectedGroupId && !body.title && roomTitleHint) body.title = roomTitleHint
        return body
      }
      const sendGroupMessage = function (payload) {
        return postJsonRemote(GROUP_SEND_URL, withRoomAnchor(payload)).then(function (json) {
          reloadGroups()
          reloadRooms()
          loadInbox()
          return json
        })
      }
      const cancelGroupRun = function (runId) {
        const body = { group_id: selectedGroupId }
        if (typeof runId === 'string' && runId) body.run_id = runId
        return postJsonRemote(GROUP_CANCEL_URL, body).then(function (json) {
          reloadGroups()
          reloadRooms()
          loadInbox()
          return json
        })
      }
      const synthesizeGroupRun = function (payload) {
        return postJsonRemote(GROUP_SYNTHESIZE_URL, payload || {}).then(function (json) {
          reloadGroups()
          return json
        }, function (err) {
          reloadGroups()
          throw err
        })
      }
      // v5 manual Gemini App handoff. All three are explicit POSTs (same Host /
      // CSRF guards as every group write); nothing here opens a browser or
      // reads the clipboard — only the member card's click handlers do that.
      const handoffGroupImport = function (payload) {
        return postJsonRemote(GROUP_HANDOFF_IMPORT_URL, payload || {}).then(function (json) {
          reloadGroups()
          loadInbox()
          return json
        })
      }
      const handoffGroupSkip = function (payload) {
        return postJsonRemote(GROUP_HANDOFF_SKIP_URL, payload || {}).then(function (json) {
          reloadGroups()
          loadInbox()
          return json
        })
      }
      const handoffGroupRetry = function (payload) {
        return postJsonRemote(GROUP_HANDOFF_RETRY_URL, payload || {}).then(function (json) {
          reloadGroups()
          loadInbox()
          return json
        }, function (err) {
          // A still-exhausted / failed retry changed member.handoff.lastError on
          // the server: refresh the authoritative snapshot before reporting.
          reloadGroups()
          loadInbox()
          throw err
        })
      }
      const updateGroupSettings = function (patch) {
        const payload = Object.assign({ group_id: selectedGroupId, anchor_session_id: selectedId || (groupSelectedGroup && groupSelectedGroup.anchorSessionId) || '', title: sessionTitle || (groupSelectedGroup && groupSelectedGroup.name) || '' }, patch || {})
        const url = patch?.memberId ? '/agy-panel/api/group/effort-lock' : GROUP_UPDATE_URL
        return postJsonRemote(url, payload).then(function (json) {
          reloadGroups()
          reloadRooms()
          return json && json.group ? json.group : json
        })
      }
      const saveGroupMemory = function (payload) {
        return postJsonRemote(GROUP_MEMORY_SAVE_URL, payload).then(function (json) {
          reloadGroups()
          return json && json.memory ? json.memory : json
        })
      }
      const deleteGroupMemory = function (id) {
        return postJsonRemote(GROUP_MEMORY_DELETE_URL, { id: id }).then(function (json) {
          reloadGroups()
          return json
        })
      }
      const openGroupHub = function (hubId) {
        try {
          if (typeof openSession === 'function' && hubId) openSession(hubId)
        } catch (e) { /* ignore */ }
      }
      const openGroupMemberDm = function (employeeId) {
        if (employeeId === 'gemini' || employeeId === 'deepseek' || employeeId === 'intranet' || employeeId === 'codex') {
          switchEmployee(employeeId)
        }
      }

      const enterNative = function () {
        const sid = selectedId
        try {
          if (typeof openSession !== 'function') throw new Error('openSession unavailable')
          openSession(sid)
          setActionError(null)
        } catch (e) {
          setActionError({ sessionId: sid, text: t('dsOpenFailed') })
        }
      }
      const adoptNativeSession = function (id) {
        if (typeof id === 'string' && id) {
          if (id !== selectedId) abortHandoff()
          const byAnchor = roomMetaByAnchor.get(id)
          const rid = byAnchor && byAnchor.id ? byAnchor.id : roomIdForAnchor(id)
          setSelectedId(id)
          if (rid) setSelectedGroupId(rid)
          setActionError(null)
        }
      }
      // v9 embedded new conversation: create a fresh native DSH session on the
      // Host and keep the employee center open, selecting it as a new room.
      // Never calls uiWorkspace.startSession (which jumps to the native new page).
      const newRoom = function (opts) {
        const targetId = opts && opts.workspaceId
        const target = targetId && workspaces && (workspaces.items || []).find(function (w) { return w.workspaceId === targetId })
        if (newRoomBusy) return Promise.resolve(null)
        setNewRoomBusy(true)
        setActionError(null)
        const rid0 = currentRoomId()
        const meta0 = rid0 ? roomMetaById.get(rid0) : null
        const payload = {}
        const source = targetId ? (target && target.sessionIds && target.sessionIds[0]) : selectedId
        if (source) payload.source_session_id = source
        if (targetId) payload.require_source = true
        if (!targetId && meta0 && meta0.kind === 'legacy-group' && rid0) payload.room_id = rid0
        const finishNewRoom = function (sid) {
          if (typeof sid !== 'string' || !sid) throw Object.assign(new Error(t('roomNewFailed')), { serverMessage: t('roomNewFailed') })
          const newRid = roomIdForAnchor(sid)
          const mode = opts && opts.keepMode === false ? 'dm:deepseek' : roomModeFromState(groupMode, effectiveEmployee)
          setPendingNewAnchor(sid)
          writeRoomMode(newRid, mode)
          applyRoomMode(newRid, mode, sid, false)
          reloadRooms()
          setNewRoomBusy(false)
          setActionError(null)
          return sid
        }
        const failNewRoom = function (e) {
          setNewRoomBusy(false)
          setActionError({ sessionId: selectedId, text: errorTextForRoom(e, 'roomNewFailed') })
          return null
        }
        // Prefer the native client Sessions service: it attaches the new
        // session to its workspace and publishes its list row before resolving.
        const cwdHint = (selected && selected.cwd) || (meta0 && meta0.cwd) || ''
        let wsId = targetId || ''
        if (!wsId && cwdHint && workspaces && Array.isArray(workspaces.items)) {
          const want = normalizePath(cwdHint)
          for (let i = 0; i < workspaces.items.length; i++) {
            const item = workspaces.items[i]
            if (item && normalizePath(item.path) === want && want) { wsId = item.workspaceId; break }
          }
        }
        if (!wsId && workspaces && Array.isArray(workspaces.items) && workspaces.items[0] && workspaces.items[0].workspaceId) wsId = workspaces.items[0].workspaceId
        const createViaHost = function () {
          if (targetId && !source) return Promise.resolve(failNewRoom(new Error(t('roomNewFailed'))))
          return postJsonRemote(ROOM_NEW_URL, payload).then(function (json) {
            return finishNewRoom(json && (json.anchor_session_id || json.session_id))
          }).catch(failNewRoom)
        }
        if (typeof props.createSession === 'function' && wsId) {
          return Promise.resolve().then(function () { return props.createSession({ workspaceId: wsId }) }).then(function (sid) {
            // Never reuse an occupied blank anchor.
            const occupied = !sid || sid === selectedId || roomMetaByAnchor.has(sid) || !!(knownBindings.get(sid) && knownBindings.get(sid).bound) || remoteKnownRef.current.has(sid)
            if (occupied) { return createViaHost() }
            return finishNewRoom(sid)
          }).catch(failNewRoom)
        }
        return createViaHost()
      }
      const newDeepSeek = function () { return newRoom() }
      const openProcess = function () { setJumpJob(''); setProcessOpen(true) }
      const openJob = function (jobId) { setJumpJob(jobId || ''); setProcessOpen(true) }
      const closeProcess = function () { setProcessOpen(false); setJumpJob('') }
      const goOccupied = function () { if (occupiedId && occupiedVisible) selectSession(occupiedId) }

      const activity = useRoomStatusSummary(currentRoomId(), selectedId,
        [groupNonce, roomsNonce, summaryNonce, sendingHere, remoteSendingHere, codexSendingHere, codexStoppingHere].join(':'))
      const statusFor = function (id) {
        const state = activity?.[id]
        const dot = (level, key) => ({ level, key, label: t(key), spinning: level === 'busy' })
        if (state?.running || activity?.group?.activeMembers?.includes(id) ||
            (id === 'codex' && codexSendingHere) || (id === 'gemini' && sendingHere) ||
            (id === 'intranet' && remoteSendingHere)) return dot('busy', 'dsWorking')
        if (state?.lastError) return dot('error', 'groupStatusFailed')
        if (id === 'deepseek') {
          const ds = aggregateDeepSeek([selectedId], statuses)
          return dot(ds.level === 'idle' && statuses?.get(selectedId) ? 'ok' : ds.level, ds.key)
        }
        if (id === 'codex') {
          if (state?.available === false) return dot('error', 'codexStatusUnknown')
          if (state?.loggedIn === false || state?.quotaCode === 'cli-not-logged-in') return dot('warn', 'codexStatusLoggedOut')
          if (state?.quotaCode === 'exhausted') return dot('warn', 'codexStatusNoQuota')
          if (state?.available && state.loggedIn) return dot('ok', 'codexStatusOk')
          if (state && !state.available && !state.loggedIn && !codexQuotaState.data?.quota?.ok) return dot('idle','codexStatusUnknown')
          const cs = codexTabStatus(codexQuotaState.error ? null : codexQuotaState.data, null)
          return dot(cs.level, cs.key)
        }
        if (id === 'gemini') return state?.busyOther ? dot('warn','gsBusy') : state ? dot('ok','gsIdle') : dot(gemAgg.level, gemAgg.key)
        const localTasks = remoteData?.tasks || []
        const pending = (remoteData?.pending || []).filter(row => row.caller_session_id === selectedId)
        const ra = aggregateRemote(remoteHealth, remoteData && { ...remoteData, active_count: 0, pending })
        if (localTasks.some(row => row.state !== 'pending' && REMOTE_ACTIVE_STATES.includes(row.state))) return dot('busy', 'remoteStatusActive')
        return state?.pendingApproval ? dot('warn', 'remoteStatusPending') : dot(ra.level, ra.key)
      }
      const visibleEmployees = EMPLOYEES.filter(function (emp) { return emp.id !== 'intranet' || healthAvailable })
      const schemeClass = scheme === 'dark' ? ' ec-dark' : (scheme === 'light' ? ' ec-light' : '')
      const activeRoomId = currentRoomId()
      useEffect(() => {
        postJson('/agy-panel/api/gemini-web/active', { roomId: activeRoomId }).catch(() => {})
      }, [activeRoomId])
      const activeRoomMeta = activeRoomId ? (roomMetaById.get(activeRoomId) || (selectedId ? roomMetaByAnchor.get(selectedId) : null) || null) : null
      const paneSelectedId = (!selectedId && activeRoomId && activeRoomMeta && activeRoomMeta.kind === 'legacy-group') ? ('room:' + activeRoomId) : selectedId
      const [archivingSessionId, setArchivingSessionId] = useState('')
      const [pendingArchiveConfirm, setPendingArchiveConfirm] = useState(null)

      // If the active native session or its room anchor gets archived (e.g. via
      // DSH's native right-click context menu), immediately exit groupMode and
      // clear selection so the default picker moves to the next active session.
      useEffect(function () {
        const archived = workspaces && Array.isArray(workspaces.archivedSessionIds) ? workspaces.archivedSessionIds : []
        if (!archived.length) return
        const set = new Set(archived)
        const curMeta = selectedGroupId ? roomMetaById.get(selectedGroupId) : null
        const activeAnchor = selectedId || (curMeta && curMeta.anchorSessionId) || ''
        if (activeAnchor && set.has(activeAnchor)) {
          setGroupMode(false)
          setSelectedGroupId('')
          setSelectedId('')
        }
      }, [workspaces, selectedId, selectedGroupId, roomMetaById])

      const handleArchiveSession = function (sessionObj, opts) {
        if (!sessionObj || !sessionObj.id) return
        const sid = sessionObj.id
        const title = sessionObj.displayTitle || sessionObj.title || shortId(sid, 18)
        setArchivingSessionId(sid)
        if (sessionObj.legacyRoom && sessionObj.roomId) {
          postJsonRemote(ROOM_ARCHIVE_URL, { room_id: sessionObj.roomId, archived: true }).then(function () {
            setArchivingSessionId('')
            if (selectedGroupId === sessionObj.roomId) {
              setGroupMode(false)
              setSelectedGroupId('')
              setSelectedId('')
            }
            reloadRooms()
            setHandoffNotice({ text: t('archiveSuccess'), at: Date.now() })
          }, function (err) {
            setArchivingSessionId('')
            setActionError({ sessionId: selectedId, text: (err && err.message) || t('archiveFailed') })
          })
          return
        }
        if (typeof props.archiveSession !== 'function') {
          setArchivingSessionId('')
          setActionError({ sessionId: selectedId, text: t('archiveFailed') })
          return
        }
        const owner = workspaces && (workspaces.items || []).find(function (w) { return (w.sessionIds || []).includes(sid) })
        const replaceLast = owner && owner.workspaceId && !roomRows.some(function (row) {
          return row.session.id !== sid && owner.sessionIds.includes(row.session.id)
        })
        Promise.resolve().then(function () {
          return props.archiveSession(sid, opts)
        }).then(function () {
          setArchivingSessionId('')
          setPendingArchiveConfirm(null)
          const rid = roomIdForAnchor(sid)
          if (replaceLast) {
            return newRoom({ workspaceId: owner.workspaceId })
          }
          if (selectedId === sid || selectedGroupId === rid) {
            setGroupMode(false)
            setSelectedGroupId('')
            setSelectedId('')
          }
          reloadRooms()
          setHandoffNotice({ text: t('archiveSuccess'), at: Date.now() })
        }, function (err) {
          setArchivingSessionId('')
          const rpcCode = err && err.rpcError && typeof err.rpcError.code === 'string' ? err.rpcError.code : ''
          const msg = err && err.message ? String(err.message) : ''
          if (!(opts && opts.stopActivity) && (rpcCode === 'workspace/session-active' || /session-active/i.test(msg))) {
            setPendingArchiveConfirm({ session: sessionObj, title: title })
            return
          }
          setPendingArchiveConfirm(null)
          setActionError({ sessionId: selectedId, text: t('archiveFailed') })
        })
      }

      const paneProps = {
        t: t,
        viewMode: viewPrefs.groupBy,
        onViewModeChange: setViewMode,
        tree: sessionTree,
        selectedId: paneSelectedId,
        onSelect: selectSession,
        onToggleWorkspace: toggleWorkspace,
        onNewRoom: newRoom,
        newRoomBusy: newRoomBusy,
        onArchiveSession: handleArchiveSession,
        onOpenSessionMenu: props.openSessionMenu,
        archivingSessionId: archivingSessionId,
      }
      const sessionTitle = selected ? (selected.displayTitle || selected.title || shortId(selected.id, 18)) : ''

      const wsKids = []
      if (effectiveEmployee === 'deepseek') {
        const dsFallback = function (err, retry) {
          return h('div', { className: 'ec-ws-fallback' },
            h(DeepSeekWorkspace, {
              t: t, session: selected, dsStatus: dsStatus, workspaces: workspaces,
              onEnter: enterNative, onNew: newDeepSeek, error: null,
            }),
            h('div', { className: 'ec-errorbar', role: 'alert' },
              h('span', null, t('dsWorkspaceError', { msg: String((err && err.message) || err || '') })),
              typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))
        }
        wsKids.push(h(EcErrorBoundary, { key: 'ds-workspace', resetKey: selectedId, renderFallback: dsFallback },
          h(DeepSeekWorkspaceNative, {
            key: 'ds', t: t, session: selected, dsStatus: dsStatus, workspaces: workspaces,
            onEnter: enterNative, onNew: newDeepSeek, onToGemini: transferToGemini, error: actionErr,
            renderFactorySlot: props.renderFactorySlot, onSelectedSession: adoptNativeSession,
            notice: noticeText,
          })))
      } else if (effectiveEmployee === 'intranet') {
        if (selectedId) {
          const rfTitle = (selected && selected.cwd ? baseName(selected.cwd) : '') || sessionTitle || t('remoteWorkspaceFallbackTitle')
          const remoteFallback = function (err, retry) {
            return h(WorkspaceShell, {
              t: t, className: 'ec-remote',
              topbar: h(WorkspaceTopBar, {
                t: t, employee: 'intranet', title: rfTitle, cwd: selected && selected.cwd ? selected.cwd : '',
                statusPill: h(RemoteStatePill, { t: t, health: remoteHealth, connectivity: remoteConn }),
              }),
            },
              h('div', { className: 'ec-errorbar', style: { margin: '12px 16px 0' }, role: 'alert' },
                h('span', null, t('remoteWorkspaceError', { msg: String((err && err.message) || err || '') })),
                typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))
          }
          wsKids.push(h(EcErrorBoundary, { key: 'remote-workspace', resetKey: selectedId, renderFallback: remoteFallback },
            h(RemoteWorkspace, {
              key: 'remote', t: t, sessionId: selectedId, session: selected,
              data: remoteData, loading: remoteLoading, error: remoteError, onReload: remoteHook.reload,
              health: remoteHealth, codes: remoteCodes,
              draft: remoteDraft, onDraftChange: setRemoteDraft,
              approvalIntranet: remoteApprovalIntranet, onApprovalChange: setRemoteApprovalIntranet,
              sending: remoteSendingHere, newing: remoteNewingHere, refreshing: remoteRefreshing,
              disabledReason: remoteDisabledReason, placeholder: remotePlaceholder,
              composerError: remoteComposerErr, onDismissComposerError: dismissRemoteComposerError,
              actionError: remoteActErr, notice: remoteNoticeText,
              pendingNew: remoteOptimistic ? { sessionId: selectedId, reset_at: remoteOptimistic.reset_at || '' } : null,
              onSend: sendRemote, onNew: newRemote, onRefresh: refreshRemote, onEnterNative: enterNative,
              voiceTranscribe: props.voiceTranscribe, voiceAvailable: props.voiceAvailable,
            })))
        } else {
          wsKids.push(h(NoSessionPlaceholder, { key: 'none', t: t, kind: 'intranet' }))
        }
      } else if (effectiveEmployee === 'codex') {
        if (selectedId) {
          const codexFallback = function (err, retry) {
            return h(WorkspaceShell, {
              t: t, className: 'ec-codex', notice: noticeText,
              topbar: h(WorkspaceTopBar, {
                t: t, employee: 'codex', title: sessionTitle,
                cwd: selected && selected.cwd ? selected.cwd : '',
              }),
            },
              h('div', { className: 'ec-errorbar', style: { margin: '12px 16px 0' }, role: 'alert' },
                h('span', null, t('codexWorkspaceError', { msg: String((err && err.message) || err || '') })),
                typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))
          }
          wsKids.push(h(EcErrorBoundary, { key: 'codex-workspace', resetKey: selectedId, renderFallback: codexFallback },
            h(CodexWorkspace, {
              status: statusFor('codex'),
              key: 'codex-' + selectedId, t: t, sessionId: selectedId, session: selected,
              data: codexSnap.data, snapLoading: codexSnap.loading, snapError: codexSnap.error, onReload: codexSnap.reload,
              now: now, runningHere: codexRunningHere, awaitingHere: codexAwaitingHere,
              awaitingText: codexAwaiting && codexAwaiting.sessionId === selectedId ? codexAwaiting.text : '',
              onRetryTurn: fillCodexDraft, draft: codexDraft, setDraft: changeCodexDraft,
              sendingHere: codexSendingHere, stoppingHere: codexStoppingHere, resettingHere: codexResettingHere,
              onSend: sendCodex, onStop: stopCodex, onReset: resetCodex,
              composerError: codexComposerErr, onDismissError: function () { setCodexComposerError(null) },
              actionError: codexActionErr, onPickStarter: pickCodexStarter,
              quota: codexQuotaState.data, voiceTranscribe: props.voiceTranscribe, voiceAvailable: props.voiceAvailable,
              scrollReset: scrollReset, notice: noticeText,
            })))
        } else {
          wsKids.push(h(NoSessionPlaceholder, { key: 'none', t: t, kind: 'codex' }))
        }
      } else if (selectedId) {
        const gemFallback = function (err, retry) {
          return h(WorkspaceShell, {
            t: t, className: 'ec-gem', notice: noticeText,
            topbar: h(WorkspaceTopBar, {
              t: t, employee: 'gemini', title: sessionTitle,
              cwd: selected && selected.cwd ? selected.cwd : '',
            }),
          },
            h('div', { className: 'ec-errorbar', style: { margin: '12px 16px 0' }, role: 'alert' },
              h('span', null, t('geminiError', { msg: String((err && err.message) || err || '') })),
              typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))
        }
        wsKids.push(h(EcErrorBoundary, { key: 'gem-workspace', resetKey: selectedId, renderFallback: gemFallback },
          h(GeminiWorkspace, {
            key: 'gem', t: t, sessionId: selectedId, session: selected, data: data,
            snapLoading: snap.loading, snapError: snap.error, onReload: snap.reload, now: now,
            busyOther: busyOther, busyTitle: busyTitle, occupiedVisible: occupiedVisible, onGoOccupied: goOccupied,
            runningHere: runningHere, awaitingHere: awaitingHere, onRetryTurn: fillDraft, onOpenJob: openJob,
            draft: draft, setDraft: changeDraft, model: model, setModel: changeModel,
            sendingHere: sendingHere, stoppingHere: stoppingHere, onSend: sendMessage, onStop: stopTurn,
            onNew: startNew, newing: newingHere,
            newDisabled: runningHere || newingHere || sendingHere || stoppingHere || busyOther,
            onOpenProcess: openProcess, onEnterNative: enterNative, actionError: actionErr,
            onPickStarter: pickStarter, composerError: composerErr,
            onDismissError: function () { setComposerError(null) },
            scrollReset: scrollReset, focusTick: focusTick,
            notice: noticeText, onHandoffToDeepSeek: transferToDeepSeek,
            voiceTranscribe: props.voiceTranscribe, voiceAvailable: props.voiceAvailable,
          })))
      } else {
        wsKids.push(h(NoSessionPlaceholder, { key: 'none', t: t, kind: 'gemini' }))
      }

      const groupTitle = groupSelectedGroup ? (groupSelectedGroup.name || t('groupUnnamed')) : t('groupEntry')
      const roomDisplayTitle = (activeRoomMeta && (activeRoomMeta.title || activeRoomMeta.name)) || sessionTitle || (groupSelectedGroup && (groupSelectedGroup.name || t('groupUnnamed'))) || groupTitle || t('noSessionSelected')
      const roomModeBar = (selectedId || activeRoomId) ? h(RoomModeBar, {
        t: t,
        mode: roomModeFromState(groupMode, effectiveEmployee),
        roomId: activeRoomId,
        healthAvailable: healthAvailable,
        codexQuota: codexQuotaState.error ? null : codexQuotaState.data,
        codexSnapshot: codexSnap.data,
        codexStatus: statusFor('codex'), intranetStatus: statusFor('intranet'),
        deepseekStatus: statusFor('deepseek'),
        geminiStatus: statusFor('gemini'),
        groupRunning: !!(activity?.group?.running || activity?.group?.queued || activity?.group?.pendingAutoHandoff) || groupRunning || !!(activeRoomMeta && (activeRoomMeta.activeRunStatus === 'running' || activeRoomMeta.activeRunStatus === 'queued')),
        onMode: function (nextMode) {
          if (nextMode === 'group') enterGroupMode()
          else switchEmployee(roomModeToEmployee(nextMode))
        },
        sharedMemoryAction: h('button', {
          type: 'button',
          className: 'ec-btn ec-room-mem-btn',
          title: t('groupMemoryTitle'),
          onClick: openRoomMemory,
        }, t('groupMemoryBtn')),
      }) : null
      let groupRoom = null
      if (groupMode && selectedGroupId) {
        const groupFallback = function (err, retry) {
          return h(WorkspaceShell, { t: t, className: 'ec-group' },
            h('div', { className: 'ec-errorbar', role: 'alert', style: { margin: '12px 16px 0' } },
              h('span', null, t('groupWorkspaceError', { msg: String((err && err.message) || err || '') })),
              typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))
        }
        groupRoom = h(EcErrorBoundary, { key: 'group-workspace', resetKey: selectedGroupId, renderFallback: groupFallback },
          h(GroupWorkspace, {
            key: 'group-room', t: t, groupId: selectedGroupId, group: groupSelectedGroup,
            anchorId: selectedId, sessionTitle: sessionTitle,
            groups: groupState.groups, capabilities: groupState.capabilities,
            loading: groupState.loading, error: groupState.error, onRetry: reloadGroups,
            groupCodes: groupCodesRef.current, groupClaimErrors: groupClaimErrorsRef.current,
            onCardAction: function (action, payload) {
              const url = action === 'trigger' ? '/agy-panel/api/group/handoff/trigger' : '/agy-panel/api/group/handoff/cancel-auto'
              return postJsonRemote(url, payload).finally(function () { reloadGroups(); reloadRooms() })
            },
            onOpenHub: openGroupHub, onOpenMemberDm: openGroupMemberDm, onSendGroup: sendGroupMessage, onCancelGroup: cancelGroupRun,
            dmProgress: dmProgressState, onRefreshDmProgress: dmProgressState.refresh,
            onIntegrate: synthesizeGroupRun,
            onUpdateGroup: updateGroupSettings, onSaveMemory: saveGroupMemory, onDeleteMemory: deleteGroupMemory,
            onHandoffImport: handoffGroupImport, onHandoffSkip: handoffGroupSkip, onHandoffRetry: handoffGroupRetry,
            focusTarget: inboxFocus && inboxFocus.groupId === selectedGroupId ? inboxFocus : null,
            voiceTranscribe: props.voiceTranscribe, voiceAvailable: props.voiceAvailable,
          }))
      }

      let topbar = null
      if (mode === 'narrow') {
        topbar = h('div', { className: 'ec-ws-topbar' },
          h('button', { type: 'button', className: 'ec-back-btn', onClick: function () { setMobilePage('list'); setDrawerOpen(false) } }, t('sessionsBack')),
          h('span', { className: 'ec-ws-topbar-title' }, roomDisplayTitle))
      } else if (mode === 'mid') {
        topbar = h('div', { className: 'ec-ws-topbar' },
          h('button', {
            type: 'button', className: 'ec-ws-title-btn', 'aria-haspopup': 'true', 'aria-expanded': !!drawerOpen,
            title: t('sessionMenuTitle'),
            onClick: function () { setDrawerOpen(function (v) { return !v }) },
          },
            h('span', { className: 'ec-ws-title-text' }, roomDisplayTitle),
            h('span', { className: 'ec-ws-caret', 'aria-hidden': true }, '▾')))
      } else if (mode === 'wide' && collapsed) {
        topbar = h('div', { className: 'ec-ws-topbar' },
          h('button', { type: 'button', className: 'ec-back-btn', title: t('sessionsExpand'), onClick: function () { updateCollapsed(false) } }, t('sessionsExpand')),
          h('span', { className: 'ec-ws-topbar-title' }, roomDisplayTitle))
      }

      let drop = null
      if (mode === 'mid' && drawerOpen) {
        drop = [
          h('div', { key: 'mask', className: 'ec-drop-mask', onClick: function () { setDrawerOpen(false) } }),
          h('div', { key: 'drop', className: 'ec-session-drop', role: 'dialog', 'aria-label': t('sessionMenuTitle') },
            h(SessionsPane, Object.assign({
              variant: 'drop',
              // Mid-width dropdown: the small collapse button only closes the
              // dropdown; it must not touch ec.panel.collapsed / wide collapse.
              onCollapse: function () { setDrawerOpen(false) },
            }, paneProps))),
        ]
      }
      const activeWsKids = groupMode
        ? (groupRoom ? [groupRoom] : [h('div', { key: 'group-empty', className: 'ec-empty ec-group-empty' },
          h(GroupGlyph, { size: 40 }),
          h('div', { className: 'ec-empty-title' }, t('groupEmptyRoomTitle')),
          h('div', { className: 'ec-empty-hint' }, t('groupEmptyRoomHint')))])
        : wsKids
      const workspaceNode = h('div', { key: 'ws', className: 'ec-ws' + (groupMode ? ' ec-ws--group' : '') + ' ec-ws--room' }, topbar, roomModeBar, activeWsKids, drop)

      let body
      if (mode === 'narrow') {
        if (mobilePage === 'list') {
          body = h('div', { key: 'body', className: 'ec-body' },
            h(SessionsPane, Object.assign({ variant: 'full' }, paneProps)))
        } else {
          body = h('div', { key: 'body', className: 'ec-body' }, workspaceNode)
        }
      } else {
        const inline = mode === 'wide' && !collapsed
        body = h('div', { key: 'body', className: 'ec-body' },
          inline ? h(SessionsPane, Object.assign({
            variant: 'inline',
            onCollapse: function () { updateCollapsed(true) },
          }, paneProps)) : null,
          workspaceNode)
      }

      const rootKids = []
      rootKids.push(h(PendingInboxBar, {
        key: 'inbox-bar', t: t, items: inboxState.items, loaded: inboxState.loaded, error: inboxState.error,
        open: inboxOpen,
        note: inboxNotice || ((inboxState.error && inboxState.loaded) ? t('groupInboxStaleNotice') : ''),
        onOpen: openInbox,
      }))
      rootKids.push(body)
      if (roomMemOpen && activeRoomId) {
        rootKids.push(h(GroupMemoryDrawer, {
          key: 'room-memory',
          t: t,
          open: true,
          onClose: function () { setRoomMemOpen(false) },
          groupId: activeRoomId,
          groupTitle: roomDisplayTitle,
        onSaveMemory: saveGroupMemory,
        onDeleteMemory: deleteGroupMemory,
        onUpdateGroup: updateGroupSettings,
          onChanged: function () { reloadGroups(); reloadRooms() },
        }))
      }
      if (inboxOpen) {
        rootKids.push(h(PendingInboxDrawer, {
          key: 'inbox-drawer', t: t, open: true, items: inboxState.items, loaded: inboxState.loaded, loading: inboxState.loading,
          error: inboxState.error, now: Date.now(), onClose: closeInbox, onJump: jumpFromInbox,
          onRetry: function () { loadInbox() },
        }))
      }
      if (pendingArchiveConfirm) {
        const busyArc = !!archivingSessionId
        rootKids.push(h('div', { key: 'archive-confirm', className: 'ec-drawer-layer ec-group-modal-layer' },
          h('div', { className: 'ec-drawer-mask', onClick: function () { if (!busyArc) setPendingArchiveConfirm(null) } }),
          h('div', { className: 'ec-group-modal ec-archive-confirm-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('archiveConfirmTitle') },
            h('div', { className: 'ec-drawer-head' },
              h('div', { className: 'ec-drawer-title' }, t('archiveConfirmTitle')),
              h('button', { type: 'button', className: 'ec-icon-btn', title: t('dismiss'), 'aria-label': t('dismiss'), disabled: busyArc, onClick: function () { setPendingArchiveConfirm(null) } }, '✕')),
            h('div', { className: 'ec-group-modal-body' },
              h('div', { className: 'ec-archive-confirm-desc' }, t('archiveConfirmDesc', { title: pendingArchiveConfirm.title })),
              h('div', { className: 'ec-group-modal-actions' },
                h('button', { type: 'button', className: 'ec-btn', disabled: busyArc, onClick: function () { setPendingArchiveConfirm(null) } }, t('cancel')),
                h('button', {
                  type: 'button', className: 'ec-btn ec-btn--primary', disabled: busyArc,
                  onClick: function () { handleArchiveSession(pendingArchiveConfirm.session, { stopActivity: true }) },
                }, t('archiveConfirmAction')))))))
      }
      if (processOpen) {
        const drawerFallback = function (err, retry) {
          return h('div', { className: 'ec-drawer-layer' },
            h('div', { className: 'ec-drawer-mask', onClick: closeProcess }),
            h('aside', { className: 'ec-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('drawerTitle') },
              h('div', { className: 'ec-drawer-head' },
                h('div', { className: 'ec-drawer-headcol' },
                  h('div', { className: 'ec-drawer-title' }, t('drawerTitle')),
                  h('div', { className: 'ec-note' }, t('drawerHint'))),
                h('button', { type: 'button', className: 'ec-icon-btn', title: t('dismiss'), 'aria-label': t('dismiss'), onClick: closeProcess }, '✕')),
              h('div', { className: 'ec-drawer-body' },
                h('div', { className: 'ec-errorbar', role: 'alert' },
                  h('span', null, t('drawerError', { msg: String((err && err.message) || err || '') })),
                  typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))))
        }
        rootKids.push(h(EcErrorBoundary, { key: 'process-drawer', resetKey: jumpJob + '|' + selectedId, renderFallback: drawerFallback },
          h(ProcessDrawer, {
            key: 'drawer', t: t, data: data, loading: snap.loading, error: snap.error,
            onClose: closeProcess, onReload: snap.reload, now: now, openSession: openSession,
            locale: props.locale, jumpJobId: jumpJob, sessionTitle: sessionTitle,
          })))
      }
      useEffect(function () {
        const codexFlags = codexDiagFlags(codexQuotaState.data, codexSnap.data)
        diagLastActive = {
          panel: 'employees',
          employee: effectiveEmployee,
          group_mode: !!groupMode,
          room_mode: roomModeFromState(groupMode, effectiveEmployee),
          layout_mode: mode,
          has_session: !!selectedId,
          // v22 diagnostics: booleans only — never credentials / accountId.
          codex_available: codexFlags.available,
          codex_logged_in: codexFlags.loggedIn,
          codex_quota_ok: codexFlags.quotaOk,
        }
        scheduleDiagReport('page-state', 450)
      }, [effectiveEmployee, groupMode, mode, scheme, selectedId, codexQuotaState.data, codexSnap.data])

      return h('div', { ref: rootRef, className: 'ec-root ec-root--' + mode + schemeClass }, rootKids)
    }

    // Whole-page boundary registered as the `employees` main component: a render
    // failure anywhere inside keeps the outer DSH shell intact and offers retry /
    // reload. It re-creates the `.ec-root` container-query box so the fallback
    // still fills the same region.
    function EmployeeCenterRoot(props) {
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

    // ---------------------------------------------------------------------
    // Conversation header button + plugin apply
    // ---------------------------------------------------------------------
    function OpenButton(props) {
      const t = (props && props.t) || translate
      useLocaleRevision(props.locale)
      return h('button', {
        type: 'button',
        className: 'agy-open-btn',
        title: t('openTitle'),
        'aria-label': t('openTitle'),
        onClick: function () {
          try { if (props.openPanel) props.openPanel() } catch (e) { console.warn('[agy-panel] openTab failed', e) }
        },
      }, h(EyeGlyph, { size: 14 }), h('span', null, t('open')))
    }

    return {
      inject: ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs', 'uiWorkspace', 'sessions', 'layout'],
      apply: function (ctx) {
        translate = ctx.locale.bind(NS)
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
            if (diagReportTimer) { try { clearTimeout(diagReportTimer) } catch (e) { /* ignore */ } diagReportTimer = null }
          }
        }, 'agy-panel: client diag error telemetry')

        ctx.effect(function () {
          return ctx.sidebarRightTabs.register({
            id: ID,
            kind: KIND,
            title: function () { return translate('rightTabTitle') },
            guide: [{
              id: 'agy-panel',
              order: 60,
              title: function () { return translate('rightTabTitle') },
              description: function () { return translate('guideDesc') },
            }],
          })
        }, 'agy-panel: tab type')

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
          diagPluginNavIntent = { atMs: Date.now(), kind: 'plugin-openSession' }
          try { ws.openSession(sessionId) } finally { diagPluginNavIntent = null }
        }
        const startSession = function (workspaceId) {
          const ws = resolveWorkspace()
          if (!ws || typeof ws.startSession !== 'function') throw new Error('uiWorkspace.startSession unavailable')
          diagPluginNavIntent = { atMs: Date.now(), kind: 'plugin-startSession' }
          try {
            if (workspaceId) ws.startSession(workspaceId)
            else ws.startSession()
          } finally { diagPluginNavIntent = null }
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

        ctx.effect(function () {
          return ctx.slots.inject('sidebar.right.pane.tab', function () {
            return ctx.slots.register({
              name: 'sidebar.right.pane.tab',
              key: ID,
              locale: NS,
              inject: function () {
                return {
                  locale: ctx.locale,
                  openSession: openSession,
                }
              },
            }, RightPaneView)
          })
        }, 'agy-panel: tab body')

        ctx.effect(function () {
          return ctx.slots.inject('conversation.session.header.actions', function () {
            return ctx.slots.register({
              name: 'conversation.session.header.actions',
              id: 'agy-panel-open',
              order: 60,
              locale: NS,
              inject: function () {
                return {
                  locale: ctx.locale,
                  openPanel: function () { ctx.sidebarRight.openTab(KIND) },
                }
              },
            }, OpenButton)
          })
        }, 'agy-panel: header action')
      },
    }
  },
})
