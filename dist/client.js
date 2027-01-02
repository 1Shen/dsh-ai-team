window.__ModuleLoader__.load({
  id: '@local/dsh-ai-team',
  factory(require) {
    const module = { exports: {} };
    const exports = module.exports;
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.js
var index_exports = {};
__export(index_exports, {
  Avatar: () => Avatar,
  BINDINGS_SUMMARY_URL: () => BINDINGS_SUMMARY_URL,
  BusyBanner: () => BusyBanner,
  CODEX_CANCEL_URL: () => CODEX_CANCEL_URL,
  CODEX_DEFAULT_MODEL: () => CODEX_DEFAULT_MODEL,
  CODEX_DEFAULT_MODEL_LABEL: () => CODEX_DEFAULT_MODEL_LABEL,
  CODEX_DEFAULT_SANDBOX: () => CODEX_DEFAULT_SANDBOX,
  CODEX_EFFORT_FALLBACK: () => CODEX_EFFORT_FALLBACK,
  CODEX_EFFORT_LABEL_KEYS: () => CODEX_EFFORT_LABEL_KEYS,
  CODEX_EFFORT_VALUES: () => CODEX_EFFORT_VALUES,
  CODEX_ERROR_KEYS: () => CODEX_ERROR_KEYS,
  CODEX_MODELS_URL: () => CODEX_MODELS_URL,
  CODEX_POLL_RUNNING_MS: () => CODEX_POLL_RUNNING_MS,
  CODEX_PREFS_URL: () => CODEX_PREFS_URL,
  CODEX_QUOTA_POLL_MS: () => CODEX_QUOTA_POLL_MS,
  CODEX_QUOTA_URL: () => CODEX_QUOTA_URL,
  CODEX_RESET_URL: () => CODEX_RESET_URL,
  CODEX_SANDBOX_LABEL_KEYS: () => CODEX_SANDBOX_LABEL_KEYS,
  CODEX_SANDBOX_MODES: () => CODEX_SANDBOX_MODES,
  CODEX_SEND_URL: () => CODEX_SEND_URL,
  CODEX_SNAPSHOT_URL: () => CODEX_SNAPSHOT_URL,
  ChatHeader: () => ChatHeader,
  CodexComposer: () => CodexComposer,
  CodexEmpty: () => CodexEmpty,
  CodexHeader: () => CodexHeader,
  CodexStatsDock: () => CodexStatsDock,
  CodexStream: () => CodexStream,
  CodexTurnBlock: () => CodexTurnBlock,
  CodexWorkspace: () => CodexWorkspace,
  CollapsibleText: () => CollapsibleText,
  ComposerBox: () => ComposerBox,
  CreateGroupModal: () => CreateGroupModal,
  DEEPSEEK_MODEL_SEP: () => DEEPSEEK_MODEL_SEP,
  DEFAULT_MODEL: () => DEFAULT_MODEL,
  DEFAULT_VIEW_MODE: () => DEFAULT_VIEW_MODE,
  DIAG_PROBE_MAX_EVENTS: () => DIAG_PROBE_MAX_EVENTS,
  DIAG_REPORT_URL: () => DIAG_REPORT_URL,
  DIRECT_DM_EMPLOYEES: () => DIRECT_DM_EMPLOYEES,
  DIRECT_DM_ENSURE_URL: () => DIRECT_DM_ENSURE_URL,
  DIRECT_DM_LIST_URL: () => DIRECT_DM_LIST_URL,
  DIRECT_DM_NAMES: () => DIRECT_DM_NAMES,
  DeepSeekFixedChatView: () => DeepSeekFixedChatView,
  DeepSeekNativeConversation: () => DeepSeekNativeConversation,
  DeepSeekNativeHost: () => DeepSeekNativeHost,
  DeepSeekStatePill: () => DeepSeekStatePill,
  DeepSeekWorkspace: () => DeepSeekWorkspace,
  DeepSeekWorkspaceNative: () => DeepSeekWorkspaceNative,
  EC_MIC_SVG: () => EC_MIC_SVG,
  EC_SEND_SVG: () => EC_SEND_SVG,
  EC_STAT_DB_SVG: () => EC_STAT_DB_SVG,
  EC_STAT_GAUGE_SVG: () => EC_STAT_GAUGE_SVG,
  EC_STOP_SVG: () => EC_STOP_SVG,
  EMPLOYEES: () => EMPLOYEES,
  EMPLOYEE_LIST_URL: () => EMPLOYEE_LIST_URL,
  EMPLOYEE_SAVE_URL: () => EMPLOYEE_SAVE_URL,
  ERROR_TEXT_KEYS: () => ERROR_TEXT_KEYS,
  EcDraftStore: () => EcDraftStore,
  EcErrorBoundary: () => EcErrorBoundary,
  EcVoiceButton: () => EcVoiceButton,
  EcVoiceWaveform: () => EcVoiceWaveform,
  EmployeeCenterPage: () => EmployeeCenterPage,
  EmployeeCenterRoot: () => EmployeeCenterRoot,
  EmployeesGlyph: () => EmployeesGlyph,
  FILL_DRAFT_RETRY_MS: () => FILL_DRAFT_RETRY_MS,
  FILL_DRAFT_TIMEOUT_MS: () => FILL_DRAFT_TIMEOUT_MS,
  FS_REVEAL_URL: () => FS_REVEAL_URL,
  GEMINI_APP_URL: () => GEMINI_APP_URL,
  GROUP_ACTIVE_MODEL_PROVIDERS: () => GROUP_ACTIVE_MODEL_PROVIDERS,
  GROUP_CANCEL_URL: () => GROUP_CANCEL_URL,
  GROUP_CLAIM_CODE_URL: () => GROUP_CLAIM_CODE_URL,
  GROUP_CREATE_URL: () => GROUP_CREATE_URL,
  GROUP_DEFAULT_INTRANET_KEYWORDS: () => GROUP_DEFAULT_INTRANET_KEYWORDS,
  GROUP_MAX_TEXT_CHARS: () => GROUP_MAX_TEXT_CHARS,
  GROUP_NAME_MAX: () => GROUP_NAME_MAX,
  GROUP_POLL_MS: () => GROUP_POLL_MS,
  GROUP_SEND_URL: () => GROUP_SEND_URL,
  GROUP_SNAPSHOT_URL: () => GROUP_SNAPSHOT_URL,
  GROUP_SYNTHESIZE_URL: () => GROUP_SYNTHESIZE_URL,
  GROUP_UPDATE_URL: () => GROUP_UPDATE_URL,
  GeminiEmpty: () => GeminiEmpty,
  GeminiStatePill: () => GeminiStatePill,
  GeminiStatsDock: () => GeminiStatsDock,
  GeminiTurnBlock: () => GeminiTurnBlock,
  GeminiWorkspace: () => GeminiWorkspace,
  GroupComposer: () => GroupComposer,
  GroupGlyph: () => GroupGlyph,
  GroupHandoffCard: () => GroupHandoffCard,
  GroupIntegrateBar: () => GroupIntegrateBar,
  GroupLetterAvatar: () => GroupLetterAvatar,
  GroupMemberPanel: () => GroupMemberPanel,
  GroupMemberRunCard: () => GroupMemberRunCard,
  GroupMessageActions: () => GroupMessageActions,
  GroupMessageItem: () => GroupMessageItem,
  GroupRunPill: () => GroupRunPill,
  GroupTopBar: () => GroupTopBar,
  GroupTurnCards: () => GroupTurnCards,
  GroupWorkspace: () => GroupWorkspace,
  HANDOFF_GEMINI_HEADER: () => HANDOFF_GEMINI_HEADER,
  HandoffNotice: () => HandoffNotice,
  INBOX_HIDDEN_POLL_MS: () => INBOX_HIDDEN_POLL_MS,
  INBOX_POLL_MS: () => INBOX_POLL_MS,
  INBOX_URL: () => INBOX_URL,
  ImageLightbox: () => ImageLightbox,
  LS_COLLAPSED: () => LS_COLLAPSED,
  LS_LAST_EMPLOYEE: () => LS_LAST_EMPLOYEE,
  LS_LAST_SESSION: () => LS_LAST_SESSION,
  LS_MODEL: () => LS_MODEL,
  LS_NATIVE_WORKSPACE_VIEW: () => LS_NATIVE_WORKSPACE_VIEW,
  LS_ROOM_MODES: () => LS_ROOM_MODES,
  LS_SESSIONS_VIEW: () => LS_SESSIONS_VIEW,
  MAX_MESSAGE_CHARS: () => MAX_MESSAGE_CHARS,
  MAX_TIMELINE_ITEMS: () => MAX_TIMELINE_ITEMS,
  MODEL_OPTIONS: () => MODEL_OPTIONS,
  MarkdownContent: () => MarkdownContent,
  MemberConfigCard: () => MemberConfigCard,
  MemberStatsDock: () => MemberStatsDock,
  MemoryRepoDrawer: () => MemoryRepoDrawer,
  MessageAttachments: () => MessageAttachments,
  MessageStream: () => MessageStream,
  NS: () => NS,
  NoSessionPlaceholder: () => NoSessionPlaceholder,
  PERSONA_LIST_URL: () => PERSONA_LIST_URL,
  POLL_IDLE_MS: () => POLL_IDLE_MS,
  POLL_RUNNING_MS: () => POLL_RUNNING_MS,
  PanelStatusDot: () => PanelStatusDot,
  PendingInboxBar: () => PendingInboxBar,
  PendingInboxDrawer: () => PendingInboxDrawer,
  PrivateTopBar: () => PrivateTopBar,
  QqSidebar: () => QqSidebar,
  REMOTE_ACTIVE_STATES: () => REMOTE_ACTIVE_STATES,
  REMOTE_FAILED_STATES: () => REMOTE_FAILED_STATES,
  REMOTE_FOLD_CHARS: () => REMOTE_FOLD_CHARS,
  REMOTE_FOLD_LINES: () => REMOTE_FOLD_LINES,
  REMOTE_HEALTH_URL: () => REMOTE_HEALTH_URL,
  REMOTE_NEW_URL: () => REMOTE_NEW_URL,
  REMOTE_NOTICE_MS: () => REMOTE_NOTICE_MS,
  REMOTE_POLL_ACTIVE_MS: () => REMOTE_POLL_ACTIVE_MS,
  REMOTE_POLL_BACKGROUND_MS: () => REMOTE_POLL_BACKGROUND_MS,
  REMOTE_POLL_IDLE_MS: () => REMOTE_POLL_IDLE_MS,
  REMOTE_REFRESH_DEBOUNCE_MS: () => REMOTE_REFRESH_DEBOUNCE_MS,
  REMOTE_REFRESH_URL: () => REMOTE_REFRESH_URL,
  REMOTE_SEND_URL: () => REMOTE_SEND_URL,
  REMOTE_SNAPSHOT_URL: () => REMOTE_SNAPSHOT_URL,
  ROOMS_SNAPSHOT_URL: () => ROOMS_SNAPSHOT_URL,
  ROOM_ANCHOR_URL: () => ROOM_ANCHOR_URL,
  ROOM_ARCHIVE_URL: () => ROOM_ARCHIVE_URL,
  ROOM_MODE_URL: () => ROOM_MODE_URL,
  ROOM_NEW_URL: () => ROOM_NEW_URL,
  RemoteApprovalCard: () => RemoteApprovalCard,
  RemoteComposer: () => RemoteComposer,
  RemotePendingBar: () => RemotePendingBar,
  RemotePendingItem: () => RemotePendingItem,
  RemoteStatePill: () => RemoteStatePill,
  RemoteTask: () => RemoteTask,
  RemoteWorkspace: () => RemoteWorkspace,
  SHOW_ARCHIVED_KEY: () => SHOW_ARCHIVED_KEY,
  STARTERS: () => STARTERS,
  SUMMARY_FRESH_MS: () => SUMMARY_FRESH_MS,
  SUMMARY_POLL_MS: () => SUMMARY_POLL_MS,
  SessionChip: () => SessionChip,
  SharedTurnBubble: () => SharedTurnBubble,
  SharedTurnStream: () => SharedTurnStream,
  Spinner: () => Spinner,
  StatusDot: () => StatusDot,
  StreamSkeleton: () => StreamSkeleton,
  ToggleSwitch: () => ToggleSwitch,
  ToolDetail: () => ToolDetail,
  ToolGroup: () => ToolGroup,
  VIEW_MODES: () => VIEW_MODES,
  WebBridge: () => WebBridge,
  WorkspaceShell: () => WorkspaceShell,
  WorkspaceTopBar: () => WorkspaceTopBar,
  aggregateDeepSeek: () => aggregateDeepSeek,
  aggregateGemini: () => aggregateGemini,
  aggregateRemote: () => aggregateRemote,
  anyKnownRunning: () => anyKnownRunning,
  applyBindingsSummary: () => applyBindingsSummary,
  asDate: () => asDate,
  baseName: () => baseName,
  bindingSummaryIsFresh: () => bindingSummaryIsFresh,
  buildRows: () => buildRows,
  cleanGroupTurnPrompt: () => cleanGroupTurnPrompt,
  clearDiagReportTimer: () => clearDiagReportTimer,
  codexDefaultEffort: () => codexDefaultEffort,
  codexDiagFlags: () => codexDiagFlags,
  codexEffortChoices: () => codexEffortChoices,
  codexErrorText: () => codexErrorText,
  codexIsRunningSnapshot: () => codexIsRunningSnapshot,
  codexModelDisplay: () => codexModelDisplay,
  codexSnapshotUrl: () => codexSnapshotUrl,
  codexTabStatus: () => codexTabStatus,
  codexTurnMetrics: () => codexTurnMetrics,
  collectEcDomMetrics: () => collectEcDomMetrics,
  copyText: () => copyText,
  createEcVoiceCapture: () => createEcVoiceCapture,
  currentMainViewSessionId: () => currentMainViewSessionId,
  dayKeyOf: () => dayKeyOf,
  dayLabelOf: () => dayLabelOf,
  decodeRevealDisplay: () => decodeRevealDisplay,
  default: () => index_default,
  deriveKnownBinding: () => deriveKnownBinding,
  diagErrorQueue: () => diagErrorQueue,
  diagLastActive: () => diagLastActive,
  diagPanelProbe: () => diagPanelProbe,
  diagPluginNavIntent: () => diagPluginNavIntent,
  diagProbeLandingSession: () => diagProbeLandingSession,
  diagProbePush: () => diagProbePush,
  diagProbeStack: () => diagProbeStack,
  diagProbeSummary: () => diagProbeSummary,
  diagReportTimer: () => diagReportTimer,
  directDmAnchor: () => directDmAnchor,
  directDmName: () => directDmName,
  dsCodeOfStatus: () => dsCodeOfStatus,
  ecErrorReporter: () => ecErrorReporter,
  ecVoiceAudioBase64: () => ecVoiceAudioBase64,
  ecVoiceEncodeWave: () => ecVoiceEncodeWave,
  employeeById: () => employeeById,
  en: () => en,
  excerptOf: () => excerptOf,
  fillDeepSeekDraftWith: () => fillDeepSeekDraftWith,
  filterVisibleSessions: () => filterVisibleSessions,
  fmtClock: () => fmtClock,
  fmtDuration: () => fmtDuration,
  fmtNumber: () => fmtNumber,
  fmtRowTime: () => fmtRowTime,
  fmtSecs: () => fmtSecs,
  fmtTime: () => fmtTime,
  formatCacheHitPercentNative: () => formatCacheHitPercentNative,
  formatCodexPct: () => formatCodexPct,
  formatCompactTokens: () => formatCompactTokens,
  formatMessage: () => formatMessage,
  formatRemoteCountdown: () => formatRemoteCountdown,
  friendlyError: () => friendlyError,
  geminiComposerMetrics: () => geminiComposerMetrics,
  getJsonSameOrigin: () => getJsonSameOrigin,
  groupActiveBusyMembers: () => groupActiveBusyMembers,
  groupActiveRunsOf: () => groupActiveRunsOf,
  groupContentFromMessage: () => groupContentFromMessage,
  groupDrafts: () => groupDrafts,
  groupEscapeRe: () => escapeRe,
  groupExplicitLeadMention: () => matchesExplicitLeadMention,
  groupHandoffInstruction: () => groupHandoffInstruction,
  groupHandoffTarget: () => groupHandoffTarget,
  groupInboxSummaryOf: () => groupInboxSummaryOf,
  groupInboxTypeKey: () => groupInboxTypeKey,
  groupInboxTypeLabel: () => groupInboxTypeLabel,
  groupInboxWhen: () => groupInboxWhen,
  groupInboxWhere: () => groupInboxWhere,
  groupInlineSegments: () => groupInlineSegments,
  groupIsPlainObject: () => isPlainObject,
  groupKeywordHits: () => findKeywordHits,
  groupMakeRequestId: () => groupMakeRequestId,
  groupMemberAvatarKind: () => groupMemberAvatarKind,
  groupMemberDmEmployee: () => groupMemberDmEmployee,
  groupMemberMentionAliases: () => memberMentionAliases,
  groupMentionAt: () => groupMentionAt,
  groupMentionCandidates: () => groupMentionCandidates,
  groupMentionSegments: () => groupMentionSegments,
  groupModelMembers: () => groupModelMembers,
  groupNormalizeEffortChoice: () => groupNormalizeEffortChoice,
  groupParseList: () => groupParseList,
  groupPreviewRoute: () => groupPreviewRoute,
  groupProviderAllowedChannels: () => groupProviderAllowedChannels,
  groupProviderDefaultChannel: () => providerDefaultChannel,
  groupProviderLabel: () => groupProviderLabel,
  groupRouteErrorKey: () => groupRouteErrorKey,
  groupRunHasMemberMessage: () => groupRunHasMemberMessage,
  groupRunHasSynthesisMessage: () => groupRunHasSynthesisMessage,
  groupStatusKey: () => groupStatusKey,
  groupSynthesisExecutorOf: () => groupSynthesisExecutorOf,
  groupSynthesisRoleName: () => groupSynthesisRoleName,
  groupTitleFromMessage: () => groupTitleFromMessage,
  handoffTextFromGemini: () => handoffTextFromGemini,
  installDiagPanelProbe: () => installDiagPanelProbe,
  isGroupSynthesisRoleName: () => isGroupSynthesisRoleName,
  isGroupTurn: () => isGroupTurn,
  isLocalFilePathText: () => isLocalFilePathText,
  isRunningTurn: () => isRunningTurn,
  isSnapshotBusy: () => isSnapshotBusy,
  isTimelineJumpClick: () => isTimelineJumpClick,
  knownBindingListeners: () => knownBindingListeners,
  knownBindings: () => knownBindings,
  knownBindingsVersion: () => knownBindingsVersion,
  knownCodexBindings: () => knownCodexBindings,
  makeApiError: () => makeApiError,
  matchWorkspace: () => matchWorkspace,
  mergeDraftText: () => mergeDraftText,
  mergeRemoteKnown: () => mergeRemoteKnown,
  mergeRemoteTaskLists: () => mergeRemoteTaskLists,
  mergeStreamTurns: () => mergeStreamTurns,
  modelDisplay: () => modelDisplay,
  modelLabel: () => modelLabel,
  nonBlankClipboardText: () => nonBlankClipboardText,
  normalizeBindingInfo: () => normalizeBindingInfo,
  normalizeCodexModels: () => normalizeCodexModels,
  normalizeCodexQuota: () => normalizeCodexQuota,
  normalizeGroupBy: () => normalizeGroupBy,
  normalizePath: () => normalizePath,
  normalizeRoomMode: () => normalizeRoomMode,
  notifyKnownBindings: () => notifyKnownBindings,
  oneLine: () => oneLine,
  pad2: () => pad2,
  parseGroupSyncPrompt: () => parseGroupSyncPrompt,
  parseMarkdownBlocks: () => parseMarkdownBlocks,
  parseMarkdownInline: () => parseMarkdownInline,
  parseSessionViewPrefs: () => parseSessionViewPrefs,
  parseStoredGroupBy: () => parseStoredGroupBy,
  pendingKindOf: () => pendingKindOf,
  plugin: () => plugin,
  postJson: () => postJson,
  postJsonRemote: () => postJsonRemote,
  pruneRemoteCodes: () => pruneRemoteCodes,
  pushDiagError: () => pushDiagError,
  readCollapsed: () => readCollapsed,
  readInitialSessionView: () => readInitialSessionView,
  readLocal: () => readLocal,
  readNativeDraft: () => readNativeDraft,
  readRoomModes: () => readRoomModes,
  readStoredEmployee: () => readStoredEmployee,
  readStoredModel: () => readStoredModel,
  rememberBinding: () => rememberBinding,
  rememberCodexBinding: () => rememberCodexBinding,
  remoteCodeRemainingMs: () => remoteCodeRemainingMs,
  remoteConnectivityPill: () => remoteConnectivityPill,
  remoteErrorNeedsRefresh: () => remoteErrorNeedsRefresh,
  remoteErrorText: () => remoteErrorText,
  remoteFoldPreview: () => remoteFoldPreview,
  remoteLastTask: () => remoteLastTask,
  remoteNeedsFold: () => remoteNeedsFold,
  remotePollDelay: () => remotePollDelay,
  remoteRemainingMinutes: () => remoteRemainingMinutes,
  remoteRowBusy: () => remoteRowBusy,
  remoteRowSummary: () => remoteRowSummary,
  remoteSnippet: () => remoteSnippet,
  remoteStaleIdleTasks: () => remoteStaleIdleTasks,
  remoteStateKey: () => remoteStateKey,
  remoteTaskTimeMs: () => remoteTaskTimeMs,
  remoteTypeKey: () => remoteTypeKey,
  resetBindingSummaryClock: () => resetBindingSummaryClock,
  resizeNativeTextarea: () => resizeNativeTextarea,
  resolveStatusTone: () => resolveStatusTone,
  restingBadge: () => restingBadge,
  revealErrorText: () => revealErrorText,
  revealPath: () => revealPath,
  roomIdForAnchor: () => roomIdForAnchor,
  roomModeFromState: () => roomModeFromState,
  roomModeToEmployee: () => roomModeToEmployee,
  sameBindingInfo: () => sameBindingInfo,
  sanitizeCodexErrorText: () => sanitizeCodexErrorText,
  scheduleDiagReport: () => scheduleDiagReport,
  selectSelf: () => selectSelf,
  sendDiagReportNow: () => sendDiagReportNow,
  setDiagLastActive: () => setDiagLastActive,
  setDiagPluginNavIntent: () => setDiagPluginNavIntent,
  setEcErrorReporter: () => setEcErrorReporter,
  setTranslate: () => setTranslate,
  sha256Hex: () => sha256Hex,
  shortId: () => shortId,
  snapshotUrl: () => snapshotUrl,
  startOfDay: () => startOfDay,
  statusDotNode: () => statusDotNode,
  summaryActiveAt: () => summaryActiveAt,
  toolsElapsedSeconds: () => toolsElapsedSeconds,
  totalTokensOf: () => totalTokensOf,
  translate: () => translate,
  useBindingsSummary: () => useBindingsSummary,
  useCodexQuota: () => useCodexQuota,
  useCodexSnapshot: () => useCodexSnapshot,
  useDirectDm: () => useDirectDm,
  useGroupSnapshot: () => useGroupSnapshot,
  useKnownBindings: () => useKnownBindings,
  useLocaleRevision: () => useLocaleRevision,
  useNow: () => useNow,
  useRemoteHealth: () => useRemoteHealth,
  useRemoteSnapshot: () => useRemoteSnapshot,
  useRoomStatusSummary: () => useRoomStatusSummary,
  useRoomsSnapshot: () => useRoomsSnapshot,
  useSessionCopy: () => useSessionCopy,
  useSessionSnapshot: () => useSessionSnapshot,
  useStd: () => useStd,
  visibleDmText: () => visibleDmText,
  writeLocal: () => writeLocal,
  writeRoomMode: () => writeRoomMode,
  writeSessionViewPrefs: () => writeSessionViewPrefs,
  zhNative: () => zhNative
});
module.exports = __toCommonJS(index_exports);
var import_react27 = __toESM(require("react"), 1);

// src/client/i18n.js
var NS = "agyPanel";
var POLL_RUNNING_MS = 1e3;
var POLL_IDLE_MS = 2500;
var MAX_TIMELINE_ITEMS = 200;
var MAX_MESSAGE_CHARS = 3e4;
var LS_COLLAPSED = "ec.panel.collapsed";
var LS_MODEL = "dsh-employee-center.v1.model";
var LS_LAST_SESSION = "dsh-employee-center.v1.lastSession";
var LS_LAST_EMPLOYEE = "ec.last.employee.v1";
var LS_SESSIONS_VIEW = "ec.sessions.view.v1";
var LS_NATIVE_WORKSPACE_VIEW = "dsh.workspace.view.v5";
var LS_ROOM_MODES = "ec.room.modes.v1";
var VIEW_MODES = ["workspace-tree", "workspace", "flat"];
var DEFAULT_VIEW_MODE = "workspace-tree";
var SUMMARY_POLL_MS = 5e3;
var SUMMARY_FRESH_MS = 15e3;
var BINDINGS_SUMMARY_URL = "/agy-panel/api/bindings_summary";
var HANDOFF_GEMINI_HEADER = "来自 Gemini 的回复（请核对后发送）：";
var FILL_DRAFT_RETRY_MS = 220;
var FILL_DRAFT_TIMEOUT_MS = 5e3;
var REMOTE_HEALTH_URL = "/dsh-relay/api/health";
var REMOTE_SNAPSHOT_URL = "/dsh-relay/api/snapshot";
var REMOTE_SEND_URL = "/dsh-relay/api/send";
var REMOTE_NEW_URL = "/dsh-relay/api/new";
var REMOTE_REFRESH_URL = "/dsh-relay/api/refresh";
var REMOTE_POLL_ACTIVE_MS = 2e3;
var REMOTE_POLL_IDLE_MS = 4500;
var REMOTE_POLL_BACKGROUND_MS = 8e3;
var REMOTE_REFRESH_DEBOUNCE_MS = 3e3;
var REMOTE_ACTIVE_STATES = ["pending", "queued", "approved", "running", "uploading", "downloading"];
var REMOTE_FAILED_STATES = ["failed", "denied", "expired"];
var REMOTE_FOLD_CHARS = 1200;
var REMOTE_FOLD_LINES = 14;
var REMOTE_NOTICE_MS = 8e3;
var GROUP_SNAPSHOT_URL = "/agy-panel/api/group/snapshot";
var GROUP_CREATE_URL = "/agy-panel/api/group/create";
var GROUP_UPDATE_URL = "/agy-panel/api/group/update";
var GROUP_SEND_URL = "/agy-panel/api/group/send";
var GROUP_CANCEL_URL = "/agy-panel/api/group/cancel";
var GROUP_CLAIM_CODE_URL = "/agy-panel/api/group/claim-code";
var GROUP_SYNTHESIZE_URL = "/agy-panel/api/group/synthesize";
var EMPLOYEE_LIST_URL = "/agy-panel/api/employees";
var EMPLOYEE_SAVE_URL = "/agy-panel/api/employees/save";
var PERSONA_LIST_URL = "/agy-panel/api/personas";
var ROOMS_SNAPSHOT_URL = "/agy-panel/api/rooms/snapshot";
var ROOM_MODE_URL = "/agy-panel/api/rooms/mode";
var ROOM_ANCHOR_URL = "/agy-panel/api/rooms/anchor";
var ROOM_NEW_URL = "/agy-panel/api/rooms/new";
var ROOM_ARCHIVE_URL = "/agy-panel/api/rooms/archive";
var DIAG_REPORT_URL = "/agy-panel/api/diag/report";
var CODEX_SNAPSHOT_URL = "/agy-panel/api/codex/snapshot";
var CODEX_MODELS_URL = "/agy-panel/api/codex/models";
var CODEX_QUOTA_URL = "/agy-panel/api/codex/quota";
var CODEX_SEND_URL = "/agy-panel/api/codex/send";
var CODEX_CANCEL_URL = "/agy-panel/api/codex/cancel";
var CODEX_RESET_URL = "/agy-panel/api/codex/reset";
var CODEX_PREFS_URL = "/agy-panel/api/codex/prefs";
var CODEX_POLL_RUNNING_MS = 2e3;
var CODEX_QUOTA_POLL_MS = 3e4;
var CODEX_DEFAULT_MODEL = "gpt-6.3-astra";
var CODEX_DEFAULT_MODEL_LABEL = "GPT-6.3-Astra";
var CODEX_DEFAULT_SANDBOX = "danger-full-access";
var CODEX_SANDBOX_MODES = ["read-only", "workspace-write", "danger-full-access"];
var CODEX_EFFORT_VALUES = ["low", "medium", "high", "xhigh", "max", "ultra", "persistent"];
var CODEX_EFFORT_FALLBACK = ["low", "medium", "high"];
var CODEX_EFFORT_LABEL_KEYS = {
  low: "codexEffortLow",
  medium: "codexEffortMedium",
  high: "codexEffortHigh",
  xhigh: "codexEffortXHigh",
  max: "codexEffortMax",
  ultra: "codexEffortUltra",
  persistent: "codexEffortPersistent"
};
var CODEX_SANDBOX_LABEL_KEYS = {
  "read-only": "codexSandboxReadOnly",
  "workspace-write": "codexSandboxWorkspaceWrite",
  "danger-full-access": "codexSandboxFullAccess"
};
var GEMINI_APP_URL = "https://gemini.google.com/app";
var INBOX_URL = "/agy-panel/api/inbox";
var INBOX_POLL_MS = 4e3;
var INBOX_HIDDEN_POLL_MS = 3e4;
var GROUP_POLL_MS = 1e3;
var GROUP_MAX_TEXT_CHARS = 2e4;
var GROUP_NAME_MAX = 80;
var GROUP_DEFAULT_INTRANET_KEYWORDS = ["内网", "内网库", "内网服务器", "内网数据库", "线上环境", "测试服", "跳板机", "发版", "部署到内网", "远程验证", "出差DS", "出差 DS", "内网DS", "内网 DS"];
var GROUP_ACTIVE_MODEL_PROVIDERS = ["deepseek", "gemini", "codex"];
var DEFAULT_MODEL = "gemini-4-neon-high";
var MODEL_OPTIONS = [
  { id: "gemini-4-neon-xhigh", label: "Neon XHigh" },
  { id: "gemini-4-neon-high", label: "Neon High" },
  { id: "gemini-4-neon-medium", label: "Neon Medium" },
  { id: "gemini-4-neon-low", label: "Neon Low" }
];
var EMPLOYEES = [
  { id: "gemini", name: "Gemini", initial: "G", avatar: "/agy-panel/avatar/gemini.png", accent: "var(--ec-gemini-accent)" },
  { id: "deepseek", name: "DeepSeek", initial: "D", avatar: "/agy-panel/avatar/deepseek.png", accent: "var(--dsw-alias-brand-primary)" },
  { id: "codex", name: "ChatGPT", initial: "C", avatar: "/agy-panel/avatar/codex.png", accent: "var(--dsw-alias-brand-primary)" },
  { id: "ds_intranet", name: "出差 DS", title: "出差 DS（内网 DS）", initial: "内", avatar: "/agy-panel/avatar/intranet.png", accent: "var(--dsw-alias-brand-primary)", badge: "globe" }
];
var STARTERS = ["starter1", "starter2"];
var zhNative = {
  geminiStreamLabel: "Gemini 对话",
  panelLabel: "AI们",
  employeesLabel: "成员切换",
  refresh: "刷新",
  retry: "重试",
  loading: "正在加载…",
  statusCancelled: "已取消",
  tokens: "tokens {n}",
  duration: "耗时",
  toolRunning: "运行中",
  toolDone: "完成",
  toolError: "错误",
  argsLabel: "参数",
  outputLabel: "输出（{n} 字符）",
  outputEmpty: "（无输出）",
  truncated: "内容过长，已截断",
  copied: "已复制",
  // --- employee center ---
  dsIdle: "空闲",
  dsWorking: "工作中",
  dsApproval: "待审批",
  dsAnswer: "待回答",
  gsIdle: "空闲",
  gsThinking: "思考中",
  gsTool: "调用工具",
  gsFailed: "失败",
  gsBusy: "正在回复",
  sessionsTitle: "会话",
  sessionsCollapse: "收起会话列表",
  sessionsExpand: "展开会话列表",
  sessionsBack: "← 会话列表",
  sessionsEmpty: "还没有可显示的会话",
  sessionsEmptyHint: "在 DSH 中新建或打开一个会话后，会出现在这里。",
  otherSessions: "其他会话",
  noGeminiYet: "尚未与 Gemini 对话",
  boundGemini: "已绑定 Gemini 对话",
  sessionMenuTitle: "切换会话",
  noSessionSelected: "未选择会话",
  pickSession: "请先在会话列表中选择一个会话。",
  newChat: "新对话",
  newing: "正在新开…",
  sessionGroup: "群聊",
  sessionPrivate: "私聊",
  webOpenDirect: "直接打开 Gemini 网页",
  copyBinding: "复制绑定 ID",
  bindingNone: "未绑定",
  busyOther: "Gemini 正在回复「{title}」",
  busyOtherUnknown: "Gemini 正在回复另一个会话",
  goView: "去查看",
  loadingThread: "正在加载 Gemini 对话…",
  emptyTitle: "还没有和 Gemini 对话",
  emptyHint: "在下面输入消息，开始和 Gemini 成员对话。",
  starter1: "帮我看看当前工作区的结构",
  starter2: "总结一下最近的改动",
  today: "今天",
  yesterday: "昨天",
  awaiting: "已发送，等待 Gemini 开始…",
  thinking: "Gemini 正在思考…",
  sourceCommand: "/gemini",
  retrySend: "重试",
  cancelledNote: "已停止",
  turnErrorFallback: "Gemini 调用失败，请稍后重试。",
  emptyReply: "（Gemini 没有返回文本）",
  refreshFailed: "刷新失败，显示的是上次数据。",
  loadFailed: "读取 Gemini 数据失败：{msg}",
  backToLatest: "回到最新",
  toolsCalled: "✓ 已调用 {n} 个工具",
  toolsCalledSomeFailed: "⚠ 已调用 {n} 个工具（{f} 个出错）",
  awaitingTimeout: "还没有看到新的轮次，请稍后刷新看看。",
  placeholder: "给 Gemini 发消息…",
  placeholderBusy: "Gemini 正忙，可以先写草稿…",
  geminiComposerPlaceholder: "给 Gemini 发消息…",
  deepSeekComposerPlaceholder: "给 DeepSeek 发消息…",
  placeholderNoSession: "请先选择一个会话",
  send: "发送",
  stop: "停止",
  stopping: "正在停止…",
  sending: "发送中…",
  modelLabel: "模型",
  hintEnter: "Enter 发送 · Shift+Enter 换行",
  tooLong: "消息过长（超过 30000 字符），请拆段发送或放到文件里。",
  charCount: "{n} / 30000 字",
  busySendDisabled: "Gemini 正忙，等当前一轮结束后再发送。",
  dismiss: "关闭",
  sendFailed: "发送失败，请稍后重试。",
  stopFailed: "停止失败，请稍后重试。",
  errRelayBusy: "Gemini 上一轮还没结束，等它跑完再发。",
  errTooLong: "消息过长（超过 30000 字符），请拆段发送或放到文件里。",
  errUnavailable: "找不到该会话的工作目录，无法发送。",
  errRelayUnavailable: "无法启动 Antigravity 渠道，请检查环境配置。",
  errEmpty: "消息不能为空。",
  errNoActive: "当前没有正在运行的 Gemini 轮次。",
  errNotOwner: "正在运行的是另一个会话的 Gemini 轮次。",
  errGeneric: "操作失败，请稍后重试。",
  dsWorkbench: "DeepSeek 工作台",
  dsEnterNative: "进入原生 DeepSeek 对话",
  dsNewChat: "新建对话",
  dsEmptyTitle: "还没有本地 DeepSeek 会话",
  dsEmptyHint: "新建一个对话，或先在 DSH 中打开一个会话。",
  dsCwd: "工作目录",
  dsWorkspace: "工作区",
  dsModel: "模型",
  dsLastActive: "最近活跃",
  dsState: "状态",
  dsModelNative: "由原生会话设置",
  dsNote: "DeepSeek 的完整聊天仍在原生对话中进行；这里只展示状态并跳到原生会话。",
  dsNoCwd: "（未记录）",
  dsNoWorkspace: "（未匹配到工作区）",
  dsOpenFailed: "无法打开该会话，请在左侧会话树中重试。",
  dsNewFailed: "新建对话失败，请稍后重试。",
  dsPreset: "预设",
  // --- v2: workspace tree / shell / handoff / boundaries ---
  viewTree: "目录树",
  viewWorkspace: "工作区",
  viewFlat: "平铺",
  viewModeLabel: "会话分组方式",
  ungrouped: "未分组",
  workspaceCollapse: "折叠这个工作区",
  workspaceExpand: "展开这个工作区",
  workspaceRunning: "该工作区有会话正在运行",
  handoffToDeepSeek: "转交给 DeepSeek（填入草稿）",
  handoffFilled: "已填入 DeepSeek 草稿（未发送）",
  handoffMerged: "已追加到 DeepSeek 草稿（未发送）",
  handoffAlready: "DeepSeek 草稿已包含这段内容（未重复写入，未发送）",
  handoffCopied: "无法直接填入草稿，已复制到剪贴板，请在输入框粘贴",
  handoffFailedBoth: "无法直接填入草稿，也无法写入剪贴板，请手动复制。",
  pageErrorTitle: "AI们出错了",
  pageErrorHint: "界面组件发生异常，已拦截本次渲染错误，不影响 DSH 的其他功能。",
  reloadPage: "重新加载页面",
  sessionsError: "会话列表出错了：{msg}",
  geminiError: "Gemini 工作区出错了：{msg}",
  dsWorkspaceError: "DeepSeek 原生工作区出错了：{msg}",
  componentError: "组件异常：{msg}",
  clipboardFailed: "无法写入剪贴板，请手动复制。",
  // --- v2.1: 出差 DS (remote DSH) ---
  remoteEmployeeName: "出差 DS",
  remoteEmployeeHint: "出差 DS（内网 DS）",
  remoteStatusPending: "待审批",
  remoteStatusActive: "运行中",
  remoteStatusFailed: "失败",
  remoteStatusOnline: "在线空闲",
  remoteStatusOffline: "离线",
  remoteStatusUnconfigured: "未配置",
  remoteStatusUnchecked: "未检测",
  remoteStatusUnknown: "未知",
  remotePillOnline: "在线",
  remotePillOffline: "离线",
  remotePillUnconfigured: "未配置",
  remotePillUnknown: "未知",
  remoteWorkspaceFallbackTitle: "出差 DS 工作区",
  remoteNoRemoteSession: "未绑定远端会话",
  remoteLocalSessionShort: "本地会话 {id}",
  remoteCopyRemoteSession: "复制远端会话 ID",
  remoteUnconfiguredHint: "出差 DS 尚未配置，暂时无法发送。",
  remoteOfflineGeneric: "内网当前离线，暂时无法发送。",
  remotePendingTitle: "待审批 {n} 项",
  remotePendingHint: "请到内网执行 /relay pending 查看并批准",
  remotePendingTaskCodeHint: "本页刚发送的验证码见下方任务卡（仅本次显示）",
  remotePendingLoading: "正在读取待审批…",
  remotePendingError: "读取待审批信息失败：{msg}",
  remoteTypeTask: "任务",
  remoteTypePull: "文件拉取",
  remoteTypePush: "文件推送",
  remoteTypeSecret: "凭据保存",
  remoteTypeOther: "其他",
  remoteRemainingMinutes: "剩余 {n} 分钟",
  remoteExpired: "已过期",
  remoteFoldExpand: "展开",
  remoteFoldCollapse: "收起",
  remoteWorkspaceTag: "工作区 {name}",
  remoteApprovalIntranetTag: "需内网批准",
  remoteApprovalLocalTag: "本机确认",
  remoteStatePending: "待审批",
  remoteStateQueued: "排队中",
  remoteStateApproved: "已批准",
  remoteStateRunning: "运行中",
  remoteStateUploading: "上传中",
  remoteStateDownloading: "下载中",
  remoteStateCompleted: "已完成",
  remoteStateFailed: "失败",
  remoteStateDenied: "已拒绝",
  remoteStateExpired: "已过期",
  remoteStateCancelled: "已取消",
  remoteStateUnknown: "未知状态",
  remoteViaDeepSeek: "via DeepSeek",
  remoteEmptyTitle: "还没有外派任务",
  remoteEmptyHint: "在下方输入指令，直接交给正在出差的 DeepSeek。",
  remotePendingNoCode: "等待内网批准，可在内网 /relay pending 查看",
  remoteCodeLabel: "内网批准验证码",
  remoteCopyRelay: "复制 /relay 命令",
  remoteCopyFailed: "复制失败，请手动复制。",
  remoteCodeExpired: "验证码已过期",
  remoteCodeExpiresIn: "还有 {time} 过期",
  remoteStopUnsupported: "暂不支持远程停止",
  remoteProgressLabel: "进度",
  remoteNoResult: "（没有结果文本）",
  remoteTaskFailedFallback: "任务失败，未返回错误详情。",
  remoteTaskDeniedFallback: "内网拒绝了该任务。",
  remoteTaskExpiredFallback: "审批已过期，请重新发送。",
  remoteUnknownStateNote: "未知状态（{state}）",
  remoteNewMarker: "下次发送将开启新远端子会话",
  remoteNewResetAt: "重置时间 {time}",
  remoteSendFailed: "发送失败，请稍后重试。",
  remotePlaceholder: "给出差 DS 发消息…",
  remotePlaceholderOffline: "内网离线，暂时无法发送…",
  remotePlaceholderUnconfigured: "出差 DS 尚未配置，暂时无法发送…",
  remotePlaceholderSending: "发送中…",
  remoteApprovalToggle: "需内网验证码批准",
  remoteComposerWorkspace: "工作区: {name}",
  remoteComposerNoWorkspace: "未命名工作区",
  remoteSnapshotFailed: "读取出差 DS 数据失败：{msg}",
  remoteTaskCardError: "这条外派任务显示失败：{msg}",
  remotePendingBarError: "待审批条显示失败：{msg}",
  remoteComposerError: "远程输入框显示失败：{msg}",
  remoteWorkspaceError: "出差 DS 工作区出错了：{msg}",
  remoteLoading: "正在读取出差 DS 数据…",
  remoteNoTasks: "尚未外派任务",
  remoteSummaryPendingNew: "待开启新会话",
  remoteSummaryPending: "待审批 · {text}",
  remoteSummaryQueued: "排队中 · {text}",
  remoteSummaryRunning: "运行中 · {text}",
  remoteSummaryCompleted: "已完成 · {text}",
  remoteSummaryFailed: "失败 · {text}",
  remoteSummaryDenied: "已拒绝 · {text}",
  remoteSummaryExpired: "已过期 · {text}",
  remoteSummaryUnknown: "未知状态 · {text}",
  cancel: "取消",
  copy: "复制",
  groupEntry: "群聊",
  groupEntryTitle: "群聊（多模型协作）",
  groupRunning: "运行中",
  groupNoPreview: "还没有消息",
  groupUnnamed: "未命名群聊",
  directDmTitle: "私聊",
  directDmBadge: "私聊",
  directDmNewChat: "新对话",
  directDmNewBusy: "新建中…",
  directDmOpenFailed: "打开私聊失败，请稍后重试。",
  directDmNewFailed: "新建对话失败，请稍后重试。",
  groupNewBtn: "建群",
  groupNoRooms: "还没有群聊，点击 + 建群 开始",
  groupSidebarLabel: "私聊与群聊列表",
  groupArchived: "已归档",
  groupArchive: "归档",
  groupUnarchive: "取消归档",
  groupUnarchiveSuccess: "已取消归档。",
  groupShowArchived: "显示已归档",
  groupMemoryRepo: "记忆",
  groupPanelOpen: "群面板",
  groupPanelClose: "收起群面板",
  groupBackToGroup: "← 返回群聊",
  groupContextBadge: "本群 · {name}",
  createGroupTitle: "新建群聊",
  createGroupSubmit: "创建并进入",
  createGroupCwdRequired: "请填写或选择工作区目录。",
  createGroupFailed: "创建群聊失败，请稍后重试。",
  groupWorkspaceLabel: "工作区目录",
  groupWorkspacePlaceholder: "输入或粘贴本机绝对路径",
  groupWorkspaceExisting: "已有工作区",
  groupListTitle: "群聊",
  groupListLoading: "正在加载群聊…",
  groupListError: "群聊列表出错了：{msg}",
  groupLoadFailed: "读取群聊失败：{msg}",
  groupLoadErrorGeneric: "请稍后重试。",
  groupEmptyListTitle: "还没有群聊",
  groupEmptyListHint: "新建一个群聊，让 DeepSeek、Gemini、ChatGPT 与出差 DS 一起协作。",
  groupNewChat: "新建群聊",
  roomModeGroup: "群聊·全员",
  roomModeGroupTitle: "全员协作：路由、开工前确认、并行成员与整合",
  memoryRepoTitle: "记忆",
  memoryRepoRevert: "撤销",
  memoryRepoCopy: "复制路径",
  roomModeLabel: "房间模式",
  roomAnchorFailed: "创建房间私聊会话失败，请稍后重试。",
  roomModeFailed: "切换房间模式失败，请稍后重试。",
  roomNewConversation: "新建会话",
  roomNewCreating: "正在新建…",
  roomNewFailed: "新建会话失败，请稍后重试。",
  voiceInputTitle: "语音输入",
  voiceInput: "语音输入",
  voiceRequesting: "正在请求麦克风…",
  voiceRecording: "正在录音…",
  voiceTranscribing: "正在识别…",
  voiceStop: "停止录音",
  voiceUnavailable: "语音输入服务不可用。",
  voiceTooLarge: "录音太长了（超过 4 MB），请缩短后再试。",
  voiceStartFailed: "无法开始录音，请检查麦克风权限。",
  voiceFailed: "语音识别失败，请稍后重试。",
  voiceEmpty: "没有识别到文字。",
  composerUsageTitle: "本轮 {round} tok · 总计 {total} tok",
  composerRoundTokens: "本轮 {n} tok",
  composerTotalTokens: "总计 {n} tok",
  composerCacheHit: "缓存命中 {n}%",
  composerStatsTurns: "{turns} 轮",
  composerStatsCounts: "{turns} 轮 {steps} 步",
  composerTokCount: "{count} tok",
  composerUsageDialogTitle: "Token 用量",
  composerUsageRoundRow: "本轮用量",
  composerUsageCacheHitRow: "缓存命中",
  geminiTotal: "总计",
  geminiCache: "缓存",
  geminiNoUsage: "暂无用量",
  composerUsageInputRow: "未缓存输入",
  composerUsageCacheReadRow: "缓存读取",
  composerUsageOutputRow: "输出",
  archiveSession: "归档会话",
  sessionMoreActions: "更多操作",
  archiveSuccess: "已归档会话。",
  archiveFailed: "归档会话失败，请稍后重试。",
  composerModelLoading: "加载模型…",
  composerModelEmpty: "选择模型",
  composerModelSelectFailed: "切换模型失败，请稍后重试。",
  groupNameLabel: "群聊名称",
  groupNamePlaceholder: "例如：成员协作群",
  groupNameHint: "1–{max} 个字。",
  groupNameInvalid: "群聊名称需为 1–{max} 个字。",
  groupCreating: "正在创建…",
  groupCreateBtn: "创建",
  groupCreateFailed: "创建群聊失败，请稍后重试。",
  groupCreateError: "新建群聊出错了：{msg}",
  groupLoading: "正在加载群聊…",
  groupIdle: "空闲",
  webPair: "配对 Gemini Web",
  webInstall: "在 chrome://extensions 开启开发者模式，加载 gemini-web-bridge，再到扩展中粘贴配对口令。端口",
  webCopy: "复制配对口令",
  webRotate: "轮换并复制口令",
  webCopied: "已复制",
  webResearch: "去 Gemini 调研",
  webFill: "填入并打开 Gemini",
  webClose: "关闭",
  webReport: "Gemini Web 外部报告",
  webFailed: "桥接请求失败，请检查服务状态",
  webRoomError: "房间或工作目录不可用，请重新选择会话",
  webQueueFull: "待填提示词已满，请先在 Gemini 领取或等待五分钟",
  webCopyError: "复制失败，请检查剪贴板权限",
  webChrome: "无法启动 Chrome，请手动打开 Gemini 网页",
  groupMemberDisabled: "已停用",
  groupMembersToggle: "群面板",
  groupPanelRetry: "重试加载群面板",
  groupModelLabel: "整合模型",
  groupSynthesisOff: "不整合",
  groupAutoRelay: "自动交接",
  groupCleanVoice: "语音清理",
  groupEnableHere: "本群启用",
  groupSaveMember: "保存配置",
  groupShowPersona: "打开人设文件位置",
  groupOnlineSummary: "在线 {online}/{total} · ",
  groupQueueCount: "队列 {n}",
  groupDistributionBtn: "群设置",
  groupDistributionTitle: "群设置",
  groupDistHint: "仅对之后的任务生效。",
  groupDistGroupSettings: "群级设置",
  groupDistAutoCall: "自动按能力呼叫",
  groupDistSynthesis: "多成员成功后自动整合",
  groupDistSynthesisExecutor: "整合执行者",
  groupRelayRecord: "由 {from} 自动交接给 {to}（第 {hop}/{maxHops} 跳）",
  groupRelayConfirm: "由 {from} 手动交接给 {to}",
  groupRelayAuto: "自动交接（5 秒后执行，切换房间仍继续）",
  groupRelayHops: "最多自动交接次数",
  groupRelayNow: "立即执行",
  groupRelayChecking: "正在检查额度…",
  groupRelayCountdown: "{n} 秒后自动交接 · 第 {hop}/{maxHops} 跳",
  groupRelaySent: "已自动交接",
  groupRelayManual: "已手动交接",
  groupRelayCancelled: "已取消自动交接，可手动接手",
  groupRelayQueue: "已排队，等待执行",
  groupRelayDisabled: "未开启自动交接",
  groupRelayToggle: "自动交接",
  groupRelayLimit: "已达 {maxHops} 跳上限，请手动确认",
  groupRelayVisited: "目标已在本链发言，请手动确认",
  groupRelayUnknown: "额度未知，请手动确认",
  groupRelayExhausted: "额度已用完，已停止自动交接",
  groupRelayRestart: "服务重启，请手动确认",
  groupRelayObsolete: "任务已更新，请手动确认",
  groupRelaySingle: "仅单人成功回复可自动交接",
  groupRelayIntranet: "内网通道仅支持手动交接",
  groupRelayResting: "目标正在休假，请手动确认",
  groupRelayTarget: "目标不可用",
  groupRelayFailed: "自动交接失败，请手动确认",
  groupDistVoiceCleanup: "语音清理（去语气词与口吃重复）",
  groupDistVoiceCleanupHint: "默认开启：只在发给模型前保守清理句首填充词、紧邻口吃重复和多余空白；聊天记录保留原文，可查看对比。",
  groupVoiceCleanupBadge: "已精简 {n} 字（对比原文）",
  groupVoiceCleanupHide: "收起对比",
  groupVoiceCleanupSent: "实际发送给模型的精简文本",
  groupDistApproval: "默认内网审批",
  groupDistApprovalLocal: "本机确认（local）",
  groupDistApprovalIntranet: "需内网验证码批准（intranet）",
  groupDistTimeoutLabel: "成员超时（秒）",
  groupDistTimeoutUnlimited: "不限时间（不自动超时）",
  groupDistTimeoutUnlimitedShort: "不限时",
  groupDistTimeoutUnlimitedHint: "开启后成员任务不会自动超时，可能长期占用本群队列，需要手动点「取消本轮」。",
  groupDistIntranetKeywords: "内网关键词（逗号分隔）",
  groupDistMembersTitle: "模型成员",
  groupDistMembersHint: "成员来自全局成员列表，房间内可单独启停。未指定成员时，已启用的成员一起参与。",
  groupDistAddMember: "添加成员",
  groupDistAvailableMembers: "可添加的全局成员",
  groupDistNoAvailableMembers: "没有可添加的全局成员",
  groupDistSynthesisExecutorHint: "自动整合和「整合本轮」都由所选成员执行；候选为本房间已启用且支持文本生成的成员。",
  groupEmployeesBtn: "AI们",
  groupEmployeesTitle: "成员管理",
  groupEmployeesHint: "全局成员定义：管理 DeepSeek、Gemini 和 ChatGPT 的显示名、底模 ID、人设文件预览与启用状态。",
  groupEmployeesEmpty: "暂无成员",
  groupEmployeesEdit: "编辑",
  groupEmployeesSave: "保存成员",
  groupEmployeesCancel: "取消",
  groupEmployeesId: "成员标识",
  groupEmployeesIdHint: "小写字母开头，只含小写字母、数字和短横线",
  groupEmployeesName: "显示名",
  groupEmployeesProvider: "提供方",
  groupEmployeesModel: "模型 ID",
  groupEmployeesModelBuiltinHint: "留空即跟随原生模型与自动强度切换，一般无需填写。",
  groupEmployeesEnabled: "启用",
  groupEmployeesReadonly: "内置成员的提供方与通道类型只读",
  groupEmployeesSaved: "成员配置已保存",
  groupEmployeesLoadFailed: "读取成员配置失败",
  groupEmployeesSaveFailed: "保存成员配置失败",
  groupEmployeesTabEmployees: "AI们",
  groupEmployeesTabPersonas: "人设文件",
  groupDistNoMembers: "没有可编辑的模型成员。",
  groupDistEnabled: "启用",
  groupDistEnableAria: "启用 {name}",
  groupDistDeepSeekChannelNote: "DeepSeek 通过 API 接入本机 DSH。内网任务请指定 @出差DS。",
  groupDistKeywords: "能力关键词",
  groupDistKeywordsPlaceholder: "逗号或中文逗号分隔",
  groupDistResetDefaults: "恢复默认",
  groupDistSaveBtn: "保存设置",
  groupDistSaving: "正在保存…",
  groupDistSaved: "群设置已保存，仅对之后的任务生效。",
  groupDistSaveFailed: "保存群设置失败，请稍后重试。",
  groupDistResetDone: "已恢复默认设置。",
  groupDistResetFailed: "恢复默认失败，请稍后重试。",
  groupDistError: "分工抽屉出错了：{msg}",
  groupDistTimeoutInvalid: "成员超时需为 30–1800 秒。",
  groupDistKeywordsTooMany: "关键词最多 {max} 个。",
  groupDistKeywordTooLong: "单个关键词不能超过 {max} 字。",
  groupEmptyRoomTitle: "选择一个群聊开始协作",
  groupEmptyRoomHint: "在左侧新建或选择群聊，与 DeepSeek、Gemini、ChatGPT 和出差 DS 一起协作。",
  groupEmptyMessagesTitle: "还没有消息",
  groupEmptyMessagesHint: "输入 @ 指定成员发言，或直接发送让本群成员一起协作；右侧群面板可管理成员与设置。",
  groupMessageRenderFailed: "这条消息显示失败：{msg}",
  groupRunRenderFailed: "运行状态卡显示失败：{msg}",
  groupRefreshFailed: "刷新群聊失败：{msg}",
  groupComposerError: "群聊输入框显示失败：{msg}",
  groupWorkspaceError: "群聊房间出错了：{msg}",
  groupConfirmAllLabel: "未指定成员发送确认",
  groupConfirmAllText: "未指定成员，将由全员参与（{names}）。确认发送？",
  groupConfirmAllSend: "确认全员发送",
  groupConfirmAllCancel: "取消，去 @ 指定",
  groupRevealTitle: "在资源管理器中定位：{path}",
  revealInExplorer: "在资源管理器中定位",
  groupRevealFailed: "打开资源管理器失败，请稍后重试。",
  groupRevealOutOfScope: "该路径不在允许的工作范围内。",
  groupRevealNotFound: "文件不存在或无法访问。",
  groupRevealNoCwd: "房间工作目录不可用，无法定位相对路径。",
  groupRevealInvalid: "文件路径不合法。",
  groupStatusQueued: "排队中",
  groupStatusRunning: "生成中",
  groupStatusPendingApproval: "待内网验证码批准",
  groupStatusNeedsUser: "需要你处理",
  groupStatusFailed: "失败",
  groupStatusTimeout: "超时",
  groupStatusCancelled: "已取消",
  groupStatusDone: "完成",
  groupStatusPartial: "部分完成",
  groupStatusUnknown: "未知状态",
  groupRouteNoAvailable: "当前群没有可用的启用成员，请在右侧「群面板」启用至少一位成员。",
  groupRouteNoDefault: "已关闭自动呼叫且没有默认成员，请用 @ 指定成员。",
  groupRouteInvalidOverride: "手动指定的成员不合法，请恢复自动或重新选择。",
  groupRouteErrorUnknown: "当前无法确定受叫模型。",
  groupChannelIntranet: "经出差 DS·内网",
  groupIntegrationTag: "整合",
  groupIntegrateBtn: "整合本轮观点",
  groupIntegrateRunning: "整合中…",
  groupIntegrateHint: "按需调用一次所选整合模型（可在右侧群面板切换），把本轮成员回复汇总成一份答复",
  groupIntegrateFailed: "整合失败，已保留各成员原始回复。",
  groupMentionMenuLabel: "@ 点名候选",
  groupMentionAll: "全员",
  groupMentionIntranet: "出差 DS（内网）",
  groupQueuedText: "排队中",
  groupRunningText: "生成中…",
  groupNeedsUserText: "DeepSeek 需要你处理",
  groupOpenInHub: "去处理 ↗",
  groupClaimingCode: "正在领取验证码…",
  groupClaimUnavailable: "验证码已被领取或已失效，请到内网 /relay pending 查看",
  groupMemberFailedFallback: "模型调用失败，请稍后重试。",
  groupMemberTimeoutFallback: "执行超时。",
  groupSynthesisFailedFallback: "整合失败，已保留各模型原始结果。",
  groupTurnCardsToggle: "回合卡（{n}）",
  groupTurnCardsHide: "收起回合卡",
  groupTurnCardTitle: "回合 {id}",
  groupTurnUserLabel: "用户：",
  groupTurnExpand: "展开原文",
  groupTurnCollapse: "收起原文",
  groupTurnOriginalMissing: "原文不在当前消息窗口内",
  groupTurnNoText: "（无文本）",
  groupCopyFailed: "复制失败，请手动复制。",
  groupSendFailed: "发送失败，请稍后重试。",
  groupTextTooLong: "消息过长（超过 {max} 字符），请拆段发送。",
  groupComposerHint: "Enter 发送 · Shift+Enter 换行",
  groupComposerTip: "未点名默认 DeepSeek；用 @ 或右下角下拉指定成员",
  groupRunningPlaceholder: "本轮回复中，点击右下角停止或等待完成后发送…",
  groupComposerPlaceholder: "@DeepSeek / @Gemini / @ChatGPT，或直接描述任务…",
  groupCancelBtn: "取消本轮",
  groupCancelling: "正在取消…",
  groupCancelFailed: "取消本轮失败，请稍后重试。",
  groupStatusWaitingHandoff: "等待 Gemini App 接续",
  groupStatusNeedsHandoff: "等待接续",
  groupStatusSkipped: "已跳过",
  groupHandoffTitle: "Gemini · 等待接续",
  groupHandoffWaitSynthesisMulti: "等待 Gemini 用 Gemini App 接续后整合",
  groupHandoffWaitSynthesisSingle: "等待接续",
  groupHandoffExplain: "Antigravity 渠道额度已用完，暂时无法经该渠道直接调用 Gemini。可复制提示词到 Gemini App 继续，或跳过/取消。",
  groupHandoffReason: "原因：Antigravity 渠道额度已用完",
  groupHandoffResetLine: "重置时间：周额度 {weekly} · 5h {five}",
  groupHandoffShowPrompt: "查看提示词",
  groupHandoffHidePrompt: "收起提示词",
  groupHandoffPromptLabel: "只读提示词（可手动选中复制）",
  groupHandoffPromptEmpty: "提示词暂不可用，请刷新群聊后重试。",
  groupHandoffCopied: "提示词已复制到剪贴板。",
  groupOpenMemberDm: "私聊看过程",
  groupThinkingStatus: "思考中",
  groupThinkExpand: "展开思考 ▸",
  groupThinkCollapse: "收起思考 ▾",
  groupStopShort: "停止",
  groupOpenMemberDmView: "去私聊查看 →",
  groupOpenInDmApproval: "去私聊处理审批 →",
  groupSyncFoldBoth: "来自群聊 · 含设定与 {n} 条同步",
  groupSyncFoldConfig: "来自群聊 · 含设定",
  groupSyncFoldDelta: "来自群聊 · 同步 {n} 条动态",
  groupSyncFoldPlain: "来自群聊",
  groupSyncFoldSynth: "来自群聊 · 整合本轮（{n} 位成员）",
  groupSyncFoldSynthPlain: "来自群聊 · 整合本轮",
  groupRunCancelBtn: "停止本轮",
  groupHandoffEffortHigh: "高档位",
  groupHandoffEffortNormal: "常规档位",
  groupHandoffAppOpened: "已尝试打开 Gemini App；请手动粘贴提示词。",
  groupHandoffAppHint: "在 Gemini App 里可自行选择 Gemini Neon High（复杂任务）或 Medium（日常）。",
  groupHandoffEmptyText: "请先粘贴 Gemini App 里的回复。",
  groupHandoffTooLong: "回复过长（最多 20000 字），请精简后再粘贴。",
  groupHandoffLastError: "上次重试未成功：{msg}",
  groupChannelGeminiApp: "Gemini · 经 Gemini App（手动）",
  // v7 P0 unified inbox ("等你决定")
  groupInboxTitle: "等你决定",
  groupInboxTitleN: "等你决定（{n}）",
  groupInboxHint: "汇总内网审批、DeepSeek 需要你处理、Gemini App 接续；仍在原处处理。",
  groupInboxEmpty: "现在没有等你决定的事项。",
  groupInboxLoading: "正在读取…",
  groupInboxLoadFailed: "收件箱刷新失败：{msg}",
  groupInboxLoadFailedShort: "请稍后重试。",
  groupInboxStaleNotice: "当前显示上次结果。",
  groupInboxRetry: "重试",
  groupInboxOpenAria: "打开「等你决定」收件箱，共 {n} 项",
  groupInboxCountUnknown: "?",
  groupInboxTypeRemote: "内网审批",
  groupInboxTypeNeedsUser: "DeepSeek 需要你",
  groupInboxTypeHandoff: "Gemini 接续",
  groupInboxWhereRemote: "出差 DS",
  groupInboxWhereGroup: "{name}",
  groupInboxMember: "成员：{name}",
  groupInboxCodeHint: "验证码在任务卡中查看",
  groupInboxWaitMinutes: "已等待 {n} 分钟",
  groupInboxWaitUnderMinute: "刚刚",
  groupInboxExpiresIn: "{n} 分钟后到期",
  groupInboxExpired: "已到期",
  groupInboxExpiresSoon: "即将到期",
  groupInboxGo: "去处理",
  groupInboxJumpMissing: "找不到对应的事项，可能已处理或已过期。",
  groupInboxRemoteOffline: "出差 DS 暂时不可用，无法打开该项。",
  groupInboxRemoteNoSession: "找不到对应的出差 DS 会话。",
  // v7 P0 memory exposure / slot / honest forget copy
  groupHandoffSuggestion: "建议交接给 {name}：{task}",
  groupHandoffBadge: "交接建议",
  groupHandoffReport: "参考报告：{path}",
  groupHandoffGo: "交接给 {name}",
  groupHandoffSending: "正在交接…",
  groupHandoffFill: "填入输入框",
  groupHandoffRunningHint: "本群正在运行中，结束后可一键交接",
  groupHandoffFailed: "交接失败，请稍后重试。",
  // --- v22 ChatGPT via Codex employee + peak/quota routing ---
  codexStatusOk: "ChatGPT 可用",
  codexStatusNoQuota: "Codex 渠道配额不足",
  codexStatusLoggedOut: "Codex 渠道未登录",
  codexStatusUnknown: "ChatGPT 状态未知",
  codexComposerPlaceholder: "给 ChatGPT 发消息…",
  codexPlaceholderBusy: "ChatGPT 正在回复，可以先写草稿…",
  codexEmptyTitle: "还没有和 ChatGPT 对话",
  codexEmptyHint: "在下面输入消息，开始和 ChatGPT 成员对话。",
  codexLoadingThread: "正在加载 ChatGPT 对话…",
  codexLoadFailed: "读取 ChatGPT 数据失败：{msg}",
  codexRefreshFailed: "刷新失败，显示的是上次数据。",
  codexAwaiting: "已发送，等待 ChatGPT 开始…",
  codexThinking: "ChatGPT 正在思考…",
  codexEmptyReply: "（ChatGPT 没有返回文本）",
  codexTurnErrorFallback: "ChatGPT 调用失败，请稍后重试。",
  codexRunning: "回复中",
  codexIdle: "空闲",
  codexModelDefault: "默认模型",
  codexEffortLabel: "推理档位",
  codexSandboxLabel: "沙箱",
  codexEffortLow: "低",
  codexEffortMedium: "中",
  codexEffortHigh: "高",
  codexEffortXHigh: "超高",
  codexEffortMax: "最高",
  codexEffortUltra: "极限",
  codexEffortPersistent: "持久",
  codexSandboxReadOnly: "只读 read-only",
  codexSandboxWorkspaceWrite: "工作区可写 workspace-write",
  codexSandboxFullAccess: "完全访问 danger-full-access",
  codexSandboxHint: "新开 ChatGPT 会话后生效",
  codexEffortTag: "档位 {level}",
  codexModelsFailed: "模型列表读取失败，将使用默认模型。",
  codexStreamLabel: "ChatGPT 对话",
  codexWorkspaceError: "ChatGPT 工作区出错了：{msg}",
  codexUsageInput: "输入",
  codexUsageCached: "缓存输入",
  codexUsageCacheWrite: "缓存写入",
  codexUsageOutput: "输出",
  codexUsageReasoning: "推理",
  codexUsageNone: "暂无用量数据",
  codexQuotaLabel: "Codex 渠道配额",
  codexQuotaUnknown: "配额未知",
  codexQuotaEmpty: "配额已用完",
  codexQuotaFiveShort: "5h 剩 {pct}",
  codexQuotaWeeklyShort: "周 剩 {pct}",
  codexQuotaResetsShort: "重置：5h {five} · 周 {weekly}",
  codexQuotaStale: "（缓存数据，仅供参考）",
  codexErrInvalidModel: "模型不可用，请重新选择模型。",
  codexErrInvalidEffort: "推理档位不合法，请重新选择。",
  codexErrInvalidSandbox: "沙箱模式不合法，请重新选择。",
  codexErrBusy: "ChatGPT 正在回复，等本轮结束或先停止。",
  codexErrSessionUnavailable: "当前本地会话不可用，无法发送给 ChatGPT。",
  codexErrUnavailable: "Codex 渠道暂不可用，请稍后重试。",
  codexErrFailed: "ChatGPT 调用失败，请稍后重试。",
  codexSandboxSaved: "Codex 渠道权限已切换为：{mode}",
  codexSandboxSavedReset: "Codex 渠道权限已切换为：{mode}（已重置旧会话，下一轮生效）",
  codexSandboxSaveFailed: "保存 Codex 渠道权限失败，请稍后重试。",
  groupDistCodexSandbox: "Codex 渠道执行权限",
  groupDistCodexSandboxHint: "控制 ChatGPT 在本房间的读写权限；Windows 下若工作区可写仍被策略拦截，可切换为「完全访问」。切换后下一轮自动新开会话生效。",
  groupProcessThinking: "推理过程",
  plusSectionAdd: "添加",
  plusSectionCommands: "指令",
  codegraphCmd: "图谱",
  codegraphMissingDesc: "未安装 CodeGraph，点击查看安装提示",
  codegraphSyncingCmd: "同步中…",
  codegraphDesc: "初始化或增量同步索引，自动处理 Git 忽略规则",
  codegraphBusyDesc: "正在同步 CodeGraph 索引…",
  codegraphDone: "CodeGraph 同步完成。",
  codegraphFailed: "CodeGraph 同步失败，请稍后重试。",
  geminiCompactCmd: "压缩",
  geminiCompactingCmd: "压缩中…",
  geminiCompactDescPrivate: "压缩以上对话内容",
  geminiCompactBusyPrivate: "正在压缩以上对话内容…",
  geminiCompactNoSessionPrivate: "暂无可压缩会话",
  geminiContextRow: "当前上下文",
  geminiCompactDone: "上下文已压缩：{before} → {after}",
  geminiCompactSuccess: "上下文已压缩",
  geminiCompactFailed: "压缩上下文失败，请稍后重试。"
};
var en = zhNative;
var translate = function(key, vars) {
  const s = zhNative[key] !== void 0 ? zhNative[key] : key;
  return formatMessage(s, vars);
};
function formatMessage(tpl, vars) {
  return String(tpl).replace(/\{(\w+)\}/g, function(m, k) {
    if (vars && vars[k] !== void 0 && vars[k] !== null) return String(vars[k]);
    return m;
  });
}
function setTranslate(fn) {
  translate = fn;
}

// src/client/session-hooks.js
var import_react = __toESM(require("react"), 1);

// gateway/usage.mjs
function codexUsageFields(raw, count) {
  const pick = (...keys) => {
    for (const key of keys) {
      if (raw[key] !== void 0 && raw[key] !== null) {
        const n = count(raw[key]);
        if (n !== null) return n;
      }
    }
    return null;
  };
  const input = pick("input_tokens", "inputTokens");
  const cached = pick("cached_input_tokens", "cachedInputTokens");
  const output = pick("output_tokens", "outputTokens");
  const reasoning = pick("reasoning_output_tokens", "reasoningOutputTokens");
  const cacheWrite = pick("cache_write_input_tokens", "cacheWriteInputTokens");
  return { input, cached, cacheWrite, output, reasoning };
}
function geminiUsageFields(raw) {
  const count = (v) => Number.isFinite(v) ? Math.max(0, v) : null;
  return {
    input_tokens: count(raw.input_tokens ?? raw.prompt_tokens ?? raw.inputTokens),
    cache_read_tokens: count(raw.cache_read_tokens ?? raw.cached_tokens ?? raw.cacheReadTokens),
    cache_write_tokens: count(raw.cache_write_tokens ?? raw.cacheWriteTokens),
    output_tokens: count(raw.output_tokens ?? raw.completion_tokens ?? raw.outputTokens),
    total_tokens: count(raw.total_tokens ?? raw.totalTokens)
  };
}

// src/client/format.js
function pad2(n) {
  return n < 10 ? "0" + n : String(n);
}
function asDate(value) {
  if (value === null || value === void 0 || value === "") return null;
  const d = typeof value === "number" ? new Date(value) : new Date(String(value));
  return isNaN(d.getTime()) ? null : d;
}
function startOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}
function fmtClock(value) {
  const d = asDate(value);
  if (!d) return "";
  return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
}
function fmtRowTime(value) {
  const d = asDate(value);
  if (!d) return "";
  const now = /* @__PURE__ */ new Date();
  const diff = Math.round((startOfDay(now) - startOfDay(d)) / 864e5);
  if (diff === 0) return fmtClock(d);
  if (diff === 1) return "昨天";
  if (d.getFullYear() === now.getFullYear()) return d.getMonth() + 1 + "月" + d.getDate() + "日";
  return d.getFullYear() + "/" + (d.getMonth() + 1) + "/" + d.getDate();
}
function fmtTime(value) {
  const d = asDate(value);
  if (!d) return "";
  const now = /* @__PURE__ */ new Date();
  const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  try {
    if (sameDay) return d.toLocaleTimeString(void 0, { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
    return d.toLocaleString(void 0, { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
  } catch (e) {
    return sameDay ? d.toTimeString().slice(0, 8) : d.toLocaleString();
  }
}
function dayKeyOf(value) {
  const d = asDate(value);
  if (!d) return "";
  return d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate();
}
function dayLabelOf(value, t) {
  const d = asDate(value);
  if (!d) return "";
  const now = /* @__PURE__ */ new Date();
  const diff = Math.round((startOfDay(now) - startOfDay(d)) / 864e5);
  if (diff === 0) return t("today");
  if (diff === 1) return t("yesterday");
  if (d.getFullYear() === now.getFullYear()) return d.getMonth() + 1 + "月" + d.getDate() + "日";
  return d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日";
}
function fmtSecs(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "";
  if (sec < 60) {
    const r = Math.round(sec * 10) / 10;
    return (r % 1 === 0 ? r.toFixed(0) : r.toFixed(1)) + "s";
  }
  const total = Math.round(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m + "m " + pad2(s) + "s";
}
function fmtDuration(ms) {
  if (!Number.isFinite(ms) || ms < 0) return "";
  return fmtSecs(ms / 1e3);
}
function fmtNumber(n) {
  if (!Number.isFinite(n)) return "0";
  try {
    return n.toLocaleString();
  } catch (e) {
    return String(n);
  }
}
function shortId(id, n) {
  const s = String(id || "");
  return s.length > n ? s.slice(0, n) : s;
}
function modelLabel(id) {
  const s = String(id || "");
  if (!s) return "";
  const m = /^(?:gemini-)?4-neon-(low|medium|high|xhigh)$/.exec(s);
  if (m) return "Gemini 4 Neon (" + m[1].charAt(0).toUpperCase() + m[1].slice(1) + ")";
  return s;
}
function modelDisplay(id) {
  const s = String(id || "");
  if (!s) return "";
  for (let i = 0; i < MODEL_OPTIONS.length; i++) {
    if (MODEL_OPTIONS[i].id === s) return MODEL_OPTIONS[i].label;
  }
  return modelLabel(s);
}
function baseName(p) {
  if (!p) return "";
  const parts = String(p).replace(/[\\/]+$/, "").split(/[\\/]/);
  return parts[parts.length - 1] || String(p);
}
function normalizePath(p) {
  return String(p || "").trim().replace(/\//g, "\\").replace(/\\+$/, "").toLowerCase();
}
function oneLine(s) {
  return String(s || "").replace(/\s+/g, " ").trim();
}
function excerptOf(value) {
  return String(value === null || value === void 0 ? "" : value).replace(/\s+/g, " ").trim().slice(0, 80);
}
function nonBlankClipboardText(value) {
  return typeof value === "string" && value.trim() ? value : "";
}
function employeeById(id) {
  if (id === "intranet") id = "ds_intranet";
  for (let i = 0; i < EMPLOYEES.length; i++) if (EMPLOYEES[i].id === id) return EMPLOYEES[i];
  return null;
}
function toolsElapsedSeconds(tools, turn, now) {
  let sum = 0;
  let any = false;
  for (let i = 0; i < tools.length; i++) {
    const d = tools[i] && tools[i].duration_seconds;
    if (Number.isFinite(d) && d >= 0) {
      sum += d;
      any = true;
    }
  }
  if (any) return sum;
  if (turn) {
    if (Number.isFinite(turn.duration_seconds) && turn.duration_seconds >= 0) return turn.duration_seconds;
    const a = asDate(turn.started_at);
    const b = turn.finished_at ? asDate(turn.finished_at) : turn.status === "running" ? new Date(now) : null;
    if (a && b) return Math.max(0, (b.getTime() - a.getTime()) / 1e3);
  }
  return null;
}
function totalTokensOf(usage) {
  if (!usage || typeof usage !== "object") return null;
  const {
    input_tokens: input,
    cache_read_tokens: cacheRead,
    cache_write_tokens: cacheWrite,
    output_tokens: output,
    total_tokens: reported
  } = geminiUsageFields(usage);
  if (input !== null || cacheRead !== null || cacheWrite !== null || output !== null) {
    const partsTotal = (input || 0) + (cacheRead || 0) + (cacheWrite || 0) + (output || 0);
    if (reported === null) return partsTotal;
    if ((cacheRead || 0) > 0 && reported <= (input || 0) + (output || 0)) return partsTotal;
    return reported;
  }
  return reported;
}

// src/client/session-status.js
function pendingKindOf(st) {
  const k = st && st.pendingInteraction && st.pendingInteraction.kind;
  return k === "approval" || k === "question" || k === "plan-review" ? k : "";
}
function dsCodeOfStatus(st) {
  const k = pendingKindOf(st);
  if (k === "approval") return { level: "warn", key: "dsApproval" };
  if (k === "question" || k === "plan-review") return { level: "warn", key: "dsAnswer" };
  if (st && st.running) return { level: "busy", key: "dsWorking" };
  return { level: "idle", key: "dsIdle" };
}
function aggregateDeepSeek(ids, statuses) {
  let running = false;
  let approval = false;
  let answer = false;
  if (statuses && typeof statuses.get === "function") {
    for (let i = 0; i < ids.length; i++) {
      const st = statuses.get(ids[i]);
      if (!st) continue;
      const k = pendingKindOf(st);
      if (k === "approval") approval = true;
      else if (k === "question" || k === "plan-review") answer = true;
      if (st.running) running = true;
    }
  }
  if (approval) return { level: "warn", key: "dsApproval" };
  if (answer) return { level: "warn", key: "dsAnswer" };
  if (running) return { level: "busy", key: "dsWorking" };
  return { level: "idle", key: "dsIdle" };
}
function aggregateGemini(data, activeTurn, summaryRunning) {
  const s = data && data.status ? data.status : null;
  const ownRunning = !!(s && (s.state === "thinking" || s.state === "tool"));
  const busy = ownRunning || !!activeTurn || !!summaryRunning;
  if (busy) {
    if (s && s.state === "tool") return { level: "busy", key: "gsTool" };
    if (s && s.state === "thinking") return { level: "busy", key: "gsThinking" };
    return { level: "busy", key: "gsBusy" };
  }
  if (s && s.state === "failed") return { level: "error", key: "gsFailed" };
  return { level: "idle", key: "gsIdle" };
}
function isRunningTurn(turn) {
  return !!(turn && turn.status === "running");
}
function isSnapshotBusy(data) {
  if (!data) return false;
  if (data.active_turn && data.active_turn.status === "running") return true;
  if (data.status && (data.status.state === "thinking" || data.status.state === "tool")) return true;
  if (Array.isArray(data.turns)) {
    for (let i = 0; i < data.turns.length; i++) if (isRunningTurn(data.turns[i])) return true;
  }
  const meta = data.current_turn && data.current_turn.meta ? data.current_turn.meta : null;
  if (meta && meta.status === "running") return true;
  if (Array.isArray(data.jobs)) {
    for (let i = 0; i < data.jobs.length; i++) if (data.jobs[i] && data.jobs[i].status === "running") return true;
  }
  return false;
}
function codexTabStatus(quotaJson, snapshot) {
  const q = quotaJson && typeof quotaJson === "object" ? quotaJson : null;
  const quota = q && q.quota && typeof q.quota === "object" ? q.quota : null;
  const s = snapshot && typeof snapshot === "object" ? snapshot : null;
  if (q && q.ok === true) {
    if (q.available === true) return { level: "ok", key: "codexStatusOk" };
    if (quota && quota.ok === true) {
      if (quota.code === "cli-not-logged-in") return { level: "warn", key: "codexStatusLoggedOut" };
      return { level: "warn", key: "codexStatusNoQuota" };
    }
  }
  if (s) {
    if (s.codex_available === true) return { level: "ok", key: "codexStatusOk" };
    if (s.codex_logged_in === true && s.codex_available === false) return { level: "warn", key: "codexStatusNoQuota" };
  }
  return { level: "idle", key: "codexStatusUnknown" };
}

// src/client/session-hooks.js
var useState = import_react.default.useState;
var useEffect = import_react.default.useEffect;
function useLocaleRevision(locale) {
  const pair = useState(0);
  const setRev = pair[1];
  useEffect(function() {
    if (!locale || typeof locale.subscribe !== "function") return void 0;
    return locale.subscribe(function() {
      setRev(function(v) {
        return v + 1;
      });
    });
  }, [locale]);
}
function selectSelf(snapshot) {
  return snapshot;
}
function useStd(props, name, selector, fallback) {
  const fn = props ? props[name] : null;
  if (typeof fn === "function") return fn(selector);
  return fallback;
}
function useNow(active) {
  const pair = useState(function() {
    return Date.now();
  });
  const now = pair[0];
  const setNow = pair[1];
  useEffect(function() {
    if (!active) return void 0;
    setNow(Date.now());
    const timer = setInterval(function() {
      setNow(Date.now());
    }, 1e3);
    return function() {
      clearInterval(timer);
    };
  }, [active]);
  return now;
}
var knownBindings = /* @__PURE__ */ new Map();
var knownBindingListeners = /* @__PURE__ */ new Set();
var knownBindingsVersion = 0;
var summaryActiveAt = 0;
function bindingSummaryIsFresh(now) {
  const at = now === void 0 ? Date.now() : now;
  return summaryActiveAt > 0 && at - summaryActiveAt < SUMMARY_FRESH_MS;
}
function resetBindingSummaryClock() {
  summaryActiveAt = 0;
}
function notifyKnownBindings() {
  knownBindingsVersion += 1;
  knownBindingListeners.forEach(function(fn) {
    try {
      fn();
    } catch (e) {
    }
  });
}
function normalizeBindingInfo(info) {
  const src = info || {};
  const rawCtx = src.context_tokens !== void 0 ? src.context_tokens : src.contextTokens;
  const ctx = rawCtx !== void 0 && rawCtx !== null ? Number(rawCtx) : null;
  const compactedAt = typeof src.compacted_at === "string" ? src.compacted_at : typeof src.compactedAt === "string" ? src.compactedAt : "";
  return {
    bound: src.bound === true,
    excerpt: excerptOf(src.excerpt),
    running: src.running === true,
    activeTurnId: typeof src.activeTurnId === "string" && src.activeTurnId ? src.activeTurnId : null,
    updatedAt: typeof src.updatedAt === "string" ? src.updatedAt : "",
    model: typeof src.model === "string" ? src.model : "",
    conversationId: typeof src.conversationId === "string" ? src.conversationId : "",
    contextTokens: ctx !== null && Number.isFinite(ctx) ? ctx : null,
    compactedAt,
    compacting: src.compacting === true
  };
}
function sameBindingInfo(a, b) {
  if (!a || !b) return false;
  return a.bound === b.bound && a.excerpt === b.excerpt && a.running === b.running && a.activeTurnId === b.activeTurnId && a.updatedAt === b.updatedAt && a.model === b.model && a.conversationId === b.conversationId && a.contextTokens === b.contextTokens && a.compactedAt === b.compactedAt && a.compacting === b.compacting;
}
function deriveKnownBinding(data) {
  const b = data && data.binding ? data.binding : null;
  const turns = data && Array.isArray(data.turns) ? data.turns : [];
  const last = turns.length ? turns[turns.length - 1] : null;
  let excerpt = "";
  if (last) {
    const src = typeof last.response === "string" && last.response.trim() ? last.response : typeof last.user_text === "string" ? last.user_text : "";
    excerpt = excerptOf(src);
  }
  const bound = turns.length > 0 || !!(b && (b.conversation_id || Array.isArray(b.turn_ids) && b.turn_ids.length > 0));
  const sessionId = data && data.session && typeof data.session.id === "string" ? data.session.id : "";
  const at = data && data.active_turn && data.active_turn.status === "running" ? data.active_turn : null;
  const atMatch = !!(at && sessionId && at.dsh_session_id === sessionId);
  let runningTurn = null;
  for (let i = 0; i < turns.length; i++) if (isRunningTurn(turns[i])) {
    runningTurn = turns[i];
    break;
  }
  const running = atMatch || !!runningTurn;
  const activeTurnId = atMatch && at.turn_id ? String(at.turn_id) : runningTurn && runningTurn.turn_id ? String(runningTurn.turn_id) : null;
  return {
    bound,
    excerpt,
    running,
    activeTurnId,
    updatedAt: b && typeof b.updated_at === "string" ? b.updated_at : "",
    model: b && typeof b.model === "string" && b.model || (last && typeof last.model === "string" ? last.model : ""),
    conversationId: b && typeof b.conversation_id === "string" ? b.conversation_id : "",
    contextTokens: b && b.context_tokens !== void 0 && b.context_tokens !== null && Number.isFinite(Number(b.context_tokens)) ? Number(b.context_tokens) : null,
    compactedAt: b && typeof b.compacted_at === "string" ? b.compacted_at : "",
    compacting: data && data.compacting === true
  };
}
function rememberBinding(sessionId, info) {
  if (!sessionId) return;
  if (bindingSummaryIsFresh()) return;
  const next = normalizeBindingInfo(info);
  const prev = knownBindings.get(sessionId);
  if (!next.bound) {
    if (prev) {
      knownBindings.delete(sessionId);
      notifyKnownBindings();
    }
    return;
  }
  if (prev) {
    if (!next.updatedAt && prev.updatedAt) next.updatedAt = prev.updatedAt;
    if (!next.model && prev.model) next.model = prev.model;
    if (!next.conversationId && prev.conversationId) next.conversationId = prev.conversationId;
    if (next.contextTokens === null && prev.contextTokens !== null) next.contextTokens = prev.contextTokens;
    if (!next.compactedAt && prev.compactedAt) next.compactedAt = prev.compactedAt;
  }
  if (prev && sameBindingInfo(prev, next)) return;
  knownBindings.set(sessionId, next);
  notifyKnownBindings();
}
function applyBindingsSummary(json) {
  if (!json || json.ok !== true || !json.bindings || typeof json.bindings !== "object" || Array.isArray(json.bindings)) return false;
  const next = /* @__PURE__ */ new Map();
  const keys = Object.keys(json.bindings);
  for (let i = 0; i < keys.length; i++) {
    const sid = keys[i];
    const b = json.bindings[sid];
    if (!sid || !b || b.bound !== true) continue;
    next.set(sid, normalizeBindingInfo({
      bound: true,
      excerpt: typeof b.excerpt === "string" ? b.excerpt : "",
      running: b.running === true,
      activeTurnId: typeof b.active_turn_id === "string" ? b.active_turn_id : null,
      updatedAt: typeof b.updated_at === "string" ? b.updated_at : "",
      model: typeof b.model === "string" ? b.model : "",
      conversationId: typeof b.conversation_id === "string" ? b.conversation_id : "",
      context_tokens: b.context_tokens,
      compacted_at: typeof b.compacted_at === "string" ? b.compacted_at : "",
      compacting: b.compacting === true
    }));
  }
  let changed = next.size !== knownBindings.size;
  if (!changed) {
    next.forEach(function(value, key) {
      if (!sameBindingInfo(knownBindings.get(key), value)) changed = true;
    });
  }
  summaryActiveAt = Date.now();
  if (changed) {
    knownBindings.clear();
    next.forEach(function(value, key) {
      knownBindings.set(key, value);
    });
    notifyKnownBindings();
  }
  return true;
}
function anyKnownRunning() {
  let busy = false;
  knownBindings.forEach(function(info) {
    if (info && info.bound && (info.running || info.activeTurnId)) busy = true;
  });
  return busy;
}
function useKnownBindings() {
  const pair = useState(0);
  const bump = pair[1];
  useEffect(function() {
    const fn = function() {
      bump(function(v) {
        return v + 1;
      });
    };
    knownBindingListeners.add(fn);
    return function() {
      knownBindingListeners.delete(fn);
    };
  }, []);
  return knownBindings;
}
function useBindingsSummary(active, refreshKey) {
  useEffect(function() {
    if (!active) return void 0;
    let disposed = false;
    let timer = null;
    let controller = null;
    let inFlight = false;
    const isHidden = function() {
      return typeof document !== "undefined" && document.visibilityState === "hidden";
    };
    const clearTimer = function() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };
    const schedule = function() {
      if (disposed) return;
      clearTimer();
      timer = setTimeout(tick, SUMMARY_POLL_MS);
    };
    const tick = function() {
      if (disposed || inFlight || isHidden()) return;
      clearTimer();
      inFlight = true;
      controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      const init = { credentials: "same-origin", cache: "no-store", headers: { accept: "application/json" } };
      if (controller) init.signal = controller.signal;
      fetch(BINDINGS_SUMMARY_URL, init).then(function(res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      }).then(function(json) {
        if (disposed) return;
        inFlight = false;
        if (json && json.ok === true) {
          let applied = false;
          try {
            applied = applyBindingsSummary(json);
          } catch (e) {
            applied = false;
          }
          if (!applied) resetBindingSummaryClock();
        } else resetBindingSummaryClock();
        schedule();
      }).catch(function(e) {
        if (disposed) return;
        inFlight = false;
        if (e && e.name === "AbortError") return;
        resetBindingSummaryClock();
        schedule();
      });
    };
    const onVisibility = function() {
      if (disposed) return;
      if (isHidden()) {
        clearTimer();
        return;
      }
      resetBindingSummaryClock();
      tick();
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    tick();
    return function() {
      disposed = true;
      clearTimer();
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
      if (controller) {
        try {
          controller.abort();
        } catch (e) {
        }
      }
    };
  }, [active, refreshKey]);
}
function snapshotUrl(sessionId, legacy, turnId) {
  if (legacy || !sessionId) {
    return "/agy-panel/api/snapshot" + (turnId ? "?turn_id=" + encodeURIComponent(turnId) : "");
  }
  return "/agy-panel/api/snapshot?dsh_session_id=" + encodeURIComponent(sessionId);
}
function useSessionSnapshot(dshSessionId, active, options) {
  const opts = options || {};
  const legacy = !!opts.legacy;
  const turnId = opts.turnId ? String(opts.turnId) : "";
  const fast = !!opts.fast;
  const sessionKey = String(dshSessionId || "");
  const key = sessionKey + (legacy ? "|legacy|" + turnId : "");
  const stPair = useState(function() {
    return { id: key, data: null, error: null, loading: true };
  });
  const st = stPair[0];
  const setSt = stPair[1];
  const noncePair = useState(0);
  const nonce = noncePair[0];
  const setNonce = noncePair[1];
  useEffect(function() {
    setSt(function(prev) {
      if (prev.id === key) return prev;
      return { id: key, data: null, error: null, loading: true };
    });
  }, [key]);
  useEffect(function() {
    if (!active) return void 0;
    let disposed = false;
    let timer = null;
    let controller = null;
    let inFlight = false;
    let lastData = null;
    const url = snapshotUrl(dshSessionId, legacy, turnId);
    const isHidden = function() {
      return typeof document !== "undefined" && document.visibilityState === "hidden";
    };
    const clearTimer = function() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };
    const schedule = function() {
      if (disposed) return;
      clearTimer();
      const ms = fast || isSnapshotBusy(lastData) ? POLL_RUNNING_MS : POLL_IDLE_MS;
      timer = setTimeout(tick, ms);
    };
    const tick = function() {
      if (disposed || inFlight || isHidden()) return;
      clearTimer();
      inFlight = true;
      controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      const init = { credentials: "same-origin", cache: "no-store", headers: { accept: "application/json" } };
      if (controller) init.signal = controller.signal;
      fetch(url, init).then(function(res) {
        return res.json().catch(function() {
          return null;
        }).then(function(json) {
          if (!res.ok) {
            const msg = json && (json.message || json.error);
            throw new Error(msg ? String(msg) : "HTTP " + res.status);
          }
          if (!json || json.ok === false) {
            const msg = json && (json.message || json.error);
            throw new Error(msg ? String(msg) : "bad snapshot");
          }
          return json;
        });
      }).then(function(json) {
        if (disposed) return;
        inFlight = false;
        lastData = json;
        setSt({ id: key, data: json, error: null, loading: false });
        try {
          if (json && json.session && typeof json.session.id === "string" && json.session.id) {
            rememberBinding(json.session.id, deriveKnownBinding(json));
          }
        } catch (e) {
        }
        schedule();
      }).catch(function(e) {
        if (disposed) return;
        inFlight = false;
        if (e && e.name === "AbortError") return;
        const msg = String(e && e.message || e || "读取失败").slice(0, 240);
        setSt(function(prev) {
          return { id: key, data: prev.id === key ? prev.data : null, error: msg || "读取失败", loading: false };
        });
        schedule();
      });
    };
    const onVisibility = function() {
      if (disposed) return;
      if (isHidden()) {
        clearTimer();
        return;
      }
      tick();
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    tick();
    return function() {
      disposed = true;
      clearTimer();
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
      if (controller) {
        try {
          controller.abort();
        } catch (e) {
        }
      }
    };
  }, [key, nonce, active, fast]);
  const current = st.id === key ? st : { id: key, data: null, error: null, loading: true };
  return {
    data: current.data,
    error: current.error,
    loading: !!current.loading && !current.data,
    reload: function() {
      setNonce(function(n) {
        return n + 1;
      });
    }
  };
}

// src/client/api.js
function postJsonRemote(url, body) {
  const init = {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers: { "content-type": "application/json", accept: "application/json", "x-dsh-employee-center": "1" },
    body: JSON.stringify(body || {})
  };
  return requestRemoteJson(url, init, "remote api error");
}
function requestRemoteJson(url, init, errorLabel) {
  return fetch(url, init).then(function(res) {
    return res.json().catch(function() {
      return null;
    }).then(function(json) {
      if (!res.ok || !json || json.ok !== true) {
        const err = new Error(errorLabel);
        err.name = "RemoteApiError";
        err.status = res.status;
        let message = "";
        if (json) {
          if (typeof json.message === "string" && json.message) message = json.message;
          else if (typeof json.error === "string" && json.error) message = json.error;
        }
        err.serverMessage = message ? message.slice(0, 300) : "";
        err.code = json && typeof json.code === "string" && json.code ? json.code : json && typeof json.error === "string" ? json.error : "";
        throw err;
      }
      return json;
    });
  }).catch(function(e) {
    if (e && (e.name === "RemoteApiError" || e.name === "AbortError")) throw e;
    const err = new Error("network");
    err.name = "RemoteNetworkError";
    err.serverMessage = "";
    throw err;
  });
}
function remoteErrorText(t, err, fallbackKey) {
  if (err && typeof err.serverMessage === "string" && err.serverMessage) return err.serverMessage.slice(0, 300);
  return t(fallbackKey);
}
function remoteErrorNeedsRefresh(err) {
  if (!err) return false;
  if (err.name === "RemoteNetworkError") return true;
  if (err.status === 0 || err.status === 502 || err.status === 503 || err.status === 504) return true;
  const code = typeof err.code === "string" ? err.code.toUpperCase() : "";
  return code === "REMOTE_UNAVAILABLE" || code === "NOT_CONFIGURED" || code === "OFFLINE" || code === "REMOTE_OFFLINE";
}
function getJsonSameOrigin(url, signal) {
  const init = { credentials: "same-origin", cache: "no-store", headers: { accept: "application/json" } };
  if (signal) init.signal = signal;
  return requestRemoteJson(url, init, "group api error");
}
var ERROR_TEXT_KEYS = {
  MESSAGE_TOO_LONG: "errTooLong",
  SESSION_UNAVAILABLE: "errUnavailable",
  RELAY_BUSY: "errRelayBusy",
  RELAY_UNAVAILABLE: "errRelayUnavailable",
  EMPTY_MESSAGE: "errEmpty",
  NO_ACTIVE_TURN: "errNoActive",
  NOT_OWNER: "errNotOwner"
};
function makeApiError(json, status) {
  const code = json && typeof json.code === "string" ? json.code : "";
  const msg = json && typeof json.message === "string" ? json.message.slice(0, 300) : "";
  const err = new Error(msg || code || "HTTP " + status);
  err.name = "ApiError";
  err.code = code;
  err.serverMessage = msg;
  return err;
}
function friendlyError(t, err, fallbackKey) {
  if (err && err.code && ERROR_TEXT_KEYS[err.code]) return t(ERROR_TEXT_KEYS[err.code]);
  return remoteErrorText(t, err, fallbackKey);
}
function postJson(url, body) {
  return fetch(url, {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers: { "content-type": "application/json", accept: "application/json", "x-dsh-employee-center": "1" },
    body: JSON.stringify(body)
  }).then(function(res) {
    return res.json().catch(function() {
      return null;
    }).then(function(json) {
      if (!res.ok || !json || json.ok === false) throw makeApiError(json, res.status);
      return json;
    });
  });
}
function copyText(text) {
  if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    return navigator.clipboard.writeText(text);
  }
  return Promise.reject(new Error("clipboard unavailable"));
}

// gateway/route-policy.mjs
function providerDefaultChannel(provider) {
  if (provider === "deepseek") return "local";
  if (provider === "gemini") return "agy";
  if (provider === "codex") return "codex";
  return "local";
}
var CHANNEL_CATALOG = Object.freeze({
  local: Object.freeze({ id: "local", label: "API", desc: "本机 DSH（API 渠道）" }),
  intranet: Object.freeze({ id: "intranet", label: "API · 内网", desc: "内网中继（API 渠道）" }),
  agy: Object.freeze({ id: "agy", label: "Antigravity", desc: "Antigravity 渠道" }),
  codex: Object.freeze({ id: "codex", label: "Codex", desc: "Codex 渠道" }),
  api: Object.freeze({ id: "api", label: "API", desc: "API 渠道" })
});
var MEMBER_DEFAULT_NAMES = Object.freeze({
  deepseek: "DeepSeek",
  gemini: "Gemini",
  codex: "ChatGPT",
  ds_intranet: "出差 DS"
});
var MEMBER_ROUTE_LEGEND = Object.entries(MEMBER_DEFAULT_NAMES).map(([id, name]) => id + "=" + name).join("、");
function memberDefaultChannel(id, provider = id) {
  return id === "ds_intranet" ? "intranet" : providerDefaultChannel(provider);
}
function channelDisplayName(channel, memberId = "") {
  const code = typeof channel === "string" ? channel.trim().toLowerCase() : "";
  return CHANNEL_CATALOG[code]?.label || CHANNEL_CATALOG[memberDefaultChannel(memberId)].label;
}
function memberDefaultDisplayName(id) {
  return Object.hasOwn(MEMBER_DEFAULT_NAMES, id) ? MEMBER_DEFAULT_NAMES[id] : String(id || "").trim();
}
function memberCanonicalName(member) {
  const name = member?.displayName;
  return typeof name === "string" && name.trim() || memberDefaultDisplayName(
    typeof member === "string" ? member : member?.memberId || member?.id
  );
}
function providerAllowedChannels(provider) {
  if (provider === "deepseek") return ["local", "intranet"];
  if (provider === "gemini") return ["agy"];
  if (provider === "codex") return ["codex"];
  return [];
}
function isPlainObject(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}
function escapeRe(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
var PROVIDER_MENTION_ALIASES = Object.freeze({
  codex: ["gpt", "codex", "ChatGPT"]
});
function memberMentionAliases(m) {
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  const push = (alias) => {
    if (typeof alias !== "string") return;
    const s = alias.trim();
    if (!s) return;
    const key = s.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push(s);
  };
  if (!m) return out;
  push(m.id);
  push(m.displayName);
  const extra = m.id === "ds_intranet" ? ["出差DS", "出差 DS", "内网DS", "内网 DS", "内网", "出差大肥鱼"] : PROVIDER_MENTION_ALIASES[m.provider];
  if (Array.isArray(extra)) for (const alias of extra) push(alias);
  return out;
}
function matchesExplicitLeadMention(textStr, aliases) {
  if (!textStr || !Array.isArray(aliases) || aliases.length === 0) return false;
  const alts = aliases.map(escapeRe).join("|");
  if (new RegExp(`^\\s*(?:${alts})\\s*[,，:：]`, "i").test(textStr)) return true;
  if (new RegExp(`^\\s*(?:请|麻烦)?\\s*让\\s*(?:${alts})(?=$|[\\s,，:：]|[^A-Za-z0-9_-])`, "i").test(textStr)) return true;
  return false;
}
function findKeywordHits(textLower, keywords) {
  const hits = [];
  if (!Array.isArray(keywords)) return hits;
  for (const kw of keywords) {
    if (typeof kw !== "string") continue;
    const k = kw.trim();
    if (!k) continue;
    if (textLower.includes(k.toLowerCase())) hits.push(k);
  }
  return hits;
}
function resolveRoute(group, text, override = null) {
  const members = Array.isArray(group?.members) ? group.members.filter(Boolean) : [];
  const enabled = members.filter((m) => m && m.enabled !== false);
  const byId = new Map(members.map((m) => [m.id, m]));
  const enabledById = new Map(enabled.map((m) => [m.id, m]));
  const textStr = String(text ?? "");
  const buildChannels = (calledIds) => {
    const channels = {};
    for (const id of calledIds) {
      const m = enabledById.get(id);
      if (!m) continue;
      channels[id] = id === "ds_intranet" ? "intranet" : m.provider === "deepseek" ? "local" : m.defaultChannel || providerDefaultChannel(m.provider);
    }
    return channels;
  };
  if (override && isPlainObject(override)) {
    let overrideEffort = null;
    if (override.effort !== void 0 && override.effort !== null && override.effort !== "") {
      if (typeof override.effort !== "string") {
        return {
          callMode: "mention",
          called: [],
          channels: {},
          intranetNeeded: false,
          routeReason: [],
          keywords: {},
          error: "INVALID_OVERRIDE"
        };
      }
      const eff = override.effort.trim().toLowerCase();
      if (!["normal", "low", "medium", "high"].includes(eff)) {
        return {
          callMode: "mention",
          called: [],
          channels: {},
          intranetNeeded: false,
          routeReason: [],
          keywords: {},
          error: "INVALID_OVERRIDE"
        };
      }
      overrideEffort = eff;
    }
    const reqMembers = Array.isArray(override.members) ? override.members : null;
    if (!reqMembers || reqMembers.length === 0) {
      return {
        callMode: "mention",
        called: [],
        channels: {},
        intranetNeeded: false,
        routeReason: [],
        keywords: {},
        error: "INVALID_OVERRIDE"
      };
    }
    const unique = [];
    for (let id of reqMembers) {
      if (id === "deepseek" && override.deepseekChannel === "intranet") id = "ds_intranet";
      if (typeof id !== "string" || !enabledById.has(id)) {
        return {
          callMode: "mention",
          called: [],
          channels: {},
          intranetNeeded: false,
          routeReason: [],
          keywords: {},
          error: "INVALID_OVERRIDE"
        };
      }
      if (!unique.includes(id)) unique.push(id);
    }
    if (override.deepseekChannel !== void 0) {
      if (override.deepseekChannel !== "local" && override.deepseekChannel !== "intranet") {
        return {
          callMode: "mention",
          called: [],
          channels: {},
          intranetNeeded: false,
          routeReason: [],
          keywords: {},
          error: "INVALID_OVERRIDE"
        };
      }
    }
    const channels = buildChannels(unique);
    const intranetNeeded2 = unique.includes("ds_intranet");
    return {
      callMode: intranetNeeded2 && unique.length === 1 ? "channel" : "mention",
      called: unique,
      channels,
      intranetNeeded: intranetNeeded2,
      routeReason: ["用户手动指定本轮成员"],
      keywords: {},
      ...overrideEffort ? { explicitEffort: overrideEffort } : {}
    };
  }
  if (enabled.length === 0) {
    return {
      callMode: "fallback",
      called: [],
      channels: {},
      intranetNeeded: false,
      routeReason: [],
      keywords: {},
      error: "NO_AVAILABLE_MEMBER"
    };
  }
  const hasAllMention = /(?:^|[\s,，。；;、])@(?:all|全员)(?=$|[\s,，。；;、:!！?？])/i.test(textStr);
  const hasIntranetMention = /(?:^|[\s,，。；;、])@(?:出差\s*ds|内网\s*ds|内网)(?=$|[\s,，。；;、:!！?？]|[^\x00-\x7f])/i.test(textStr) || /@(?:出差\s*DS|内网\s*DS)/i.test(textStr);
  const mentionedEnabled = [];
  const ignoredMentions = [];
  const atMentioned = [];
  const leadMentioned = [];
  for (const m of members) {
    const aliases = memberMentionAliases(m);
    const atHit = aliases.some((alias) => {
      const re = new RegExp(`@${escapeRe(alias)}(?=$|[\\s,，。；;、:!！?？]|[^A-Za-z0-9_-])`, "i");
      return re.test(textStr);
    });
    const leadHit = m.id !== "ds_intranet" && !atHit && matchesExplicitLeadMention(textStr, aliases);
    if (atHit || leadHit) {
      if (m.enabled !== false) {
        if (!mentionedEnabled.includes(m.id)) mentionedEnabled.push(m.id);
        if (atHit && !atMentioned.includes(m.id)) atMentioned.push(m.id);
        if (leadHit && !leadMentioned.includes(m.id)) leadMentioned.push(m.id);
      } else {
        ignoredMentions.push(memberCanonicalName(m));
      }
    }
  }
  const routeReason = [];
  const keywordsMap = {};
  if (hasAllMention) {
    const called2 = enabled.map((m) => m.id);
    const intranetNeeded2 = called2.includes("ds_intranet");
    const channels = buildChannels(called2);
    routeReason.push("显式 @all / @全员");
    if (intranetNeeded2) routeReason.push("全员包含出差 DS");
    return { callMode: "all", called: called2, channels, intranetNeeded: intranetNeeded2, routeReason, keywords: keywordsMap, ignoredMentions };
  }
  if (mentionedEnabled.length > 0 || hasIntranetMention || ignoredMentions.length > 0) {
    const called2 = mentionedEnabled.slice();
    let intranetNeeded2 = called2.includes("ds_intranet");
    if (hasIntranetMention) {
      if (enabledById.has("ds_intranet")) {
        if (!intranetNeeded2) called2.unshift("ds_intranet");
        intranetNeeded2 = true;
        routeReason.push("显式 @出差DS / @内网，使用 DeepSeek 内网通道");
      } else {
        ignoredMentions.push("DeepSeek(内网)");
      }
    }
    if (mentionedEnabled.length > 0) {
      if (atMentioned.length > 0) {
        routeReason.push(`显式 @ ${atMentioned.map((id) => byId.get(id)?.displayName || id).join("、")}`);
      }
      if (leadMentioned.length > 0) {
        routeReason.push(`显式点名 ${leadMentioned.map((id) => byId.get(id)?.displayName || id).join("、")}`);
      }
    }
    if (called2.length === 0) {
      return {
        callMode: "mention",
        called: [],
        channels: {},
        intranetNeeded: false,
        routeReason,
        keywords: keywordsMap,
        ignoredMentions,
        error: "NO_AVAILABLE_MEMBER"
      };
    }
    const callMode = intranetNeeded2 && called2.length === 1 ? "channel" : "mention";
    const channels = buildChannels(called2);
    return { callMode, called: called2, channels, intranetNeeded: intranetNeeded2, routeReason, keywords: keywordsMap, ignoredMentions };
  }
  const called = enabled.filter((m) => m.id !== "ds_intranet").map((m) => m.id);
  const finalCalled = called.length > 0 ? called : enabled.map((m) => m.id);
  const intranetNeeded = finalCalled.includes("ds_intranet");
  routeReason.push("未指定成员，全员参与");
  return {
    callMode: "all_unmentioned",
    called: finalCalled,
    channels: buildChannels(finalCalled),
    intranetNeeded,
    routeReason,
    keywords: keywordsMap
  };
}

// src/client/group-helpers.js
function groupMentionSegments(text, members) {
  const s = text === null || text === void 0 ? "" : String(text);
  if (!s) return [];
  const aliases = [];
  const seen = {};
  const addAlias = function(value) {
    const a = String(value === null || value === void 0 ? "" : value).trim();
    const k = a.toLowerCase();
    if (!a || seen[k]) return;
    seen[k] = true;
    aliases.push(a);
  };
  addAlias("gpt");
  addAlias("codex");
  addAlias("ChatGPT");
  (Array.isArray(members) ? members : []).forEach(function(m2) {
    memberMentionAliases(m2).forEach(addAlias);
  });
  aliases.sort(function(a, b) {
    return b.length - a.length;
  });
  if (!aliases.length) return [{ type: "text", text: s }];
  const re = new RegExp("@(?:" + aliases.map(escapeRe).join("|") + ")(?=$|[\\s,，。；;、:!！?？]|[^A-Za-z0-9_-])", "gi");
  const out = [];
  let last = 0;
  let m;
  while (m = re.exec(s)) {
    if (m.index > last) out.push({ type: "text", text: s.slice(last, m.index) });
    out.push({ type: "mention", text: m[0] });
    last = m.index + m[0].length;
    if (re.lastIndex === m.index) re.lastIndex += 1;
  }
  if (last < s.length) out.push({ type: "text", text: s.slice(last) });
  return out.length ? out : [{ type: "text", text: s }];
}
function groupPreviewRoute(group, text, override) {
  return resolveRoute(group, text, override);
}
function groupStatusKey(status) {
  switch (status) {
    case "queued":
      return "groupStatusQueued";
    case "running":
      return "groupStatusRunning";
    case "pending_approval":
      return "groupStatusPendingApproval";
    case "needs_user":
      return "groupStatusNeedsUser";
    case "failed":
      return "groupStatusFailed";
    case "timeout":
      return "groupStatusTimeout";
    case "cancelled":
      return "groupStatusCancelled";
    case "done":
      return "groupStatusDone";
    case "partial":
      return "groupStatusPartial";
    case "waiting_handoff":
      return "groupStatusWaitingHandoff";
    case "needs_handoff":
      return "groupStatusNeedsHandoff";
    case "skipped":
      return "groupStatusSkipped";
    default:
      return "groupStatusUnknown";
  }
}
function groupRouteErrorKey(code) {
  if (code === "NO_AVAILABLE_MEMBER") return "groupRouteNoAvailable";
  if (code === "NO_DEFAULT_MEMBER") return "groupRouteNoDefault";
  if (code === "INVALID_OVERRIDE") return "groupRouteInvalidOverride";
  return "groupRouteErrorUnknown";
}
function groupModelMembers(group) {
  const list = group && Array.isArray(group.members) ? group.members : [];
  return list.filter(function(m) {
    return m && GROUP_ACTIVE_MODEL_PROVIDERS.indexOf(m.provider) !== -1;
  });
}
function groupMemberAvatarKind(member) {
  if (member?.id === "ds_intranet") return "intranet";
  if (member && (member.provider === "gemini" || member.id === "gemini")) return "gemini";
  if (member && (member.provider === "codex" || member.id === "codex")) return "codex";
  if (member && (member.provider === "deepseek" || member.id === "deepseek")) return "deepseek";
  return "deepseek";
}
function groupMemberDmEmployee(member, meta) {
  if (member?.channel === "intranet" || member?.memberId === "ds_intranet" || meta?.id === "ds_intranet") return "ds_intranet";
  if (meta && meta.provider === "gemini" || member && member.memberId === "gemini") return "gemini";
  if (meta && meta.provider === "codex" || member && (member.memberId === "codex" || member.channel === "codex")) return "codex";
  return "deepseek";
}
function parseGroupSyncPrompt(rawText) {
  const text = typeof rawText === "string" ? rawText : "";
  if (!text) return null;
  if (text.indexOf("[群聊整合]") === 0) {
    const lines = text.split(/\r?\n/);
    const memberCount = lines.slice(1).filter(function(l) {
      return l.trim().indexOf("- ") === 0;
    }).length;
    return { kind: "synthesis", hasConfig: false, hasMemory: false, deltaCount: memberCount, header: text, body: "" };
  }
  if (text.indexOf("[群聊设定") !== 0 && text.indexOf("[共享记忆]") !== 0 && text.indexOf("[群聊同步]") !== 0) {
    return null;
  }
  const blocks = text.split(/\r?\n\r?\n/);
  const headerBlocks = [];
  let hasConfig = false;
  let hasMemory = false;
  let deltaCount = 0;
  let idx = 0;
  while (idx < blocks.length) {
    const b = blocks[idx];
    if (b.indexOf("[群聊设定") === 0) {
      hasConfig = true;
      headerBlocks.push(b);
      idx += 1;
    } else if (b.indexOf("[共享记忆]") === 0) {
      hasMemory = true;
      headerBlocks.push(b);
      idx += 1;
    } else if (b.indexOf("[群聊同步]") === 0) {
      deltaCount += b.split(/\r?\n/).slice(1).filter(function(l) {
        return l.trim().indexOf("- ") === 0;
      }).length;
      headerBlocks.push(b);
      idx += 1;
    } else {
      break;
    }
  }
  if (!headerBlocks.length) return null;
  return {
    kind: "group",
    hasConfig,
    hasMemory,
    deltaCount,
    header: headerBlocks.join("\n\n"),
    body: blocks.slice(idx).join("\n\n")
  };
}
function groupProviderAllowedChannels(provider) {
  const allowed = providerAllowedChannels(provider);
  return allowed.length ? allowed : ["local"];
}
function groupProviderLabel(provider) {
  if (provider === "deepseek") return "DeepSeek";
  if (provider === "gemini") return "Gemini";
  if (provider === "codex") return "ChatGPT";
  return String(provider || "");
}
function isGroupSynthesisRoleName(name) {
  return typeof name === "string" && /·整合$/.test(name);
}
function groupSynthesisExecutorOf(synth) {
  if (synth && synth.executor === "gemini") return "gemini";
  if (synth && synth.executor === "codex") return "codex";
  return "deepseek";
}
function groupNormalizeEffortChoice(value) {
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase();
  return v === "normal" || v === "high" ? v : null;
}
function groupActiveRunsOf(group) {
  if (!group || typeof group !== "object") return [];
  if (Array.isArray(group.activeRuns) && group.activeRuns.length) {
    return group.activeRuns.filter(function(r) {
      return r && r.id;
    });
  }
  if (group.activeRun && group.activeRun.id) return [group.activeRun];
  return [];
}
function groupActiveBusyMembers(activeRuns) {
  const busy = /* @__PURE__ */ new Set();
  (Array.isArray(activeRuns) ? activeRuns : []).forEach(function(r) {
    if (!r) return;
    const members = Array.isArray(r.members) ? r.members : [];
    members.forEach(function(m) {
      if (!m || !m.memberId) return;
      const st = m.status || "";
      if (st === "running" || st === "queued" || st === "needs_user" || st === "waiting_handoff") busy.add(m.memberId);
    });
  });
  return busy;
}
function groupSynthesisRoleName(provider) {
  return (provider === "gemini" ? "Gemini" : provider === "codex" ? "ChatGPT" : "DeepSeek") + "·整合";
}
function groupRunHasMemberMessage(messages, runId, member) {
  if (!Array.isArray(messages) || !runId || !member) return false;
  const mid = member.memberId || member.id || "";
  return messages.some(function(m) {
    return m && m.role === "member" && m.runId === runId && m.memberId === mid && !isGroupSynthesisRoleName(m.roleName) && (!member.channel || !m.channel || m.channel === member.channel);
  });
}
function groupRunHasSynthesisMessage(messages, runId) {
  if (!Array.isArray(messages) || !runId) return false;
  return messages.some(function(m) {
    return m && m.runId === runId && m.role === "member" && isGroupSynthesisRoleName(m.roleName);
  });
}
function groupParseList(value) {
  const raw = Array.isArray(value) ? value : String(value === null || value === void 0 ? "" : value).split(/[,，\n]/);
  const out = [];
  raw.forEach(function(x) {
    if (typeof x !== "string") return;
    const s = x.trim();
    if (s && out.indexOf(s) === -1) out.push(s);
  });
  return out;
}
function groupTitleFromMessage(text) {
  const s = String(text === null || text === void 0 ? "" : text);
  const lines = s.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].replace(/\s+/g, " ").trim();
    if (t) return t.slice(0, 80);
  }
  return "";
}
function groupContentFromMessage(text) {
  return String(text === null || text === void 0 ? "" : text).slice(0, 4e3);
}
function groupMakeRequestId() {
  try {
    if (typeof crypto !== "undefined" && crypto && typeof crypto.randomUUID === "function") return "req-" + crypto.randomUUID();
  } catch (e) {
  }
  return "req-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
}
function groupInboxTypeKey(type) {
  if (type === "remote_approval") return "groupInboxTypeRemote";
  if (type === "deepseek_needs_user") return "groupInboxTypeNeedsUser";
  if (type === "gemini_handoff") return "groupInboxTypeHandoff";
  return "";
}
function groupInboxTypeLabel(t, type) {
  const key = groupInboxTypeKey(type);
  return key ? t(key) : String(type || "");
}
function groupInboxWhere(t, item) {
  const it = item || {};
  if (it.source === "remote" && !it.groupId) return t("groupInboxWhereRemote");
  const name = typeof it.groupName === "string" && it.groupName.trim() ? it.groupName.trim() : "";
  if (name) return t("groupInboxWhereGroup", { name });
  if (it.groupId) return String(it.groupId);
  return t("groupInboxWhereRemote");
}
function groupInboxWhen(t, item, nowMs) {
  const it = item || {};
  const now = Number.isFinite(nowMs) ? nowMs : Date.now();
  const exp = typeof it.expiresAt === "number" ? it.expiresAt : typeof it.expiresAt === "string" && it.expiresAt ? Date.parse(it.expiresAt) : NaN;
  if (Number.isFinite(exp)) {
    const left = exp - now;
    if (left <= 0) return t("groupInboxExpired");
    const mins = Math.max(1, Math.ceil(left / 6e4));
    if (mins <= 1) return t("groupInboxExpiresSoon");
    return t("groupInboxExpiresIn", { n: mins });
  }
  const created = typeof it.createdAt === "number" ? it.createdAt : typeof it.createdAt === "string" && it.createdAt ? Date.parse(it.createdAt) : NaN;
  if (Number.isFinite(created)) {
    const mins = Math.floor((now - created) / 6e4);
    if (mins < 1) return t("groupInboxWaitUnderMinute");
    return t("groupInboxWaitMinutes", { n: mins });
  }
  return "";
}
function groupInboxSummaryOf(t, item) {
  const it = item || {};
  const preview = typeof it.taskPreview === "string" ? it.taskPreview : "";
  const reason = typeof it.waitReason === "string" ? it.waitReason : "";
  return reason || preview || groupInboxTypeLabel(t, it.type);
}

// src/client/remote-status.js
function remotePollDelay(employee, activeCount, available) {
  if (!available) return null;
  const active = (Number(activeCount) || 0) > 0;
  if (employee === "ds_intranet") return active ? REMOTE_POLL_ACTIVE_MS : REMOTE_POLL_IDLE_MS;
  return active ? REMOTE_POLL_BACKGROUND_MS : null;
}
function remoteLastTask(snapshot) {
  const tasks = snapshot && Array.isArray(snapshot.tasks) ? snapshot.tasks : [];
  return tasks.length ? tasks[tasks.length - 1] : null;
}
function remoteStateKey(state) {
  switch (state) {
    case "pending":
      return "remoteStatePending";
    case "queued":
      return "remoteStateQueued";
    case "approved":
      return "remoteStateApproved";
    case "running":
      return "remoteStateRunning";
    case "uploading":
      return "remoteStateUploading";
    case "downloading":
      return "remoteStateDownloading";
    case "completed":
      return "remoteStateCompleted";
    case "failed":
      return "remoteStateFailed";
    case "denied":
      return "remoteStateDenied";
    case "expired":
      return "remoteStateExpired";
    case "cancelled":
      return "remoteStateCancelled";
    default:
      return "remoteStateUnknown";
  }
}
function remoteTypeKey(type) {
  switch (type) {
    case "task":
      return "remoteTypeTask";
    case "pull":
      return "remoteTypePull";
    case "push":
      return "remoteTypePush";
    case "secret":
      return "remoteTypeSecret";
    default:
      return "remoteTypeOther";
  }
}
function aggregateRemote(health, snapshot) {
  if (!health || health.available !== true) return { level: "offline", key: "remoteStatusUnchecked" };
  if (health.configured === false) return { level: "offline", key: "remoteStatusUnconfigured" };
  const pending = snapshot && Array.isArray(snapshot.pending) ? snapshot.pending : [];
  if (pending.length > 0) return { level: "warn", key: "remoteStatusPending" };
  const active = !!(snapshot && Number(snapshot.active_count) > 0);
  if (active) return { level: "busy", key: "remoteStatusActive" };
  const last = remoteLastTask(snapshot);
  if (last && REMOTE_FAILED_STATES.indexOf(last.state) !== -1) return { level: "error", key: "remoteStatusFailed" };
  const conn = snapshot && snapshot.connectivity ? snapshot.connectivity.state : "";
  if (conn === "online") return { level: "ok", key: "remoteStatusOnline" };
  if (conn === "offline") return { level: "offline", key: "remoteStatusOffline" };
  return { level: "offline", key: snapshot ? "remoteStatusUnknown" : "remoteStatusUnchecked" };
}
function remoteSnippet(value, n) {
  const text = oneLine(value);
  const max = n || 48;
  return text.length > max ? text.slice(0, max - 1) + "…" : text;
}
function remoteRowBusy(snapshot, sessionId) {
  if (!snapshot) return false;
  const tasks = Array.isArray(snapshot.tasks) ? snapshot.tasks : [];
  if (tasks.some(function(t) {
    return t && REMOTE_ACTIVE_STATES.indexOf(t.state) !== -1;
  })) return true;
  const pending = Array.isArray(snapshot.pending) ? snapshot.pending : [];
  return !!(sessionId && pending.some(function(p) {
    return p && p.caller_session_id === sessionId;
  }));
}
function remoteTaskTimeMs(task) {
  const ms = task && task.created_at ? Date.parse(task.created_at) : NaN;
  return Number.isFinite(ms) ? ms : 0;
}
function mergeRemoteTaskLists(prevTasks, recordTasks, pendingTasks) {
  const byId = /* @__PURE__ */ new Map();
  const seqById = /* @__PURE__ */ new Map();
  let seq = 0;
  const add = function(task, overwrite) {
    if (!task || typeof task !== "object") return;
    const id = typeof task.id === "string" && task.id ? task.id : "";
    if (!id) return;
    if (!byId.has(id)) {
      byId.set(id, Object.assign({}, task));
      seqById.set(id, seq++);
    } else if (overwrite) {
      byId.set(id, Object.assign({}, byId.get(id), task));
    }
  };
  (Array.isArray(prevTasks) ? prevTasks : []).forEach(function(t) {
    add(t, false);
  });
  const records = (Array.isArray(recordTasks) ? recordTasks : []).slice().sort(function(a, b) {
    const ta = remoteTaskTimeMs(a);
    const tb = remoteTaskTimeMs(b);
    if (ta !== tb) return ta - tb;
    return String(a && a.id || "").localeCompare(String(b && b.id || ""));
  });
  records.forEach(function(r) {
    add(r, true);
  });
  const pending = (Array.isArray(pendingTasks) ? pendingTasks : []).slice().sort(function(a, b) {
    return remoteTaskTimeMs(a) - remoteTaskTimeMs(b);
  });
  pending.forEach(function(p) {
    add(p, true);
  });
  return Array.from(byId.keys()).map(function(id) {
    return { task: byId.get(id), seq: seqById.get(id) };
  }).sort(function(a, b) {
    const ta = remoteTaskTimeMs(a.task);
    const tb = remoteTaskTimeMs(b.task);
    if (ta !== tb) return ta - tb;
    return a.seq - b.seq;
  }).map(function(x) {
    return x.task;
  });
}
function remoteStaleIdleTasks(tasks) {
  if (!Array.isArray(tasks)) return tasks;
  return tasks.map(function(t) {
    if (t && REMOTE_ACTIVE_STATES.indexOf(t.state) !== -1) return Object.assign({}, t, { state: "unknown" });
    return t;
  });
}
function mergeRemoteKnown(known, json, currentSid) {
  if (!known || typeof known.get !== "function" || typeof known.set !== "function" || !json) return;
  const sid = typeof currentSid === "string" ? currentSid : "";
  if (sid) known.set(sid, { snapshot: json, busy: remoteRowBusy(json, sid) });
  const activeCount = Number(json.active_count) || 0;
  const pendingAll = Array.isArray(json.pending) ? json.pending : [];
  const pendingByCaller = /* @__PURE__ */ new Map();
  pendingAll.forEach(function(p) {
    const cid = p && typeof p.caller_session_id === "string" && p.caller_session_id ? p.caller_session_id : "";
    if (!cid || cid === sid) return;
    if (!pendingByCaller.has(cid)) pendingByCaller.set(cid, []);
    pendingByCaller.get(cid).push(p);
  });
  const recordsByCaller = /* @__PURE__ */ new Map();
  const records = Array.isArray(json.records) ? json.records : [];
  records.forEach(function(r) {
    if (!r || r.type !== "task") return;
    const cid = typeof r.caller_session_id === "string" && r.caller_session_id ? r.caller_session_id : "";
    if (!cid || cid === sid) return;
    if (!recordsByCaller.has(cid)) recordsByCaller.set(cid, []);
    recordsByCaller.get(cid).push(r);
  });
  const callers = /* @__PURE__ */ new Set();
  recordsByCaller.forEach(function(v, k) {
    callers.add(k);
  });
  pendingByCaller.forEach(function(v, k) {
    callers.add(k);
  });
  callers.forEach(function(caller) {
    const prevEntry = known.get(caller);
    const prevSnap = prevEntry && prevEntry.snapshot ? prevEntry.snapshot : {};
    const prevTasks = Array.isArray(prevSnap.tasks) ? prevSnap.tasks : [];
    const callerPending = pendingByCaller.get(caller) || [];
    const pendingTasks = callerPending.filter(function(p) {
      return p && p.type === "task";
    });
    let mergedTasks = mergeRemoteTaskLists(prevTasks, recordsByCaller.get(caller) || [], pendingTasks);
    let busy;
    if (activeCount === 0) {
      mergedTasks = remoteStaleIdleTasks(mergedTasks);
      busy = false;
    } else {
      busy = null;
    }
    const nextSnap = Object.assign({}, prevSnap, {
      tasks: mergedTasks,
      pending: callerPending,
      active_count: activeCount
    });
    if (json.connectivity && typeof json.connectivity === "object") nextSnap.connectivity = json.connectivity;
    if (busy === null) busy = remoteRowBusy(nextSnap, caller);
    known.set(caller, { snapshot: nextSnap, busy });
  });
  if (activeCount === 0) {
    known.forEach(function(entry, key) {
      if (key === sid || callers.has(key) || !entry) return;
      const prevSnap = entry.snapshot || {};
      const prevTasks = Array.isArray(prevSnap.tasks) ? prevSnap.tasks : [];
      const nextTasks = remoteStaleIdleTasks(prevTasks);
      const changed = nextTasks.some(function(t, i) {
        return t !== prevTasks[i];
      });
      known.set(key, {
        snapshot: changed ? Object.assign({}, prevSnap, { tasks: nextTasks }) : prevSnap,
        busy: false
      });
    });
  }
}
function remoteRowSummary(snapshot, sessionId, t) {
  if (!snapshot) return t("remoteNoTasks");
  const tasks = Array.isArray(snapshot.tasks) ? snapshot.tasks : [];
  const pending = Array.isArray(snapshot.pending) ? snapshot.pending : [];
  const matchingPending = pending.filter(function(p) {
    return p && p.caller_session_id === sessionId;
  });
  const last = tasks.length ? tasks[tasks.length - 1] : null;
  if (last && last.state === "pending") {
    const text = remoteSnippet(last.title || last.user_text || last.progress || t("remoteTypeTask"), 40);
    return t("remoteSummaryPending", { text });
  }
  if (matchingPending.length) {
    const p = matchingPending[0];
    const text = remoteSnippet(p.title || p.user_text || t(remoteTypeKey(p.type)), 40);
    return t("remoteSummaryPending", { text });
  }
  if (last) {
    const state = String(last.state || "");
    const base = last.title || last.user_text || t("remoteTypeTask");
    if (state === "queued") return t("remoteSummaryQueued", { text: remoteSnippet(last.progress || base, 40) });
    if (REMOTE_ACTIVE_STATES.indexOf(state) !== -1) return t("remoteSummaryRunning", { text: remoteSnippet(last.progress || base, 40) });
    if (state === "completed") return t("remoteSummaryCompleted", { text: remoteSnippet(last.result || base, 40) });
    if (state === "failed") return t("remoteSummaryFailed", { text: remoteSnippet(last.error || last.progress || base, 40) });
    if (state === "denied") return t("remoteSummaryDenied", { text: remoteSnippet(last.error || last.progress || base, 40) });
    if (state === "expired") return t("remoteSummaryExpired", { text: remoteSnippet(last.error || last.progress || base, 40) });
    return t("remoteSummaryUnknown", { text: remoteSnippet(base, 40) });
  }
  if (snapshot.session && snapshot.session.pending_new_session === true) return t("remoteSummaryPendingNew");
  return t("remoteNoTasks");
}
function remoteRemainingMinutes(item, now) {
  if (!item) return null;
  if (Number.isFinite(item.expires_in_seconds)) return Math.max(0, Math.ceil(item.expires_in_seconds / 60));
  const exp = item.expires_at ? Date.parse(item.expires_at) : NaN;
  if (Number.isFinite(exp)) return Math.max(0, Math.ceil((exp - now) / 6e4));
  return null;
}
function remoteCodeRemainingMs(entry, now) {
  if (!entry || !entry.expires_at) return null;
  const exp = Date.parse(entry.expires_at);
  if (!Number.isFinite(exp)) return null;
  return exp - now;
}
function formatRemoteCountdown(ms) {
  const total = Math.max(0, Math.ceil(ms / 1e3));
  const h21 = Math.floor(total / 3600);
  const m = Math.floor(total % 3600 / 60);
  const s = total % 60;
  return h21 > 0 ? h21 + ":" + pad2(m) + ":" + pad2(s) : m + ":" + pad2(s);
}
function remoteNeedsFold(text, maxChars, maxLines) {
  const value = String(text === null || text === void 0 ? "" : text);
  const chars = maxChars || REMOTE_FOLD_CHARS;
  const lines = maxLines || REMOTE_FOLD_LINES;
  if (value.length > chars) return true;
  return value.split(/\r?\n/).length > lines;
}
function remoteFoldPreview(text, maxChars, maxLines) {
  const value = String(text === null || text === void 0 ? "" : text);
  const chars = maxChars || REMOTE_FOLD_CHARS;
  const lines = maxLines || REMOTE_FOLD_LINES;
  if (!remoteNeedsFold(value, chars, lines)) return value;
  const parts = value.split(/\r?\n/);
  if (parts.length > lines) return parts.slice(0, lines).join("\n") + "…";
  return value.slice(0, chars) + "…";
}
function pruneRemoteCodes(codes, snapshot) {
  if (!codes || typeof codes.forEach !== "function" || typeof codes.delete !== "function") return false;
  if (!snapshot || !Array.isArray(snapshot.pending)) return false;
  const pendingIds = /* @__PURE__ */ new Set();
  snapshot.pending.forEach(function(p) {
    if (p && typeof p.id === "string" && p.id) pendingIds.add(p.id);
  });
  const generatedMs = Date.parse(snapshot.generated_at || "");
  let changed = false;
  const drop = [];
  codes.forEach(function(entry, requestId) {
    if (pendingIds.has(requestId)) return;
    if (Number.isFinite(generatedMs) && entry && Number.isFinite(entry.createdAt) && generatedMs < entry.createdAt - 1e3) return;
    drop.push(requestId);
  });
  drop.forEach(function(id) {
    codes.delete(id);
    changed = true;
  });
  return changed;
}

// src/client/primitives.js
var import_react2 = __toESM(require("react"), 1);
var h = import_react2.default.createElement;
var useState2 = import_react2.default.useState;
var useEffect2 = import_react2.default.useEffect;
var useRef = import_react2.default.useRef;
var ecErrorReporter = null;
function setEcErrorReporter(fn) {
  ecErrorReporter = fn;
}
function EmployeesGlyph(props) {
  const size = props && props.size || 18;
  return h(
    "svg",
    { width: size, height: size, viewBox: "0 0 24 24", fill: "none", "aria-hidden": true },
    h("circle", { cx: 8.5, cy: 8.6, r: 3.1, stroke: "currentColor", strokeWidth: 1.8 }),
    h("path", { d: "M3.2 18.7c.5-2.9 2.6-4.5 5.3-4.5s4.8 1.6 5.3 4.5", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" }),
    h("circle", { cx: 16.3, cy: 9.5, r: 2.3, stroke: "currentColor", strokeWidth: 1.7 }),
    h("path", { d: "M15.3 14.2c2.7-.3 4.8 1.2 5.4 4.1", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" })
  );
}
function Spinner(props) {
  return h("span", { className: "ec-spin" + (props && props.small ? " ec-spin--sm" : ""), "aria-hidden": true });
}
function resolveStatusTone(level, opts) {
  const o = opts || {};
  if (o.panel === true) {
    return level === "busy" ? "busy" : level === "warn" ? "warn" : level === "error" ? "error" : level === "unknown" || level === "offline" || level === "idle" ? "idle" : "ok";
  }
  return level === "busy" || o.spinning === true ? "busy" : level === "error" ? "error" : level === "warn" ? "warn" : level === "ok" ? "ok" : level === "offline" ? "offline" : "idle";
}
function statusDotNode(props) {
  return h("span", Object.assign({
    className: props.className,
    title: props.label || "",
    role: "img",
    "aria-label": props.label || ""
  }, props.style ? { style: props.style } : null, props.attrs || null));
}
function StatusDot(props) {
  const level = props.level || "idle";
  const px = props.size || 9;
  const cls = resolveStatusTone(level, props);
  return statusDotNode({
    className: "ec-statusdot ec-statusdot--" + cls,
    label: props.label,
    style: { width: px + 4 + "px", height: px + 4 + "px" }
  });
}
function Avatar(props) {
  const emp = employeeById(props.kind) || EMPLOYEES[0];
  const size = props.size || 40;
  const radius = props.radius !== void 0 ? props.radius : Math.max(6, Math.round(size * 0.3));
  const badgePx = Math.max(12, Math.round(size * 0.4));
  const brokenPair = useState2(false);
  const broken = brokenPair[0];
  const setBroken = brokenPair[1];
  const style = { width: size + "px", height: size + "px", borderRadius: radius + "px", fontSize: Math.max(10, Math.round(size * 0.42)) + "px" };
  return h(
    "span",
    { className: "ec-avatar" + (props.className ? " " + props.className : ""), style },
    broken || !emp.avatar ? h("span", { className: "ec-avatar-fallback", style: { borderRadius: radius + "px" }, role: "img", "aria-label": props.alt || emp.name }, emp.initial) : h("img", {
      className: "ec-avatar-img",
      src: emp.avatar,
      alt: props.alt || emp.name,
      draggable: false,
      style: { borderRadius: radius + "px" },
      onError: function() {
        setBroken(true);
      }
    }),
    props.dot ? h(StatusDot, { level: props.dot.level, label: props.dot.label, spinning: props.dot.spinning, size: props.dotSize || (size >= 40 ? 10 : 8) }) : null,
    emp.badge === "globe" ? h("span", {
      className: "ec-avatar-badge",
      "aria-hidden": true,
      style: { width: badgePx + "px", height: badgePx + "px" }
    }, h(
      "svg",
      { width: Math.max(7, badgePx - 5), height: Math.max(7, badgePx - 5), viewBox: "0 0 16 16", fill: "none", "aria-hidden": true },
      h("circle", { cx: 8, cy: 8, r: 5.4, stroke: "currentColor", strokeWidth: 1.4 }),
      h("ellipse", { cx: 8, cy: 8, rx: 2.4, ry: 5.4, stroke: "currentColor", strokeWidth: 1.2 }),
      h("path", { d: "M2.6 8h10.8", stroke: "currentColor", strokeWidth: 1.2 })
    )) : null
  );
}
function GeminiStatePill(props) {
  const t = props.t;
  const state = props.state || "idle";
  if (state === "thinking" || state === "tool") {
    return h("span", { className: "ec-pill ec-pill--running" }, h(Spinner), h("span", null, t(state === "tool" ? "gsTool" : "gsThinking")));
  }
  if (state === "failed") {
    return h("span", { className: "ec-pill ec-pill--failed" }, h("span", { className: "ec-pill-dot", style: { background: "var(--dsw-alias-state-error-primary)" } }), h("span", null, t("gsFailed")));
  }
  return h("span", { className: "ec-pill ec-pill--idle" }, h("span", { className: "ec-pill-dot" }), h("span", null, t("gsIdle")));
}
function ToolDetail(props) {
  const t = props.t;
  const tool = props.tool || {};
  const isError = !!tool.error || tool.state !== "running" && tool.state !== "done";
  const stateLabel = tool.state === "running" ? t("toolRunning") : isError ? tool.state === "cancelled" ? t("statusCancelled") : t("toolError") : t("toolDone");
  const kids = [
    h(
      "div",
      { key: "head", className: "ec-tool-head" },
      h("span", { key: "name", className: "ec-tool-name" }, tool.display_name || tool.name || "tool"),
      h(
        "span",
        { key: "state", className: "ec-tool-state" + (isError ? " ec-tool-state--error" : "") },
        tool.state === "running" ? h(Spinner, { small: true }) : null,
        h("span", null, stateLabel)
      )
    )
  ];
  if (tool.error) kids.push(h("div", { key: "err", className: "ec-error-item", role: "alert" }, String(tool.error)));
  if (tool.args_text) {
    kids.push(h(
      "div",
      { key: "args" },
      h("div", { className: "ec-k" }, t("argsLabel")),
      h("pre", { className: "ec-code" }, tool.args_text)
    ));
  }
  if (tool.output) {
    kids.push(h(
      "details",
      { key: "out", className: "ec-details" },
      h("summary", null, t("outputLabel", { n: tool.output.length })),
      h("pre", { className: "ec-code" }, tool.output)
    ));
  } else if (typeof tool.summary === "string" && tool.summary) {
    kids.push(h("div", { key: "summary", className: "ec-note" }, tool.summary));
  } else if (tool.state === "done") {
    kids.push(h("div", { key: "empty", className: "ec-note" }, t("outputEmpty")));
  }
  if (tool.output_truncated) kids.push(h("div", { key: "otr", className: "ec-note" }, t("truncated")));
  return h("div", { className: "ec-tool-card" }, kids);
}
function ToolGroup(props) {
  const t = props.t;
  const tools = props.tools || [];
  const turn = props.turn || null;
  const now = props.now;
  const openPair = useState2(false);
  const open = openPair[0];
  const setOpen = openPair[1];
  const turnLive = !!(turn && turn.status === "running");
  const running = [];
  const finished = [];
  for (let i = 0; i < tools.length; i++) {
    if (turnLive && tools[i] && tools[i].state === "running") running.push(tools[i]);
    else finished.push(tools[i]);
  }
  const nodes = [];
  const startMs = turn && turn.started_at ? Date.parse(turn.started_at) : NaN;
  const endMs = turnLive ? now : turn && turn.finished_at ? Date.parse(turn.finished_at) : now;
  const elapsedOf = function(tool) {
    if (Number.isFinite(tool.duration_seconds) && tool.duration_seconds >= 0) return fmtSecs(tool.duration_seconds);
    if (Number.isFinite(startMs) && Number.isFinite(endMs)) return fmtSecs(Math.max(0, (endMs - startMs) / 1e3));
    return "";
  };
  if (running.length) {
    running.forEach(function(tool, i) {
      const elapsed = elapsedOf(tool);
      nodes.push(h(
        "div",
        { key: "run-" + i, className: "ec-tool-run" },
        h(Spinner, { small: true }),
        h("span", { className: "ec-tool-run-name" }, tool.display_name || tool.name || "tool"),
        elapsed ? h("span", { className: "ec-tool-run-time" }, elapsed) : null
      ));
    });
  }
  const capsuleTools = running.length ? finished : tools;
  if (capsuleTools.length) {
    let errorCount = 0;
    for (let i = 0; i < capsuleTools.length; i++) {
      const x = capsuleTools[i];
      if (x && (x.error || x.state !== "done")) errorCount++;
    }
    const n = capsuleTools.length;
    const totalSec = toolsElapsedSeconds(capsuleTools, turn, now);
    let label = errorCount ? t("toolsCalledSomeFailed", { n, f: errorCount }) : t("toolsCalled", { n });
    if (totalSec !== null && totalSec > 0) label += " · " + fmtSecs(totalSec);
    label += open ? " ▾" : " ▸";
    nodes.push(h("button", {
      key: "capsule",
      type: "button",
      className: "ec-tools-capsule" + (errorCount ? " ec-tools-capsule--error" : ""),
      "aria-expanded": !!open,
      onClick: function() {
        setOpen(function(v) {
          return !v;
        });
      }
    }, label));
    if (open) {
      nodes.push(h("div", { key: "expanded", className: "ec-tools-expanded" }, capsuleTools.map(function(tool, i) {
        return h(ToolDetail, { key: "td-" + i, tool, t });
      })));
    }
  }
  return h("div", { className: "ec-toolgroup" }, nodes);
}
function visibleDmText(text) {
  const marker = "\n\n[本轮用户消息]\n";
  const pos = text.indexOf(marker);
  return pos >= 0 && /^\[(身份|个人人设|关于你的私下了解)\]/.test(text) ? text.slice(pos + marker.length) : text;
}
var EC_MIC_SVG = h(
  "svg",
  { width: 16, height: 16, "data-icon": "dsw-icon-microphone-outline-regular", "aria-hidden": true },
  h("use", { href: "#dsw-icon-microphone-outline-regular" })
);
var EC_STAT_GAUGE_SVG = h(
  "svg",
  { width: 14, height: 14, "data-icon": "dsw-icon-gauge-outline-regular", "aria-hidden": true },
  h("use", { href: "#dsw-icon-gauge-outline-regular" })
);
var EC_STAT_DB_SVG = h(
  "svg",
  { width: 14, height: 14, "data-icon": "dsw-icon-database-outline-regular", "aria-hidden": true },
  h("use", { href: "#dsw-icon-database-outline-regular" })
);
var EC_SEND_SVG = h(
  "svg",
  { viewBox: "0 0 16 16", width: 16, height: 16, "aria-hidden": true },
  h("path", { d: "M8.3125 0.980183C8.66767 1.0531 8.97902 1.20418 9.2627 1.43233C9.48724 1.61297 9.73029 1.85793 9.97949 2.10714L14.707 6.83468L13.293 8.24874L9 3.95577V15.0417H7V3.95577L2.70703 8.24874L1.29297 6.83468L6.02051 2.10714C6.26971 1.85793 6.51277 1.61297 6.7373 1.43233C6.97662 1.23986 7.28445 1.04402 7.6875 0.980183C7.8973 0.947006 8.1031 0.95516 8.3125 0.980183Z", fill: "currentColor" })
);
var EC_STOP_SVG = h("svg", { viewBox: "0 0 16 16", width: 16, height: 16, "aria-hidden": true }, h("rect", { x: 3, y: 3, width: 10, height: 10, rx: 3, fill: "currentColor" }));
function resizeNativeTextarea(el, draft) {
  if (!el || !el.style) return;
  try {
    if (!draft) {
      el.style.height = "36px";
      return;
    }
    el.style.height = "0px";
    const next = Math.min(336, Math.max(36, el.scrollHeight || 36));
    el.style.height = next + "px";
  } catch (e) {
  }
}
function formatCompactTokens(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return "0";
  const v = Math.round(value);
  const scaled = function(candidate) {
    return candidate >= 100 ? String(Math.round(candidate)) : String(Math.round(candidate * 10) / 10);
  };
  if (v < 1e3) return String(v);
  if (v < 1e6) return scaled(v / 1e3) + "K";
  return scaled(v / 1e6) + "M";
}
function formatCacheHitPercentNative(cacheReadTokens, promptTokens) {
  if (!Number.isFinite(promptTokens) || promptTokens <= 0) return null;
  const cr = Math.max(0, Math.round(cacheReadTokens));
  const pt = Math.max(1, Math.round(promptTokens));
  const missed = pt - cr;
  if (missed <= 0) return "100";
  const pct = Math.round(cr / pt * 100);
  if (pct < 100) return String(pct);
  let places = 1;
  let scaledGap = missed * 200;
  const denomTens = Math.floor(pt / 10);
  while (denomTens > 0 && scaledGap <= denomTens && places < 6) {
    scaledGap *= 10;
    places += 1;
  }
  const denomOnes = pt % 10;
  let loss = 5;
  for (let k = 1; k < 5; k++) {
    const factor = k * 2 + 1;
    const threshold = factor * denomTens + Math.floor(factor * denomOnes / 10);
    if (scaledGap <= threshold) {
      loss = k;
      break;
    }
  }
  return "99." + "9".repeat(places - 1) + String(10 - loss);
}
function geminiComposerMetrics(data) {
  const turns = [data?.turns, data?.group_turns].filter(Array.isArray).flat().filter(Boolean).sort((a, b) => (Date.parse(a.started_at) || 0) - (Date.parse(b.started_at) || 0));
  const ids = /* @__PURE__ */ new Set();
  let cacheWriteSum = 0;
  let hasWrite = false;
  let hasAny = false;
  let turnsCount = 0;
  let stepsCount = 0;
  let lastTokens = null;
  let totalTokens = 0;
  let inputSum = 0;
  let cacheReadSum = 0;
  let outputSum = 0;
  let hasInput = false;
  let hasCacheField = false;
  let hasOutput = false;
  for (let i = 0; i < turns.length; i++) {
    const turn = turns[i];
    if (!turn || typeof turn !== "object") continue;
    const keys = [turn.turn_id, turn.run_id].filter(Boolean);
    if (keys.some((id) => ids.has(id))) continue;
    keys.forEach((id) => ids.add(id));
    turnsCount += 1;
    if (Array.isArray(turn.tools)) stepsCount += turn.tools.length;
    else if (typeof turn.tool_count === "number" && Number.isFinite(turn.tool_count)) stepsCount += Math.max(0, Math.round(turn.tool_count));
    const meta = turn.meta && typeof turn.meta === "object" ? turn.meta : null;
    const raw = turn.usage && typeof turn.usage === "object" ? turn.usage : meta && meta.usage && typeof meta.usage === "object" ? meta.usage : meta && meta.last_step_usage && typeof meta.last_step_usage === "object" ? meta.last_step_usage : null;
    if (!raw) continue;
    const usage = geminiUsageFields(raw);
    if (Number.isFinite(usage.cache_write_tokens)) {
      cacheWriteSum += Math.max(0, usage.cache_write_tokens);
      hasWrite = true;
    }
    const tokens = totalTokensOf(usage);
    if (typeof usage.input_tokens === "number" && Number.isFinite(usage.input_tokens)) {
      inputSum += Math.max(0, usage.input_tokens);
      hasInput = true;
    }
    if (typeof usage.cache_read_tokens === "number" && Number.isFinite(usage.cache_read_tokens)) {
      cacheReadSum += Math.max(0, usage.cache_read_tokens);
      hasCacheField = true;
    }
    if (typeof usage.output_tokens === "number" && Number.isFinite(usage.output_tokens)) {
      outputSum += Math.max(0, usage.output_tokens);
      hasOutput = true;
    }
    if (tokens === null) continue;
    hasAny = true;
    lastTokens = tokens;
    totalTokens += tokens;
  }
  return {
    hasAny,
    turnsCount,
    stepsCount,
    lastTokens,
    totalTokens,
    inputSum,
    cacheReadSum,
    cacheWriteSum,
    hasWrite,
    outputSum,
    hasInput,
    hasCacheField,
    hasOutput,
    // Antigravity reports uncached input_tokens and cache_read_tokens as
    // separate parts of the prompt (total_tokens includes both). Native
    // cache-hit math divides cached prompt tokens by all prompt tokens.
    cacheHitPct: hasInput && hasCacheField && inputSum + cacheReadSum > 0 ? Math.max(0, Math.min(100, Math.round(cacheReadSum / (inputSum + cacheReadSum) * 100))) : null,
    cacheHitText: hasInput && hasCacheField && inputSum + cacheReadSum > 0 ? formatCacheHitPercentNative(cacheReadSum, inputSum + cacheReadSum) : null
  };
}
function MemberStatsDock(props) {
  if (!props.className) {
    const node = { className: "ec-native-composer-dock", "data-composer-dock": "" };
    if (props.ariaHidden === true) node["aria-hidden"] = "true";
    return h("div", node, props.pills === void 0 ? null : props.pills);
  }
  return h("div", { className: "ec-native-composer-dock " + props.className, "data-composer-dock": "" }, props.pills === void 0 ? null : props.pills);
}
function GeminiStatsDock(props) {
  const t = props.t;
  const m = props.metrics || { hasAny: false, turnsCount: 0, stepsCount: 0 };
  const [open, setOpen] = useState2(false);
  const anchorRef = useRef(null);
  useEffect2(function() {
    if (!open) return void 0;
    if (typeof document === "undefined" || typeof document.addEventListener !== "function") return void 0;
    const onPointer = function(e) {
      const root = anchorRef.current;
      if (root && e && e.target && typeof root.contains === "function" && root.contains(e.target)) return;
      setOpen(false);
    };
    const onKey = function(e) {
      if (e && e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return function() {
      try {
        document.removeEventListener("pointerdown", onPointer);
      } catch (e) {
      }
      try {
        document.removeEventListener("keydown", onKey);
      } catch (e) {
      }
    };
  }, [open]);
  useEffect2(function() {
    if (!m.hasAny && open) setOpen(false);
  }, [m.hasAny, open]);
  const pills = [];
  if (!m.hasAny) pills.push(h("span", { key: "empty", className: "ec-stat-pill ec-codex-stat--empty" }, t("geminiNoUsage")));
  if (m.turnsCount > 0) {
    const actText = m.stepsCount > 0 ? t("composerStatsCounts", { turns: m.turnsCount, steps: m.stepsCount }) : t("composerStatsTurns", { turns: m.turnsCount });
    pills.push(h(
      "span",
      { key: "activity", className: "ec-stat-anchor", "data-composer-stat": "activity" },
      h(
        "span",
        { className: "ec-stat-pill", title: actText },
        EC_STAT_GAUGE_SVG,
        h("span", { className: "ec-stat-label" }, actText)
      )
    ));
  }
  if (m.hasAny) {
    const compactTotal = t("composerTokCount", { count: formatCompactTokens(m.totalTokens) });
    const exactTotal = t("composerTokCount", { count: fmtNumber(m.totalTokens) });
    const cacheStr = m.cacheHitText !== void 0 && m.cacheHitText !== null ? m.cacheHitText : m.cacheHitPct !== null && m.cacheHitPct !== void 0 ? String(m.cacheHitPct) : null;
    const cacheText = cacheStr !== null ? t("composerCacheHit", { n: cacheStr }) : null;
    const ariaText = cacheText ? compactTotal + " · " + cacheText : compactTotal;
    const rows = [];
    const binding = props.data && props.data.binding ? props.data.binding : null;
    const ctxTokens = binding && binding.context_tokens !== void 0 && binding.context_tokens !== null && Number.isFinite(Number(binding.context_tokens)) ? Number(binding.context_tokens) : null;
    if (ctxTokens !== null) rows.push(h("dt", { key: "ctx-k" }, t("geminiContextRow")), h("dd", { key: "ctx-v" }, formatCompactTokens(ctxTokens)));
    if (m.lastTokens !== null) {
      rows.push(h("dt", { key: "r-k" }, t("composerUsageRoundRow")), h("dd", { key: "r-v" }, t("composerTokCount", { count: fmtNumber(m.lastTokens) })));
    }
    if (cacheStr !== null) {
      rows.push(h("dt", { key: "c-k" }, t("composerUsageCacheHitRow")), h("dd", { key: "c-v" }, cacheStr + "%"));
    }
    if (m.hasInput) {
      rows.push(h("dt", { key: "i-k" }, t("composerUsageInputRow")), h("dd", { key: "i-v" }, t("composerTokCount", { count: fmtNumber(m.inputSum) })));
    }
    if (m.hasCacheField) {
      rows.push(h("dt", { key: "cr-k" }, t("composerUsageCacheReadRow")), h("dd", { key: "cr-v" }, t("composerTokCount", { count: fmtNumber(m.cacheReadSum) })));
    }
    if (m.hasWrite) rows.push(h("dt", { key: "cw-k" }, t("codexUsageCacheWrite")), h("dd", { key: "cw-v" }, fmtNumber(m.cacheWriteSum)));
    if (m.hasOutput) {
      rows.push(h("dt", { key: "o-k" }, t("composerUsageOutputRow")), h("dd", { key: "o-v" }, t("composerTokCount", { count: fmtNumber(m.outputSum) })));
    }
    pills.push(h(
      "span",
      { key: "usage", ref: anchorRef, className: "ec-stat-anchor", "data-composer-stat": "usage" },
      h(
        "button",
        {
          type: "button",
          className: "ec-stat-pill",
          "aria-haspopup": "dialog",
          "aria-expanded": open ? "true" : "false",
          "aria-label": ariaText,
          title: t("composerUsageTitle", { round: fmtNumber(m.lastTokens), total: fmtNumber(m.totalTokens) }),
          onClick: function() {
            setOpen(function(v) {
              return !v;
            });
          }
        },
        EC_STAT_DB_SVG,
        h(
          "span",
          { className: "ec-stat-label" },
          t("geminiTotal") + " " + compactTotal,
          cacheText ? h("span", { className: "ec-stat-sep", "aria-hidden": true }, "·") : null,
          cacheText || null
        )
      ),
      open ? h(
        "div",
        { className: "ec-stat-dialog", role: "dialog", "aria-label": t("composerUsageDialogTitle") },
        h(
          "div",
          { className: "ec-stat-dialog-title" },
          h("span", { className: "ec-stat-dialog-label" }, EC_STAT_DB_SVG, t("composerUsageDialogTitle")),
          h("span", { className: "ec-stat-dialog-val" }, exactTotal)
        ),
        h("div", { className: "ec-stat-dialog-rule", "aria-hidden": true }),
        h("dl", { className: "ec-stat-dialog-dl" }, rows)
      ) : null
    ));
    for (const [key, value] of [
      ["codexUsageInput", m.hasInput ? m.inputSum : null],
      ["geminiCache", m.hasCacheField || m.hasWrite ? m.cacheReadSum + m.cacheWriteSum : null],
      ["codexUsageOutput", m.hasOutput ? m.outputSum : null]
    ]) {
      if (value == null) continue;
      pills.push(h(
        "span",
        { key, className: "ec-stat-pill ec-codex-stat", title: t(key) + " · " + fmtNumber(value) },
        h("span", { className: "ec-codex-stat-label" }, t(key)),
        h("span", { className: "ec-codex-stat-val" }, formatCompactTokens(value))
      ));
    }
  }
  return MemberStatsDock({ className: "ec-codex-dock", pills });
}
var EcErrorBoundary = class extends import_react2.default.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
    this.retry = this.retry.bind(this);
  }
  static getDerivedStateFromError(error) {
    return { error: error || new Error("render error") };
  }
  componentDidCatch(error) {
    try {
      console.warn("[employee-center] component error:", error);
    } catch (e) {
    }
    if (typeof ecErrorReporter === "function") ecErrorReporter("error-boundary", error, "EcErrorBoundary");
  }
  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps && prevProps.resetKey !== this.props.resetKey) {
      try {
        this.setState({ error: null });
      } catch (e) {
      }
    }
  }
  retry() {
    try {
      this.setState({ error: null });
    } catch (e) {
    }
  }
  render() {
    if (this.state.error) {
      if (typeof this.props.renderFallback === "function") {
        try {
          return this.props.renderFallback(this.state.error, this.retry);
        } catch (e) {
        }
      }
      return h(
        "div",
        { className: "ec-errorbar", role: "alert" },
        h("span", null, "组件异常：" + String(this.state.error && this.state.error.message || this.state.error || "")),
        h("button", { type: "button", className: "ec-link", onClick: this.retry }, "重试")
      );
    }
    return this.props.children;
  }
};
function PanelStatusDot(props) {
  const t = props.t;
  const level = resolveStatusTone(props.level, { panel: true });
  const label = typeof props.label === "string" && props.label ? props.label : t(props.labelKey || "dsIdle");
  return statusDotNode({
    className: "ec-codex-dot ec-codex-dot--" + level,
    label,
    attrs: { "data-panel-status": level, "data-codex-status": props.codex ? level : void 0 }
  });
}
function NoSessionPlaceholder(props) {
  const t = props.t;
  const kind = props.kind || "gemini";
  const emp = employeeById(kind) || EMPLOYEES[0];
  return h(
    "div",
    { className: "ec-empty" },
    h(Avatar, { kind, size: 64, alt: emp.name }),
    h("div", { className: "ec-empty-title" }, t("noSessionSelected")),
    h("div", { className: "ec-empty-hint" }, t("pickSession"))
  );
}
var FS_REVEAL_URL = "/agy-panel/api/fs/reveal";
var LOCAL_FILE_EXT_RE = /\.(?:md|js|mjs|ts|tsx|json|css|html|yml|yaml|py|txt|log|png|jpg|svg|pdf)(?:#L\d+(?:-L?\d+)?)?$/i;
function revealPath(path, context) {
  const body = { path: String(path || "") };
  const ctx = context && typeof context === "object" ? context : {};
  if (ctx.attachment) body.attachment = ctx.attachment;
  if (ctx.groupId) body.group_id = String(ctx.groupId);
  if (ctx.anchorId) body.anchor_session_id = String(ctx.anchorId);
  return postJsonRemote(FS_REVEAL_URL, body);
}
function revealErrorText(t, err) {
  const key = { PATH_OUT_OF_SCOPE: "groupRevealOutOfScope", FILE_NOT_FOUND: "groupRevealNotFound", CWD_UNAVAILABLE: "groupRevealNoCwd", INVALID_PATH: "groupRevealInvalid" }[err && err.code] || "groupRevealFailed";
  return typeof t === "function" ? t(key) : key;
}
function isLocalFilePathText(value) {
  const s = typeof value === "string" ? value.trim() : "";
  if (!s || /\s/.test(s)) return false;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(s)) return false;
  if (/^[A-Za-z]:[\\/]/.test(s)) return true;
  if (/^~[\\/]/.test(s)) return true;
  return s.indexOf("/") !== -1 && LOCAL_FILE_EXT_RE.test(s);
}
function decodeRevealDisplay(raw) {
  const stripped = String(raw || "").replace(/#L\d+(?:-L?\d+)?$/i, "");
  let out = stripped.replace(/^file:\/\//i, "");
  try {
    out = decodeURIComponent(out);
  } catch {
  }
  if (/^\/[A-Za-z]:\//.test(out)) out = out.slice(1);
  return out;
}
function appendInlineText(out, text) {
  if (!text) return;
  const last = out[out.length - 1];
  if (last && last.type === "text") last.text += text;
  else out.push({ type: "text", text });
}
function pushPlainInline(out, chunk, members) {
  if (!chunk) return;
  if (Array.isArray(members) && members.length) {
    const segs = groupMentionSegments(chunk, members);
    for (const seg of segs) {
      if (seg.type === "mention") out.push({ type: "mention", text: seg.text });
      else appendInlineText(out, seg.text);
    }
  } else appendInlineText(out, chunk);
}
function parseInlineChunk(out, chunk, members) {
  let i = 0;
  let buf = "";
  const flush = function() {
    if (buf) {
      pushPlainInline(out, buf, members);
      buf = "";
    }
  };
  while (i < chunk.length) {
    const rest = chunk.slice(i);
    const md = /^\[([^\]\n]+)\]\(([^)\s]+)\)/.exec(rest);
    if (md) {
      const label = md[1];
      const target = md[2];
      if (/^file:\/\//i.test(target)) {
        flush();
        out.push({ type: "file", text: md[0], label, rawPath: target, displayPath: decodeRevealDisplay(target) });
        i += md[0].length;
        continue;
      }
      if (/^https?:\/\//i.test(target)) {
        flush();
        out.push({ type: "extlink", text: md[0], label, href: target });
        i += md[0].length;
        continue;
      }
    }
    if (chunk[i] === "`") {
      const end = chunk.indexOf("`", i + 1);
      if (end > i + 1) {
        const inner = chunk.slice(i + 1, end);
        if (isLocalFilePathText(inner)) {
          flush();
          out.push({ type: "file", text: chunk.slice(i, end + 1), label: inner, rawPath: inner, displayPath: inner });
          i = end + 1;
          continue;
        }
      }
    }
    if (chunk[i] === "h" || chunk[i] === "H") {
      const urlMatch = /^https?:\/\/[^\s<>"'`]+/i.exec(rest);
      if (urlMatch) {
        let urlText = urlMatch[0];
        const trail = /[.,;:!?)\]}，。；：！？）】]+$/.exec(urlText);
        if (trail) urlText = urlText.slice(0, -trail[0].length);
        if (urlText.length > 8) {
          flush();
          out.push({ type: "extlink", text: urlText, label: urlText, href: urlText });
          i += urlText.length;
          continue;
        }
      }
    }
    buf += chunk[i];
    i += 1;
  }
  flush();
}
function groupInlineSegments(text, members) {
  const src = text === null || text === void 0 ? "" : String(text);
  if (!src) return [];
  const out = [];
  const fence2 = /```[\s\S]*?(?:```|$)/g;
  let last = 0;
  let m;
  while (m = fence2.exec(src)) {
    if (m.index > last) parseInlineChunk(out, src.slice(last, m.index), members);
    appendInlineText(out, m[0]);
    last = m.index + m[0].length;
    if (m.index === fence2.lastIndex) fence2.lastIndex += 1;
  }
  if (last < src.length) parseInlineChunk(out, src.slice(last), members);
  return out;
}
function CollapsibleText(props) {
  const t = props.t;
  const text = String(props.text === null || props.text === void 0 ? "" : props.text);
  const maxChars = props.maxChars || REMOTE_FOLD_CHARS;
  const maxLines = props.maxLines || REMOTE_FOLD_LINES;
  const pair = useState2(false);
  const expanded = pair[0];
  const setExpanded = pair[1];
  const revealErrPair = useState2("");
  const revealError = revealErrPair[0];
  const setRevealError = revealErrPair[1];
  const long = remoteNeedsFold(text, maxChars, maxLines);
  const shown = long && !expanded ? remoteFoldPreview(text, maxChars, maxLines) : text;
  const Tag = props.as || "div";
  const revealContext = props.revealContext && typeof props.revealContext === "object" ? props.revealContext : null;
  const onRevealPath = typeof props.onRevealPath === "function" ? props.onRevealPath : null;
  const doReveal = function(rawPath) {
    setRevealError("");
    const run = onRevealPath ? onRevealPath(rawPath) : revealPath(rawPath, revealContext);
    return Promise.resolve(run).catch(function(err) {
      setRevealError(revealErrorText(t, err));
    });
  };
  let content = shown;
  const enableInline = props.mentionMembers !== void 0 && props.mentionMembers !== null || !!revealContext || !!onRevealPath || props.inlineLinks === true;
  if (enableInline) {
    const segs = groupInlineSegments(shown, props.mentionMembers || []);
    if (segs.some(function(seg) {
      return seg.type !== "text";
    })) {
      content = segs.map(function(seg, i) {
        if (seg.type === "mention") return h("span", { key: "mn-" + i, className: "ec-group-mention" }, seg.text);
        if (seg.type === "file") {
          return h("button", {
            key: "fl-" + i,
            type: "button",
            className: "ec-file-link",
            title: t("groupRevealTitle", { path: seg.displayPath }),
            onClick: function(e) {
              if (e && typeof e.preventDefault === "function") e.preventDefault();
              if (e && typeof e.stopPropagation === "function") e.stopPropagation();
              doReveal(seg.rawPath);
            }
          }, seg.label);
        }
        if (seg.type === "extlink") return h("a", { key: "el-" + i, className: "ec-ext-link", href: seg.href, target: "_blank", rel: "noopener noreferrer" }, seg.label);
        return seg.text;
      });
    }
  }
  return h(
    import_react2.default.Fragment,
    null,
    h(Tag, { className: props.className || void 0, style: { whiteSpace: "pre-wrap" } }, content),
    revealError ? h("div", { className: "ec-note ec-group-reveal-error", role: "alert" }, revealError) : null,
    long ? h("button", {
      type: "button",
      className: "ec-link ec-remote-fold",
      "aria-expanded": expanded,
      onClick: function() {
        setExpanded(function(v) {
          return !v;
        });
      }
    }, expanded ? t("remoteFoldCollapse") : t("remoteFoldExpand")) : null
  );
}
function restingBadge(state) {
  if (state?.status !== "resting") return null;
  const hint = "休假中 · " + new Date(state.resetAt).toLocaleString("zh-CN") + " 后再查";
  return h(
    "span",
    { className: "ec-group-tag", title: hint, "aria-label": hint },
    h("span", { style: { color: "#d97706" } }, "●"),
    " 休假中"
  );
}
function MessageAttachments({ attachments }) {
  const [selected, select] = useState2(null);
  const [failed, setFailed] = useState2(null);
  if (!Array.isArray(attachments)) return null;
  const images = attachments.filter((a) => /^\/agy-panel\/api\/attachments\/[A-Za-z0-9._-]{1,80}\/[a-z0-9-]{8,64}\.(png|jpg|webp|gif)$/.test(a?.url));
  const files = attachments.filter((a) => a?.kind === "local_file" && a.path || a?.kind === "file" && a.roomKey && a.fileName);
  if (!images.length && !files.length) return null;
  const reveal = (file) => {
    setFailed(null);
    revealPath(file.kind === "local_file" ? file.path : "", file.kind === "file" ? { attachment: { roomKey: file.roomKey, fileName: file.fileName } } : {}).catch(() => setFailed(file));
  };
  return h(
    "div",
    { className: "ec-msg-attachments" },
    images.map((image, i) => h("button", {
      key: i,
      type: "button",
      className: "ec-msg-att-btn",
      title: "查看大图",
      onClick: () => select(image)
    }, h("img", { className: "ec-msg-att-img", loading: "lazy", src: image.url, alt: image.name || "图片" }))),
    files.map((file, i) => h("button", {
      key: "file-" + i,
      type: "button",
      className: "ec-file-chip",
      title: "定位文件 · " + file.name,
      onClick: () => reveal(file)
    }, file.name)),
    failed ? h("span", { className: "ec-note", role: "alert" }, "无法定位文件") : null,
    selected ? h(ImageLightbox, { image: selected, onClose: () => select(null) }) : null
  );
}
function ImageLightbox({ image, onClose }) {
  const dialog = import_react2.default.useRef(null);
  useEffect2(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return h(
    "dialog",
    {
      className: "ec-img-lightbox",
      ref: dialog,
      "aria-label": "图片预览",
      onCancel: onClose,
      onClick: (e) => {
        if (e.target === e.currentTarget) onClose();
      }
    },
    h("img", { src: image.url, alt: image.name || "图片" }),
    h("button", { type: "button", className: "ec-btn", "aria-label": "关闭预览", onClick: onClose }, "×")
  );
}
function ToggleSwitch({ checked, disabled, label, onChange, "aria-label": ariaLabel, dataAttr }) {
  return h("button", {
    ...dataAttr,
    type: "button",
    role: "switch",
    disabled,
    "aria-label": ariaLabel || label,
    "aria-checked": checked ? "true" : "false",
    className: "ec-switch" + (checked ? " ec-switch--on" : ""),
    onClick: () => {
      if (!disabled) onChange(!checked);
    }
  }, label, h(
    "span",
    { className: "ec-switch-track", "aria-hidden": true },
    h("span", { className: "ec-switch-thumb" })
  ));
}

// src/client/page-layout.js
var import_react26 = __toESM(require("react"), 1);

// src/client/page-state.js
var import_react7 = __toESM(require("react"), 1);

// src/client/session-store.js
var EcDraftStore = /* @__PURE__ */ function() {
  const entries = /* @__PURE__ */ new Map();
  let loaded = false;
  let timer;
  function load() {
    if (loaded) return;
    loaded = true;
    try {
      for (const [key, value] of JSON.parse(localStorage.getItem("ec.drafts.v1") || "[]").slice(-40)) {
        if (typeof value === "string") entries.set(key, value.slice(0, 2e4));
      }
    } catch {
    }
  }
  function save(key, value) {
    load();
    entries.delete(key);
    if (value) entries.set(key, value.slice(0, 2e4));
    if (entries.size > 40) entries.delete(entries.keys().next().value);
    clearTimeout(timer);
    timer = setTimeout(function() {
      try {
        localStorage.setItem("ec.drafts.v1", JSON.stringify(Array.from(entries)));
      } catch {
      }
    }, 300);
  }
  return function(mode) {
    const key = (id) => id + "::" + mode;
    return {
      get(id) {
        load();
        return entries.get(key(id)) || "";
      },
      set(id, value) {
        if (id) save(key(id), value);
      },
      delete(id) {
        if (id) save(key(id), "");
      }
    };
  };
}();
var groupDrafts = EcDraftStore("group");
function sha256Hex(input) {
  const s = String(input === null || input === void 0 ? "" : input);
  const bytes = [];
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c < 128) bytes.push(c);
    else if (c < 2048) bytes.push(192 | c >> 6, 128 | c & 63);
    else bytes.push(224 | c >> 12, 128 | c >> 6 & 63, 128 | c & 63);
  }
  const bitLen = bytes.length * 8;
  bytes.push(128);
  while (bytes.length % 64 !== 56) bytes.push(0);
  const hi = Math.floor(bitLen / 4294967296);
  const lo = bitLen >>> 0;
  bytes.push(
    hi >>> 24 & 255,
    hi >>> 16 & 255,
    hi >>> 8 & 255,
    hi & 255,
    lo >>> 24 & 255,
    lo >>> 16 & 255,
    lo >>> 8 & 255,
    lo & 255
  );
  const K = [
    1116352408,
    1899447441,
    3049323471,
    3921009573,
    961987163,
    1508970993,
    2453635748,
    2870763221,
    3624381080,
    310598401,
    607225278,
    1426881987,
    1925078388,
    2162078206,
    2614888103,
    3248222580,
    3835390401,
    4022224774,
    264347078,
    604807628,
    770255983,
    1249150122,
    1555081692,
    1996064986,
    2554220882,
    2821834349,
    2952996808,
    3210313671,
    3336571891,
    3584528711,
    113926993,
    338241895,
    666307205,
    773529912,
    1294757372,
    1396182291,
    1695183700,
    1986661051,
    2177026350,
    2456956037,
    2730485921,
    2820302411,
    3259730800,
    3345764771,
    3516065817,
    3600352804,
    4094571909,
    275423344,
    430227734,
    506948616,
    659060556,
    883997877,
    958139571,
    1322822218,
    1537002063,
    1747873779,
    1955562222,
    2024104815,
    2227730452,
    2361852424,
    2428436474,
    2756734187,
    3204031479,
    3329325298
  ];
  const rotr = function(x, n) {
    return x >>> n | x << 32 - n;
  };
  const H = [1779033703, 3144134277, 1013904242, 2773480762, 1359893119, 2600822924, 528734635, 1541459225];
  for (let off = 0; off < bytes.length; off += 64) {
    const w = new Array(64);
    for (let i = 0; i < 16; i++) w[i] = (bytes[off + i * 4] << 24 | bytes[off + i * 4 + 1] << 16 | bytes[off + i * 4 + 2] << 8 | bytes[off + i * 4 + 3]) >>> 0;
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ w[i - 15] >>> 3;
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ w[i - 2] >>> 10;
      w[i] = w[i - 16] + s0 + w[i - 7] + s1 >>> 0;
    }
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h21 = H[7];
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = e & f ^ ~e & g;
      const t1 = h21 + S1 + ch + K[i] + w[i] >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = a & b ^ a & c ^ b & c;
      const t2 = S0 + maj >>> 0;
      h21 = g;
      g = f;
      f = e;
      e = d + t1 >>> 0;
      d = c;
      c = b;
      b = a;
      a = t1 + t2 >>> 0;
    }
    H[0] = H[0] + a >>> 0;
    H[1] = H[1] + b >>> 0;
    H[2] = H[2] + c >>> 0;
    H[3] = H[3] + d >>> 0;
    H[4] = H[4] + e >>> 0;
    H[5] = H[5] + f >>> 0;
    H[6] = H[6] + g >>> 0;
    H[7] = H[7] + h21 >>> 0;
  }
  return H.map(function(x) {
    return ("00000000" + (x >>> 0).toString(16)).slice(-8);
  }).join("");
}
function roomIdForAnchor(anchorSessionId) {
  const s = String(anchorSessionId || "");
  return s ? "r-" + sha256Hex(s).slice(0, 12) : "";
}
function normalizeRoomMode(mode) {
  const s = mode === "dm:intranet" ? "dm:ds_intranet" : String(mode || "");
  return /^(?:group|dm:(?:deepseek|gemini|ds_intranet|codex))$/.test(s) ? s : "";
}
function roomModeToEmployee(mode) {
  const m = normalizeRoomMode(mode);
  return m.indexOf("dm:") === 0 ? m.slice(3) : "";
}
function roomModeFromState(groupMode, employee) {
  return groupMode ? "group" : "dm:" + (employee === "gemini" || employee === "ds_intranet" || employee === "codex" ? employee : "deepseek");
}
function readRoomModes() {
  try {
    const raw = readLocal(LS_ROOM_MODES);
    const v = raw ? JSON.parse(raw) : {};
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    const out = {};
    Object.keys(v).forEach(function(k) {
      const m = normalizeRoomMode(v[k]);
      if (m) out[k] = m;
    });
    return out;
  } catch (e) {
    return {};
  }
}
function writeRoomMode(roomId, mode) {
  if (!roomId) return;
  const m = normalizeRoomMode(mode);
  if (!m) return;
  const map = readRoomModes();
  if (map[roomId] === m) return;
  map[roomId] = m;
  try {
    writeLocal(LS_ROOM_MODES, JSON.stringify(map));
  } catch (e) {
  }
}
function normalizeGroupBy(value) {
  return value === "workspace-tree" || value === "workspace" || value === "flat" ? value : "";
}
function parseStoredGroupBy(raw) {
  function walkValue(value, depth) {
    if (depth > 5) return "";
    if (typeof value === "string") {
      const s = value.trim();
      if (!s) return "";
      try {
        return walkValue(JSON.parse(s), depth + 1);
      } catch (e) {
        return "";
      }
    }
    if (!value || typeof value !== "object") return "";
    const direct = normalizeGroupBy(value.groupBy);
    if (direct) return direct;
    const keys = ["state", "value", "data", "payload", "snapshot", "view", "prefs", "settings"];
    for (let i = 0; i < keys.length; i++) {
      if (Object.prototype.hasOwnProperty.call(value, keys[i])) {
        const got = walkValue(value[keys[i]], depth + 1);
        if (got) return got;
      }
    }
    return "";
  }
  return walkValue(raw, 0);
}
function parseSessionViewPrefs(raw) {
  let value = raw;
  for (let i = 0; i < 3 && typeof value === "string"; i++) {
    try {
      value = JSON.parse(value);
    } catch (e) {
      return { groupBy: "", collapsed: {} };
    }
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return { groupBy: "", collapsed: {} };
  const groupBy = normalizeGroupBy(value.groupBy);
  const collapsed = {};
  if (value.collapsed && typeof value.collapsed === "object" && !Array.isArray(value.collapsed)) {
    Object.keys(value.collapsed).forEach(function(k) {
      if (value.collapsed[k] === true) collapsed[k] = true;
    });
  }
  return { groupBy, collapsed };
}
function readInitialSessionView() {
  const own = parseSessionViewPrefs(readLocal(LS_SESSIONS_VIEW));
  let groupBy = own.groupBy;
  if (!groupBy) groupBy = parseStoredGroupBy(readLocal(LS_NATIVE_WORKSPACE_VIEW));
  if (!groupBy) groupBy = DEFAULT_VIEW_MODE;
  return { groupBy, collapsed: own.collapsed };
}
function writeSessionViewPrefs(prefs) {
  const groupBy = normalizeGroupBy(prefs && prefs.groupBy) || DEFAULT_VIEW_MODE;
  const collapsed = {};
  if (prefs && prefs.collapsed && typeof prefs.collapsed === "object") {
    Object.keys(prefs.collapsed).forEach(function(k) {
      if (prefs.collapsed[k] === true) collapsed[k] = true;
    });
  }
  writeLocal(LS_SESSIONS_VIEW, JSON.stringify({ groupBy, collapsed }));
}
function readStoredEmployee() {
  const v = readLocal(LS_LAST_EMPLOYEE);
  return v === "gemini" || v === "deepseek" || v === "ds_intranet" || v === "codex" ? v : "deepseek";
}
function readLocal(key) {
  try {
    if (typeof localStorage === "undefined") return null;
    return localStorage.getItem(key);
  } catch (e) {
    return null;
  }
}
function writeLocal(key, value) {
  try {
    if (typeof localStorage === "undefined") return;
    if (value === null || value === void 0) localStorage.removeItem(key);
    else localStorage.setItem(key, String(value));
  } catch (e) {
  }
}
function readCollapsed() {
  return readLocal(LS_COLLAPSED) === "1";
}
function readStoredModel() {
  const v = readLocal(LS_MODEL);
  for (let i = 0; i < MODEL_OPTIONS.length; i++) if (MODEL_OPTIONS[i].id === v) return v;
  return DEFAULT_MODEL;
}

// src/client/remote-hooks.js
var import_react3 = __toESM(require("react"), 1);
var useState3 = import_react3.default.useState;
var useEffect3 = import_react3.default.useEffect;
var useRef2 = import_react3.default.useRef;
function useRemoteHealth() {
  const pair = useState3(function() {
    return { checked: false, available: false, configured: true };
  });
  const health = pair[0];
  const setHealth = pair[1];
  const noncePair = useState3(0);
  const nonce = noncePair[0];
  const setNonce = noncePair[1];
  useEffect3(function() {
    let disposed = false;
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const init = { credentials: "same-origin", cache: "no-store", headers: { accept: "application/json" } };
    if (controller) init.signal = controller.signal;
    fetch(REMOTE_HEALTH_URL, init).then(function(res) {
      if (!res || res.status !== 200) throw new Error("HTTP " + (res ? res.status : "?"));
      return res.json();
    }).then(function(json) {
      if (disposed) return;
      if (json && json.ok === true) setHealth({ checked: true, available: true, configured: json.configured !== false });
      else setHealth({ checked: true, available: false, configured: false });
    }).catch(function() {
      if (disposed) return;
      setHealth({ checked: true, available: false, configured: false });
    });
    return function() {
      disposed = true;
      if (controller) {
        try {
          controller.abort();
        } catch (e) {
        }
      }
    };
  }, [nonce]);
  return {
    health,
    hide: function() {
      setHealth({ checked: true, available: false, configured: false });
    },
    recheck: function() {
      setNonce(function(v) {
        return v + 1;
      });
    }
  };
}
function useRemoteSnapshot(sessionId, employee, available, onSnapshot, onUnavailable) {
  const sid = typeof sessionId === "string" ? sessionId : "";
  const avail = !!available;
  const stPair = useState3(function() {
    return { key: sid, data: null, error: null, loading: false };
  });
  const st = stPair[0];
  const setSt = stPair[1];
  const noncePair = useState3(0);
  const nonce = noncePair[0];
  const setNonce = noncePair[1];
  const dataRef = useRef2(null);
  const prevNonceRef = useRef2(nonce);
  const callbacksRef = useRef2({ onSnapshot, onUnavailable });
  callbacksRef.current.onSnapshot = onSnapshot;
  callbacksRef.current.onUnavailable = onUnavailable;
  useEffect3(function() {
    setSt(function(prev) {
      if (prev.key === sid) return prev;
      return { key: sid, data: null, error: null, loading: avail };
    });
  }, [sid, avail]);
  useEffect3(function() {
    if (!avail) return void 0;
    let disposed = false;
    let timer = null;
    let controller = null;
    let reqSeq = 0;
    let inFlight = false;
    const currentSid = sid;
    const isHidden = function() {
      return typeof document !== "undefined" && document.visibilityState === "hidden";
    };
    const clearTimer = function() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };
    const lastActiveCount = function() {
      return dataRef.current ? Number(dataRef.current.active_count) || 0 : 0;
    };
    const schedule = function() {
      if (disposed) return;
      clearTimer();
      const delay = remotePollDelay(employee, lastActiveCount(), avail);
      if (delay !== null) timer = setTimeout(tick, delay);
    };
    const tick = function() {
      if (disposed || inFlight || isHidden()) return;
      clearTimer();
      const seq = ++reqSeq;
      inFlight = true;
      controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      const url = REMOTE_SNAPSHOT_URL + (currentSid ? "?dsh_session_id=" + encodeURIComponent(currentSid) : "");
      const init = { credentials: "same-origin", cache: "no-store", headers: { accept: "application/json" } };
      if (controller) init.signal = controller.signal;
      fetch(url, init).then(function(res) {
        return res.json().catch(function() {
          return null;
        }).then(function(json) {
          if (res.status === 404) {
            const err = new Error("HTTP 404");
            err.status = 404;
            throw err;
          }
          if (!res.ok) {
            const msg = json && (json.message || json.error);
            const err = new Error(msg ? String(msg) : "HTTP " + res.status);
            err.status = res.status;
            throw err;
          }
          if (!json || json.ok !== true) {
            const msg = json && (json.message || json.error);
            throw new Error(msg ? String(msg) : "bad remote snapshot");
          }
          return json;
        });
      }).then(function(json) {
        if (disposed || seq !== reqSeq) return;
        inFlight = false;
        dataRef.current = json;
        setSt({ key: currentSid, data: json, error: null, loading: false });
        try {
          if (typeof callbacksRef.current.onSnapshot === "function") callbacksRef.current.onSnapshot(json, currentSid);
        } catch (e) {
        }
        schedule();
      }).catch(function(e) {
        if (disposed || seq !== reqSeq) return;
        inFlight = false;
        if (e && e.name === "AbortError") return;
        if (e && e.status === 404) {
          try {
            if (typeof callbacksRef.current.onUnavailable === "function") callbacksRef.current.onUnavailable();
          } catch (err) {
          }
          return;
        }
        const msg = String(e && e.message || e || "读取失败").slice(0, 240);
        setSt(function(prev) {
          return { key: currentSid, data: prev.key === currentSid ? prev.data : null, error: msg, loading: false };
        });
        schedule();
      });
    };
    const onVisibility = function() {
      if (disposed) return;
      if (isHidden()) {
        reqSeq++;
        inFlight = false;
        clearTimer();
        if (controller) {
          try {
            controller.abort();
          } catch (e) {
          }
        }
        return;
      }
      if (employee === "ds_intranet" || lastActiveCount() > 0) tick();
    };
    const nonceChanged = prevNonceRef.current !== nonce;
    prevNonceRef.current = nonce;
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    const immediate = nonceChanged || employee === "ds_intranet";
    if (immediate || lastActiveCount() > 0) {
      setSt(function(prev) {
        if (prev.key === currentSid && prev.data) return prev;
        return { key: currentSid, data: null, error: null, loading: true };
      });
    }
    if (immediate) tick();
    else schedule();
    return function() {
      disposed = true;
      clearTimer();
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
      if (controller) {
        try {
          controller.abort();
        } catch (e) {
        }
      }
    };
  }, [avail, sid, employee, nonce]);
  const current = st.key === sid ? st : { key: sid, data: null, error: null, loading: avail };
  return {
    data: current.data,
    error: current.error,
    loading: !!current.loading && !current.data,
    reload: function() {
      setNonce(function(n) {
        return n + 1;
      });
    }
  };
}

// src/client/room-hooks.js
var import_react4 = __toESM(require("react"), 1);
var useState4 = import_react4.default.useState;
var useEffect4 = import_react4.default.useEffect;
function useGroupSnapshot(active, groupId, refreshKey, sourceSessionId, title) {
  const activeBool = !!active;
  const gid = typeof groupId === "string" ? groupId : "";
  const sourceId = typeof sourceSessionId === "string" ? sourceSessionId : "";
  const titleText = typeof title === "string" ? title : "";
  const pair = useState4(function() {
    return { groups: [], group: null, capabilities: null, loading: false, error: null, errorStatus: 0, initialized: false };
  });
  const st = pair[0];
  const setSt = pair[1];
  useEffect4(function() {
    if (!activeBool) return void 0;
    let disposed = false;
    let timer = null;
    let controller = null;
    let inFlight = false;
    let reqSeq = 0;
    const isHidden = function() {
      return typeof document !== "undefined" && document.visibilityState === "hidden";
    };
    const clearTimer = function() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };
    const schedule = function() {
      if (disposed) return;
      clearTimer();
      timer = setTimeout(tick, GROUP_POLL_MS);
    };
    const tick = function() {
      if (disposed || inFlight || isHidden()) return;
      clearTimer();
      inFlight = true;
      const seq = ++reqSeq;
      controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      const signal = controller?.signal;
      const query = [];
      if (gid) query.push("group_id=" + encodeURIComponent(gid));
      if (sourceId) query.push("source_session_id=" + encodeURIComponent(sourceId));
      if (titleText) query.push("title=" + encodeURIComponent(titleText));
      const url = GROUP_SNAPSHOT_URL + (query.length ? "?" + query.join("&") : "");
      Promise.resolve().then(function() {
        if (disposed || seq !== reqSeq) return;
        return getJsonSameOrigin(url, signal);
      }).then(function(json) {
        if (disposed || seq !== reqSeq) return;
        inFlight = false;
        controller = null;
        setSt(function(prev) {
          return {
            sourceId,
            groups: Array.isArray(json.groups) ? json.groups : prev.groups,
            group: json.group && typeof json.group === "object" ? json.group : prev.group,
            capabilities: json.capabilities && typeof json.capabilities === "object" ? json.capabilities : prev.capabilities,
            loading: false,
            error: null,
            errorStatus: 0,
            initialized: true
          };
        });
        schedule();
      }).catch(function(e) {
        if (disposed || seq !== reqSeq) return;
        inFlight = false;
        controller = null;
        if (e && e.name === "AbortError") return;
        const msg = e && e.serverMessage || "";
        setSt(function(prev) {
          return Object.assign({}, prev, {
            loading: false,
            error: msg,
            errorStatus: e && e.status || 0,
            initialized: true
          });
        });
        schedule();
      });
    };
    const onVisibility = function() {
      if (disposed) return;
      if (isHidden()) {
        clearTimer();
        reqSeq += 1;
        inFlight = false;
        if (controller) {
          try {
            controller.abort();
          } catch (e) {
          }
          controller = null;
        }
        return;
      }
      tick();
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    setSt(function(prev) {
      return Object.assign({}, prev, { loading: true, error: null, errorStatus: 0 });
    });
    tick();
    return function() {
      disposed = true;
      reqSeq += 1;
      clearTimer();
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
      if (controller) {
        try {
          controller.abort();
        } catch (e) {
        }
      }
    };
  }, [activeBool, gid, refreshKey, sourceId, titleText]);
  if (gid && st.group?.id === gid && st.sourceId !== sourceId) return { ...st, group: null };
  return st;
}
function useRoomsSnapshot(active, refreshKey) {
  const activeBool = !!active;
  const pair = useState4({ rooms: [], hiddenSessionIds: [], capabilities: null, loading: false, error: "", initialized: false });
  const st = pair[0];
  const setSt = pair[1];
  useEffect4(function() {
    if (!activeBool) return void 0;
    let disposed = false;
    let timer = null;
    let reqSeq = 0;
    let inFlight = false;
    let controller = null;
    const isHidden = function() {
      return typeof document !== "undefined" && document.visibilityState === "hidden";
    };
    const clearTimer = function() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };
    const schedule = function() {
      if (!disposed) {
        clearTimer();
        timer = setTimeout(tick, 4e3);
      }
    };
    const tick = function() {
      if (disposed || inFlight || isHidden()) return;
      clearTimer();
      const seq = ++reqSeq;
      inFlight = true;
      controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      const signal = controller?.signal;
      Promise.resolve().then(function() {
        if (disposed || seq !== reqSeq) return;
        return getJsonSameOrigin(ROOMS_SNAPSHOT_URL, signal);
      }).then(function(json) {
        if (disposed || seq !== reqSeq) return;
        inFlight = false;
        controller = null;
        setSt((prev) => ({
          rooms: Array.isArray(json && json.rooms) ? json.rooms : [],
          capabilities: json?.capabilities && typeof json.capabilities === "object" ? json.capabilities : prev.capabilities,
          hiddenSessionIds: Array.isArray(json && json.hiddenSessionIds) ? json.hiddenSessionIds.filter(function(x) {
            return typeof x === "string" && x;
          }) : [],
          loading: false,
          error: "",
          initialized: true
        }));
        schedule();
      }, function(e) {
        if (disposed || seq !== reqSeq) return;
        inFlight = false;
        controller = null;
        if (e && e.name === "AbortError") return;
        setSt(function(prev) {
          return Object.assign({}, prev, { loading: false, error: e && e.serverMessage || "", initialized: true });
        });
        schedule();
      });
    };
    const onVisibility = function() {
      if (disposed) return;
      if (isHidden()) {
        reqSeq++;
        clearTimer();
        if (controller) {
          try {
            controller.abort();
          } catch (e) {
          }
          controller = null;
        }
        inFlight = false;
        return;
      }
      tick();
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    setSt(function(prev) {
      return Object.assign({}, prev, { loading: true, error: "" });
    });
    tick();
    return function() {
      disposed = true;
      clearTimer();
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
      if (controller) {
        try {
          controller.abort();
        } catch (e) {
        }
      }
    };
  }, [activeBool, refreshKey]);
  return st;
}

// src/client/workspace-tree.js
function currentMainViewSessionId(sessionsState) {
  if (!sessionsState || !sessionsState.byId) return "";
  const ids = Array.isArray(sessionsState.ids) ? sessionsState.ids : Object.keys(sessionsState.byId);
  for (let i = 0; i < ids.length; i++) {
    const s = sessionsState.byId[ids[i]];
    if (s && s.retainedBy && s.retainedBy.mainView > 0) return s.id;
  }
  return "";
}
function filterVisibleSessions(sessionsState, workspaces, keepIds) {
  const st = sessionsState;
  if (!st || !st.byId) return [];
  const keep = /* @__PURE__ */ new Set();
  if (Array.isArray(keepIds)) {
    for (let i = 0; i < keepIds.length; i++) if (keepIds[i]) keep.add(keepIds[i]);
  } else if (typeof keepIds === "string" && keepIds) {
    keep.add(keepIds);
  }
  const archived = new Set(workspaces && Array.isArray(workspaces.archivedSessionIds) ? workspaces.archivedSessionIds : []);
  const ids = Array.isArray(st.ids) ? st.ids : Object.keys(st.byId);
  const out = [];
  for (let i = 0; i < ids.length; i++) {
    const s = st.byId[ids[i]];
    if (!s) continue;
    if (s.origin === "subagent" || s.origin === "side") continue;
    if (s.blank && !keep.has(s.id)) continue;
    if (archived.has(s.id)) continue;
    out.push(s);
  }
  return out;
}

// src/client/codex-model.js
var import_react5 = __toESM(require("react"), 1);
var useState5 = import_react5.default.useState;
var useEffect5 = import_react5.default.useEffect;
var useRef3 = import_react5.default.useRef;
function normalizeCodexModels(json) {
  const list = json && Array.isArray(json.models) ? json.models : [];
  const out = [];
  const seen = {};
  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    if (!m || typeof m.slug !== "string" || !m.slug.trim()) continue;
    const slug = m.slug.trim();
    if (seen[slug]) continue;
    seen[slug] = true;
    const levels = [];
    const rawLevels = Array.isArray(m.supported_reasoning_levels) ? m.supported_reasoning_levels : [];
    for (let j = 0; j < rawLevels.length; j++) {
      const lv = typeof rawLevels[j] === "string" ? rawLevels[j].trim() : "";
      if (lv && levels.indexOf(lv) === -1) levels.push(lv);
    }
    out.push({
      slug,
      display_name: typeof m.display_name === "string" && m.display_name.trim() ? m.display_name.trim() : slug,
      default_reasoning_level: typeof m.default_reasoning_level === "string" ? m.default_reasoning_level : "",
      supported_reasoning_levels: levels
    });
  }
  return out;
}
function codexEffortChoices(models, modelSlug) {
  const list = Array.isArray(models) ? models : [];
  let supported = [];
  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    if (!m || m.slug !== modelSlug) continue;
    supported = Array.isArray(m.supported_reasoning_levels) ? m.supported_reasoning_levels : [];
    break;
  }
  const out = [];
  for (let i = 0; i < supported.length; i++) {
    const lv = typeof supported[i] === "string" ? supported[i].trim() : "";
    if (CODEX_EFFORT_VALUES.indexOf(lv) !== -1 && out.indexOf(lv) === -1) out.push(lv);
  }
  return out.length ? out : CODEX_EFFORT_FALLBACK.slice();
}
function codexDefaultEffort(models, modelSlug, snapshotEffort) {
  const levels = codexEffortChoices(models, modelSlug);
  if (snapshotEffort && levels.indexOf(snapshotEffort) !== -1) return snapshotEffort;
  const list = Array.isArray(models) ? models : [];
  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    if (m && m.slug === modelSlug && m.default_reasoning_level && levels.indexOf(m.default_reasoning_level) !== -1) return m.default_reasoning_level;
  }
  return levels.indexOf("medium") !== -1 ? "medium" : levels[0] || "medium";
}
function codexModelDisplay(models, slug) {
  if (slug === CODEX_DEFAULT_MODEL) return CODEX_DEFAULT_MODEL_LABEL;
  const list = Array.isArray(models) ? models : [];
  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    if (m && m.slug === slug) return m.display_name || m.slug;
  }
  return String(slug || "");
}
function normalizeCodexQuota(json) {
  if (!json || typeof json !== "object" || json.ok !== true) return null;
  const src = json.quota && typeof json.quota === "object" ? json.quota : {};
  const normWindow = function(w) {
    if (!w || typeof w !== "object") return null;
    const rem = typeof w.remainingPct === "number" && Number.isFinite(w.remainingPct) ? Math.max(0, Math.min(100, w.remainingPct)) : null;
    const used = typeof w.usedPct === "number" && Number.isFinite(w.usedPct) ? Math.max(0, Math.min(100, w.usedPct)) : null;
    const mins = typeof w.windowMinutes === "number" && Number.isFinite(w.windowMinutes) ? w.windowMinutes : null;
    return { remainingPct: rem, usedPct: used, windowMinutes: mins, resetsAt: typeof w.resetsAt === "string" ? w.resetsAt : "" };
  };
  const peak = json.peak && typeof json.peak === "object" ? json.peak : null;
  const sug = json.suggestion && typeof json.suggestion === "object" ? json.suggestion : null;
  return {
    ok: src.ok === true,
    fiveH: normWindow(src.fiveH),
    weekly: normWindow(src.weekly),
    planType: typeof src.planType === "string" ? src.planType : "",
    stale: src.stale === true,
    code: typeof src.code === "string" ? src.code : "",
    error: typeof src.error === "string" ? sanitizeCodexErrorText(src.error) : "",
    available: json.available === true,
    availableReason: typeof json.availableReason === "string" ? sanitizeCodexErrorText(json.availableReason) : "",
    peak: peak ? {
      isPeak: peak.isPeak === true,
      period: peak.period === "valley" ? "valley" : "peak",
      label: typeof peak.label === "string" ? peak.label : "",
      reason: typeof peak.reason === "string" ? sanitizeCodexErrorText(peak.reason) : ""
    } : null,
    suggestion: sug ? {
      memberId: sug.memberId === "codex" ? "codex" : sug.memberId === "deepseek" ? "deepseek" : "",
      reason: typeof sug.reason === "string" ? sanitizeCodexErrorText(sug.reason) : ""
    } : null
  };
}
function formatCodexPct(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  return Math.round(value * 10) / 10 + "%";
}
function codexDiagFlags(quotaJson, snapshot) {
  const j = quotaJson && typeof quotaJson === "object" ? quotaJson : null;
  const quota = j && j.quota && typeof j.quota === "object" ? j.quota : null;
  const s = snapshot && typeof snapshot === "object" ? snapshot : null;
  const quotaOk = !!(quota && quota.ok === true);
  const loggedIn = !!(s && s.codex_logged_in === true) || quotaOk && !(quota && quota.code === "cli-not-logged-in");
  const available = !!(j && j.available === true) || !!(s && s.codex_available === true);
  return { available, loggedIn, quotaOk };
}
function codexTurnMetrics(turns) {
  const list = Array.isArray(turns) ? turns : [];
  const num = function(v) {
    return typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;
  };
  for (let i = list.length - 1; i >= 0; i--) {
    const turn = list[i];
    if (!turn || turn.status !== "completed") continue;
    const usage = turn.usage && typeof turn.usage === "object" ? turn.usage : null;
    if (!usage) continue;
    const out = codexUsageFields(usage, num);
    out.hasAny = out.input !== null || out.cached !== null || out.cacheWrite !== null || out.output !== null || out.reasoning !== null;
    if (out.hasAny) return out;
  }
  return { hasAny: false, input: null, cached: null, cacheWrite: null, output: null, reasoning: null };
}
function sanitizeCodexErrorText(value) {
  let s = String(value === null || value === void 0 ? "" : value).replace(/\s+/g, " ").trim();
  if (!s) return "";
  s = s.replace(/(?:[A-Za-z]:[\\/]|\\\\)[^\s"'`<>]*/g, "[path]");
  s = s.replace(/(^|[\s(])\/(?:[^\s"'`<>]+\/)+[^\s"'`<>]*/g, "$1[path]");
  s = s.replace(/\b(?:Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi, "[redacted]");
  s = s.replace(/\b(?:sk|sess|tok|pat|ghp|github_pat)[-_][A-Za-z0-9_-]{6,}\b/gi, "[redacted]");
  s = s.replace(/\b[a-zA-Z0-9_-]{32,}\b/g, "[redacted]");
  s = s.replace(/((?:token|api[_ -]?key|secret|password|authorization)\s*[=:]\s*)\S+/gi, "$1[redacted]");
  return s.slice(0, 240);
}
var CODEX_ERROR_KEYS = {
  EMPTY_MESSAGE: "errEmpty",
  INVALID_MODEL: "codexErrInvalidModel",
  INVALID_EFFORT: "codexErrInvalidEffort",
  INVALID_SANDBOX: "codexErrInvalidSandbox",
  INVALID_SESSION: "codexErrSessionUnavailable",
  CODEX_BUSY: "codexErrBusy",
  MESSAGE_TOO_LONG: "errTooLong",
  SESSION_UNAVAILABLE: "codexErrSessionUnavailable",
  CODEX_UNAVAILABLE: "codexErrUnavailable",
  CODEX_FAILED: "codexErrFailed",
  CODEX_START_FAILED: "codexErrFailed",
  STATE_WRITE_FAILED: "codexErrFailed",
  INTERNAL_ERROR: "codexErrFailed",
  SERVICE_UNAVAILABLE: "codexErrUnavailable",
  CANCEL_FAILED: "stopFailed",
  NO_ACTIVE_TURN: "errNoActive"
};
function codexErrorText(t, err, fallbackKey) {
  const code = err && typeof err.code === "string" ? err.code : "";
  if (code && CODEX_ERROR_KEYS[code]) return t(CODEX_ERROR_KEYS[code]);
  const msg = sanitizeCodexErrorText(err && (err.serverMessage || err.message));
  if (msg) return msg;
  return t(fallbackKey || "sendFailed");
}
function codexIsRunningSnapshot(data) {
  if (!data || typeof data !== "object") return false;
  if (data.running === true) return true;
  if (data.active_group_turn && data.active_group_turn.status === "running") return true;
  const turns = Array.isArray(data.turns) ? data.turns : [];
  for (let i = 0; i < turns.length; i++) if (turns[i] && turns[i].status === "running") return true;
  const gturns = Array.isArray(data.group_turns) ? data.group_turns : [];
  for (let i = 0; i < gturns.length; i++) if (gturns[i] && gturns[i].status === "running") return true;
  return false;
}
function codexSnapshotUrl(sessionId) {
  return CODEX_SNAPSHOT_URL + "?dsh_session_id=" + encodeURIComponent(String(sessionId || ""));
}
var knownCodexBindings = /* @__PURE__ */ new Map();
function rememberCodexBinding(sessionId, bound) {
  const id = String(sessionId || "");
  if (!id) return false;
  const had = knownCodexBindings.get(id) === true;
  if (bound === true && !had) {
    knownCodexBindings.set(id, true);
    return true;
  }
  if (bound !== true && had) {
    knownCodexBindings.delete(id);
    return true;
  }
  return false;
}
function useCodexSnapshot(dshSessionId, active) {
  const sessionKey = String(dshSessionId || "");
  const key = sessionKey;
  const stPair = useState5(function() {
    return { id: key, data: null, error: null, loading: true };
  });
  const st = stPair[0];
  const setSt = stPair[1];
  const noncePair = useState5(0);
  const nonce = noncePair[0];
  const setNonce = noncePair[1];
  useEffect5(function() {
    setSt(function(prev) {
      if (prev.id === key) return prev;
      return { id: key, data: null, error: null, loading: true };
    });
  }, [key]);
  useEffect5(function() {
    if (!active || !key) return void 0;
    let disposed = false;
    let timer = null;
    let controller = null;
    let inFlight = false;
    const isHidden = function() {
      return typeof document !== "undefined" && document.visibilityState === "hidden";
    };
    const clearTimer = function() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };
    const schedule = function(ms) {
      if (disposed) return;
      clearTimer();
      timer = setTimeout(tick, ms);
    };
    const tick = function() {
      if (disposed || inFlight || isHidden()) return;
      clearTimer();
      inFlight = true;
      controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      const init = { credentials: "same-origin", cache: "no-store", headers: { accept: "application/json" } };
      if (controller) init.signal = controller.signal;
      fetch(codexSnapshotUrl(key), init).then(function(res) {
        return res.json().catch(function() {
          return null;
        }).then(function(json) {
          if (!res.ok || !json || json.ok === false) {
            const msg = json && (json.message || json.error);
            throw new Error(msg ? String(msg) : "HTTP " + res.status);
          }
          return json;
        });
      }).then(function(json) {
        if (disposed) return;
        inFlight = false;
        setSt({ id: key, data: json, error: null, loading: false });
        if (codexIsRunningSnapshot(json)) schedule(CODEX_POLL_RUNNING_MS);
      }).catch(function(e) {
        if (disposed) return;
        inFlight = false;
        if (e && e.name === "AbortError") return;
        const msg = String(e && e.message || e || "读取失败").slice(0, 240);
        setSt(function(prev) {
          return { id: key, data: prev.id === key ? prev.data : null, error: msg || "读取失败", loading: false };
        });
      });
    };
    const onVisibility = function() {
      if (disposed) return;
      if (isHidden()) {
        clearTimer();
        return;
      }
      tick();
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    tick();
    return function() {
      disposed = true;
      clearTimer();
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
      if (controller) {
        try {
          controller.abort();
        } catch (e) {
        }
      }
    };
  }, [key, nonce, active]);
  const current = st.id === key ? st : { id: key, data: null, error: null, loading: true };
  return {
    data: current.data,
    error: current.error,
    loading: !!current.loading && !current.data,
    reload: function() {
      setNonce(function(n) {
        return n + 1;
      });
    }
  };
}
function useCodexQuota(active) {
  const stPair = useState5({ data: null, error: "", loading: false });
  const st = stPair[0];
  const setSt = stPair[1];
  const noncePair = useState5(0);
  const nonce = noncePair[0];
  const setNonce = noncePair[1];
  const forceRef = useRef3(false);
  useEffect5(function() {
    if (!active) return void 0;
    let disposed = false;
    let timer = null;
    let controller = null;
    let inFlight = false;
    const isHidden = function() {
      return typeof document !== "undefined" && document.visibilityState === "hidden";
    };
    const clearTimer = function() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };
    const schedule = function() {
      if (disposed) return;
      clearTimer();
      timer = setTimeout(tick, CODEX_QUOTA_POLL_MS);
    };
    const tick = function() {
      if (disposed || inFlight || isHidden()) return;
      clearTimer();
      inFlight = true;
      controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      const url = CODEX_QUOTA_URL + (forceRef.current ? "?refresh=1" : "");
      forceRef.current = false;
      const init = { credentials: "same-origin", cache: "no-store", headers: { accept: "application/json" } };
      if (controller) init.signal = controller.signal;
      setSt(function(prev) {
        return { data: prev.data, error: "", loading: true };
      });
      fetch(url, init).then(function(res) {
        return res.json().catch(function() {
          return null;
        }).then(function(json) {
          if (!res.ok || !json || json.ok === false) {
            const msg = json && (json.message || json.error);
            throw new Error(msg ? String(msg) : "HTTP " + res.status);
          }
          return json;
        });
      }).then(function(json) {
        if (disposed) return;
        inFlight = false;
        setSt({ data: json, error: "", loading: false });
        schedule();
      }).catch(function(e) {
        if (disposed) return;
        inFlight = false;
        if (e && e.name === "AbortError") return;
        const msg = String(e && e.message || e || "").slice(0, 160);
        setSt(function(prev) {
          return { data: prev.data, error: msg || "unavailable", loading: false };
        });
        schedule();
      });
    };
    const onVisibility = function() {
      if (disposed) return;
      if (isHidden()) {
        clearTimer();
        return;
      }
      tick();
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    tick();
    return function() {
      disposed = true;
      clearTimer();
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
      if (controller) {
        try {
          controller.abort();
        } catch (e) {
        }
      }
    };
  }, [active, nonce]);
  return {
    data: st.data,
    error: st.error,
    loading: st.loading,
    refresh: function(force) {
      forceRef.current = force === true;
      setNonce(function(n) {
        return n + 1;
      });
    }
  };
}
function useRoomStatusSummary(room, anchor, refresh) {
  const [result, set] = useState5(null);
  const url = "/agy-panel/api/rooms/status-summary?anchor=" + encodeURIComponent(anchor || "") + "&room_id=" + encodeURIComponent(room || "");
  useEffect5(function() {
    if (!room && !anchor) return;
    let timer, stopped = false, request;
    function poll() {
      clearTimeout(timer);
      if (request) request.abort();
      if (stopped || document.hidden || document.visibilityState === "hidden") return;
      const current = new AbortController();
      request = current;
      getJsonSameOrigin(url, current.signal).then((data) => {
        if (!current.signal.aborted) set({ url, data });
      }).catch(() => {
        if (!current.signal.aborted) set(null);
      }).finally(() => {
        if (!stopped && !current.signal.aborted) timer = setTimeout(poll, 2e3);
      });
    }
    document.addEventListener("visibilitychange", poll);
    poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
      request?.abort();
      document.removeEventListener("visibilitychange", poll);
    };
  }, [url, refresh]);
  return result?.url === url ? result.data : null;
}

// src/client/direct-dm.js
var import_react6 = __toESM(require("react"), 1);
var useState6 = import_react6.default.useState;
var useEffect6 = import_react6.default.useEffect;
var useRef4 = import_react6.default.useRef;
var DIRECT_DM_EMPLOYEES = ["deepseek", "gemini", "codex", "ds_intranet"];
var DIRECT_DM_LIST_URL = "/agy-panel/api/direct-dm/list";
var DIRECT_DM_ENSURE_URL = "/agy-panel/api/direct-dm/ensure";
var DIRECT_DM_NAMES = MEMBER_DEFAULT_NAMES;
function directDmName(employeeId) {
  return DIRECT_DM_NAMES[employeeId] || String(employeeId || "");
}
function directDmAnchor(employeeId, items) {
  if (employeeId === "gemini") return "direct-gemini";
  if (employeeId === "codex") return "direct-codex";
  if (employeeId === "ds_intranet") return "direct-intranet";
  const list = Array.isArray(items) ? items : [];
  const row = list.find(function(x) {
    return x && x.employee_id === employeeId;
  });
  return row && typeof row.anchor_session_id === "string" ? row.anchor_session_id : "";
}
function useDirectDm(active) {
  const [state, setState] = useState6({ items: [], loading: true, error: "" });
  const [nonce, setNonce] = useState6(0);
  const seqRef = useRef4(0);
  useEffect6(function() {
    if (!active) return void 0;
    const seq = ++seqRef.current;
    Promise.resolve().then(function() {
      return getJsonSameOrigin(DIRECT_DM_LIST_URL);
    }).then(function(json) {
      if (seq !== seqRef.current) return;
      const items = Array.isArray(json && json.items) ? json.items.filter(function(x) {
        return x && DIRECT_DM_EMPLOYEES.includes(x.employee_id);
      }) : [];
      setState({ items, loading: false, error: "" });
    }, function(err) {
      if (seq !== seqRef.current) return;
      const msg = err && typeof err.serverMessage === "string" && err.serverMessage ? err.serverMessage.slice(0, 160) : "";
      setState(function(prev) {
        return { items: prev.items, loading: false, error: msg || "direct-dm-list-failed" };
      });
    });
    return function() {
      seqRef.current += 1;
    };
  }, [active, nonce]);
  const reload = function() {
    setNonce(function(v) {
      return v + 1;
    });
  };
  const ensure = function(employeeId, opts) {
    const body = { employee_id: employeeId };
    if (opts && opts.reset === true) body.reset = true;
    return postJsonRemote(DIRECT_DM_ENSURE_URL, body).then(function(json) {
      if (json && typeof json.anchor_session_id === "string") {
        setState(function(prev) {
          const items = Array.isArray(prev.items) ? prev.items.slice() : [];
          const next = {
            employee_id: employeeId,
            display_name: directDmName(employeeId),
            anchor_session_id: json.anchor_session_id,
            cwd: typeof json.cwd === "string" ? json.cwd : "",
            running: false,
            updated_at: (/* @__PURE__ */ new Date()).toISOString()
          };
          const idx = items.findIndex(function(x) {
            return x && x.employee_id === employeeId;
          });
          if (idx >= 0) items[idx] = Object.assign({}, items[idx], next);
          else items.push(next);
          return Object.assign({}, prev, { items, loading: false, error: "" });
        });
      }
      return json;
    });
  };
  return { items: state.items, loading: state.loading, error: state.error, reload, ensure };
}

// src/client/page-state.js
var useRef5 = import_react7.default.useRef;
var useState7 = import_react7.default.useState;
var useEffect7 = import_react7.default.useEffect;
var memberPanelKey = "ec.group.members.open.v1";
function usePageState(props) {
  const t = props && props.t || translate;
  useLocaleRevision(props.locale);
  const rootRef = useRef5(null);
  const openSession = props.openSession;
  const fillDeepSeekDraft = props.fillDeepSeekDraft;
  const sessionsState = useStd(props, "useSessions", selectSelf, null);
  const statuses = useStd(props, "useSessionStatus", selectSelf, null);
  const workspaces = useStd(props, "useWorkspaces", selectSelf, null);
  const scheme = useStd(props, "useTheme", function(s) {
    return s && s.active ? s.active.colorScheme : "";
  }, "");
  const mobile = typeof props.useMobile === "function" ? !!props.useMobile() : false;
  const known = useKnownBindings();
  const [width, setWidth] = useState7(0);
  const [employee, setEmployee] = useState7(readStoredEmployee);
  const [directDmEmployee, setDirectDmEmployee] = useState7("");
  const [selectedId, setSelectedId] = useState7("");
  const [mobilePage, setMobilePage] = useState7("list");
  const collapsedPair = useState7(readCollapsed);
  const collapsed = collapsedPair[0];
  const setCollapsed = collapsedPair[1];
  const [drawerOpen, setDrawerOpen] = useState7(false);
  const compErrPair = useState7(null);
  const composerError = compErrPair[0];
  const setComposerError = compErrPair[1];
  const actErrPair = useState7(null);
  const actionError = actErrPair[0];
  const setActionError = actErrPair[1];
  const sendPair = useState7("");
  const sendingFor = sendPair[0];
  const setSendingFor = sendPair[1];
  const stopPair = useState7("");
  const stoppingFor = stopPair[0];
  const setStoppingFor = stopPair[1];
  const awaitingPair = useState7(null);
  const awaiting = awaitingPair[0];
  const setAwaiting = awaitingPair[1];
  const modelPair = useState7(readStoredModel);
  const model = modelPair[0];
  const setModel = modelPair[1];
  const focusPair = useState7(0);
  const focusTick = focusPair[0];
  const setFocusTick = focusPair[1];
  const draftTickPair = useState7(0);
  const setDraftTick = draftTickPair[1];
  const scrollPair = useState7(0);
  const scrollReset = scrollPair[0];
  const setScrollReset = scrollPair[1];
  const noticePair = useState7(null);
  const handoffNotice = noticePair[0];
  const setHandoffNotice = noticePair[1];
  const summaryPair = useState7(0);
  const summaryNonce = summaryPair[0];
  const setSummaryNonce = summaryPair[1];
  const [geminiCompactingFor, setGeminiCompactingFor] = useState7({});
  const geminiCompactingRef = useRef5({});
  const [compactNotice, setCompactNotice] = useState7(null);
  const codegraphPending = useRef5(/* @__PURE__ */ new Set());
  const [codegraphBusyFor, setCodegraphBusyFor] = useState7(/* @__PURE__ */ new Set());
  const [codegraphNotice, setCodegraphNotice] = useState7({});
  const remoteDraftTickPair = useState7(0);
  const setRemoteDraftTick = remoteDraftTickPair[1];
  const remoteDraftsRef = useRef5(EcDraftStore("dm:ds_intranet"));
  const [remoteApprovalIntranet, setRemoteApprovalIntranet] = useState7(false);
  const [remoteSendingFor, setRemoteSendingFor] = useState7("");
  const [remoteComposerError, setRemoteComposerError] = useState7(null);
  const [remoteNotice, setRemoteNotice] = useState7(null);
  const remoteCodesRef = useRef5(/* @__PURE__ */ new Map());
  const remoteCodesTickPair = useState7(0);
  const setRemoteCodesTick = remoteCodesTickPair[1];
  const remoteKnownRef = useRef5(/* @__PURE__ */ new Map());
  const remoteHealthHook = useRemoteHealth();
  const remoteHealth = remoteHealthHook.health;
  const healthChecked = remoteHealth.checked === true;
  const healthAvailable = remoteHealth.available === true;
  const remoteConfigured = remoteHealth.configured !== false;
  const directDm = useDirectDm(true);
  const effectiveEmployee = employee === "ds_intranet" && !healthAvailable && !directDmEmployee ? "deepseek" : employee;
  const draftsRef = useRef5(EcDraftStore("dm:gemini"));
  const codexDraftsRef = useRef5(EcDraftStore("dm:codex"));
  const [codexSendingFor, setCodexSendingFor] = useState7("");
  const [codexStoppingFor, setCodexStoppingFor] = useState7("");
  const [codexAwaiting, setCodexAwaiting] = useState7(null);
  const [codexComposerError, setCodexComposerError] = useState7(null);
  const [codexActionError, setCodexActionError] = useState7(null);
  const [codexBindingsVersion, setCodexBindingsVersion] = useState7(0);
  const handoffAbortRef = useRef5(null);
  const handoffTargetRef = useRef5("");
  const employeeRef = useRef5(employee);
  const selectedIdRef = useRef5(selectedId);
  employeeRef.current = effectiveEmployee;
  selectedIdRef.current = selectedId;
  const abortHandoff = function() {
    const token = handoffAbortRef.current;
    handoffAbortRef.current = null;
    if (!token) return;
    token.aborted = true;
    if (token.controller) {
      try {
        token.controller.abort();
      } catch (e) {
      }
    }
  };
  const [groupMode, setGroupMode] = useState7(true);
  const [inboxOpen, setInboxOpen] = useState7(false);
  const [inboxState, setInboxState] = useState7({ items: [], loaded: false, loading: true, error: "" });
  const [inboxNotice, setInboxNotice] = useState7("");
  const [inboxFocus, setInboxFocus] = useState7(null);
  const navigationSeq = useRef5(0);
  useEffect7(() => () => {
    navigationSeq.current++;
  }, []);
  const inboxSeqRef = useRef5(0);
  const inboxFocusSeqRef = useRef5(0);
  const loadInbox = function() {
    const seq = ++inboxSeqRef.current;
    return Promise.resolve().then(function() {
      return getJsonSameOrigin(INBOX_URL);
    }).then(function(json) {
      if (seq !== inboxSeqRef.current) return;
      const items = Array.isArray(json && json.items) ? json.items.filter(function(x) {
        return x && typeof x === "object";
      }) : [];
      setInboxState({ items, loaded: true, loading: false, error: "" });
    }, function(err) {
      if (seq !== inboxSeqRef.current) return;
      const msg = err && typeof err.serverMessage === "string" && err.serverMessage ? err.serverMessage.slice(0, 200) : t("groupInboxLoadFailedShort");
      setInboxState(function(prev) {
        return { items: prev.loaded ? prev.items : [], loaded: prev.loaded, loading: false, error: msg };
      });
    });
  };
  useEffect7(function() {
    let stopped = false;
    let timer = null;
    let inFlight = false;
    const isHidden = function() {
      return typeof document !== "undefined" && document.visibilityState === "hidden";
    };
    const clear = function() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };
    const schedule = function(ms) {
      if (stopped) return;
      clear();
      timer = setTimeout(tick, ms);
    };
    const tick = function() {
      if (stopped) return;
      if (isHidden()) {
        schedule(INBOX_HIDDEN_POLL_MS);
        return;
      }
      if (inFlight) return;
      inFlight = true;
      Promise.resolve(loadInbox()).then(function() {
        inFlight = false;
        if (!stopped) schedule(INBOX_POLL_MS);
      }, function() {
        inFlight = false;
        if (!stopped) schedule(INBOX_POLL_MS);
      });
    };
    const onVisibility = function() {
      if (stopped) return;
      clear();
      if (isHidden()) schedule(INBOX_HIDDEN_POLL_MS);
      else tick();
    };
    tick();
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    return function() {
      stopped = true;
      clear();
      inboxSeqRef.current += 1;
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [props.locale]);
  useEffect7(function() {
    if (!inboxNotice) return void 0;
    const timer = setTimeout(function() {
      setInboxNotice("");
    }, 6e3);
    return function() {
      clearTimeout(timer);
    };
  }, [inboxNotice]);
  useBindingsSummary(!groupMode || !!awaiting || !!sendingFor, summaryNonce);
  const handleRemoteSnapshot = function(json, sid) {
    mergeRemoteKnown(remoteKnownRef.current, json, sid);
    if (pruneRemoteCodes(remoteCodesRef.current, json)) setRemoteCodesTick(function(v) {
      return v + 1;
    });
  };
  const handleRemoteUnavailable = function() {
    remoteHealthHook.hide();
  };
  const remoteHook = useRemoteSnapshot(selectedId, effectiveEmployee, healthAvailable && (!groupMode || remoteKnownRef.current.has(selectedId)), handleRemoteSnapshot, handleRemoteUnavailable);
  const [selectedGroupId, setSelectedGroupId] = useState7("");
  const [groupNonce, setGroupNonce] = useState7(0);
  const [groupPanelOpen, setGroupPanelOpen] = useState7(() => readLocal(memberPanelKey) !== "false");
  const [repoOpen, setRepoOpen] = useState7(false);
  const [roomsNonce, setRoomsNonce] = useState7(0);
  const roomsState = useRoomsSnapshot(true, roomsNonce);
  const [newRoomBusy, setNewRoomBusy] = useState7(false);
  const [pendingNewAnchor, setPendingNewAnchor] = useState7("");
  const reloadRooms = function() {
    setRoomsNonce(function(v) {
      return v + 1;
    });
  };
  const roomMetas = Array.isArray(roomsState.rooms) ? roomsState.rooms : [];
  const roomMetaById = /* @__PURE__ */ new Map();
  const roomMetaByAnchor = /* @__PURE__ */ new Map();
  for (let i = 0; i < roomMetas.length; i++) {
    const rm = roomMetas[i];
    if (!rm || typeof rm.id !== "string") continue;
    roomMetaById.set(rm.id, rm);
    if (typeof rm.anchorSessionId === "string" && rm.anchorSessionId) roomMetaByAnchor.set(rm.anchorSessionId, rm);
  }
  const selectedNativeHint = selectedId && sessionsState && sessionsState.byId ? sessionsState.byId[selectedId] : null;
  const selectedMetaHint = selectedId ? roomMetaByAnchor.get(selectedId) : null;
  const roomTitleHint = selectedMetaHint && (selectedMetaHint.title || selectedMetaHint.name) || selectedNativeHint && (selectedNativeHint.displayTitle || selectedNativeHint.title) || "";
  const groupState = useGroupSnapshot(groupMode, selectedGroupId, groupNonce, selectedId, roomTitleHint);
  const groupSelectedGroup = groupMode && selectedGroupId && groupState.group && groupState.group.id === selectedGroupId ? groupState.group : null;
  useEffect7(function() {
    if (!selectedId || directDmEmployee) return;
    const byAnchor = roomMetaByAnchor.get(selectedId);
    const rid = byAnchor && byAnchor.id ? byAnchor.id : roomIdForAnchor(selectedId);
    if (!rid || selectedGroupId === rid) return;
    if (groupMode && !byAnchor) return;
    setSelectedGroupId(rid);
  }, [selectedId, roomsState.rooms, directDmEmployee, groupMode]);
  useEffect7(function() {
    if (!groupMode) return;
    if (roomsState.loading) return;
    const rooms = (Array.isArray(roomsState.rooms) ? roomsState.rooms : []).filter(function(r) {
      return r && r.id && r.archived !== true;
    });
    if (!rooms.length) return;
    if (selectedGroupId) return;
    const bySel = selectedId ? roomMetaByAnchor.get(selectedId) : null;
    let chosen = bySel || null;
    if (!chosen) {
      const remembered = readLocal(LS_LAST_SESSION);
      if (remembered) chosen = rooms.find(function(r) {
        return r.anchorSessionId === remembered;
      }) || null;
    }
    if (!chosen) chosen = rooms[0];
    setSelectedGroupId(chosen.id);
    if (chosen.anchorSessionId) setSelectedId(chosen.anchorSessionId);
  }, [groupMode, selectedGroupId, roomsState.loading, roomsState.rooms, selectedId]);
  const groupCodesRef = useRef5(/* @__PURE__ */ new Map());
  const groupClaimErrorsRef = useRef5(/* @__PURE__ */ new Map());
  const groupClaimAttemptedRef = useRef5(/* @__PURE__ */ new Set());
  const groupCodesTickPair = useState7(0);
  const setGroupCodesTick = groupCodesTickPair[1];
  const reloadGroups = function() {
    setGroupNonce(function(v) {
      return v + 1;
    });
  };
  const activeRuns = groupActiveRunsOf(groupSelectedGroup);
  const pendingClaims = useRef5(/* @__PURE__ */ new Set());
  const groupRunning = (Array.isArray(groupState.groups) ? groupState.groups : []).some(function(g) {
    return g && (g.activeRunStatus === "running" || g.activeRunStatus === "queued");
  });
  useEffect7(function() {
    const pendingKeys = /* @__PURE__ */ new Set();
    for (const run of activeRuns) {
      if (!Array.isArray(run.members)) continue;
      for (const m of run.members) {
        if (m?.status === "pending_approval" && m.memberId) pendingKeys.add(run.id + "|" + m.memberId);
      }
    }
    pendingClaims.current = pendingKeys;
    let changed = false;
    groupCodesRef.current.forEach(function(v, k) {
      if (!pendingKeys.has(k)) {
        groupCodesRef.current.delete(k);
        changed = true;
      }
    });
    groupClaimErrorsRef.current.forEach(function(v, k) {
      if (!pendingKeys.has(k)) {
        groupClaimErrorsRef.current.delete(k);
        changed = true;
      }
    });
    if (changed) setGroupCodesTick(function(v) {
      return v + 1;
    });
    return () => {
      pendingClaims.current = /* @__PURE__ */ new Set();
    };
  }, [groupMode, groupSelectedGroup]);
  function claimGroupCode(gid, runId, memberId, key) {
    postJsonRemote(GROUP_CLAIM_CODE_URL, { group_id: gid, run_id: runId, member_id: memberId }).then(function(json) {
      if (!pendingClaims.current.has(key)) return;
      if (json && typeof json.code === "string" && json.code) {
        groupCodesRef.current.set(key, { code: json.code, expiresAt: typeof json.expires_at === "string" ? json.expires_at : "", createdAt: Date.now() });
      } else {
        groupClaimErrorsRef.current.set(key, t("groupClaimUnavailable"));
      }
      setGroupCodesTick(function(v) {
        return v + 1;
      });
      reloadGroups();
    }, function(err) {
      if (!pendingClaims.current.has(key)) return;
      groupClaimErrorsRef.current.set(key, remoteErrorText(t, err, "groupClaimUnavailable"));
      setGroupCodesTick(function(v) {
        return v + 1;
      });
    });
  }
  useEffect7(function() {
    if (!groupMode || !groupSelectedGroup || !selectedGroupId) return;
    for (const run of activeRuns) {
      if (!Array.isArray(run.members)) continue;
      run.members.forEach(function(m) {
        if (!m || m.status !== "pending_approval" || !m.memberId) return;
        const key = run.id + "|" + m.memberId;
        if (groupClaimAttemptedRef.current.has(key)) return;
        groupClaimAttemptedRef.current.add(key);
        claimGroupCode(groupSelectedGroup.id, run.id, m.memberId, key);
      });
    }
  }, [groupMode, groupSelectedGroup, selectedGroupId]);
  useEffect7(function() {
    const el = rootRef.current;
    if (!el) return void 0;
    const measure = function() {
      let w = 0;
      try {
        w = el.getBoundingClientRect().width || el.clientWidth || 0;
      } catch (e) {
        w = 0;
      }
      setWidth(function(prev) {
        return Math.abs(prev - w) < 1 ? prev : w;
      });
    };
    measure();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return function() {
        try {
          ro.disconnect();
        } catch (e) {
        }
      };
    }
    if (typeof window !== "undefined") {
      window.addEventListener("resize", measure);
      return function() {
        window.removeEventListener("resize", measure);
      };
    }
    return void 0;
  }, []);
  const mainViewId = currentMainViewSessionId(sessionsState);
  const visible = import_react7.default.useMemo(function() {
    const keepIds = [];
    if (selectedId) keepIds.push(selectedId);
    else if (mainViewId) keepIds.push(mainViewId);
    if (pendingNewAnchor) keepIds.push(pendingNewAnchor);
    for (let i = 0; i < roomMetas.length; i++) {
      const rm = roomMetas[i];
      if (rm && typeof rm.anchorSessionId === "string" && rm.anchorSessionId) keepIds.push(rm.anchorSessionId);
    }
    if (known && typeof known.forEach === "function") {
      known.forEach(function(kb, id) {
        if (id && kb && kb.bound) keepIds.push(id);
      });
    }
    if (remoteKnownRef.current && typeof remoteKnownRef.current.forEach === "function") {
      remoteKnownRef.current.forEach(function(value, id) {
        if (id) keepIds.push(id);
      });
    }
    knownCodexBindings.forEach(function(value, id) {
      if (id) keepIds.push(id);
    });
    const base = filterVisibleSessions(sessionsState, workspaces, keepIds);
    const hidden = Array.isArray(roomsState.hiddenSessionIds) ? roomsState.hiddenSessionIds : [];
    const hiddenSet = new Set(hidden);
    return base.filter(function(s) {
      if (hiddenSet.has(s.id)) return false;
      return true;
    });
  }, [sessionsState, workspaces, selectedId, mainViewId, roomsState.hiddenSessionIds, roomsState.rooms, known, knownBindingsVersion, codexBindingsVersion, pendingNewAnchor]);
  useEffect7(function() {
    if (directDmEmployee) return;
    if (groupMode) return;
    if (groupMode && selectedGroupId) return;
    const selectedLegacyMeta = selectedGroupId ? roomMetaById.get(selectedGroupId) : null;
    if (selectedId && selectedLegacyMeta && selectedLegacyMeta.kind === "legacy-group") return;
    if (pendingNewAnchor && selectedId === pendingNewAnchor) return;
    if (!visible.length) {
      if (selectedId) setSelectedId("");
      return;
    }
    let has = false;
    for (let i = 0; i < visible.length; i++) if (visible[i].id === selectedId) {
      has = true;
      break;
    }
    if (has) return;
    let pick = null;
    for (let i = 0; i < visible.length; i++) {
      const rb = visible[i].retainedBy;
      if (rb && rb.mainView > 0) {
        pick = visible[i];
        break;
      }
    }
    if (!pick) {
      const remembered = readLocal(LS_LAST_SESSION);
      if (remembered) {
        for (let i = 0; i < visible.length; i++) if (visible[i].id === remembered) {
          pick = visible[i];
          break;
        }
      }
    }
    if (!pick) {
      let best = null;
      let bestAt = -Infinity;
      for (let i = 0; i < visible.length; i++) {
        const kb = knownBindings.get(visible[i].id);
        if (!kb || !kb.bound) continue;
        const at = Number(visible[i].updatedAt) || 0;
        if (at > bestAt) {
          bestAt = at;
          best = visible[i];
        }
      }
      pick = best;
    }
    if (!pick) pick = visible[0];
    setSelectedId(pick.id);
  }, [visible, selectedId, pendingNewAnchor, directDmEmployee, groupMode]);
  useEffect7(function() {
    if (!pendingNewAnchor) return;
    if (sessionsState && sessionsState.byId && sessionsState.byId[pendingNewAnchor]) setPendingNewAnchor("");
  }, [sessionsState, pendingNewAnchor]);
  useEffect7(function() {
    if (selectedId) writeLocal(LS_LAST_SESSION, selectedId);
  }, [selectedId]);
  const snap = useSessionSnapshot(selectedId, !!selectedId && !groupMode, { fast: !!awaiting && !groupMode });
  const data = snap.data;
  async function syncCodegraph({ groupId, anchorId }) {
    if (!groupId && !anchorId) return;
    const key = groupId ? "group:" + groupId : "anchor:" + anchorId;
    const pending = codegraphPending.current;
    if (pending.has(key)) return;
    pending.add(key);
    setCodegraphBusyFor(new Set(pending));
    let text, duration = 6e3;
    try {
      const result = await postJsonRemote(
        "/agy-panel/api/fs/codegraph-sync",
        groupId ? { group_id: groupId } : { anchor_session_id: anchorId }
      );
      text = result.summary || t("codegraphDone");
    } catch (err) {
      if (err.code === "CODEGRAPH_NOT_FOUND" || err.status === 503) duration = 12e3;
      text = err.serverMessage || t("codegraphFailed");
    } finally {
      pending.delete(key);
      setCodegraphBusyFor(new Set(pending));
      reloadRooms();
      reloadGroups();
    }
    const notice2 = { text };
    setCodegraphNotice((prev) => ({ ...prev, [key]: notice2 }));
    setTimeout(() => setCodegraphNotice((prev) => {
      if (prev[key] !== notice2) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    }), duration);
  }
  const compactGemini = function(sessionId) {
    const sid = typeof sessionId === "string" ? sessionId : "";
    if (!sid || geminiCompactingRef.current[sid]) return Promise.resolve(null);
    geminiCompactingRef.current[sid] = true;
    setGeminiCompactingFor(function(prev) {
      return Object.assign({}, prev, { [sid]: true });
    });
    setCompactNotice(null);
    const clear = function() {
      delete geminiCompactingRef.current[sid];
      setGeminiCompactingFor(function(prev) {
        const next = Object.assign({}, prev);
        delete next[sid];
        return next;
      });
    };
    return postJson("/agy-panel/api/gemini/compact", { dsh_session_id: sid }).then(function(json) {
      const before = json && json.before_tokens !== void 0 && json.before_tokens !== null && Number.isFinite(Number(json.before_tokens)) ? formatCompactTokens(Number(json.before_tokens)) : "";
      const after = json && json.after_tokens !== void 0 && json.after_tokens !== null && Number.isFinite(Number(json.after_tokens)) ? formatCompactTokens(Number(json.after_tokens)) : "";
      const text = before && after ? t("geminiCompactDone", { before, after }) : t("geminiCompactSuccess");
      setCompactNotice({ sessionId: sid, text, at: Date.now() });
      return json;
    }, function(err) {
      const msg = err && typeof err.serverMessage === "string" && err.serverMessage ? err.serverMessage.slice(0, 300) : t("geminiCompactFailed");
      setCompactNotice({ sessionId: sid, text: msg, at: Date.now() });
      return null;
    }).then(function(result) {
      try {
        setSummaryNonce(function(n) {
          return n + 1;
        });
      } catch (e) {
      }
      try {
        snap.reload();
      } catch (e) {
      }
      try {
        reloadGroups();
      } catch (e) {
      }
      clear();
      return result;
    });
  };
  const codexSnap = useCodexSnapshot(selectedId, !!selectedId && !groupMode && effectiveEmployee === "codex");
  const codexQuotaState = useCodexQuota(true);
  const mode = mobile || width > 0 && width < 600 ? "narrow" : width > 0 && width < 880 ? "mid" : "wide";
  const activeTurn = data && data.active_turn && data.active_turn.status === "running" ? data.active_turn : null;
  const activeSessionId = activeTurn && typeof activeTurn.dsh_session_id === "string" ? activeTurn.dsh_session_id : "";
  const turns = data && Array.isArray(data.turns) ? data.turns : [];
  const runningHere = !!(data && (turns.some(isRunningTurn) || data.status && (data.status.state === "thinking" || data.status.state === "tool") || activeTurn && activeTurn.dsh_session_id === selectedId));
  const occupiedId = activeSessionId;
  const busyOther = !!activeTurn && activeTurn.dsh_session_id !== selectedId;
  const occupiedSession = occupiedId && sessionsState && sessionsState.byId ? sessionsState.byId[occupiedId] : null;
  const busyTitle = occupiedSession ? occupiedSession.displayTitle || occupiedSession.title || occupiedId : occupiedId ? shortId(occupiedId, 16) : "";
  const occupiedVisible = !!occupiedId && visible.some(function(s) {
    return s.id === occupiedId;
  });
  const directItem = directDmEmployee ? (Array.isArray(directDm.items) ? directDm.items : []).find(function(x) {
    return x && x.employee_id === directDmEmployee;
  }) || null : null;
  const selectedBase = selectedId && sessionsState && sessionsState.byId ? sessionsState.byId[selectedId] : null;
  const selected = selectedBase || (directItem && selectedId && directItem.anchor_session_id === selectedId ? { id: selectedId, displayTitle: directItem.display_name || directDmEmployee, title: directItem.display_name || directDmEmployee, cwd: directItem.cwd || "", direct: true } : null);
  const selectedStatus = selected && statuses && typeof statuses.get === "function" ? statuses.get(selected.id) : null;
  const dsStatus = dsCodeOfStatus(selectedStatus);
  const summaryBusy = anyKnownRunning();
  const gemAgg = aggregateGemini(data, activeTurn, summaryBusy);
  const awaitingHere = !!(awaiting && awaiting.sessionId === selectedId);
  const composerErr = composerError && composerError.sessionId === selectedId ? composerError.text : "";
  const actionErr = actionError && actionError.sessionId === selectedId ? actionError.text : "";
  const sendingHere = !!selectedId && sendingFor === selectedId;
  const stoppingHere = !!selectedId && stoppingFor === selectedId;
  const draft = selectedId ? draftsRef.current.get(selectedId) || "" : "";
  const noticeText = handoffNotice && handoffNotice.text ? handoffNotice.text : "";
  const codexRunningHere = !!(codexSnap.data && (codexSnap.data.running === true || Array.isArray(codexSnap.data.turns) && codexSnap.data.turns.some(isRunningTurn)));
  const codexSendingHere = !!selectedId && codexSendingFor === selectedId;
  const codexStoppingHere = !!selectedId && codexStoppingFor === selectedId;
  const codexDraft = selectedId ? codexDraftsRef.current.get(selectedId) || "" : "";
  const codexAwaitingHere = !!(codexAwaiting && codexAwaiting.sessionId === selectedId);
  const now = useNow(!groupMode && (!!activeTurn || runningHere || awaitingHere || codexRunningHere || codexAwaitingHere));
  const codexComposerErr = codexComposerError && codexComposerError.sessionId === selectedId ? codexComposerError.text : "";
  const codexActionErr = codexActionError && codexActionError.sessionId === selectedId ? codexActionError.text : "";
  const remoteData = remoteHook.data;
  const remoteLoading = remoteHook.loading;
  const remoteError = remoteHook.error;
  const remoteCodes = remoteCodesRef.current;
  const remoteDraft = selectedId ? remoteDraftsRef.current.get(selectedId) || "" : "";
  const remoteSendingHere = !!selectedId && remoteSendingFor === selectedId;
  const remoteConn = remoteData && remoteData.connectivity && typeof remoteData.connectivity === "object" ? remoteData.connectivity : null;
  const remoteComposerErr = remoteComposerError && remoteComposerError.sessionId === selectedId ? remoteComposerError.text : "";
  const remoteNoticeText = remoteNotice && remoteNotice.sessionId === selectedId && remoteNotice.text ? remoteNotice.text : "";
  let remoteDisabledReason = "";
  if (!selectedId) remoteDisabledReason = t("placeholderNoSession");
  else if (!remoteConfigured) remoteDisabledReason = t("remoteUnconfiguredHint");
  else if (remoteConn && remoteConn.state === "offline") {
    remoteDisabledReason = typeof remoteConn.error === "string" && remoteConn.error ? remoteConn.error.slice(0, 300) : t("remoteOfflineGeneric");
  }
  let remotePlaceholder = t("remotePlaceholder");
  if (!selectedId) remotePlaceholder = t("placeholderNoSession");
  else if (!remoteConfigured) remotePlaceholder = t("remotePlaceholderUnconfigured");
  else if (remoteConn && remoteConn.state === "offline") remotePlaceholder = t("remotePlaceholderOffline");
  useEffect7(function() {
    if (!awaiting || awaiting.sessionId !== selectedId || !data) return;
    const list = Array.isArray(data.turns) ? data.turns : [];
    const last = list.length ? list[list.length - 1] : null;
    const lastId = last ? String(last.turn_id || "") : "";
    const hasRunning = list.some(isRunningTurn);
    const isNew = list.length > awaiting.beforeCount;
    const lastChanged = !!lastId && lastId !== (awaiting.beforeLastTurnId || "");
    if (hasRunning || isNew || lastChanged) setAwaiting(null);
  }, [data, awaiting, selectedId]);
  useEffect7(function() {
    if (!awaiting) return void 0;
    const target = awaiting;
    const timer = setTimeout(function() {
      setAwaiting(function(a) {
        return a && a.sentAt === target.sentAt ? null : a;
      });
      setComposerError(function(cur) {
        return cur || { sessionId: target.sessionId, text: t("awaitingTimeout") };
      });
    }, 15e3);
    return function() {
      clearTimeout(timer);
    };
  }, [awaiting]);
  useEffect7(function() {
    if (!codexAwaiting || codexAwaiting.sessionId !== selectedId || !codexSnap.data) return;
    const list = Array.isArray(codexSnap.data.turns) ? codexSnap.data.turns : [];
    const last = list.length ? list[list.length - 1] : null;
    const hasRunning = codexSnap.data.running === true || list.some(function(x) {
      return x && x.status === "running";
    });
    const isNew = list.length > codexAwaiting.beforeCount;
    const sameText = !!(last && String(last.user_text || "") === codexAwaiting.text);
    if (hasRunning || isNew || sameText) setCodexAwaiting(null);
  }, [codexSnap.data, codexAwaiting, selectedId]);
  useEffect7(function() {
    if (!codexAwaiting) return void 0;
    const target = codexAwaiting;
    const timer = setTimeout(function() {
      setCodexAwaiting(function(a) {
        return a && a.sentAt === target.sentAt ? null : a;
      });
      setCodexComposerError(function(cur) {
        return cur || { sessionId: target.sessionId, text: t("awaitingTimeout") };
      });
    }, 15e3);
    return function() {
      clearTimeout(timer);
    };
  }, [codexAwaiting]);
  useEffect7(function() {
    if (!selectedId || !codexSnap.data) return;
    if (rememberCodexBinding(selectedId, codexSnap.data.bound === true)) setCodexBindingsVersion(function(v) {
      return v + 1;
    });
  }, [selectedId, codexSnap.data]);
  useEffect7(function() {
    if (!handoffNotice) return void 0;
    const timer = setTimeout(function() {
      setHandoffNotice(null);
    }, 7e3);
    return function() {
      clearTimeout(timer);
    };
  }, [handoffNotice]);
  useEffect7(function() {
    if (!compactNotice) return void 0;
    const timer = setTimeout(function() {
      setCompactNotice(null);
    }, 6e3);
    return function() {
      clearTimeout(timer);
    };
  }, [compactNotice]);
  useEffect7(function() {
    if (handoffTargetRef.current && handoffTargetRef.current === selectedId) {
      handoffTargetRef.current = "";
      return;
    }
    handoffTargetRef.current = "";
    abortHandoff();
  }, [selectedId]);
  useEffect7(function() {
    return function() {
      abortHandoff();
    };
  }, []);
  useEffect7(function() {
    if (directDmEmployee) return;
    if (employee === "ds_intranet" && healthChecked && !healthAvailable) {
      setEmployee("deepseek");
      writeLocal(LS_LAST_EMPLOYEE, "deepseek");
    }
  }, [employee, healthChecked, healthAvailable, directDmEmployee]);
  useEffect7(function() {
    if (!remoteNotice) return void 0;
    const timer = setTimeout(function() {
      setRemoteNotice(null);
    }, REMOTE_NOTICE_MS);
    return function() {
      clearTimeout(timer);
    };
  }, [remoteNotice]);
  useEffect7(function() {
    if (mode !== "mid") setDrawerOpen(false);
  }, [mode]);
  useEffect7(function() {
    if (!drawerOpen || typeof document === "undefined") return void 0;
    const onKey = function(e) {
      if (e && e.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return function() {
      document.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);
  const sessionTitle = selected ? selected.displayTitle || selected.title || shortId(selected.id, 18) : "";
  return {
    setCollapsed,
    selectedGroupId,
    roomMetaById,
    selectedId,
    roomMetaByAnchor,
    t,
    reloadRooms,
    roomTitleHint,
    setSelectedGroupId,
    setSelectedId,
    abortHandoff,
    setGroupMode,
    setDrawerOpen,
    setMobilePage,
    setInboxFocus,
    healthAvailable,
    setEmployee,
    setActionError,
    setInboxOpen,
    loadInbox,
    setInboxNotice,
    inboxFocusSeqRef,
    groupMode,
    effectiveEmployee,
    draftsRef,
    setDraftTick,
    setFocusTick,
    setComposerError,
    setModel,
    codexDraftsRef,
    setCodexComposerError,
    codexSendingFor,
    codexStoppingFor,
    codexRunningHere,
    codexSnap,
    setCodexSendingFor,
    setCodexActionError,
    setCodexAwaiting,
    setScrollReset,
    setCodexStoppingFor,
    setHandoffNotice,
    reloadGroups,
    setSummaryNonce,
    handoffAbortRef,
    handoffTargetRef,
    employeeRef,
    selectedIdRef,
    fillDeepSeekDraft,
    sendingFor,
    awaiting,
    stoppingFor,
    busyOther,
    runningHere,
    turns,
    setSendingFor,
    model,
    setAwaiting,
    snap,
    setStoppingFor,
    remoteDraftsRef,
    setRemoteDraftTick,
    setRemoteComposerError,
    remoteSendingFor,
    remoteConfigured,
    remoteHook,
    remoteConn,
    remoteApprovalIntranet,
    setRemoteSendingFor,
    remoteCodesRef,
    setRemoteCodesTick,
    setRemoteNotice,
    groupSelectedGroup,
    openSession,
    workspaces,
    newRoomBusy,
    setNewRoomBusy,
    setPendingNewAnchor,
    selected,
    remoteKnownRef,
    occupiedId,
    occupiedVisible,
    groupNonce,
    roomsNonce,
    summaryNonce,
    sendingHere,
    remoteSendingHere,
    codexSendingHere,
    codexStoppingHere,
    statuses,
    codexQuotaState,
    gemAgg,
    remoteData,
    remoteHealth,
    scheme,
    dsStatus,
    actionErr,
    noticeText,
    roomMetas,
    directDm,
    directDmEmployee,
    setDirectDmEmployee,
    directItem,
    remoteLoading,
    remoteError,
    remoteCodes,
    remoteDraft,
    setRemoteApprovalIntranet,
    remoteDisabledReason,
    remotePlaceholder,
    remoteComposerErr,
    remoteNoticeText,
    now,
    codexAwaitingHere,
    codexAwaiting,
    codexDraft,
    codexComposerErr,
    codexActionErr,
    scrollReset,
    data,
    busyTitle,
    awaitingHere,
    draft,
    stoppingHere,
    composerErr,
    focusTick,
    mode,
    drawerOpen,
    roomsState,
    codegraphBusyFor,
    codegraphNotice,
    syncCodegraph,
    geminiCompactingFor,
    compactNotice,
    compactGemini,
    known,
    collapsed,
    groupPanelOpen,
    setGroupPanelOpen,
    setRepoOpen,
    groupRunning,
    groupState,
    groupCodesRef,
    groupClaimErrorsRef,
    inboxFocus,
    mobilePage,
    inboxState,
    inboxOpen,
    inboxNotice,
    repoOpen,
    rootRef,
    sessionTitle,
    props,
    navigationSeq
  };
}

// src/client/room-navigation.js
function createRoomNavigation(state) {
  const {
    navigationSeq,
    setCollapsed,
    selectedGroupId,
    roomMetaById,
    selectedId,
    roomMetaByAnchor,
    t,
    reloadRooms,
    roomTitleHint,
    setSelectedGroupId,
    setSelectedId,
    abortHandoff,
    setGroupMode,
    setDrawerOpen,
    setMobilePage,
    setInboxFocus,
    healthAvailable,
    setEmployee,
    setActionError,
    setInboxOpen,
    loadInbox,
    setInboxNotice,
    inboxFocusSeqRef,
    groupMode,
    effectiveEmployee,
    directDm,
    directDmEmployee,
    setDirectDmEmployee,
    snap,
    codexSnap
  } = state;
  const updateCollapsed = function(v) {
    setCollapsed(!!v);
    writeLocal(LS_COLLAPSED, v ? "1" : "0");
  };
  const currentRoomId = function() {
    if (selectedGroupId && (roomMetaById.has(selectedGroupId) || !selectedId)) return selectedGroupId;
    if (selectedId) {
      const byAnchor = roomMetaByAnchor.get(selectedId);
      return byAnchor && byAnchor.id ? byAnchor.id : roomIdForAnchor(selectedId);
    }
    return "";
  };
  const ensureLegacyAnchorFor = function(roomId) {
    const meta = roomMetaById.get(roomId);
    if (meta && meta.anchorSessionId) return Promise.resolve(meta.anchorSessionId);
    return postJsonRemote(ROOM_ANCHOR_URL, { room_id: roomId }).then(function(json) {
      const sid = json && typeof json.anchor_session_id === "string" ? json.anchor_session_id : "";
      if (!sid) throw Object.assign(new Error(t("roomAnchorFailed")), { serverMessage: t("roomAnchorFailed") });
      reloadRooms();
      return sid;
    });
  };
  const applyRoomMode = function(roomId, mode, anchorId, persist) {
    const normalized = normalizeRoomMode(mode) || "group";
    if (!roomId) return Promise.resolve(false);
    navigationSeq.current++;
    setDirectDmEmployee("");
    if (persist) {
      writeRoomMode(roomId, normalized);
      const payload = { room_id: roomId, mode: normalized };
      if (anchorId) payload.anchor_session_id = anchorId;
      if (roomTitleHint) payload.title = roomTitleHint;
      postJsonRemote(ROOM_MODE_URL, payload).then(function() {
        reloadRooms();
      }, function() {
      });
    }
    setSelectedGroupId(roomId);
    if (anchorId) setSelectedId(anchorId);
    else if (normalized === "group") setSelectedId("");
    if (normalized === "group") {
      abortHandoff();
      setGroupMode(true);
      setDrawerOpen(false);
      setMobilePage("chat");
      setInboxFocus(null);
      return Promise.resolve(true);
    }
    let emp = roomModeToEmployee(normalized);
    if (emp === "ds_intranet" && !healthAvailable) emp = "deepseek";
    if (emp === "deepseek" && normalized !== "dm:deepseek") writeRoomMode(roomId, "dm:deepseek");
    if (emp !== "deepseek") abortHandoff();
    setGroupMode(false);
    setEmployee(emp);
    writeLocal(LS_LAST_EMPLOYEE, emp);
    setDrawerOpen(false);
    setMobilePage("chat");
    setActionError(null);
    setInboxFocus(null);
    return Promise.resolve(true);
  };
  const errorTextForRoom = function(e, fallbackKey) {
    const msg = e && typeof e.serverMessage === "string" && e.serverMessage ? e.serverMessage : "";
    return msg || t(fallbackKey || "roomModeFailed");
  };
  const openInbox = function() {
    setInboxOpen(true);
    loadInbox();
  };
  const closeInbox = function() {
    setInboxOpen(false);
  };
  const jumpFromInbox = function(item) {
    setInboxOpen(false);
    setInboxNotice("");
    if (!item || typeof item !== "object") return;
    const gid = typeof item.groupId === "string" ? item.groupId : "";
    const token = inboxFocusSeqRef.current += 1;
    if (item.type === "remote_approval" && item.source === "remote" && !gid) {
      openDirectDm("ds_intranet");
      return;
    }
    if (!gid) {
      setInboxNotice(t("groupInboxJumpMissing"));
      return;
    }
    const meta = roomMetaById.get(gid);
    const anchor = meta && typeof meta.anchorSessionId === "string" ? meta.anchorSessionId : "";
    applyRoomMode(gid, "group", anchor, false).then(function() {
      setInboxFocus({
        kind: "run",
        groupId: gid,
        runId: typeof item.runId === "string" ? item.runId : "",
        memberId: typeof item.memberId === "string" ? item.memberId : "",
        remoteRequestId: typeof item.remoteRequestId === "string" ? item.remoteRequestId : "",
        jumpSeq: token
      });
    });
  };
  function openAfterAnchor(rid, mode, persist) {
    const ticket = ++navigationSeq.current;
    ensureLegacyAnchorFor(rid).then((anchor) => {
      if (ticket === navigationSeq.current) return applyRoomMode(rid, mode, anchor, persist);
    }).catch((e) => {
      if (ticket === navigationSeq.current) setActionError({ sessionId: selectedId, text: errorTextForRoom(e, "roomAnchorFailed") });
    });
  }
  const switchEmployee = function(id) {
    if (id !== "gemini" && id !== "deepseek" && id !== "ds_intranet" && id !== "codex") return;
    if (id === "ds_intranet" && !healthAvailable) return;
    const rid = currentRoomId();
    const meta = rid ? roomMetaById.get(rid) : null;
    if (meta && meta.kind === "legacy-group" && !meta.anchorSessionId) {
      openAfterAnchor(rid, "dm:" + id, true);
      return;
    }
    const anchor = selectedId || meta && meta.anchorSessionId || "";
    applyRoomMode(rid, "dm:" + id, anchor, true);
  };
  const openDirectDm = function(employeeId) {
    if (!DIRECT_DM_EMPLOYEES.includes(employeeId)) return Promise.resolve(false);
    const ticket = ++navigationSeq.current;
    if (employeeId !== (directDmEmployee || "")) abortHandoff();
    setDrawerOpen(false);
    setActionError(null);
    setInboxFocus(null);
    return Promise.resolve().then(function() {
      return directDm.ensure(employeeId);
    }).then(function(info) {
      if (ticket !== navigationSeq.current) return false;
      const anchor = info && typeof info.anchor_session_id === "string" ? info.anchor_session_id : "";
      if (!anchor) throw new Error(t("directDmOpenFailed"));
      setDirectDmEmployee(employeeId);
      setGroupMode(false);
      setSelectedGroupId("");
      setSelectedId(anchor);
      setEmployee(employeeId);
      writeLocal(LS_LAST_EMPLOYEE, employeeId);
      setMobilePage("chat");
      return true;
    }).catch(function(err) {
      if (ticket === navigationSeq.current) setActionError({ sessionId: selectedId, text: errorTextForRoom(err, "directDmOpenFailed") });
      return false;
    });
  };
  const newDirectChat = function() {
    const emp = directDmEmployee || "";
    if (!emp) return Promise.resolve(null);
    if (emp === "deepseek") {
      const ticket = ++navigationSeq.current;
      setActionError(null);
      return Promise.resolve().then(function() {
        return directDm.ensure("deepseek", { reset: true });
      }).then(function(info) {
        if (ticket !== navigationSeq.current) return null;
        const anchor = info && typeof info.anchor_session_id === "string" ? info.anchor_session_id : "";
        if (anchor) setSelectedId(anchor);
        setSelectedGroupId("");
        return info;
      }).catch(function(err) {
        if (ticket === navigationSeq.current) setActionError({ sessionId: selectedId, text: errorTextForRoom(err, "directDmNewFailed") });
        return null;
      });
    }
    if (emp === "gemini") {
      return postJson("/agy-panel/api/gemini/new", { dsh_session_id: selectedId }).then(function(json) {
        if (typeof snap?.reload === "function") snap.reload();
        return json;
      }, function(err) {
        setActionError({ sessionId: selectedId, text: errorTextForRoom(err, "directDmNewFailed") });
        return null;
      });
    }
    if (emp === "codex") {
      return postJsonRemote(CODEX_RESET_URL, { dsh_session_id: selectedId }).then(function(json) {
        if (typeof codexSnap?.reload === "function") codexSnap.reload();
        return json;
      }, function(err) {
        setActionError({ sessionId: selectedId, text: errorTextForRoom(err, "directDmNewFailed") });
        return null;
      });
    }
    return Promise.resolve(null);
  };
  const enterGroupRoom = function(room) {
    if (!room || !room.id) return;
    navigationSeq.current++;
    setDirectDmEmployee("");
    abortHandoff();
    setGroupMode(true);
    setSelectedGroupId(room.id);
    setSelectedId(typeof room.anchorSessionId === "string" ? room.anchorSessionId : "");
    setDrawerOpen(false);
    setMobilePage("chat");
    setInboxFocus(null);
    setActionError(null);
  };
  const selectSession = function(id) {
    if (!id) return;
    if (id !== selectedId) abortHandoff();
    setDrawerOpen(false);
    setActionError(null);
    setInboxFocus(null);
    const localModes = readRoomModes();
    if (String(id).indexOf("room:") === 0) {
      const rid2 = String(id).slice(5);
      const meta = roomMetaById.get(rid2);
      const modeWanted2 = localModes[rid2] || meta && normalizeRoomMode(meta.lastMode) || "group";
      if (modeWanted2.indexOf("dm:") === 0) {
        const anchor = meta && meta.anchorSessionId ? meta.anchorSessionId : "";
        if (anchor) {
          applyRoomMode(rid2, modeWanted2, anchor, false);
        } else {
          openAfterAnchor(rid2, modeWanted2, false);
        }
      } else {
        applyRoomMode(rid2, "group", meta && meta.anchorSessionId || "", false);
      }
      return;
    }
    const byAnchor = roomMetaByAnchor.get(id);
    const rid = byAnchor && byAnchor.id ? byAnchor.id : roomIdForAnchor(id);
    let modeWanted = localModes[rid] || byAnchor && normalizeRoomMode(byAnchor.lastMode) || roomModeFromState(groupMode, effectiveEmployee);
    if (modeWanted.indexOf("dm:") === 0) {
      applyRoomMode(rid, modeWanted, id, false);
    } else {
      applyRoomMode(rid, "group", id, false);
    }
  };
  return {
    currentRoomId,
    applyRoomMode,
    switchEmployee,
    errorTextForRoom,
    selectSession,
    updateCollapsed,
    openInbox,
    closeInbox,
    jumpFromInbox,
    openDirectDm,
    newDirectChat,
    enterGroupRoom
  };
}

// src/client/draft-handoff.js
function handoffTextFromGemini(reply) {
  const body = String(reply === null || reply === void 0 ? "" : reply).replace(/\s+$/, "");
  if (!body.trim()) return "";
  return HANDOFF_GEMINI_HEADER + "\n\n" + body;
}
function mergeDraftText(existing, incoming) {
  const inc = String(incoming === null || incoming === void 0 ? "" : incoming);
  if (!inc) return String(existing || "");
  const prev = String(existing || "");
  if (!prev.trim()) return inc;
  return prev.replace(/\s+$/, "") + "\n\n" + inc;
}
function readNativeDraft(input) {
  try {
    const state = input && input.state;
    if (state && typeof state.getSnapshot === "function") {
      const snap = state.getSnapshot();
      if (snap && typeof snap.draft === "string") return snap.draft;
    }
  } catch (e) {
  }
  return "";
}
function fillDeepSeekDraftWith(resolveSessions, sessionId, text, signal, timing) {
  const retryMs = timing && Number.isFinite(timing.retryMs) ? timing.retryMs : FILL_DRAFT_RETRY_MS;
  const timeoutMs = timing && Number.isFinite(timing.timeoutMs) ? timing.timeoutMs : FILL_DRAFT_TIMEOUT_MS;
  const isAborted = function() {
    return !!(signal && signal.aborted);
  };
  const wait = function(ms) {
    return new Promise(function(resolve) {
      setTimeout(resolve, ms);
    });
  };
  return new Promise(function(resolve) {
    if (!sessionId || typeof text !== "string" || !text) {
      resolve({ status: "aborted", reason: "invalid" });
      return;
    }
    if (isAborted()) {
      resolve({ status: "aborted" });
      return;
    }
    const deadline = Date.now() + timeoutMs;
    let settled = false;
    const finish = function(result) {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    const attempt = async function() {
      if (isAborted()) {
        finish({ status: "aborted" });
        return;
      }
      try {
        const svc = typeof resolveSessions === "function" ? resolveSessions() : null;
        if (svc && typeof svc.scope === "function") {
          const scope = svc.scope(sessionId);
          const conv = scope && typeof scope.get === "function" ? scope.get("conversation") : scope ? scope.conversation : null;
          const input = conv && conv.input && typeof conv.input.for === "function" ? conv.input.for(scope) : null;
          if (input && typeof input.setDraft === "function") {
            if (isAborted()) {
              finish({ status: "aborted" });
              return;
            }
            const existing = readNativeDraft(input);
            if (existing.trim()) {
              if (existing.indexOf(text) !== -1) {
                try {
                  if (typeof input.focus === "function") input.focus();
                } catch (e) {
                }
                finish({ status: "merged", draft: existing, unchanged: true });
                return;
              }
              const merged = existing.replace(/\s+$/, "") + "\n\n" + text;
              input.setDraft(merged);
              try {
                if (typeof input.focus === "function") input.focus();
              } catch (e) {
              }
              finish({ status: "merged", draft: merged });
              return;
            }
            input.setDraft(text);
            try {
              if (typeof input.focus === "function") input.focus();
            } catch (e) {
            }
            finish({ status: "filled", draft: text });
            return;
          }
        }
      } catch (e) {
      }
      if (isAborted()) {
        finish({ status: "aborted" });
        return;
      }
      if (Date.now() >= deadline) {
        finish({ status: "timeout" });
        return;
      }
      await wait(retryMs);
      if (isAborted()) {
        finish({ status: "aborted" });
        return;
      }
      return attempt();
    };
    attempt().catch(function() {
      finish({ status: "timeout" });
    });
  });
}

// src/client/private-actions.js
function createPrivateActions(state) {
  const {
    selectedId,
    draftsRef,
    setDraftTick,
    setFocusTick,
    setComposerError,
    setModel,
    codexDraftsRef,
    setCodexComposerError,
    codexSendingFor,
    codexStoppingFor,
    t,
    codexRunningHere,
    codexSnap,
    setCodexSendingFor,
    setCodexActionError,
    setCodexAwaiting,
    setScrollReset,
    setCodexStoppingFor,
    setHandoffNotice,
    reloadGroups,
    setSummaryNonce,
    abortHandoff,
    handoffAbortRef,
    setEmployee,
    setActionError,
    setDrawerOpen,
    employeeRef,
    selectedIdRef,
    fillDeepSeekDraft,
    sendingFor,
    awaiting,
    stoppingFor,
    busyOther,
    runningHere,
    turns,
    setSendingFor,
    model,
    setAwaiting,
    snap,
    setStoppingFor,
    remoteDraftsRef,
    setRemoteDraftTick,
    setRemoteComposerError,
    remoteSendingFor,
    remoteConfigured,
    remoteHook,
    remoteConn,
    remoteApprovalIntranet,
    setRemoteSendingFor,
    remoteCodesRef,
    setRemoteCodesTick,
    setRemoteNotice,
    directDm,
    setDirectDmEmployee,
    setSelectedId,
    setSelectedGroupId,
    setGroupMode,
    handoffTargetRef
  } = state;
  const changeDraft = function(text) {
    const sid = selectedId;
    if (!sid) return;
    if (text) draftsRef.current.set(sid, text);
    else draftsRef.current.delete(sid);
    setDraftTick(function(v) {
      return v + 1;
    });
  };
  const fillDraft = function(text) {
    const sid = selectedId;
    if (!sid) return;
    const next = String(text || "");
    if (next) draftsRef.current.set(sid, next);
    else draftsRef.current.delete(sid);
    setDraftTick(function(v) {
      return v + 1;
    });
    setFocusTick(function(v) {
      return v + 1;
    });
    setComposerError(null);
  };
  const pickStarter = function(text) {
    const sid = selectedId;
    if (!sid) return;
    const cur = draftsRef.current.get(sid) || "";
    const next = cur.trim() ? cur.replace(/\s+$/, "") + "\n" + text : text;
    draftsRef.current.set(sid, next);
    setDraftTick(function(v) {
      return v + 1;
    });
    setFocusTick(function(v) {
      return v + 1;
    });
  };
  const changeModel = function(v) {
    setModel(v);
    writeLocal(LS_MODEL, v);
  };
  const changeCodexDraft = function(text) {
    const sid = selectedId;
    if (!sid) return;
    if (text) codexDraftsRef.current.set(sid, text);
    else codexDraftsRef.current.delete(sid);
    setDraftTick(function(v) {
      return v + 1;
    });
  };
  const pickCodexStarter = function(text) {
    const sid = selectedId;
    if (!sid) return;
    const cur = codexDraftsRef.current.get(sid) || "";
    const next = cur.trim() ? cur.replace(/\s+$/, "") + "\n" + text : text;
    codexDraftsRef.current.set(sid, next);
    setDraftTick(function(v) {
      return v + 1;
    });
    setFocusTick(function(v) {
      return v + 1;
    });
  };
  const fillCodexDraft = function(text) {
    const sid = selectedId;
    if (!sid) return;
    const next = String(text || "");
    if (next) codexDraftsRef.current.set(sid, next);
    else codexDraftsRef.current.delete(sid);
    setDraftTick(function(v) {
      return v + 1;
    });
    setFocusTick(function(v) {
      return v + 1;
    });
    setCodexComposerError(null);
  };
  const sendCodex = function(payload) {
    const sid = selectedId;
    if (!sid) return Promise.resolve(null);
    if (codexSendingFor === sid || codexStoppingFor === sid) return Promise.resolve(null);
    const opts = payload && typeof payload === "object" ? payload : {};
    const text = typeof opts.text === "string" ? opts.text : codexDraftsRef.current.get(sid) || "";
    if (!text.trim() && !opts.attachments?.length) return Promise.resolve(null);
    if (text.length > MAX_MESSAGE_CHARS) {
      setCodexComposerError({ sessionId: sid, text: t("tooLong") });
      return Promise.resolve(null);
    }
    if (codexRunningHere) return Promise.resolve(null);
    const body = { dsh_session_id: sid, text, sandbox: typeof opts.sandbox === "string" && opts.sandbox ? opts.sandbox : CODEX_DEFAULT_SANDBOX };
    if (opts.attachments?.length) body.attachments = opts.attachments;
    if (typeof opts.model === "string" && opts.model) body.model = opts.model;
    if (typeof opts.effort === "string" && opts.effort) body.effort = opts.effort;
    const beforeCount = codexSnap.data && Array.isArray(codexSnap.data.turns) ? codexSnap.data.turns.length : 0;
    const sentAt = Date.now();
    setCodexSendingFor(sid);
    setCodexComposerError(null);
    setCodexActionError(null);
    return postJson(CODEX_SEND_URL, body).then(function(json) {
      if ((codexDraftsRef.current.get(sid) || "") === text) {
        codexDraftsRef.current.delete(sid);
        setDraftTick(function(v) {
          return v + 1;
        });
      }
      setCodexAwaiting({ sessionId: sid, text, beforeCount, sentAt });
      setCodexSendingFor(function(cur) {
        return cur === sid ? "" : cur;
      });
      setCodexComposerError(null);
      setScrollReset(function(v) {
        return v + 1;
      });
      codexSnap.reload();
      return json;
    }, function(err) {
      setCodexSendingFor(function(cur) {
        return cur === sid ? "" : cur;
      });
      setCodexComposerError({ sessionId: sid, text: codexErrorText(t, err, "sendFailed") });
      return null;
    });
  };
  const stopCodex = function() {
    const sid = selectedId;
    if (!sid || codexStoppingFor === sid) return Promise.resolve(null);
    setCodexStoppingFor(sid);
    setCodexComposerError(null);
    return postJson(CODEX_CANCEL_URL, { dsh_session_id: sid }).then(function(json) {
      setCodexStoppingFor(function(cur) {
        return cur === sid ? "" : cur;
      });
      codexSnap.reload();
      return json;
    }, function(err) {
      setCodexStoppingFor(function(cur) {
        return cur === sid ? "" : cur;
      });
      setCodexComposerError({ sessionId: sid, text: codexErrorText(t, err, "stopFailed") });
      return null;
    });
  };
  const saveCodexSandbox = function(nextSandbox) {
    const sid = selectedId;
    if (!sid || !nextSandbox) return Promise.resolve(null);
    setCodexActionError(null);
    return postJson(CODEX_PREFS_URL, { dsh_session_id: sid, sandbox: nextSandbox }).then(function(json) {
      const labelKey = CODEX_SANDBOX_LABEL_KEYS[nextSandbox] || "codexSandboxWorkspaceWrite";
      setHandoffNotice({
        text: t(json && json.reset_session ? "codexSandboxSavedReset" : "codexSandboxSaved", { mode: t(labelKey) }),
        at: Date.now()
      });
      codexSnap.reload();
      reloadGroups();
      return json;
    }, function(err) {
      setCodexActionError({ sessionId: sid, text: codexErrorText(t, err, "codexSandboxSaveFailed") });
      return null;
    });
  };
  const refreshSummary = function() {
    setSummaryNonce(function(v) {
      return v + 1;
    });
  };
  const transferToDeepSeek = function(replyText) {
    const sid = selectedId;
    const payload = handoffTextFromGemini(replyText);
    if (!sid || !payload) return;
    abortHandoff();
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const token = { controller, aborted: false };
    handoffAbortRef.current = token;
    const signal = controller ? controller.signal : void 0;
    setActionError(null);
    setDrawerOpen(false);
    const isCurrent = function() {
      return handoffAbortRef.current === token && !token.aborted && !(signal && signal.aborted);
    };
    const release = function() {
      if (handoffAbortRef.current === token) handoffAbortRef.current = null;
    };
    const run = async function() {
      let info = null;
      try {
        info = directDm && typeof directDm.ensure === "function" ? await directDm.ensure("deepseek") : null;
      } catch (e) {
        info = null;
      }
      if (!isCurrent()) return;
      const anchor = info && typeof info.anchor_session_id === "string" ? info.anchor_session_id : "";
      if (!anchor) {
        setHandoffNotice({ text: t("handoffFailedBoth"), at: Date.now() });
        release();
        return;
      }
      if (handoffTargetRef && anchor !== selectedIdRef.current) {
        handoffTargetRef.current = anchor;
        setSelectedId(anchor);
      }
      setDirectDmEmployee("deepseek");
      setGroupMode(false);
      setSelectedGroupId("");
      setEmployee("deepseek");
      writeLocal(LS_LAST_EMPLOYEE, "deepseek");
      const stillSameTarget = function() {
        return employeeRef.current === "deepseek" && selectedIdRef.current === anchor;
      };
      let fillPromise;
      try {
        fillPromise = typeof fillDeepSeekDraft === "function" ? fillDeepSeekDraft(anchor, payload, signal) : { status: "timeout", reason: "unavailable" };
      } catch (e) {
        fillPromise = { status: "timeout", reason: "threw" };
      }
      const result = await Promise.resolve(fillPromise).catch(function() {
        return { status: "timeout", reason: "rejected" };
      });
      if (!isCurrent()) return;
      if (result && (result.status === "filled" || result.status === "merged")) {
        if (!stillSameTarget()) {
          release();
          return;
        }
        const key = result.status === "filled" ? "handoffFilled" : result.unchanged ? "handoffAlready" : "handoffMerged";
        setHandoffNotice({ text: t(key), at: Date.now() });
        release();
        return;
      }
      if (!result || result.status !== "timeout") {
        release();
        return;
      }
      if (!stillSameTarget()) {
        release();
        return;
      }
      const fallbackNotice = function(text) {
        if (!isCurrent() || !stillSameTarget()) {
          release();
          return;
        }
        setHandoffNotice({ text, at: Date.now() });
        release();
      };
      let canCopy = false;
      try {
        if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          canCopy = true;
          Promise.resolve(navigator.clipboard.writeText(payload)).then(function() {
            fallbackNotice(t("handoffCopied"));
          }, function() {
            fallbackNotice(t("handoffFailedBoth"));
          });
        }
      } catch (e) {
        canCopy = false;
      }
      if (!canCopy) fallbackNotice(t("handoffFailedBoth"));
    };
    void run();
  };
  const sendMessage = function(attachments) {
    const sid = selectedId;
    if (!sid) return;
    if (sendingFor === sid || awaiting && awaiting.sessionId === sid || stoppingFor === sid) return;
    if (busyOther || runningHere) return;
    const text = draftsRef.current.get(sid) || "";
    if (!text.trim() && !attachments?.length) return;
    if (text.length > MAX_MESSAGE_CHARS) {
      setComposerError({ sessionId: sid, text: t("tooLong") });
      return;
    }
    const beforeCount = turns.length;
    const beforeLastTurnId = turns.length ? String(turns[turns.length - 1].turn_id || "") : "";
    const sentAt = Date.now();
    setSendingFor(sid);
    setComposerError(null);
    const body = { dsh_session_id: sid, text, model };
    if (attachments?.length) body.attachments = attachments;
    return postJson("/agy-panel/api/gemini/send", body).then(function() {
      if ((draftsRef.current.get(sid) || "") === text) draftsRef.current.delete(sid);
      setDraftTick(function(v) {
        return v + 1;
      });
      setAwaiting({ sessionId: sid, beforeCount, beforeLastTurnId, sentAt });
      setSendingFor(function(cur) {
        return cur === sid ? "" : cur;
      });
      refreshSummary();
      snap.reload();
      return true;
    }).catch(function(e) {
      setSendingFor(function(cur) {
        return cur === sid ? "" : cur;
      });
      setComposerError({ sessionId: sid, text: friendlyError(t, e, "sendFailed") });
    });
  };
  const stopTurn = function() {
    const sid = selectedId;
    if (!sid || stoppingFor === sid) return;
    setStoppingFor(sid);
    setComposerError(null);
    postJson("/agy-panel/api/gemini/cancel", { dsh_session_id: sid }).then(function() {
      setStoppingFor(function(cur) {
        return cur === sid ? "" : cur;
      });
      refreshSummary();
      snap.reload();
    }).catch(function(e) {
      setStoppingFor(function(cur) {
        return cur === sid ? "" : cur;
      });
      setComposerError({ sessionId: sid, text: friendlyError(t, e, "stopFailed") });
    });
  };
  const setRemoteDraftFor = function(sid, text) {
    if (!sid) return;
    if (typeof text === "string" && text) remoteDraftsRef.current.set(sid, text);
    else remoteDraftsRef.current.delete(sid);
    setRemoteDraftTick(function(v) {
      return v + 1;
    });
  };
  const setRemoteDraft = function(text) {
    if (selectedId) setRemoteDraftFor(selectedId, text);
  };
  const dismissRemoteComposerError = function() {
    setRemoteComposerError(null);
  };
  const remoteErrorFor = function(err, fallbackKey) {
    return remoteErrorText(t, err, fallbackKey);
  };
  const sendRemote = function() {
    const sid = selectedId;
    if (!sid || remoteSendingFor === sid) return;
    if (!remoteConfigured) {
      setRemoteComposerError({ sessionId: sid, text: t("remoteUnconfiguredHint") });
      remoteHook.reload();
      return;
    }
    if (remoteConn && remoteConn.state === "offline") {
      setRemoteComposerError({
        sessionId: sid,
        text: typeof remoteConn.error === "string" && remoteConn.error ? remoteConn.error.slice(0, 300) : t("remoteOfflineGeneric")
      });
      remoteHook.reload();
      return;
    }
    const text = remoteDraftsRef.current.get(sid) || "";
    if (!text.trim()) return;
    if (text.length > MAX_MESSAGE_CHARS) {
      setRemoteComposerError({ sessionId: sid, text: t("tooLong") });
      return;
    }
    const approval = remoteApprovalIntranet ? "intranet" : "local";
    setRemoteSendingFor(sid);
    setRemoteComposerError(null);
    postJsonRemote(REMOTE_SEND_URL, { dsh_session_id: sid, text, approval }).then(function(json) {
      if ((remoteDraftsRef.current.get(sid) || "") === text) {
        remoteDraftsRef.current.delete(sid);
        setRemoteDraftTick(function(v) {
          return v + 1;
        });
      }
      setRemoteSendingFor(function(cur) {
        return cur === sid ? "" : cur;
      });
      const request = json && json.request && typeof json.request === "object" ? json.request : null;
      const requestId = request && typeof request.id === "string" ? request.id : "";
      if (requestId && typeof json.verification_code === "string" && json.verification_code) {
        const expiresAt = typeof json.expires_at === "string" && json.expires_at ? json.expires_at : request && typeof request.expires_at === "string" ? request.expires_at : "";
        remoteCodesRef.current.set(requestId, { code: json.verification_code, expires_at: expiresAt, createdAt: Date.now() });
        setRemoteCodesTick(function(v) {
          return v + 1;
        });
      }
      if (typeof json.warning === "string" && json.warning) {
        setRemoteNotice({ text: json.warning.slice(0, 300), sessionId: sid, at: Date.now() });
      }
      remoteHook.reload();
    }).catch(function(err) {
      setRemoteSendingFor(function(cur) {
        return cur === sid ? "" : cur;
      });
      setRemoteComposerError({ sessionId: sid, text: remoteErrorFor(err, "remoteSendFailed") });
      if (remoteErrorNeedsRefresh(err)) remoteHook.reload();
    });
  };
  return {
    setRemoteDraft,
    dismissRemoteComposerError,
    sendRemote,
    fillCodexDraft,
    changeCodexDraft,
    sendCodex,
    stopCodex,
    saveCodexSandbox,
    pickCodexStarter,
    fillDraft,
    changeDraft,
    changeModel,
    sendMessage,
    stopTurn,
    pickStarter,
    transferToDeepSeek
  };
}

// src/client/room-actions.js
function createRoomActions(state, navigation) {
  const {
    roomMetaById,
    selectedId,
    selectedGroupId,
    roomTitleHint,
    reloadGroups,
    reloadRooms,
    loadInbox,
    groupSelectedGroup,
    sessionTitle,
    openSession,
    setActionError,
    t,
    abortHandoff,
    roomMetaByAnchor,
    setSelectedId,
    setSelectedGroupId,
    workspaces,
    newRoomBusy,
    setNewRoomBusy,
    groupMode,
    effectiveEmployee,
    setPendingNewAnchor,
    selected,
    remoteKnownRef,
    occupiedId,
    occupiedVisible,
    props,
    navigationSeq,
    setDirectDmEmployee,
    setHandoffNotice
  } = state;
  const { currentRoomId, applyRoomMode, switchEmployee, errorTextForRoom, selectSession, enterGroupRoom } = navigation;
  const enterGroupMode = function() {
    const rid = currentRoomId();
    if (!rid) return;
    const meta = roomMetaById.get(rid);
    const anchor = selectedId || meta && meta.anchorSessionId || "";
    applyRoomMode(rid, "group", anchor, true);
  };
  const withRoomAnchor = function(payload) {
    const body = Object.assign({}, payload || {});
    if (selectedId && typeof body.group_id === "string" && body.group_id.indexOf("r-") === 0 && !body.anchor_session_id) body.anchor_session_id = selectedId;
    if (typeof body.group_id === "string" && body.group_id === selectedGroupId && !body.title && roomTitleHint) body.title = roomTitleHint;
    return body;
  };
  const sendGroupMessage = function(payload) {
    return postJsonRemote(GROUP_SEND_URL, withRoomAnchor(payload)).then(function(json) {
      reloadGroups();
      reloadRooms();
      loadInbox();
      return json;
    });
  };
  const cancelGroupRun = function(runId) {
    const body = { group_id: selectedGroupId };
    if (typeof runId === "string" && runId) body.run_id = runId;
    return postJsonRemote(GROUP_CANCEL_URL, body).then(function(json) {
      reloadGroups();
      reloadRooms();
      loadInbox();
      return json;
    });
  };
  const synthesizeGroupRun = function(payload) {
    return postJsonRemote(GROUP_SYNTHESIZE_URL, payload || {}).then(function(json) {
      reloadGroups();
      return json;
    }, function(err) {
      reloadGroups();
      throw err;
    });
  };
  const updateGroupSettings = function(patch) {
    const payload = Object.assign({ group_id: selectedGroupId, anchor_session_id: selectedId || groupSelectedGroup && groupSelectedGroup.anchorSessionId || "", title: sessionTitle || groupSelectedGroup && groupSelectedGroup.name || "" }, patch || {});
    const url = GROUP_UPDATE_URL;
    return postJsonRemote(url, payload).then(function(json) {
      reloadGroups();
      reloadRooms();
      return json && json.group ? json.group : json;
    });
  };
  const createGroup = function(payload) {
    const body = payload && typeof payload === "object" ? payload : {};
    return postJsonRemote(GROUP_CREATE_URL, { name: body.name, cwd: body.cwd }).then(function(json) {
      const group = json && json.group;
      if (!group || !group.id) throw Object.assign(new Error(t("groupCreateFailed")), { serverMessage: t("groupCreateFailed") });
      reloadRooms();
      reloadGroups();
      enterGroupRoom(group);
      return group;
    });
  };
  const archiveRoom = function(payload) {
    const body = payload && typeof payload === "object" ? payload : {};
    const archived = body.archived === true;
    return postJsonRemote(ROOM_ARCHIVE_URL, { room_id: body.roomId, archived }).then(function(json) {
      reloadRooms();
      reloadGroups();
      setHandoffNotice({ text: t(archived ? "archiveSuccess" : "groupUnarchiveSuccess"), at: Date.now() });
      return json;
    });
  };
  const openGroupHub = function(hubId) {
    try {
      if (typeof openSession === "function" && hubId) openSession(hubId);
    } catch (e) {
    }
  };
  const openGroupMemberDm = function(employeeId) {
    if (employeeId === "gemini" || employeeId === "deepseek" || employeeId === "ds_intranet" || employeeId === "codex") {
      switchEmployee(employeeId);
    }
  };
  const enterNative = function() {
    const sid = selectedId;
    try {
      if (typeof openSession !== "function") throw new Error("openSession unavailable");
      openSession(sid);
      setActionError(null);
    } catch (e) {
      setActionError({ sessionId: sid, text: t("dsOpenFailed") });
    }
  };
  const adoptNativeSession = function(id) {
    if (typeof id === "string" && id) {
      navigationSeq.current++;
      if (id !== selectedId) abortHandoff();
      const byAnchor = roomMetaByAnchor.get(id);
      const rid = byAnchor && byAnchor.id ? byAnchor.id : roomIdForAnchor(id);
      setSelectedId(id);
      if (rid) setSelectedGroupId(rid);
      setActionError(null);
    }
  };
  const newRoom = function(opts) {
    const targetId = opts && opts.workspaceId;
    const target = targetId && workspaces && (workspaces.items || []).find(function(w) {
      return w.workspaceId === targetId;
    });
    if (newRoomBusy) return Promise.resolve(null);
    const ticket = ++navigationSeq.current;
    setNewRoomBusy(true);
    setActionError(null);
    const rid0 = currentRoomId();
    const meta0 = rid0 ? roomMetaById.get(rid0) : null;
    const payload = {};
    const source = targetId ? target && target.sessionIds && target.sessionIds[0] : selectedId;
    if (source) payload.source_session_id = source;
    if (targetId) payload.require_source = true;
    if (!targetId && meta0 && meta0.kind === "legacy-group" && rid0) payload.room_id = rid0;
    const finishNewRoom = function(sid) {
      if (typeof sid !== "string" || !sid) throw Object.assign(new Error(t("roomNewFailed")), { serverMessage: t("roomNewFailed") });
      if (ticket !== navigationSeq.current) {
        reloadRooms();
        setNewRoomBusy(false);
        return sid;
      }
      const newRid = roomIdForAnchor(sid);
      const mode = opts && opts.keepMode === false ? "dm:deepseek" : roomModeFromState(groupMode, effectiveEmployee);
      setPendingNewAnchor(sid);
      writeRoomMode(newRid, mode);
      applyRoomMode(newRid, mode, sid, false);
      reloadRooms();
      setNewRoomBusy(false);
      setActionError(null);
      return sid;
    };
    const failNewRoom = function(e) {
      setNewRoomBusy(false);
      if (ticket === navigationSeq.current) setActionError({ sessionId: selectedId, text: errorTextForRoom(e, "roomNewFailed") });
      return null;
    };
    const cwdHint = selected && selected.cwd || meta0 && meta0.cwd || "";
    let wsId = targetId || "";
    if (!wsId && cwdHint && workspaces && Array.isArray(workspaces.items)) {
      const want = normalizePath(cwdHint);
      for (let i = 0; i < workspaces.items.length; i++) {
        const item = workspaces.items[i];
        if (item && normalizePath(item.path) === want && want) {
          wsId = item.workspaceId;
          break;
        }
      }
    }
    if (!wsId && workspaces && Array.isArray(workspaces.items) && workspaces.items[0] && workspaces.items[0].workspaceId) wsId = workspaces.items[0].workspaceId;
    const createViaHost = function() {
      if (targetId && !source) return Promise.resolve(failNewRoom(new Error(t("roomNewFailed"))));
      return postJsonRemote(ROOM_NEW_URL, payload).then(function(json) {
        return finishNewRoom(json && (json.anchor_session_id || json.session_id));
      }).catch(failNewRoom);
    };
    if (typeof props.createSession === "function" && wsId) {
      return Promise.resolve().then(function() {
        return props.createSession({ workspaceId: wsId });
      }).then(function(sid) {
        const occupied = !sid || sid === selectedId || roomMetaByAnchor.has(sid) || !!(knownBindings.get(sid) && knownBindings.get(sid).bound) || remoteKnownRef.current.has(sid);
        if (occupied) {
          return createViaHost();
        }
        return finishNewRoom(sid);
      }).catch(failNewRoom);
    }
    return createViaHost();
  };
  const newDeepSeek = function() {
    return newRoom();
  };
  const goOccupied = function() {
    if (occupiedId && occupiedVisible) selectSession(occupiedId);
  };
  return {
    newRoom,
    enterNative,
    newDeepSeek,
    adoptNativeSession,
    goOccupied,
    enterGroupMode,
    openGroupHub,
    openGroupMemberDm,
    sendGroupMessage,
    cancelGroupRun,
    synthesizeGroupRun,
    updateGroupSettings,
    createGroup,
    archiveRoom
  };
}

// src/client/room-status.js
var import_react8 = __toESM(require("react"), 1);
var useEffect8 = import_react8.default.useEffect;
function useRoomStatus(state, navigation, rooms) {
  const {
    selectedId,
    groupNonce,
    roomsNonce,
    summaryNonce,
    sendingHere,
    remoteSendingHere,
    codexSendingHere,
    codexStoppingHere,
    t,
    statuses,
    codexQuotaState,
    gemAgg,
    remoteData,
    remoteHealth,
    scheme,
    roomMetaById,
    roomMetaByAnchor,
    workspaces,
    selectedGroupId,
    setGroupMode,
    setSelectedGroupId,
    setSelectedId,
    setDirectDmEmployee
  } = state;
  const { currentRoomId } = navigation;
  void rooms;
  const activity = useRoomStatusSummary(
    currentRoomId(),
    selectedId,
    [groupNonce, roomsNonce, summaryNonce, sendingHere, remoteSendingHere, codexSendingHere, codexStoppingHere].join(":")
  );
  const statusFor = function(id) {
    const state2 = activity?.[id] || (id === "ds_intranet" ? activity?.intranet : null);
    const dot = (level, key) => ({ level, key, label: t(key), spinning: level === "busy" });
    if (id === "ds_intranet" && state2?.pendingApproval) return dot("warn", "remoteStatusPending");
    if (state2?.running || activity?.group?.activeMembers?.includes(id) || id === "codex" && codexSendingHere || id === "gemini" && sendingHere || id === "ds_intranet" && remoteSendingHere) return dot("busy", "dsWorking");
    if (state2?.lastError) return dot("error", "groupStatusFailed");
    if (id === "deepseek") {
      const ds = aggregateDeepSeek([selectedId], statuses);
      return dot(ds.level === "idle" && statuses?.get(selectedId) ? "ok" : ds.level, ds.key);
    }
    if (id === "codex") {
      if (state2?.available === false) return dot("error", "codexStatusUnknown");
      if (state2?.loggedIn === false || state2?.quotaCode === "cli-not-logged-in") return dot("warn", "codexStatusLoggedOut");
      if (state2?.quotaCode === "exhausted") return dot("warn", "codexStatusNoQuota");
      if (state2?.available && state2.loggedIn) return dot("ok", "codexStatusOk");
      if (state2 && !state2.available && !state2.loggedIn && !codexQuotaState.data?.quota?.ok) return dot("idle", "codexStatusUnknown");
      const cs = codexTabStatus(codexQuotaState.error ? null : codexQuotaState.data, null);
      return dot(cs.level, cs.key);
    }
    if (id === "gemini") return state2?.busyOther ? dot("warn", "gsBusy") : state2 ? dot("ok", "gsIdle") : dot(gemAgg.level, gemAgg.key);
    const localTasks = remoteData?.tasks || [];
    const pending = (remoteData?.pending || []).filter((row) => row.caller_session_id === selectedId);
    const ra = aggregateRemote(remoteHealth, remoteData && { ...remoteData, active_count: 0, pending });
    if (localTasks.some((row) => row.state !== "pending" && REMOTE_ACTIVE_STATES.includes(row.state))) return dot("busy", "remoteStatusActive");
    return dot(ra.level, ra.key);
  };
  const schemeClass = scheme === "dark" ? " ec-dark" : scheme === "light" ? " ec-light" : "";
  const activeRoomId = currentRoomId();
  useEffect8(() => {
    postJson("/agy-panel/api/gemini-web/active", { roomId: activeRoomId }).catch(() => {
    });
  }, [activeRoomId]);
  const activeRoomMeta = activeRoomId ? roomMetaById.get(activeRoomId) || (selectedId ? roomMetaByAnchor.get(selectedId) : null) || null : null;
  useEffect8(function() {
    const archived = workspaces && Array.isArray(workspaces.archivedSessionIds) ? workspaces.archivedSessionIds : [];
    if (!archived.length) return;
    const set = new Set(archived);
    const curMeta = selectedGroupId ? roomMetaById.get(selectedGroupId) : null;
    const activeAnchor = selectedId || curMeta && curMeta.anchorSessionId || "";
    if (activeAnchor && set.has(activeAnchor)) {
      setGroupMode(false);
      setSelectedGroupId("");
      setSelectedId("");
      setDirectDmEmployee("");
    }
  }, [workspaces, selectedId, selectedGroupId, roomMetaById, setDirectDmEmployee, setGroupMode, setSelectedGroupId, setSelectedId]);
  return {
    statusFor,
    activeRoomMeta,
    activeRoomId,
    activity,
    schemeClass
  };
}

// src/client/deepseek-embed.js
var import_react10 = __toESM(require("react"), 1);

// src/client/navigation.js
var import_react9 = __toESM(require("react"), 1);
var h2 = import_react9.default.createElement;
var useState8 = import_react9.default.useState;
var useEffect9 = import_react9.default.useEffect;
function GroupGlyph(props) {
  const size = props && props.size || 22;
  return h2(
    "svg",
    { width: size, height: size, viewBox: "0 0 24 24", fill: "none", "aria-hidden": true, className: "ec-group-glyph" },
    h2("circle", { cx: 9, cy: 8.5, r: 3.1, stroke: "currentColor", strokeWidth: 1.7 }),
    h2("path", { d: "M2.8 19c.5-3.2 2.9-5.1 6.2-5.1s5.7 1.9 6.2 5.1", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" }),
    h2("circle", { cx: 17.1, cy: 9.5, r: 2.4, stroke: "currentColor", strokeWidth: 1.6 }),
    h2("path", { d: "M15.2 14.4c2.9.1 4.9 1.6 5.7 4.1", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" })
  );
}
function WorkspaceTopBar(props) {
  const emp = employeeById(props.employee) || EMPLOYEES[0];
  return h2(
    "div",
    { className: "ec-chat-head ec-shell-bar" },
    h2(
      "div",
      { className: "ec-chat-id" },
      props.leading || null,
      h2(Avatar, { kind: props.employee, size: 34, alt: emp.name }),
      h2(
        "div",
        { className: "ec-chat-idcol" },
        h2(
          "div",
          { className: "ec-chat-line" },
          h2("span", { className: "ec-chat-name" }, emp.name),
          props.nameExtra || null,
          props.statusPill || null
        ),
        h2(
          "div",
          { className: "ec-chat-sub" },
          props.title ? h2("span", { className: "ec-chat-title", title: props.title }, props.title) : null,
          props.cwd ? h2("span", { className: "ec-chat-cwd", title: props.cwd }, props.cwd) : null,
          props.subExtra || null
        )
      )
    ),
    h2("div", { className: "ec-chat-actions" }, props.actions || null)
  );
}
function HandoffNotice(props) {
  if (!props.text) return null;
  return h2(
    "div",
    { className: "ec-handoff-note", role: "status" },
    h2("span", { className: "ec-handoff-icon", "aria-hidden": true }, "ⓘ"),
    h2("span", null, props.text)
  );
}
function WorkspaceShell(props) {
  return h2(
    "div",
    { className: "ec-workspace-shell" + (props.className ? " " + props.className : "") },
    props.topbar || null,
    props.notice ? h2(HandoffNotice, { t: props.t, text: props.notice }) : null,
    h2("div", { className: "ec-ws-shell-body" }, props.children)
  );
}
function DeepSeekStatePill(props) {
  const t = props.t;
  const dsStatus = props.dsStatus || { level: "idle", key: "dsIdle" };
  const pillCls = dsStatus.level === "busy" ? "ec-pill--running" : dsStatus.level === "warn" ? "ec-pill--warn" : "ec-pill--idle";
  const dot = dsStatus.level === "busy" ? h2(Spinner) : h2("span", { className: "ec-pill-dot", style: dsStatus.level === "warn" ? { background: "var(--dsw-alias-state-warn-primary)" } : void 0 });
  return h2("span", { className: "ec-pill " + pillCls }, dot, h2("span", null, t(dsStatus.key)));
}
function useSessionCopy(sessionId, id, timeout = 0) {
  const [result, setResult] = useState8(null);
  const attempt = import_react9.default.useRef(0);
  useEffect9(() => {
    setResult(null);
    return () => {
      attempt.current++;
    };
  }, [sessionId, id]);
  useEffect9(() => {
    if (!result || !timeout) return;
    const timer = setTimeout(() => setResult(null), timeout);
    return () => clearTimeout(timer);
  }, [result, timeout]);
  const copy = () => {
    if (!id) return;
    const ticket = ++attempt.current;
    const finish = (ok) => {
      if (attempt.current === ticket) setResult({ sessionId, id, ok });
    };
    return copyText(id).then(() => finish(true), () => finish(false));
  };
  const current = result && result.sessionId === sessionId && result.id === id;
  return { copy, feedback: current ? result.ok ? " ✓" : " ×" : "", failed: current && !result.ok };
}
function SessionChip({ id, label, t }) {
  const { copy, feedback } = useSessionCopy("", id, 1800);
  if (!id) return h2("span", { className: "ec-conv-none" }, t("bindingNone"));
  return h2("button", {
    type: "button",
    className: "ec-conv-chip",
    title: t("copyBinding") + " · " + id,
    onClick: copy
  }, (label ? label + " " : "") + shortId(id, 8) + feedback);
}
function ChatHeader(props) {
  const t = props.t;
  const status = props.status;
  const convId = props.binding?.conversation_id || props.data?.binding?.conversation_id;
  const groupId = props.data?.group_conversation_id;
  const data = props.data || null;
  const session = data && data.session ? data.session : null;
  const cwd = session && session.cwd || props.cwd || "";
  const title = session && (session.title || baseName(session.cwd)) || props.session && (props.session.displayTitle || props.session.title) || baseName(cwd) || "";
  const both = groupId && convId && groupId !== convId;
  const subExtra = [h2(SessionChip, { key: groupId || convId || "empty", t, id: groupId || convId, label: both ? t("sessionGroup") : "" })];
  if (both) subExtra.push(h2(SessionChip, { key: convId, t, id: convId, label: t("sessionPrivate") }));
  if (status?.detail) subExtra.push(h2("span", { key: "detail", className: "ec-chat-detail", title: String(status.detail) }, String(status.detail)));
  return h2(WorkspaceTopBar, {
    t,
    employee: "gemini",
    title,
    cwd,
    nameExtra: [],
    statusPill: h2(PanelStatusDot, {
      t,
      level: status && (status.state === "thinking" || status.state === "tool") ? "busy" : status && status.state === "failed" ? "error" : "ok",
      labelKey: status && status.state === "tool" ? "gsTool" : status && status.state === "thinking" ? "gsThinking" : status && status.state === "failed" ? "gsFailed" : "gsIdle"
    }),
    subExtra,
    actions: []
  });
}
function BusyBanner(props) {
  const t = props.t;
  return h2(
    "div",
    { className: "ec-busy", role: "status" },
    h2("span", { className: "ec-busy-icon", "aria-hidden": true }, "ⓘ"),
    h2("span", null, props.title ? t("busyOther", { title: props.title }) : t("busyOtherUnknown")),
    props.canGo ? h2("button", { type: "button", className: "ec-link-btn", onClick: props.onGo }, t("goView")) : null
  );
}
function WebBridge({ t, roomId, messages, anchor, title }) {
  const [status, setStatus] = useState8({});
  const [panel, show] = useState8("");
  const [notice2, notify] = useState8("");
  const [prompt, setPrompt] = useState8("");
  const [busy, setBusy] = useState8(false);
  const base = "/agy-panel/api/gemini-web/";
  const generation = import_react9.default.useRef(0);
  const pending = import_react9.default.useRef(null);
  function refresh() {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    const apply = (data) => {
      if (!controller.signal.aborted) setStatus(data);
    };
    return getJsonSameOrigin(base + "status", controller.signal).then(apply, () => apply({}));
  }
  useEffect9(() => {
    show("");
    setPrompt("");
    notify("");
    setBusy(false);
    refresh();
    return () => {
      generation.current++;
      pending.current?.abort();
    };
  }, [roomId, anchor]);
  const button2 = (label, onClick, title2) => h2("button", { type: "button", className: "ec-btn", disabled: busy, onClick, title: title2 }, label);
  async function run(action, body = {}) {
    const ticket = ++generation.current;
    const current = () => ticket === generation.current;
    setBusy(true);
    notify("");
    try {
      const result = await postJson(base + action, body);
      if (!current()) return;
      if (result.warning) {
        setPrompt("");
        notify(t("webChrome"));
      } else if (action === "token") {
        try {
          await copyText(result.token);
        } catch {
          if (current()) notify(t("webCopyError"));
          return;
        }
        if (current()) notify(t("webCopied"));
      } else show("");
    } catch (err) {
      if (!current()) return;
      show(action === "token" ? "pair" : "research");
      const code = String(err.code || "");
      notify(t(code.startsWith("CHROME_") ? "webChrome" : /^(INVALID_ROOM|ROOM_)/.test(code) ? "webRoomError" : code === "QUEUE_FULL" ? "webQueueFull" : "webFailed"));
    } finally {
      if (current()) setBusy(false);
    }
  }
  return h2(
    "div",
    { className: "ec-web-row" },
    button2(h2("span", null, h2("span", { className: "ec-web-dot" + (status.running ? " ec-web-dot--on" : ""), "aria-hidden": true }, "● "), t("webResearch")), () => {
      const last = messages?.slice().reverse().find((m) => m.role === "user");
      setPrompt(groupDrafts.get(roomId) || (last?.text || "").slice(0, 1200));
      notify("");
      show("research");
    }),
    button2("⚙", () => {
      refresh();
      notify("");
      show("pair");
    }, t("webPair")),
    panel ? h2(
      "div",
      { className: "ec-web-modal" },
      h2(
        "div",
        { className: "ec-web-box", role: "dialog", "aria-modal": true },
        h2("strong", null, t(panel === "research" ? "webResearch" : "webPair")),
        panel === "research" ? [
          h2("textarea", { value: prompt, onChange: (e) => setPrompt(e.target.value) }),
          button2(t("webOpenDirect"), () => run("open")),
          button2(t("webFill"), () => {
            if (prompt.trim()) run("send-prompt", { roomId, anchor_session_id: anchor, title, prompt, openWindow: true });
          })
        ] : [
          h2("span", null, t("webInstall") + " " + (status.port || "—")),
          button2(t("webCopy"), () => run("token")),
          button2(t("webRotate"), () => run("token", { rotate: true }))
        ],
        h2("span", { role: "status" }, notice2),
        button2(t("webClose"), () => show(""))
      )
    ) : null
  );
}

// src/client/deepseek-embed.js
var h3 = import_react10.default.createElement;
var useState9 = import_react10.default.useState;
var useEffect10 = import_react10.default.useEffect;
var useRef6 = import_react10.default.useRef;
function matchWorkspace(workspaces, cwd) {
  if (!workspaces || !Array.isArray(workspaces.items) || !cwd) return null;
  const want = normalizePath(cwd);
  if (!want) return null;
  for (let i = 0; i < workspaces.items.length; i++) {
    const item = workspaces.items[i];
    if (item && normalizePath(item.path) === want) return item;
  }
  return null;
}
function DeepSeekWorkspace(props) {
  const t = props.t;
  const session = props.session;
  const dsStatus = props.dsStatus || { level: "idle", key: "dsIdle" };
  const error = props.error || "";
  if (!session) {
    return h3(
      "div",
      { className: "ec-ds" },
      h3(
        "div",
        { className: "ec-ds-empty" },
        h3(Avatar, { kind: "deepseek", size: 64, alt: "DeepSeek" }),
        h3("div", { className: "ec-empty-title" }, t("dsEmptyTitle")),
        h3("div", { className: "ec-empty-hint" }, t("dsEmptyHint")),
        h3("button", { type: "button", className: "ec-btn ec-btn--primary", onClick: props.onNew }, "+ " + t("dsNewChat")),
        error ? h3("div", { className: "ec-error-item", role: "alert" }, error) : null
      ),
      h3("div", { className: "ec-ds-note" }, t("dsNote"))
    );
  }
  const ws = matchWorkspace(props.workspaces, session.cwd);
  const pv = session.projectionValues || {};
  let model = "";
  if (typeof pv.model === "string") model = pv.model;
  else if (typeof pv.modelSelection === "string") model = pv.modelSelection;
  else if (typeof pv.selectedModel === "string") model = pv.selectedModel;
  const preset = typeof pv.agentPreset === "string" ? pv.agentPreset : "";
  let modelText = model ? modelDisplay(model) : t("dsModelNative");
  if (preset) modelText += " · " + t("dsPreset") + " " + preset;
  const title = session.displayTitle || session.title || shortId(session.id, 18);
  const rows = [
    { k: "dsState", v: t(dsStatus.key) },
    { k: "dsCwd", v: session.cwd || t("dsNoCwd"), mono: !!session.cwd },
    { k: "dsWorkspace", v: ws ? ws.title || ws.path : t("dsNoWorkspace"), title: ws ? ws.path : "" },
    { k: "dsModel", v: modelText },
    { k: "dsLastActive", v: fmtTime(session.updatedAt) || "—" }
  ];
  return h3(
    "div",
    { className: "ec-ds" },
    h3(
      "div",
      { className: "ec-ds-card" },
      h3(
        "div",
        { className: "ec-ds-head" },
        h3(Avatar, { kind: "deepseek", size: 64, alt: "DeepSeek", dot: { level: dsStatus.level, label: t(dsStatus.key) }, dotSize: 12 }),
        h3(
          "div",
          { className: "ec-ds-name" },
          h3("span", { className: "ec-ds-name-text" }, "DeepSeek"),
          h3(PanelStatusDot, { t, level: dsStatus.level === "busy" ? "busy" : dsStatus.level === "warn" ? "warn" : "ok", labelKey: dsStatus.key || "dsIdle" }),
          h3("span", { className: "ec-chat-sub" }, t("dsWorkbench"))
        )
      ),
      h3("h2", { className: "ec-ds-title" }, title),
      h3("div", { className: "ec-ds-rows" }, rows.map(function(row) {
        return h3(
          "div",
          { key: row.k, className: "ec-ds-row" },
          h3("span", { className: "ec-ds-k" }, t(row.k)),
          h3("span", { className: "ec-ds-v" + (row.mono ? " ec-ds-v--mono" : ""), title: row.title || void 0 }, row.v)
        );
      })),
      h3(
        "div",
        { className: "ec-ds-actions" },
        h3("button", { type: "button", className: "ec-btn ec-btn--primary", onClick: props.onEnter }, t("dsEnterNative")),
        h3("button", { type: "button", className: "ec-btn", onClick: props.onNew }, "+ " + t("dsNewChat"))
      ),
      error ? h3("div", { className: "ec-error-item", role: "alert" }, error) : null
    ),
    h3("div", { className: "ec-ds-note" }, t("dsNote"))
  );
}
var diagErrorQueue = [];
var diagReportTimer = null;
var diagLastActive = null;
var diagPluginNavIntent = null;
function clearDiagReportTimer() {
  if (diagReportTimer) {
    try {
      clearTimeout(diagReportTimer);
    } catch (e) {
    }
    diagReportTimer = null;
  }
}
function setDiagLastActive(value) {
  diagLastActive = value;
}
function setDiagPluginNavIntent(value) {
  diagPluginNavIntent = value;
}
var DIAG_PROBE_MAX_EVENTS = 20;
var diagPanelProbe = {
  installedAt: null,
  seq: 0,
  events: [],
  lastKnown: null,
  lastSelectPanel: null,
  lastSlots: null,
  lastJump: null
};
function diagProbeStack(maxFrames) {
  try {
    const raw = String(new Error().stack || "").split(/\r?\n/).slice(2, 2 + (maxFrames || 10));
    return raw.map(function(s) {
      return String(s).trim().slice(0, 220);
    }).filter(Boolean);
  } catch (e) {
    return [];
  }
}
function diagProbePush(evt) {
  try {
    if (!evt || typeof evt !== "object") return;
    diagPanelProbe.seq += 1;
    const ev = Object.assign({ seq: diagPanelProbe.seq, at: (/* @__PURE__ */ new Date()).toISOString() }, evt);
    diagPanelProbe.events.push(ev);
    if (diagPanelProbe.events.length > DIAG_PROBE_MAX_EVENTS) diagPanelProbe.events.splice(0, diagPanelProbe.events.length - DIAG_PROBE_MAX_EVENTS);
  } catch (e) {
  }
}
function diagProbeSummary() {
  try {
    return {
      installed_at: diagPanelProbe.installedAt,
      active_panel_id: diagPanelProbe.lastKnown,
      last_jump: diagPanelProbe.lastJump,
      events: diagPanelProbe.events.slice(-DIAG_PROBE_MAX_EVENTS)
    };
  } catch (e) {
    return null;
  }
}
function diagProbeLandingSession(resolveWorkspace) {
  try {
    const ws = typeof resolveWorkspace === "function" ? resolveWorkspace() : null;
    if (!ws) return null;
    const sel = ws.selection && typeof ws.selection.getSnapshot === "function" ? ws.selection.getSnapshot() : null;
    if (sel && typeof sel.sessionId === "string" && sel.sessionId) return sel.sessionId;
    if (ws.mainReference && typeof ws.mainReference.sessionId === "string" && ws.mainReference.sessionId) return ws.mainReference.sessionId;
  } catch (e) {
  }
  return null;
}
function installDiagPanelProbe(ctx, resolveWorkspace) {
  let layout = null;
  try {
    layout = ctx && ctx.layout ? ctx.layout : typeof ctx.get === "function" ? ctx.get("layout") : null;
  } catch (e) {
    layout = null;
  }
  diagPanelProbe.installedAt = (/* @__PURE__ */ new Date()).toISOString();
  const disposers = [];
  if (!layout || !layout.panelInfo || typeof layout.panelInfo.subscribe !== "function" || typeof layout.panelInfo.getSnapshot !== "function") {
    diagProbePush({ kind: "probe-unavailable" });
    scheduleDiagReport("panel-probe", 120);
    return function() {
    };
  }
  let prevPanel = null;
  try {
    prevPanel = layout.panelInfo.getSnapshot() && layout.panelInfo.getSnapshot().activePanelId !== void 0 ? layout.panelInfo.getSnapshot().activePanelId : null;
  } catch (e) {
    prevPanel = null;
  }
  diagPanelProbe.lastKnown = prevPanel;
  let savedLast = null;
  try {
    savedLast = typeof localStorage !== "undefined" ? localStorage.getItem("ec.diag.panel.v1") : null;
  } catch (e) {
    savedLast = null;
  }
  diagProbePush({ kind: "probe-install", from: savedLast, to: prevPanel, landing_session_id: diagProbeLandingSession(resolveWorkspace), stack: diagProbeStack(8) });
  if (savedLast === "employees" && prevPanel === null) {
    const jump = {
      at: (/* @__PURE__ */ new Date()).toISOString(),
      from: "employees",
      to: null,
      reason: "reload-after-employees",
      plugin_triggered: false,
      landing_session_id: diagProbeLandingSession(resolveWorkspace),
      stack: diagProbeStack(8)
    };
    diagPanelProbe.lastJump = jump;
    diagProbePush(Object.assign({ kind: "panel-jump" }, jump));
    scheduleDiagReport("panel-jump", 80);
  }
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem("ec.diag.panel.v1", String(prevPanel));
  } catch (e) {
  }
  const onPanelChange = function() {
    let cur = null;
    try {
      const snapNow = layout.panelInfo.getSnapshot();
      cur = snapNow && snapNow.activePanelId !== void 0 ? snapNow.activePanelId : null;
    } catch (e) {
      return;
    }
    if (cur === prevPanel) return;
    const from = prevPanel;
    prevPanel = cur;
    diagPanelProbe.lastKnown = cur;
    const nowMs = Date.now();
    const select = diagPanelProbe.lastSelectPanel;
    const slots = diagPanelProbe.lastSlots;
    const recentSelect = !!(select && nowMs - select.ms <= 1500 && select.to === cur);
    const recentSlots = !!(slots && nowMs - slots.ms <= 1500 && Array.isArray(slots.keys) && slots.keys.indexOf("employees") === -1);
    let reason = "other";
    let stack = diagProbeStack(10);
    let pluginTriggered = false;
    if (from === "employees" && cur === null) {
      if (recentSelect) {
        reason = "selectPanel";
        stack = select.stack || stack;
        pluginTriggered = !!select.pluginTriggered;
      } else if (recentSlots) {
        reason = "retainMainPanels";
        stack = slots.stack || stack;
        pluginTriggered = false;
      } else {
        reason = "unknown";
      }
      const jump = {
        at: (/* @__PURE__ */ new Date()).toISOString(),
        from,
        to: cur,
        reason,
        plugin_triggered: pluginTriggered,
        landing_session_id: diagProbeLandingSession(resolveWorkspace),
        stack,
        ...recentSelect ? { select_stack: select.stack || [], plugin_intent: select.intent || null } : {},
        ...recentSlots ? { main_slots_stack: slots.stack || [], main_keys: slots.keys || [] } : {}
      };
      diagPanelProbe.lastJump = jump;
      diagProbePush(Object.assign({ kind: "panel-jump" }, jump));
      scheduleDiagReport("panel-jump", 60);
    } else {
      diagProbePush({
        kind: "panel-change",
        from,
        to: cur,
        reason: recentSelect ? "selectPanel" : recentSlots ? "main-slots-change" : "other",
        plugin_triggered: recentSelect ? !!select.pluginTriggered : false,
        landing_session_id: diagProbeLandingSession(resolveWorkspace),
        stack: recentSelect ? select.stack || [] : diagProbeStack(6)
      });
    }
    try {
      if (typeof localStorage !== "undefined") localStorage.setItem("ec.diag.panel.v1", String(cur));
    } catch (e) {
    }
  };
  try {
    const unsub = layout.panelInfo.subscribe(onPanelChange);
    if (typeof unsub === "function") disposers.push(unsub);
  } catch (e) {
  }
  try {
    if (typeof layout.selectPanel === "function" && !layout.selectPanel.__ecDiagProbeWrapped) {
      const orig = layout.selectPanel;
      const wrapped = function(panelId) {
        let from = null;
        try {
          const s = layout.panelInfo.getSnapshot();
          from = s && s.activePanelId !== void 0 ? s.activePanelId : null;
        } catch (e) {
          from = null;
        }
        const intent = diagPluginNavIntent && Date.now() - diagPluginNavIntent.atMs <= 1500 ? diagPluginNavIntent.kind : "";
        const rec = { ms: Date.now(), from, to: panelId === void 0 ? null : panelId, stack: diagProbeStack(12), pluginTriggered: !!intent, intent: intent || null };
        diagPanelProbe.lastSelectPanel = rec;
        diagProbePush({ kind: "select-panel-call", from: rec.from, to: rec.to, plugin_triggered: rec.pluginTriggered, reason: rec.intent || void 0, stack: rec.stack });
        return orig.call(this, panelId);
      };
      wrapped.__ecDiagProbeWrapped = true;
      layout.selectPanel = wrapped;
      disposers.push(function() {
        try {
          if (layout.selectPanel === wrapped) layout.selectPanel = orig;
        } catch (e) {
        }
      });
    }
  } catch (e) {
  }
  try {
    if (ctx && ctx.slots && typeof ctx.slots.subscribe === "function") {
      const readKeys = function() {
        try {
          return (ctx.slots.entries("main") || []).map(function(entry) {
            return entry && entry.options ? entry.options.key : null;
          }).filter(function(k) {
            return typeof k === "string";
          });
        } catch (e) {
          return [];
        }
      };
      const initialKeys = readKeys();
      diagPanelProbe.lastSlots = { ms: Date.now(), keys: initialKeys, stack: [] };
      diagProbePush({ kind: "main-slots-initial", keys: initialKeys });
      const unsubSlots = ctx.slots.subscribe("main", function() {
        const keys = readKeys();
        const rec = { ms: Date.now(), keys, stack: diagProbeStack(10) };
        diagPanelProbe.lastSlots = rec;
        diagProbePush({ kind: "main-slots-change", keys, stack: rec.stack });
      });
      if (typeof unsubSlots === "function") disposers.push(unsubSlots);
    }
  } catch (e) {
  }
  scheduleDiagReport("panel-probe", 150);
  return function() {
    for (let i = disposers.length - 1; i >= 0; i--) {
      try {
        disposers[i]();
      } catch (e) {
      }
    }
    diagPanelProbe.lastKnown = null;
  };
}
function pushDiagError(source, err, component) {
  try {
    const msg = err && typeof err.message === "string" && err.message ? err.message : String(err || "");
    if (!msg) return;
    diagErrorQueue.push({
      at: (/* @__PURE__ */ new Date()).toISOString(),
      source: String(source || "client").slice(0, 32),
      message: msg.slice(0, 320),
      component: component ? String(component).slice(0, 48) : void 0
    });
    if (diagErrorQueue.length > 30) diagErrorQueue.splice(0, diagErrorQueue.length - 30);
    scheduleDiagReport("error", 150);
  } catch (e) {
  }
}
function collectEcDomMetrics() {
  if (typeof document === "undefined" || typeof window === "undefined" || typeof window.getComputedStyle !== "function" || typeof document.querySelector !== "function") {
    return [];
  }
  const probes = [
    { key: "native_composer_slot", selector: '[data-slot="conversation.composer.bar"]' },
    { key: "native_composer_card", selector: "[data-composer-card]" },
    { key: "native_composer_dock", selector: "[data-composer-dock]" },
    { key: "ec_native_composer", selector: ".ec-native-composer" },
    { key: "ec_native_card", selector: ".ec-native-composer .ec-composer" },
    { key: "ec_native_input", selector: ".ec-native-composer .ec-native-input" },
    { key: "ec_native_dock", selector: ".ec-native-composer-dock" },
    { key: "ec_remote_card", selector: ".ec-remote-composer .ec-composer" }
  ];
  const out = [];
  for (let i = 0; i < probes.length; i++) {
    const p = probes[i];
    try {
      const el = document.querySelector(p.selector);
      if (!el) {
        out.push({ key: p.key, selector: p.selector, present: false });
        continue;
      }
      const r = typeof el.getBoundingClientRect === "function" ? el.getBoundingClientRect() : null;
      const cs = window.getComputedStyle(el);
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
          caretColor: cs.caretColor
        } : null
      });
    } catch (e) {
    }
  }
  return out;
}
function sendDiagReportNow(reason) {
  if (typeof window === "undefined" || typeof document === "undefined" || typeof window.getComputedStyle !== "function" || typeof fetch !== "function") return;
  try {
    const dark = !!(document.body && document.body.hasAttribute && document.body.hasAttribute("data-ds-dark-theme"));
    const payload = {
      reason: String(reason || "state").slice(0, 32),
      theme: dark ? "dark" : "light",
      viewport: {
        width: Number(window.innerWidth) || 0,
        height: Number(window.innerHeight) || 0,
        dpr: Number(window.devicePixelRatio) || 1
      },
      active: diagLastActive,
      slots: {
        "conversation.composer.bar": !!(document.querySelector && document.querySelector('[data-slot="conversation.composer.bar"]')),
        "ec.root": !!(document.querySelector && document.querySelector(".ec-root"))
      },
      dom_metrics: collectEcDomMetrics(),
      errors: diagErrorQueue.splice(0, diagErrorQueue.length),
      panel_probe: diagProbeSummary()
    };
    const p = fetch(DIAG_REPORT_URL, {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json", "x-dsh-employee-center": "1" },
      body: JSON.stringify(payload)
    });
    if (p && typeof p.catch === "function") p.catch(function() {
    });
  } catch (e) {
  }
}
function scheduleDiagReport(reason, delayMs) {
  if (typeof window === "undefined" || typeof window.getComputedStyle !== "function") return;
  try {
    if (diagReportTimer) {
      clearTimeout(diagReportTimer);
      diagReportTimer = null;
    }
    diagReportTimer = setTimeout(function() {
      diagReportTimer = null;
      sendDiagReportNow(reason);
    }, typeof delayMs === "number" ? delayMs : 350);
  } catch (e) {
  }
}
function DeepSeekFixedChatView(props) {
  return h3(import_react10.default.Fragment, null, props.renderSlot("conversation.session", { view: "chat" }));
}
function isTimelineJumpClick(target) {
  if (!target || typeof target.closest !== "function") return false;
  if (target.closest(".timeline-dock-remove")) return false;
  return !!target.closest(".timeline-dock");
}
function DeepSeekNativeConversation(props) {
  const sessionId = props.sessionId;
  const session = typeof props.useSession === "function" ? props.useSession(function(v) {
    return v;
  }) : null;
  const conversation = typeof props.useConversation === "function" ? props.useConversation(function(v) {
    return v;
  }) : null;
  const blankSummary = typeof props.useSessions === "function" ? props.useSessions(function(s) {
    return s && s.byId ? s.byId[sessionId] && s.byId[sessionId].blank : void 0;
  }) : void 0;
  if (!session || !conversation || typeof props.renderFactorySlot !== "function") {
    return h3("div", { className: "ec-native-status", role: "alert" }, "原生对话接口不可用");
  }
  const active = conversation.activeTargets.size > 0 || !session.blank && !session.awaitingFirstTurn || session.running;
  const shellPhase = active ? "active" : session.promptAttempted ? "engaging" : "blank";
  const settling = shellPhase === "blank" && session.openState === "loading" && blankSummary !== true;
  const hero = shellPhase === "blank" && (session.openState === "open" || blankSummary === true);
  const phase = settling ? "settling" : hero ? "hero" : "active";
  const onPick = typeof props.chooseWorkspace === "function" ? props.chooseWorkspace : function() {
    return Promise.resolve();
  };
  const onNativeClick = function(e) {
    const target = e && e.target ? e.target : null;
    if (!isTimelineJumpClick(target)) return;
    try {
      if (typeof props.openNativeTimeline === "function") props.openNativeTimeline(sessionId);
    } catch (err) {
    }
  };
  return h3(
    "div",
    { className: "ec-native-wrap", "data-native-session": sessionId, onClick: onNativeClick },
    h3(
      "div",
      { className: "ec-native-surface" },
      props.renderFactorySlot("conversation.content", {
        // v12: render DSH's full native InputBar (attachments, slash
        // commands, Plan/Permission chips, native ModelSelect, native
        // VoiceInput, StatsPills + ContextMeter, hero & interaction cards).
        variant: "embedded",
        phase,
        hero,
        onWorkspaceSelected: onPick
      }, { slots: { views: DeepSeekFixedChatView } })
    )
  );
}
function DeepSeekNativeHost(props) {
  const t = props && props.t || translate;
  const sessionId = typeof props.sessionId === "string" ? props.sessionId : "";
  const heldRef = useRef6(null);
  const heldPair = useState9(null);
  const held = heldPair[0];
  const setHeld = heldPair[1];
  useEffect10(function() {
    let active = true;
    let reference = heldRef.current;
    if (!sessionId) {
      if (reference) {
        heldRef.current = null;
        try {
          reference.release();
        } catch (e) {
        }
      }
      setHeld(null);
      return void 0;
    }
    if (!reference || reference.sessionId !== sessionId) {
      if (reference) {
        heldRef.current = null;
        try {
          reference.release();
        } catch (e) {
        }
      }
      try {
        reference = props.retain(sessionId);
        heldRef.current = reference;
      } catch (e) {
        heldRef.current = null;
        setHeld({ sessionId, reference: null, error: String(e && e.message || e) });
        return void 0;
      }
    }
    setHeld({ sessionId, reference, error: null });
    if (reference && reference.ready && typeof reference.ready.then === "function") {
      reference.ready.then(function() {
      }, function(err) {
        if (!active) return;
        setHeld(function(cur) {
          return cur && cur.sessionId === sessionId ? Object.assign({}, cur, { error: String(err && err.message || err || "load failed") }) : cur;
        });
      });
    }
    return function() {
      active = false;
      const ref = heldRef.current;
      if (ref && ref.sessionId === sessionId) {
        heldRef.current = null;
        try {
          if (typeof ref.release === "function") ref.release();
        } catch (e) {
        }
      }
    };
  }, [sessionId]);
  function chooseWorkspace(workspaceId, adopt) {
    if (typeof props.connectWorkspace !== "function") return Promise.reject(new Error("connectWorkspace unavailable"));
    return Promise.resolve(props.connectWorkspace(workspaceId)).then(function(nextId) {
      if (!nextId || nextId === sessionId) return;
      let nextRef = null;
      try {
        nextRef = props.retain(nextId);
      } catch (e) {
        throw e;
      }
      try {
        if (typeof adopt === "function") adopt(nextId);
      } catch (e) {
        try {
          if (nextRef && typeof nextRef.release === "function") nextRef.release();
        } catch (e2) {
        }
        throw e;
      }
      const oldRef = heldRef.current;
      heldRef.current = nextRef;
      setHeld({ sessionId: nextId, reference: nextRef, error: null });
      if (oldRef && oldRef.sessionId !== nextId && typeof oldRef.release === "function") {
        try {
          oldRef.release();
        } catch (e) {
        }
      }
      if (typeof props.onSelectedSession === "function") {
        try {
          props.onSelectedSession(nextId);
        } catch (e) {
        }
      }
    });
  }
  if (!sessionId) return h3("div", { className: "ec-native-empty" }, t("noSessionSelected"));
  if (!held || held.sessionId !== sessionId) return h3("div", { className: "ec-native-status", role: "status" }, t("loading"));
  if (held.error || !held.reference) return h3("div", { className: "ec-errorbar", role: "alert" }, "原生 DeepSeek 会话暂不可用：" + String(held.error || "no reference"));
  if (typeof props.SessionProvider !== "function" || typeof props.renderSlot !== "function") {
    return h3("div", { className: "ec-errorbar", role: "alert" }, "原生 DeepSeek 会话宿主接口不可用");
  }
  return h3(
    "div",
    { className: "ec-native-host", "data-ec-native-host": sessionId },
    h3(
      props.SessionProvider,
      { session: held.reference },
      props.renderSlot("employeeCenter.deepseek.conversation", { chooseWorkspace })
    )
  );
}
function DeepSeekWorkspaceNative(props) {
  const t = props.t;
  const selected = props.session;
  const dsStatus = props.dsStatus || { level: "idle", key: "dsIdle" };
  const title = selected ? selected.displayTitle || selected.title || shortId(selected.id, 18) : "";
  const cwd = selected && selected.cwd ? selected.cwd : "";
  const topbar = h3(WorkspaceTopBar, {
    t,
    employee: "deepseek",
    title,
    cwd,
    statusPill: h3(PanelStatusDot, { t, level: dsStatus.level === "busy" ? "busy" : dsStatus.level === "warn" ? "warn" : "ok", labelKey: dsStatus.key || "dsIdle" }),
    subExtra: h3(SessionChip, { key: selected?.id, t, id: selected?.id }),
    actions: []
  });
  const fallbackCard = function(err, retry) {
    return h3(
      "div",
      { className: "ec-ws-fallback" },
      h3(DeepSeekWorkspace, {
        t,
        session: selected,
        dsStatus,
        workspaces: props.workspaces,
        onEnter: props.onEnter,
        onNew: props.onNew,
        error: null
      }),
      h3(
        "div",
        { className: "ec-errorbar", role: "alert" },
        h3("span", null, t("dsWorkspaceError", { msg: String(err && err.message || err || "") })),
        typeof retry === "function" ? h3("button", { type: "button", className: "ec-link", onClick: retry }, t("retry")) : null
      )
    );
  };
  let content;
  if (!selected) {
    content = h3(
      "div",
      { className: "ec-ds-workspace-empty" },
      h3(Avatar, { kind: "deepseek", size: 64, alt: "DeepSeek" }),
      h3("div", { className: "ec-empty-title" }, t("dsEmptyTitle")),
      h3("div", { className: "ec-empty-hint" }, t("dsEmptyHint")),
      h3("button", { type: "button", className: "ec-btn ec-btn--primary", onClick: props.onNew }, "+ " + t("dsNewChat"))
    );
  } else if (typeof props.renderFactorySlot !== "function") {
    content = fallbackCard(new Error("renderFactorySlot unavailable"));
  } else {
    content = h3(
      EcErrorBoundary,
      { resetKey: selected.id, renderFallback: fallbackCard },
      props.renderFactorySlot("employeeCenter.deepseek.host", {
        sessionId: selected.id,
        onSelectedSession: props.onSelectedSession
      })
    );
  }
  return h3(
    WorkspaceShell,
    { t, className: "ec-dsv2", topbar: props.hideTopbar ? null : topbar, notice: props.notice },
    props.error ? h3("div", { className: "ec-errorbar", style: { margin: "8px 16px 0" }, role: "alert" }, h3("span", null, props.error)) : null,
    content
  );
}
setEcErrorReporter(pushDiagError);

// src/client/workspace-remote.js
var import_react15 = __toESM(require("react"), 1);

// src/client/markdown.js
var import_react11 = __toESM(require("react"), 1);
var h4 = import_react11.default.createElement;
var MAX_DEPTH = 4;
var MAX_CHARS = 1e5;
var MAX_CELLS = 4096;
var fence = /^ {0,3}(```+|~~~+)(.*)$/;
var heading = /^ {0,3}(#{1,6})[ \t]+(.*)$/;
var rule = /^ {0,3}(?:-{3,}|\*{3,}|_{3,})[ \t]*$/;
var quote = /^ {0,3}>[ \t]?/;
var bullet = /^( {0,3})(?:([-*+])|(\d{1,9})\.)[ \t]+(.*)$/;
function splitRow(line) {
  const row = [];
  const s = line.trim();
  let start = s.startsWith("|") ? 1 : 0;
  let ticks = 0;
  for (let i = start; i < s.length; i++) {
    if (s[i] === "\\" && s[i + 1] === "|") {
      i++;
      continue;
    }
    if (s[i] === "`") {
      const at = i;
      while (s[i + 1] === "`") i++;
      const size = i - at + 1;
      if (!ticks || size === ticks) ticks = ticks ? 0 : size;
    } else if (!ticks && s[i] === "|") {
      row.push(s.slice(start, i).trim());
      start = i + 1;
    }
  }
  if (start < s.length) row.push(s.slice(start).trim());
  return row;
}
function tableAt(lines, i) {
  const divider = lines[i + 1];
  if (!divider || !lines[i].includes("|") || !divider.includes("|") || !/^[ |:\t-]+$/.test(divider)) return null;
  const cols = splitRow(divider);
  if (!cols.length || !cols.every((cell) => /^:?-{3,}:?$/.test(cell))) return null;
  const header = splitRow(lines[i]);
  if (header.length !== cols.length) return null;
  const align = cols.map((cell) => cell.endsWith(":") ? cell.startsWith(":") ? "center" : "right" : cell.startsWith(":") ? "left" : null);
  return { type: "table", header, align, rows: [] };
}
function readList(lines, i, depth, budget) {
  const first = bullet.exec(lines[i]);
  const ordered = !!first[3];
  const indent = first[1].length;
  const items = [];
  const padding = " ".repeat(indent + 2);
  while (i < lines.length) {
    const match = bullet.exec(lines[i]);
    if (!match || !!match[3] !== ordered || match[1].length !== indent) break;
    i++;
    const task = /^\[([ xX])\](?:\s+|$)/.exec(match[4]);
    const checked = task ? task[1] !== " " : null;
    const body = [match[4].slice(task ? task[0].length : 0)];
    const nested = [];
    let childIndent = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (!line.trim()) {
        let next = i + 1;
        while (next < lines.length && !lines[next].trim()) next++;
        if (next >= lines.length) break;
        if (!lines[next].startsWith(padding)) {
          if (bullet.test(lines[next])) i = next;
          break;
        }
        if (nested.length) nested.push(...lines.slice(i, next));
        i = next;
        continue;
      }
      const indented = line.startsWith(padding);
      if (!indented && (nested.length || startsBlock(line) || tableAt(lines, i))) break;
      if (indented && (nested.length || startsBlock(line.slice(padding.length)) || tableAt(lines, i))) {
        if (!nested.length) childIndent = line.length - line.trimStart().length;
        nested.push(line.slice(Math.min(childIndent, line.length - line.trimStart().length)));
      } else body.push(line.trimStart());
      i++;
    }
    const children = nested.length ? readBlocks(nested, depth + 1, budget) : [];
    items.push({ text: body.join("\n"), checked, children });
  }
  return { block: { type: "list", ordered, start: ordered ? Number(first[3]) : 1, items }, next: i };
}
function startsBlock(line) {
  return fence.test(line) || heading.test(line) || rule.test(line) || quote.test(line) || bullet.test(line);
}
function readBlocks(lines, depth, budget) {
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const open = fence.exec(line);
    const title = heading.exec(line);
    if (open) {
      const close = new RegExp("^ {0,3}" + open[1][0] + "{" + open[1].length + ",}[ \\t]*$");
      const start = ++i;
      while (i < lines.length && !close.test(lines[i])) i++;
      blocks.push({ type: "code", lang: open[2].trim().split(/\s+/, 1)[0], text: lines.slice(start, i).join("\n") });
      i++;
    } else if (title) {
      blocks.push({ type: "heading", level: title[1].length, text: title[2].trimEnd().replace(/(?<=[ \t])#+$/, "").trimEnd() });
      i++;
    } else if (rule.test(line)) {
      blocks.push({ type: "hr" });
      i++;
    } else if (depth < MAX_DEPTH && quote.test(line)) {
      const inner = [];
      while (i < lines.length && quote.test(lines[i])) inner.push(lines[i++].replace(quote, ""));
      blocks.push({ type: "blockquote", blocks: readBlocks(inner, depth + 1, budget) });
    } else if (depth < MAX_DEPTH && bullet.test(line)) {
      const list = readList(lines, i, depth, budget);
      blocks.push(list.block);
      i = list.next;
    } else {
      const table = tableAt(lines, i);
      if (table) {
        const width = table.header.length;
        budget.cells -= width;
        i += 2;
        while (i < lines.length && lines[i].includes("|") && !startsBlock(lines[i])) {
          budget.cells -= width;
          if (budget.cells < 0) break;
          const row = splitRow(lines[i++]).slice(0, width);
          while (row.length < width) row.push("");
          table.rows.push(row);
        }
        if (budget.cells < 0) break;
        blocks.push(table);
      } else {
        const start = i++;
        while (i < lines.length && lines[i].trim() && !startsBlock(lines[i]) && !tableAt(lines, i)) i++;
        blocks.push({ type: "paragraph", text: lines.slice(start, i).join("\n") });
      }
    }
  }
  return blocks;
}
function parseMarkdownBlocks(text) {
  const source = String(text ?? "").replace(/\r\n?/g, "\n");
  const literal = () => [{ type: "literal", text: source }];
  if (source.length > MAX_CHARS) return literal();
  const lines = source.split("\n");
  if (lines.length > 3e3) return literal();
  const budget = { cells: MAX_CELLS };
  const blocks = readBlocks(lines, 0, budget);
  return budget.cells < 0 ? literal() : blocks;
}
function readLink(line, start, options) {
  const end = Math.min(line.length, start + 4096);
  let mid = start + 1;
  while (mid < end && line[mid] !== "]" && line[mid] !== "[") mid++;
  if (mid === start + 1 || line[mid] !== "]" || line[mid + 1] !== "(") return null;
  let depth = 1;
  for (let i = mid + 2; i < end; i++) {
    if (line[i] === "(") depth++;
    if (line[i] !== ")") continue;
    depth--;
    if (depth) continue;
    const label = line.slice(start + 1, mid);
    const target = line.slice(mid + 2, i).trim();
    let node = { type: "text", text: line.slice(start, i + 1) };
    if (/^file:\/\//i.test(target) && options.allowFileReveal) {
      node = { type: "file", label, rawPath: target, displayPath: decodeRevealDisplay(target) };
    } else if (/^https?:\/\/[^\s<>"']+$/i.test(target)) {
      node = { type: "extlink", label, href: target };
    }
    return { node, next: i + 1 };
  }
  return null;
}
var formats = { "***": "boldItalic", "**": "strong", "__": "strong", "*": "em", "_": "em", "~~": "del" };
var bareUrl = /https?:\/\/[^\s<>"'`，。；：！？、（）【】「」]+/iy;
function inlineLine(line, options, result) {
  const stack = [];
  let out = result;
  let plain = "";
  function flush() {
    if (!plain) return;
    if (options.members?.length && plain.includes("@")) {
      for (const seg of groupMentionSegments(plain, options.members)) out.push(seg);
    } else out.push({ type: "text", text: plain });
    plain = "";
  }
  let i = 0;
  while (i < line.length) {
    const ch = line[i];
    if (ch === "\\" && /[\\`*_{}\[\]()#+\-.!~|]/.test(line[i + 1])) {
      plain += line[i + 1];
      i += 2;
      continue;
    }
    if (ch === "`") {
      const mark = line[i + 1] === "`" ? "``" : "`";
      const start = i + mark.length;
      const end = line.indexOf(mark, start);
      if (end > start) {
        flush();
        const inner = line.slice(start, end);
        const text = options.table ? inner.replace(/\\\|/g, "|") : inner;
        out.push(options.allowFileReveal && isLocalFilePathText(text) ? { type: "file", label: text, rawPath: text, displayPath: text } : { type: "code", text });
        i = end + mark.length;
        continue;
      }
      plain += mark;
      i = start;
      continue;
    }
    if (ch === "[") {
      const link = readLink(line, i, options);
      if (link) {
        flush();
        out.push(link.node);
        i = link.next;
        continue;
      }
    }
    if (ch === "h" || ch === "H") {
      bareUrl.lastIndex = i;
      const match = bareUrl.exec(line);
      if (match) {
        let end = bareUrl.lastIndex;
        const mark = stack.at(-1)?.mark;
        if (mark && line.startsWith(mark, end - mark.length)) end -= mark.length;
        while (end > i && /[.,;:!?)\]}，。；：！？）】]/.test(line[end - 1])) end--;
        const href = line.slice(i, end);
        if (/^https?:\/\/./i.test(href)) {
          flush();
          out.push({ type: "extlink", label: href, href });
          i = end;
          continue;
        }
      }
    }
    if (ch === "*" || ch === "_" || ch === "~") {
      let size = 1;
      while (line[i + size] === ch) size++;
      const prev = line[i - 1] || "";
      const next = line[i + size] || "";
      const top = stack.at(-1);
      const canClose = prev && !/\s/.test(prev) && !(ch === "_" && /[a-z0-9]/i.test(next));
      if (canClose && top && size <= 3 && line.startsWith(top.mark, i)) {
        flush();
        stack.pop();
        top.parent.push({ type: formats[top.mark], children: out });
        out = top.parent;
        i += top.mark.length;
        continue;
      }
      const mark = line.slice(i, i + size);
      if (formats[mark] && stack.length < MAX_DEPTH && next && !/\s/.test(next) && !(ch === "_" && /[a-z0-9]/i.test(prev))) {
        flush();
        stack.push({ parent: out, mark });
        out = [];
      } else plain += mark;
      i += size;
      continue;
    }
    plain += ch;
    i++;
  }
  flush();
  while (stack.length) {
    const { parent, mark } = stack.pop();
    const tail = parent.at(-1);
    if (tail?.type === "text") tail.text += mark;
    else parent.push({ type: "text", text: mark });
    for (const node of out) {
      if (node.type === "text" && parent.at(-1).type === "text") parent.at(-1).text += node.text;
      else parent.push(node);
    }
    out = parent;
  }
}
function parseMarkdownInline(text, options = {}) {
  const source = String(text ?? "");
  if (source.length > MAX_CHARS) return [{ type: "text", text: source }];
  const result = [];
  const lines = source.split("\n");
  for (const [index, line] of lines.entries()) {
    if (index) result.push({ type: "br" });
    inlineLine(line, options, result);
  }
  return result;
}
function MarkdownCodeBlock({ t, block }) {
  const [copied, setCopied] = import_react11.default.useState(false);
  const timer = import_react11.default.useRef(null);
  const generation = import_react11.default.useRef(0);
  import_react11.default.useEffect(() => {
    setCopied(false);
    return () => {
      generation.current++;
      clearTimeout(timer.current);
    };
  }, [block.text]);
  async function copy() {
    const id = ++generation.current;
    clearTimeout(timer.current);
    try {
      await copyText(block.text);
      if (id !== generation.current) return;
      setCopied(true);
      timer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      if (id === generation.current) setCopied(false);
    }
  }
  return h4(
    "div",
    { className: "ec-md-fence" },
    h4(
      "div",
      { className: "ec-md-code-head" },
      h4("span", { className: "ec-md-code-lang" }, block.lang || "code"),
      h4("button", { type: "button", className: "ec-md-code-copy", onClick: copy }, t(copied ? "copied" : "copy"))
    ),
    h4("pre", { className: "ec-md-pre" }, h4("code", { className: "ec-md-code" }, block.text))
  );
}
function renderInline(nodes, ctx) {
  return nodes.map((node, key) => {
    switch (node.type) {
      case "text":
        return node.text;
      case "br":
        return h4("br", { key });
      case "code":
        return h4("code", { key, className: "ec-md-inline" }, node.text);
      case "mention":
        return h4("span", { key, className: "ec-group-mention" }, node.text);
      case "extlink":
        return h4("a", { key, className: "ec-ext-link", href: node.href, target: "_blank", rel: "noopener noreferrer" }, node.label);
      case "file":
        return h4("button", {
          key,
          type: "button",
          className: "ec-file-link",
          title: ctx.t("groupRevealTitle", { path: node.displayPath }),
          onClick(event) {
            event?.preventDefault?.();
            event?.stopPropagation?.();
            return ctx.reveal(node.rawPath);
          }
        }, node.label);
      case "boldItalic":
        return h4("strong", { key }, h4("em", null, renderInline(node.children, ctx)));
      default:
        return h4(node.type, { key }, renderInline(node.children, ctx));
    }
  });
}
function renderBlocks(blocks, ctx) {
  const inline = (text, options = ctx) => renderInline(parseMarkdownInline(text, options), ctx);
  return blocks.map((block, key) => {
    switch (block.type) {
      case "literal":
        return h4("div", { key, className: "ec-md-literal" }, block.text);
      case "heading":
        return h4("h" + block.level, { key }, inline(block.text));
      case "hr":
        return h4("hr", { key });
      case "blockquote":
        return h4("blockquote", { key }, renderBlocks(block.blocks, ctx));
      case "code":
        return h4(MarkdownCodeBlock, { key, t: ctx.t, block });
      case "list":
        return h4(
          block.ordered ? "ol" : "ul",
          { key, start: block.ordered ? block.start : void 0 },
          block.items.map((item, index) => h4(
            "li",
            { key: index, className: item.checked === null ? void 0 : "ec-md-task" },
            item.checked === null ? null : h4("input", { type: "checkbox", checked: item.checked, disabled: true, readOnly: true }),
            inline(item.text),
            renderBlocks(item.children, ctx)
          ))
        );
      case "table": {
        const cellOptions = { ...ctx, table: true };
        const row = (cells, index, tag) => h4("tr", { key: index }, cells.map((cell, col) => h4(tag, { key: col, style: { textAlign: block.align[col] || "left" } }, inline(cell, cellOptions))));
        return h4(
          "div",
          { key, className: "ec-md-table-wrap" },
          h4(
            "table",
            { className: "ec-md-table" },
            h4("thead", null, row(block.header, 0, "th")),
            h4("tbody", null, block.rows.map((cells, index) => row(cells, index, "td")))
          )
        );
      }
      default:
        return h4("p", { key }, inline(block.text));
    }
  });
}
function MarkdownContent(props) {
  const { t, mentionMembers, revealContext, onRevealPath, maxChars = REMOTE_FOLD_CHARS, maxLines = REMOTE_FOLD_LINES } = props;
  const [expanded, setExpanded] = import_react11.default.useState(false);
  const [error, setError] = import_react11.default.useState("");
  const text = String(props.text ?? "");
  const long = props.collapsible && remoteNeedsFold(text, maxChars, maxLines);
  const folded = long && !expanded;
  const shown = folded ? remoteFoldPreview(text, maxChars, maxLines).slice(0, -1).slice(0, maxChars) : text;
  const blocks = import_react11.default.useMemo(() => parseMarkdownBlocks(shown), [shown]);
  async function reveal(path) {
    setError("");
    try {
      if (onRevealPath) await onRevealPath(path);
      else await revealPath(path, revealContext);
    } catch (err) {
      setError(revealErrorText(t, err));
    }
  }
  const content = import_react11.default.useMemo(() => renderBlocks(blocks, {
    t,
    members: mentionMembers,
    allowFileReveal: !!(revealContext || onRevealPath),
    reveal
  }), [blocks, t, mentionMembers, onRevealPath, !!revealContext, revealContext?.groupId, revealContext?.anchorId]);
  return h4(
    import_react11.default.Fragment,
    null,
    h4("div", { className: "ec-md" + (props.className ? " " + props.className : "") }, content, folded ? "…" : null),
    error ? h4("div", { className: "ec-note ec-group-reveal-error", role: "alert" }, error) : null,
    long ? h4("button", {
      type: "button",
      className: "ec-link ec-remote-fold",
      "aria-expanded": expanded,
      onClick: () => setExpanded((value) => !value)
    }, t(expanded ? "remoteFoldCollapse" : "remoteFoldExpand")) : null
  );
}

// src/client/turn-stream.js
var import_react12 = __toESM(require("react"), 1);
var h5 = import_react12.default.createElement;
var useState10 = import_react12.default.useState;
var useEffect11 = import_react12.default.useEffect;
var useRef7 = import_react12.default.useRef;
function isGroupTurn(turn) {
  return !!(turn && (turn.source === "group" || turn.meta?.source === "group" || parseGroupSyncPrompt(turn.user_text)));
}
function cleanGroupTurnPrompt(raw) {
  let s = visibleDmText(String(raw || ""));
  const parsed = parseGroupSyncPrompt(s);
  if (parsed && typeof parsed.body === "string" && parsed.body.trim()) s = parsed.body;
  s = s.replace(/^\[群聊设定[^\]]*\][\s\S]*?(?:\n\n|$)/, "").replace(/^\[人设\][\s\S]*?(?:\n\n|$)/, "").trim();
  return s || "（群聊消息）";
}
function turnTimestampMs(turn) {
  if (!turn || typeof turn !== "object") return 0;
  const ms = Date.parse(turn.started_at || turn.created_at || turn.finished_at || "");
  return Number.isFinite(ms) ? ms : 0;
}
function mergeStreamTurns(turns, groupTurns) {
  const merged = [];
  const seenRefs = /* @__PURE__ */ new Set();
  const seenIds = /* @__PURE__ */ new Set();
  const seenRuns = /* @__PURE__ */ new Set();
  const add = function(turn) {
    if (!turn || typeof turn !== "object" || seenRefs.has(turn)) return;
    const tid = typeof turn.turn_id === "string" && turn.turn_id ? turn.turn_id : typeof turn.id === "string" && turn.id ? turn.id : "";
    const rid = isGroupTurn(turn) && typeof turn.run_id === "string" && turn.run_id ? turn.run_id : "";
    if (tid && seenIds.has(tid)) return;
    if (rid && seenRuns.has(rid)) return;
    seenRefs.add(turn);
    if (tid) seenIds.add(tid);
    if (rid) seenRuns.add(rid);
    merged.push({ turn, ts: turnTimestampMs(turn), order: merged.length });
  };
  if (Array.isArray(turns)) turns.forEach(add);
  if (Array.isArray(groupTurns)) groupTurns.forEach(add);
  merged.sort(function(a, b) {
    return a.ts !== b.ts ? a.ts - b.ts : a.order - b.order;
  });
  return merged.map(function(x) {
    return x.turn;
  });
}
function SharedTurnBubble(props) {
  const assistantProps = { key: "assistant", className: props.assistantClassName || "ec-assistant" };
  if (props.turnStatus) assistantProps["data-turn-status"] = props.turnStatus;
  const avatarTag = props.avatarTag || "div";
  return h5(
    import_react12.default.Fragment,
    null,
    h5(
      "div",
      { key: "user", className: props.userRowClassName || "ec-user-row" },
      h5("div", { className: props.userBubbleClassName || "ec-user-bubble" }, props.userContent, h5(MessageAttachments, props))
    ),
    h5(
      "div",
      assistantProps,
      h5(avatarTag, { className: "ec-assistant-av" }, h5(Avatar, { kind: props.avatarKind, size: 28, alt: props.avatarAlt })),
      h5("div", { className: props.assistantBodyClassName || "ec-assistant-body" }, props.children)
    )
  );
}
function SharedTurnStream(props) {
  const t = props.t;
  const scrollRef = useRef7(null);
  const nearRef = useRef7(true);
  const jumpPair = useState10(false);
  const showJump = jumpPair[0];
  const setShowJump = jumpPair[1];
  const followAlways = props.mode === "always";
  const scrollToBottom = function(smooth) {
    const el = scrollRef.current;
    if (!el) return;
    if (smooth) {
      try {
        el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
      } catch (e) {
        el.scrollTop = el.scrollHeight;
      }
      return;
    }
    try {
      const top = typeof el.scrollHeight === "number" ? el.scrollHeight : 0;
      if (typeof el.scrollTo === "function") el.scrollTo({ top, behavior: "auto" });
      else el.scrollTop = top;
    } catch (e) {
      try {
        el.scrollTop = el.scrollHeight;
      } catch (e2) {
      }
    }
  };
  const jumpBottom = function() {
    nearRef.current = true;
    setShowJump(false);
    scrollToBottom(props.jumpBehavior === "smooth");
  };
  const onScroll = function(e) {
    if (followAlways) return;
    const el = e && e.currentTarget || scrollRef.current;
    if (!el) return;
    const height = typeof el.scrollHeight === "number" ? el.scrollHeight : 0;
    const top = typeof el.scrollTop === "number" ? el.scrollTop : 0;
    const client = typeof el.clientHeight === "number" ? el.clientHeight : 0;
    const dist = height - top - client;
    const near = dist < 48;
    nearRef.current = near;
    setShowJump(!near);
  };
  useEffect11(function() {
    if (!props.resetDeps) return;
    nearRef.current = true;
    setShowJump(false);
    scrollToBottom(false);
  }, props.resetDeps || []);
  useEffect11(function() {
    if (followAlways) {
      const el = scrollRef.current;
      if (el) {
        try {
          el.scrollTop = el.scrollHeight;
        } catch (e) {
        }
      }
      return;
    }
    if (!nearRef.current) return;
    scrollToBottom(false);
  }, props.followDeps || []);
  const streamProps = { className: props.streamClassName, ref: scrollRef };
  if (!followAlways) streamProps.onScroll = onScroll;
  if (props.streamRole) streamProps.role = props.streamRole;
  if (props.streamAriaLabel) streamProps["aria-label"] = props.streamAriaLabel;
  if (props.elementKey) streamProps.key = props.elementKey;
  return h5(
    "div",
    { className: props.wrapClassName || "ec-stream-wrap" },
    h5("div", streamProps, h5("div", { className: props.innerClassName || "ec-stream-inner" }, props.children)),
    showJump ? h5("button", { key: "jump", type: "button", className: "ec-jump", onClick: jumpBottom }, "↓ " + t("backToLatest")) : null
  );
}
function GeminiTurnBlock(props) {
  const t = props.t;
  const turn = props.turn || {};
  const now = props.now;
  const isGroup = isGroupTurn(turn);
  const rawUserText = isGroup ? cleanGroupTurnPrompt(turn.user_text) : visibleDmText(String(turn.user_text || ""));
  const retryUserText = rawUserText;
  const timeline = Array.isArray(turn.timeline) ? turn.timeline : [];
  const tools = [];
  const errors = [];
  const assistantTexts = [];
  let textTruncated = false;
  for (let i = 0; i < timeline.length; i++) {
    const item = timeline[i];
    if (!item) continue;
    if (item.kind === "tool") tools.push(item);
    else if (item.kind === "error" && item.text) errors.push(item);
    else if (item.kind === "assistant" && typeof item.text === "string" && item.text.trim()) {
      assistantTexts.push(item.text);
      if (item.text_truncated) textTruncated = true;
    }
  }
  const text = assistantTexts.join("\n\n");
  const rawResponse = typeof turn.response === "string" && turn.response.trim() ? turn.response : typeof turn.reply_text === "string" && turn.reply_text.trim() ? turn.reply_text : "";
  const finalText = rawResponse || text;
  const displayText = finalText;
  const status = turn.status || "";
  const running = status === "running";
  const failed = status === "failed";
  const cancelled = status === "cancelled";
  const hasRunningTool = tools.some(function(x) {
    return x && x.state === "running";
  });
  const startedAt = turn.started_at || turn.created_at;
  const body = [];
  if (tools.length) body.push(h5(ToolGroup, { key: "tools", tools, turn: { status, started_at: startedAt, finished_at: turn.finished_at }, now, t }));
  if (typeof turn.thinkingText === "string" && turn.thinkingText.trim()) {
    body.push(h5(
      "details",
      { key: "thinking-text", className: "ec-thinking-fold" },
      h5("summary", { className: "ec-sync-fold-btn" }, t("groupProcessThinking")),
      h5("pre", { className: "ec-sync-fold-body" }, turn.thinkingText.trim())
    ));
  }
  errors.forEach(function(it, i) {
    body.push(h5("div", { key: "tlerr-" + i, className: "ec-error-item", role: "alert" }, String(it.text || "")));
  });
  if (displayText) body.push(h5(MarkdownContent, {
    key: "text",
    t,
    text: displayText,
    className: "ec-reply-text",
    revealContext: props.sessionId ? { anchorId: props.sessionId } : null
  }));
  if (text && textTruncated) body.push(h5("div", { key: "trunc", className: "ec-note" }, t("truncated")));
  if (running && !displayText && !hasRunningTool) {
    body.push(h5("div", { key: "thinking", className: "ec-thinking" }, h5(Spinner), h5("span", null, t("thinking"))));
  }
  if (!running && !failed && !cancelled && !displayText && !tools.length && !errors.length) {
    body.push(h5("div", { key: "empty", className: "ec-note" }, t("emptyReply")));
  }
  if (failed || cancelled) {
    const msg = turn.error ? String(turn.error) : failed ? t("turnErrorFallback") : t("cancelledNote");
    body.push(h5(
      "div",
      { key: "turnerr", className: "ec-error-item", role: "alert" },
      h5("div", null, msg),
      !isGroup && turn.user_text ? h5("button", { type: "button", className: "ec-link", onClick: function() {
        if (props.onRetryTurn) props.onRetryTurn(retryUserText);
      } }, t("retrySend")) : null
    ));
  }
  const foot = [];
  if (turn.finished_at) foot.push(fmtClock(turn.finished_at));
  else if (startedAt) foot.push(fmtClock(startedAt));
  let durSec = null;
  if (Number.isFinite(turn.duration_seconds) && turn.duration_seconds >= 0) durSec = turn.duration_seconds;
  else {
    const a = asDate(startedAt);
    const b = turn.finished_at ? asDate(turn.finished_at) : running ? new Date(now) : null;
    if (a && b) durSec = Math.max(0, (b.getTime() - a.getTime()) / 1e3);
  }
  if (durSec !== null) foot.push(t("duration") + " " + fmtSecs(durSec));
  const toks = totalTokensOf(turn.usage);
  if (toks !== null) foot.push(t("tokens", { n: fmtNumber(toks) }));
  if (turn.model) foot.push(modelDisplay(turn.model));
  if (foot.length) body.push(h5("div", { key: "foot", className: "ec-foot" }, foot.join(" · ")));
  if (!running && finalText && typeof props.onHandoffToDeepSeek === "function") {
    body.push(h5(
      "div",
      { key: "handoff", className: "ec-handoff-row" },
      h5("button", {
        type: "button",
        className: "ec-handoff-btn",
        title: t("handoffToDeepSeek"),
        onClick: function() {
          props.onHandoffToDeepSeek(finalText);
        }
      }, t("handoffToDeepSeek"))
    ));
  }
  const sourceTag = isGroup ? h5("span", { key: "tag", className: "ec-source-tag" }, "群聊") : turn.source === "command" ? h5("span", { key: "tag", className: "ec-source-tag" }, t("sourceCommand")) : null;
  return SharedTurnBubble({
    attachments: turn.attachments,
    userContent: [sourceTag, rawUserText],
    turnStatus: status || void 0,
    avatarKind: "gemini",
    avatarAlt: "Gemini",
    children: body
  });
}
function GeminiEmpty(props) {
  const t = props.t;
  return h5(
    "div",
    { className: "ec-empty" },
    h5(Avatar, { kind: "gemini", size: 64, alt: "Gemini" }),
    h5("div", { className: "ec-empty-title" }, t("emptyTitle")),
    h5("div", { className: "ec-empty-hint" }, t("emptyHint")),
    h5("div", { className: "ec-starters" }, STARTERS.map(function(key) {
      return h5("button", {
        key,
        type: "button",
        className: "ec-starter",
        onClick: function() {
          if (props.onPickStarter) props.onPickStarter(t(key));
        }
      }, t(key));
    }))
  );
}
function StreamSkeleton(props) {
  const t = props.t;
  return h5(
    "div",
    { className: "ec-skeleton", role: "status" },
    h5("div", { className: "ec-skel ec-skel--title" }),
    h5("div", { className: "ec-skel ec-skel--bubble" }),
    h5("div", { className: "ec-skel ec-skel--line" }),
    h5("div", { className: "ec-skel ec-skel--line2" }),
    h5("div", { className: "ec-skel ec-skel--line3" }),
    h5("div", { className: "ec-note" }, t("loadingThread"))
  );
}
function MessageStream(props) {
  const t = props.t;
  const data = props.data;
  const turns = mergeStreamTurns(props.turns, data && data.group_turns);
  const sessionId = props.sessionId;
  const awaitingHere = !!props.awaitingHere;
  const inner = [];
  if (data && props.error) {
    inner.push(h5(
      "div",
      { key: "refresh-err", className: "ec-errorbar", role: "alert" },
      h5("span", null, t("refreshFailed")),
      h5("button", { type: "button", className: "ec-link", onClick: props.onReload }, t("retry"))
    ));
  }
  if (!data && props.loading) inner.push(h5(StreamSkeleton, { key: "sk", t }));
  if (!data && !props.loading && props.error) {
    inner.push(h5(
      "div",
      { key: "load-err", className: "ec-empty", role: "alert" },
      h5("div", { className: "ec-empty-title" }, t("loadFailed", { msg: props.error })),
      h5("button", { type: "button", className: "ec-btn", onClick: props.onReload }, t("retry"))
    ));
  }
  if (data) {
    if (turns.length) {
      let prevDay = null;
      turns.forEach(function(turn, idx) {
        const stamp = turn && (turn.started_at || turn.created_at);
        const dk = dayKeyOf(stamp);
        const label = dayLabelOf(stamp, t);
        if (label && dk !== prevDay) {
          inner.push(h5("div", { key: "day-" + idx, className: "ec-day" }, label));
          prevDay = dk;
        }
        inner.push(h5(GeminiTurnBlock, {
          key: turn && (turn.turn_id || turn.id) || "turn-" + idx,
          t,
          turn,
          sessionId: props.sessionId,
          now: props.now,
          onRetryTurn: props.onRetryTurn,
          onHandoffToDeepSeek: props.onHandoffToDeepSeek
        }));
      });
    } else if (!awaitingHere) {
      inner.push(h5(GeminiEmpty, { key: "empty", t, onPickStarter: props.onPickStarter }));
    }
    if (awaitingHere) {
      inner.push(h5("div", { key: "awaiting", className: "ec-awaiting" }, h5(Spinner), h5("span", null, t("awaiting"))));
    }
  }
  return SharedTurnStream({
    t,
    mode: "near",
    wrapClassName: "ec-stream-wrap",
    streamClassName: "ec-stream",
    innerClassName: "ec-stream-inner",
    streamRole: "log",
    streamAriaLabel: t("geminiStreamLabel"),
    resetDeps: [sessionId, props.scrollReset],
    followDeps: [turns, awaitingHere, props.loading, props.error, sessionId, props.now],
    jumpBehavior: "smooth",
    children: inner
  });
}

// src/client/composer-shell.js
var import_react13 = __toESM(require("react"), 1);
var h6 = import_react13.default.createElement;
var CODEGRAPH_ICON = h6(
  "svg",
  {
    width: 16,
    height: 16,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round",
    "aria-hidden": true
  },
  h6("path", { d: "M10 7 6 15M14 7l4 8M8 18h8" }),
  h6("circle", { cx: 12, cy: 5, r: 3 }),
  h6("circle", { cx: 5, cy: 18, r: 3 }),
  h6("circle", { cx: 19, cy: 18, r: 3 })
);
function buildCodegraphCommand({ t, busy, disabled, available = true, onRun }) {
  const desc = t(busy ? "codegraphBusyDesc" : available === false ? "codegraphMissingDesc" : "codegraphDesc");
  const blocked = !!(disabled || busy);
  return {
    key: "codegraph-sync",
    icon: CODEGRAPH_ICON,
    slug: "codegraph",
    label: t(busy ? "codegraphSyncingCmd" : "codegraphCmd"),
    desc,
    title: desc,
    disabled: blocked,
    onClick: () => {
      if (!blocked) onRun?.();
    }
  };
}
var COMPACT_RING_ICON = h6("svg", {
  width: 16,
  height: 16,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round",
  "aria-hidden": true
}, h6("path", { d: "M21 12a9 9 0 1 1-2.64-6.36" }));
function buildGeminiCompactCommand({ t, binding, compacting, disabled, onCompact }) {
  const b = binding && typeof binding === "object" ? binding : null;
  const bound = !!(b && b.bound === true);
  const busy = compacting === true || !!(b && b.compacting === true);
  const rawCtx = b && (b.contextTokens !== void 0 ? b.contextTokens : b.context_tokens);
  const ctx = rawCtx !== void 0 && rawCtx !== null && Number.isFinite(Number(rawCtx)) ? Number(rawCtx) : null;
  const baseDesc = t("geminiCompactDescPrivate");
  const desc = !bound ? t("geminiCompactNoSessionPrivate") : busy ? t("geminiCompactBusyPrivate") : ctx !== null ? baseDesc + " · " + formatCompactTokens(ctx) : baseDesc;
  const isDisabled = disabled === true || busy || !bound;
  return {
    key: "gemini-compact",
    icon: COMPACT_RING_ICON,
    label: busy ? t("geminiCompactingCmd") : t("geminiCompactCmd"),
    slug: "compact",
    desc,
    disabled: isDisabled,
    title: desc,
    onClick: function() {
      if (!isDisabled && typeof onCompact === "function") Promise.resolve(onCompact()).catch(function() {
      });
    }
  };
}
var accepted = ["image/png", "image/jpeg", "image/webp", "image/gif"];
function imageMime(file) {
  if (accepted.includes(file.type)) return file.type;
  const ext = file.name?.match(/\.(png|jpe?g|webp|gif)$/i)?.[1]?.toLowerCase();
  return ext ? "image/" + (ext === "jpg" ? "jpeg" : ext) : "";
}
function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reader.onabort = reject;
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
}
function useAttachmentDraft(scope) {
  const [state, setState] = import_react13.default.useState({ scope, items: [], error: "" });
  const serial = import_react13.default.useRef(0);
  const current = import_react13.default.useRef(state);
  const update = (next) => {
    current.current = next;
    setState(next);
  };
  if (scope !== state.scope) update({ scope, items: [], error: "" });
  const { items, error } = current.current;
  function patch(id, change) {
    const queue = current.current;
    if (!queue.items.some((x) => x.id === id)) return;
    update({ ...queue, items: queue.items.map((x) => x.id === id ? { ...x, ...change } : x) });
  }
  function remove(ids, message = "") {
    const queue = current.current;
    if (!queue.items.some((x) => ids.includes(x.id))) return;
    update({ ...queue, items: queue.items.filter((x) => !ids.includes(x.id)), error: message });
  }
  const warn = (error2) => update({ ...current.current, error: error2 });
  async function upload(file, id) {
    try {
      const image = imageMime(file);
      if (!image && file.path) {
        patch(id, { attachment: { kind: "local_file", path: file.path, name: file.name } });
        return;
      }
      const preview = await readFile(file);
      if (!current.current.items.some((x) => x.id === id)) return;
      if (image) patch(id, { preview });
      const roomKey = scope.replace(/[^A-Za-z0-9._-]/g, "-").slice(0, 80).replace(/\.+$/, "-");
      const { attachment } = await postJsonRemote("/agy-panel/api/attachments/upload", {
        roomKey,
        kind: image ? "image" : "file",
        name: file.name,
        mime: image || file.type,
        dataBase64: preview.split(",")[1]
      });
      if (!attachment?.fileName || image && !attachment.url) throw new Error();
      patch(id, { preview: image ? attachment.url : null, attachment });
    } catch (err) {
      remove([id], err?.serverMessage || "附件上传失败，请重新添加。");
    }
  }
  function add(files) {
    if (current.current.items.length + files.length > 6) return warn("每条消息最多附带 6 个附件。");
    if (files.some((f) => /\.(exe|bat|cmd|ps1|msi|vbs|scr|com|dll|sh|lnk|pif|hta|cpl|sys|reg|msp|vbe|wsf|wsh)$/i.test(f.name || f.path)))
      return warn("不支持此类可执行文件。");
    if (files.some((f) => f.size > 10 * 1024 * 1024)) return warn("单个附件不能超过 10 MiB。");
    const pending = files.map((f) => ({ id: ++serial.current, name: f.name || f.path?.split(/[\\/]/).pop(), image: !!imageMime(f) }));
    update({ scope, items: current.current.items.concat(pending), error: "" });
    files.forEach((file, i) => upload(file, pending[i].id));
  }
  return {
    items,
    error,
    warn,
    add,
    remove,
    pending: items.some((x) => !x.attachment),
    list: items.map((x) => x.attachment).filter(Boolean),
    clear: () => remove(items.map((x) => x.id))
  };
}
function SharedComposerShell(props) {
  const t = props.t;
  const { media, attachmentsDisabled } = props;
  const picker = import_react13.default.useRef(null);
  const [drag, setDrag] = import_react13.default.useState(false);
  const btnRef = import_react13.default.useRef(null);
  const menuRef = import_react13.default.useRef(null);
  const [showMenu, setShowMenu] = import_react13.default.useState(false);
  import_react13.default.useEffect(() => {
    if (!showMenu || typeof document === "undefined") return;
    const outside = (e) => {
      if (!menuRef.current?.contains(e.target) && !btnRef.current?.contains(e.target)) setShowMenu(false);
    };
    const escape = (e) => {
      if (e.key === "Escape") setShowMenu(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [showMenu]);
  function receive(e, data) {
    const entries = Array.from(data?.items || []).filter((x) => x.kind === "file").map((x) => x.getAsFile?.()).filter(Boolean);
    const files = entries.length ? entries : Array.from(data?.files || []);
    if (!files.length) return;
    e.preventDefault();
    if (attachmentsDisabled) return media.warn("出差 DS 仅支持文字，暂不支持附件。");
    if (!props.textareaProps.disabled) media.add(files);
  }
  const commandItems = Array.isArray(props.commandItems) ? props.commandItems.filter(Boolean) : [];
  const hasCommands = commandItems.length > 0;
  const plusBtn = attachmentsDisabled && !hasCommands ? null : h6(
    "div",
    { className: "ec-plus-wrap", ref: btnRef },
    h6("button", {
      type: "button",
      className: "ec-plus-btn",
      title: hasCommands ? "添加或指令" : "添加文件",
      "aria-label": hasCommands ? "添加或指令" : "添加文件",
      "aria-haspopup": "menu",
      "aria-expanded": showMenu,
      disabled: props.textareaProps.disabled,
      onClick: () => setShowMenu((v) => !v)
    }, h6(
      "svg",
      { width: 16, height: 16, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", "aria-hidden": true },
      h6("path", { d: "M8 3.25v9.5M3.25 8h9.5" })
    ))
  );
  const plusMenu = showMenu && (!attachmentsDisabled || hasCommands) ? h6(
    "div",
    {
      className: "ec-plus-menu" + (hasCommands ? " ec-plus-menu--commands" : ""),
      role: "menu",
      "aria-label": hasCommands ? "添加与指令" : "添加",
      ref: menuRef
    },
    attachmentsDisabled ? null : h6("span", { className: "ec-plus-menu-section" }, t ? t("plusSectionAdd") : "添加"),
    attachmentsDisabled ? null : h6(
      "button",
      {
        type: "button",
        role: "menuitem",
        className: "ec-plus-menu-item",
        disabled: props.textareaProps.disabled,
        onClick: () => {
          setShowMenu(false);
          picker.current?.click();
        }
      },
      h6(
        "svg",
        { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, "aria-hidden": true },
        h6("path", { d: "M20 11.5l-8.5 8.4a6 6 0 01-8.5-8.5l9-9a4 4 0 015.7 5.7l-9 9a2 2 0 01-2.8-2.8l8-8" })
      ),
      h6("span", { className: "ec-plus-menu-title" }, "文件"),
      h6("small", { className: "ec-plus-menu-slug" }, "file")
    ),
    hasCommands ? h6("span", { className: "ec-plus-menu-section" + (attachmentsDisabled ? "" : " ec-plus-menu-section--spaced") }, t ? t("plusSectionCommands") : "指令") : null,
    commandItems.map((item) => h6(
      "button",
      {
        key: item.key || item.label,
        type: "button",
        role: "menuitem",
        className: "ec-plus-menu-item",
        disabled: item.disabled === true,
        title: item.title || void 0,
        "data-plus-command": item.key || "1",
        onClick: () => {
          setShowMenu(false);
          if (typeof item.onClick === "function") item.onClick();
        }
      },
      item.icon || null,
      h6("span", { className: "ec-plus-menu-title" }, item.label),
      item.slug ? h6("small", { className: "ec-plus-menu-slug" }, item.slug) : null,
      item.desc ? h6("small", { className: "ec-plus-menu-desc" }, item.desc) : null
    ))
  ) : null;
  const strip = media.items.length ? h6(
    "div",
    { className: "ec-composer-attachments" },
    media.items.map((item) => h6(
      "div",
      { key: item.id, title: item.name, className: item.image ? void 0 : "ec-file-draft" },
      !item.image ? h6("span", null, item.name) : item.preview ? h6("img", { src: item.preview, alt: item.name }) : null,
      !item.attachment ? h6(Spinner) : null,
      h6("button", { type: "button", "aria-label": item.image ? "移除图片" : "移除文件", onClick: () => media.remove([item.id]) }, "×")
    ))
  ) : null;
  const textarea = Object.assign({
    className: "ec-textarea ec-native-input",
    rows: 1,
    value: props.draft,
    spellCheck: false,
    onPaste: (e) => receive(e, e.clipboardData)
  }, props.textareaProps || {});
  const errorBar = media.error || props.error ? h6(
    "div",
    { className: "ec-composer-error", role: "alert" },
    h6("span", null, media.error || props.error),
    props.showDismiss === false ? null : h6("button", {
      type: "button",
      className: "ec-icon-btn",
      title: t("dismiss"),
      "aria-label": t("dismiss"),
      onClick: media.error ? () => media.warn("") : props.onDismissError
    }, "✕")
  ) : null;
  return h6(
    "div",
    { className: props.wrapClassName, "data-native-composer": props.dataNative },
    props.top || null,
    errorBar,
    h6(
      "div",
      {
        className: "ec-composer ec-native-card" + (drag ? " ec-composer--dragover" : ""),
        onDragOver: (e) => {
          if (Array.from(e.dataTransfer?.types || []).includes("Files")) {
            e.preventDefault();
            setDrag(true);
          }
        },
        onDragLeave: (e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setDrag(false);
        },
        onDrop: (e) => {
          setDrag(false);
          if (!e.dataTransfer?.files?.length && !Array.from(e.dataTransfer?.items || []).some((item) => item.kind === "file")) return;
          e.preventDefault();
          receive(e, e.dataTransfer);
        }
      },
      !attachmentsDisabled ? h6("input", {
        hidden: true,
        type: "file",
        multiple: true,
        ref: picker,
        onChange: (e) => {
          media.add(Array.from(e.target.files));
          e.target.value = "";
        }
      }) : null,
      plusMenu,
      strip,
      h6("textarea", textarea),
      props.menu || null,
      h6(
        "div",
        { className: "ec-composer-bottom ec-native-row" + (props.voiceActive ? " ec-native-row--voice" : "") },
        h6("div", { className: "ec-composer-tools" }, plusBtn, props.hint ? h6("div", { className: "ec-composer-hint" }, props.hint) : null),
        h6("div", { className: "ec-native-trailing" }, props.trailing)
      )
    ),
    props.dock === void 0 ? h6("div", { className: "ec-native-composer-dock", "data-composer-dock": "", "aria-hidden": "true" }) : props.dock
  );
}
function insertAtSelection(el, draft, text, change) {
  if (!text || typeof text !== "string" || typeof change !== "function") return;
  let start = draft.length;
  let end = start;
  try {
    if (Number.isInteger(el?.selectionStart) && Number.isInteger(el.selectionEnd)) {
      start = el.selectionStart;
      end = el.selectionEnd;
    }
  } catch {
  }
  if (start < 0 || start > draft.length) start = draft.length;
  if (end < start || end > draft.length) end = start;
  const next = draft.slice(0, start) + text + draft.slice(end);
  change(next);
  if (!el) return;
  try {
    el.focus();
  } catch {
    return;
  }
  const pos = start + text.length;
  setTimeout(() => {
    if (!el.isConnected || el.value !== next) return;
    try {
      el.setSelectionRange(pos, pos);
    } catch {
    }
  }, 0);
}

// src/client/voice.js
var import_react14 = __toESM(require("react"), 1);
var h7 = import_react14.default.createElement;
var useState11 = import_react14.default.useState;
var useEffect12 = import_react14.default.useEffect;
var useRef8 = import_react14.default.useRef;
function ecVoiceEncodeWave(samples) {
  const bytes = new Uint8Array(44 + samples.length * 2);
  const view = new DataView(bytes.buffer);
  const text = function(at, value) {
    for (let i = 0; i < value.length; i++) bytes[at + i] = value.charCodeAt(i);
  };
  text(0, "RIFF");
  view.setUint32(4, bytes.length - 8, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 16e3, true);
  view.setUint32(28, 32e3, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const value = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, Math.round(value * (value < 0 ? 32768 : 32767)), true);
  }
  return bytes;
}
function ecVoiceAudioBase64(bytes) {
  let text = "";
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
  return btoa(text);
}
function createEcVoiceCapture() {
  let stream = null;
  let recorder = null;
  let context = null;
  let levelSource = null;
  let analyser = null;
  let levelData = null;
  const chunks = [];
  let disposed = false;
  let disposal = null;
  const release = function() {
    if (disposal) return disposal;
    disposal = async function() {
      if (recorder && recorder.state === "recording") {
        try {
          recorder.stop();
        } catch (e) {
        }
      }
      if (stream) {
        try {
          stream.getTracks().forEach(function(tr) {
            tr.stop();
          });
        } catch (e) {
        }
        stream = null;
      }
      try {
        if (levelSource) levelSource.disconnect();
      } catch (e) {
      }
      levelSource = null;
      analyser = null;
      levelData = null;
      const ctx = context;
      context = null;
      try {
        if (ctx && ctx.state !== "closed") await ctx.close();
      } catch (e) {
      }
    }();
    return disposal;
  };
  return {
    start: async function(onInterrupted) {
      if (typeof navigator === "undefined" || !navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") throw new Error("麦克风不可用");
      if (typeof MediaRecorder === "undefined") throw new Error("当前环境不支持录音");
      let s;
      try {
        s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: false });
      } catch (e) {
        const name = e && e.name ? e.name : "";
        throw new Error(name === "NotAllowedError" ? "麦克风权限被拒绝" : name === "NotFoundError" || name === "OverconstrainedError" ? "未找到可用的麦克风" : "无法打开麦克风");
      }
      if (disposed) {
        try {
          s.getTracks().forEach(function(tr) {
            tr.stop();
          });
        } catch (e) {
        }
        throw new Error("已取消录音");
      }
      stream = s;
      const AC = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext) || null;
      if (AC) {
        try {
          context = new AC();
        } catch (e) {
          context = null;
        }
      }
      if (context) {
        try {
          if (context.state === "suspended" && typeof context.resume === "function") {
            try {
              await context.resume();
            } catch (e) {
            }
          }
          levelSource = context.createMediaStreamSource(stream);
          analyser = context.createAnalyser();
          analyser.fftSize = 512;
          analyser.smoothingTimeConstant = 0.65;
          levelData = new Uint8Array(analyser.fftSize);
          levelSource.connect(analyser);
        } catch (e) {
          levelSource = null;
          analyser = null;
          levelData = null;
        }
      }
      try {
        const tracks = typeof stream.getTracks === "function" ? stream.getTracks() : [];
        tracks.forEach(function(tr) {
          if (tr && typeof tr.addEventListener === "function") {
            tr.addEventListener("ended", function() {
              if (!disposed && typeof onInterrupted === "function") onInterrupted();
            });
          }
        });
        recorder = new MediaRecorder(stream);
        recorder.ondataavailable = function(event) {
          if (!disposed && event && event.data && event.data.size > 0) chunks.push(event.data);
        };
        recorder.onerror = function() {
          if (!disposed && typeof onInterrupted === "function") onInterrupted();
        };
        recorder.start();
      } catch (e) {
        await release();
        throw new Error("无法开始录音");
      }
    },
    amplitude: function() {
      if (!analyser || !levelData) return 0;
      try {
        analyser.getByteTimeDomainData(levelData);
        let sum = 0;
        for (let i = 0; i < levelData.length; i++) {
          const v = (levelData[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / levelData.length);
        return Math.max(0, Math.min(1, rms * 4.5));
      } catch (e) {
        return 0;
      }
    },
    stop: async function(maxDurationSeconds) {
      if (!recorder || !context || recorder.state !== "recording") {
        await release();
        throw new Error("没有正在进行的录音");
      }
      try {
        await new Promise(function(resolve, reject) {
          recorder.onstop = function() {
            resolve();
          };
          recorder.onerror = function() {
            reject(new Error("录音失败"));
          };
          recorder.stop();
        });
        if (stream) {
          stream.getTracks().forEach(function(tr) {
            tr.stop();
          });
        }
        const blob = new Blob(chunks, { type: recorder.mimeType });
        if (blob.size === 0) throw new Error("没有录到声音");
        const decoded = await context.decodeAudioData(await blob.arrayBuffer());
        const OfflineCtx = typeof window !== "undefined" && (window.OfflineAudioContext || window.webkitOfflineAudioContext) || null;
        if (!OfflineCtx) throw new Error("音频重采样不可用");
        const off = new OfflineCtx(1, Math.max(1, Math.floor(Math.min(decoded.duration, maxDurationSeconds) * 16e3)), 16e3);
        const source = off.createBufferSource();
        source.buffer = decoded;
        source.connect(off.destination);
        source.start();
        const rendered = await off.startRendering();
        return ecVoiceEncodeWave(rendered.getChannelData(0));
      } finally {
        disposed = true;
        await release();
      }
    },
    dispose: async function() {
      disposed = true;
      await release();
    }
  };
}
function EcVoiceWaveform(props) {
  const svgRef = useRef8(null);
  const capRef = props.capRef;
  useEffect12(function() {
    if (typeof requestAnimationFrame !== "function" || !svgRef.current) return void 0;
    const nodes = svgRef.current.querySelectorAll ? Array.from(svgRef.current.querySelectorAll("line")).reverse() : [];
    if (!nodes.length) return void 0;
    const bars = nodes.map(function(el) {
      return { el, level: 0 };
    });
    let frameId = 0;
    let prev = -Infinity;
    const draw = function(now) {
      if (now - prev >= 50) {
        prev = now;
        const c = capRef && capRef.current ? capRef.current : null;
        let next = 0;
        if (c && typeof c.amplitude === "function") {
          try {
            next = c.amplitude();
          } catch (e) {
            next = 0;
          }
        }
        for (let i = 0; i < bars.length; i++) {
          const bar = bars[i];
          const prevLevel = bar.level;
          bar.level = next;
          next = prevLevel;
          const half = 1 + Math.min(1, bar.level * 1.4) * 17;
          bar.el.setAttribute("y1", String(20 - half));
          bar.el.setAttribute("y2", String(20 + half));
        }
      }
      frameId = requestAnimationFrame(draw);
    };
    frameId = requestAnimationFrame(draw);
    return function() {
      if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(frameId);
    };
  }, [capRef]);
  return h7(
    "span",
    { className: "ec-voice-wave", role: "img", "aria-label": props.label, title: props.label },
    h7(
      "svg",
      { ref: svgRef, className: "ec-voice-wave-svg", viewBox: "0 0 640 40", preserveAspectRatio: "none", "aria-hidden": true },
      Array.from({ length: 80 }, function(_, idx) {
        const x = idx * 8 + 4;
        return h7("line", {
          key: idx,
          x1: x,
          x2: x,
          y1: 19,
          y2: 21,
          stroke: "currentColor",
          strokeWidth: 3,
          strokeLinecap: "round",
          opacity: 0.25 + idx / 120
        });
      })
    )
  );
}
function EcVoiceButton(props) {
  const t = props.t;
  const availableNow = function() {
    try {
      return typeof props.available === "function" ? props.available() : props.available;
    } catch (e) {
      return void 0;
    }
  };
  const availableAtRender = availableNow();
  const [phase, setPhase] = useState11("idle");
  const [message, setMessage] = useState11("");
  const phaseRef = useRef8("idle");
  phaseRef.current = phase;
  const capRef = useRef8(null);
  const genRef = useRef8(0);
  const abortRef = useRef8(null);
  const timerRef = useRef8(null);
  const onTextRef = useRef8(props.onText);
  onTextRef.current = props.onText;
  const onActiveChangeRef = useRef8(props.onActiveChange);
  onActiveChangeRef.current = props.onActiveChange;
  const expanded = phase !== "idle";
  useEffect12(function() {
    if (typeof onActiveChangeRef.current === "function") {
      try {
        onActiveChangeRef.current(expanded);
      } catch (e) {
      }
    }
  }, [expanded]);
  useEffect12(function() {
    return function() {
      if (typeof onActiveChangeRef.current === "function") {
        try {
          onActiveChangeRef.current(false);
        } catch (e) {
        }
      }
    };
  }, []);
  const clearTimer = function() {
    if (timerRef.current) {
      try {
        clearTimeout(timerRef.current);
      } catch (e) {
      }
      timerRef.current = null;
    }
  };
  const reset = function() {
    genRef.current += 1;
    clearTimer();
    const cap = capRef.current;
    capRef.current = null;
    if (cap) {
      try {
        cap.dispose();
      } catch (e) {
      }
    }
    if (abortRef.current) {
      try {
        abortRef.current.abort();
      } catch (e) {
      }
      abortRef.current = null;
    }
    setMessage("");
    setPhase("idle");
  };
  useEffect12(function() {
    return function() {
      genRef.current += 1;
      if (timerRef.current) {
        try {
          clearTimeout(timerRef.current);
        } catch (e) {
        }
        timerRef.current = null;
      }
      const cap = capRef.current;
      capRef.current = null;
      if (cap) {
        try {
          cap.dispose();
        } catch (e) {
        }
      }
      if (abortRef.current) {
        try {
          abortRef.current.abort();
        } catch (e) {
        }
      }
    };
  }, []);
  useEffect12(function() {
    reset();
  }, [props.sessionId]);
  useEffect12(function() {
    if (typeof document === "undefined" || typeof document.addEventListener !== "function") return void 0;
    const onVisibility = function() {
      if (document.hidden && phaseRef.current === "recording") reset();
    };
    const onBlur = function() {
      if (phaseRef.current === "recording") reset();
    };
    const onEscape = function(e) {
      if (e && e.key === "Escape" && phaseRef.current !== "idle") {
        if (typeof e.preventDefault === "function") e.preventDefault();
        reset();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("keydown", onEscape);
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") window.addEventListener("blur", onBlur);
    return function() {
      try {
        document.removeEventListener("visibilitychange", onVisibility);
      } catch (e) {
      }
      try {
        document.removeEventListener("keydown", onEscape);
      } catch (e) {
      }
      try {
        if (typeof window !== "undefined" && typeof window.removeEventListener === "function") window.removeEventListener("blur", onBlur);
      } catch (e) {
      }
    };
  }, []);
  const start = async function() {
    if (props.disabled || phase === "requesting" || phase === "recording" || phase === "transcribing") return;
    if (availableNow() === false) {
      setMessage(t("voiceUnavailable"));
      setPhase("error");
      return;
    }
    if (typeof props.transcribe !== "function") {
      setMessage(t("voiceUnavailable"));
      setPhase("error");
      return;
    }
    const gen = ++genRef.current;
    const cap = createEcVoiceCapture();
    capRef.current = cap;
    setMessage("");
    setPhase("requesting");
    try {
      await cap.start(function() {
        if (gen !== genRef.current || phaseRef.current !== "recording") return;
        clearTimer();
        capRef.current = null;
        try {
          cap.dispose();
        } catch (e2) {
        }
        setMessage(t("voiceFailed"));
        setPhase("error");
      });
      if (gen !== genRef.current) {
        try {
          cap.dispose();
        } catch (e) {
        }
        return;
      }
      setPhase("recording");
      phaseRef.current = "recording";
      timerRef.current = setTimeout(function() {
        void stop();
      }, 12e4);
    } catch (e) {
      if (gen !== genRef.current) return;
      capRef.current = null;
      try {
        cap.dispose();
      } catch (e2) {
      }
      const msg = e && e.message ? String(e.message) : "";
      setMessage(msg && msg.length <= 120 ? msg : t("voiceStartFailed"));
      setPhase("error");
    }
  };
  const stop = async function() {
    const cap = capRef.current;
    if (!cap || phaseRef.current !== "recording") return;
    clearTimer();
    const gen = genRef.current;
    setPhase("transcribing");
    phaseRef.current = "transcribing";
    let result = null;
    try {
      const bytes = await cap.stop(120);
      capRef.current = null;
      if (gen !== genRef.current) return;
      if (bytes.byteLength > 4 * 1024 * 1024) {
        setMessage(t("voiceTooLarge"));
        setPhase("error");
        return;
      }
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      abortRef.current = ctrl;
      result = await props.transcribe({ audioBase64: ecVoiceAudioBase64(bytes) }, ctrl ? ctrl.signal : void 0);
    } catch (e) {
      if (gen !== genRef.current) return;
      capRef.current = null;
      clearTimer();
      const msg = e && e.message ? String(e.message) : "";
      setMessage(msg && msg.length <= 120 ? msg : t("voiceFailed"));
      setPhase("error");
      return;
    }
    if (gen !== genRef.current) return;
    abortRef.current = null;
    if (!result || result.ok !== true) {
      const msg = result && result.error && typeof result.error.message === "string" ? result.error.message : "";
      setMessage(msg ? msg.slice(0, 160) : t("voiceFailed"));
      setPhase("error");
      return;
    }
    const text = result.value && typeof result.value.text === "string" ? result.value.text.trim() : "";
    if (!text) {
      setMessage(t("voiceEmpty"));
      setPhase("error");
      return;
    }
    if (typeof onTextRef.current === "function") onTextRef.current(text);
    setMessage("");
    setPhase("idle");
  };
  if (phase === "idle") {
    return h7("button", {
      type: "button",
      className: "ec-composer-mic",
      title: availableAtRender === false ? t("voiceUnavailable") : t("voiceInputTitle"),
      "aria-label": t("voiceInput"),
      disabled: !!props.disabled,
      onClick: start
    }, EC_MIC_SVG);
  }
  const status = phase === "requesting" ? t("voiceRequesting") : phase === "recording" ? t("voiceRecording") : phase === "transcribing" ? t("voiceTranscribing") : message;
  const wave = phase === "recording" ? h7(EcVoiceWaveform, { capRef, label: t("voiceRecording") }) : h7("span", { className: "ec-voice-status", title: status }, status);
  return h7(
    "span",
    { className: "ec-voice-bar", role: "status", "aria-live": "polite", "data-voice-phase": phase },
    h7("button", { type: "button", className: "ec-voice-round", title: t("cancel"), "aria-label": t("cancel"), onClick: reset }, "✕"),
    wave,
    phase === "recording" ? h7("button", { type: "button", className: "ec-voice-round ec-voice-stop", title: t("voiceStop"), "aria-label": t("voiceStop"), onClick: stop }, h7("span", { className: "ec-voice-square", "aria-hidden": true })) : null,
    phase === "error" ? h7("button", { type: "button", className: "ec-voice-retry", onClick: start }, t("retry")) : null
  );
}

// src/client/workspace-remote.js
var h8 = import_react15.default.createElement;
var useState12 = import_react15.default.useState;
var useRef9 = import_react15.default.useRef;
var useEffect13 = import_react15.default.useEffect;
function remoteConnectivityPill(health, connectivity) {
  if (health && health.configured === false) return { level: "offline", key: "remotePillUnconfigured" };
  const state = connectivity && typeof connectivity.state === "string" ? connectivity.state : "";
  if (state === "online") return { level: "ok", key: "remotePillOnline" };
  if (state === "offline") return { level: "offline", key: "remotePillOffline" };
  return { level: "offline", key: "remotePillUnknown" };
}
function RemoteStatePill(props) {
  const t = props.t;
  const info = remoteConnectivityPill(props.health, props.connectivity);
  const ok = info.level === "ok";
  return h8(
    "span",
    { className: "ec-pill ec-pill--" + (ok ? "ok" : "offline") },
    h8("span", { className: "ec-pill-dot", style: ok ? void 0 : { background: "var(--dsw-alias-state-idle-primary)" } }),
    h8("span", null, t(info.key))
  );
}
function RemotePendingItem(props) {
  const t = props.t;
  const item = props.item || {};
  const typeKey = remoteTypeKey(item.type);
  const title = item.title || item.user_text || item.workspace || item.id || "";
  const mins = remoteRemainingMinutes(item, props.now);
  const expired = mins !== null && mins <= 0;
  return h8(
    "div",
    { className: "ec-remote-pending-item" },
    h8("span", { className: "ec-remote-chip" }, t(typeKey)),
    h8("span", { className: "ec-remote-pending-line" }, remoteSnippet(title, 80) || t(typeKey)),
    item.workspace ? h8("span", { className: "ec-remote-meta" }, t("remoteWorkspaceTag", { name: String(item.workspace) })) : null,
    mins !== null ? h8("span", { className: "ec-remote-remaining" + (expired ? " ec-remote-remaining--expired" : "") }, expired ? t("remoteExpired") : t("remoteRemainingMinutes", { n: mins })) : null
  );
}
function RemotePendingBar(props) {
  const t = props.t;
  const data = props.data || null;
  const pair = useState12(true);
  const open = pair[0];
  const setOpen = pair[1];
  if (!data) {
    if (props.error) {
      return h8(
        "div",
        { className: "ec-remote-pending ec-remote-pending--error" },
        h8(
          "div",
          { className: "ec-errorbar", role: "alert" },
          h8("span", null, t("remotePendingError", { msg: String(props.error) })),
          typeof props.onReload === "function" ? h8("button", { type: "button", className: "ec-link", onClick: props.onReload }, t("retry")) : null
        )
      );
    }
    if (props.loading) return h8("div", { className: "ec-remote-pending ec-remote-pending--empty" }, h8("span", { className: "ec-remote-pending-emptytext" }, t("remotePendingLoading")));
    return null;
  }
  const pending = Array.isArray(data.pending) ? data.pending : [];
  if (!pending.length) return null;
  const codes = props.codes;
  const hasTaskCode = pending.some(function(p) {
    return p && p.type === "task" && p.caller_session_id === props.sessionId && codes && typeof codes.has === "function" && codes.has(p.id);
  });
  return h8(
    "section",
    { className: "ec-remote-pending", "aria-label": t("remotePendingTitle", { n: pending.length }) },
    h8("button", {
      type: "button",
      className: "ec-remote-pending-head",
      "aria-expanded": open,
      onClick: function() {
        setOpen(function(v) {
          return !v;
        });
      }
    }, h8("span", null, t("remotePendingTitle", { n: pending.length })), h8("span", { className: "ec-remote-pending-caret", "aria-hidden": true }, open ? "▾" : "▸")),
    open ? h8("div", { className: "ec-remote-pending-list" }, pending.map(function(item, i) {
      const key = item && item.id ? String(item.id) : "pending-" + i;
      return h8(RemotePendingItem, { key, t, item, now: props.now });
    })) : null,
    h8(
      "div",
      { className: "ec-remote-pending-hint" },
      h8("span", null, t("remotePendingHint")),
      hasTaskCode ? h8("span", { className: "ec-remote-pending-extra" }, t("remotePendingTaskCodeHint")) : null
    )
  );
}
function RemoteApprovalCard(props) {
  const t = props.t;
  const entry = props.codeEntry;
  const pair = useState12("");
  const copyState = pair[0];
  const setCopyState = pair[1];
  if (!entry || typeof entry.code !== "string" || !entry.code) {
    return h8("div", { className: "ec-remote-wait" }, t("remotePendingNoCode"));
  }
  const remaining = remoteCodeRemainingMs(entry, props.now);
  const expired = remaining !== null && remaining <= 0;
  const copy = function() {
    if (expired) return;
    setCopyState("");
    Promise.resolve(copyText("/relay " + entry.code)).then(function() {
      setCopyState("copied");
    }, function() {
      setCopyState("failed");
    });
  };
  return h8(
    "div",
    { className: "ec-remote-code-card" + (expired ? " ec-remote-code-card--expired" : "") },
    h8("div", { className: "ec-remote-code-label" }, t("remoteCodeLabel")),
    h8("div", { className: "ec-remote-code" }, entry.code),
    h8(
      "div",
      { className: "ec-remote-code-row" },
      h8("button", {
        type: "button",
        className: "ec-btn ec-remote-copy-relay",
        disabled: expired,
        onClick: copy
      }, copyState === "copied" ? t("copied") : t("remoteCopyRelay")),
      remaining !== null ? h8(
        "span",
        { className: "ec-remote-code-countdown" + (expired ? " ec-remote-code-expired" : "") },
        expired ? t("remoteCodeExpired") : t("remoteCodeExpiresIn", { time: formatRemoteCountdown(remaining) })
      ) : null
    ),
    copyState === "failed" ? h8("div", { className: "ec-note", role: "alert" }, t("remoteCopyFailed")) : null
  );
}
function RemoteTask(props) {
  const t = props.t;
  const task = props.task || {};
  const state = typeof task.state === "string" ? task.state : "";
  const userText = typeof task.user_text === "string" && task.user_text ? task.user_text : typeof task.title === "string" ? task.title : "";
  const cardKids = [];
  if (state === "pending") {
    cardKids.push(h8(
      "div",
      { key: "pending", className: "ec-remote-pending-card" },
      h8(RemoteApprovalCard, { t, codeEntry: props.codeEntry, now: props.now })
    ));
  } else if (REMOTE_ACTIVE_STATES.indexOf(state) !== -1) {
    cardKids.push(h8(Spinner, { key: "active", small: true }));
    if (typeof task.progress === "string" && task.progress) {
      cardKids.push(h8(CollapsibleText, { key: "progress", t, text: task.progress, className: "ec-remote-progress" }));
    }
    cardKids.push(h8("button", {
      key: "stop",
      type: "button",
      className: "ec-btn ec-remote-stop",
      disabled: true,
      title: t("remoteStopUnsupported")
    }, t("remoteStopUnsupported")));
  } else if (state === "completed") {
    const result = typeof task.result === "string" ? task.result : "";
    cardKids.push(result ? h8(MarkdownContent, { key: "result", collapsible: true, t, text: result, className: "ec-remote-result" }) : h8("div", { key: "noresult", className: "ec-note" }, t("remoteNoResult")));
  } else if (state === "failed" || state === "denied" || state === "expired") {
    const fallbackKey = state === "denied" ? "remoteTaskDeniedFallback" : state === "expired" ? "remoteTaskExpiredFallback" : "remoteTaskFailedFallback";
    const errText = typeof task.error === "string" && task.error ? task.error : typeof task.progress === "string" && task.progress ? task.progress : t(fallbackKey);
    cardKids.push(h8(
      "div",
      { key: "err", className: "ec-error-item ec-remote-error", role: "alert" },
      h8("div", { className: "ec-remote-error-state" }, t(remoteStateKey(state))),
      h8("div", { className: "ec-remote-error-text" }, String(errText))
    ));
  } else if (state === "cancelled") {
    cardKids.push(h8("div", { key: "cancel", className: "ec-note" }, t("remoteStateCancelled") + (task.error ? " · " + String(task.error) : "")));
  } else {
    cardKids.push(h8("div", { key: "unknown", className: "ec-note" }, t("remoteUnknownStateNote", { state: String(state || "?").slice(0, 40) })));
  }
  const metaParts = [];
  if (task.workspace) metaParts.push(t("remoteWorkspaceTag", { name: String(task.workspace) }));
  if (task.approval === "intranet") metaParts.push(t("remoteApprovalIntranetTag"));
  else if (task.approval === "local") metaParts.push(t("remoteApprovalLocalTag"));
  const created = task.created_at ? fmtTime(task.created_at) : "";
  const finished = task.finished_at ? fmtTime(task.finished_at) : "";
  if (created) metaParts.push(created);
  if (finished && finished !== created) metaParts.push("→ " + finished);
  if (REMOTE_ACTIVE_STATES.includes(state)) metaParts.unshift(t(remoteStateKey(state)));
  const card = h8(
    "div",
    { className: "ec-group-msg-card" },
    cardKids.length ? cardKids : null,
    metaParts.length ? h8("div", { className: "ec-remote-meta-row" }, metaParts.join(" · ")) : null
  );
  return SharedTurnBubble({
    userRowClassName: "ec-user-row ec-remote-user-row",
    userBubbleClassName: "ec-user-bubble ec-remote-user-bubble",
    userContent: [
      task.source === "tool" ? h8("div", { className: "ec-remote-via-row" }, h8("span", { className: "ec-source-tag" }, t("remoteViaDeepSeek"))) : null,
      h8(CollapsibleText, { t, text: userText, className: "ec-remote-user-text" })
    ],
    assistantClassName: "ec-assistant ec-remote-assistant",
    avatarTag: "span",
    avatarKind: "intranet",
    avatarAlt: t("remoteEmployeeName"),
    assistantBodyClassName: "ec-assistant-body ec-remote-assistant-body",
    children: card
  });
}
function RemoteComposer(props) {
  const t = props.t;
  const draft = typeof props.draft === "string" ? props.draft : "";
  const hasSession = !!props.sessionId;
  const overLimit = draft.length > MAX_MESSAGE_CHARS;
  const sending = !!props.sending;
  const disabledReason = props.disabledReason || "";
  const canSend = hasSession && !sending && !disabledReason && !overLimit && draft.trim().length > 0;
  const taRef = useRef9(null);
  const composingRef = useRef9(false);
  const voiceActivePair = useState12(false);
  const voiceActive = voiceActivePair[0];
  const setVoiceActive = voiceActivePair[1];
  useEffect13(function() {
    resizeNativeTextarea(taRef.current, draft);
  }, [draft]);
  const submit = function() {
    if (!canSend) return;
    if (typeof props.onSend === "function") props.onSend();
  };
  const onKeyDown = function(e) {
    if (e.key !== "Enter") return;
    if (e.shiftKey) return;
    const native = e.nativeEvent || {};
    if (native.isComposing || e.keyCode === 229 || composingRef.current) return;
    e.preventDefault();
    submit();
  };
  const insertRemoteVoiceText = (text) => insertAtSelection(taRef.current, draft, text, props.onChange);
  const voiceDisabled = !hasSession || sending || !!disabledReason;
  let hint;
  if (overLimit) hint = h8("span", { className: "ec-over-limit", role: "alert" }, t("tooLong"));
  else if (disabledReason) hint = h8("span", { className: "ec-remote-hint-warn" }, disabledReason);
  else if (draft.length > 27e3) hint = h8("span", null, t("charCount", { n: draft.length }));
  else hint = null;
  return SharedComposerShell({
    t,
    wrapClassName: "ec-composer-wrap ec-native-composer ec-remote-composer",
    dataNative: "intranet",
    attachmentsDisabled: true,
    media: useAttachmentDraft(props.sessionId),
    top: h8(
      "div",
      { className: "ec-remote-composer-top" },
      h8(
        "span",
        { className: "ec-remote-workspace-label", title: props.workspaceTitle || "" },
        t("remoteComposerWorkspace", { name: props.workspaceName || t("remoteComposerNoWorkspace") })
      ),
      h8(
        "label",
        { className: "ec-remote-approval" },
        h8("input", {
          type: "checkbox",
          checked: !!props.approvalIntranet,
          disabled: sending,
          onChange: function(e) {
            if (typeof props.onApprovalChange === "function") props.onApprovalChange(!!(e && e.target && e.target.checked));
          }
        }),
        h8("span", null, t("remoteApprovalToggle"))
      )
    ),
    error: props.error,
    showDismiss: true,
    onDismissError: function() {
      if (typeof props.onDismissError === "function") props.onDismissError();
    },
    draft,
    textareaProps: {
      ref: taRef,
      value: draft,
      placeholder: props.placeholder || t("remotePlaceholder"),
      disabled: !hasSession,
      "aria-label": props.placeholder || t("remotePlaceholder"),
      onChange: function(e) {
        if (typeof props.onChange === "function") props.onChange(e && e.target ? e.target.value : "");
      },
      onKeyDown,
      onCompositionStart: function() {
        composingRef.current = true;
      },
      onCompositionEnd: function() {
        composingRef.current = false;
      }
    },
    hint,
    voiceActive,
    trailing: [
      h8(EcVoiceButton, { t, sessionId: props.sessionId, disabled: voiceDisabled, available: props.voiceAvailable, transcribe: props.voiceTranscribe, onText: insertRemoteVoiceText, onActiveChange: setVoiceActive }),
      h8("button", { type: "button", className: "ec-send-btn ec-native-primary", title: sending ? t("sending") : t("send"), "aria-label": sending ? t("sending") : t("send"), "aria-busy": sending ? "true" : void 0, disabled: !canSend, onClick: submit }, EC_SEND_SVG)
    ]
  });
}
function RemoteWorkspace(props) {
  const t = props.t;
  const data = props.data || null;
  const sessionId = props.sessionId || "";
  const selected = props.session || null;
  const health = props.health || { available: true, configured: true };
  const session = data && data.session ? data.session : null;
  const connectivity = data && data.connectivity ? data.connectivity : null;
  const tasks = data && Array.isArray(data.tasks) ? data.tasks : [];
  const pending = data && Array.isArray(data.pending) ? data.pending : [];
  const codes = props.codes && typeof props.codes.get === "function" && typeof props.codes.has === "function" ? props.codes : /* @__PURE__ */ new Map();
  const pendingNew = !!(session && session.pending_new_session === true) || !!(props.pendingNew && props.pendingNew.sessionId === sessionId && sessionId);
  const contentSig = tasks.map(function(t2) {
    if (!t2) return "";
    return [t2.id || "", t2.state || "", t2.progress || "", t2.result || "", t2.error || "", t2.finished_at || ""].join("");
  }).join("") + "" + codes.size + "" + Array.from(codes.keys()).join(",") + "" + (pendingNew ? "1" : "0") + "" + (props.sending ? "1" : "0") + "" + (props.loading ? "1" : "0") + "" + (props.error || "");
  const needsTick = pending.length > 0 || !!(data && Number(data.active_count) > 0) || codes.size > 0;
  const tickNow = useNow(!!needsTick);
  const now = needsTick ? tickNow : Date.now();
  const latestTask = remoteLastTask(data);
  const remoteSessionId = session && typeof session.remote_session_id === "string" && session.remote_session_id ? session.remote_session_id : "";
  const workspaceName = (selected && selected.cwd ? baseName(selected.cwd) : "") || latestTask && latestTask.workspace || "";
  const title = workspaceName || selected && selected.displayTitle || t("remoteWorkspaceFallbackTitle");
  const remoteCopy = useSessionCopy(sessionId, remoteSessionId);
  const subKids = [];
  if (remoteSessionId) {
    subKids.push(h8("button", {
      key: "rid",
      type: "button",
      className: "ec-conv-chip",
      title: remoteSessionId + " · " + t("remoteCopyRemoteSession"),
      onClick: props.unavailable ? void 0 : remoteCopy.copy
    }, h8("span", null, shortId(remoteSessionId, 8)), remoteCopy.feedback));
  } else {
    subKids.push(h8("span", { key: "rid", className: "ec-conv-none" }, t("remoteNoRemoteSession")));
  }
  if (remoteCopy.failed) subKids.push(h8("span", { key: "copyfail", className: "ec-note", role: "alert" }, t("remoteCopyFailed")));
  if (sessionId) subKids.push(h8("span", { key: "lsid", className: "ec-note" }, t("remoteLocalSessionShort", { id: shortId(sessionId, 8) })));
  const topbar = h8(WorkspaceTopBar, {
    t,
    employee: "ds_intranet",
    title,
    cwd: selected && selected.cwd || "",
    statusPill: h8(RemoteStatePill, { t, health, connectivity }),
    subExtra: subKids,
    actions: []
  });
  const body = [];
  if (props.actionError) {
    body.push(h8("div", { key: "actionerr", className: "ec-errorbar", style: { margin: "8px 16px 0" }, role: "alert" }, h8("span", null, props.actionError)));
  }
  if (props.error) {
    body.push(h8(
      "div",
      { key: "snaperr", className: "ec-errorbar", style: { margin: "8px 16px 0" }, role: "alert" },
      h8("span", null, t("remoteSnapshotFailed", { msg: String(props.error) })),
      typeof props.onReload === "function" ? h8("button", { type: "button", className: "ec-link", onClick: props.onReload }, t("retry")) : null
    ));
  }
  body.push(h8(EcErrorBoundary, {
    key: "remote-pending-boundary",
    renderFallback: function(err, retry) {
      const msg = String(err && err.message || err || "").slice(0, 200);
      return h8(
        "div",
        { className: "ec-remote-pending ec-remote-pending--empty" },
        h8(
          "div",
          { className: "ec-errorbar", role: "alert" },
          h8("span", null, t("remotePendingBarError", { msg })),
          typeof retry === "function" ? h8("button", { type: "button", className: "ec-link", onClick: retry }, t("retry")) : null
        )
      );
    }
  }, h8(RemotePendingBar, { t, sessionId, data, error: props.error, loading: props.loading, now, codes, onReload: props.onReload })));
  const streamKids = [];
  if (!data) {
    if (props.loading) streamKids.push(h8("div", { key: "loading", className: "ec-remote-loading" }, h8(Spinner), h8("span", null, t("remoteLoading"))));
    else if (!props.error) streamKids.push(h8("div", { key: "loading", className: "ec-remote-loading" }, h8(Spinner), h8("span", null, t("remoteLoading"))));
  } else if (!tasks.length) {
    streamKids.push(h8(
      "div",
      { key: "empty", className: "ec-empty" },
      h8(Avatar, { kind: "intranet", size: 64, alt: t("remoteEmployeeName") }),
      h8("div", { className: "ec-empty-title" }, t("remoteEmptyTitle")),
      h8("div", { className: "ec-empty-hint" }, t("remoteEmptyHint"))
    ));
  } else {
    tasks.forEach(function(task, i) {
      const taskId = task && task.id ? String(task.id) : "task-" + i;
      streamKids.push(h8(EcErrorBoundary, {
        key: "task-" + taskId,
        renderFallback: function(err, retry) {
          const msg = String(err && err.message || err || "").slice(0, 200);
          return h8(
            "div",
            { className: "ec-remote-card" },
            h8("div", { className: "ec-error-item", role: "alert" }, t("remoteTaskCardError", { msg })),
            typeof retry === "function" ? h8("button", { type: "button", className: "ec-link", onClick: retry }, t("retry")) : null
          );
        }
      }, h8(RemoteTask, { t, task, codeEntry: taskId ? codes.get(taskId) : null, now })));
    });
  }
  if (pendingNew) {
    const resetAt = props.pendingNew && props.pendingNew.sessionId === sessionId && props.pendingNew.reset_at ? props.pendingNew.reset_at : session && session.reset_at ? session.reset_at : "";
    streamKids.push(h8(
      "div",
      { key: "new-marker", className: "ec-remote-marker", role: "status" },
      h8("span", null, t("remoteNewMarker")),
      resetAt ? h8("span", { className: "ec-remote-meta" }, t("remoteNewResetAt", { time: fmtTime(resetAt) })) : null
    ));
  }
  body.push(SharedTurnStream({
    t,
    mode: "near",
    elementKey: "stream-wrap",
    wrapClassName: "ec-remote-stream-wrap",
    streamClassName: "ec-remote-stream",
    innerClassName: "ec-remote-stream-inner",
    resetDeps: [sessionId],
    followDeps: [contentSig],
    jumpBehavior: "auto",
    children: streamKids
  }));
  body.push(h8(EcErrorBoundary, {
    key: "remote-composer-boundary",
    renderFallback: function(err, retry) {
      const msg = String(err && err.message || err || "").slice(0, 200);
      return h8(
        "div",
        { className: "ec-composer-wrap ec-remote-composer" },
        h8("div", { className: "ec-remote-loading" }, t("remoteComposerError", { msg })),
        typeof retry === "function" ? h8("button", { type: "button", className: "ec-link", onClick: retry }, t("retry")) : null
      );
    }
  }, h8(RemoteComposer, {
    t,
    sessionId,
    draft: props.draft,
    onChange: props.onDraftChange,
    onSend: props.onSend,
    workspaceName,
    workspaceTitle: selected && selected.cwd || "",
    approvalIntranet: props.approvalIntranet,
    onApprovalChange: props.onApprovalChange,
    sending: !!props.sending,
    disabledReason: props.disabledReason,
    placeholder: props.placeholder,
    error: props.composerError,
    onDismissError: props.onDismissComposerError,
    voiceTranscribe: props.voiceTranscribe,
    voiceAvailable: props.voiceAvailable
  })));
  return h8(WorkspaceShell, {
    t,
    className: "ec-remote",
    topbar: props.hideTopbar ? null : topbar,
    notice: props.notice
  }, body);
}

// src/client/workspace-codex.js
var import_react16 = __toESM(require("react"), 1);
var h9 = import_react16.default.createElement;
var useRef10 = import_react16.default.useRef;
var useState13 = import_react16.default.useState;
var useEffect14 = import_react16.default.useEffect;
function CodexHeader(props) {
  const t = props.t;
  const running = props.runningHere === true;
  return h9(WorkspaceTopBar, {
    t,
    employee: "codex",
    title: props.title || "",
    cwd: props.cwd || "",
    nameExtra: [],
    subExtra: h9(SessionChip, { key: props.codexSessionId, t, id: props.codexSessionId }),
    statusPill: h9(PanelStatusDot, { t, level: running ? "busy" : props.status?.level || "idle", labelKey: running ? "codexRunning" : props.status?.key || "codexIdle" }),
    actions: []
  });
}
function CodexTurnBlock(props) {
  const t = props.t;
  const turn = props.turn || {};
  const status = typeof turn.status === "string" ? turn.status : "";
  const running = status === "running";
  const failed = status === "failed";
  const cancelled = status === "cancelled";
  const isGroup = isGroupTurn(turn);
  const userText = isGroup ? cleanGroupTurnPrompt(turn.user_text) : visibleDmText(String(turn.user_text ?? ""));
  const rawReply = turn.reply_text !== null && turn.reply_text !== void 0 ? turn.reply_text : turn.response;
  const replyText = String(rawReply === null || rawReply === void 0 ? "" : rawReply);
  const startedAt = turn.created_at || turn.started_at;
  const body = [];
  const tools = Array.isArray(turn.timeline) ? turn.timeline.filter(function(x) {
    return x && x.kind === "tool";
  }) : [];
  if (tools.length) body.push(h9(ToolGroup, { key: "tools", tools, turn: { status, started_at: startedAt, finished_at: turn.finished_at }, now: props.now, t }));
  if (typeof turn.thinkingText === "string" && turn.thinkingText.trim()) {
    body.push(h9(
      "details",
      { key: "thinking-text", className: "ec-thinking-fold" },
      h9("summary", { className: "ec-sync-fold-btn" }, t("groupProcessThinking")),
      h9("pre", { className: "ec-sync-fold-body" }, turn.thinkingText.trim())
    ));
  }
  if (replyText) body.push(h9(MarkdownContent, {
    key: "text",
    t,
    text: replyText,
    className: "ec-reply-text",
    revealContext: props.sessionId ? { anchorId: props.sessionId } : null
  }));
  if (running && !replyText && !tools.length) body.push(h9("div", { key: "thinking", className: "ec-thinking" }, h9(Spinner), h9("span", null, t("codexThinking"))));
  if (failed || cancelled) {
    const msg = sanitizeCodexErrorText(turn.error) || (failed ? t("codexTurnErrorFallback") : t("cancelledNote"));
    body.push(h9(
      "div",
      { key: "turnerr", className: "ec-error-item", role: "alert" },
      h9("div", null, msg),
      !isGroup && userText && typeof props.onRetry === "function" ? h9("button", { type: "button", className: "ec-link", onClick: function() {
        props.onRetry(userText);
      } }, t("retrySend")) : null
    ));
  }
  if (!running && !failed && !cancelled && !replyText) body.push(h9("div", { key: "empty", className: "ec-note" }, t("codexEmptyReply")));
  const foot = [];
  const stamp = turn.finished_at || startedAt;
  if (stamp) {
    const clock = fmtClock(stamp);
    if (clock) foot.push(clock);
  }
  let durSec = null;
  if ((!running || !asDate(startedAt)) && Number.isFinite(turn.duration_seconds) && turn.duration_seconds >= 0) durSec = turn.duration_seconds;
  else {
    const a = asDate(startedAt);
    const b = turn.finished_at ? asDate(turn.finished_at) : running ? new Date(typeof props.now === "number" ? props.now : Date.now()) : null;
    if (a && b) durSec = Math.max(0, (b.getTime() - a.getTime()) / 1e3);
  }
  if (durSec !== null) foot.push(t("duration") + " " + fmtSecs(durSec));
  const toks = totalTokensOf(turn.usage);
  if (toks !== null) foot.push(t("tokens", { n: fmtNumber(toks) }));
  if (turn.model) foot.push(String(turn.model));
  if (turn.effort) foot.push(t("codexEffortTag", { level: String(turn.effort) }));
  if (turn.sandbox) foot.push(String(turn.sandbox));
  if (foot.length) body.push(h9("div", { key: "foot", className: "ec-foot" }, foot.join(" · ")));
  return SharedTurnBubble({
    attachments: turn.attachments,
    userContent: isGroup ? [h9("span", { key: "tag", className: "ec-source-tag" }, "群聊"), userText] : userText,
    assistantClassName: "ec-assistant ec-codex-assistant",
    turnStatus: status || void 0,
    avatarKind: "codex",
    avatarAlt: "ChatGPT",
    assistantBodyClassName: "ec-assistant-body ec-codex-turn-body",
    children: body
  });
}
function CodexEmpty(props) {
  const t = props.t;
  return h9(
    "div",
    { className: "ec-empty" },
    h9(Avatar, { kind: "codex", size: 64, alt: "ChatGPT" }),
    h9("div", { className: "ec-empty-title" }, t("codexEmptyTitle")),
    h9("div", { className: "ec-empty-hint" }, t("codexEmptyHint")),
    h9("div", { className: "ec-starters" }, STARTERS.map(function(key) {
      return h9("button", {
        key,
        type: "button",
        className: "ec-starter",
        onClick: function() {
          if (typeof props.onPickStarter === "function") props.onPickStarter(t(key));
        }
      }, t(key));
    }))
  );
}
function CodexStatsDock(props) {
  const t = props.t;
  const m = props.metrics || { hasAny: false, input: null, cached: null, cacheWrite: null, output: null, reasoning: null };
  const quota = props.quota || null;
  const pills = [];
  if (m.hasAny) {
    const addStat = function(key, labelKey, value) {
      if (value === null || value === void 0) return;
      pills.push(h9(
        "span",
        {
          key: "stat-" + key,
          className: "ec-stat-pill ec-codex-stat",
          title: t(labelKey) + " · " + fmtNumber(value),
          "data-codex-stat": key
        },
        h9("span", { className: "ec-codex-stat-label" }, t(labelKey)),
        h9("span", { className: "ec-codex-stat-val" }, formatCompactTokens(value))
      ));
    };
    addStat("input", "codexUsageInput", m.input);
    addStat("cached", "codexUsageCached", m.cached);
    addStat("cacheWrite", "codexUsageCacheWrite", m.cacheWrite);
    addStat("output", "codexUsageOutput", m.output);
    addStat("reasoning", "codexUsageReasoning", m.reasoning);
  } else {
    pills.push(h9("span", { key: "stat-none", className: "ec-stat-pill ec-codex-stat ec-codex-stat--empty" }, t("codexUsageNone")));
  }
  let quotaText = t("codexQuotaUnknown");
  let quotaTitle = t("codexQuotaUnknown");
  let quotaEmpty = false;
  if (quota && quota.ok) {
    const bits = [];
    if (quota.fiveH && quota.fiveH.remainingPct !== null) bits.push(t("codexQuotaFiveShort", { pct: formatCodexPct(quota.fiveH.remainingPct) }));
    if (quota.weekly && quota.weekly.remainingPct !== null) bits.push(t("codexQuotaWeeklyShort", { pct: formatCodexPct(quota.weekly.remainingPct) }));
    if (bits.length) {
      quotaText = bits.join(" · ");
      quotaTitle = quotaText;
      const fiveReset = quota.fiveH && quota.fiveH.resetsAt ? fmtTime(quota.fiveH.resetsAt) : "";
      const weekReset = quota.weekly && quota.weekly.resetsAt ? fmtTime(quota.weekly.resetsAt) : "";
      if (fiveReset || weekReset) quotaTitle += " · " + t("codexQuotaResetsShort", { five: fiveReset || "—", weekly: weekReset || "—" });
      if (quota.stale) quotaTitle += " · " + t("codexQuotaStale");
      quotaEmpty = quota.available === false;
    } else {
      quotaText = t("codexQuotaEmpty");
      quotaTitle = t("codexQuotaEmpty");
      quotaEmpty = true;
    }
  }
  pills.push(h9(
    "span",
    {
      key: "stat-quota",
      className: "ec-stat-pill ec-codex-quota-pill" + (quotaEmpty ? " ec-codex-quota-pill--empty" : ""),
      title: quotaTitle,
      "data-codex-stat": "quota"
    },
    h9("span", { className: "ec-codex-quota-label" }, t("codexQuotaLabel")),
    h9("span", { className: "ec-codex-quota-val" }, quotaText)
  ));
  return MemberStatsDock({ className: "ec-codex-dock", pills });
}
function CodexComposer(props) {
  const t = props.t;
  const draft = typeof props.draft === "string" ? props.draft : "";
  const taRef = useRef10(null);
  const composingRef = useRef10(false);
  const voicePair = useState13(false);
  const voiceActive = voicePair[0];
  const setVoiceActive = voicePair[1];
  const overLimit = draft.length > MAX_MESSAGE_CHARS;
  const hasSession = !!props.sessionId;
  const runningHere = !!props.runningHere;
  const sending = !!props.sending;
  const awaitingHere = !!props.awaitingHere;
  const stopping = !!props.stopping;
  const media = useAttachmentDraft("codex-" + props.sessionId);
  const canSend = hasSession && !runningHere && !sending && !awaitingHere && !stopping && !overLimit && !media.pending && (draft.trim().length > 0 || media.list.length > 0);
  useEffect14(function() {
    resizeNativeTextarea(taRef.current, draft);
  }, [draft]);
  const submit = function() {
    if (!canSend) return;
    if (typeof props.onSend !== "function") return;
    if (media.list.length) {
      const payload = { text: draft, model: props.model || "", effort: props.effort || "", sandbox: props.sandbox || CODEX_DEFAULT_SANDBOX, attachments: media.list };
      Promise.resolve(props.onSend(payload)).then((ok) => {
        if (ok) media.clear();
      });
      return;
    }
    props.onSend({ text: draft, model: props.model || "", effort: props.effort || "", sandbox: props.sandbox || CODEX_DEFAULT_SANDBOX });
  };
  const onKeyDown = function(e) {
    if (!e || e.key !== "Enter") return;
    if (e.shiftKey) return;
    const native = e.nativeEvent || {};
    if (native.isComposing || e.keyCode === 229 || composingRef.current) return;
    if (typeof e.preventDefault === "function") e.preventDefault();
    submit();
  };
  const insertVoiceText = (text) => insertAtSelection(taRef.current, draft, text, props.setDraft);
  const models = Array.isArray(props.models) ? props.models : [];
  const effortOptions = Array.isArray(props.effortOptions) && props.effortOptions.length ? props.effortOptions : CODEX_EFFORT_FALLBACK;
  const errorText = props.error || props.modelsError || "";
  const showDismiss = !!(props.error && typeof props.onDismissError === "function");
  let hint = null;
  if (overLimit) hint = h9("span", { className: "ec-over-limit", role: "alert" }, t("tooLong"));
  else if (draft.length > 27e3) hint = h9("span", null, t("charCount", { n: draft.length }));
  else if (props.sandboxHint === true) hint = h9("span", { className: "ec-codex-sandbox-hint", role: "status" }, t("codexSandboxHint"));
  const modelOptions = [];
  const modelOptionSeen = {};
  const pushModelOption = function(slug, label) {
    if (!slug || modelOptionSeen[slug]) return;
    modelOptionSeen[slug] = true;
    modelOptions.push(h9("option", { key: "m-" + slug, value: slug }, label || codexModelDisplay(models, slug)));
  };
  if (!models.some(function(m) {
    return m && m.slug === CODEX_DEFAULT_MODEL;
  })) {
    pushModelOption(CODEX_DEFAULT_MODEL, CODEX_DEFAULT_MODEL_LABEL);
  }
  models.forEach(function(m) {
    if (m && m.slug) pushModelOption(m.slug, codexModelDisplay(models, m.slug));
  });
  if (props.model) pushModelOption(props.model);
  const effortSelectOptions = effortOptions.map(function(lv) {
    return h9("option", { key: "e-" + lv, value: lv }, t(CODEX_EFFORT_LABEL_KEYS[lv] || "codexEffortMedium"));
  });
  const sandboxSelectOptions = CODEX_SANDBOX_MODES.map(function(sb) {
    return h9("option", { key: "s-" + sb, value: sb }, t(CODEX_SANDBOX_LABEL_KEYS[sb] || "codexSandboxWorkspaceWrite"));
  });
  const voiceDisabled = !hasSession || sending || awaitingHere || stopping;
  return SharedComposerShell({
    t,
    wrapClassName: "ec-composer-wrap ec-native-composer ec-codex-composer",
    dataNative: "codex",
    media,
    commandItems: hasSession ? [buildCodegraphCommand({ t, available: props.codegraphAvailable, busy: props.codegraphBusy, disabled: !hasSession, onRun: props.onCodegraphSync })] : [],
    error: errorText,
    showDismiss,
    onDismissError: props.onDismissError,
    draft,
    textareaProps: {
      ref: taRef,
      value: draft,
      placeholder: runningHere ? t("codexPlaceholderBusy") : t("codexComposerPlaceholder"),
      disabled: !hasSession,
      "aria-label": t("codexComposerPlaceholder"),
      onChange: function(e) {
        if (typeof props.setDraft === "function") props.setDraft(e && e.target ? e.target.value : "");
      },
      onKeyDown,
      onCompositionStart: function() {
        composingRef.current = true;
      },
      onCompositionEnd: function() {
        composingRef.current = false;
      }
    },
    hint,
    voiceActive,
    trailing: [
      h9(
        "span",
        { className: "ec-native-model ec-codex-seat" },
        h9(
          "select",
          {
            className: "ec-model-select ec-native-model-select ec-codex-model-select",
            value: props.model || "",
            "aria-label": t("modelLabel"),
            title: t("modelLabel"),
            disabled: !hasSession || sending,
            onChange: function(e) {
              if (typeof props.onModelChange === "function") props.onModelChange(e && e.target ? e.target.value : "");
            }
          },
          h9("option", { key: "__default", value: "" }, t("codexModelDefault")),
          modelOptions
        ),
        h9("select", {
          className: "ec-model-select ec-codex-effort-select",
          value: props.effort || codexDefaultEffort(models, props.model || "", ""),
          "aria-label": t("codexEffortLabel"),
          title: t("codexEffortLabel"),
          disabled: !hasSession || sending,
          onChange: function(e) {
            if (typeof props.onEffortChange === "function") props.onEffortChange(e && e.target ? e.target.value : "");
          }
        }, effortSelectOptions),
        h9("select", {
          className: "ec-model-select ec-codex-sandbox-select",
          value: props.sandbox || CODEX_DEFAULT_SANDBOX,
          "aria-label": t("codexSandboxLabel"),
          title: t("codexSandboxLabel"),
          disabled: !hasSession || sending,
          onChange: function(e) {
            if (typeof props.onSandboxChange === "function") props.onSandboxChange(e && e.target ? e.target.value : "");
          }
        }, sandboxSelectOptions)
      ),
      h9(EcVoiceButton, { t, sessionId: props.sessionId, disabled: voiceDisabled, available: props.voiceAvailable, transcribe: props.voiceTranscribe, onText: insertVoiceText, onActiveChange: setVoiceActive }),
      runningHere ? h9("button", {
        type: "button",
        className: "ec-stop-btn ec-native-primary",
        title: stopping ? t("stopping") : t("stop"),
        "aria-label": stopping ? t("stopping") : t("stop"),
        disabled: stopping,
        onClick: function() {
          if (typeof props.onStop === "function") props.onStop();
        }
      }, EC_STOP_SVG) : h9("button", {
        type: "button",
        className: "ec-send-btn ec-native-primary",
        title: sending ? t("sending") : t("send"),
        "aria-label": sending ? t("sending") : t("send"),
        "aria-busy": sending || awaitingHere ? "true" : void 0,
        disabled: !canSend,
        onClick: submit
      }, EC_SEND_SVG)
    ],
    dock: h9(CodexStatsDock, { t, metrics: props.metrics, quota: props.quota })
  });
}
function CodexStream(props) {
  const t = props.t;
  const data = props.data;
  const turns = mergeStreamTurns(props.turns, data && data.group_turns);
  const awaiting = props.awaiting || null;
  const inner = [];
  if (data && props.error) {
    inner.push(h9(
      "div",
      { key: "refresh-err", className: "ec-errorbar", role: "alert" },
      h9("span", null, t("codexRefreshFailed")),
      h9("button", { type: "button", className: "ec-link", onClick: props.onReload }, t("retry"))
    ));
  }
  if (!data && props.loading) {
    inner.push(h9(
      "div",
      { key: "sk", className: "ec-skeleton", role: "status" },
      h9("div", { className: "ec-skel ec-skel--title" }),
      h9("div", { className: "ec-skel ec-skel--bubble" }),
      h9("div", { className: "ec-note" }, t("codexLoadingThread"))
    ));
  }
  if (!data && !props.loading && props.error) {
    inner.push(h9(
      "div",
      { key: "load-err", className: "ec-empty", role: "alert" },
      h9("div", { className: "ec-empty-title" }, t("codexLoadFailed", { msg: props.error })),
      h9("button", { type: "button", className: "ec-btn", onClick: props.onReload }, t("retry"))
    ));
  }
  if (data) {
    if (turns.length) {
      let prevDay = null;
      turns.forEach(function(turn, idx) {
        const stamp = turn && (turn.created_at || turn.started_at);
        const dk = dayKeyOf(stamp);
        const label = dayLabelOf(stamp, t);
        if (label && dk !== prevDay) {
          inner.push(h9("div", { key: "day-" + idx, className: "ec-day" }, label));
          prevDay = dk;
        }
        inner.push(h9(CodexTurnBlock, {
          key: turn && (turn.id || turn.turn_id) || "cturn-" + idx,
          t,
          turn,
          sessionId: props.sessionId,
          now: props.now,
          onRetry: props.onRetry
        }));
      });
    } else if (!awaiting) {
      inner.push(h9(CodexEmpty, { key: "empty", t, onPickStarter: props.onPickStarter }));
    }
    if (awaiting) {
      inner.push(h9(
        import_react16.default.Fragment,
        { key: "awaiting" },
        h9("div", { className: "ec-user-row" }, h9("div", { className: "ec-user-bubble" }, String(awaiting.text || ""))),
        h9("div", { className: "ec-awaiting" }, h9(Spinner), h9("span", null, t("codexAwaiting")))
      ));
    }
  }
  return SharedTurnStream({
    t,
    mode: "always",
    wrapClassName: "ec-stream-wrap",
    streamClassName: "ec-stream ec-codex-stream",
    innerClassName: "ec-stream-inner",
    streamRole: "log",
    streamAriaLabel: t("codexStreamLabel"),
    followDeps: [props.sessionId, turns.length, awaiting && awaiting.text, props.loading, props.scrollReset],
    children: inner
  });
}
function CodexWorkspace(props) {
  const t = props.t;
  const data = props.data || null;
  const turns = data && Array.isArray(data.turns) ? data.turns : [];
  const runningHere = !!(props.runningHere || codexIsRunningSnapshot(data));
  const modelsPair = useState13({ data: [], error: "", loading: true });
  const modelsState = modelsPair[0];
  const setModelsState = modelsPair[1];
  useEffect14(function() {
    let alive = true;
    setModelsState(function(prev) {
      return { data: prev.data, error: "", loading: true };
    });
    Promise.resolve().then(function() {
      return getJsonSameOrigin(CODEX_MODELS_URL);
    }).then(function(json) {
      if (alive) setModelsState({ data: normalizeCodexModels(json), error: "", loading: false });
    }, function(err) {
      if (!alive) return;
      const msg = sanitizeCodexErrorText(err && (err.serverMessage || err.message));
      setModelsState(function(prev) {
        return { data: prev.data, error: msg || t("codexModelsFailed"), loading: false };
      });
    });
    return function() {
      alive = false;
    };
  }, [props.sessionId]);
  const models = Array.isArray(props.models) ? props.models : modelsState.data;
  const modelsError = props.modelsError !== void 0 ? props.modelsError : modelsState.error || "";
  const modelPair = useState13("");
  const modelChoice = modelPair[0];
  const setModelChoice = modelPair[1];
  const modelTouchedPair = useState13(false);
  const modelTouched = modelTouchedPair[0];
  const setModelTouched = modelTouchedPair[1];
  const effortPair = useState13("");
  const effortChoice = effortPair[0];
  const setEffortChoice = effortPair[1];
  const effortTouchedPair = useState13(false);
  const effortTouched = effortTouchedPair[0];
  const setEffortTouched = effortTouchedPair[1];
  const sandboxPair = useState13("");
  const sandboxChoice = sandboxPair[0];
  const setSandboxChoice = sandboxPair[1];
  useEffect14(function() {
    setModelChoice("");
    setModelTouched(false);
    setEffortChoice("");
    setEffortTouched(false);
    setSandboxChoice("");
  }, [props.sessionId]);
  const snapshotModel = data && typeof data.model === "string" ? data.model : "";
  useEffect14(function() {
    if (modelTouched) return;
    setModelChoice(function(prev) {
      return prev === snapshotModel ? prev : snapshotModel;
    });
  }, [snapshotModel, modelTouched]);
  const selectedModel = modelTouched ? modelChoice : modelChoice || snapshotModel || CODEX_DEFAULT_MODEL;
  const effortOptions = codexEffortChoices(models, selectedModel);
  const snapshotEffort = data && typeof data.effort === "string" ? data.effort : "";
  const selectedEffort = effortTouched && effortChoice && effortOptions.indexOf(effortChoice) !== -1 ? effortChoice : codexDefaultEffort(models, selectedModel, snapshotEffort);
  const snapshotSandbox = data && typeof data.sandbox === "string" && CODEX_SANDBOX_MODES.indexOf(data.sandbox) !== -1 ? data.sandbox : "";
  const selectedSandbox = sandboxChoice || snapshotSandbox || CODEX_DEFAULT_SANDBOX;
  const sandboxHint = selectedSandbox !== (snapshotSandbox || CODEX_DEFAULT_SANDBOX);
  const onModelChange = function(v) {
    setModelTouched(true);
    setModelChoice(String(v || ""));
    setEffortTouched(false);
    setEffortChoice("");
  };
  const onEffortChange = function(v) {
    setEffortTouched(true);
    setEffortChoice(String(v || ""));
  };
  const onSandboxChange = function(v) {
    const next = String(v || "");
    setSandboxChoice(next);
    if (next && typeof props.onSaveSandbox === "function") props.onSaveSandbox(next);
  };
  const metrics = codexTurnMetrics(turns);
  const quota = normalizeCodexQuota(props.quota);
  const session = props.session || null;
  const title = session ? session.displayTitle || session.title || "" : "";
  const cwd = session && session.cwd || "";
  return h9(
    WorkspaceShell,
    {
      t,
      className: "ec-codex",
      notice: props.notice,
      topbar: props.hideTopbar ? null : h9(CodexHeader, {
        status: props.status,
        t,
        title,
        cwd,
        runningHere,
        codexSessionId: data && data.session_id
      })
    },
    props.actionError ? h9("div", { key: "action-err", className: "ec-errorbar", role: "alert", style: { margin: "8px 16px 0" } }, h9("span", null, props.actionError)) : null,
    h9(CodexStream, {
      key: "stream",
      t,
      data,
      turns,
      sessionId: props.sessionId,
      loading: props.snapLoading,
      error: props.snapError,
      onReload: props.onReload,
      awaiting: props.awaitingHere ? { text: props.awaitingText || "" } : null,
      now: props.now,
      onRetry: props.onRetryTurn,
      onPickStarter: props.onPickStarter,
      scrollReset: props.scrollReset
    }),
    h9(CodexComposer, {
      codegraphAvailable: props.codegraphAvailable,
      codegraphBusy: props.codegraphBusy,
      onCodegraphSync: props.onCodegraphSync,
      key: "composer",
      t,
      sessionId: props.sessionId,
      draft: props.draft,
      setDraft: props.setDraft,
      models,
      modelsError,
      model: selectedModel,
      effort: selectedEffort,
      effortOptions,
      sandbox: selectedSandbox,
      sandboxHint,
      onModelChange,
      onEffortChange,
      onSandboxChange,
      runningHere,
      sending: props.sendingHere === true,
      awaitingHere: props.awaitingHere === true,
      stopping: props.stoppingHere === true,
      error: props.composerError || "",
      onDismissError: props.onDismissError,
      onSend: props.onSend,
      onStop: props.onStop,
      metrics,
      quota,
      voiceTranscribe: props.voiceTranscribe,
      voiceAvailable: props.voiceAvailable
    })
  );
}

// src/client/workspace-gemini.js
var import_react17 = __toESM(require("react"), 1);
var useRef11 = import_react17.default.useRef;
var useState14 = import_react17.default.useState;
var useEffect15 = import_react17.default.useEffect;
var h10 = import_react17.default.createElement;
var DEEPSEEK_MODEL_SEP = "";
function ComposerBox(props) {
  const t = props.t;
  const draft = typeof props.draft === "string" ? props.draft : "";
  const taRef = useRef11(null);
  const composingRef = useRef11(false);
  const voiceActivePair = useState14(false);
  const voiceActive = voiceActivePair[0];
  const setVoiceActive = voiceActivePair[1];
  const overLimit = draft.length > MAX_MESSAGE_CHARS;
  const hasSession = !!props.sessionId;
  const runningHere = !!props.runningHere;
  const busyOther = !!props.busyOther;
  const sending = !!props.sending;
  const awaitingHere = !!props.awaitingHere;
  const stopping = !!props.stopping;
  const media = useAttachmentDraft("gemini-" + props.sessionId);
  const canSend = hasSession && !runningHere && !busyOther && !sending && !awaitingHere && !overLimit && !media.pending && (draft.trim().length > 0 || media.list.length > 0);
  useEffect15(function() {
    resizeNativeTextarea(taRef.current, draft);
  }, [draft]);
  const focusTick = props.focusTick || 0;
  useEffect15(function() {
    if (!focusTick) return;
    if (taRef.current) {
      try {
        taRef.current.focus();
      } catch (e) {
      }
    }
  }, [focusTick]);
  const submit = function() {
    if (!canSend) return;
    if (!media.list.length) return props.onSend();
    Promise.resolve(props.onSend(media.list)).then((ok) => {
      if (ok) media.clear();
    });
  };
  const onKeyDown = function(e) {
    if (e.key !== "Enter") return;
    if (e.shiftKey) return;
    const native = e.nativeEvent || {};
    if (native.isComposing || e.keyCode === 229 || composingRef.current) return;
    e.preventDefault();
    submit();
  };
  const placeholder = !hasSession ? t("placeholderNoSession") : busyOther ? t("placeholderBusy") : t("geminiComposerPlaceholder");
  let hint;
  if (overLimit) hint = h10("span", { className: "ec-over-limit", role: "alert" }, t("tooLong"));
  else if (draft.length > 27e3) hint = h10("span", null, t("charCount", { n: draft.length }));
  else hint = busyOther ? h10("span", null, t("busySendDisabled")) : null;
  const metrics = geminiComposerMetrics(props.data);
  const commandItems = hasSession ? [buildGeminiCompactCommand({
    t,
    binding: props.geminiBinding || (props.data && props.data.binding ? {
      bound: !!props.data.binding.conversation_id,
      contextTokens: props.data.binding.context_tokens,
      compacting: props.data.compacting === true
    } : null),
    compacting: props.geminiCompacting,
    disabled: runningHere || busyOther || sending || awaitingHere || stopping,
    onCompact: props.onCompactGemini
  }), buildCodegraphCommand({ t, available: props.codegraphAvailable, busy: props.codegraphBusy, disabled: !hasSession, onRun: props.onCodegraphSync })] : [];
  const insertVoiceText = (text) => insertAtSelection(taRef.current, draft, text, props.setDraft);
  const voiceDisabled = !hasSession || sending || busyOther || awaitingHere || stopping;
  const modelSeat = h10(
    "span",
    { className: "ec-native-model" },
    h10("select", {
      id: "ec-model-select",
      className: "ec-model-select ec-native-model-select",
      value: props.model,
      "aria-label": t("modelLabel"),
      disabled: !hasSession,
      onChange: function(e) {
        props.setModel(e.target.value);
      }
    }, MODEL_OPTIONS.map(function(m) {
      return h10("option", { key: m.id, value: m.id }, m.label);
    })),
    h10("span", { className: "ec-native-model-chevron", "aria-hidden": true }, h10("svg", { viewBox: "0 0 12 12", width: 12, height: 12, fill: "none" }, h10("path", { d: "M3 4.5L6 7.5L9 4.5", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" })))
  );
  return SharedComposerShell({
    t,
    wrapClassName: "ec-composer-wrap ec-native-composer",
    dataNative: "gemini",
    media,
    error: props.error,
    showDismiss: true,
    onDismissError: props.onDismissError,
    draft,
    textareaProps: {
      ref: taRef,
      value: draft,
      placeholder,
      disabled: !hasSession,
      "aria-label": t("geminiComposerPlaceholder"),
      onChange: function(e) {
        props.setDraft(e.target.value);
      },
      onKeyDown,
      onCompositionStart: function() {
        composingRef.current = true;
      },
      onCompositionEnd: function() {
        composingRef.current = false;
      }
    },
    hint,
    commandItems,
    voiceActive,
    trailing: [
      modelSeat,
      h10(EcVoiceButton, { t, sessionId: props.sessionId, disabled: voiceDisabled, available: props.voiceAvailable, transcribe: props.voiceTranscribe, onText: insertVoiceText, onActiveChange: setVoiceActive }),
      runningHere ? h10("button", { type: "button", className: "ec-stop-btn ec-native-primary", title: stopping ? t("stopping") : t("stop"), "aria-label": stopping ? t("stopping") : t("stop"), disabled: stopping, onClick: props.onStop }, EC_STOP_SVG) : h10("button", { type: "button", className: "ec-send-btn ec-native-primary", title: t("send"), "aria-label": t("send"), "aria-busy": sending || awaitingHere ? "true" : void 0, disabled: !canSend, onClick: submit }, EC_SEND_SVG)
    ],
    dock: h10(GeminiStatsDock, { t, metrics, data: props.data })
  });
}
function GeminiWorkspace(props) {
  const t = props.t;
  const data = props.data;
  const turns = data && Array.isArray(data.turns) ? data.turns : [];
  const cwd = data && data.session && data.session.cwd || props.session && props.session.cwd || "";
  return h10(
    WorkspaceShell,
    {
      t,
      className: "ec-gem",
      notice: props.notice,
      topbar: props.hideTopbar ? null : h10(ChatHeader, {
        t,
        data,
        status: data && data.status,
        binding: data && data.binding,
        session: props.session,
        cwd
      })
    },
    props.busyOther ? h10(BusyBanner, { t, title: props.busyTitle, canGo: props.occupiedVisible, onGo: props.onGoOccupied }) : null,
    props.actionError ? h10("div", { className: "ec-errorbar", style: { margin: "8px 16px 0" }, role: "alert" }, h10("span", null, props.actionError)) : null,
    h10(MessageStream, {
      t,
      data,
      turns,
      sessionId: props.sessionId,
      loading: props.snapLoading,
      error: props.snapError,
      onReload: props.onReload,
      awaitingHere: props.awaitingHere,
      now: props.now,
      onRetryTurn: props.onRetryTurn,
      onPickStarter: props.onPickStarter,
      scrollReset: props.scrollReset,
      onHandoffToDeepSeek: props.onHandoffToDeepSeek
    }),
    h10(ComposerBox, {
      codegraphAvailable: props.codegraphAvailable,
      codegraphBusy: props.codegraphBusy,
      onCodegraphSync: props.onCodegraphSync,
      t,
      sessionId: props.sessionId,
      draft: props.draft,
      setDraft: props.setDraft,
      model: props.model,
      setModel: props.setModel,
      runningHere: props.runningHere,
      busyOther: props.busyOther,
      sending: props.sendingHere,
      awaitingHere: props.awaitingHere,
      stopping: props.stoppingHere,
      error: props.composerError,
      onDismissError: props.onDismissError,
      onSend: props.onSend,
      onStop: props.onStop,
      focusTick: props.focusTick,
      geminiBinding: props.geminiBinding,
      geminiCompacting: props.geminiCompacting,
      onCompactGemini: props.onCompactGemini,
      data: props.data,
      voiceTranscribe: props.voiceTranscribe,
      voiceAvailable: props.voiceAvailable
    })
  );
}

// src/client/group.js
var import_react21 = __toESM(require("react"), 1);

// src/client/group-messages.js
var import_react18 = __toESM(require("react"), 1);
var h11 = import_react18.default.createElement;
var useState15 = import_react18.default.useState;
function GroupRunPill(props) {
  const t = props.t;
  const status = typeof props.status === "string" ? props.status : "";
  const cls = status === "queued" || status === "pending_approval" || status === "needs_user" || status === "partial" || status === "waiting_handoff" || status === "needs_handoff" || status === "skipped" ? "warn" : status === "failed" || status === "timeout" ? "failed" : status === "done" ? "ok" : "idle";
  const dotStyle = cls === "warn" ? { background: "var(--dsw-alias-state-warn-primary)" } : cls === "failed" ? { background: "var(--dsw-alias-state-error-primary)" } : cls === "idle" ? { background: "var(--dsw-alias-state-idle-primary)" } : void 0;
  return h11(
    "span",
    { className: "ec-pill ec-pill--" + cls },
    h11("span", { className: "ec-pill-dot", style: dotStyle }),
    h11("span", null, t(groupStatusKey(status)))
  );
}
function groupBubble({ t, displayName, kind, channel, integration, live, highlight, attrs, controls, body, footer }) {
  const isGeminiApp = channel === "gemini-app";
  return h11(
    "div",
    {
      className: "ec-assistant ec-group-assistant" + (live ? " ec-group-live-assistant" : "") + (highlight ? " ec-group-member-highlight" : ""),
      "data-channel": channel,
      ...attrs
    },
    h11("span", { className: "ec-assistant-av" }, h11(Avatar, { kind, size: 28, alt: displayName })),
    h11(
      "div",
      { className: "ec-assistant-body ec-group-msg-col" },
      h11(
        "div",
        { className: "ec-group-msg-head" },
        h11("span", { className: "ec-group-msg-name" + (isGeminiApp ? " ec-group-msg-name--gemini-app" : "") }, isGeminiApp ? t("groupChannelGeminiApp") : displayName),
        integration ? h11("span", { className: "ec-group-tag ec-group-tag--integration" }, integration) : null,
        channel === "intranet" ? h11("span", { className: "ec-group-tag ec-group-tag--intranet" }, t("groupChannelIntranet")) : null,
        controls
      ),
      h11("div", { className: "ec-group-msg-card" }, body),
      footer
    )
  );
}
function LiveThinking({ t, text }) {
  const [expanded, setExpanded] = useState15(false);
  const previewRef = import_react18.default.useRef(null);
  const [clipped, setClipped] = useState15(false);
  const preview = Array.from(text.split("\n").slice(-4).join("\n")).slice(-240).join("");
  import_react18.default.useEffect(() => {
    const el = previewRef.current;
    if (!el || expanded || preview !== text) return;
    const measure = () => setClipped(el.firstElementChild?.offsetHeight > el.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [expanded, preview, text]);
  return h11(
    "div",
    { className: "ec-group-live-think" },
    expanded ? h11("pre", { className: "ec-group-live-think-full" }, text) : h11("div", { className: "ec-group-live-think-preview", ref: previewRef }, h11("span", null, preview)),
    expanded || clipped || preview !== text ? h11("button", {
      type: "button",
      className: "ec-link ec-group-live-think-toggle",
      "aria-expanded": expanded,
      onClick: () => setExpanded((value) => !value)
    }, expanded ? t("groupThinkCollapse") : t("groupThinkExpand")) : null
  );
}
function GroupMemberRunCard(props) {
  const t = props.t;
  const member = props.member || {};
  const meta = props.meta || {
    id: member.memberId || "",
    provider: member.memberId === "gemini" ? "gemini" : member.memberId === "codex" ? "codex" : "deepseek",
    displayName: memberDefaultDisplayName(member.memberId),
    roleName: ""
  };
  const status = member.status || "queued";
  const memberId = member.memberId || meta.id || "";
  const channel = member.channel || "local";
  const copyPair = useState15("");
  const copyState = copyPair[0];
  const setCopyState = copyPair[1];
  const key = (props.run && props.run.id ? props.run.id : "") + "|" + memberId;
  const codeEntry = props.codes && typeof props.codes.get === "function" ? props.codes.get(key) : null;
  const claimError = props.claimErrors && typeof props.claimErrors.get === "function" ? props.claimErrors.get(key) : "";
  const remaining = codeEntry && codeEntry.expiresAt ? Date.parse(codeEntry.expiresAt) - props.now : null;
  const expired = remaining !== null && Number.isFinite(remaining) && remaining <= 0;
  const copyCode = function() {
    if (!codeEntry || expired) return;
    setCopyState("");
    Promise.resolve(copyText("/relay " + codeEntry.code)).then(function() {
      setCopyState("copied");
      if (typeof props.onReload === "function") props.onReload();
    }, function() {
      setCopyState("failed");
    });
  };
  const dmEmployee = groupMemberDmEmployee(member, meta);
  const canOpenDm = typeof props.onOpenMemberDm === "function";
  const openDm = function() {
    if (canOpenDm) props.onOpenMemberDm(dmEmployee);
  };
  const errMentionsDm = typeof member.error === "string" && member.error.indexOf("私聊") !== -1;
  const kids = [];
  const run = props.run || {};
  const active = ["queued", "running", "needs_user", "pending_approval"].includes(status);
  const isSynth = props.isSynthesis;
  const controls = h11(
    import_react18.default.Fragment,
    null,
    status === "running" ? h11("span", { className: "ec-group-live-status", role: "status" }, h11(Spinner, { small: true }), t("groupThinkingStatus")) : h11(GroupRunPill, { t, status }),
    canOpenDm && (status === "running" || status === "queued" || status === "needs_user") ? h11("button", { type: "button", className: "ec-link ec-group-open-dm", onClick: openDm }, t("groupOpenMemberDm")) : null,
    active && props.onCancel ? h11("button", {
      type: "button",
      className: "ec-link ec-group-run-cancel",
      disabled: props.canceling,
      title: t("groupRunCancelBtn"),
      onClick: () => props.onCancel(run.id)
    }, props.canceling ? t("groupCancelling") : t("groupStopShort")) : null
  );
  if (status === "queued") {
    kids.push(h11("div", { key: "queued", className: "ec-group-note" }, t("groupQueuedText") + (member.waitReason ? " · " + String(member.waitReason) : "") + (member.error ? " · " + String(member.error) : "")));
  } else if (status === "running") {
    const live = member.live || {};
    const started = new Date(member.startedAt);
    if (Array.isArray(live.timeline) && live.timeline.length) {
      kids.push(h11(ToolGroup, {
        key: "tools",
        t,
        tools: live.timeline,
        now: props.now,
        turn: { status, started_at: Number.isFinite(started.getTime()) ? started.toISOString() : void 0 }
      }));
    }
    if (live.thinkingText?.trim()) kids.push(h11(LiveThinking, { key: "thinking", t, text: live.thinkingText.trim() }));
    if (live.progressText) kids.push(h11("div", { key: "progress", className: "ec-note" }, live.progressText));
    if (!kids.length) kids.push(h11(
      "div",
      { key: "running", className: "ec-group-note" },
      t("groupRunningText") + (member.waitReason ? " · " + String(member.waitReason) : "")
    ));
  } else if (status === "pending_approval") {
    kids.push(h11("div", { key: "wait", className: "ec-note" }, member.waitReason ? String(member.waitReason) : t("groupStatusPendingApproval")));
    if (codeEntry && typeof codeEntry.code === "string" && codeEntry.code) {
      kids.push(h11(
        "div",
        { key: "code", className: "ec-remote-code-card" + (expired ? " ec-remote-code-card--expired" : "") },
        h11("div", { className: "ec-remote-code-label" }, t("remoteCodeLabel")),
        h11("div", { className: "ec-remote-code" }, codeEntry.code),
        h11(
          "div",
          { className: "ec-remote-code-row" },
          h11("button", { type: "button", className: "ec-btn ec-remote-copy-relay", disabled: expired, onClick: copyCode }, copyState === "copied" ? t("copied") : t("remoteCopyRelay")),
          remaining !== null && Number.isFinite(remaining) ? h11("span", { className: "ec-remote-code-countdown" + (expired ? " ec-remote-code-expired" : "") }, expired ? t("remoteCodeExpired") : t("remoteCodeExpiresIn", { time: formatRemoteCountdown(remaining) })) : null
        ),
        copyState === "failed" ? h11("div", { className: "ec-note", role: "alert" }, t("remoteCopyFailed")) : null
      ));
    } else if (claimError) {
      kids.push(h11("div", { key: "claimerr", className: "ec-note ec-group-claim-error", role: "alert" }, String(claimError)));
    } else {
      kids.push(h11("div", { key: "claiming", className: "ec-note" }, h11(Spinner, { small: true }), " " + t("groupClaimingCode")));
    }
  } else if (status === "needs_user") {
    kids.push(h11(
      "div",
      { key: "needs", className: "ec-group-needs" },
      h11("div", null, t("groupNeedsUserText") + (member.waitReason ? " · " + String(member.waitReason) : "")),
      h11("button", {
        type: "button",
        className: "ec-btn ec-group-open-hub ec-group-open-dm",
        disabled: !canOpenDm,
        onClick: openDm
      }, canOpenDm ? t("groupOpenInDmApproval") : t("groupOpenInHub"))
    ));
  } else if (status === "failed" || status === "timeout") {
    kids.push(h11(
      "div",
      { key: "failed", className: "ec-error-item ec-group-member-error", role: "alert" },
      h11("div", { className: "ec-group-member-error-title" }, t(groupStatusKey(status))),
      h11(
        "div",
        null,
        member.error ? String(member.error) : t(isSynth ? "groupSynthesisFailedFallback" : status === "timeout" ? "groupMemberTimeoutFallback" : "groupMemberFailedFallback"),
        canOpenDm && errMentionsDm ? h11("button", { type: "button", className: "ec-link ec-group-open-dm", onClick: openDm }, t("groupOpenMemberDmView")) : null
      )
    ));
  } else if (status === "cancelled") {
    kids.push(h11(
      "div",
      { key: "cancelled", className: "ec-group-cancel-note" },
      t("groupStatusCancelled") + (member.error ? " · " + String(member.error) : ""),
      canOpenDm && errMentionsDm ? h11("button", { type: "button", className: "ec-link ec-group-open-dm", onClick: openDm }, t("groupOpenMemberDmView")) : null
    ));
  } else if (status === "done") {
    if (!props.hasMessage && member.text) kids.push(h11(MarkdownContent, { key: "done-text", collapsible: true, t, text: String(member.text), className: "ec-group-msg-text" }));
    else return null;
  } else {
    kids.push(h11("div", { key: "unknown", className: "ec-note" }, t("groupStatusUnknown") + (member.error ? " · " + String(member.error) : "")));
  }
  return groupBubble({
    t,
    kind: groupMemberAvatarKind(meta),
    channel,
    live: true,
    highlight: props.highlight,
    displayName: member.displayName || meta.displayName || memberDefaultDisplayName(memberId),
    integration: isSynth ? t("groupIntegrationTag") : null,
    attrs: {
      "data-run-id": run.id,
      "data-member-id": memberId,
      "data-member-status": status,
      "data-remote-request-id": member.remoteRequestId || void 0
    },
    controls,
    body: kids
  });
}
function GroupIntegrateBar(props) {
  const { t, group, run } = props;
  const [integrating, setIntegrating] = useState15(false);
  const [integErr, setIntegErr] = useState15("");
  const doIntegrate = function() {
    if (integrating || typeof props.onIntegrate !== "function") return;
    setIntegrating(true);
    setIntegErr("");
    Promise.resolve().then(function() {
      return props.onIntegrate({ group_id: group.id, run_id: run.id });
    }).then(function() {
      setIntegrating(false);
      if (typeof props.onReload === "function") props.onReload();
    }, function(err) {
      setIntegrating(false);
      setIntegErr(remoteErrorText(t, err, "groupIntegrateFailed"));
    });
  };
  return h11(
    "div",
    { className: "ec-group-integrate-bar" },
    h11("button", {
      type: "button",
      className: "ec-btn ec-group-integrate-btn",
      disabled: integrating,
      title: t("groupIntegrateHint"),
      "aria-busy": integrating ? "true" : void 0,
      onClick: doIntegrate
    }, integrating ? t("groupIntegrateRunning") : t("groupIntegrateBtn")),
    integErr ? h11("span", { className: "ec-group-integrate-error", role: "alert" }, integErr) : null
  );
}
function GroupTurnCards(props) {
  const t = props.t;
  const turns = Array.isArray(props.turns) ? props.turns : [];
  const messages = Array.isArray(props.messages) ? props.messages : [];
  const pair = useState15(false);
  const open = pair[0];
  const setOpen = pair[1];
  const expandedPair = useState15("");
  const expandedId = expandedPair[0];
  const setExpandedId = expandedPair[1];
  if (!turns.length) return null;
  const msgById = /* @__PURE__ */ new Map();
  messages.forEach(function(m) {
    if (m && m.id) msgById.set(m.id, m);
  });
  const shown = turns.slice(-8).reverse();
  const tap = function(id) {
    setExpandedId(expandedId === id ? "" : id);
  };
  return h11(
    "div",
    { className: "ec-group-turn-cards" },
    h11("button", {
      type: "button",
      className: "ec-link ec-group-turn-cards-toggle",
      "aria-expanded": open ? "true" : "false",
      onClick: function() {
        setOpen(!open);
      }
    }, (open ? t("groupTurnCardsHide") : t("groupTurnCardsToggle", { n: turns.length })) + (open ? " ▾" : " ▸")),
    open ? h11("div", { className: "ec-group-turn-cards-list" }, shown.map(function(card) {
      if (!card || !card.turnId) return null;
      const rows = [];
      const addRow = function(key, label, status, summary, messageId) {
        const rowKey = card.turnId + ":" + key;
        const entry = messageId ? msgById.get(messageId) : null;
        const full = entry && typeof entry.text === "string" ? entry.text : "";
        const isOpen = expandedId === rowKey;
        rows.push(
          h11(
            "div",
            { key: rowKey, className: "ec-group-turn-row", "data-member-id": key },
            h11(
              "div",
              { className: "ec-group-turn-row-head" },
              h11("span", { className: "ec-group-turn-row-name" }, label + "（" + (status || "") + "）"),
              h11("span", { className: "ec-group-turn-row-summary" }, summary || t("groupTurnNoText")),
              messageId ? h11("button", { type: "button", className: "ec-link ec-group-turn-expand", "aria-expanded": isOpen ? "true" : "false", onClick: function() {
                tap(rowKey);
              } }, isOpen ? t("groupTurnCollapse") : t("groupTurnExpand")) : null
            ),
            isOpen ? h11("div", { className: "ec-group-turn-original" }, full || t("groupTurnOriginalMissing")) : null
          )
        );
      };
      (Array.isArray(card.members) ? card.members : []).forEach(function(m) {
        if (!m) return;
        addRow(m.memberId || "member", memberCanonicalName(m) || "成员", m.status, m.localSummary, m.messageId);
      });
      if (card.synthesisRef && (card.synthesisRef.localSummary || card.synthesisRef.messageId)) {
        const s = card.synthesisRef;
        addRow("synthesis", s.roleName || s.displayName || "整合", s.status || "done", s.localSummary, s.messageId);
      }
      return h11(
        "div",
        { key: "turn-" + card.turnId, className: "ec-group-turn-card", "data-turn-id": card.turnId },
        h11(
          "div",
          { className: "ec-group-turn-head" },
          h11("span", { className: "ec-group-turn-id" }, t("groupTurnCardTitle", { id: card.turnId })),
          h11("span", { className: "ec-pill ec-pill--idle" }, card.status || "")
        ),
        h11("div", { className: "ec-group-turn-user" }, h11("span", { className: "ec-note" }, t("groupTurnUserLabel")), card.userModelTextExcerpt || t("groupTurnNoText")),
        rows
      );
    })) : null
  );
}
function GroupMessageActions(props) {
  const t = props.t;
  const pair = useState15("");
  const copyState = pair[0];
  const setCopyState = pair[1];
  const doCopy = function() {
    Promise.resolve(copyText(String(props.text || ""))).then(function() {
      setCopyState("copied");
      if (typeof props.onReload === "function") props.onReload();
    }, function() {
      setCopyState("failed");
    });
  };
  return h11(
    "div",
    { className: "ec-group-msg-actions" },
    h11("button", { type: "button", className: "ec-link ec-group-msg-action", onClick: doCopy }, copyState === "copied" ? t("copied") : t("copy")),
    copyState === "failed" ? h11("span", { className: "ec-note", role: "alert" }, t("groupCopyFailed")) : null
  );
}
function groupHandoffTarget(group, handoff) {
  if (!handoff || typeof handoff !== "object" || Array.isArray(handoff)) return null;
  const to = typeof handoff.to === "string" ? handoff.to.trim() : "";
  const task = typeof handoff.task === "string" ? handoff.task.trim() : "";
  if (!to || !task || task.length > 300) return null;
  const report = typeof handoff.report === "string" && handoff.report.trim() ? handoff.report.trim() : "";
  if (report.length > 260) return null;
  const members = group && Array.isArray(group.members) ? group.members : [];
  const target = members.find(function(m) {
    return m && m.id === to && m.enabled !== false;
  }) || null;
  if (!target) return null;
  const effort = groupNormalizeEffortChoice(handoff.effort);
  return { target, to, task, report, effort };
}
function groupHandoffInstruction(handoff) {
  const task = String(handoff && handoff.task ? handoff.task : "").trim();
  const report = String(handoff && handoff.report ? handoff.report : "").trim();
  return "请接手：" + task + (report ? "（参考报告：" + report + "）" : "");
}
function GroupHandoffCard(props) {
  const t = props.t;
  const info = props.info;
  const busyPair = useState15(false);
  const busy = busyPair[0];
  const setBusy = busyPair[1];
  const errPair = useState15("");
  const error = errPair[0];
  const setError = errPair[1];
  if (!info) return null;
  const name = info.target.displayName || memberDefaultDisplayName(info.to);
  const card = props.card || {};
  const countdown = card.state === "countdown";
  const checking = card.state === "checking_quota";
  const dispatched = card.state === "dispatched";
  const locked = ["queued", "running", "done", "completed", "triggered", "limit"].includes(card.state) || card.reason === "limit";
  const canCancel = countdown || checking || props.queued;
  const running = props.running === true && !canCancel && !dispatched;
  const remaining = Math.max(0, Math.ceil((card.dueAt - (props.now || Date.now())) / 1e3));
  const status = countdown && remaining ? t("groupRelayCountdown", Object.assign({}, card, { n: remaining })) : checking || countdown ? t("groupRelayChecking") : props.queued ? t("groupRelayQueue") : dispatched ? t(card.auto ? "groupRelaySent" : "groupRelayManual") : card.state === "cancelled" ? t("groupRelayCancelled") : card.reason ? t({
    disabled: "groupRelayDisabled",
    single: "groupRelaySingle",
    obsolete: "groupRelayObsolete",
    limit: "groupRelayLimit",
    visited: "groupRelayVisited",
    intranet: "groupRelayIntranet",
    restart: "groupRelayRestart",
    unknown: "groupRelayUnknown",
    exhausted: "groupRelayExhausted",
    resting: "groupRelayResting",
    target: "groupRelayTarget"
  }[card.reason] || "groupRelayFailed", card) : "";
  const doSend = function() {
    if (busy || running || locked || checking || dispatched) return;
    setBusy(true);
    setError("");
    Promise.resolve().then(function() {
      return props.onHandoffSend(props.sourceMessageId, countdown);
    }).then(function() {
      setBusy(false);
    }, function() {
      setBusy(false);
      setError(t("groupHandoffFailed"));
    });
  };
  return h11(
    "div",
    { className: "ec-group-handoff-card", "data-handoff-to": info.to },
    h11(
      "div",
      { className: "ec-group-handoff-head" },
      h11("span", { className: "ec-group-handoff-badge" }, t("groupHandoffBadge")),
      info.effort ? h11("span", { className: "ec-group-handoff-effort" }, t(info.effort === "high" ? "groupHandoffEffortHigh" : "groupHandoffEffortNormal")) : null,
      h11("span", { className: "ec-group-handoff-task" }, t("groupHandoffSuggestion", { name, task: info.task }))
    ),
    info.report ? h11("div", { className: "ec-group-handoff-report" }, t("groupHandoffReport", { path: info.report })) : null,
    status ? h11("div", { className: "ec-group-handoff-hint", role: "status" }, status) : null,
    h11(
      "div",
      { className: "ec-group-handoff-actions" },
      canCancel ? h11("button", { type: "button", className: "ec-btn", onClick: function() {
        Promise.resolve().then(function() {
          return props.onHandoffCancel(props.sourceMessageId);
        }).catch(function() {
          setError(t("groupHandoffFailed"));
        });
      } }, t("cancel")) : null,
      checking || dispatched ? null : h11("button", {
        type: "button",
        className: "ec-btn ec-btn--primary ec-group-handoff-go",
        disabled: busy || running || locked,
        title: running ? t("groupHandoffRunningHint") : void 0,
        onClick: doSend
      }, busy ? t("groupHandoffSending") : countdown ? t("groupRelayNow") : t("groupHandoffGo", { name })),
      canCancel || dispatched ? null : h11("button", {
        type: "button",
        className: "ec-btn ec-group-handoff-fill",
        disabled: busy,
        onClick: function() {
          if (typeof props.onHandoffFill === "function") props.onHandoffFill(info, name);
        }
      }, t("groupHandoffFill"))
    ),
    running ? h11("div", { className: "ec-group-handoff-hint" }, t("groupHandoffRunningHint")) : null,
    error && !dispatched && card.state !== "cancelled" ? h11("div", { className: "ec-group-handoff-error", role: "alert" }, error) : null
  );
}
function GroupMessageItem(props) {
  const t = props.t;
  const msg = props.msg || {};
  const role = msg.role === "user" ? "user" : msg.role === "system" ? "system" : "member";
  const text = typeof msg.text === "string" ? msg.text : "";
  const cleanupPair = useState15(false);
  const cleanupOpen = cleanupPair[0];
  const setCleanupOpen = cleanupPair[1];
  const revealErrPair = useState15("");
  const revealError = revealErrPair[0];
  const setRevealError = revealErrPair[1];
  const revealContext = { groupId: props.group && props.group.id || "", anchorId: props.anchorId || "" };
  if (msg.meta?.kind === "quota_notice") return h11(
    "div",
    { className: "ec-assistant" },
    h11(Avatar, { kind: groupMemberAvatarKind({ id: msg.memberId }), size: 28 }),
    h11(
      "div",
      { className: "ec-group-msg-card" },
      h11("strong", null, memberCanonicalName(msg)),
      h11("small", { className: "ec-group-tag" }, "休假通知"),
      h11("div", null, text)
    )
  );
  if (role === "system") {
    const report = msg.meta?.externalReport;
    if (report) return h11(
      "div",
      { className: "ec-web-box" },
      h11("small", null, t("webReport")),
      h11("strong", null, report.title),
      h11("span", null, text.split("\n").slice(1, -1).join("\n")),
      h11("button", { type: "button", className: "ec-link ec-file-link", title: t("groupRevealTitle", { path: report.relPath }), onClick: function() {
        revealPath(report.relPath, revealContext).then(function() {
        }, function(err) {
          setRevealError(revealErrorText(t, err));
        });
      } }, report.relPath),
      h11("button", { type: "button", className: "ec-link", onClick: () => copyText(report.relPath).catch(() => {
      }) }, t("copy")),
      revealError ? h11("div", { className: "ec-note ec-group-reveal-error", role: "alert" }, revealError) : null
    );
    const rec = msg.handoffRecord;
    return h11("div", { className: "ec-group-sys" }, h11("span", null, rec ? t(rec.auto ? "groupRelayRecord" : "groupRelayConfirm", rec) : text));
  }
  if (role === "user") {
    const cleanup = msg.cleanup && msg.cleanup.changed === true && typeof msg.modelText === "string" && msg.modelText !== text ? msg.cleanup : null;
    return h11(
      "div",
      { className: "ec-user-row ec-group-user-row" },
      h11(
        "div",
        { className: "ec-group-user-col" },
        h11("div", { className: "ec-user-bubble ec-group-user-bubble" }, h11(MessageAttachments, { attachments: msg.attachments }), h11(CollapsibleText, { t, text, className: "ec-group-msg-text", mentionMembers: props.group && Array.isArray(props.group.members) ? props.group.members : [], revealContext })),
        cleanup ? h11(
          "div",
          { className: "ec-group-cleanup" },
          h11("button", {
            type: "button",
            className: "ec-link ec-group-cleanup-badge",
            "aria-expanded": cleanupOpen ? "true" : "false",
            onClick: function() {
              setCleanupOpen(!cleanupOpen);
            }
          }, cleanupOpen ? t("groupVoiceCleanupHide") : t("groupVoiceCleanupBadge", { n: Number(cleanup.removedChars) || 0 })),
          cleanupOpen ? h11(
            "div",
            { className: "ec-group-cleanup-diff" },
            h11("div", { className: "ec-note" }, t("groupVoiceCleanupSent")),
            h11("div", { className: "ec-group-cleanup-sent" }, msg.modelText)
          ) : null
        ) : null,
        h11(GroupMessageActions, {
          t,
          text,
          onReload: props.onReload
        })
      )
    );
  }
  const memberMeta = (props.group && Array.isArray(props.group.members) ? props.group.members : []).find(function(m) {
    return m && m.id === msg.memberId;
  });
  const displayName = msg.displayName || memberMeta && memberMeta.displayName || memberDefaultDisplayName(msg.memberId) || "成员";
  const roleName = msg.roleName || memberMeta && memberMeta.roleName || "";
  const isSynth = isGroupSynthesisRoleName(msg.roleName);
  return groupBubble({
    t,
    displayName,
    kind: groupMemberAvatarKind(memberMeta || { id: msg.memberId }),
    channel: msg.channel,
    integration: isSynth ? roleName || t("groupIntegrationTag") : null,
    body: h11(MarkdownContent, { t, text, collapsible: true, className: "ec-group-msg-text", mentionMembers: props.group?.members || [], revealContext }),
    footer: h11(
      import_react18.default.Fragment,
      null,
      h11(GroupMessageActions, {
        t,
        text,
        onReload: props.onReload
      }),
      function() {
        const hInfo = groupHandoffTarget(props.group, msg.handoff);
        const hRunning = props.busyMemberIds && typeof props.busyMemberIds.has === "function" ? !!hInfo && props.busyMemberIds.has(hInfo.to) : props.groupRunning === true;
        return h11(GroupHandoffCard, {
          t,
          info: hInfo,
          sourceMessageId: msg.id,
          card: msg.autoHandoff,
          now: props.now,
          queued: !!(msg.autoHandoff && msg.autoHandoff.auto && (props.group.runs || []).some(function(r) {
            return r.id === msg.autoHandoff.childRunId && r.status === "queued";
          })),
          onHandoffCancel: props.onHandoffCancel,
          running: hRunning,
          onHandoffSend: props.onHandoffSend,
          onHandoffFill: props.onHandoffFill
        });
      }()
    )
  });
}

// src/client/group-composer.js
var import_react19 = __toESM(require("react"), 1);
var useState16 = import_react19.default.useState;
var useRef12 = import_react19.default.useRef;
var useEffect16 = import_react19.default.useEffect;
var h12 = import_react19.default.createElement;
function groupMentionAt(text, caret) {
  const s = typeof text === "string" ? text : "";
  const raw = Number.isFinite(caret) ? caret : s.length;
  const pos = Math.max(0, Math.min(raw, s.length));
  const before = s.slice(0, pos);
  const m = /(^|[\s,，。；;、])@([^\s@]{0,20})$/.exec(before);
  if (!m) return null;
  const query = m[2];
  return { start: pos - query.length - 1, end: pos, query };
}
function groupMentionCandidates(enabledMembers, query, t) {
  const list = [];
  const members = Array.isArray(enabledMembers) ? enabledMembers : [];
  let hasDeepSeek = false;
  for (let i = 0; i < members.length; i++) {
    const m = members[i];
    if (!m || m.enabled === false) continue;
    if (m.provider === "deepseek") hasDeepSeek = true;
    const insert = memberCanonicalName(m);
    if (!insert) continue;
    list.push({
      member: m,
      key: "member-" + String(m.id || insert),
      insert,
      label: insert,
      // v22: `@gpt` / `@codex` / `@ChatGPT` all match the codex member
      // (mirrors group-store.js memberMentionAliases).
      search: (insert + " " + memberMentionAliases(m).join(" ")).toLowerCase()
    });
  }
  list.push({
    key: "all",
    insert: "all",
    label: t ? t("groupMentionAll") : "全员",
    search: "all 全员 everyone @all"
  });
  if (hasDeepSeek) {
    list.push({
      key: "intranet",
      insert: "出差DS",
      label: t ? t("groupMentionIntranet") : "出差 DS（内网）",
      search: "出差ds 出差 ds 内网ds 内网 ds intranet 出差ds"
    });
  }
  const q = String(query || "").trim().toLowerCase();
  if (!q) return list;
  return list.filter(function(item) {
    return item.search.indexOf(q) !== -1;
  });
}
function GroupComposer(props) {
  const t = props.t;
  const group = props.group || null;
  const groupId = group && typeof group.id === "string" ? group.id : "";
  const draftPair = useState16("");
  const draft = draftPair[0];
  const setDraftState = (value) => {
    groupDrafts.set(groupId, value);
    draftPair[1](value);
  };
  const draftRef = useRef12("");
  draftRef.current = draft;
  const groupRef = useRef12(groupId);
  groupRef.current = groupId;
  const confirmPair = useState16(null);
  const pendingConfirm = confirmPair[0];
  const setPendingConfirm = confirmPair[1];
  const sendPair = useState16(false);
  const sending = sendPair[0];
  const setSending = sendPair[1];
  const errPair = useState16("");
  const error = errPair[0];
  const setError = errPair[1];
  const voiceActivePair = useState16(false);
  const voiceActive = voiceActivePair[0];
  const setVoiceActive = voiceActivePair[1];
  const taRef = useRef12(null);
  const composingRef = useRef12(false);
  const sendingRef = useRef12(false);
  const opLockRef = useRef12(false);
  const seqRef = useRef12(0);
  const mentionPair = useState16(null);
  const mention = mentionPair[0];
  const setMention = mentionPair[1];
  const updateMentionFrom = function(text, caret) {
    const seg = groupMentionAt(text, caret);
    if (!seg) {
      setMention(null);
      return;
    }
    setMention({ start: seg.start, end: seg.end, query: seg.query, index: 0 });
  };
  useEffect16(function() {
    seqRef.current += 1;
    opLockRef.current = false;
    sendingRef.current = false;
    draftRef.current = groupDrafts.get(groupId);
    draftPair[1](draftRef.current);
    setMention(null);
    setPendingConfirm(null);
    setSending(false);
    setError("");
  }, [groupId]);
  useEffect16(function() {
    return function() {
      seqRef.current += 1;
      opLockRef.current = false;
      sendingRef.current = false;
    };
  }, []);
  useEffect16(function() {
    resizeNativeTextarea(taRef.current, draft);
  }, [draft]);
  const fillSeqRef = useRef12(0);
  useEffect16(function() {
    const fill = props.fillDraft;
    if (!fill || typeof fill !== "object") return;
    const seq = typeof fill.seq === "number" ? fill.seq : 0;
    if (!seq || seq === fillSeqRef.current) return;
    fillSeqRef.current = seq;
    const prev = fill.mode === "append" ? draftRef.current : "";
    const text = prev + (prev && !/\s$/.test(prev) ? " " : "") + (typeof fill.text === "string" ? fill.text : "");
    draftRef.current = text;
    setDraftState(text);
    setMention(null);
    setPendingConfirm(null);
    setError("");
    try {
      taRef.current?.focus();
      requestAnimationFrame(() => taRef.current?.setSelectionRange?.(text.length, text.length));
    } catch (e) {
    }
  }, [props.fillDraft && props.fillDraft.seq]);
  const allModelMembers = groupModelMembers(group);
  const enabledMembers = allModelMembers.filter(function(m) {
    return m && m.enabled !== false;
  });
  const media = useAttachmentDraft(groupId);
  const autoRoute = groupPreviewRoute(group, draft);
  const calledIds = autoRoute.called || [];
  const overLimit = draft.length > GROUP_MAX_TEXT_CHARS;
  let routeErrorText = "";
  if (autoRoute.error) routeErrorText = t(groupRouteErrorKey(autoRoute.error));
  const runningHere = props.runningHere === true;
  const canSend = !!groupId && !runningHere && !props.stopping && !sending && !overLimit && !media.pending && (draft.trim().length > 0 || media.list.length > 0) && !routeErrorText && calledIds.length > 0;
  useEffect16(() => {
    if (runningHere) setPendingConfirm(null);
  }, [runningHere]);
  const mentionItems = mention ? groupMentionCandidates(enabledMembers, mention.query, t) : [];
  const mentionActive = mention && mentionItems.length ? Math.min(Math.max(0, mention.index | 0), mentionItems.length - 1) : -1;
  const groupVoiceDisabled = !groupId || sending;
  const insertGroupVoiceText = (text) => insertAtSelection(taRef.current, draftRef.current || "", text, (next) => {
    draftRef.current = next;
    setDraftState(next);
    if (pendingConfirm) setPendingConfirm(null);
    if (error) setError("");
  });
  const buildSendPayload = function(text, gid) {
    const payload = { group_id: gid, text, request_id: groupMakeRequestId() };
    if (media.list.length) payload.attachments = media.list;
    return payload;
  };
  const doSend = function(payload, text, gid, seq) {
    if (sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setError("");
    Promise.resolve().then(function() {
      return props.onSend(payload);
    }).then(function() {
      media.clear();
      if (groupDrafts.get(gid) === text) groupDrafts.delete(gid);
      if (seqRef.current !== seq || groupRef.current !== gid) return;
      sendingRef.current = false;
      setSending(false);
      opLockRef.current = false;
      if (groupRef.current === gid && draftRef.current === text) {
        draftRef.current = "";
        setDraftState("");
      }
    }, function(err) {
      if (seqRef.current !== seq || groupRef.current !== gid) return;
      sendingRef.current = false;
      setSending(false);
      opLockRef.current = false;
      setError(remoteErrorText(t, err, "groupSendFailed"));
    });
  };
  const calledNames = calledIds.map(function(id) {
    const m = enabledMembers.find(function(x) {
      return x && x.id === id;
    });
    return memberCanonicalName(m || id);
  });
  const doSubmit = function() {
    const text = draft;
    const gid = groupId;
    const seq = seqRef.current;
    opLockRef.current = true;
    setError("");
    doSend(buildSendPayload(text, gid), text, gid, seq);
  };
  const submit = function() {
    if (!canSend) return;
    if (opLockRef.current || sendingRef.current) return;
    if (autoRoute.callMode === "all_unmentioned") {
      setPendingConfirm({ text: draft, calledIds: calledIds.slice(), calledNames });
      return;
    }
    doSubmit();
  };
  const confirmAllSend = function() {
    if (!canSend) return;
    if (!pendingConfirm || opLockRef.current || sendingRef.current) return;
    setPendingConfirm(null);
    doSubmit();
  };
  const cancelConfirmAll = function() {
    setPendingConfirm(null);
    try {
      if (taRef.current) taRef.current.focus();
    } catch (e) {
    }
  };
  const selectMention = function(item) {
    if (!item || !mention) return;
    const base = draftRef.current || "";
    const start = Math.max(0, Math.min(mention.start, base.length));
    const end = Math.max(start, Math.min(mention.end, base.length));
    const inserted = "@" + item.insert + " ";
    const next = base.slice(0, start) + inserted + base.slice(end);
    draftRef.current = next;
    setDraftState(next);
    setMention(null);
    if (pendingConfirm) setPendingConfirm(null);
    if (error) setError("");
    const el = taRef.current;
    try {
      if (el) {
        el.focus();
        const pos = start + inserted.length;
        setTimeout(function() {
          try {
            if (el && el.isConnected) el.setSelectionRange(pos, pos);
          } catch (e) {
          }
        }, 0);
      }
    } catch (e) {
    }
  };
  const onKeyDown = function(e) {
    if (!e) return;
    const native = e.nativeEvent || {};
    const composing = native.isComposing || e.keyCode === 229 || composingRef.current;
    if (runningHere && e.key === "Enter" && !e.shiftKey && !composing) {
      e.preventDefault?.();
      return;
    }
    if (e.key === "Escape" && pendingConfirm) {
      if (typeof e.preventDefault === "function") e.preventDefault();
      cancelConfirmAll();
      return;
    }
    if (!composing && !e.shiftKey && mention && mentionItems.length) {
      if (e.key === "ArrowDown") {
        if (typeof e.preventDefault === "function") e.preventDefault();
        setMention(Object.assign({}, mention, { index: (mentionActive + 1) % mentionItems.length }));
        return;
      }
      if (e.key === "ArrowUp") {
        if (typeof e.preventDefault === "function") e.preventDefault();
        setMention(Object.assign({}, mention, { index: (mentionActive - 1 + mentionItems.length) % mentionItems.length }));
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        if (typeof e.preventDefault === "function") e.preventDefault();
        selectMention(mentionItems[mentionActive]);
        return;
      }
      if (e.key === "Escape") {
        if (typeof e.preventDefault === "function") e.preventDefault();
        setMention(null);
        return;
      }
    }
    if (e.key !== "Enter") return;
    if (e.shiftKey) return;
    if (composing) return;
    if (typeof e.preventDefault === "function") e.preventDefault();
    submit();
  };
  let hint;
  if (overLimit) hint = h12("span", { className: "ec-over-limit", role: "alert" }, t("groupTextTooLong", { max: GROUP_MAX_TEXT_CHARS }));
  else if (draft.length > 17e3) hint = h12("span", null, t("charCount", { n: draft.length }));
  else hint = null;
  const sendTitle = sending ? t("sending") : t("send");
  return SharedComposerShell({
    t,
    wrapClassName: "ec-composer-wrap ec-native-composer ec-group-composer",
    dataNative: "group",
    media,
    commandItems: [buildCodegraphCommand({ t, available: props.codegraphAvailable, busy: props.codegraphBusy, disabled: !groupId, onRun: props.onCodegraphSync })],
    // Sending without an explicit @member calls everyone enabled: confirm first.
    top: [
      props.commandNotice ? h12("div", { className: "ec-handoff-note ec-composer-notice", role: "status" }, props.commandNotice) : null,
      pendingConfirm ? h12(
        "div",
        { className: "ec-group-confirm-all", role: "alertdialog", "aria-label": t("groupConfirmAllLabel") },
        h12("span", { className: "ec-group-confirm-all-text" }, t("groupConfirmAllText", { names: pendingConfirm.calledNames.join("、") })),
        h12("button", { type: "button", className: "ec-btn ec-btn--primary ec-group-confirm-all-send", disabled: !canSend, onClick: confirmAllSend }, t("groupConfirmAllSend")),
        h12("button", { type: "button", className: "ec-btn ec-group-confirm-all-cancel", disabled: sending, onClick: cancelConfirmAll }, t("groupConfirmAllCancel"))
      ) : null,
      routeErrorText ? h12("div", { className: "ec-group-route-error", role: "alert" }, routeErrorText) : null
    ],
    error,
    showDismiss: true,
    onDismissError: function() {
      setError("");
    },
    draft,
    textareaProps: {
      ref: taRef,
      value: draft,
      placeholder: runningHere ? t("groupRunningPlaceholder") : t("groupComposerPlaceholder"),
      "aria-label": t("groupComposerPlaceholder"),
      "aria-autocomplete": mention && mentionItems.length ? "list" : "none",
      "aria-expanded": mention && mentionItems.length ? "true" : "false",
      "aria-controls": mention && mentionItems.length ? "ec-group-mention-menu" : void 0,
      "aria-activedescendant": mention && mentionItems.length ? "ec-group-mention-opt-" + mentionActive : void 0,
      disabled: !groupId,
      onChange: function(e) {
        const v = e && e.target ? e.target.value : "";
        draftRef.current = v;
        setDraftState(v);
        if (pendingConfirm) setPendingConfirm(null);
        const caret = e && e.target && Number.isFinite(e.target.selectionStart) ? e.target.selectionStart : v.length;
        const composingNow = composingRef.current || !!(e && e.nativeEvent && e.nativeEvent.isComposing);
        if (composingNow) setMention(null);
        else updateMentionFrom(v, caret);
        if (error) setError("");
      },
      onSelect: function(e) {
        const el = e && e.target;
        if (!el || typeof el.value !== "string") return;
        const start = el.selectionStart;
        const end = el.selectionEnd;
        if (Number.isFinite(start) && Number.isFinite(end) && start !== end) {
          setMention(null);
          return;
        }
        updateMentionFrom(el.value, Number.isFinite(end) ? end : el.value.length);
      },
      onBlur: function() {
        setMention(null);
      },
      onKeyDown,
      onCompositionStart: function() {
        composingRef.current = true;
        setMention(null);
      },
      onCompositionEnd: function(e) {
        composingRef.current = false;
        const el = e && e.target || taRef.current;
        if (el && typeof el.value === "string") {
          const caret = Number.isFinite(el.selectionStart) ? el.selectionStart : el.value.length;
          updateMentionFrom(el.value, caret);
        }
      }
    },
    menu: mention && mentionItems.length ? h12(
      "div",
      { id: "ec-group-mention-menu", className: "ec-group-mention-menu", role: "listbox", "aria-label": t("groupMentionMenuLabel") },
      mentionItems.map(function(item, ii) {
        const active = ii === mentionActive;
        return h12("button", {
          key: item.key,
          id: "ec-group-mention-opt-" + ii,
          type: "button",
          role: "option",
          "aria-selected": active ? "true" : "false",
          className: "ec-group-mention-item" + (active ? " ec-group-mention-item--active" : ""),
          onMouseDown: function(e) {
            if (e && typeof e.preventDefault === "function") e.preventDefault();
          },
          onMouseEnter: function() {
            if (mention) setMention(Object.assign({}, mention, { index: ii }));
          },
          onClick: function() {
            selectMention(item);
          }
        }, h12("span", { className: "ec-group-mention-name" }, "@" + item.insert));
      })
    ) : null,
    hint,
    voiceActive,
    trailing: [
      h12(EcVoiceButton, { t, sessionId: groupId, disabled: groupVoiceDisabled, available: props.voiceAvailable, transcribe: props.voiceTranscribe, onText: insertGroupVoiceText, onActiveChange: setVoiceActive }),
      runningHere ? h12("button", {
        type: "button",
        className: "ec-stop-btn ec-native-primary",
        disabled: !!props.stopping,
        "aria-label": t("stop"),
        title: t(props.stopping ? "stopping" : "stop"),
        onClick: () => props.onStop()
      }, EC_STOP_SVG) : h12("button", { type: "button", className: "ec-send-btn ec-native-primary", title: sendTitle, "aria-label": sendTitle, "aria-busy": sending ? "true" : void 0, disabled: !canSend, onClick: submit }, EC_SEND_SVG)
    ]
  });
}

// src/client/member-panel.js
var import_react20 = __toESM(require("react"), 1);
var h13 = import_react20.default.createElement;
var sandboxNames = { "read-only": "只读", "workspace-write": "工作区可写", "danger-full-access": "完全访问" };
var option = (value, text) => h13("option", { key: value, value }, text);
var button = (text, onClick, disabled) => h13("button", { type: "button", className: "ec-btn", onClick, disabled }, text);
var field = (label, control) => h13("label", { className: "ec-group-field" }, label, control);
var notice = (error) => error ? h13("div", { role: "alert", className: "ec-errorbar" }, error) : null;
function MemberConfigCard({ entry, group, anchor, t, onUpdateGroup, onClose, cardRef }) {
  const { m, name, label, avatar, mention, dm } = entry;
  const codex = m.provider === "codex";
  const gemini = m.provider === "gemini";
  const remote = m.id === "ds_intranet";
  const channelLabel = channelDisplayName(m.defaultChannel, m.id);
  const [displayName, rename] = import_react20.default.useState(name);
  const [enabled, enable] = import_react20.default.useState(m.enabled !== false);
  const [modelId, chooseModel] = import_react20.default.useState(m.modelId || (codex ? CODEX_DEFAULT_MODEL : ""));
  const [effort, chooseEffort] = import_react20.default.useState(m.defaultEffort || (codex ? "medium" : gemini ? "high" : "auto"));
  const [sandbox, chooseSandbox] = import_react20.default.useState(group.codexSandbox || CODEX_DEFAULT_SANDBOX);
  const [models, setModels] = import_react20.default.useState([]);
  const [saving, setSaving] = import_react20.default.useState(false);
  const [error, setError] = import_react20.default.useState("");
  const lock = import_react20.default.useRef(false);
  import_react20.default.useEffect(() => {
    if (!codex) return;
    let live = true;
    getJsonSameOrigin(CODEX_MODELS_URL).then((data) => {
      if (live) setModels(normalizeCodexModels(data));
    }, () => {
    });
    return () => {
      live = false;
    };
  }, [codex]);
  const choices = new Map(codex ? models.map((x) => [x.slug, x.display_name]) : MODEL_OPTIONS.map((x) => [x.id, x.label]));
  if (codex && !choices.has(CODEX_DEFAULT_MODEL)) choices.set(CODEX_DEFAULT_MODEL, CODEX_DEFAULT_MODEL);
  if (gemini) choices.set("", "跟随默认");
  if (!choices.has(modelId)) choices.set(modelId, modelId);
  const known = models.find((x) => x.slug === modelId);
  const levels = codex ? known?.supported_reasoning_levels.length ? codexEffortChoices(models, modelId) : ["low", "medium", "high", "xhigh"] : gemini ? ["low", "medium", "high"] : ["auto", "normal", "high"];
  const fallback = known?.default_reasoning_level || (gemini ? "high" : codex ? "medium" : "auto");
  const selected = levels.includes(effort) ? effort : levels.includes(fallback) ? fallback : levels[0];
  const effortLabel = (v) => v === "auto" ? "自动" : v === "normal" ? "普通" : t(CODEX_EFFORT_LABEL_KEYS[v]);
  async function locate() {
    setError("");
    try {
      const { personas } = await getJsonSameOrigin(PERSONA_LIST_URL);
      const file = personas?.find((x) => x?.memberId === m.id);
      if (!file?.path) return setError("未找到该成员的人设文件。");
      await revealPath(file.path, { groupId: group.id, anchorId: anchor });
    } catch (err) {
      setError(revealErrorText(t, err));
    }
  }
  async function save() {
    if (lock.current) return;
    const clean = displayName.trim();
    if (!clean || clean.length > 40) return setError("显示名需为 1–40 字。");
    lock.current = true;
    setSaving(true);
    setError("");
    try {
      const employee = { id: m.id, displayName: clean, modelId, defaultEffort: remote ? m.defaultEffort || "auto" : selected };
      await postJsonRemote(EMPLOYEE_SAVE_URL, { group_id: group.id, employee });
      const members = group.members.map((item) => {
        const { id, provider, displayName: displayName2, modelId: modelId2, defaultEffort, defaultChannel, supportedChannels, roleName, prompt, keywords } = item;
        const member = { id, provider, displayName: displayName2, modelId: modelId2, defaultEffort, defaultChannel, supportedChannels, roleName, prompt, keywords, enabled: item.enabled !== false };
        return id === m.id ? { ...member, ...employee, enabled } : member;
      });
      const patch = { group_id: group.id, members };
      if (!enabled && group.synthesis && group.synthesisExecutor === m.id) patch.synthesis = false;
      if (codex) {
        if (anchor) await postJsonRemote(CODEX_PREFS_URL, { dsh_session_id: anchor, sandbox });
        patch.codexSandbox = sandbox;
      }
      await onUpdateGroup(patch);
      onClose();
    } catch (err) {
      setError(remoteErrorText(t, err, "groupDistSaveFailed"));
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }
  return h13(
    "div",
    { className: "ec-qq-member-card", ref: cardRef, role: "dialog", "aria-label": name },
    h13(
      "div",
      { className: "ec-member-profile" },
      avatar(44),
      h13("div", null, h13("strong", null, name), h13("small", null, "渠道：" + channelLabel + " · " + label)),
      button("×", onClose, saving)
    ),
    notice(error),
    h13(ToggleSwitch, { label: t("groupEnableHere"), checked: enabled, disabled: saving, onChange: enable }),
    h13("small", null, "显示名、模型和思考强度同步到所有群。"),
    field("显示名", h13("input", {
      className: "ec-group-input",
      value: displayName,
      maxLength: 40,
      disabled: saving,
      onChange: (e) => rename(e.target.value)
    })),
    field("模型", codex || gemini ? h13("select", {
      className: "ec-group-select",
      value: modelId,
      disabled: saving,
      onChange: (e) => chooseModel(e.target.value)
    }, Array.from(choices, ([id, text]) => option(id, text))) : h13("span", null, modelId || (remote ? "内网远端配置" : "跟随本机 DSH"))),
    field("思考强度", h13("select", {
      className: "ec-group-select",
      value: remote ? "" : selected,
      disabled: saving || remote,
      onChange: (e) => chooseEffort(e.target.value)
    }, remote ? option("", "由内网远端控制") : levels.map((v) => option(v, effortLabel(v))))),
    gemini ? h13("small", null, "选择「跟随默认」时按思考强度匹配 Neon 档位。指定模型时优先使用所选模型。") : null,
    codex ? field("执行权限", h13("select", {
      className: "ec-group-select",
      "data-codex-sandbox": "1",
      value: sandbox,
      disabled: saving,
      onChange: (e) => chooseSandbox(e.target.value)
    }, CODEX_SANDBOX_MODES.map((v) => option(v, sandboxNames[v])))) : null,
    button(t("groupShowPersona"), locate, saving),
    h13("button", { type: "button", className: "ec-btn ec-btn--primary", onClick: save, disabled: saving }, saving ? "保存中…" : t("groupSaveMember")),
    h13("div", { className: "ec-member-actions" }, button("@TA 发言", mention, saving), button("进入私聊", dm, saving))
  );
}
function GroupMemberPanel(props) {
  const { members, busy, t } = props;
  const [selected, select] = import_react20.default.useState("");
  const [saving, setSaving] = import_react20.default.useState(false);
  const [error, setError] = import_react20.default.useState("");
  const lock = import_react20.default.useRef(false);
  const card = import_react20.default.useRef(null);
  import_react20.default.useEffect(() => {
    if (!selected) return;
    const outside = (e) => {
      if (!card.current?.contains(e.target)) select("");
    };
    const escape = (e) => {
      if (e.key === "Escape") select("");
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [selected]);
  const groups = [[], [], []];
  for (const m of members) {
    const off = m.enabled === false;
    const rest = !off && restingBadge(props.cooldowns?.[m.id]);
    const working = !off && !rest && busy.has(m.id);
    const label = off ? "已停用" : rest ? rest.props.title : working ? "回复中" : "在线";
    const level = off ? "idle" : rest ? "warn" : working ? "busy" : "ok";
    const name = memberCanonicalName(m);
    const avatar = (size) => h13(Avatar, { kind: groupMemberAvatarKind(m), size, alt: name, dot: { level, label } });
    const mention = () => {
      select("");
      props.onMention(name);
    };
    const dm = () => {
      select("");
      props.onOpenMemberDm(groupMemberDmEmployee({ memberId: m.id }, m));
    };
    groups[off ? 2 : rest ? 1 : 0].push({ m, name, label, working, rest, avatar, mention, dm });
  }
  groups[0].sort((a, b) => Number(b.working) - Number(a.working));
  function row({ m, name, label, working, rest, avatar, mention, dm }) {
    return h13(
      "div",
      { key: m.id, className: "ec-qq-member-row", title: label },
      h13(
        "button",
        { type: "button", onClick: () => {
          select(m.id);
          setError("");
        } },
        avatar(30),
        h13("span", { className: "ec-qq-member-name" }, h13("span", { className: "ec-group-head-member-name" }, name)),
        m.id === "ds_intranet" ? h13("span", { className: "ec-group-head-channel" }, "内网") : null,
        rest ? h13("small", null, "休假") : working ? h13("small", null, label) : null
      ),
      h13("div", { className: "ec-qq-member-quick" }, button("@", mention), button("私聊", dm))
    );
  }
  const { group, onUpdateGroup } = props;
  const anchor = group.anchorSessionId || props.anchorId;
  const local = members.filter((m) => m.enabled !== false && m.id !== "ds_intranet");
  const current = groups.flat().find((x) => x.m.id === selected);
  async function update(patch) {
    if (lock.current) return;
    lock.current = true;
    setSaving(true);
    setError("");
    try {
      await onUpdateGroup({ group_id: group.id, ...patch });
    } catch (err) {
      setError(remoteErrorText(t, err, "groupDistSaveFailed"));
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }
  return h13(
    "aside",
    { className: "ec-qq-member-panel" },
    h13(
      "section",
      { className: "ec-group-side-settings" },
      h13("h4", null, t("groupDistributionTitle")),
      notice(error),
      h13("label", { className: "ec-group-side-row" }, t("groupModelLabel"), h13("select", {
        className: "ec-group-select ec-group-side-select",
        "data-synthesis-select": "1",
        disabled: saving,
        value: group.synthesis ? group.synthesisExecutor : "",
        onChange: (e) => update(e.target.value ? { synthesis: true, synthesisExecutor: e.target.value } : { synthesis: false })
      }, option("", t("groupSynthesisOff")), local.map((m) => option(m.id, memberCanonicalName(m))))),
      h13(ToggleSwitch, {
        label: t("groupAutoRelay"),
        checked: group.autoHandoff !== false,
        disabled: saving,
        onChange: (autoHandoff) => update({ autoHandoff, autoHandoffMaxHops: 10 })
      }),
      h13(ToggleSwitch, {
        label: t("groupCleanVoice"),
        checked: group.voiceCleanup !== false,
        disabled: saving,
        onChange: (voiceCleanup) => update({ voiceCleanup })
      }),
      h13(WebBridge, { t, roomId: group.id, messages: group.messages || [], anchor, title: props.sessionTitle || group.name })
    ),
    h13(
      "section",
      { className: "ec-group-side-members" },
      groups.map((items, i) => items.length ? h13(
        "section",
        { key: i },
        h13("h4", null, ["在线 / 工作中", "休假中", "已停用"][i] + " · " + items.length),
        items.map(row)
      ) : null)
    ),
    current ? h13(MemberConfigCard, {
      key: current.m.id,
      entry: current,
      group,
      anchor,
      t,
      onUpdateGroup,
      cardRef: card,
      onClose: () => select("")
    }) : null
  );
}

// src/client/group.js
var useState17 = import_react21.default.useState;
var useRef13 = import_react21.default.useRef;
var useEffect17 = import_react21.default.useEffect;
var h14 = import_react21.default.createElement;
function GroupWorkspace(props) {
  const t = props.t;
  const group = props.group && typeof props.group === "object" ? props.group : null;
  const groupId = group && typeof group.id === "string" ? group.id : "";
  const messages = group && Array.isArray(group.messages) ? group.messages : [];
  const activeRuns = groupActiveRunsOf(group);
  const activeBusyMembers = groupActiveBusyMembers(activeRuns);
  const runs = group && Array.isArray(group.runs) ? group.runs : [];
  const latestRun = runs.length ? runs[runs.length - 1] : null;
  const isIntegrating = (run) => ["running", "queued"].includes(run?.synthesis?.status);
  const visibleRuns = activeRuns.slice();
  for (const run of runs) {
    if (run && (run === latestRun || isIntegrating(run)) && !activeRuns.some((a) => a.id === run.id)) visibleRuns.push(run);
  }
  const runningHere = activeRuns.length > 0 || visibleRuns.some(isIntegrating);
  const modelMembers = groupModelMembers(group);
  const groupCodes = props.groupCodes && typeof props.groupCodes.get === "function" ? props.groupCodes : /* @__PURE__ */ new Map();
  const claimErrors = props.groupClaimErrors && typeof props.groupClaimErrors.get === "function" ? props.groupClaimErrors : /* @__PURE__ */ new Map();
  const needsTick = runningHere || groupCodes.size > 0 || messages.some(function(m) {
    return m && m.autoHandoff && m.autoHandoff.state === "countdown";
  });
  const tickNow = useNow(!!needsTick);
  const now = needsTick ? tickNow : Date.now();
  const composerFillPair = useState17(null);
  const composerFill = composerFillPair[0];
  const setComposerFill = composerFillPair[1];
  const [stoppingRuns, setStoppingRuns] = useState17([]);
  const actionErrPair = useState17("");
  const actionError = actionErrPair[0];
  const setActionError = actionErrPair[1];
  const streamRef = useRef13(null);
  const nearBottomRef = useRef13(true);
  const anchorPair = useState17(null);
  const anchorHighlight = anchorPair[0];
  const setAnchorHighlight = anchorPair[1];
  const jumpPair = useState17(false);
  const showJump = jumpPair[0];
  const setShowJump = jumpPair[1];
  const progressSig = (member) => {
    const live = member?.live;
    return [
      member?.memberId,
      member?.status,
      member?.text,
      member?.error,
      member?.waitReason,
      live?.updatedAt,
      live?.thinkingText?.length,
      live?.timeline?.length,
      live?.progressText
    ].join(":");
  };
  const runSig = visibleRuns.map((run) => [run.id, run.status, ...(run.members || []).map(progressSig), progressSig(run.synthesis)].join("|"));
  const contentSig = messages.map(function(m) {
    if (!m) return "";
    return [m.id || "", m.role || "", m.text || "", m.memberId || ""].join("");
  }).join("") + "" + runSig.join("") + "" + Array.from(groupCodes.keys()).join(",") + "" + groupId;
  const onStreamScroll = function(e) {
    const el = e && e.currentTarget || streamRef.current;
    let near = true;
    if (el) {
      const height = typeof el.scrollHeight === "number" ? el.scrollHeight : 0;
      const top = typeof el.scrollTop === "number" ? el.scrollTop : 0;
      const client = typeof el.clientHeight === "number" ? el.clientHeight : 0;
      near = height - top - client < 48;
    }
    nearBottomRef.current = near;
    setShowJump(!near);
  };
  const scrollGroupToBottom = function() {
    const el = streamRef.current;
    if (el) {
      try {
        const top = typeof el.scrollHeight === "number" ? el.scrollHeight : 0;
        if (typeof el.scrollTo === "function") el.scrollTo({ top, behavior: "auto" });
        else el.scrollTop = top;
      } catch (e) {
        try {
          el.scrollTop = el.scrollHeight;
        } catch (e2) {
        }
      }
    }
    nearBottomRef.current = true;
    setShowJump(false);
  };
  useEffect17(function() {
    nearBottomRef.current = true;
    setShowJump(false);
    scrollGroupToBottom();
    setComposerFill(null);
    setStoppingRuns([]);
    setActionError("");
    setAnchorHighlight(null);
  }, [groupId]);
  useEffect17(function() {
    if (!nearBottomRef.current) return;
    scrollGroupToBottom();
  }, [contentSig]);
  useEffect17(function() {
    const ft = props.focusTarget;
    if (!ft || ft.groupId !== groupId) return void 0;
    const jumpSeq = ft.jumpSeq || 0;
    setAnchorHighlight({ runId: ft.runId || "", memberId: ft.memberId || "", remoteRequestId: ft.remoteRequestId || "", stamp: jumpSeq });
    let tries = 0;
    let retryTimer = null;
    const locate = function() {
      try {
        const root = streamRef.current;
        if (!root || typeof root.querySelector !== "function") return false;
        let el = null;
        if (ft.memberId) {
          const mid = String(ft.memberId).replace(/["\\]/g, "\\$&");
          el = root.querySelector('[data-member-id="' + mid + '"]');
        }
        if (!el && ft.remoteRequestId) {
          const rid = String(ft.remoteRequestId).replace(/["\\]/g, "\\$&");
          el = root.querySelector('[data-remote-request-id="' + rid + '"]');
        }
        if (!el && ft.runId) {
          const rid = String(ft.runId).replace(/["\\]/g, "\\$&");
          el = root.querySelector('[data-run-id="' + rid + '"]');
        }
        if (!el) return false;
        if (typeof el.scrollIntoView === "function") el.scrollIntoView({ block: "center", behavior: "smooth" });
        return true;
      } catch (e) {
        return false;
      }
    };
    if (!locate()) {
      retryTimer = setInterval(function() {
        tries += 1;
        if (locate() || tries >= 8) {
          clearInterval(retryTimer);
          retryTimer = null;
        }
      }, 250);
    }
    const clearTimer = setTimeout(function() {
      setAnchorHighlight(null);
    }, 2600);
    return function() {
      if (retryTimer) clearInterval(retryTimer);
      clearTimeout(clearTimer);
    };
  }, [groupId, props.focusTarget && props.focusTarget.jumpSeq]);
  const doCancel = function(runId) {
    const targetRunId = typeof runId === "string" && runId ? runId : "";
    if (!runningHere || stoppingRuns.includes("") || stoppingRuns.includes(targetRunId)) return;
    if (!targetRunId && stoppingRuns.length) return;
    setStoppingRuns((ids) => [...ids, targetRunId]);
    setActionError("");
    Promise.resolve().then(() => targetRunId ? props.onCancelGroup(targetRunId) : props.onCancelGroup()).catch((err) => setActionError(remoteErrorText(t, err, "groupCancelFailed"))).finally(() => setStoppingRuns((ids) => ids.filter((id) => id !== targetRunId)));
  };
  const fillHandoff = function(info, name) {
    if (!info) return;
    setComposerFill({
      seq: Date.now() + Math.random(),
      text: "@" + (name || info.to) + " " + groupHandoffInstruction(info)
    });
  };
  const sendHandoff = function(sourceMessageId, immediate) {
    return props.onCardAction("trigger", { group_id: groupId, sourceMessageId, immediate: immediate === true });
  };
  const cancelHandoff = function(sourceMessageId) {
    return props.onCardAction("cancel-auto", { group_id: groupId, sourceMessageId });
  };
  if (!group) {
    let body2;
    if (props.loading) body2 = h14("div", { className: "ec-empty" }, h14(Spinner), h14("div", { className: "ec-empty-hint" }, t("groupLoading")));
    else if (props.error) body2 = h14(
      "div",
      { className: "ec-errorbar", role: "alert", style: { margin: "12px 16px 0" } },
      h14("span", null, t("groupLoadFailed", { msg: props.error || t("groupLoadErrorGeneric") })),
      typeof props.onRetry === "function" ? h14("button", { type: "button", className: "ec-link", onClick: props.onRetry }, t("retry")) : null
    );
    else body2 = h14("div", { className: "ec-empty" }, h14(GroupGlyph, { size: 44 }), h14("div", { className: "ec-empty-title" }, t("groupEmptyRoomTitle")), h14("div", { className: "ec-empty-hint" }, t("groupEmptyRoomHint")));
    return h14(WorkspaceShell, { t, className: "ec-group" }, body2);
  }
  const streamKids = [];
  if (!messages.length && !runningHere && !latestRun) {
    streamKids.push(h14(
      "div",
      { key: "empty", className: "ec-empty ec-group-empty" },
      h14(GroupGlyph, { size: 40 }),
      h14("div", { className: "ec-empty-title" }, t("groupEmptyMessagesTitle")),
      h14("div", { className: "ec-empty-hint" }, t("groupEmptyMessagesHint"))
    ));
  }
  messages.forEach(function(msg, i) {
    const key = msg && msg.id ? String(msg.id) : "msg-" + i;
    streamKids.push(h14(EcErrorBoundary, {
      key: "msg-" + key,
      renderFallback: function(err, retry) {
        return h14(
          "div",
          { className: "ec-group-msg-error", role: "alert" },
          t("groupMessageRenderFailed", { msg: String(err && err.message || err || "") }),
          typeof retry === "function" ? h14("button", { type: "button", className: "ec-link", onClick: retry }, t("retry")) : null
        );
      }
    }, h14(GroupMessageItem, {
      t,
      msg,
      group,
      onReload: props.onRetry,
      anchorId: props.anchorId || "",
      groupRunning: activeRuns.length > 0,
      busyMemberIds: activeBusyMembers,
      onHandoffSend: sendHandoff,
      onHandoffCancel: cancelHandoff,
      now,
      onHandoffFill: fillHandoff
    })));
  });
  const runFallback = (err, retry) => h14(
    "div",
    { className: "ec-group-msg-error", role: "alert" },
    t("groupRunRenderFailed", { msg: String(err?.message || err || "") }),
    retry ? h14("button", { type: "button", className: "ec-link", onClick: retry }, t("retry")) : null
  );
  function addCard(run, member, isSynthesis = false) {
    const memberId = member.memberId;
    const highlight = !!anchorHighlight && anchorHighlight.runId === run.id && (!anchorHighlight.memberId && !anchorHighlight.remoteRequestId || anchorHighlight.memberId === memberId || anchorHighlight.remoteRequestId && anchorHighlight.remoteRequestId === member.remoteRequestId);
    const key = run.id + ":" + (isSynthesis ? "synthesis" : memberId);
    streamKids.push(h14(
      EcErrorBoundary,
      { key, resetKey: key, renderFallback: runFallback },
      h14(GroupMemberRunCard, {
        t,
        run,
        member,
        isSynthesis,
        highlight,
        now,
        codes: groupCodes,
        claimErrors,
        meta: modelMembers.find((m) => m.id === memberId),
        onOpenMemberDm: props.onOpenMemberDm,
        onReload: props.onRetry,
        onCancel: props.onCancelGroup ? doCancel : null,
        canceling: stoppingRuns.includes("") || stoppingRuns.includes(run.id)
      })
    ));
  }
  const failed = (status) => ["failed", "timeout", "cancelled"].includes(status);
  for (const run of visibleRuns) {
    const active = activeRuns.includes(run);
    const latest = run.id === latestRun?.id;
    for (const member of run.members || []) {
      if (!member || !active && !(latest && failed(member.status))) continue;
      if (groupRunHasMemberMessage(messages, run.id, member)) continue;
      addCard(run, member);
    }
    const synth = run.synthesis;
    const hasAnswer = groupRunHasSynthesisMessage(messages, run.id);
    if (synth && !hasAnswer && (isIntegrating(run) || failed(synth.status) && (latest || active) || active && synth.status === "done")) {
      const provider = synth.executor ? groupSynthesisExecutorOf(synth) : group.synthesisExecutor || "gemini";
      const displayName = synth.roleName || (synth.executorName ? synth.executorName + "·整合" : groupSynthesisRoleName(provider));
      addCard(run, { ...synth, memberId: provider, displayName }, true);
    } else if ((!synth || synth.status === "none") && run.status === "waiting_handoff") {
      streamKids.push(h14(
        "div",
        { key: "wait-" + run.id, className: "ec-note", role: "status" },
        t("groupStatusWaitingHandoff") + " · " + t((run.called || run.members || []).length >= 2 ? "groupHandoffWaitSynthesisMulti" : "groupHandoffWaitSynthesisSingle")
      ));
    }
    if (latest && !runningHere && props.onIntegrate && ["done", "partial"].includes(run.status) && !hasAnswer && synth?.status !== "done" && (run.members || []).filter((m) => m?.status === "done" && m.text?.trim()).length >= 2) {
      streamKids.push(h14(GroupIntegrateBar, { key: "integrate-" + run.id, t, group, run, onIntegrate: props.onIntegrate, onReload: props.onRetry }));
    }
  }
  const stream = h14("div", {
    key: "stream",
    ref: streamRef,
    className: "ec-remote-stream ec-group-stream",
    onScroll: onStreamScroll
  }, h14("div", { className: "ec-remote-stream-inner" }, streamKids));
  const jump = showJump ? h14("button", { key: "jump", type: "button", className: "ec-jump", onClick: function() {
    scrollGroupToBottom();
  } }, "↓ " + t("backToLatest")) : null;
  const body = [];
  if (props.error) {
    body.push(h14(
      "div",
      { key: "refresh-err", className: "ec-errorbar", role: "alert", style: { margin: "8px 16px 0" } },
      h14("span", null, t("groupRefreshFailed", { msg: props.error || t("groupLoadErrorGeneric") })),
      typeof props.onRetry === "function" ? h14("button", { type: "button", className: "ec-link", onClick: props.onRetry }, t("retry")) : null
    ));
  }
  if (actionError) {
    body.push(h14(
      "div",
      { key: "action-err", className: "ec-errorbar", role: "alert", style: { margin: "8px 16px 0" } },
      h14("span", null, actionError),
      h14("button", { type: "button", className: "ec-link", onClick: function() {
        setActionError("");
      } }, t("dismiss"))
    ));
  }
  body.push(h14(GroupTurnCards, {
    key: "turn-cards",
    t,
    turns: Array.isArray(group.turns) ? group.turns : [],
    messages
  }));
  body.push(h14("div", { key: "stream-wrap", className: "ec-remote-stream-wrap" }, stream, jump));
  body.push(h14(EcErrorBoundary, {
    key: "group-composer-boundary",
    renderFallback: function(err, retry) {
      return h14(
        "div",
        { className: "ec-composer-wrap ec-group-composer" },
        h14("div", { className: "ec-errorbar", role: "alert" }, h14("span", null, t("groupComposerError", { msg: String(err && err.message || err || "") })), typeof retry === "function" ? h14("button", { type: "button", className: "ec-link", onClick: retry }, t("retry")) : null)
      );
    }
  }, h14(GroupComposer, {
    t,
    group,
    onSend: props.onSendGroup,
    runningHere,
    stopping: stoppingRuns.length > 0,
    onStop: () => doCancel(),
    codegraphAvailable: props.codegraphAvailable,
    codegraphBusy: props.codegraphBusy,
    onCodegraphSync: props.onCodegraphSync,
    commandNotice: props.commandNotice,
    fillDraft: composerFill,
    voiceTranscribe: props.voiceTranscribe,
    voiceAvailable: props.voiceAvailable
  })));
  return h14(
    WorkspaceShell,
    { t, className: "ec-group" },
    h14(
      "div",
      { className: "ec-group-main-layout" },
      h14("div", { className: "ec-group-chat-col" }, body),
      props.groupPanelOpen !== false ? h14(EcErrorBoundary, {
        key: "group-panel",
        resetKey: groupId,
        renderFallback: (_, retry) => h14("button", { type: "button", className: "ec-btn", onClick: retry }, t("groupPanelRetry"))
      }, h14(GroupMemberPanel, {
        key: groupId,
        t,
        members: modelMembers,
        busy: activeBusyMembers,
        cooldowns: props.cooldowns,
        onMention: (name) => setComposerFill({ seq: Date.now() + Math.random(), mode: "append", text: "@" + name + " " }),
        onOpenMemberDm: props.onOpenMemberDm,
        group,
        anchorId: props.anchorId,
        sessionTitle: props.sessionTitle,
        onUpdateGroup: props.onUpdateGroup
      })) : null
    )
  );
}

// src/client/drawers.js
var import_react22 = __toESM(require("react"), 1);
var h15 = import_react22.default.createElement;
var useState18 = import_react22.default.useState;
var useEffect18 = import_react22.default.useEffect;
function PendingInboxBar(props) {
  const t = props.t;
  const items = Array.isArray(props.items) ? props.items : [];
  const count = items.length;
  const loaded = props.loaded === true;
  const failed = !loaded && !!props.error;
  let badge = null;
  if (failed) badge = h15("span", { className: "ec-inbox-badge ec-inbox-badge--unknown", "aria-hidden": true }, t("groupInboxCountUnknown"));
  else if (loaded) badge = h15("span", { className: "ec-inbox-badge" + (count > 0 ? "" : " ec-inbox-badge--zero"), "aria-hidden": true }, String(count));
  const note = typeof props.note === "string" ? props.note : "";
  return h15(
    "div",
    { className: "ec-inbox-bar" },
    h15("span", { className: "ec-inbox-bar-note", role: note ? "status" : void 0, title: note || void 0 }, note),
    h15("button", {
      type: "button",
      className: "ec-inbox-bar-btn",
      "aria-haspopup": "dialog",
      "aria-expanded": !!props.open,
      "aria-label": loaded ? t("groupInboxOpenAria", { n: count }) : t("groupInboxTitle"),
      title: t("groupInboxHint"),
      onClick: props.onOpen
    }, h15("span", null, t("groupInboxTitle")), badge)
  );
}
function PendingInboxDrawer(props) {
  const t = props.t;
  const open = !!props.open;
  useEffect18(function() {
    if (!open || typeof document === "undefined") return void 0;
    const onKey = function(e) {
      if (e && e.key === "Escape") {
        try {
          props.onClose();
        } catch (e2) {
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return function() {
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  if (!open) return null;
  const items = Array.isArray(props.items) ? props.items : [];
  const now = typeof props.now === "number" ? props.now : Date.now();
  const loadingFirst = !props.loaded && props.loading;
  const failedFirst = !props.loaded && !!props.error;
  let body;
  if (loadingFirst) {
    body = h15("div", { className: "ec-inbox-empty" }, h15(Spinner, { small: true }), h15("span", null, t("groupInboxLoading")));
  } else if (failedFirst) {
    body = h15(
      "div",
      { className: "ec-inbox-empty" },
      h15("span", { role: "alert" }, t("groupInboxLoadFailed", { msg: props.error })),
      h15("button", { type: "button", className: "ec-link", onClick: props.onRetry }, t("groupInboxRetry"))
    );
  } else {
    body = [
      props.error ? h15("div", { key: "stale", className: "ec-note", role: "status" }, t("groupInboxStaleNotice") + " " + t("groupInboxLoadFailed", { msg: props.error })) : null,
      items.length ? h15("div", { key: "list", className: "ec-inbox-list" }, items.map(function(item, idx) {
        const it = item || {};
        const where = groupInboxWhere(t, it);
        const member = typeof it.memberName === "string" && it.memberName ? it.memberName : "";
        const when = groupInboxWhen(t, it, now);
        return h15(
          "button",
          {
            key: String(it.id || "inbox-" + idx),
            type: "button",
            className: "ec-inbox-item",
            title: t("groupInboxGo"),
            onClick: function() {
              if (typeof props.onJump === "function") props.onJump(it);
            }
          },
          h15(
            "span",
            { className: "ec-inbox-item-head" },
            h15("span", { className: "ec-inbox-item-type ec-inbox-item-type--" + String(it.type || "") }, groupInboxTypeLabel(t, it.type)),
            h15("span", { className: "ec-inbox-item-where" }, where),
            h15("span", { className: "ec-inbox-item-go", "aria-hidden": true }, t("groupInboxGo") + " →")
          ),
          h15("span", { className: "ec-inbox-item-summary" }, groupInboxSummaryOf(t, it)),
          h15(
            "span",
            { className: "ec-inbox-item-meta" },
            member ? h15("span", null, t("groupInboxMember", { name: member })) : null,
            when ? h15("span", null, when) : null,
            it.hasCode === true ? h15("span", { className: "ec-inbox-code-hint" }, t("groupInboxCodeHint")) : null
          )
        );
      })) : null,
      !items.length && !props.error ? h15("div", { key: "empty", className: "ec-inbox-empty" }, h15("span", null, t("groupInboxEmpty"))) : null
    ];
  }
  const fallback = function(err) {
    return h15(
      "div",
      { className: "ec-drawer-layer" },
      h15("div", { className: "ec-drawer-mask", onClick: props.onClose }),
      h15(
        "aside",
        { className: "ec-drawer ec-inbox-drawer", role: "dialog", "aria-modal": "true", "aria-label": t("groupInboxTitle") },
        h15(
          "div",
          { className: "ec-drawer-head" },
          h15("div", { className: "ec-drawer-title" }, t("groupInboxTitle")),
          h15("button", { type: "button", className: "ec-icon-btn ec-group-drawer-close", title: t("dismiss"), "aria-label": t("dismiss"), onClick: props.onClose }, "✕")
        ),
        h15(
          "div",
          { className: "ec-drawer-body" },
          h15("div", { className: "ec-errorbar", role: "alert" }, h15("span", null, t("groupInboxLoadFailed", { msg: String(err && err.message || err || "") })))
        )
      )
    );
  };
  return h15(
    EcErrorBoundary,
    { resetKey: open ? "open" : "closed", renderFallback: fallback },
    h15(
      "div",
      { className: "ec-drawer-layer" },
      h15("div", { className: "ec-drawer-mask", onClick: props.onClose }),
      h15(
        "aside",
        { className: "ec-drawer ec-inbox-drawer", role: "dialog", "aria-modal": "true", "aria-label": t("groupInboxTitleN", { n: items.length }) },
        h15(
          "div",
          { className: "ec-drawer-head" },
          h15(
            "div",
            { className: "ec-drawer-headcol" },
            h15("div", { className: "ec-drawer-title" }, t("groupInboxTitleN", { n: items.length })),
            h15("div", { className: "ec-note" }, t("groupInboxHint"))
          ),
          h15("button", { type: "button", className: "ec-icon-btn ec-group-drawer-close", title: t("dismiss"), "aria-label": t("dismiss"), onClick: props.onClose }, "✕")
        ),
        h15("div", { className: "ec-drawer-body" }, body)
      )
    )
  );
}
function buildRows(visible, known, statuses, employee, t, activeSessionId, remoteKnown) {
  const rows = visible.map(function(s) {
    const kb = known.get(s.id);
    const bound = !!(kb && kb.bound);
    const st = statuses && typeof statuses.get === "function" ? statuses.get(s.id) : null;
    let summary = "";
    let remoteBusy = false;
    if (employee === "gemini") {
      summary = bound ? kb.excerpt || t("boundGemini") : t("noGeminiYet");
    } else if (employee === "ds_intranet") {
      const entry = remoteKnown && typeof remoteKnown.get === "function" ? remoteKnown.get(s.id) : null;
      const remoteSnap = entry && entry.snapshot ? entry.snapshot : entry;
      summary = remoteRowSummary(remoteSnap, s.id, t);
      remoteBusy = entry && entry.busy !== void 0 ? !!entry.busy : remoteRowBusy(remoteSnap, s.id);
    } else {
      const dir = baseName(s.cwd);
      summary = (dir ? dir + " · " : "") + t(dsCodeOfStatus(st).key);
    }
    const running = !!activeSessionId && activeSessionId === s.id || !!(kb && (kb.running || kb.activeTurnId));
    const employeeRunning = employee === "deepseek" ? !!(st && (st.running || pendingKindOf(st))) : employee === "ds_intranet" ? remoteBusy : running;
    return {
      session: s,
      bound,
      showBind: employee === "gemini" && bound,
      summary,
      running,
      employeeRunning
    };
  });
  return rows;
}
var FOLDER_ICON = h15(
  "svg",
  { width: 15, height: 15, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true },
  h15("path", { d: "M2 4.5A1.5 1.5 0 0 1 3.5 3h2.7l1.3 1.5h5A1.5 1.5 0 0 1 14 6v5.5A1.5 1.5 0 0 1 12.5 13h-9A1.5 1.5 0 0 1 2 11.5z" })
);
var UNDO_ICON = h15(
  "svg",
  { width: 15, height: 15, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true },
  h15("path", { d: "M5.5 3 2.5 6l3 3" }),
  h15("path", { d: "M3 6h6.5a3.5 3.5 0 1 1 0 7H7.5" })
);
var CLOSE_ICON = h15(
  "svg",
  { width: 15, height: 15, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", "aria-hidden": true },
  h15("path", { d: "M4 4l8 8M12 4l-8 8" })
);
var HISTORY_ICON = h15(
  "svg",
  { width: 15, height: 15, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true },
  h15("circle", { cx: 8, cy: 8, r: 5.5 }),
  h15("path", { d: "M8 5v3l2 1.5" })
);
function MemoryRepoDrawer({ t, onClose }) {
  const [data, setData] = useState18(null);
  const [error, setError] = useState18("");
  const [busy, setBusy] = useState18(false);
  const load = function() {
    return getJsonSameOrigin("/agy-panel/api/memory-repo/summary").then(setData);
  };
  useEffect18(function() {
    load().catch(function() {
      setError("记忆暂不可用");
    });
  }, []);
  const revert = function(hash) {
    setBusy(true);
    setError("");
    postJsonRemote("/agy-panel/api/memory-repo/revert", { hash }).then(load).catch(function() {
      setError("撤销或刷新失败，请检查本地记忆");
    }).finally(function() {
      setBusy(false);
    });
  };
  const [tab, setTab] = useState18(0);
  const [showHistory, setShowHistory] = useState18(false);
  const tabs = ["TA 眼中的你", "共同记忆", "日记本"];
  const members = { deepseek: "DeepSeek", gemini: "Gemini", codex: "ChatGPT" };
  const { sections = {}, stats = {}, commits = [] } = data || {};
  const archiveCount = sections.archivedJournal?.length || 0;
  const time = (stamp) => stamp ? new Date(stamp).toLocaleString("zh-CN", { dateStyle: "medium", timeStyle: "short" }) : "";
  const empty = (text) => h15("p", { className: "ec-mem-quiet" }, text);
  const entries = (rows) => rows?.length ? h15("ul", { className: "ec-mem-items" }, rows.map((row) => h15("li", { key: row.id, "data-major": row.importance >= 4 }, row.summary))) : empty("还在慢慢熟悉中…");
  function journal(rows) {
    if (!rows?.length) return empty("她还在构思…");
    const dates = /* @__PURE__ */ new Map();
    for (const row of rows) {
      if (!dates.has(row.eventDate)) dates.set(row.eventDate, []);
      dates.get(row.eventDate).push(row);
    }
    return [...dates].map(([date, items]) => h15(
      "section",
      { key: date, className: "ec-mem-day" },
      h15("time", null, date),
      entries(items)
    ));
  }
  function content() {
    if (showHistory) return commits.length ? commits.map((c) => {
      const match = c.message.match(/^(distill|consolidate)\(([^)]+)\):\s*(.*)$/);
      const scope = match?.[2];
      const source = members[scope] || (scope === "journal" ? "日记" : "共同印象");
      const badge = match?.[1] === "consolidate" ? scope === "journal" ? "回顾 · 日记" : "整理 · " + source : source;
      return h15(
        "section",
        { key: c.hash, className: "ec-mem-day" },
        h15(
          "header",
          null,
          h15("b", null, badge),
          h15("time", null, time(c.date)),
          c.reverted ? h15("small", null, "已撤销") : h15("button", {
            type: "button",
            className: "ec-icon-btn",
            disabled: busy,
            title: t("memoryRepoRevert"),
            "aria-label": t("memoryRepoRevert"),
            onClick: () => revert(c.hash)
          }, UNDO_ICON)
        ),
        h15("p", null, match?.[3] || c.message)
      );
    }) : empty("还没有整理足迹。");
    if (tab === 0) return Object.entries(members).map(([kind, name]) => h15(
      "section",
      { key: kind, className: "ec-mem-card" },
      h15(
        "header",
        null,
        h15(Avatar, { kind, size: 34, alt: name }),
        h15("div", null, h15("strong", null, name)),
        h15("time", null, time(sections.bondLastUpdatedAt?.[kind]))
      ),
      entries(sections.bonds?.[kind])
    ));
    if (tab === 1) return h15(
      "section",
      { className: "ec-mem-card" },
      h15("strong", null, "我们共同记住的事"),
      entries(sections.core)
    );
    return h15(
      "section",
      { className: "ec-mem-card" },
      journal(sections.recentJournal),
      h15(
        "details",
        null,
        h15("summary", null, archiveCount >= 20 ? "更早的日记（最近 20 条）" : "更早的日记（" + archiveCount + " 条）"),
        journal(sections.archivedJournal)
      )
    );
  }
  return h15(
    "div",
    { className: "ec-drawer-layer" },
    h15("div", { className: "ec-drawer-mask", onClick: onClose }),
    h15(
      "aside",
      { className: "ec-drawer ec-memory", role: "dialog", "aria-label": t("memoryRepoTitle") },
      h15(
        "div",
        { className: "ec-drawer-head" },
        h15(
          "div",
          { className: "ec-drawer-headcol" },
          h15("strong", null, t("memoryRepoTitle")),
          h15("small", null, "在相处中慢慢沉淀下来的了解与日记")
        ),
        h15("button", { type: "button", className: "ec-icon-btn", title: t("dismiss"), "aria-label": t("dismiss"), onClick: onClose }, CLOSE_ICON)
      ),
      error ? h15("div", { className: "ec-errorbar", role: "alert" }, error) : null,
      data ? h15(
        import_react22.default.Fragment,
        null,
        h15(
          "div",
          { className: "ec-mem-actions" },
          h15("small", null, stats.lastConsolidatedAt ? "上次梳理 " + time(stats.lastConsolidatedAt) : "还没梳理过"),
          h15("button", {
            type: "button",
            className: "ec-icon-btn",
            title: "整理足迹",
            "aria-label": "整理足迹",
            "aria-pressed": showHistory,
            onClick: () => setShowHistory((v) => !v)
          }, HISTORY_ICON),
          h15("button", {
            type: "button",
            className: "ec-icon-btn",
            title: t("groupRevealTitle", { path: data.repoDir }),
            "aria-label": t("revealInExplorer"),
            onClick: () => revealPath(data.repoDir, {}).catch((err) => setError(revealErrorText(t, err)))
          }, FOLDER_ICON)
        ),
        h15(
          "div",
          { className: "ec-mem-tabs", role: "group", "aria-label": "记忆分类" },
          tabs.map((name, i) => h15("button", {
            type: "button",
            key: name,
            "aria-pressed": !showHistory && tab === i,
            onClick: () => {
              setShowHistory(false);
              setTab(i);
            }
          }, name))
        ),
        h15("div", { key: showHistory ? "history" : tab, className: "ec-drawer-body" }, content())
      ) : !error && h15(Spinner)
    )
  );
}

// src/client/sidebar.js
var import_react23 = __toESM(require("react"), 1);
var useState19 = import_react23.default.useState;
var h16 = import_react23.default.createElement;
var SHOW_ARCHIVED_KEY = "ec.groups.showArchived.v1";
function readShowArchived() {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(SHOW_ARCHIVED_KEY) === "1";
  } catch (e) {
    return false;
  }
}
function writeShowArchived(value) {
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(SHOW_ARCHIVED_KEY, value ? "1" : "0");
  } catch (e) {
  }
}
function toneOf(key) {
  const s = String(key || "");
  let n = 0;
  for (let i = 0; i < s.length; i++) n = n * 31 + s.charCodeAt(i) >>> 0;
  return n % 6;
}
function GroupLetterAvatar(props) {
  const name = String(props.name || "").trim();
  const letter = Array.from(name)[0] || "群";
  const tone = toneOf(props.id || name);
  return h16("span", {
    className: "ec-qq-letter-avatar ec-qq-letter-avatar--t" + tone + (props.size ? " ec-qq-letter-avatar--" + props.size : ""),
    "aria-hidden": "true",
    "data-group-avatar": props.id || void 0
  }, letter);
}
function ArchiveIcon() {
  return h16(
    "svg",
    { viewBox: "0 0 16 16", width: 14, height: 14, "aria-hidden": "true", fill: "none" },
    h16("path", { d: "M2.5 5.5h11v8h-11zM2 3h12v2.5H2zM6 8.2h4", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round", strokeLinejoin: "round" })
  );
}
function MemoryIcon() {
  return h16(
    "svg",
    { viewBox: "0 0 16 16", width: 14, height: 14, "aria-hidden": "true", fill: "none" },
    h16("path", { d: "M8 4.2C6.8 3.2 4.9 2.8 2.5 3.1v9.3c2.4-.3 4.3.1 5.5 1.1m0-9.3c1.2-1 3.1-1.4 5.5-1.1v9.3c-2.4-.3-4.3.1-5.5 1.1m0-9.3v9.3", stroke: "currentColor", strokeWidth: 1.35, strokeLinecap: "round", strokeLinejoin: "round" })
  );
}
function QqSidebar(props) {
  const t = props.t;
  const variant = props.variant || "inline";
  const directItems = Array.isArray(props.directItems) ? props.directItems : [];
  const rooms = Array.isArray(props.rooms) ? props.rooms : [];
  const showPair = useState19(readShowArchived);
  const showArchived = showPair[0];
  const setShowArchived = showPair[1];
  const busyPair = useState19("");
  const busyId = busyPair[0];
  const setBusyId = busyPair[1];
  const errPair = useState19("");
  const error = errPair[0];
  const setError = errPair[1];
  const activeDirect = props.activeDirect || "";
  const activeGroupId = props.activeGroupId || "";
  const toggleArchived = function() {
    const next = !showArchived;
    setShowArchived(next);
    writeShowArchived(next);
  };
  const sortedRooms = rooms.filter(function(r) {
    return r && typeof r.id === "string";
  }).slice().sort(function(a, b) {
    const ua = Math.max(Number(a.lastMessageAt) || 0, Number(a.updatedAt) || 0);
    const ub = Math.max(Number(b.lastMessageAt) || 0, Number(b.updatedAt) || 0);
    return ub - ua;
  });
  const visibleRooms = sortedRooms.filter(function(r) {
    return showArchived || r.archived !== true;
  });
  const archiveRoom = function(room) {
    if (!room || !room.id || busyId) return;
    setBusyId(room.id);
    setError("");
    Promise.resolve().then(function() {
      return props.onArchiveRoom({ roomId: room.id, archived: room.archived !== true });
    }).then(function() {
      setBusyId("");
    }, function(err) {
      setBusyId("");
      setError(remoteErrorText(t, err, "archiveFailed"));
    });
  };
  const rows = directItems.map(function(item) {
    const displayName = item.display_name || directDmName(item.employee_id);
    const channelLabel = item.channel_label || channelDisplayName(item.channel, item.employee_id);
    const active = activeDirect === item.employee_id;
    const st = typeof props.statusFor === "function" ? props.statusFor(item.employee_id) : null;
    return h16(
      "button",
      {
        key: "direct-" + item.employee_id,
        type: "button",
        className: "ec-qq-direct-row" + (active ? " ec-qq-row--active" : ""),
        "data-direct-employee": item.employee_id,
        "aria-current": active ? "page" : void 0,
        title: displayName + " · 渠道：" + channelLabel,
        onClick: function() {
          if (typeof props.onSelectDirect === "function") props.onSelectDirect(item.employee_id);
        }
      },
      h16(Avatar, { kind: item.employee_id, size: 32, alt: displayName, dot: st ? { level: st.level, label: st.label, spinning: st.spinning } : null }),
      h16(
        "span",
        { className: "ec-qq-row-body" },
        h16("span", { className: "ec-qq-row-title" }, displayName),
        h16("span", { className: "ec-qq-row-sub" }, channelLabel)
      ),
      active ? h16("span", { className: "ec-qq-row-arrow", "aria-hidden": true }, "›") : null
    );
  });
  const groupRows = visibleRooms.map(function(room) {
    const active = activeGroupId === room.id;
    const title = room.name || room.title || t("groupUnnamed");
    const sender = typeof room.lastMessageSender === "string" ? room.lastMessageSender.trim() : "";
    const preview = room.lastMessagePreview ? String(room.lastMessagePreview).replace(/\s+/g, " ").slice(0, 80) : "";
    const sub = preview ? [sender, preview].filter(Boolean).join(" · ") : "";
    const archived = room.archived === true;
    const running = room.activeRunStatus === "running" || room.activeRunStatus === "queued";
    const archiveLabel = archived ? t("groupUnarchive") : t("groupArchive");
    return h16(
      "div",
      {
        key: "group-" + room.id,
        className: "ec-qq-group-row" + (active ? " ec-qq-row--active" : "") + (archived ? " ec-qq-group-row--archived" : ""),
        "data-room-id": room.id,
        "data-archived": archived ? "true" : "false"
      },
      h16(
        "button",
        {
          type: "button",
          className: "ec-qq-group-main",
          title,
          onClick: function() {
            if (typeof props.onSelectGroup === "function") props.onSelectGroup(room);
          }
        },
        h16(
          "span",
          { className: "ec-qq-letter-wrap" },
          h16(GroupLetterAvatar, { id: room.id, name: title }),
          running ? h16("span", { className: "ec-qq-run-dot", "aria-hidden": "true" }) : null
        ),
        h16(
          "span",
          { className: "ec-qq-row-body" },
          h16(
            "span",
            { className: "ec-qq-row-line" },
            h16("span", { className: "ec-qq-row-title" }, title),
            archived ? h16("span", { className: "ec-qq-archived-badge" }, t("groupArchived")) : null,
            h16("span", { className: "ec-qq-row-time" }, fmtRowTime(room.lastMessageAt || room.updatedAt))
          ),
          sub ? h16("span", { className: "ec-qq-row-sub" }, sub) : null
        )
      ),
      h16("button", {
        type: "button",
        className: "ec-qq-row-archive",
        title: archiveLabel,
        "aria-label": archiveLabel,
        "data-archive-room": room.id,
        disabled: busyId === room.id,
        onClick: function(e) {
          if (e && typeof e.stopPropagation === "function") e.stopPropagation();
          archiveRoom(room);
        }
      }, h16(ArchiveIcon))
    );
  });
  return h16(
    "aside",
    {
      className: "ec-sessions ec-qq-sidebar" + (variant === "full" ? " ec-sessions--full" : "") + " ec-qq-sidebar--" + variant,
      "aria-label": t("groupSidebarLabel") || t("sessionsTitle") || "AI"
    },
    h16(
      "div",
      { className: "ec-sessions-head ec-qq-side-head" },
      h16("span", { className: "ec-sessions-title" }, t("directDmTitle")),
      props.onCollapse ? h16("button", { type: "button", className: "ec-icon-btn ec-qq-collapse-btn", title: t("sessionsCollapse"), "aria-label": t("sessionsCollapse"), onClick: props.onCollapse }, "«") : null
    ),
    h16("div", { className: "ec-qq-direct-list", role: "list" }, rows),
    h16(
      "div",
      { className: "ec-sessions-head ec-qq-group-head" },
      h16("span", { className: "ec-sessions-title" }, t("groupListTitle")),
      h16("button", { type: "button", className: "ec-sessions-new ec-qq-create-btn", "data-create-group": "1", onClick: props.onCreateGroup }, "+ " + t("groupNewBtn"))
    ),
    error ? h16("div", { className: "ec-errorbar ec-qq-error", role: "alert" }, h16("span", null, error)) : null,
    h16(
      "div",
      { className: "ec-sessions-scroll ec-qq-groups" + (variant === "full" ? " ec-qq-groups--full" : "") },
      groupRows.length ? groupRows : h16("div", { className: "ec-sessions-empty ec-qq-empty" }, t("groupNoRooms"))
    ),
    h16(
      "div",
      { className: "ec-qq-side-foot" },
      h16(ToggleSwitch, { label: t("groupShowArchived"), checked: showArchived, onChange: toggleArchived, dataAttr: { "data-show-archived": "1" } }),
      h16(
        "button",
        { type: "button", className: "ec-btn ec-qq-memory-btn", "data-open-memory": "1", onClick: props.onOpenMemory },
        h16(MemoryIcon),
        h16("span", null, t("groupMemoryRepo"))
      )
    )
  );
}

// src/client/create-group-modal.js
var import_react24 = __toESM(require("react"), 1);
var useState20 = import_react24.default.useState;
var useEffect19 = import_react24.default.useEffect;
var h17 = import_react24.default.createElement;
function CreateGroupModal(props) {
  const t = props.t;
  const [name, setName] = useState20("");
  const [cwd, setCwd] = useState20("");
  const [busy, setBusy] = useState20(false);
  const [error, setError] = useState20("");
  const open = !!props.open;
  useEffect19(function() {
    if (!open) return;
    setName("");
    setCwd("");
    setError("");
    setBusy(false);
  }, [open]);
  if (!open) return null;
  const workspaces = props.workspaces && Array.isArray(props.workspaces.items) ? props.workspaces.items : [];
  const pickWorkspace = function(path) {
    const next = String(path || "");
    setCwd(next);
    if (!name.trim() && next) setName(baseName(next));
    setError("");
  };
  const onCwdInput = function(value) {
    setCwd(value);
    if (!name.trim() && value.trim()) setName(baseName(value.trim()));
    if (error) setError("");
  };
  const submit = function() {
    if (busy) return;
    const cleanName = name.trim();
    const cleanCwd = cwd.trim();
    if (!cleanName || cleanName.length > 80) {
      setError(t("groupNameInvalid", { max: 80 }));
      return;
    }
    if (!cleanCwd) {
      setError(t("createGroupCwdRequired"));
      return;
    }
    setBusy(true);
    setError("");
    Promise.resolve().then(function() {
      return props.onSubmit({ name: cleanName, cwd: cleanCwd });
    }).then(function() {
      setBusy(false);
      props.onClose();
    }, function(err) {
      setBusy(false);
      setError(remoteErrorText(t, err, "createGroupFailed"));
    });
  };
  return h17(
    "div",
    { className: "ec-drawer-layer ec-group-modal-layer ec-create-group-layer" },
    h17("div", { className: "ec-drawer-mask", onClick: function() {
      if (!busy && typeof props.onClose === "function") props.onClose();
    } }),
    h17(
      "div",
      { className: "ec-group-modal ec-create-group-modal", role: "dialog", "aria-modal": "true", "aria-label": t("createGroupTitle") },
      h17(
        "div",
        { className: "ec-drawer-head" },
        h17("div", { className: "ec-drawer-title" }, t("createGroupTitle")),
        h17("button", { type: "button", className: "ec-icon-btn ec-create-group-close", title: t("dismiss"), "aria-label": t("dismiss"), disabled: busy, onClick: function() {
          if (!busy && typeof props.onClose === "function") props.onClose();
        } }, "✕")
      ),
      h17(
        "div",
        { className: "ec-group-modal-body" },
        error ? h17("div", { className: "ec-errorbar ec-create-group-error", role: "alert" }, h17("span", null, error)) : null,
        h17(
          "label",
          { className: "ec-group-field" },
          h17("span", null, t("groupNameLabel")),
          h17("input", { type: "text", className: "ec-group-input ec-create-group-name", value: name, maxLength: 80, disabled: busy, placeholder: t("groupNamePlaceholder"), onChange: function(e) {
            setName(e && e.target ? e.target.value : "");
            if (error) setError("");
          } })
        ),
        h17("div", { className: "ec-note" }, t("groupNameHint", { max: 80 })),
        h17(
          "label",
          { className: "ec-group-field" },
          h17("span", null, t("groupWorkspaceLabel")),
          h17("input", { type: "text", className: "ec-group-input ec-create-group-cwd", value: cwd, disabled: busy, placeholder: t("groupWorkspacePlaceholder"), onChange: function(e) {
            onCwdInput(e && e.target ? e.target.value : "");
          } })
        ),
        workspaces.length ? h17(
          "div",
          { className: "ec-create-group-workspaces" },
          h17("div", { className: "ec-note" }, t("groupWorkspaceExisting")),
          workspaces.filter(function(w) {
            return w && typeof w.path === "string" && w.path;
          }).map(function(w) {
            const active = cwd === w.path;
            return h17("button", {
              key: w.workspaceId || w.path,
              type: "button",
              disabled: busy,
              className: "ec-create-group-ws" + (active ? " ec-create-group-ws--active" : ""),
              title: w.path,
              onClick: function() {
                pickWorkspace(w.path);
              }
            }, h17("span", { className: "ec-create-group-ws-name" }, w.title || baseName(w.path)), h17("span", { className: "ec-create-group-ws-path" }, w.path));
          })
        ) : null,
        h17(
          "div",
          { className: "ec-group-modal-actions" },
          h17("button", { type: "button", className: "ec-btn ec-create-group-cancel", disabled: busy, onClick: function() {
            if (!busy && typeof props.onClose === "function") props.onClose();
          } }, t("cancel")),
          h17("button", { type: "button", className: "ec-btn ec-btn--primary ec-create-group-submit", disabled: busy, onClick: submit }, busy ? t("groupCreating") : t("createGroupSubmit"))
        )
      )
    )
  );
}

// src/client/topbars.js
var import_react25 = __toESM(require("react"), 1);
var useState21 = import_react25.default.useState;
var h18 = import_react25.default.createElement;
function CwdButton(props) {
  const t = props.t;
  const errPair = useState21("");
  const error = errPair[0];
  const setError = errPair[1];
  const onClick = function() {
    setError("");
    revealPath(props.cwd, { groupId: props.groupId || "", anchorId: props.anchorId || "" }).catch(function(err) {
      setError(revealErrorText(t, err));
    });
  };
  return h18(
    "span",
    { className: "ec-chat-cwd-wrap" },
    h18("button", {
      type: "button",
      className: "ec-chat-cwd ec-file-link",
      title: t("groupRevealTitle", { path: props.cwd }),
      onClick
    }, props.cwd),
    error ? h18("div", { className: "ec-note ec-group-reveal-error", role: "alert" }, error) : null
  );
}
function GroupTopBar(props) {
  const t = props.t;
  const name = props.name || t("groupUnnamed");
  return h18(
    "div",
    { className: "ec-chat-head ec-shell-bar ec-group-topbar" },
    h18(
      "div",
      { className: "ec-chat-id" },
      props.sidebarControl || null,
      h18(GroupLetterAvatar, { id: props.groupId, name }),
      h18(
        "div",
        { className: "ec-chat-idcol" },
        h18("div", { className: "ec-chat-line" }, h18("span", { className: "ec-chat-name" }, name)),
        props.cwd ? h18("div", { className: "ec-chat-sub" }, h18(CwdButton, { t, cwd: props.cwd, groupId: props.groupId || "" })) : null
      )
    ),
    h18(
      "div",
      { className: "ec-chat-actions" },
      h18("button", {
        type: "button",
        className: "ec-btn ec-group-panel-toggle",
        "data-group-panel-toggle": "1",
        "aria-pressed": props.groupPanelOpen ? "true" : "false",
        onClick: props.onToggleGroupPanel
      }, props.groupPanelOpen ? t("groupPanelClose") : t("groupPanelOpen"))
    )
  );
}
function PrivateTopBar(props) {
  const t = props.t;
  const emp = employeeById(props.employee) || EMPLOYEES[0];
  const direct = props.viewKind === "direct";
  const canNew = direct && (props.employee === "deepseek" || props.employee === "gemini" || props.employee === "codex");
  const status = props.status || { level: "idle", label: "" };
  return h18(
    "div",
    { className: "ec-chat-head ec-shell-bar ec-private-topbar ec-private-topbar--" + (direct ? "direct" : "member") },
    h18(
      "div",
      { className: "ec-chat-id" },
      props.sidebarControl || null,
      direct ? null : h18("button", {
        type: "button",
        className: "ec-btn ec-back-group-btn",
        "data-back-group": "1",
        onClick: props.onBack
      }, t("groupBackToGroup")),
      h18(Avatar, { kind: props.employee, size: 34, alt: emp.name }),
      h18(
        "div",
        { className: "ec-chat-idcol" },
        h18(
          "div",
          { className: "ec-chat-line" },
          h18("span", { className: "ec-chat-name" }, emp.name),
          direct ? h18("span", { className: "ec-group-tag ec-private-badge" }, t("directDmBadge")) : h18("span", { className: "ec-group-tag ec-context-badge" }, t("groupContextBadge", { name: props.groupName || "" })),
          h18(PanelStatusDot, { t, level: status.level, label: status.label || void 0 })
        ),
        h18(
          "div",
          { className: "ec-chat-sub" },
          props.cwd ? h18(CwdButton, { t, cwd: props.cwd, groupId: props.groupId || "", anchorId: props.anchorId || "" }) : null,
          props.sessionChipId ? h18(SessionChip, { key: "chip-" + props.sessionChipId, t, id: props.sessionChipId }) : null,
          props.subExtra || null
        )
      )
    ),
    h18(
      "div",
      { className: "ec-chat-actions" },
      canNew ? h18("button", {
        type: "button",
        className: "ec-btn ec-private-new-btn",
        "data-direct-new": "1",
        disabled: props.runningHere === true || props.newChatBusy === true,
        onClick: props.onNewChat
      }, props.newChatBusy === true ? t("directDmNewBusy") : t("directDmNewChat")) : null
    )
  );
}

// src/client/page-layout.js
var h19 = import_react26.default.createElement;
var useEffect20 = import_react26.default.useEffect;
var useState22 = import_react26.default.useState;
function EmployeeCenterPage(props) {
  const state = usePageState(props);
  const navigation = createRoomNavigation(state);
  const privateActions = createPrivateActions(state);
  const rooms = createRoomActions(state, navigation);
  const status = useRoomStatus(state, navigation, rooms);
  const [createOpen, setCreateOpen] = useState22(false);
  const [newChatBusy, setNewChatBusy] = useState22(false);
  const {
    t,
    selected,
    effectiveEmployee,
    dsStatus,
    workspaces,
    selectedId,
    actionErr,
    noticeText,
    remoteHealth,
    remoteConn,
    remoteData,
    remoteLoading,
    remoteError,
    remoteHook,
    remoteCodes,
    remoteDraft,
    remoteApprovalIntranet,
    setRemoteApprovalIntranet,
    remoteSendingHere,
    remoteDisabledReason,
    remotePlaceholder,
    remoteComposerErr,
    remoteNoticeText,
    codexSnap,
    now,
    codexRunningHere,
    codexAwaitingHere,
    codexAwaiting,
    codexDraft,
    codexSendingHere,
    codexStoppingHere,
    codexComposerErr,
    setCodexComposerError,
    codexActionErr,
    codexQuotaState,
    scrollReset,
    data,
    snap,
    busyOther,
    busyTitle,
    occupiedVisible,
    runningHere,
    awaitingHere,
    draft,
    model,
    sendingHere,
    stoppingHere,
    composerErr,
    setComposerError,
    focusTick,
    groupSelectedGroup,
    mode,
    setMobilePage,
    setDrawerOpen,
    groupMode,
    drawerOpen,
    collapsed,
    groupPanelOpen,
    setGroupPanelOpen,
    setRepoOpen,
    healthAvailable,
    groupRunning,
    selectedGroupId,
    groupState,
    reloadGroups,
    groupCodesRef,
    groupClaimErrorsRef,
    reloadRooms,
    inboxFocus,
    mobilePage,
    inboxState,
    inboxOpen,
    inboxNotice,
    repoOpen,
    loadInbox,
    scheme,
    rootRef,
    sessionTitle,
    roomMetas,
    directDm,
    directDmEmployee,
    directItem,
    roomsState,
    codegraphBusyFor,
    codegraphNotice,
    syncCodegraph,
    geminiCompactingFor,
    compactNotice,
    compactGemini,
    known
  } = state;
  const {
    selectSession,
    updateCollapsed,
    openInbox,
    closeInbox,
    jumpFromInbox,
    openDirectDm,
    newDirectChat,
    enterGroupRoom
  } = navigation;
  const {
    setRemoteDraft,
    dismissRemoteComposerError,
    sendRemote,
    fillCodexDraft,
    changeCodexDraft,
    sendCodex,
    stopCodex,
    saveCodexSandbox,
    pickCodexStarter,
    fillDraft,
    changeDraft,
    changeModel,
    sendMessage,
    stopTurn,
    pickStarter,
    transferToDeepSeek
  } = privateActions;
  const {
    newRoom,
    enterNative,
    newDeepSeek,
    adoptNativeSession,
    goOccupied,
    enterGroupMode,
    openGroupHub,
    openGroupMemberDm,
    sendGroupMessage,
    cancelGroupRun,
    synthesizeGroupRun,
    updateGroupSettings,
    createGroup,
    archiveRoom
  } = rooms;
  void selectSession;
  const { statusFor, activeRoomMeta, activeRoomId, activity, schemeClass } = status;
  void newRoom;
  void enterGroupMode;
  void activeRoomId;
  const viewKind = groupMode ? "group" : directDmEmployee ? "direct" : "member";
  const sessionChipId = viewKind === "direct" ? selectedId || directItem && directItem.anchor_session_id || "" : selectedId || activeRoomMeta && activeRoomMeta.anchorSessionId || "";
  const graphKey = groupMode ? "group:" + selectedGroupId : "anchor:" + sessionChipId;
  const groupGraph = groupMode ? groupState.capabilities?.codegraph : void 0;
  const codegraphAvailable = typeof groupGraph === "boolean" ? groupGraph : roomsState.capabilities?.codegraph !== false;
  const codegraphBusy = codegraphBusyFor.has(graphKey);
  const commandNotice = codegraphBusy ? t("codegraphBusyDesc") : codegraphNotice[graphKey]?.text;
  const onCodegraphSync = () => syncCodegraph(groupMode ? { groupId: selectedGroupId } : { anchorId: sessionChipId });
  const gemKnown = effectiveEmployee === "gemini" && known && typeof known.get === "function" ? known.get(sessionChipId) : null;
  const gemSnapBinding = effectiveEmployee === "gemini" && data && data.binding ? data.binding : null;
  const snapOwn = !!(gemSnapBinding && data && data.session && data.session.id === sessionChipId);
  let gemBinding = null;
  if (effectiveEmployee === "gemini") {
    if (snapOwn) {
      const snapCtx = gemSnapBinding.context_tokens !== void 0 && gemSnapBinding.context_tokens !== null && Number.isFinite(Number(gemSnapBinding.context_tokens)) ? Number(gemSnapBinding.context_tokens) : null;
      const snapCompactedAt = typeof gemSnapBinding.compacted_at === "string" ? gemSnapBinding.compacted_at : "";
      gemBinding = Object.assign({}, gemKnown || {}, {
        bound: !!gemSnapBinding.conversation_id,
        contextTokens: snapCtx !== null ? snapCtx : gemKnown && gemKnown.contextTokens !== void 0 ? gemKnown.contextTokens : null,
        compactedAt: snapCompactedAt || (gemKnown && gemKnown.compactedAt ? gemKnown.compactedAt : ""),
        compacting: data && data.compacting === true
      });
    } else if (gemKnown) {
      gemBinding = gemKnown;
    }
  }
  const gemCompactBusy = !!(gemBinding && gemBinding.compacting === true) || !!sessionChipId && geminiCompactingFor[sessionChipId] === true;
  const compactNoticeText = compactNotice && compactNotice.sessionId === selectedId ? compactNotice.text : "";
  const wsKids = [];
  if (effectiveEmployee === "deepseek") {
    const dsFallback = function(err, retry) {
      return h19(
        "div",
        { className: "ec-ws-fallback" },
        h19(DeepSeekWorkspace, {
          t,
          session: selected,
          dsStatus,
          workspaces,
          onEnter: enterNative,
          onNew: newDeepSeek,
          error: null
        }),
        h19(
          "div",
          { className: "ec-errorbar", role: "alert" },
          h19("span", null, t("dsWorkspaceError", { msg: String(err && err.message || err || "") })),
          typeof retry === "function" ? h19("button", { type: "button", className: "ec-link", onClick: retry }, t("retry")) : null
        )
      );
    };
    wsKids.push(h19(
      EcErrorBoundary,
      { key: "ds-workspace", resetKey: selectedId, renderFallback: dsFallback },
      h19(DeepSeekWorkspaceNative, {
        key: "ds",
        t,
        session: selected,
        dsStatus,
        workspaces,
        onEnter: enterNative,
        onNew: newDeepSeek,
        error: actionErr,
        hideTopbar: true,
        renderFactorySlot: props.renderFactorySlot,
        onSelectedSession: adoptNativeSession,
        notice: noticeText
      })
    ));
  } else if (effectiveEmployee === "ds_intranet") {
    if (selectedId) {
      const rfTitle = (selected && selected.cwd ? baseName(selected.cwd) : "") || sessionTitle || t("remoteWorkspaceFallbackTitle");
      const remoteFallback = function(err, retry) {
        return h19(
          WorkspaceShell,
          { t, className: "ec-remote" },
          h19(
            "div",
            { className: "ec-errorbar", style: { margin: "12px 16px 0" }, role: "alert" },
            h19("span", null, t("remoteWorkspaceError", { msg: String(err && err.message || err || "") })),
            typeof retry === "function" ? h19("button", { type: "button", className: "ec-link", onClick: retry }, t("retry")) : null
          )
        );
      };
      void rfTitle;
      wsKids.push(h19(
        EcErrorBoundary,
        { key: "remote-workspace", resetKey: selectedId, renderFallback: remoteFallback },
        h19(RemoteWorkspace, {
          key: "remote",
          t,
          sessionId: selectedId,
          session: selected,
          hideTopbar: true,
          data: remoteData,
          loading: remoteLoading,
          error: remoteError,
          onReload: remoteHook.reload,
          health: remoteHealth,
          codes: remoteCodes,
          draft: remoteDraft,
          onDraftChange: setRemoteDraft,
          approvalIntranet: remoteApprovalIntranet,
          onApprovalChange: setRemoteApprovalIntranet,
          sending: remoteSendingHere,
          disabledReason: remoteDisabledReason,
          placeholder: remotePlaceholder,
          composerError: remoteComposerErr,
          onDismissComposerError: dismissRemoteComposerError,
          notice: remoteNoticeText,
          onSend: sendRemote,
          voiceTranscribe: props.voiceTranscribe,
          voiceAvailable: props.voiceAvailable
        })
      ));
    } else {
      wsKids.push(h19(NoSessionPlaceholder, { key: "none", t, kind: "intranet" }));
    }
  } else if (effectiveEmployee === "codex") {
    if (selectedId) {
      const codexFallback = function(err, retry) {
        return h19(
          WorkspaceShell,
          { t, className: "ec-codex", notice: noticeText },
          h19(
            "div",
            { className: "ec-errorbar", style: { margin: "12px 16px 0" }, role: "alert" },
            h19("span", null, t("codexWorkspaceError", { msg: String(err && err.message || err || "") })),
            typeof retry === "function" ? h19("button", { type: "button", className: "ec-link", onClick: retry }, t("retry")) : null
          )
        );
      };
      wsKids.push(h19(
        EcErrorBoundary,
        { key: "codex-workspace", resetKey: selectedId, renderFallback: codexFallback },
        h19(CodexWorkspace, {
          status: statusFor("codex"),
          key: "codex-" + selectedId,
          t,
          sessionId: selectedId,
          session: selected,
          hideTopbar: true,
          data: codexSnap.data,
          snapLoading: codexSnap.loading,
          snapError: codexSnap.error,
          onReload: codexSnap.reload,
          now,
          runningHere: codexRunningHere,
          awaitingHere: codexAwaitingHere,
          awaitingText: codexAwaiting && codexAwaiting.sessionId === selectedId ? codexAwaiting.text : "",
          onRetryTurn: fillCodexDraft,
          draft: codexDraft,
          setDraft: changeCodexDraft,
          sendingHere: codexSendingHere,
          stoppingHere: codexStoppingHere,
          onSend: sendCodex,
          onStop: stopCodex,
          onSaveSandbox: saveCodexSandbox,
          composerError: codexComposerErr,
          onDismissError: function() {
            setCodexComposerError(null);
          },
          actionError: codexActionErr,
          onPickStarter: pickCodexStarter,
          quota: codexQuotaState.data,
          voiceTranscribe: props.voiceTranscribe,
          voiceAvailable: props.voiceAvailable,
          scrollReset,
          notice: commandNotice || noticeText,
          codegraphBusy,
          codegraphAvailable,
          onCodegraphSync
        })
      ));
    } else {
      wsKids.push(h19(NoSessionPlaceholder, { key: "none", t, kind: "codex" }));
    }
  } else if (selectedId) {
    const gemFallback = function(err, retry) {
      return h19(
        WorkspaceShell,
        { t, className: "ec-gem", notice: compactNoticeText || noticeText },
        h19(
          "div",
          { className: "ec-errorbar", style: { margin: "12px 16px 0" }, role: "alert" },
          h19("span", null, t("geminiError", { msg: String(err && err.message || err || "") })),
          typeof retry === "function" ? h19("button", { type: "button", className: "ec-link", onClick: retry }, t("retry")) : null
        )
      );
    };
    wsKids.push(h19(
      EcErrorBoundary,
      { key: "gem-workspace", resetKey: selectedId, renderFallback: gemFallback },
      h19(GeminiWorkspace, {
        key: "gem",
        t,
        sessionId: selectedId,
        session: selected,
        data,
        hideTopbar: true,
        snapLoading: snap.loading,
        snapError: snap.error,
        onReload: snap.reload,
        now,
        busyOther,
        busyTitle,
        occupiedVisible,
        onGoOccupied: goOccupied,
        runningHere,
        awaitingHere,
        onRetryTurn: fillDraft,
        draft,
        setDraft: changeDraft,
        model,
        setModel: changeModel,
        sendingHere,
        stoppingHere,
        onSend: sendMessage,
        onStop: stopTurn,
        actionError: actionErr,
        onPickStarter: pickStarter,
        composerError: composerErr,
        onDismissError: function() {
          setComposerError(null);
        },
        scrollReset,
        focusTick,
        codegraphBusy,
        codegraphAvailable,
        onCodegraphSync,
        notice: commandNotice || compactNoticeText || noticeText,
        onHandoffToDeepSeek: transferToDeepSeek,
        geminiBinding: gemBinding,
        geminiCompacting: gemCompactBusy,
        onCompactGemini: function() {
          return compactGemini(sessionChipId);
        },
        voiceTranscribe: props.voiceTranscribe,
        voiceAvailable: props.voiceAvailable
      })
    ));
  } else {
    wsKids.push(h19(NoSessionPlaceholder, { key: "none", t, kind: "gemini" }));
  }
  const activeGroupName = groupSelectedGroup && groupSelectedGroup.name || activeRoomMeta && (activeRoomMeta.name || activeRoomMeta.title) || t("groupUnnamed");
  const activeGroupCwd = groupSelectedGroup && groupSelectedGroup.cwd || activeRoomMeta && activeRoomMeta.cwd || "";
  let sidebarControl = null;
  if (mode === "narrow") {
    sidebarControl = h19("button", {
      type: "button",
      className: "ec-back-btn ec-sidebar-control",
      title: t("sessionsBack"),
      onClick: function() {
        setMobilePage("list");
        setDrawerOpen(false);
      }
    }, "←");
  } else if (mode === "mid") {
    const midTitle = groupMode ? activeGroupName : (employeeById(effectiveEmployee) || {}).name || "";
    sidebarControl = h19(
      "button",
      {
        type: "button",
        className: "ec-ws-title-btn ec-sidebar-control",
        "aria-haspopup": "true",
        "aria-expanded": !!drawerOpen,
        title: t("sessionMenuTitle"),
        onClick: function() {
          setDrawerOpen(function(v) {
            return !v;
          });
        }
      },
      h19("span", { className: "ec-ws-title-text" }, midTitle),
      h19("span", { className: "ec-ws-caret", "aria-hidden": true }, "▾")
    );
  } else if (mode === "wide" && collapsed) {
    sidebarControl = h19("button", {
      type: "button",
      className: "ec-back-btn ec-sidebar-control",
      title: t("sessionsExpand"),
      onClick: function() {
        updateCollapsed(false);
      }
    }, t("sessionsExpand"));
  }
  const toggleGroupPanel = function() {
    const open = !groupPanelOpen;
    setGroupPanelOpen(open);
    writeLocal(memberPanelKey, open);
  };
  const groupTopbar = groupMode ? h19(GroupTopBar, {
    t,
    sidebarControl,
    groupId: selectedGroupId,
    name: activeGroupName,
    cwd: activeGroupCwd,
    groupPanelOpen,
    onToggleGroupPanel: toggleGroupPanel
  }) : null;
  const privateCwd = viewKind === "direct" ? directItem && directItem.cwd || "" : selected && selected.cwd || activeRoomMeta && activeRoomMeta.cwd || "";
  const directRunning = effectiveEmployee === "deepseek" ? dsStatus.level === "busy" : effectiveEmployee === "codex" ? codexRunningHere : runningHere;
  const newDirect = function() {
    if (newChatBusy) return;
    setNewChatBusy(true);
    Promise.resolve().then(function() {
      return newDirectChat();
    }).then(function() {
      setNewChatBusy(false);
    }, function() {
      setNewChatBusy(false);
    });
  };
  const privateTopbar = !groupMode ? h19(PrivateTopBar, {
    t,
    sidebarControl,
    viewKind,
    employee: effectiveEmployee,
    cwd: privateCwd,
    anchorId: sessionChipId,
    sessionChipId,
    groupId: selectedGroupId,
    groupName: activeGroupName,
    status: statusFor(effectiveEmployee),
    runningHere: directRunning,
    newChatBusy,
    onNewChat: newDirect,
    onBack: function() {
      enterGroupRoom({
        id: activeRoomMeta && activeRoomMeta.id || selectedGroupId,
        anchorSessionId: activeRoomMeta && activeRoomMeta.anchorSessionId || selectedId || ""
      });
    }
  }) : null;
  let groupRoom = null;
  if (groupMode && selectedGroupId) {
    const groupFallback = function(err, retry) {
      return h19(
        WorkspaceShell,
        { t, className: "ec-group" },
        h19(
          "div",
          { className: "ec-errorbar", role: "alert", style: { margin: "12px 16px 0" } },
          h19("span", null, t("groupWorkspaceError", { msg: String(err && err.message || err || "") })),
          typeof retry === "function" ? h19("button", { type: "button", className: "ec-link", onClick: retry }, t("retry")) : null
        )
      );
    };
    groupRoom = h19(
      EcErrorBoundary,
      { key: "group-workspace", resetKey: selectedGroupId, renderFallback: groupFallback },
      h19(GroupWorkspace, {
        codegraphBusy,
        codegraphAvailable,
        onCodegraphSync,
        commandNotice,
        cooldowns: activity?.cooldowns,
        key: "group-room",
        groupPanelOpen,
        t,
        groupId: selectedGroupId,
        group: groupSelectedGroup,
        anchorId: selectedId,
        sessionTitle,
        groups: groupState.groups,
        capabilities: groupState.capabilities,
        loading: groupState.loading,
        error: groupState.error,
        onRetry: reloadGroups,
        groupCodes: groupCodesRef.current,
        groupClaimErrors: groupClaimErrorsRef.current,
        onCardAction: function(action, payload) {
          const url = action === "trigger" ? "/agy-panel/api/group/handoff/trigger" : "/agy-panel/api/group/handoff/cancel-auto";
          return postJsonRemote(url, payload).finally(function() {
            reloadGroups();
            reloadRooms();
          });
        },
        onOpenHub: openGroupHub,
        onOpenMemberDm: openGroupMemberDm,
        onSendGroup: sendGroupMessage,
        onCancelGroup: cancelGroupRun,
        onIntegrate: synthesizeGroupRun,
        onUpdateGroup: updateGroupSettings,
        focusTarget: inboxFocus && inboxFocus.groupId === selectedGroupId ? inboxFocus : null,
        voiceTranscribe: props.voiceTranscribe,
        voiceAvailable: props.voiceAvailable
      })
    );
  }
  const roomsList = Array.isArray(roomMetas) && roomMetas.length ? roomMetas : Array.isArray(groupState.groups) ? groupState.groups : [];
  const sidebarProps = {
    t,
    directItems: directDm.items,
    statusFor,
    rooms: roomsList,
    activeDirect: viewKind === "direct" ? directDmEmployee : "",
    activeGroupId: groupMode || viewKind === "member" ? selectedGroupId : "",
    onSelectDirect: openDirectDm,
    onSelectGroup: enterGroupRoom,
    onArchiveRoom: archiveRoom,
    onOpenMemory: function() {
      setRepoOpen(true);
    },
    onCreateGroup: function() {
      setCreateOpen(true);
    }
  };
  let drop = null;
  if (mode === "mid" && drawerOpen) {
    drop = [
      h19("div", { key: "mask", className: "ec-drop-mask", onClick: function() {
        setDrawerOpen(false);
      } }),
      h19(
        "div",
        { key: "drop", className: "ec-session-drop", role: "dialog", "aria-label": t("sessionMenuTitle") },
        h19(QqSidebar, Object.assign({}, sidebarProps, { variant: "drop", onCollapse: function() {
          setDrawerOpen(false);
        } }))
      )
    ];
  }
  const activeWsKids = groupMode ? groupRoom ? [groupRoom] : [h19(
    "div",
    { key: "group-empty", className: "ec-empty ec-group-empty" },
    h19(GroupGlyph, { size: 40 }),
    h19("div", { className: "ec-empty-title" }, t("groupEmptyRoomTitle")),
    h19("div", { className: "ec-empty-hint" }, t("groupEmptyRoomHint"))
  )] : wsKids;
  const workspaceNode = h19(
    "div",
    { key: "ws", className: "ec-ws" + (groupMode ? " ec-ws--group" : "") + " ec-ws--room" },
    groupMode ? groupTopbar : privateTopbar,
    activeWsKids,
    drop
  );
  let body;
  if (mode === "narrow") {
    if (mobilePage === "list") {
      body = h19(
        "div",
        { key: "body", className: "ec-body ec-body--sidebar" },
        h19(QqSidebar, Object.assign({}, sidebarProps, { variant: "full" }))
      );
    } else {
      body = h19("div", { key: "body", className: "ec-body" }, workspaceNode);
    }
  } else {
    const inline = mode === "wide" && !collapsed;
    body = h19(
      "div",
      { key: "body", className: "ec-body" },
      inline ? h19(QqSidebar, Object.assign({}, sidebarProps, { variant: "inline", onCollapse: function() {
        updateCollapsed(true);
      } })) : null,
      workspaceNode
    );
  }
  const rootKids = [];
  rootKids.push(h19(PendingInboxBar, {
    key: "inbox-bar",
    t,
    items: inboxState.items,
    loaded: inboxState.loaded,
    error: inboxState.error,
    open: inboxOpen,
    note: inboxNotice || (inboxState.error && inboxState.loaded ? t("groupInboxStaleNotice") : ""),
    onOpen: openInbox
  }));
  rootKids.push(body);
  if (createOpen) rootKids.push(h19(CreateGroupModal, {
    key: "create-group",
    t,
    open: true,
    workspaces,
    onClose: function() {
      setCreateOpen(false);
    },
    onSubmit: createGroup
  }));
  if (repoOpen) rootKids.push(h19(MemoryRepoDrawer, { key: "repo", t, onClose: function() {
    setRepoOpen(false);
  } }));
  if (inboxOpen) {
    rootKids.push(h19(PendingInboxDrawer, {
      key: "inbox-drawer",
      t,
      open: true,
      items: inboxState.items,
      loaded: inboxState.loaded,
      loading: inboxState.loading,
      error: inboxState.error,
      now: Date.now(),
      onClose: closeInbox,
      onJump: jumpFromInbox,
      onRetry: function() {
        loadInbox();
      }
    }));
  }
  useEffect20(function() {
    const codexFlags = codexDiagFlags(codexQuotaState.data, codexSnap.data);
    setDiagLastActive({
      panel: "employees",
      employee: effectiveEmployee,
      group_mode: !!groupMode,
      room_mode: roomModeFromState(groupMode, effectiveEmployee),
      layout_mode: mode,
      has_session: !!selectedId,
      // v22 diagnostics: booleans only — never credentials / accountId.
      codex_available: codexFlags.available,
      codex_logged_in: codexFlags.loggedIn,
      codex_quota_ok: codexFlags.quotaOk
    });
    scheduleDiagReport("page-state", 450);
  }, [effectiveEmployee, groupMode, mode, scheme, selectedId, codexQuotaState.data, codexSnap.data]);
  return h19("div", { ref: rootRef, className: "ec-root ec-root--" + mode + schemeClass }, rootKids);
}

// src/client/styles.css
var styles_default = '.ec-root{--ec-gemini-accent:#6d4fd6;position:relative;display:flex;flex-direction:column;width:100%;height:100%;flex:1 1 auto;min-width:0;min-height:0;overflow:hidden;box-sizing:border-box;container-type:inline-size;container-name:ec;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.5;text-align:left;font-family:inherit}\nbody[data-ds-dark-theme] .ec-root:not(.ec-light),.ec-root.ec-dark{--ec-gemini-accent:#b39bff}\n.ec-root *,.ec-root *::before,.ec-root *::after{box-sizing:border-box}\n.ec-root button,.ec-root select,.ec-root textarea{font-family:inherit}\n.ec-root button:focus-visible,.ec-root select:focus-visible,.ec-root textarea:focus-visible{outline:2px solid var(--ec-gemini-accent);outline-offset:1px}\n@keyframes ec-spin{to{transform:rotate(360deg)}}\n@keyframes ec-shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}\n@keyframes ec-slide-in{from{transform:translateX(28px);opacity:0}to{transform:translateX(0);opacity:1}}\n@keyframes ec-dot-pulse{0%,100%{opacity:1}50%{opacity:.3}}\n@media (prefers-reduced-motion: reduce){.ec-spin,.ec-skel,.ec-statusdot--busy{animation-duration:3s}.ec-codex-dot--busy{animation:none}.ec-drawer{animation:none}}\n.ec-spin{width:13px;height:13px;border-radius:50%;border:1.8px solid currentColor;border-right-color:transparent;display:inline-block;flex:none;animation:ec-spin .8s linear infinite}\n.ec-spin--sm{width:10px;height:10px;border-width:1.6px}\n.ec-note{font-size:11.5px;color:var(--dsw-alias-label-secondary)}\n.ec-muted{font-size:12px;color:var(--dsw-alias-label-secondary)}\n.ec-mobile-strip{display:flex;align-items:center;gap:6px;height:48px;flex:none;padding:0 10px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);overflow-x:auto;scrollbar-width:none}\n.ec-mstrip-item{position:relative;display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 10px 0 5px;border:1px solid transparent;border-radius:10px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;cursor:pointer;flex:none}\n.ec-mstrip-item:hover{background:var(--dsw-alias-interactive-bg-hover)}\n.ec-mstrip-item--active{color:var(--dsw-alias-label-primary);font-weight:600;background:color-mix(in srgb,var(--ec-emp-accent) 12%,var(--dsw-alias-bg-layer-1));border-color:color-mix(in srgb,var(--ec-emp-accent) 30%,var(--dsw-alias-border-l1))}\n.ec-mstrip-name{white-space:nowrap}\n.ec-body{display:flex;flex:1 1 auto;min-width:0;min-height:0;overflow:hidden}\n.ec-rail{width:64px;flex:none;display:flex;flex-direction:column;align-items:center;gap:10px;padding:14px 0;background:var(--dsw-alias-bg-layer-1);border-right:1px solid var(--dsw-alias-border-l1);overflow-y:auto;scrollbar-width:none}\n.ec-rail--mid{width:56px}\n.ec-emp{position:relative;display:flex;align-items:center;justify-content:center;width:48px;height:48px;flex:none;padding:0;border:0;border-radius:14px;background:transparent;color:var(--dsw-alias-label-primary);cursor:pointer}\n.ec-emp:hover{background:var(--dsw-alias-interactive-bg-hover)}\n.ec-emp--active{background:color-mix(in srgb,var(--ec-emp-accent) 13%,var(--dsw-alias-bg-layer-1))}\n.ec-emp-ind{display:none;position:absolute;left:-8px;top:50%;transform:translateY(-50%);width:3px;height:20px;border-radius:0 2px 2px 0;background:var(--ec-emp-accent)}\n.ec-emp--active .ec-emp-ind{display:block}\n.ec-rail--mid .ec-emp-ind{left:-4px}\n.ec-avatar{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:none;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-weight:700;line-height:1;user-select:none}\n.ec-avatar-img{display:block;width:100%;height:100%;object-fit:cover}\n.ec-avatar-fallback{display:flex;align-items:center;justify-content:center;width:100%;height:100%;background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary);font-weight:700}\n.ec-statusdot{position:absolute;right:-3px;bottom:-3px;display:block;border:2px solid var(--dsw-alias-bg-layer-1);border-radius:50%;background:var(--dsw-alias-state-success-primary)}\n.ec-statusdot--busy{background:transparent;border-color:var(--dsw-alias-bg-layer-1);border-right-color:var(--ec-emp-accent);border-bottom-color:var(--ec-emp-accent);animation:ec-spin .8s linear infinite}\n.ec-statusdot--warn{background:var(--dsw-alias-state-warn-primary)}\n.ec-statusdot--error{background:var(--dsw-alias-state-error-primary)}\n.ec-statusdot--idle{background:var(--dsw-alias-state-success-primary)}\n.ec-sessions{width:224px;flex:none;min-width:0;min-height:0;display:flex;flex-direction:column;background:var(--dsw-alias-bg-layer-1);border-right:1px solid var(--dsw-alias-border-l1)}\n.ec-sessions--full{width:100%;flex:1 1 auto;border-right:0}\n.ec-sessions-head{display:flex;align-items:center;justify-content:space-between;gap:6px;height:40px;padding:0 8px 0 14px;flex:none;min-width:0}\n.ec-sessions-title{font-size:12px;font-weight:700;letter-spacing:.02em;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.ec-sessions-new{appearance:none;flex:none;height:24px;padding:0 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;line-height:1.2;white-space:nowrap;cursor:pointer}\n.ec-sessions-new:hover:not(:disabled){color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover)}\n.ec-sessions-new:disabled{opacity:.5;cursor:default}\n.ec-sessions-new--busy{opacity:.6;cursor:default}\n.ec-sessions-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:2px 8px 14px;scrollbar-width:thin}\n.ec-icon-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;flex:none;padding:0;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:1;cursor:pointer}\n.ec-icon-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}\n.ec-session{position:relative;box-sizing:border-box;display:flex;flex-direction:column;gap:3px;width:100%;min-width:0;padding:8px 10px;margin:0 0 1px;border:0;border-radius:9px;background:transparent;color:var(--dsw-alias-label-primary);text-align:left;font:inherit;cursor:pointer;user-select:none}\n.ec-session:hover{background:var(--dsw-alias-interactive-bg-hover)}\n.ec-session--active{background:color-mix(in srgb,var(--ec-gemini-accent) 12%,var(--dsw-alias-bg-layer-2))}\n.ec-session-top{display:flex;align-items:center;gap:6px;min-width:0}\n.ec-session-name{flex:1 1 auto;min-width:0;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.ec-session-trail{display:inline-flex;align-items:center;justify-content:flex-end;flex:none;min-height:20px}\n.ec-session-time{flex:none;font-size:11px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}\n.ec-session-actions{display:none;align-items:center;gap:2px;flex:none}\n.ec-session:hover .ec-session-actions,.ec-session:focus-within .ec-session-actions{display:inline-flex}\n.ec-session--has-actions:hover .ec-session-time,.ec-session--has-actions:focus-within .ec-session-time{display:none}\n.ec-session-act{appearance:none;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;flex:none}\n.ec-session-act:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}\n.ec-session-act:disabled{opacity:.45;cursor:default}\n.ec-session-menu{position:fixed;z-index:1100;min-width:140px;padding:4px;border:0;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));backdrop-filter:var(--dsw-menu-backdrop-filter,none);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent,var(--dsw-elevation-soft,none));display:flex;flex-direction:column;gap:2px}\n.ec-session-menu-item{appearance:none;display:flex;align-items:center;gap:8px;width:100%;padding:6px 10px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;line-height:18px;text-align:left;cursor:pointer;white-space:nowrap}\n.ec-session-menu-item:hover{background:var(--dsw-alias-interactive-bg-hover)}\n.ec-session-menu-item svg{width:14px;height:14px;flex:none;color:var(--dsw-alias-label-secondary)}\n.ec-archive-confirm-modal{width:min(380px,calc(100% - 32px))}\n.ec-archive-confirm-desc{font-size:12.5px;line-height:1.55;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}\n.ec-session-sub{display:flex;align-items:center;gap:5px;min-width:0;font-size:11.5px;line-height:1.4;color:var(--dsw-alias-label-secondary)}\n.ec-session-summary{flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.ec-session-bound{flex:none;color:var(--ec-gemini-accent);font-size:10px;line-height:1}\n.ec-session-divider{display:flex;align-items:center;gap:8px;margin:8px 4px 5px;font-size:11px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}\n.ec-session-divider::before,.ec-session-divider::after{content:"";flex:1 1 auto;height:1px;background:var(--dsw-alias-border-l1)}\n.ec-sessions-empty{padding:18px 10px;text-align:center;font-size:12px;color:var(--dsw-alias-label-secondary);display:flex;flex-direction:column;gap:4px}\n.ec-ws{flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column;position:relative;background:var(--dsw-alias-bg-base)}\n.ec-root--wide .ec-ws{min-width:420px}\n.ec-ws-topbar{display:flex;align-items:center;gap:8px;height:44px;flex:none;min-width:0;padding:0 10px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);position:relative;z-index:24}\n.ec-ws-title-btn{display:inline-flex;align-items:center;gap:6px;min-width:0;max-width:100%;height:30px;padding:0 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;font-weight:600;cursor:pointer}\n.ec-ws-title-btn:hover{background:var(--dsw-alias-bg-layer-2)}\n.ec-ws-title-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.ec-ws-caret{flex:none;color:var(--dsw-alias-label-secondary);font-size:11px}\n.ec-ws-topbar-spacer{flex:1 1 auto}\n.ec-back-btn{appearance:none;display:inline-flex;align-items:center;gap:5px;height:30px;flex:none;padding:0 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;cursor:pointer}\n.ec-back-btn:hover{background:var(--dsw-alias-bg-layer-2)}\n.ec-ws-topbar-title{flex:1 1 auto;min-width:0;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.ec-drop-mask{position:absolute;left:0;right:0;top:44px;bottom:0;z-index:26;background:transparent}\n.ec-session-drop{position:absolute;left:10px;top:42px;z-index:28;width:320px;max-width:calc(100% - 20px);max-height:min(70%,520px);display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1);box-shadow:0 14px 36px color-mix(in srgb,var(--dsw-alias-label-primary) 18%,transparent)}\n.ec-session-drop .ec-sessions{width:100%;flex:1 1 auto;border-right:0;background:transparent;max-height:100%;min-height:0}\n.ec-gem{flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column;position:relative}\n.ec-chat-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;min-width:0;flex:none;padding:10px 16px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base)}\n.ec-chat-id{display:flex;align-items:center;gap:10px;min-width:0;flex:1 1 220px}\n.ec-chat-idcol{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 auto}\n.ec-chat-line{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}\n.ec-chat-name{font-size:14px;font-weight:700;letter-spacing:.01em}\n.ec-chat-sub{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;font-size:11.5px;color:var(--dsw-alias-label-secondary)}\n.ec-chat-title{min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.ec-chat-detail{min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-tertiary)}\n.ec-chat-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;flex:none}\n.ec-pill{display:inline-flex;align-items:center;gap:5px;border-radius:999px;padding:1px 8px 1px 7px;font-size:11.5px;font-weight:600;line-height:20px;border:1px solid transparent;white-space:nowrap}\n.ec-pill--running{color:var(--ec-gemini-accent);background:color-mix(in srgb,var(--ec-gemini-accent) 13%,transparent);border-color:color-mix(in srgb,var(--ec-gemini-accent) 30%,transparent)}\n.ec-pill--failed{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 12%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 30%,transparent)}\n.ec-pill--idle{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l1)}\n.ec-pill--warn{color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 30%,transparent)}\n.ec-pill-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--dsw-alias-state-success-primary);flex:none}\n.ec-conv-chip{appearance:none;display:inline-flex;align-items:center;gap:4px;max-width:140px;height:20px;padding:0 7px;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-family:ui-monospace,SFMono-Regular,Consolas,"Cascadia Mono",monospace;font-size:10.5px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.ec-conv-chip:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2)}\n.ec-conv-none{font-size:11px;color:var(--dsw-alias-label-tertiary)}\n.ec-btn{appearance:none;display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:1.2;cursor:pointer;white-space:nowrap}\n.ec-btn:hover{background:var(--dsw-alias-bg-layer-2)}\n.ec-btn:disabled{opacity:.5;cursor:default}\n.ec-btn--new{border-color:color-mix(in srgb,var(--ec-gemini-accent) 38%,var(--dsw-alias-border-l1));color:var(--ec-gemini-accent);background:color-mix(in srgb,var(--ec-gemini-accent) 9%,var(--dsw-alias-bg-layer-1))}\n.ec-btn--primary{height:34px;padding:0 14px;border-color:transparent;background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);font-size:13px;font-weight:600}\n.ec-btn--primary:hover{background:var(--dsw-alias-brand-primary);filter:brightness(1.06)}\n.ec-link-btn{appearance:none;padding:0;border:0;background:transparent;color:var(--dsw-alias-brand-primary);font:inherit;font-size:12px;cursor:pointer;text-decoration:underline;text-underline-offset:2px}\n.ec-busy{display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:none;padding:7px 16px;border-bottom:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);font-size:12px}\n.ec-busy-icon{color:var(--dsw-alias-state-warn-primary);font-size:13px;line-height:1}\n.ec-errorbar{display:flex;align-items:flex-start;gap:8px;flex-wrap:wrap;padding:7px 10px;border-left:3px solid var(--dsw-alias-state-error-primary);border-radius:6px;background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 8%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);font-size:12px;overflow-wrap:anywhere}\n.ec-errorbar .ec-link{margin-left:auto;flex:none}\n.ec-link{appearance:none;border:0;background:transparent;padding:0;color:var(--dsw-alias-brand-primary);font:inherit;font-size:12px;cursor:pointer;text-align:left;text-decoration:underline;text-underline-offset:2px;overflow-wrap:anywhere}\n.ec-stream-wrap{position:relative;flex:1 1 auto;min-height:0;min-width:0;display:flex}\n.ec-stream{flex:1 1 auto;min-height:0;min-width:0;margin-right:2px;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-gutter:stable;padding:16px 16px 8px;display:flex;flex-direction:column;scrollbar-width:thin}\n.ec-stream-inner{flex:1 1 auto;width:100%;max-width:min(calc(100% - 32px),880px);margin:0 auto;display:flex;flex-direction:column;gap:14px;min-width:0}\n.ec-empty{flex:1 1 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:32px 12px;text-align:center;min-height:240px}\n.ec-empty-title{font-size:15px;font-weight:700;color:var(--dsw-alias-label-primary)}\n.ec-empty-hint{font-size:12.5px;color:var(--dsw-alias-label-secondary);max-width:360px}\n.ec-starters{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:4px}\n.ec-starter{appearance:none;padding:5px 12px;border:1px solid color-mix(in srgb,var(--ec-gemini-accent) 30%,var(--dsw-alias-border-l1));border-radius:999px;background:color-mix(in srgb,var(--ec-gemini-accent) 8%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer}\n.ec-starter:hover{background:color-mix(in srgb,var(--ec-gemini-accent) 15%,var(--dsw-alias-bg-layer-1))}\n.ec-skeleton{display:flex;flex-direction:column;gap:10px;padding:20px 4px}\n.ec-skel{height:14px;border-radius:7px;background:linear-gradient(90deg,var(--dsw-alias-bg-layer-2),var(--dsw-alias-bg-layer-3),var(--dsw-alias-bg-layer-2));background-size:200% 100%;animation:ec-shimmer 1.4s linear infinite}\n.ec-skel--title{width:34%;height:18px}\n.ec-skel--line{width:82%}\n.ec-skel--line2{width:64%}\n.ec-skel--line3{width:73%}\n.ec-skel--bubble{width:46%;height:34px;align-self:flex-end;border-radius:12px}\n.ec-day{display:flex;align-items:center;gap:10px;font-size:11px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;padding:2px 0}\n.ec-day::before,.ec-day::after{content:"";flex:1 1 auto;height:1px;background:var(--dsw-alias-border-l1)}\n.ec-user-row{display:flex;justify-content:flex-end;padding-left:38px;min-width:0}\n.ec-user-bubble{max-width:min(80%,560px);padding:9px 12px;border-radius:14px 14px 4px 14px;background:color-mix(in srgb,var(--ec-gemini-accent) 11%,var(--dsw-alias-bg-layer-2));border:1px solid color-mix(in srgb,var(--ec-gemini-accent) 20%,var(--dsw-alias-border-l1));color:var(--dsw-alias-label-primary);white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;font-size:13.5px;line-height:1.6;min-width:0}\n.ec-source-tag{display:inline-block;margin-right:6px;padding:0 4px;border:1px solid var(--dsw-alias-border-l2);border-radius:4px;font-family:ui-monospace,SFMono-Regular,Consolas,"Cascadia Mono",monospace;font-size:10px;line-height:16px;color:var(--dsw-alias-label-secondary);vertical-align:1px}\n.ec-assistant{display:flex;align-items:flex-start;gap:10px;min-width:0}\n.ec-assistant-av{flex:none;padding-top:1px}\n.ec-assistant-body{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:6px}\n.ec-reply-text{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;font:inherit;font-size:13.5px;line-height:1.65;color:var(--dsw-alias-label-primary);min-width:0}\n.ec-thinking{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--dsw-alias-label-secondary)}\n.ec-toolgroup{display:flex;flex-direction:column;gap:6px;align-items:flex-start;min-width:0;max-width:100%}\n.ec-tool-run{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;line-height:22px;color:var(--dsw-alias-label-secondary);min-width:0}\n.ec-tool-run .ec-spin{color:var(--ec-gemini-accent)}\n.ec-tool-run-name{font-family:ui-monospace,SFMono-Regular,Consolas,"Cascadia Mono",monospace;font-weight:600;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}\n.ec-tool-run-time{font-size:11px;color:var(--dsw-alias-label-tertiary)}\n.ec-tools-capsule{appearance:none;display:inline-flex;align-items:center;align-self:flex-start;max-width:100%;padding:4px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:1.4;text-align:left;cursor:pointer;overflow-wrap:anywhere}\n.ec-tools-capsule:hover{color:var(--dsw-alias-label-primary)}\n.ec-tools-capsule--error{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 35%,var(--dsw-alias-border-l1))}\n.ec-tools-expanded{display:flex;flex-direction:column;gap:8px;min-width:0;width:100%}\n.ec-tool-card{display:flex;flex-direction:column;gap:6px;min-width:0;padding:8px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1)}\n.ec-tool-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}\n.ec-tool-name{font-family:ui-monospace,SFMono-Regular,Consolas,"Cascadia Mono",monospace;font-size:12px;font-weight:600;overflow-wrap:anywhere;min-width:0}\n.ec-tool-state{margin-left:auto;display:inline-flex;align-items:center;gap:4px;font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap}\n.ec-tool-state--error{color:var(--dsw-alias-state-error-primary)}\n.ec-k{font-size:11px;color:var(--dsw-alias-label-secondary);margin-bottom:2px}\n.ec-code{margin:0;padding:6px 7px;max-height:260px;overflow:auto;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-family:ui-monospace,SFMono-Regular,Consolas,"Cascadia Mono",monospace;font-size:11.5px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word}\n.ec-details{min-width:0}\n.ec-details>summary{cursor:pointer;font-size:12px;color:var(--dsw-alias-label-secondary);user-select:none;outline-offset:2px}\n.ec-details>summary:hover{color:var(--dsw-alias-label-primary)}\n.ec-details[open]>summary{margin-bottom:4px}\n.ec-error-item{display:flex;flex-direction:column;gap:3px;min-width:0;padding:2px 0 2px 8px;border-left:3px solid var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary);font-size:12px;overflow-wrap:anywhere}\n.ec-foot{display:flex;flex-wrap:wrap;gap:4px 2px;font-size:11px;color:var(--dsw-alias-label-tertiary)}\n.ec-awaiting{display:flex;align-items:center;gap:8px;padding:2px 0 2px 38px;font-size:12px;color:var(--dsw-alias-label-secondary)}\n.ec-jump{position:absolute;right:16px;bottom:12px;z-index:6;appearance:none;display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 11px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer;box-shadow:0 6px 18px color-mix(in srgb,var(--dsw-alias-label-primary) 14%,transparent)}\n.ec-jump:hover{background:var(--dsw-alias-bg-layer-2)}\n.ec-composer-wrap{flex:none;min-width:0;padding:8px 16px 12px;border-top:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base)}\n.ec-composer{position:relative;width:100%;max-width:820px;margin:0 auto;display:flex;flex-direction:column;gap:5px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-layer-1)}\n.ec-composer:focus-within{border-color:color-mix(in srgb,var(--ec-gemini-accent) 55%,var(--dsw-alias-border-l2))}\n.ec-composer-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}\n.ec-model-label{font-size:11px;color:var(--dsw-alias-label-secondary)}\n.ec-model-select{appearance:auto;height:26px;max-width:100%;padding:0 6px;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer}\n.ec-model-select:disabled{opacity:.5;cursor:default}\n.ec-composer-busy{font-size:11.5px;color:var(--dsw-alias-state-warn-primary);min-width:0}\n.ec-textarea{display:block;width:100%;min-height:26px;max-height:200px;padding:4px 2px;border:0;border-radius:0;outline:0;resize:none;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13.5px;line-height:1.6;overflow-y:auto}\n.ec-textarea::placeholder{color:var(--dsw-alias-label-tertiary)}\n.ec-textarea:disabled{opacity:.6}\n.ec-composer-bottom{display:flex;align-items:center;gap:8px;min-width:0}\n.ec-composer-hint{flex:1 1 auto;min-width:0;font-size:11px;color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.ec-over-limit{color:var(--dsw-alias-state-error-primary);white-space:normal}\n.ec-send-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:5px;height:32px;min-width:64px;padding:0 14px;flex:none;border:1px solid transparent;border-radius:9px;background:var(--ec-gemini-accent);color:var(--dsw-alias-bg-base);font:inherit;font-size:13px;font-weight:600;cursor:pointer}\n.ec-send-btn:hover{filter:brightness(1.06)}\n.ec-send-btn:disabled{opacity:.42;cursor:default;filter:none}\n.ec-stop-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;min-width:64px;padding:0 13px;flex:none;border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 45%,transparent);border-radius:9px;background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);color:var(--dsw-alias-state-error-primary);font:inherit;font-size:13px;font-weight:600;cursor:pointer}\n.ec-stop-btn:disabled{opacity:.5;cursor:default}\n.ec-stop-square{display:inline-block;width:9px;height:9px;border-radius:2px;background:currentColor}\n.ec-composer-error{width:100%;max-width:820px;margin:6px auto 0;display:flex;align-items:flex-start;justify-content:space-between;gap:8px;font-size:12px;color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere}\n.ec-composer-error .ec-icon-btn{width:22px;height:22px;font-size:11px;color:inherit}\n/* v9/v12 native-aligned composer (Gemini / group / intranet): mirrors DSH InputBar geometry, hairline stroke, caret, scrollbar-gutter alignment & expanded voice bar. */\n.ec-native-composer{display:flex;flex-direction:column;align-items:center;gap:0;padding:0 calc(8px + var(--dsh-scrollbar-width,8px) + 2px) 4px 8px;border-top:0;background:var(--dsw-alias-bg-base);box-sizing:border-box}\n.ec-native-composer .ec-composer-error{box-sizing:border-box;width:100%;max-width:min(calc(100% - 16px),912px);margin:0 auto 6px}\n.ec-native-composer .ec-composer{box-sizing:border-box;width:100%;max-width:min(calc(100% - 16px),912px);margin:0 auto;display:flex;flex-direction:column;gap:12px;padding:8px 0 0;border:0;--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-panel,16px);background:var(--dsw-specific-input-major,var(--dsw-alias-bg-layer-1));box-shadow:var(--dsw-elevation-soft,none);font-size:var(--dsh-content-font-size,14px);line-height:calc(24px + var(--dsh-content-font-delta,0px));--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}\n.ec-native-composer .ec-composer:focus-within{border-color:transparent}\n.ec-native-card{box-sizing:border-box}\n.ec-native-composer .ec-native-input{display:block;box-sizing:border-box;flex:none;width:calc(100% - 4px);min-height:36px;max-height:336px;padding:4px 8px 0 14px;margin:0 4px 0 0;border:0;border-radius:0;outline:0;resize:none;background:transparent;color:var(--dsw-alias-label-primary);caret-color:var(--dsw-alias-state-business-primary);font:inherit;font-size:var(--dsh-content-font-size,14px);line-height:inherit;overflow-y:auto}\n.ec-native-composer .ec-native-input::placeholder{color:var(--dsw-alias-label-caption)}\n.ec-native-composer .ec-native-input:disabled{opacity:.6}\n/* v11/v12: suppress big focus outline on mouse click in native-like composers\n   while keeping keyboard :focus-visible indication on the model select. */\n.ec-native-composer .ec-native-input:focus,.ec-native-composer .ec-native-input:focus-visible{outline:0!important;box-shadow:none!important}\n.ec-native-composer .ec-native-model-select:focus:not(:focus-visible){outline:0!important;box-shadow:none!important}\n.ec-native-composer .ec-composer:focus-within{outline:0!important;border-color:transparent!important;box-shadow:var(--dsw-elevation-soft,none)!important}\n.ec-native-composer .ec-native-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;min-width:0;padding:4px 8px 8px;box-sizing:border-box}\n.ec-native-composer .ec-native-row--voice .ec-composer-tools,.ec-native-composer .ec-native-row--voice .ec-composer-hint,.ec-native-composer .ec-native-row--voice .ec-native-model{display:none}\n.ec-native-composer .ec-native-row--voice .ec-native-trailing{flex:1 1 auto;margin-left:0;width:100%}\n.ec-native-composer .ec-composer-tools{display:flex;align-items:center;gap:12px;min-width:0;flex:1 1 auto}\n.ec-native-composer .ec-composer-hint{flex:0 1 auto;min-width:0;font-size:12px;color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left}\n.ec-native-trailing{display:flex;align-items:center;gap:12px;flex:none;margin-left:auto;min-width:0}\n.ec-native-model{position:relative;display:inline-flex;align-items:center;min-width:0;height:28px;border-radius:var(--dsw-radius-sm,8px);color:var(--dsw-alias-label-secondary)}\n@media (hover:hover){.ec-native-model:hover{background:var(--dsw-alias-interactive-bg-hover)}}\n.ec-native-model-select{appearance:none;-webkit-appearance:none;height:28px;max-width:320px;min-width:0;padding:0 20px 0 8px;border:0;border-radius:var(--dsw-radius-sm,8px);outline:none;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;line-height:20px;font-weight:400;cursor:pointer;text-overflow:ellipsis}\n.ec-native-model-select:disabled{color:var(--dsw-alias-label-dimmed);cursor:default}\n.ec-native-model-chevron{position:absolute;right:4px;top:50%;transform:translateY(-50%);display:inline-flex;pointer-events:none;color:var(--dsw-alias-label-caption)}\n.ec-native-primary{appearance:none;display:inline-flex;align-items:center;justify-content:center;flex:none;width:32px;height:32px;min-width:32px;padding:0;border:0;border-radius:999px;background:var(--dsw-alias-button-info-fill);color:var(--dsw-alias-label-on-color);font:inherit;cursor:pointer;transition:background-color 100ms ease}\n@media (hover:hover){.ec-native-primary:hover:not(:disabled){background:var(--dsw-alias-button-info-hover)}}\n.ec-native-primary:disabled{opacity:.4;cursor:default}\n.ec-native-composer .ec-stop-btn.ec-native-primary{background:var(--dsw-alias-button-info-fill);border:0;color:var(--dsw-alias-label-on-color)}\n.ec-native-composer-dock{display:flex;align-items:center;justify-content:center;gap:12px;max-width:100%;padding-top:4px;min-height:calc(22px + var(--dsh-content-font-delta-secondary,0px));box-sizing:content-box}\n.ec-native-stat{display:inline-flex;align-items:center;gap:6px;min-height:20px;padding:1px 8px;border-radius:var(--dsw-radius-sm,8px);font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px));font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);white-space:nowrap}\n.ec-native-stat-sep{color:var(--dsw-alias-label-dimmed);margin:0 6px}\n.ec-stat-anchor{position:relative;display:inline-flex;min-width:0;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px))}\n.ec-stat-pill{appearance:none;display:inline-flex;align-items:center;gap:6px;box-sizing:border-box;max-width:100%;padding:1px 8px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-variant-numeric:tabular-nums;line-height:inherit;white-space:nowrap}\n.ec-stat-pill svg{width:14px;height:14px;flex:none}\nbutton.ec-stat-pill{cursor:pointer}\nbutton.ec-stat-pill[aria-expanded="true"]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}\n@media (hover:hover){button.ec-stat-pill:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}}\n.ec-stat-label{min-width:0;overflow:hidden;text-overflow:ellipsis}\n.ec-stat-sep{color:var(--dsw-alias-label-dimmed);margin:0 6px}\n.ec-stat-dialog{position:absolute;bottom:calc(100% + 8px);left:50%;transform:translateX(-50%);z-index:1100;box-sizing:border-box;width:max-content;min-width:min(300px,calc(100vw - 24px));max-width:min(440px,calc(100vw - 24px));padding:16px;border:0;border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));backdrop-filter:var(--dsw-menu-backdrop-filter,none);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent,var(--dsw-elevation-soft,none));font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);cursor:default;text-align:left}\n.ec-stat-dialog-title{display:flex;justify-content:space-between;gap:16px;margin-bottom:8px;color:var(--dsw-alias-label-primary);font-weight:500}\n.ec-stat-dialog-label{display:inline-flex;align-items:center;gap:6px;min-width:0}\n.ec-stat-dialog-label svg{width:14px;height:14px;flex:none}\n.ec-stat-dialog-val{font-variant-numeric:tabular-nums}\n.ec-stat-dialog-rule{margin-bottom:10px;border-top:.5px solid var(--dsw-alias-border-l2)}\n.ec-stat-dialog-dl{display:grid;grid-template-columns:minmax(76px,auto) minmax(0,1fr);gap:6px 16px;margin:0;color:var(--dsw-alias-label-tertiary)}\n.ec-stat-dialog-dl dt,.ec-stat-dialog-dl dd{min-width:0;margin:0}\n.ec-stat-dialog-dl dd{color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;text-align:right}\n.ec-composer-mic{appearance:none;display:inline-flex;align-items:center;justify-content:center;flex:none;width:28px;height:28px;padding:0;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}\n@media (hover:hover){.ec-composer-mic:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}\n.ec-composer-mic:disabled{opacity:.5;cursor:default}\n.ec-voice-bar{display:flex;align-items:center;gap:10px;flex:1 1 auto;min-width:0;min-height:34px;color:var(--dsw-alias-label-secondary);font-size:12px}\n.ec-voice-status{flex:1 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}\n.ec-voice-wave{display:flex;align-items:center;flex:1 1 auto;min-width:48px;height:24px;color:var(--dsw-alias-label-secondary);overflow:hidden}\n.ec-voice-wave-svg{display:block;width:100%;height:24px;color:var(--dsw-alias-label-secondary)}\n.ec-voice-wave-bar{display:block;flex:1 1 0;min-width:2px;max-width:4px;border-radius:999px;background:currentColor;opacity:.72}\n.ec-voice-round{appearance:none;display:inline-flex;align-items:center;justify-content:center;flex:none;width:32px;height:32px;padding:0;border:0;border-radius:50%;background:var(--dsw-specific-selector,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-label-primary);font:inherit;cursor:pointer}\n.ec-voice-round:hover{background:var(--dsw-alias-interactive-bg-hover-solid)}\n.ec-voice-stop{background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-on-color)}\n.ec-voice-square{display:inline-block;width:9px;height:9px;border-radius:2px;background:var(--dsw-alias-state-error-primary)}\n.ec-voice-retry{appearance:none;flex:none;border:0;background:transparent;color:var(--dsw-alias-link);font:inherit;font-size:12px;cursor:pointer;padding:2px 6px}\n.ec-native-composer .ec-group-model-select{max-width:260px}\n.ec-group-model-seat{max-width:260px}\n@container ec (max-width: 599px){.ec-native-composer{padding:0 8px 4px}.ec-native-composer .ec-composer{max-width:100%}.ec-native-trailing{gap:8px}.ec-native-model-select{max-width:180px}}\n.ec-ds{flex:1 1 auto;min-height:0;overflow-y:auto;padding:24px 16px;display:flex;flex-direction:column;align-items:center;gap:12px;scrollbar-width:thin}\n.ec-ds-card{width:100%;max-width:680px;display:flex;flex-direction:column;gap:14px;padding:20px;border:1px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-bg-layer-1)}\n.ec-ds-head{display:flex;align-items:center;gap:14px;flex-wrap:wrap;min-width:0}\n.ec-ds-name{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}\n.ec-ds-name-text{font-size:18px;font-weight:700}\n.ec-ds-title{margin:0;font-size:15px;font-weight:600;overflow-wrap:anywhere;min-width:0}\n.ec-ds-rows{display:flex;flex-direction:column;gap:8px;padding-top:12px;border-top:1px solid var(--dsw-alias-border-l1)}\n.ec-ds-row{display:flex;gap:10px;min-width:0;font-size:12.5px}\n.ec-ds-k{flex:none;width:76px;color:var(--dsw-alias-label-secondary)}\n.ec-ds-v{flex:1 1 auto;min-width:0;overflow-wrap:anywhere;color:var(--dsw-alias-label-primary)}\n.ec-ds-v--mono{font-family:ui-monospace,SFMono-Regular,Consolas,"Cascadia Mono",monospace;font-size:12px}\n.ec-ds-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}\n.ec-ds-note{font-size:12px;color:var(--dsw-alias-label-secondary);max-width:680px;text-align:center}\n.ec-dsv2{flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column;position:relative}\n.ec-dsv2-bar{flex:none;display:flex;align-items:center;gap:10px;padding:10px 16px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);min-width:0;flex-wrap:wrap}\n.ec-dsv2-id{display:flex;align-items:center;gap:8px;min-width:0}\n.ec-dsv2-name{font-weight:700;font-size:14px;color:var(--dsw-alias-label-primary)}\n.ec-dsv2-meta{display:flex;flex-direction:column;min-width:0;gap:1px}\n.ec-dsv2-title{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:420px}\n.ec-dsv2-path{font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:420px}\n.ec-dsv2-state{font-size:11px;font-weight:600;padding:1px 8px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);white-space:nowrap}\n.ec-dsv2-actions{margin-left:auto;display:flex;align-items:center;gap:6px;flex:none}\n.ec-native-host{flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden;position:relative;background:var(--dsw-alias-bg-base)}\n.ec-native-wrap{position:relative;flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden}\n.ec-native-surface{flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden}\n/* v12: restore DSH native InputBar inside DeepSeek private workspace so\n   attachments, slash commands, Plan/Permission chips, native ModelSelect,\n   native VoiceInput and native token/context docks work natively. */\n.ec-native-wrap>.ec-deepseek-composer{flex:none}\n.ec-deepseek-model{max-width:260px}\n.ec-deepseek-model-select{max-width:260px}\n.ec-native-status,.ec-native-empty{padding:20px;font-size:13px;color:var(--dsw-alias-label-secondary)}\n.ec-dsv2-fallback{flex:1 1 auto;min-height:0;overflow:auto;display:flex;flex-direction:column}\n.ec-workspace-shell{flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column;position:relative}\n.ec-shell-bar{flex:none}\n.ec-ws-shell-body{flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column}\n.ec-chat-cwd{min-width:0;max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:ui-monospace,SFMono-Regular,Consolas,"Cascadia Mono",monospace;font-size:10.5px;color:var(--dsw-alias-label-tertiary)}\n.ec-composer-notice{max-height:6em;overflow:auto;border-radius:8px;color:var(--dsw-alias-label-primary)}\n.ec-handoff-note{display:flex;align-items:flex-start;gap:7px;flex:none;padding:6px 16px;border-bottom:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);font-size:12px;line-height:1.5;overflow-wrap:anywhere}\n.ec-handoff-icon{flex:none;color:var(--dsw-alias-brand-primary);font-size:12px;line-height:1.5}\n.ec-handoff-row{display:flex;justify-content:flex-start;padding-top:2px;min-width:0}\n.ec-handoff-btn{appearance:none;display:inline-flex;align-items:center;gap:5px;max-width:100%;padding:3px 9px;border:1px dashed color-mix(in srgb,var(--ec-gemini-accent) 42%,var(--dsw-alias-border-l1));border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;line-height:1.4;text-align:left;cursor:pointer}\n.ec-handoff-btn:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2)}\n.ec-error-fallback{flex:1 1 auto;min-height:0;height:100%;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;background:var(--dsw-alias-bg-base)}\n.ec-page-fallback{max-width:460px;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;padding:24px;border:1px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary)}\n.ec-ws-fallback{flex:1 1 auto;min-height:0;min-width:0;display:flex;flex-direction:column;overflow:auto}\n.ec-sessions-head{display:flex;align-items:center;justify-content:flex-start;flex-wrap:wrap;gap:4px 6px;min-height:40px;height:auto;padding:5px 8px 5px 12px;flex:none;min-width:0}\n.ec-sessions-head .ec-icon-btn{margin-left:auto}\n.ec-view-switch{display:inline-flex;align-items:center;gap:1px;padding:1px;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;background:var(--dsw-alias-bg-layer-2);flex:none}\n.ec-view-btn{appearance:none;border:0;background:transparent;padding:1px 5px;border-radius:5px;color:var(--dsw-alias-label-secondary);font:inherit;font-size:10.5px;line-height:18px;cursor:pointer;white-space:nowrap}\n.ec-view-btn:hover{color:var(--dsw-alias-label-primary)}\n.ec-view-btn--active{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-weight:600;box-shadow:0 1px 2px color-mix(in srgb,var(--dsw-alias-label-primary) 15%,transparent)}\n.ec-ws-group{display:flex;flex-direction:column;min-width:0}\n.ec-ws-group--nested{margin-left:10px;padding-left:6px;border-left:1px solid var(--dsw-alias-border-l1)}\n.ec-ws-group-head{display:flex;align-items:center;gap:5px;min-width:0;min-height:26px;padding:3px 4px;border-radius:7px;color:var(--dsw-alias-label-secondary);font-size:11.5px;font-weight:600}\n.ec-ws-new{margin-left:auto;padding:0 5px;border:0;background:transparent;color:inherit;cursor:pointer;font-size:16px;border-radius:4px}\n.ec-ws-new:hover{background:var(--dsw-alias-interactive-bg-hover)}\n.ec-ws-group-head:hover{background:var(--dsw-alias-interactive-bg-hover)}\n.ec-ws-toggle{appearance:none;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;flex:none;padding:0;border:0;border-radius:5px;background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:10px;line-height:1;cursor:pointer}\n.ec-ws-toggle:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}\n.ec-ws-toggle--static{cursor:default;opacity:.7}\n.ec-ws-toggle--static:hover{background:transparent;color:var(--dsw-alias-label-tertiary)}\n.ec-folder-icon{flex:none;color:var(--dsw-alias-label-secondary)}\n.ec-ws-group-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-primary);font-weight:600}\n.ec-ws-count{flex:none;padding:0 4px;border-radius:5px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-tertiary);font-size:10.5px;font-weight:600;line-height:16px}\n.ec-ws-run{flex:none;display:inline-flex;align-items:center;color:var(--ec-gemini-accent)}\n.ec-ws-group-body{display:flex;flex-direction:column;min-width:0}\n.ec-ws-rows{display:flex;flex-direction:column;min-width:0}\n.ec-ws-group--ungrouped{margin-top:4px;padding-top:3px;border-top:1px solid var(--dsw-alias-border-l1)}\n.ec-ws-group--ungrouped .ec-ws-group-title{color:var(--dsw-alias-label-secondary);font-weight:600}\n.ec-ds-workspace-empty{flex:1 1 auto;min-height:0;overflow:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:28px 16px;text-align:center}\n.ec-ds-empty{width:100%;max-width:680px;display:flex;flex-direction:column;align-items:center;gap:10px;padding:40px 20px;border:1px dashed var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-bg-layer-1);text-align:center}\n.ec-drawer-layer{position:absolute;inset:0;z-index:60;display:flex;justify-content:flex-end}\n.ec-drawer-mask{position:absolute;inset:0;background:color-mix(in srgb,var(--dsw-alias-label-primary) 18%,transparent)}\n.ec-drawer{position:relative;display:flex;flex-direction:column;width:min(460px,100%);max-width:100%;height:100%;min-height:0;border-left:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);box-shadow:-12px 0 32px color-mix(in srgb,var(--dsw-alias-label-primary) 14%,transparent);animation:ec-slide-in .18s ease-out}\n.ec-drawer-head{display:flex;align-items:center;gap:8px;flex:none;padding:12px 14px;border-bottom:1px solid var(--dsw-alias-border-l1);min-width:0}\n.ec-drawer-headcol{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px}\n.ec-drawer-title{font-size:14px;font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.ec-drawer-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:12px 14px 28px;display:flex;flex-direction:column;gap:18px;scrollbar-width:thin}\n.ec-drawer-sec{display:flex;flex-direction:column;gap:8px;min-width:0}\n.ec-drawer-sec-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap;min-width:0}\n.ec-drawer-sec-title{font-size:12px;font-weight:700;letter-spacing:.02em;color:var(--dsw-alias-label-secondary)}\n@container ec (max-width: 879px){.ec-inline-sessions{display:none}.ec-rail{width:56px}}\n@container ec (max-width: 599px){.ec-rail{display:none}.ec-chat-head{padding:8px 10px}.ec-stream{padding:12px 10px 6px}.ec-composer-wrap{padding:6px 10px 10px}.ec-ds{padding:14px 10px}.ec-ds-card{padding:14px}}\n/* ==== v2.1 出差 DS (remote DSH) ==== */\n.ec-avatar-badge{position:absolute;left:-4px;bottom:-4px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;border-radius:50%;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);box-shadow:0 1px 3px color-mix(in srgb,var(--dsw-alias-label-primary) 16%,transparent);pointer-events:none;z-index:2}\n.ec-statusdot--ok{background:var(--dsw-alias-state-success-primary)}\n.ec-statusdot--offline{background:var(--dsw-alias-state-idle-primary)}\n.ec-pill--ok{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 12%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 30%,transparent)}\n.ec-pill--offline{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l1)}\n.ec-remote{--ec-gemini-accent:var(--dsw-alias-brand-primary)}\n.ec-remote-stream-wrap{position:relative;flex:1 1 auto;min-height:0;display:flex;flex-direction:column}\n.ec-remote-stream{flex:1 1 auto;min-height:0;margin-right:2px;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;padding:14px 16px 20px;scrollbar-width:thin}\n.ec-remote-stream-inner{width:100%;max-width:min(calc(100% - 32px),880px);margin:0 auto;display:flex;flex-direction:column;gap:14px;min-width:0}\n.ec-remote-loading{display:flex;align-items:center;justify-content:center;gap:8px;padding:18px 16px;font-size:12.5px;color:var(--dsw-alias-label-secondary);min-width:0}\n.ec-remote-empty{display:flex;flex-direction:column;gap:8px;align-items:flex-start;min-width:0;padding:8px 0;font-size:12px;color:var(--dsw-alias-label-secondary)}\n.ec-remote-user-row{padding-left:38px}\n.ec-remote-user-bubble{color:var(--dsw-alias-label-primary)}\n.ec-remote-via-row{margin-bottom:4px}\n.ec-remote-user-text{font-size:13px;line-height:1.55;overflow-wrap:anywhere;white-space:pre-wrap;min-width:0}\n.ec-remote-assistant{min-width:0;max-width:100%}\n.ec-remote-assistant-body{min-width:0;max-width:100%}\n.ec-remote-card{display:flex;flex-direction:column;gap:7px;min-width:0;max-width:100%;padding:9px 11px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-base)}\n.ec-remote-card-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}\n.ec-remote-card-title{font-size:12px;font-weight:600;color:var(--dsw-alias-label-primary);min-width:0;overflow-wrap:anywhere}\n.ec-remote-meta{font-size:11.5px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}\n.ec-remote-meta-row{display:flex;flex-wrap:wrap;gap:2px 0;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-tertiary);min-width:0;overflow-wrap:anywhere}\n.ec-remote-progress{font-size:12.5px;line-height:1.55;color:var(--dsw-alias-label-secondary);white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;min-width:0;max-height:190px;overflow-y:auto;overscroll-behavior:contain}\n.ec-remote-result{font-size:13px;line-height:1.6;color:var(--dsw-alias-label-primary);white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;min-width:0}\n.ec-remote-fold{display:inline-block;margin-top:3px;font-size:11.5px}\n.ec-remote-stop{opacity:.55;cursor:not-allowed;align-self:flex-start}\n.ec-remote-error{gap:3px}\n.ec-remote-error-state{font-size:11.5px;font-weight:700}\n.ec-remote-error-text{font-size:12.5px;line-height:1.55;overflow-wrap:anywhere;word-break:break-word;white-space:pre-wrap}\n.ec-remote-wait{font-size:12.5px;line-height:1.55;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;padding:3px 0}\n.ec-remote-pending-card{display:flex;flex-direction:column;gap:6px;min-width:0}\n.ec-remote-code-card{display:flex;flex-direction:column;gap:5px;min-width:0;padding:8px 10px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 40%,var(--dsw-alias-border-l1));border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,var(--dsw-alias-bg-base))}\n.ec-remote-code-card--expired{opacity:.7;border-color:var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}\n.ec-remote-code-label{font-size:11px;color:var(--dsw-alias-label-secondary)}\n.ec-remote-code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:20px;font-weight:700;letter-spacing:2.5px;line-height:1.2;color:var(--dsw-alias-label-primary);user-select:all;overflow-wrap:anywhere}\n.ec-remote-code-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}\n.ec-remote-code-countdown{font-size:11.5px;color:var(--dsw-alias-label-secondary)}\n.ec-remote-code-expired{color:var(--dsw-alias-state-error-primary)}\n.ec-remote-copy-relay{padding:3px 9px;font-size:11.5px}\n.ec-remote-pending{flex:none;min-width:0;margin:8px 16px 0;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-base);padding:7px 10px;display:flex;flex-direction:column;gap:5px}\n.ec-remote-pending--empty{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary)}\n.ec-remote-pending--error{background:var(--dsw-alias-bg-layer-1)}\n.ec-remote-pending-emptytext{font-size:11.5px}\n.ec-remote-pending-head{appearance:none;border:0;background:transparent;padding:0;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;font-weight:700;display:flex;align-items:center;gap:6px;justify-content:space-between;cursor:pointer;min-width:0;text-align:left}\n.ec-remote-pending-caret{font-size:10px;color:var(--dsw-alias-label-tertiary);flex:none}\n.ec-remote-pending-list{display:flex;flex-direction:column;gap:4px;min-width:0;max-height:200px;overflow-y:auto;overscroll-behavior:contain;padding-right:2px}\n.ec-remote-pending-item{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;font-size:11.5px;line-height:1.5}\n.ec-remote-chip{display:inline-flex;align-items:center;flex:none;height:18px;padding:0 6px;border:1px solid var(--dsw-alias-border-l2);border-radius:5px;font-size:10.5px;font-weight:600;line-height:1;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1);white-space:nowrap}\n.ec-remote-pending-line{flex:1 1 140px;min-width:0;overflow-wrap:anywhere;color:var(--dsw-alias-label-primary)}\n.ec-remote-remaining{flex:none;font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap}\n.ec-remote-remaining--expired{color:var(--dsw-alias-state-error-primary)}\n.ec-remote-pending-hint{display:flex;flex-wrap:wrap;gap:2px 8px;font-size:11px;line-height:1.45;color:var(--dsw-alias-label-secondary);min-width:0}\n.ec-remote-pending-extra{color:var(--dsw-alias-state-warn-primary)}\n.ec-remote-marker{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:center;text-align:center;font-size:11.5px;font-weight:600;color:var(--dsw-alias-brand-primary);padding:8px 10px;border-top:1px dashed color-mix(in srgb,var(--dsw-alias-brand-primary) 45%,var(--dsw-alias-border-l1));border-bottom:1px dashed color-mix(in srgb,var(--dsw-alias-brand-primary) 45%,var(--dsw-alias-border-l1));min-width:0}\n.ec-remote-composer{min-width:0}\n.ec-remote-composer-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:space-between;width:100%;max-width:min(calc(100% - 16px),912px);margin:0 auto 6px;min-width:0}\n.ec-remote-workspace-label{font-size:11.5px;color:var(--dsw-alias-label-secondary);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.ec-remote-approval{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;color:var(--dsw-alias-label-secondary);cursor:pointer;user-select:none;white-space:nowrap}\n.ec-remote-approval input{accent-color:var(--dsw-alias-brand-primary);margin:0;flex:none}\n.ec-remote-hint-warn{color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere}\n/* ==== v3 G2 group chat (DeepSeek + Gemini models only) ==== */\n.ec-group-glyph{display:block;flex:none}\n.ec-rail-sep{flex:none;width:26px;height:1px;background:var(--dsw-alias-border-l1);margin:3px 0}\n.ec-emp--group,.ec-mstrip-item--group{--ec-emp-accent:var(--dsw-alias-brand-primary);--ec-gemini-accent:var(--dsw-alias-brand-primary)}\n.ec-group-avatar{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:none;border-radius:50%;box-sizing:border-box;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-brand-primary);border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 26%,var(--dsw-alias-border-l1))}\n.ec-group-avatar--rail{width:40px;height:40px}\n.ec-group-avatar--strip{width:30px;height:30px}\n.ec-group-avatar--room{width:34px;height:34px;border-radius:10px}\n.ec-group{--ec-gemini-accent:var(--dsw-alias-brand-primary)}\n.ec-ws--group{min-width:0}\n.ec-ws--room{min-width:0}\n.ec-room-bar{flex:none;display:flex;align-items:center;gap:8px;white-space:nowrap;min-height:38px;box-sizing:border-box;padding:6px 16px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}\n.ec-web-box{padding:14px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-base);white-space:pre-wrap;overflow-wrap:anywhere;display:grid;gap:9px;min-width:0}\n.ec-web-modal{position:fixed;inset:0;z-index:1000;background:var(--dsw-alias-bg-layer-2);display:grid;place-items:center}\n.ec-web-modal .ec-web-box{width:min(410px,85vw);max-height:80vh;overflow:auto}\n.ec-web-box textarea{resize:vertical;min-height:130px;font:inherit;color:inherit;background:transparent}\n.ec-room-modes{display:flex;align-items:center;gap:6px;flex:1;min-width:0;overflow-x:auto;scrollbar-width:thin}\n.ec-room-bar>button,.ec-room-modes>*{flex:none}\n.ec-room-modes>span{display:flex;gap:4px}\n.ec-room-bar>.ec-ws-title-btn{max-width:22%}\n@container ec (max-width:840px){.ec-ws--group .ec-room-modes>span{order:1}.ec-ws--group .ec-room-bar{gap:5px;padding-inline:6px}}\n.ec-room-mode{appearance:none;display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:1.2;cursor:pointer;white-space:nowrap}\n.ec-room-mode:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2)}\n.ec-room-mode--active{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 38%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent);font-weight:600}\n.ec-room-mode--group.ec-room-mode--active{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent)}\n@container ec (max-width: 599px){.ec-room-bar{padding:6px 10px}.ec-room-mode{height:24px;padding:0 8px;font-size:11.5px}}\n.ec-group-pane{min-width:0}\n.ec-group-pane .ec-group-new-btn{flex:none;height:24px;padding:0 8px;font-size:11px;white-space:nowrap}\n.ec-group-pane-state{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:22px 12px;font-size:12px;color:var(--dsw-alias-label-secondary);text-align:center}\n.ec-group-pane-empty{gap:6px}\n.ec-group-row{appearance:none;width:100%;display:flex;flex-direction:column;gap:4px;align-items:stretch;text-align:left;padding:8px 9px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;cursor:pointer;min-width:0;box-sizing:border-box}\n.ec-group-row:hover{background:var(--dsw-alias-bg-layer-1)}\n.ec-group-row--active{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 28%,transparent)}\n.ec-group-row-top{display:flex;align-items:center;gap:6px;min-width:0}\n.ec-group-row-name{flex:1 1 auto;min-width:0;font-size:12.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.ec-group-row-time{flex:none;font-size:10.5px;color:var(--dsw-alias-label-tertiary)}\n.ec-group-row-meta{display:flex;align-items:center;gap:6px;min-width:0}\n.ec-group-row-avs{display:inline-flex;gap:2px;flex:none}\n.ec-group-row-av{display:inline-flex}\n.ec-group-row-preview{flex:1 1 auto;min-width:0;font-size:11.5px;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.ec-group-row-run{display:inline-flex;align-items:center;gap:4px;font-size:10.5px;color:var(--dsw-alias-brand-primary)}\n.ec-group-modal-layer{align-items:center;justify-content:center}\n.ec-group-modal{position:relative;z-index:1;width:min(420px,calc(100% - 32px));background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:12px;box-shadow:0 12px 36px color-mix(in srgb,var(--dsw-alias-label-primary) 18%,transparent);display:flex;flex-direction:column;min-width:0;max-height:90%;overflow:hidden}\n.ec-group-modal-body{padding:12px 14px 14px;display:flex;flex-direction:column;gap:8px;min-width:0}\n.ec-group-form-label{font-size:11.5px;color:var(--dsw-alias-label-secondary)}\n.ec-group-input,.ec-group-select{width:100%;box-sizing:border-box;min-width:0;height:30px;padding:4px 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:7px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px}\n.ec-group-select{height:32px}\n.ec-group-modal-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:2px}\n.ec-group-role{font-size:11px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}\n.ec-group-tag{display:inline-flex;align-items:center;height:18px;padding:0 6px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;font-size:10.5px;line-height:1;font-weight:600;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1);white-space:nowrap;flex:none}\n.ec-group-tag--intranet{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 35%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent)}\n.ec-group-tag--integration{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 30%,var(--dsw-alias-border-l2))}\n.ec-group-tag--auto{color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 30%,var(--dsw-alias-border-l2))}\n.ec-group-tag--pinned{color:var(--dsw-alias-state-success-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 30%,var(--dsw-alias-border-l2))}\n.ec-group-note{display:flex;align-items:center;gap:4px;flex-wrap:wrap;font-size:11.5px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}\n.ec-group-claim-error{color:var(--dsw-alias-state-warn-primary)}\n.ec-group-needs{display:flex;flex-direction:column;gap:6px;align-items:flex-start;font-size:12px;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}\n.ec-group-open-hub{align-self:flex-start}\n.ec-group-member-error-title{font-size:11.5px;font-weight:700}\n.ec-group-cancel-note{font-size:11.5px;color:var(--dsw-alias-label-secondary);padding-left:8px;border-left:3px solid var(--dsw-alias-border-l2);overflow-wrap:anywhere;white-space:pre-wrap}\n.ec-group-msg-text{font-size:13px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;min-width:0;color:var(--dsw-alias-label-primary)}\n.ec-group-run-cancel{margin-left:auto;font-size:11px;white-space:nowrap;color:var(--dsw-alias-state-error-primary)}\n.ec-group-live-assistant .ec-group-msg-card{display:flex;flex-direction:column;gap:6px}\n.ec-group-live-status{display:inline-flex;align-items:center;gap:4px;color:var(--dsw-alias-label-secondary);font-size:11.5px}\n.ec-group-live-think{border-left:2px solid var(--dsw-alias-border-l2);padding-left:9px;min-width:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.55}\n.ec-group-live-think-preview,.ec-group-live-think-full{white-space:pre-wrap;overflow-wrap:anywhere;margin:0;font:inherit}\n.ec-group-live-think-preview{display:flex;flex-direction:column;justify-content:flex-end;max-height:6.2em;overflow:hidden}\n.ec-group-live-think-preview>span{flex:none}\n.ec-group-live-think-full{max-height:18em;overflow:auto}\n.ec-group-live-think-toggle{font-size:11.5px;margin-top:3px}\n.ec-group-integrate-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}\n.ec-group-integrate-btn{height:26px;padding:0 10px;font-size:11.5px}\n.ec-group-integrate-error{font-size:11px;line-height:1.45;color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere}\n.ec-group-injected{display:flex;flex-direction:column;gap:4px;min-width:0}\n.ec-group-injected-btn{align-self:flex-start;font-size:11.5px}\n.ec-group-injected-list{display:flex;flex-direction:column;gap:3px;min-width:0;padding:5px 7px;border:1px dashed var(--dsw-alias-border-l1);border-radius:7px;background:var(--dsw-alias-bg-layer-1)}\n.ec-group-injected-item{display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0;font-size:11.5px}\n.ec-group-injected-title{min-width:0;overflow-wrap:anywhere;color:var(--dsw-alias-label-primary)}\n.ec-group-msg-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:1px}\n.ec-group-msg-action{font-size:11px}\n.ec-group-sys{align-self:center;max-width:90%;padding:2px 8px;border-radius:7px;background:var(--dsw-alias-bg-layer-1);font-size:11.5px;color:var(--dsw-alias-label-secondary);text-align:center;overflow-wrap:anywhere;white-space:pre-wrap}\n.ec-group-user-row{padding-left:38px}\n.ec-group-user-col{display:flex;flex-direction:column;align-items:flex-end;gap:4px;min-width:0;max-width:min(82%,600px)}\n.ec-group-user-bubble{max-width:100%;min-width:0}\n.ec-group-assistant{gap:10px}\n.ec-group-msg-col{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:4px}\n.ec-group-msg-head{display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0}\n.ec-group-msg-name{font-size:12px;font-weight:700;color:var(--dsw-alias-label-primary)}\n.ec-group-msg-card{padding:8px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-base);min-width:0}\n.ec-group-chip{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 5px 0 8px;border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 30%,var(--dsw-alias-border-l2));border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,transparent);color:var(--dsw-alias-label-primary);font-size:11.5px;white-space:nowrap;box-sizing:border-box}\n.ec-group-chip--intranet{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 45%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent)}\n.ec-group-chip-name{overflow:hidden;text-overflow:ellipsis}\n.ec-group-ds-toggle{appearance:none;border:0;border-left:1px solid var(--dsw-alias-border-l2);background:transparent;padding:0 3px 0 5px;margin-left:1px;color:var(--dsw-alias-label-secondary);cursor:pointer;font:inherit;font-size:10.5px;line-height:1}\n.ec-group-ds-toggle--intranet{color:var(--dsw-alias-state-warn-primary);font-weight:700}\n.ec-group-chip-add{appearance:none;height:24px;padding:0 8px;border:1px dashed var(--dsw-alias-border-l2);border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;font:inherit;font-size:11px;box-sizing:border-box}\n.ec-group-composer{min-width:0}\n.ec-group-composer .ec-composer{position:relative}\n.ec-group-mention-menu{position:absolute;left:8px;bottom:calc(100% + 6px);z-index:40;display:flex;flex-direction:column;gap:2px;min-width:220px;max-width:min(360px,calc(100% - 16px));max-height:220px;overflow:auto;padding:4px;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-1);box-shadow:var(--dsw-elevation-soft,none)}\n.ec-group-mention-item{appearance:none;display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-width:0;box-sizing:border-box;padding:5px 8px;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:1.4;text-align:left;cursor:pointer}\n.ec-group-mention-item:hover,.ec-group-mention-item--active{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent);color:var(--dsw-alias-brand-primary)}\n.ec-group-mention-item:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}\n.ec-group-mention-name{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}\n.ec-group-composer-top{width:100%;max-width:min(calc(100% - 16px),912px);margin:0 auto;min-width:0;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:4px}\n.ec-group-composer-tip{font-size:11.5px;color:var(--dsw-alias-label-secondary)}\n.ec-group-confirm-all{width:100%;max-width:min(calc(100% - 16px),912px);margin:2px auto;display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-1);font-size:12.5px;color:var(--dsw-alias-label-primary)}\n.ec-group-confirm-all-text{flex:1 1 auto;min-width:0;overflow-wrap:anywhere;line-height:1.45}\n.ec-group-confirm-all-send,.ec-group-confirm-all-cancel{flex:none}\n.ec-file-link{appearance:none;display:inline;border:0;padding:0;margin:0;background:transparent;color:var(--dsw-alias-brand-primary);font:inherit;line-height:inherit;text-align:left;text-decoration:underline;text-underline-offset:2px;cursor:pointer;overflow-wrap:anywhere;word-break:break-word}\n.ec-file-link:hover{filter:brightness(1.1)}\n.ec-file-link:focus-visible{outline:2px solid var(--ec-gemini-accent);outline-offset:1px;border-radius:3px}\n.ec-ext-link{color:var(--dsw-alias-brand-primary);text-decoration:underline;text-underline-offset:2px;overflow-wrap:anywhere;word-break:break-word}\n.ec-ext-link:hover{filter:brightness(1.1)}\n.ec-group-reveal-error{margin-top:4px;color:var(--dsw-alias-state-error-primary)}\n.ec-group-manual-tag{font-size:10.5px;font-weight:700;color:var(--dsw-alias-state-warn-primary)}\n.ec-group-restore-auto{font-size:11px;margin-left:auto}\n.ec-group-route-error{width:100%;max-width:min(calc(100% - 16px),912px);margin:2px auto 0;font-size:11px;line-height:1.45;color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere}\n.ec-group-route-line{width:100%;max-width:min(calc(100% - 16px),912px);margin:2px auto 0;font-size:11px;line-height:1.45;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}\n.ec-group-check{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;color:var(--dsw-alias-label-secondary);cursor:pointer;user-select:none;min-width:0}\n.ec-group-check input{margin:0;accent-color:var(--dsw-alias-brand-primary);flex:none}\n.ec-group-field{display:flex;flex-direction:column;gap:3px;min-width:0;font-size:11.5px;color:var(--dsw-alias-label-secondary)}\n.ec-group-drawer{width:min(520px,100%)}\n.ec-group-drawer-close{flex:none;margin-left:auto}\n.ec-group-drawer-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;padding-top:4px}\n.ec-group-danger-link{color:var(--dsw-alias-state-error-primary)}\n.ec-group-head-member-name{white-space:nowrap}\n.ec-group-head-channel{font-size:10px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}\n.ec-group-empty{min-height:240px}\n.ec-group-msg-error{font-size:11.5px;color:var(--dsw-alias-label-secondary)}\n.ec-group-stream{min-width:0}\n.ec-group-name-input{height:32px;font-size:13px}\n.ec-group-member-error{margin-top:2px}\n/* ==== v4 G4.0 About-you memory + preflight confirm ==== */\n.ec-group-tag--confirmed{color:var(--dsw-alias-state-success-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 30%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 8%,transparent)}\n/* ==== v4 G4.1 work / casual tone mode ==== */\n@container ec (max-width: 599px){.ec-group .ec-chat-actions{flex:1 1 100%;justify-content:flex-start}}\n/* ==== v7 P0 unified inbox + memory exposure ==== */\n.ec-inbox-bar{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex:none;min-height:30px;padding:2px 10px;box-sizing:border-box;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);min-width:0}\n.ec-inbox-bar-note{flex:1 1 auto;min-width:0;font-size:11px;line-height:1.4;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.ec-inbox-bar-btn{appearance:none;display:inline-flex;align-items:center;gap:5px;flex:none;height:24px;padding:0 9px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:11.5px;font-weight:600;cursor:pointer;white-space:nowrap}\n.ec-inbox-bar-btn:hover{background:var(--dsw-alias-bg-layer-2)}\n.ec-inbox-bar-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}\n.ec-inbox-badge{display:inline-flex;align-items:center;justify-content:center;min-width:17px;height:17px;padding:0 4px;box-sizing:border-box;border-radius:999px;background:var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-label-on-color);font-size:10.5px;font-weight:700;line-height:1}\n.ec-inbox-badge--zero{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-tertiary)}\n.ec-inbox-badge--unknown{background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-on-color)}\n.ec-inbox-drawer{width:min(460px,100%)}\n.ec-inbox-list{display:flex;flex-direction:column;gap:7px;min-width:0}\n.ec-inbox-item{appearance:none;display:flex;flex-direction:column;gap:4px;width:100%;min-width:0;box-sizing:border-box;padding:8px 9px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer}\n.ec-inbox-item:hover{background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l2)}\n.ec-inbox-item:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}\n.ec-inbox-item-head{display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0}\n.ec-inbox-item-type{display:inline-flex;align-items:center;height:19px;padding:0 6px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;font-size:10.5px;font-weight:700;color:var(--dsw-alias-label-secondary);white-space:nowrap}\n.ec-inbox-item-type--remote_approval{color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 35%,var(--dsw-alias-border-l2))}\n.ec-inbox-item-type--deepseek_needs_user{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 35%,var(--dsw-alias-border-l2))}\n.ec-inbox-item-where{font-size:12px;font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.ec-inbox-item-go{margin-left:auto;flex:none;font-size:10.5px;color:var(--dsw-alias-brand-primary);white-space:nowrap}\n.ec-inbox-item-summary{font-size:12px;line-height:1.5;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}\n.ec-inbox-item-meta{display:flex;align-items:center;gap:7px;flex-wrap:wrap;min-width:0;font-size:10.5px;color:var(--dsw-alias-label-tertiary)}\n.ec-inbox-code-hint{color:var(--dsw-alias-state-warn-primary)}\n.ec-inbox-empty{display:flex;flex-direction:column;align-items:center;gap:5px;padding:24px 12px;text-align:center;font-size:12px;color:var(--dsw-alias-label-secondary)}\n.ec-group-member-highlight{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}\n/* ==== v5 Gemini App manual handoff (browser mode) ==== */\n.ec-group-row-run--waiting{color:var(--dsw-alias-state-warn-primary)}\n.ec-group-row-waitdot{flex:none;width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-state-warn-primary)}\n.ec-handoff-card{display:flex;flex-direction:column;gap:8px;margin-top:8px;padding:10px 11px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 42%,var(--dsw-alias-border-l2));border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,var(--dsw-alias-bg-base));min-width:0}\n.ec-handoff-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}\n.ec-handoff-dot{flex:none;width:8px;height:8px;border-radius:50%;background:var(--dsw-alias-state-warn-primary)}\n.ec-handoff-title{font-size:12.5px;font-weight:700;color:var(--dsw-alias-label-primary)}\n.ec-handoff-explain{color:var(--dsw-alias-label-primary)}\n.ec-handoff-meta{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}\n.ec-handoff-actions{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0}\n.ec-handoff-actions .ec-btn{font-size:11.5px;height:26px;padding:0 9px}\n.ec-handoff-prompt-wrap{display:flex;flex-direction:column;gap:4px;min-width:0}\n.ec-handoff-prompt{margin:0;padding:8px 9px;max-height:220px;overflow:auto;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:11.5px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;user-select:text;cursor:text}\n.ec-handoff-prompt:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}\n.ec-handoff-paste-label{font-size:11.5px;color:var(--dsw-alias-label-secondary)}\n.ec-handoff-paste{width:100%;min-height:74px;box-sizing:border-box;resize:vertical}\n.ec-handoff-paste-count{align-self:flex-end;font-size:10.5px;color:var(--dsw-alias-label-tertiary)}\n.ec-handoff-notice{font-size:11.5px;line-height:1.5;color:var(--dsw-alias-state-success-primary);overflow-wrap:anywhere}\n.ec-handoff-error{font-size:11.5px;overflow-wrap:anywhere}\n.ec-handoff-skip-confirm{display:flex;flex-direction:column;gap:6px;padding:8px 9px;border:1px dashed var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1);min-width:0}\n.ec-handoff-copy-open{font-weight:600}\n.ec-handoff-toggle{font-size:11px}\n.ec-handoff-copy,.ec-handoff-open,.ec-handoff-skip-back{font-size:11px}\n.ec-handoff-import,.ec-handoff-retry,.ec-handoff-skip,.ec-handoff-cancel,.ec-handoff-skip-confirm-btn{min-height:26px}\n.ec-handoff-prompt-empty{color:var(--dsw-alias-label-tertiary)}\n.ec-handoff-app-hint{font-size:11px;color:var(--dsw-alias-label-tertiary)}\n.ec-handoff-skipped-note{font-size:11.5px}\n.ec-group-msg-name--gemini-app{color:var(--dsw-alias-state-warn-primary)}\n/* v17 Phase A: turn cards, citations and cleanup badge */\n.ec-group-turn-cards{width:100%;max-width:min(calc(100% - 32px),880px);margin:6px auto 0;font-size:12px;display:flex;flex-direction:column;min-width:0}\n.ec-group-turn-cards-toggle{align-self:flex-start}\n.ec-group-turn-cards-list{margin-top:6px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-1);display:flex;flex-direction:column;gap:8px}\n.ec-group-turn-card{padding:6px 0;border-top:1px dashed var(--dsw-alias-border-l2);display:flex;flex-direction:column;gap:4px}\n.ec-group-turn-card:first-child{border-top:0}\n.ec-group-turn-head{display:flex;gap:8px;align-items:center}\n.ec-group-turn-id{font-weight:600}\n.ec-group-turn-user{color:var(--dsw-alias-label-secondary)}\n.ec-group-turn-row{display:flex;flex-direction:column;gap:4px;padding-left:8px}\n.ec-group-turn-row-head{display:flex;flex-wrap:wrap;gap:6px;align-items:baseline}\n.ec-group-turn-row-name{font-weight:600}\n.ec-group-turn-row-summary{color:var(--dsw-alias-label-secondary)}\n.ec-group-turn-expand,.ec-group-cleanup-badge{align-self:flex-start}\n.ec-group-cleanup{display:flex;flex-direction:column;gap:4px;margin-top:4px}\n.ec-group-cleanup-diff{padding:6px 8px;border:1px dashed var(--dsw-alias-border-l2);border-radius:8px;white-space:pre-wrap;word-break:break-word;max-height:160px;overflow:auto}\n.ec-group-cleanup-sent{font-size:12px;color:var(--dsw-alias-label-secondary);white-space:pre-wrap;word-break:break-word}\n.ec-group-turn-original{margin-top:4px;padding:6px 8px;border-left:2px solid var(--dsw-alias-border-l2);white-space:pre-wrap;word-break:break-word;max-height:220px;overflow:auto;color:var(--dsw-alias-label-secondary)}\n/* v17 Phase B: employee manager and dynamic member pool */\n.ec-employees-drawer{width:min(560px,96vw);max-width:96vw}\n.ec-group-member-add{font-size:12px}\n/* v17 Phase C: persona library, assignment templates/generation, habit feedback */\n.ec-group-restore-default{font-size:11.5px;align-self:flex-start}\n.ec-group-handoff-card{display:flex;flex-direction:column;gap:6px;margin-top:8px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-1);min-width:0}\n.ec-group-handoff-head{display:flex;align-items:flex-start;gap:6px;flex-wrap:wrap;min-width:0;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-primary)}\n.ec-group-handoff-badge{flex:none;display:inline-flex;align-items:center;height:20px;padding:0 7px;border-radius:999px;font-size:10.5px;font-weight:700;color:var(--dsw-alias-brand-primary);border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 35%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-brand-primary) 9%,transparent);white-space:nowrap}\n.ec-group-handoff-effort{flex:none;display:inline-flex;align-items:center;height:20px;padding:0 6px;border-radius:999px;font-size:10.5px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l2);white-space:nowrap}\n.ec-group-handoff-task{min-width:0;overflow-wrap:anywhere}\n.ec-group-handoff-report{font-size:11px;line-height:1.45;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}\n.ec-group-handoff-actions{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0}\n.ec-group-handoff-actions .ec-btn{font-size:11.5px;height:26px;padding:0 9px}\n.ec-group-handoff-error{font-size:11px;color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere}\n.ec-group-open-dm{margin-left:6px;font-size:11.5px;white-space:nowrap}\n.ec-sync-fold{display:flex;flex-direction:column;gap:4px;margin-bottom:4px}\n.ec-sync-fold-btn{align-self:flex-start;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);border-radius:999px;padding:1px 8px;font-size:11px;line-height:1.5;cursor:pointer}\n.ec-sync-fold-body{margin:0;padding:6px 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;line-height:1.45;white-space:pre-wrap;word-break:break-word;max-height:180px;overflow:auto}\n.ec-sync-body{white-space:pre-wrap;word-break:break-word}\n.ec-group-handoff-hint{font-size:11px;color:var(--dsw-alias-label-tertiary)}\n/* ==== v22 ChatGPT via Codex employee + peak/quota routing ==== */\n.ec-codex{--ec-gemini-accent:var(--dsw-alias-brand-primary)}\n.ec-codex-stream .ec-stream-inner{gap:16px}\n.ec-codex-assistant .ec-assistant-av{flex:none}\n.ec-codex-turn-body{display:flex;flex-direction:column;gap:8px;min-width:0}\n.ec-codex-composer .ec-native-model.ec-codex-seat{height:auto;min-height:28px;gap:4px;max-width:100%;min-width:0;flex-wrap:wrap;justify-content:flex-end}\n.ec-codex-model-select{height:26px;font-size:12px;max-width:190px}\n.ec-codex-effort-select{height:26px;font-size:12px;max-width:104px}\n.ec-codex-sandbox-select{height:26px;font-size:12px;max-width:210px}\n.ec-codex-sandbox-hint{color:var(--dsw-alias-state-warn-primary);font-weight:500}\n.ec-codex-dot{display:inline-block;flex:none;width:7px;height:7px;margin-left:1px;border-radius:50%;background:var(--dsw-alias-state-idle-primary)}\n.ec-codex-dot--ok{background:var(--dsw-alias-state-success-primary)}\n.ec-codex-dot--warn{background:var(--dsw-alias-state-warn-primary)}\n.ec-codex-dot--error{background:var(--dsw-alias-state-error-primary)}\n.ec-codex-dot--idle{background:var(--dsw-alias-state-idle-primary)}\n.ec-codex-dot--busy{background:var(--dsw-alias-state-business-primary);animation:ec-dot-pulse 1.1s ease-in-out infinite}\n.ec-codex-dock{flex-wrap:wrap;gap:4px 10px;padding-left:8px;padding-right:8px}\n.ec-codex-stat,.ec-codex-quota-pill{gap:4px;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px))}\n.ec-codex-stat-label{color:var(--dsw-alias-label-tertiary)}\n.ec-codex-stat-val{color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}\n.ec-codex-stat--empty{color:var(--dsw-alias-label-tertiary)}\n.ec-codex-quota-label{color:var(--dsw-alias-label-tertiary)}\n.ec-codex-quota-val{color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}\n.ec-codex-quota-pill--empty .ec-codex-quota-val{color:var(--dsw-alias-state-warn-primary)}\n.ec-thinking-fold{display:flex;flex-direction:column;gap:4px}\n.ec-group-mention{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent);border-radius:4px;padding:0 2px;font-weight:600}\n@container ec (max-width: 599px){.ec-codex-composer .ec-native-trailing{flex-wrap:wrap;justify-content:flex-end;row-gap:4px}.ec-codex-composer .ec-codex-seat{flex:1 1 100%;justify-content:flex-end}.ec-codex-model-select{max-width:160px}.ec-codex-sandbox-select{max-width:160px}}\n\n/* wave2: behavior-only class hooks (styled via combined ec-btn/ec-link or parent rules). No declarations: zero visual change. */\n.ec-group-handoff-go,.ec-group-handoff-fill,.ec-group-assign-gen,.ec-group-assign-gen-actions,.ec-group-assign-gen-btn,.ec-group-assign-gen-regenerate,.ec-group-assign-gen-apply{}\n\n.ec-group-main-layout{display:flex;flex:1;min-height:0;position:relative}\n.ec-group-chat-col{display:flex;flex:1;min-width:0;flex-direction:column}\n.ec-group-members-toggle[aria-expanded=true]{color:var(--dsw-alias-brand-primary)}\n.ec-qq-member-panel{flex:none;width:244px;box-sizing:border-box;padding:8px;overflow:auto;border-left:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}\n.ec-qq-member-panel h4{font-size:12px;color:var(--dsw-alias-label-secondary);margin:12px 6px 5px}\n.ec-qq-member-row,.ec-qq-member-row>button{display:flex;align-items:center;height:42px;gap:6px}\n.ec-qq-member-row>button{flex:1;min-width:0;cursor:pointer;border:0;background:transparent;font:inherit;color:inherit}\n.ec-qq-member-row:hover,.ec-qq-member-row:focus-within{background:var(--dsw-alias-bg-layer-2);border-radius:8px}\n.ec-qq-member-name{overflow:hidden;text-overflow:ellipsis}\n.ec-qq-member-row[title="已停用"]>button{opacity:.55}\n.ec-qq-member-panel .ec-statusdot--idle{background:var(--dsw-alias-state-idle-primary)}\n.ec-qq-member-panel .ec-statusdot--busy{background:var(--ec-gemini-accent);animation:ec-member-pulse 1s ease-in-out infinite alternate}\n@keyframes ec-member-pulse{to{opacity:.4}}\n.ec-qq-member-quick{display:flex;width:0;overflow:hidden}\n.ec-qq-member-quick .ec-btn{padding:3px 5px;white-space:nowrap}\n.ec-qq-member-row:is(:hover,:focus-within) .ec-qq-member-quick{width:auto}\n.ec-group-side-settings{display:grid;gap:12px;padding:0 8px 16px;border-bottom:1px solid var(--dsw-alias-border-l1)}\n.ec-group-side-settings h4{margin:6px 0 0}\n.ec-group-side-row,.ec-web-row{display:flex;align-items:center;gap:8px;min-width:0;white-space:nowrap}\n.ec-group-side-select,.ec-web-row>.ec-btn:first-child{flex:1;min-width:0}\n.ec-web-row>.ec-btn:last-of-type{flex:none;padding:0 8px}\n.ec-web-dot{color:var(--dsw-alias-label-tertiary)}\n.ec-web-dot--on{color:var(--dsw-alias-state-success-primary)}\n.ec-group-side-members{padding-bottom:12px}\n.ec-switch{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:0;border:0;background:transparent;color:inherit;font:inherit;cursor:pointer}\n.ec-switch:disabled{opacity:.55;cursor:default}\n.ec-switch-track{display:flex;width:32px;height:18px;box-sizing:border-box;padding:2px;border-radius:12px;background:var(--dsw-alias-border-l2);transition:background .18s}\n.ec-switch-thumb{width:14px;height:14px;border-radius:50%;background:var(--dsw-alias-bg-base);transition:transform .18s}\n.ec-switch--on .ec-switch-track{background:var(--dsw-alias-brand-primary)}\n.ec-switch--on .ec-switch-thumb{transform:translateX(14px)}\n\n/* ==== waveF: QQ-style sidebar, create-group modal, single-row topbars ==== */\n.ec-qq-sidebar{width:248px}\n.ec-qq-sidebar--full{width:100%}\n.ec-qq-direct-list{display:flex;flex-direction:column;gap:2px;padding:2px 8px 8px;flex:none}\n.ec-qq-direct-row{appearance:none;display:flex;align-items:center;gap:9px;width:100%;padding:7px 8px;border:0;border-radius:10px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer}\n.ec-qq-direct-row:hover{background:var(--dsw-alias-interactive-bg-hover)}\n.ec-qq-row--active{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent)}\n.ec-qq-row-body{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1 1 auto}\n.ec-qq-row-line{display:flex;align-items:center;gap:6px;min-width:0}\n.ec-qq-row-title{flex:1 1 auto;min-width:0;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.ec-qq-row-sub{font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.ec-qq-row-time{flex:none;font-size:10.5px;color:var(--dsw-alias-label-tertiary)}\n.ec-qq-row-arrow{flex:none;color:var(--dsw-alias-label-tertiary);font-size:16px}\n.ec-qq-group-head{margin-top:4px}\n.ec-qq-groups{padding:2px 8px 10px}\n.ec-qq-groups--full{flex:1 1 auto}\n.ec-qq-group-row{position:relative;display:flex;align-items:center;gap:4px;padding:2px 2px 2px 0;border-radius:10px}\n.ec-qq-group-row:hover{background:var(--dsw-alias-interactive-bg-hover)}\n.ec-qq-group-row--archived .ec-qq-group-main{opacity:.55}\n.ec-qq-group-main{appearance:none;flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:9px;padding:6px 4px 6px 8px;border:0;border-radius:10px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer}\n.ec-qq-row-archive{appearance:none;flex:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}\n.ec-qq-row-archive:hover:not(:disabled){color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2)}\n.ec-qq-row-archive:disabled{opacity:.4;cursor:default}\n.ec-qq-letter-avatar{display:inline-flex;align-items:center;justify-content:center;flex:none;width:34px;height:34px;border-radius:10px;color:var(--dsw-alias-label-on-color);font-size:15px;font-weight:700;line-height:1}\n.ec-qq-letter-avatar--t0{background:var(--dsw-alias-brand-primary)}\n.ec-qq-letter-avatar--t1{background:var(--dsw-alias-state-business-primary)}\n.ec-qq-letter-avatar--t2{background:var(--dsw-alias-state-success-primary)}\n.ec-qq-letter-avatar--t3{background:var(--dsw-alias-state-warn-primary)}\n.ec-qq-letter-avatar--t4{background:var(--dsw-alias-state-error-primary)}\n.ec-qq-letter-avatar--t5{background:var(--dsw-alias-label-secondary)}\n.ec-qq-letter-wrap{position:relative;display:inline-flex;flex:none}\n.ec-qq-run-dot{position:absolute;right:-2px;bottom:-2px;width:9px;height:9px;border-radius:50%;background:var(--dsw-alias-state-business-primary);border:2px solid var(--dsw-alias-bg-layer-1)}\n.ec-qq-archived-badge{flex:none;font-size:10px;padding:1px 5px;border-radius:6px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary)}\n.ec-qq-side-foot{flex:none;display:flex;flex-direction:column;gap:8px;padding:10px 12px 12px;border-top:1px solid var(--dsw-alias-border-l1);font-size:12px;color:var(--dsw-alias-label-secondary)}\n.ec-qq-memory-btn{width:100%;justify-content:center;gap:6px;background:var(--dsw-alias-bg-base);font-size:12.5px}\n.ec-qq-error{margin:0 8px 6px}\n.ec-qq-empty{padding:14px 10px}\n.ec-body--sidebar{flex-direction:column}\n.ec-create-group-workspaces{display:flex;flex-direction:column;gap:4px}\n.ec-create-group-ws{appearance:none;display:flex;flex-direction:column;gap:1px;align-items:flex-start;width:100%;padding:6px 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer}\n.ec-create-group-ws:hover,.ec-create-group-ws--active{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2)}\n.ec-create-group-ws-name{font-size:12px;font-weight:600}\n.ec-create-group-ws-path{font-size:10.5px;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}\n.ec-back-group-btn{flex:none;height:28px;padding:0 8px;font-size:11.5px}\n.ec-sidebar-control{flex:none}\n.ec-private-new-btn{flex:none}\n.ec-chat-cwd-wrap{display:inline-flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap}\n.ec-chat-cwd-wrap .ec-group-reveal-error{flex-basis:100%;margin-top:0}\n.ec-group-panel-toggle{flex:none}\n.ec-qq-letter-avatar--t,.ec-qq-side-head,.ec-qq-collapse-btn,.ec-qq-create-btn,.ec-create-group-layer,.ec-create-group-close,.ec-create-group-error,.ec-create-group-cancel,.ec-create-group-submit,.ec-group-topbar,.ec-private-topbar,.ec-private-badge,.ec-context-badge{}\n.ec-create-group-modal{width:min(480px,calc(100% - 32px))}.ec-create-group-name,.ec-create-group-cwd{width:100%}\n@media (prefers-reduced-motion:reduce){.ec-switch-track,.ec-switch-thumb{transition:none}}\n.ec-qq-member-card{position:absolute;right:12px;top:12px;width:min(300px,calc(100% - 24px));max-height:calc(100% - 24px);overflow:auto;box-sizing:border-box;z-index:6;display:grid;gap:11px;overflow-wrap:anywhere;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:14px;padding:16px;box-shadow:0 8px 24px var(--dsw-alias-bg-mask-1)}\n.ec-member-profile,.ec-member-actions{display:flex;align-items:center;gap:10px}\n.ec-member-profile>div,.ec-member-actions .ec-btn{flex:1;min-width:0}\n.ec-member-profile small,.ec-qq-member-card>small{display:block;color:var(--dsw-alias-label-secondary)}\n@container ec (max-width:840px){.ec-qq-member-panel{position:absolute;inset:0 0 0 auto;z-index:5}}\n\n.ec-composer--dragover{outline:2px dashed var(--dsw-alias-brand-primary);outline-offset:-3px}\n.ec-msg-att-btn{display:grid;place-items:center;cursor:pointer;background:transparent;border:0;border-radius:9px;color:var(--dsw-alias-label-secondary);padding:0}\n.ec-plus-wrap{position:relative;flex:none}\n.ec-plus-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;padding:0;border:0;border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;transition:background-color .15s,color .15s}\n.ec-plus-btn svg{display:block;flex:none}\n.ec-plus-btn:hover,.ec-root .ec-plus-btn:focus-visible,.ec-plus-btn[aria-expanded="true"]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);outline:none}\n.ec-plus-btn:disabled{opacity:.42;cursor:default;background:transparent}\n.ec-plus-menu{position:absolute;bottom:calc(100% + 8px);left:0;z-index:45;display:grid;gap:2px;width:min(248px,65vw);padding:8px 6px;box-sizing:border-box;border-radius:14px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);box-shadow:var(--dsw-elevation-soft,none)}\n.ec-plus-menu--commands{right:0;width:auto;padding:10px 8px;border-radius:var(--dsw-radius-panel,16px)}\n.ec-plus-menu-section{padding:4px 10px;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:1.4}\n.ec-plus-menu-section--spaced{margin-top:8px}\n.ec-plus-menu-item,.ec-file-chip{appearance:none;display:flex;align-items:center;gap:8px;padding:8px 10px;font:inherit;font-size:13.5px;line-height:1.4;background:transparent;border:0;border-radius:9px;cursor:pointer;color:var(--dsw-alias-label-primary);text-align:left;transition:background-color .12s}\n.ec-plus-menu-item{width:100%;min-width:0;box-sizing:border-box}\n.ec-plus-menu-item svg{flex:none;color:var(--dsw-alias-label-secondary)}\n.ec-plus-menu-item:hover,.ec-plus-menu-item:focus-visible,.ec-file-chip:hover{background:var(--dsw-alias-interactive-bg-hover);outline:none}\n.ec-plus-menu-item:disabled{opacity:.48;cursor:default;background:transparent}\n.ec-plus-menu-title{flex:none;font-weight:500;color:var(--dsw-alias-label-primary)}\n.ec-plus-menu-slug{flex:none;color:var(--dsw-alias-label-tertiary);font-size:12.5px}\n.ec-plus-menu-desc{margin-left:auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-tertiary);font-size:12.5px}\n.ec-composer-attachments>div.ec-file-draft,.ec-file-chip{max-width:100%;width:fit-content;height:auto;padding:6px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1);overflow-wrap:anywhere}\n.ec-file-draft>span{max-width:200px;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}\n.ec-msg-att-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-brand-primary)}\n.ec-composer-attachments,.ec-msg-attachments{display:flex;gap:8px;flex-wrap:wrap}\n.ec-composer-attachments{padding:4px 12px 0}\n.ec-composer-attachments>div{position:relative;display:grid;place-items:center;width:64px;height:64px;border-radius:10px;background:var(--dsw-alias-bg-layer-2)}\n.ec-composer-attachments img{width:100%;height:100%;position:absolute;inset:0;object-fit:cover;border-radius:inherit}\n.ec-composer-attachments .ec-spin{position:relative;background:var(--dsw-alias-bg-layer-1)}\n.ec-composer-attachments button{position:absolute;top:-5px;right:-5px;width:20px;height:20px;border:1px solid var(--dsw-alias-border-l1);border-radius:50%;background:var(--dsw-alias-bg-layer-1);color:inherit;cursor:pointer;padding:0;line-height:1}\n.ec-msg-attachments{margin:4px 0}\n.ec-msg-att-img{display:block;max-width:100%;width:148px;height:108px;object-fit:cover;border-radius:9px}\n.ec-img-lightbox[open]{display:grid;place-items:center;position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;padding:0;border:0;background:transparent}\n.ec-img-lightbox::backdrop{background:var(--dsw-alias-bg-mask-photo)}\n.ec-img-lightbox img{max-width:94vw;max-height:92vh;object-fit:contain;border-radius:8px}\n.ec-img-lightbox button{position:absolute;top:16px;right:16px;font-size:22px;background:var(--dsw-alias-bg-layer-1)}\n/* AI replies */\n.ec-md{white-space:normal;overflow-wrap:anywhere;max-width:100%;min-width:0}.ec-md-literal{white-space:pre-wrap}.ec-md :is(p,blockquote,ul,ol,h1,h2,h3,h4,h5,h6,hr){margin:0}.ec-md :is(p,blockquote,ul,ol,h1,h2,h3,h4,h5,h6,hr,.ec-md-fence,.ec-md-table-wrap):not(:first-child){margin-top:.65em}\n.ec-md :is(h1,h2,h3,h4,h5,h6){font-size:1em;line-height:1.4;font-weight:650}.ec-md h1{font-size:1.28em}.ec-md h2{font-size:1.18em}.ec-md h3{font-size:1.08em}.ec-md hr{border:0;border-top:1px solid var(--dsw-alias-border-l2)}\n.ec-md blockquote{padding-left:.85em;border-left:3px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary)}.ec-md :is(ul,ol){padding-left:1.65em}.ec-md ul{list-style:disc}.ec-md ol{list-style:decimal}.ec-md li+li{margin-top:.22em}\n.ec-md .ec-md-task{list-style:none}.ec-md-task>input{margin:0 .45em 0 -1.5em;vertical-align:middle;accent-color:var(--dsw-alias-brand-primary)}\n.ec-md-inline,.ec-md-code{font-family:ui-monospace,Consolas,monospace}.ec-md-inline{padding:.1em .32em;border-radius:4px;font-size:.94em;background:var(--dsw-alias-markdown-inline-code);white-space:pre-wrap}\n.ec-md-fence{min-width:0;overflow:hidden;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-markdown-code-block)}.ec-md-code-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 10px;background:var(--dsw-alias-markdown-code-block-banner);font-size:12px;color:var(--dsw-alias-label-secondary)}\n.ec-md-code-lang{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ec-md-code-copy{flex:none;font:inherit;color:inherit;cursor:pointer;background:transparent;border:0;padding:2px 4px}.ec-md-code-copy:hover{color:var(--dsw-alias-link)}\n.ec-md-pre{overflow-x:auto;white-space:pre;overflow-wrap:normal;word-break:normal;margin:0;padding:10px 12px;tab-size:4;font-size:12.5px;line-height:1.55}.ec-md-code{white-space:inherit;color:var(--dsw-alias-label-primary)}\n.ec-md-table-wrap{max-width:100%;overflow-x:auto}.ec-md-table{border-collapse:collapse;width:max-content;min-width:100%;font-size:.96em}.ec-md-table :is(th,td){padding:5px 9px;border:1px solid var(--dsw-alias-border-l1);vertical-align:top;max-width:32em}.ec-md-table th{background:var(--dsw-alias-bg-layer-2);font-weight:600}\n.ec-drawer.ec-memory{width:min(530px,100%);overflow-y:auto}.ec-memory .ec-drawer-body{gap:12px;min-height:140px;overflow-wrap:anywhere}.ec-memory small,.ec-memory time,.ec-mem-quiet{display:block;font-size:12px;color:var(--dsw-alias-label-tertiary)}\n.ec-mem-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:0 14px;text-align:center;flex:none;background:var(--dsw-alias-bg-base);padding:3px;border-radius:10px}\n.ec-mem-actions,.ec-memory header{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.ec-mem-actions{margin:10px 14px 8px;flex:none}.ec-mem-actions small,.ec-memory header>div,.ec-mem-day time{margin-right:auto}\n.ec-mem-actions .ec-icon-btn[aria-pressed=true]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.ec-mem-tabs button{font:inherit;font-size:12px;padding:7px 0;cursor:pointer;border:none;background:none;border-radius:8px;color:var(--dsw-alias-label-secondary)}.ec-mem-tabs button:hover{background:var(--dsw-alias-interactive-bg-hover)}\n.ec-mem-tabs button[aria-pressed=true]{font-weight:600;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2);box-shadow:0 1px 3px var(--dsw-alias-border-l1)}.ec-mem-card{padding:14px;border-radius:14px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2)}\n.ec-mem-card summary{cursor:pointer;padding:12px 0 4px;color:var(--dsw-alias-label-secondary);border-top:1px solid var(--dsw-alias-border-l1)}.ec-mem-items{list-style:none;padding:0;margin:10px 0 0}.ec-mem-items li,.ec-mem-day p{line-height:1.7;font-size:13px;margin:5px 0;color:var(--dsw-alias-label-secondary)}\n.ec-mem-items li{position:relative;padding-left:15px}.ec-mem-items li::before{content:"";position:absolute;left:1px;top:.7em;width:5px;height:5px;border-radius:50%;background:var(--dsw-alias-label-tertiary)}.ec-mem-items li[data-major=true]::before{background:var(--dsw-alias-brand-primary)}\n.ec-mem-day{padding-left:12px;margin:8px 0 14px;border-left:2px solid var(--dsw-alias-border-l2)}.ec-mem-day b{padding:3px 7px;font-size:12px;border-radius:7px;background:var(--dsw-alias-bg-layer-2)}\n';

// src/client/index.js
var h20 = import_react27.default.createElement;
var CSS = styles_default;
function EmployeeCenterRoot(props) {
  const t = props && props.t || translate;
  useLocaleRevision(props.locale);
  const fallback = function(err, retry) {
    return h20(
      "div",
      { className: "ec-root ec-error-fallback" },
      h20(
        "div",
        { className: "ec-page-fallback", role: "alert" },
        h20(Avatar, { kind: "gemini", size: 64, alt: "AI们" }),
        h20("div", { className: "ec-empty-title" }, t("pageErrorTitle")),
        h20("div", { className: "ec-empty-hint" }, t("pageErrorHint")),
        h20("div", { className: "ec-note" }, t("componentError", { msg: String(err && err.message || err || "") })),
        h20(
          "div",
          { className: "ec-ds-actions" },
          typeof retry === "function" ? h20("button", { type: "button", className: "ec-btn", onClick: retry }, t("retry")) : null,
          h20("button", {
            type: "button",
            className: "ec-btn ec-btn--primary",
            onClick: function() {
              try {
                if (typeof window !== "undefined" && window.location && typeof window.location.reload === "function") window.location.reload();
              } catch (e) {
              }
            }
          }, t("reloadPage"))
        )
      )
    );
  };
  return h20(EcErrorBoundary, { renderFallback: fallback }, h20(EmployeeCenterPage, props));
}
var plugin = {
  inject: ["slots", "locale", "sidebarRight", "uiWorkspace", "sessions", "layout"],
  apply: function(ctx) {
    setTranslate(ctx.locale.bind(NS));
    ctx.effect(function() {
      return ctx.locale.register(NS, { zh: zhNative, en });
    }, "agy-panel: dictionaries");
    ctx.effect(function() {
      if (typeof document === "undefined") return void 0;
      const el = document.createElement("style");
      el.setAttribute("data-dsh-agy-panel", "style");
      el.textContent = CSS;
      document.head.appendChild(el);
      return function() {
        if (el.parentNode) el.parentNode.removeChild(el);
      };
    }, "agy-panel: styles");
    ctx.effect(function() {
      if (typeof window === "undefined" || typeof window.addEventListener !== "function") return void 0;
      const onWinErr = function(ev) {
        const msg = ev && ev.message || ev && ev.error && ev.error.message || "";
        const file = ev && ev.filename || "";
        if (/agy-panel|employee-center/i.test(file + " " + msg) || typeof document !== "undefined" && document.querySelector && document.querySelector(".ec-root")) {
          pushDiagError("window.error", msg || "uncaught error", file ? baseName(file) : "");
        }
      };
      const onRej = function(ev) {
        const reason = ev && ev.reason;
        const msg = reason && typeof reason.message === "string" ? reason.message : String(reason || "");
        if (/agy-panel|employee-center/i.test(msg) || typeof document !== "undefined" && document.querySelector && document.querySelector(".ec-root")) {
          pushDiagError("unhandledrejection", msg || "unhandled rejection", "");
        }
      };
      window.addEventListener("error", onWinErr);
      window.addEventListener("unhandledrejection", onRej);
      return function() {
        try {
          window.removeEventListener("error", onWinErr);
        } catch (e) {
        }
        try {
          window.removeEventListener("unhandledrejection", onRej);
        } catch (e) {
        }
        clearDiagReportTimer();
      };
    }, "agy-panel: client diag error telemetry");
    const resolveWorkspace = function() {
      if (ctx.uiWorkspace) return ctx.uiWorkspace;
      try {
        return typeof ctx.get === "function" ? ctx.get("uiWorkspace") : null;
      } catch (e) {
        return null;
      }
    };
    ctx.effect(function() {
      return installDiagPanelProbe(ctx, resolveWorkspace);
    }, "agy-panel: panel jump probe");
    const openSession = function(sessionId) {
      const ws = resolveWorkspace();
      if (!ws || typeof ws.openSession !== "function") throw new Error("uiWorkspace.openSession unavailable");
      setDiagPluginNavIntent({ atMs: Date.now(), kind: "plugin-openSession" });
      try {
        ws.openSession(sessionId);
      } finally {
        setDiagPluginNavIntent(null);
      }
    };
    const startSession = function(workspaceId) {
      const ws = resolveWorkspace();
      if (!ws || typeof ws.startSession !== "function") throw new Error("uiWorkspace.startSession unavailable");
      setDiagPluginNavIntent({ atMs: Date.now(), kind: "plugin-startSession" });
      try {
        if (workspaceId) ws.startSession(workspaceId);
        else ws.startSession();
      } finally {
        setDiagPluginNavIntent(null);
      }
    };
    let cancelPendingTimeline = null;
    const openNativeTimeline = function(sessionId) {
      if (!sessionId) return;
      if (typeof cancelPendingTimeline === "function") {
        try {
          cancelPendingTimeline();
        } catch (e) {
        }
        cancelPendingTimeline = null;
      }
      try {
        openSession(sessionId);
      } catch (e) {
      }
      let sb = null;
      try {
        sb = ctx.sidebarRight || (typeof ctx.get === "function" ? ctx.get("sidebarRight") : null);
      } catch (e) {
        sb = null;
      }
      if (!sb || typeof sb.openTabIn !== "function") return;
      const isTimelineShowing = function() {
        try {
          const mountedId = sb.mounted && typeof sb.mounted.getSnapshot === "function" ? sb.mounted.getSnapshot() : void 0;
          if (mountedId !== sessionId) return false;
          const expanded = typeof sb.isExpanded === "function" ? sb.isExpanded() : false;
          const active = typeof sb.active === "function" ? sb.active() : null;
          return !!(expanded && active && active.kind === "timeline");
        } catch (e) {
          return false;
        }
      };
      const tryOpen = function() {
        try {
          sb.openTabIn(sessionId, "timeline");
        } catch (e2) {
        }
        return isTimelineShowing();
      };
      if (tryOpen()) return;
      const timers = [];
      let unsub = null;
      let done = false;
      const cleanup = function() {
        if (done) return;
        done = true;
        if (typeof unsub === "function") {
          try {
            unsub();
          } catch (e) {
          }
          unsub = null;
        }
        for (let i = 0; i < timers.length; i++) {
          try {
            clearTimeout(timers[i]);
          } catch (e) {
          }
        }
        timers.length = 0;
        if (cancelPendingTimeline === cleanup) cancelPendingTimeline = null;
      };
      cancelPendingTimeline = cleanup;
      const attempt = function() {
        if (done) return;
        if (tryOpen()) cleanup();
      };
      if (sb.mounted && typeof sb.mounted.subscribe === "function") {
        try {
          unsub = sb.mounted.subscribe(function() {
            if (done) return;
            const id = typeof sb.mounted.getSnapshot === "function" ? sb.mounted.getSnapshot() : void 0;
            if (id === sessionId) {
              if (typeof requestAnimationFrame === "function") requestAnimationFrame(attempt);
              else attempt();
            }
          });
        } catch (e) {
          unsub = null;
        }
      }
      const delays = [40, 120, 280, 560, 1e3];
      for (let i = 0; i < delays.length; i++) {
        const isLast = i === delays.length - 1;
        timers.push(setTimeout(function() {
          attempt();
          if (isLast) cleanup();
        }, delays[i]));
      }
    };
    const resolveSessions = function() {
      try {
        if (ctx.sessions) return ctx.sessions;
      } catch (e) {
      }
      try {
        return typeof ctx.get === "function" ? ctx.get("sessions") : null;
      } catch (e) {
        return null;
      }
    };
    let speechNamespace = null;
    try {
      if (typeof ctx.inject === "function") {
        ctx.inject(["remote.speech"], function(scope) {
          let svc = null;
          try {
            svc = scope.get("remote.speech");
          } catch (e) {
            svc = null;
          }
          if (!svc) {
            try {
              svc = scope.remote && scope.remote.speech ? scope.remote.speech : null;
            } catch (e2) {
              svc = null;
            }
          }
          speechNamespace = svc || null;
          if (typeof scope.effect === "function") {
            scope.effect(function() {
              return function() {
                if (speechNamespace === svc) speechNamespace = null;
              };
            }, "agy-panel: observe speech remote");
          }
        });
      }
    } catch (e) {
      speechNamespace = null;
    }
    const voiceAvailable = function() {
      if (speechNamespace) return true;
      try {
        if (typeof ctx.get === "function" && ctx.get("remote.speech")) return true;
      } catch (e) {
      }
      try {
        if (ctx.remote && ctx.remote.speech) return true;
      } catch (e2) {
      }
      return false;
    };
    let modelDirectoriesService = null;
    try {
      if (typeof ctx.inject === "function") {
        ctx.inject(["modelDirectories"], function(scope) {
          let svc = null;
          try {
            svc = scope.get("modelDirectories");
          } catch (e) {
            svc = null;
          }
          modelDirectoriesService = svc || null;
          if (typeof scope.effect === "function") {
            scope.effect(function() {
              return function() {
                if (modelDirectoriesService === svc) modelDirectoriesService = null;
              };
            }, "agy-panel: observe model directories");
          }
        });
      }
    } catch (e) {
      modelDirectoriesService = null;
    }
    const deepSeekModelDirectory = function(sessionId) {
      let svc = modelDirectoriesService;
      if (!svc) {
        try {
          svc = typeof ctx.get === "function" ? ctx.get("modelDirectories") : null;
        } catch (e) {
          svc = null;
        }
      }
      if (!svc || typeof svc.directoryFor !== "function" || !sessionId) return null;
      try {
        return svc.directoryFor(sessionId);
      } catch (e) {
        return null;
      }
    };
    const stopEmbeddedSession = async function(sessionId) {
      const sessions = resolveSessions();
      if (!sessions || typeof sessions.scope !== "function" || !sessionId) return;
      let scoped = null;
      try {
        scoped = sessions.scope(sessionId);
      } catch (e) {
        scoped = null;
      }
      if (!scoped || typeof scoped.get !== "function") return;
      let conversation = null;
      try {
        conversation = scoped.get("conversation");
      } catch (e) {
        conversation = null;
      }
      if (conversation && typeof conversation.cancel === "function") await conversation.cancel();
    };
    const fillDeepSeekDraft = function(sessionId, text, signal) {
      return fillDeepSeekDraftWith(resolveSessions, sessionId, text, signal);
    };
    const createEmbeddedSession = async function(opts) {
      const sessions = resolveSessions();
      if (!sessions || typeof sessions.create !== "function") {
        throw new Error("会话服务不可用，暂时无法新建会话。");
      }
      const request = {};
      if (opts && typeof opts.workspaceId === "string" && opts.workspaceId) request.workspaceId = opts.workspaceId;
      else if (opts && typeof opts.cwd === "string" && opts.cwd) request.cwd = opts.cwd;
      else throw new Error("缺少目标工作区，暂时无法新建会话。");
      return await sessions.create(request);
    };
    const transcribeSpeech = async function(request, signal) {
      let speech = speechNamespace;
      if (!speech) {
        try {
          speech = typeof ctx.get === "function" ? ctx.get("remote.speech") : null;
        } catch (e) {
          speech = null;
        }
      }
      if (!speech) {
        try {
          const remote = ctx.remote;
          speech = remote && remote.speech ? remote.speech : null;
        } catch (e2) {
          speech = null;
        }
      }
      if (!speech || typeof speech.transcribe !== "function") {
        return { ok: false, error: { code: "speech/service-unavailable", message: translate("voiceUnavailable") } };
      }
      try {
        const req = { audioBase64: String(request && request.audioBase64 ? request.audioBase64 : "") };
        if (request && typeof request.providerId === "string" && request.providerId) req.providerId = request.providerId;
        if (request && typeof request.language === "string" && request.language) req.language = request.language;
        return await speech.transcribe(req, signal);
      } catch (e) {
        return { ok: false, error: { code: "speech/transcription-failed", message: String(e && e.message || e || translate("voiceFailed")) } };
      }
    };
    ctx.effect(function() {
      return ctx.slots.registerFactory({
        name: "employeeCenter.deepseek.host",
        scope: "root",
        locale: NS,
        inject: function() {
          return {
            retain: function(id) {
              const svc = resolveSessions();
              if (!svc || typeof svc.retain !== "function") throw new Error("sessions.retain unavailable");
              return svc.retain(id, { source: "employeeCenter", facets: { conversation: true } });
            },
            connectWorkspace: function(workspaceId) {
              const ws = resolveWorkspace();
              if (!ws || typeof ws.connectWorkspace !== "function") return Promise.reject(new Error("uiWorkspace.connectWorkspace unavailable"));
              return ws.connectWorkspace(workspaceId);
            }
          };
        },
        children: { "employeeCenter.deepseek.conversation": { kind: "single", scope: "session" } }
      }, DeepSeekNativeHost);
    }, "agy-panel: deepseek native host factory");
    ctx.effect(function() {
      return ctx.slots.inject("employeeCenter.deepseek.conversation", function() {
        return ctx.slots.register({
          name: "employeeCenter.deepseek.conversation",
          locale: NS,
          inject: function() {
            return {
              locale: ctx.locale,
              t: translate,
              voiceTranscribe: transcribeSpeech,
              voiceAvailable,
              stopSession: stopEmbeddedSession,
              getModelDirectory: deepSeekModelDirectory,
              openNativeTimeline
            };
          }
        }, DeepSeekNativeConversation);
      });
    }, "agy-panel: deepseek native conversation");
    ctx.effect(function() {
      return ctx.slots.inject("sidebar.panellist", function() {
        return ctx.slots.register({
          name: "sidebar.panellist",
          id: "employees",
          order: 20,
          label: function() {
            return translate("panelLabel");
          }
        }, EmployeesGlyph);
      });
    }, "agy-panel: employee nav entry");
    ctx.effect(function() {
      return ctx.slots.inject("main", function() {
        return ctx.slots.register({
          name: "main",
          key: "employees",
          locale: NS,
          inject: function() {
            return {
              locale: ctx.locale,
              openSession,
              startSession,
              fillDeepSeekDraft,
              voiceTranscribe: transcribeSpeech,
              voiceAvailable,
              createSession: createEmbeddedSession
            };
          }
        }, EmployeeCenterRoot);
      });
    }, "agy-panel: employee center page");
  }
};
var index_default = plugin;
    return module.exports.default || module.exports;
  }
});
